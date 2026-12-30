#!/usr/bin/env python3
"""Lightweight HTTP+JSON server for Plan of Exile 2.

Pure Python 3 standard library only. Manages a single persistent warm
LuaJIT child process running `studio/pob_engine.lua` with cwd `<repo>/src`,
serves static studio UI and official PoE 2 assets, and exposes `/api/health`
and `/api/rpc` on `127.0.0.1`.
"""

from __future__ import annotations

import argparse
from collections import deque
from http import HTTPStatus
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
import json
import math
import mimetypes
import os
from pathlib import Path
import queue
import re
import shutil
import signal
import subprocess
import sys
import threading
import time
from typing import Any
import urllib.parse
import webbrowser

def _resolve_studio_paths() -> tuple[Path, Path]:
    if getattr(sys, "frozen", False):
        exe_dir = Path(sys.executable).resolve().parent
        # macOS .app bundle: Contents/MacOS/<exe> -> Contents/Resources
        candidates = [
            exe_dir,
            exe_dir.parent / "Resources",
            exe_dir.parent,
        ]
        for cand in candidates:
            if (cand / "studio" / "pob_engine.lua").is_file() and (cand / "src").is_dir():
                return cand / "studio", cand
            if (cand / "pob_engine.lua").is_file() and (cand.parent / "src").is_dir():
                return cand, cand.parent
        return exe_dir / "studio", exe_dir
    sdir = Path(__file__).resolve().parent
    return sdir, sdir.parent

STUDIO_DIR, REPO_ROOT = _resolve_studio_paths()
sys.path.insert(0, str(STUDIO_DIR))
from economy_api import EconomyTradeClient
from icon_fetcher import IconFetcher
from poe_importer import PoEImporter
from tree_assets import TreeAssetManager

HOST = "127.0.0.1"
DEFAULT_PORT = 47821
MAX_RPC_BODY_BYTES = 10 * 1024 * 1024  # 10 MiB
STARTUP_TIMEOUT_SECONDS = 60.0
RPC_TIMEOUT_SECONDS = 30.0
MAX_SKIPPED_STDOUT_LINES = 500

SRC_DIR = REPO_ROOT / "src"
ASSETS_DIR = SRC_DIR / "Assets"
WEB_DIR = STUDIO_DIR / "web"
ENGINE_SCRIPT = STUDIO_DIR / "pob_engine.lua"
DEBUG_SNAPSHOT_DIR = Path.home() / ".local" / "share" / "plan-of-exile-2" / "debug"

_SECRET_PATTERNS: tuple[tuple[re.Pattern[str], str], ...] = (
    (re.compile(r"Bearer\s+\S+", re.IGNORECASE), "Bearer [REDACTED]"),
    (re.compile(r"POESESSID=[^\s;,\"']+", re.IGNORECASE), "POESESSID=[REDACTED]"),
    (re.compile(r'("access_token"\s*:\s*)"[^"]*"', re.IGNORECASE), r'\1"[REDACTED]"'),
    (re.compile(r'("refresh_token"\s*:\s*)"[^"]*"', re.IGNORECASE), r'\1"[REDACTED]"'),
    (re.compile(r'(last(?:Refresh)?Token\s*=\s*)"[^"]*"', re.IGNORECASE), r'\1"[REDACTED]"'),
)


def _sanitize_json_numbers(obj: Any) -> Any:
    """Recursively replace non-finite floats (NaN, +/-Infinity) with 0.0."""
    if isinstance(obj, float):
        return obj if math.isfinite(obj) else 0.0
    if isinstance(obj, dict):
        return {k: _sanitize_json_numbers(v) for k, v in obj.items()}
    if isinstance(obj, list):
        return [_sanitize_json_numbers(v) for v in obj]
    if isinstance(obj, tuple):
        return [_sanitize_json_numbers(v) for v in obj]
    return obj


def _reject_non_finite(token: str) -> Any:
    raise ValueError(f"Non-finite JSON constant not allowed: {token}")


def _scrub_secrets_str(text: str) -> str:
    out = text
    for pattern, repl in _SECRET_PATTERNS:
        out = pattern.sub(repl, out)
    return out


def _scrub_secrets(obj: Any) -> Any:
    if isinstance(obj, str):
        return _scrub_secrets_str(obj)
    if isinstance(obj, dict):
        return {k: _scrub_secrets(v) for k, v in obj.items()}
    if isinstance(obj, list):
        return [_scrub_secrets(v) for v in obj]
    if isinstance(obj, tuple):
        return [_scrub_secrets(v) for v in obj]
    return obj


def _validate_external_url(raw_url: Any) -> str:
    """Validate an external browser URL for /api/open_external."""
    if not isinstance(raw_url, str):
        raise ValueError("URL must be a string.")
    target_url = raw_url
    if not target_url or len(target_url) > 2048:
        raise ValueError("URL is empty or exceeds maximum length (2048).")
    if any(ord(c) < 32 or ord(c) == 127 or c.isspace() for c in target_url):
        raise ValueError("URL contains forbidden control or whitespace characters.")
    parsed = urllib.parse.urlsplit(target_url)
    if parsed.scheme.lower() not in ("http", "https"):
        raise ValueError("Invalid URL scheme (only http/https allowed).")
    try:
        _ = parsed.port
    except ValueError as exc:
        raise ValueError("Invalid URL port.") from exc
    host = (parsed.hostname or "").lower()
    if not host or host in ("127.0.0.1", "localhost", "::1", "0.0.0.0"):
        raise ValueError("URL host is missing or points to localhost.")
    return target_url


def _write_private_snapshot(snap: dict[str, Any]) -> Path:
    """Atomically save a scrubbed debug snapshot in a 0700 user-private directory (0600 file)."""
    DEBUG_SNAPSHOT_DIR.mkdir(parents=True, exist_ok=True, mode=0o700)
    try:
        os.chmod(DEBUG_SNAPSHOT_DIR, 0o700)
    except OSError:
        pass
    clean_snap = _scrub_secrets(_sanitize_json_numbers(snap))
    encoded = json.dumps(clean_snap, indent=2, allow_nan=False).encode("utf-8")
    snap_path = DEBUG_SNAPSHOT_DIR / "plan-of-exile-debug.json"
    tmp_path = DEBUG_SNAPSHOT_DIR / f".snapshot-{os.getpid()}-{threading.get_ident()}.tmp"
    fd = os.open(tmp_path, os.O_WRONLY | os.O_CREAT | os.O_TRUNC, 0o600)
    try:
        try:
            os.fchmod(fd, 0o600)
        except (AttributeError, OSError):
            pass
        with os.fdopen(fd, "wb") as f:
            f.write(encoded)
            f.flush()
            os.fsync(f.fileno())
        try:
            os.chmod(tmp_path, 0o600)
        except OSError:
            pass
        os.replace(tmp_path, snap_path)
    except Exception:
        try:
            tmp_path.unlink(missing_ok=True)
        except OSError:
            pass
        raise
    return snap_path


def find_luajit_binary() -> str:
    env_bin = os.environ.get("POB_LUAJIT")
    if env_bin:
        return env_bin
    exe_names = ("luajit.exe", "luajit") if os.name == "nt" else ("luajit",)
    search_dirs = [
        REPO_ROOT / "bin",
        STUDIO_DIR / "bin",
        REPO_ROOT / "runtime",
        Path(sys.executable).resolve().parent,
    ]
    for d in search_dirs:
        for name in exe_names:
            cand = d / name
            if cand.is_file():
                return str(cand)
    for name in exe_names:
        found = shutil.which(name)
        if found:
            return found
    return "luajit.exe" if os.name == "nt" else "luajit"

# Ensure common web & image MIME types are registered across minimal Linux setups.
_EXTRA_MIME_TYPES = {
    ".css": "text/css",
    ".gif": "image/gif",
    ".htm": "text/html",
    ".html": "text/html",
    ".ico": "image/x-icon",
    ".jpeg": "image/jpeg",
    ".jpg": "image/jpeg",
    ".js": "application/javascript",
    ".json": "application/json",
    ".mjs": "application/javascript",
    ".png": "image/png",
    ".svg": "image/svg+xml",
    ".ttf": "font/ttf",
    ".webp": "image/webp",
    ".woff": "font/woff",
    ".woff2": "font/woff2",
}
for _ext, _ctype in _EXTRA_MIME_TYPES.items():
    mimetypes.add_type(_ctype, _ext)


class EngineError(RuntimeError):
    """Raised when the PoB2 LuaJIT engine fails to start or handle an RPC."""


class _EngineProcessDied(EngineError):
    """Internal signal that the LuaJIT child process exited unexpectedly."""


class PoBEngine:
    """Manages a single persistent warm LuaJIT PoB2 engine subprocess."""

    def __init__(
        self,
        src_dir: Path = SRC_DIR,
        engine_script: Path = ENGINE_SCRIPT,
        luajit_bin: str | None = None,
        startup_timeout: float = STARTUP_TIMEOUT_SECONDS,
        rpc_timeout: float = RPC_TIMEOUT_SECONDS,
    ) -> None:
        self.src_dir = src_dir.resolve()
        self.engine_script = engine_script.resolve()
        self.luajit_bin = luajit_bin or find_luajit_binary()
        self.startup_timeout = startup_timeout
        self.rpc_timeout = rpc_timeout

        self._lock = threading.Lock()
        self._boot_event = threading.Event()
        self._proc: subprocess.Popen[str] | None = None
        self._stdout_thread: threading.Thread | None = None
        self._stdout_queue: queue.Queue[str | Exception | None] | None = None
        self._stderr_thread: threading.Thread | None = None
        self._stderr_tail: deque[str] = deque(maxlen=200)
        self._stderr_lock = threading.Lock()
        self._rpc_log: deque[dict[str, Any]] = deque(maxlen=250)
        self._rpc_lock = threading.Lock()
        self._started_at = time.time()
        self.startup_ms: float = 0.0
        self._ready = False
        self._ready_info: dict[str, Any] = {}
        self._shutting_down = False
        self._next_id = 1

    @property
    def engine_ready(self) -> bool:
        proc = self._proc
        return self._ready and proc is not None and proc.poll() is None

    def start(self) -> dict[str, Any]:
        """Start the LuaJIT engine and wait for its ready handshake."""
        try:
            with self._lock:
                return self._start_locked()
        finally:
            self._boot_event.set()

    def _start_locked(self) -> dict[str, Any]:
        t0_boot = time.perf_counter()
        if self._shutting_down:
            raise EngineError("Server is shutting down.")
        if not self.engine_script.is_file():
            raise EngineError(f"Engine script not found: {self.engine_script}")
        if not self.src_dir.is_dir():
            raise EngineError(f"PoB2 src directory not found: {self.src_dir}")

        self._cleanup_process_locked()
        with self._stderr_lock:
            self._stderr_tail.clear()

        cmd = [self.luajit_bin, str(self.engine_script)]
        popen_kwargs: dict[str, Any] = {
            "stdin": subprocess.PIPE,
            "stdout": subprocess.PIPE,
            "stderr": subprocess.PIPE,
            "cwd": str(self.src_dir),
            "text": True,
            "encoding": "utf-8",
            "errors": "replace",
            "bufsize": 1,
        }
        if os.name == "nt":
            popen_kwargs["creationflags"] = getattr(subprocess, "CREATE_NO_WINDOW", 0x08000000)
        try:
            proc = subprocess.Popen(cmd, **popen_kwargs)
        except FileNotFoundError as exc:
            raise EngineError(
                f"Failed to launch '{self.luajit_bin}': executable not found on PATH."
            ) from exc
        except OSError as exc:
            raise EngineError(f"Failed to launch LuaJIT engine: {exc}") from exc

        self._proc = proc
        self._ready = False
        self._ready_info = {}

        stdout_q: queue.Queue[str | Exception | None] = queue.Queue()
        self._stdout_queue = stdout_q
        self._stdout_thread = threading.Thread(
            target=self._drain_stdout,
            args=(proc, stdout_q),
            name="pob-engine-stdout",
            daemon=True,
        )
        self._stdout_thread.start()

        self._stderr_thread = threading.Thread(
            target=self._drain_stderr,
            args=(proc,),
            name="pob-engine-stderr",
            daemon=True,
        )
        self._stderr_thread.start()

        deadline = time.monotonic() + self.startup_timeout
        stdout_seen: list[str] = []
        while True:
            remaining = deadline - time.monotonic()
            timed_out = False
            item: str | Exception | None = None
            if remaining <= 0:
                timed_out = True
            else:
                try:
                    item = stdout_q.get(timeout=remaining)
                except queue.Empty:
                    timed_out = True

            if timed_out or item is None or isinstance(item, Exception):
                if timed_out and proc.poll() is None:
                    try:
                        proc.terminate()
                    except OSError:
                        pass
                rc = proc.poll()
                if rc is None:
                    try:
                        rc = proc.wait(timeout=1.0)
                    except subprocess.TimeoutExpired:
                        rc = None
                # Give stderr drainer a moment to capture final Lua error lines.
                if self._stderr_thread is not None:
                    self._stderr_thread.join(timeout=0.5)
                detail = self._format_startup_failure(
                    rc=rc,
                    timed_out=timed_out,
                    stdout_seen=stdout_seen,
                )
                self._cleanup_process_locked()
                raise EngineError(detail)

            stripped = item.strip()
            if not stripped:
                continue

            try:
                msg = json.loads(stripped)
            except json.JSONDecodeError:
                stdout_seen.append(stripped)
                sys.stderr.write(f"[pob_engine stdout] {stripped}\n")
                sys.stderr.flush()
                if len(stdout_seen) > MAX_SKIPPED_STDOUT_LINES:
                    self._cleanup_process_locked()
                    raise EngineError(
                        "PoB2 engine emitted too many non-JSON lines before ready handshake."
                    )
                continue

            if isinstance(msg, dict) and msg.get("ready") is True:
                self._ready = True
                self._ready_info = msg
                self.startup_ms = round((time.perf_counter() - t0_boot) * 1000.0, 1)
                return msg

            if isinstance(msg, dict) and msg.get("ready") is False:
                err = msg.get("error") or stripped
                self._cleanup_process_locked()
                raise EngineError(f"PoB2 engine reported startup failure: {err}")

            stdout_seen.append(stripped)
            sys.stderr.write(f"[pob_engine stdout] {stripped}\n")
            sys.stderr.flush()

    def _format_startup_failure(
        self,
        rc: int | None,
        timed_out: bool,
        stdout_seen: list[str],
    ) -> str:
        parts: list[str] = []
        if timed_out:
            parts.append(
                f"PoB2 engine timed out after {self.startup_timeout:.0f}s waiting for ready handshake."
            )
        elif self._shutting_down:
            parts.append("PoB2 engine startup aborted due to server shutdown.")
        else:
            parts.append(
                f"PoB2 engine exited before sending ready handshake (exit code: {rc})."
            )
        with self._stderr_lock:
            stderr_lines = list(self._stderr_tail)
        if stderr_lines:
            parts.append("Recent [pob_engine] stderr:\n" + "\n".join(stderr_lines[-15:]))
        if stdout_seen:
            parts.append("Recent stdout:\n" + "\n".join(stdout_seen[-10:]))
        return "\n".join(parts)

    def _drain_stdout(
        self,
        proc: subprocess.Popen[str],
        out_q: queue.Queue[str | Exception | None],
    ) -> None:
        stream = proc.stdout
        if stream is None:
            out_q.put(None)
            return
        try:
            while True:
                line = stream.readline()
                if line == "":
                    out_q.put(None)
                    return
                out_q.put(line)
        except (OSError, ValueError) as exc:
            out_q.put(exc)

    def _drain_stderr(self, proc: subprocess.Popen[str]) -> None:
        stream = proc.stderr
        if stream is None:
            return
        try:
            for raw_line in stream:
                line = raw_line.rstrip("\r\n")
                with self._stderr_lock:
                    self._stderr_tail.append(line)
                sys.stderr.write(f"[pob_engine] {line}\n")
                sys.stderr.flush()
        except ValueError:
            # Pipe closed during shutdown.
            pass
        except OSError:
            pass

    def _is_alive_locked(self) -> bool:
        return self._ready and self._proc is not None and self._proc.poll() is None

    def _cleanup_process_locked(self) -> None:
        proc = self._proc
        self._proc = None
        self._stdout_queue = None
        self._ready = False
        if proc is None:
            return

        if proc.stdin is not None:
            try:
                proc.stdin.close()
            except OSError:
                pass

        if proc.poll() is None:
            try:
                proc.wait(timeout=1.5)
            except subprocess.TimeoutExpired:
                try:
                    proc.terminate()
                except OSError:
                    pass
                try:
                    proc.wait(timeout=3.0)
                except subprocess.TimeoutExpired:
                    try:
                        proc.kill()
                    except OSError:
                        pass
                    try:
                        proc.wait(timeout=2.0)
                    except subprocess.TimeoutExpired:
                        pass

        for pipe in (proc.stdout, proc.stderr):
            if pipe is not None:
                try:
                    pipe.close()
                except OSError:
                    pass

    def call_rpc(self, method: str, params: Any = None) -> dict[str, Any]:
        """Invoke a JSON-RPC method on the warm LuaJIT engine.

        Thread-safe via `self._lock`. If the LuaJIT process unexpectedly dies,
        cleanly restarts it once and retries the request.
        """
        if not self._boot_event.is_set():
            self._boot_event.wait(timeout=self.startup_timeout + 5.0)

        if params is None:
            params = {}

        with self._lock:
            if self._shutting_down:
                raise EngineError("Server is shutting down.")

            for attempt in range(2):
                if not self._is_alive_locked():
                    if attempt == 0:
                        sys.stderr.write(
                            "[studio] PoB2 engine is not running; restarting once...\n"
                        )
                        sys.stderr.flush()
                        self._start_locked()
                    else:
                        raise EngineError("PoB2 engine failed to stay alive after restart.")

                req_id = self._next_id
                self._next_id += 1
                request_line = json.dumps(
                    _sanitize_json_numbers({"id": req_id, "method": method, "params": params}),
                    separators=(",", ":"),
                    allow_nan=False,
                )

                try:
                    t_rpc = time.perf_counter()
                    resp = self._send_and_receive_locked(req_id, request_line)
                    dt_ms = round((time.perf_counter() - t_rpc) * 1000.0, 2)
                    with self._rpc_lock:
                        self._rpc_log.append({
                            "ts": round(time.time(), 3),
                            "method": method,
                            "ms": dt_ms,
                            "ok": bool(resp.get("ok", True)),
                            "error": resp.get("error"),
                        })
                    return resp
                except _EngineProcessDied as exc:
                    self._ready = False
                    if self._shutting_down:
                        raise EngineError("Server is shutting down.") from exc
                    if attempt == 0:
                        sys.stderr.write(
                            f"[studio] PoB2 engine died during RPC '{method}' ({exc}); "
                            "restarting once and retrying...\n"
                        )
                        sys.stderr.flush()
                        self._start_locked()
                        continue
                    raise EngineError(
                        f"PoB2 engine died again after restart during RPC '{method}': {exc}"
                    ) from exc

            raise EngineError(f"RPC '{method}' failed unexpectedly.")

    def _send_and_receive_locked(self, req_id: int, request_line: str) -> dict[str, Any]:
        proc = self._proc
        stdout_q = self._stdout_queue
        if proc is None or proc.stdin is None or proc.stdout is None or stdout_q is None:
            raise _EngineProcessDied("process pipes unavailable")

        try:
            proc.stdin.write(request_line + "\n")
            proc.stdin.flush()
        except (BrokenPipeError, OSError, ValueError) as exc:
            raise _EngineProcessDied(f"write failed: {exc}") from exc

        deadline = time.monotonic() + self.rpc_timeout
        skipped = 0
        while True:
            remaining = deadline - time.monotonic()
            if remaining <= 0:
                self._cleanup_process_locked()
                raise EngineError("PoB2 engine RPC timed out")

            try:
                item = stdout_q.get(timeout=remaining)
            except queue.Empty:
                self._cleanup_process_locked()
                raise EngineError("PoB2 engine RPC timed out")

            if item is None:
                rc = proc.poll()
                raise _EngineProcessDied(f"unexpected EOF on stdout (exit code: {rc})")

            if isinstance(item, Exception):
                raise _EngineProcessDied(f"read failed: {item}") from item

            stripped = item.strip()
            if not stripped:
                continue

            try:
                data = json.loads(stripped)
            except json.JSONDecodeError:
                skipped += 1
                sys.stderr.write(f"[pob_engine stdout] {stripped}\n")
                sys.stderr.flush()
                if skipped > MAX_SKIPPED_STDOUT_LINES:
                    raise EngineError(
                        "PoB2 engine emitted too many non-JSON lines while awaiting RPC response."
                    )
                continue

            if not isinstance(data, dict):
                raise EngineError(f"Invalid non-object JSON response from engine: {stripped[:200]}")

            resp_id = data.get("id")
            if resp_id is not None and resp_id != req_id:
                sys.stderr.write(
                    f"[studio] Ignoring mismatched RPC response id={resp_id} (expected {req_id})\n"
                )
                sys.stderr.flush()
                continue

            return data

    def request_stop(self) -> None:
        """Signal-safe stop trigger: marks shutdown and terminates child without locking."""
        self._shutting_down = True
        self._ready = False
        proc = self._proc
        if proc is not None and proc.poll() is None:
            try:
                proc.terminate()
            except Exception:
                pass

    def get_debug_telemetry(self) -> dict[str, Any]:
        def _read_rss_kb(pid: int | None) -> int:
            if not pid or not sys.platform.startswith("linux"):
                return 0
            try:
                for line in Path(f"/proc/{pid}/status").read_text(encoding="utf-8", errors="ignore").splitlines():
                    if line.startswith("VmRSS:"):
                        return int(line.split()[1])
            except OSError:
                pass
            return 0

        with self._stderr_lock:
            engine_logs = list(self._stderr_tail)
        with self._rpc_lock:
            recent_rpcs = list(self._rpc_log)

        total_rpcs = len(recent_rpcs)
        avg_ms = round(sum(r["ms"] for r in recent_rpcs) / total_rpcs, 1) if total_rpcs else 0.0
        max_ms = round(max((r["ms"] for r in recent_rpcs), default=0.0), 1)
        slow_count = sum(1 for r in recent_rpcs if r["ms"] >= 150.0)
        err_count = sum(1 for r in recent_rpcs if not r["ok"])
        proc = self._proc
        lua_pid = proc.pid if (proc is not None and proc.poll() is None) else None

        logs_tail = [_scrub_secrets_str(line) for line in engine_logs[-120:]]
        scrubbed_rpcs = _scrub_secrets(list(reversed(recent_rpcs[-120:])))
        return {
            "uptimeSec": round(time.time() - self._started_at, 1),
            "engineReady": self.engine_ready,
            "startupMs": self.startup_ms,
            "pythonRssKb": _read_rss_kb(os.getpid()),
            "luaRssKb": _read_rss_kb(lua_pid),
            "rpcStats": {
                "count": total_rpcs,
                "avgMs": avg_ms,
                "maxMs": max_ms,
                "slowCount": slow_count,
                "errorCount": err_count,
            },
            "recentRpcs": scrubbed_rpcs,
            "engineLogs": logs_tail,
            "engine_stderr": logs_tail,
            "engineStderr": logs_tail,
        }

    def stop(self) -> None:
        """Cleanly terminate the LuaJIT child process."""
        self.request_stop()
        with self._lock:
            self._cleanup_process_locked()


class StudioHTTPServer(ThreadingHTTPServer):
    allow_reuse_address = True
    daemon_threads = True

    def __init__(
        self,
        server_address: tuple[str, int],
        handler_class: type[BaseHTTPRequestHandler],
        engine: PoBEngine,
        web_dir: Path = WEB_DIR,
        assets_dir: Path = ASSETS_DIR,
    ) -> None:
        self.engine = engine
        self.web_dir = web_dir.resolve()
        self.assets_dir = assets_dir.resolve()
        self.icon_fetcher = IconFetcher(self.web_dir.parent / "icon_cache", self.assets_dir)
        self.poe_importer = PoEImporter(SRC_DIR / "Settings.xml")
        self.tree_assets = TreeAssetManager(SRC_DIR / "TreeData" / "1_0", self.web_dir.parent / "tree_cache")
        self.economy_client = EconomyTradeClient()
        super().__init__(server_address, handler_class)


def _resolve_safe_subpath(base_dir: Path, raw_rel_path: str) -> tuple[Path | None, int]:
    """Safely resolve a URL subpath inside `base_dir`.

    Returns `(resolved_file_path, status_code)`. If `resolved_file_path` is None,
    `status_code` is 400, 403, or 404.
    """
    decoded = urllib.parse.unquote(raw_rel_path)
    if "\x00" in decoded or "\\" in decoded:
        return None, HTTPStatus.BAD_REQUEST

    rel = decoded.lstrip("/")
    if not rel:
        return None, HTTPStatus.NOT_FOUND

    try:
        base_resolved = base_dir.resolve()
        candidate = (base_resolved / rel).resolve()
    except OSError:
        return None, HTTPStatus.BAD_REQUEST

    if not candidate.is_relative_to(base_resolved) or candidate == base_resolved:
        return None, HTTPStatus.FORBIDDEN

    if not candidate.exists() or not candidate.is_file():
        return None, HTTPStatus.NOT_FOUND

    return candidate, HTTPStatus.OK


def _guess_content_type(file_path: Path) -> str:
    ctype, _ = mimetypes.guess_type(str(file_path))
    if not ctype:
        return "application/octet-stream"
    if ctype.startswith("text/") or ctype in (
        "application/javascript",
        "application/json",
        "image/svg+xml",
    ):
        return f"{ctype}; charset=utf-8"
    return ctype


class StudioRequestHandler(BaseHTTPRequestHandler):
    protocol_version = "HTTP/1.1"
    timeout = 15
    server: StudioHTTPServer  # type: ignore[assignment]

    def log_message(self, format: str, *args: Any) -> None:
        # Suppress noisy per-asset access logs unless POB_STUDIO_DEBUG is set.
        if os.environ.get("POB_STUDIO_DEBUG"):
            sys.stderr.write(f"[http] {self.address_string()} - {format % args}\n")
            sys.stderr.flush()

    def _send_security_headers(self) -> None:
        self.send_header("X-Frame-Options", "DENY")
        self.send_header("Referrer-Policy", "no-referrer")
        self.send_header("X-Content-Type-Options", "nosniff")

    def _validate_local_request(self, is_post: bool, head_only: bool = False) -> bool:
        """Guard against DNS rebinding and cross-site CSRF on localhost."""
        server_port = int(self.server.server_address[1])
        host_hdr = (self.headers.get("Host") or "").strip().lower()
        allowed_hosts = {f"127.0.0.1:{server_port}", f"localhost:{server_port}"}
        if server_port == 80:
            allowed_hosts.update({"127.0.0.1", "localhost"})
        if not host_hdr or host_hdr not in allowed_hosts:
            if is_post:
                self.close_connection = True
            self._send_json(
                HTTPStatus.FORBIDDEN,
                {"ok": False, "error": "Forbidden Host header."},
                head_only=head_only,
            )
            return False

        origin_hdr = (self.headers.get("Origin") or "").strip()
        if origin_hdr:
            parsed_origin = urllib.parse.urlsplit(origin_hdr)
            try:
                origin_port = parsed_origin.port
            except ValueError:
                origin_port = -1
            if origin_port is None and parsed_origin.scheme.lower() == "http":
                origin_port = 80
            origin_host = (parsed_origin.hostname or "").lower()
            if (
                parsed_origin.scheme.lower() != "http"
                or origin_host not in ("127.0.0.1", "localhost")
                or origin_port != server_port
                or parsed_origin.path != ""
                or parsed_origin.query != ""
                or parsed_origin.fragment != ""
                or parsed_origin.username is not None
                or parsed_origin.password is not None
            ):
                if is_post:
                    self.close_connection = True
                self._send_json(
                    HTTPStatus.FORBIDDEN,
                    {"ok": False, "error": "Forbidden Origin header."},
                    head_only=head_only,
                )
                return False

        sec_fetch_site = (self.headers.get("Sec-Fetch-Site") or "").strip().lower()
        if sec_fetch_site:
            if is_post:
                if sec_fetch_site != "same-origin":
                    self.close_connection = True
                    self._send_json(
                        HTTPStatus.FORBIDDEN,
                        {"ok": False, "error": "Cross-origin POST blocked."},
                        head_only=head_only,
                    )
                    return False
            else:
                if sec_fetch_site not in ("same-origin", "none"):
                    self._send_json(
                        HTTPStatus.FORBIDDEN,
                        {"ok": False, "error": "Cross-site request blocked."},
                        head_only=head_only,
                    )
                    return False

        return True

    def _send_bytes(
        self,
        status: int,
        body: bytes,
        content_type: str,
        cache_control: str = "no-cache",
        head_only: bool = False,
    ) -> None:
        try:
            self.send_response(status)
            self.send_header("Content-Type", content_type)
            self.send_header("Content-Length", str(len(body)))
            self.send_header("Cache-Control", cache_control)
            if self.close_connection:
                self.send_header("Connection", "close")
            self._send_security_headers()
            self.end_headers()
            if not head_only and body:
                self.wfile.write(body)
        except (BrokenPipeError, ConnectionResetError):
            pass

    def _send_json(
        self,
        status: int,
        payload: dict[str, Any],
        cache_control: str = "no-cache",
        head_only: bool = False,
    ) -> None:
        safe_payload = _sanitize_json_numbers(payload)
        body = json.dumps(safe_payload, separators=(",", ":"), allow_nan=False).encode("utf-8")
        self._send_bytes(
            status=status,
            body=body,
            content_type="application/json; charset=utf-8",
            cache_control=cache_control,
            head_only=head_only,
        )

    def _serve_file(
        self,
        file_path: Path,
        cache_control: str,
        content_type: str | None = None,
        head_only: bool = False,
    ) -> None:
        try:
            st = file_path.stat()
            etag = f'W/"{st.st_mtime_ns:x}-{st.st_size:x}"'
            if self.headers.get("If-None-Match") == etag:
                try:
                    self.send_response(HTTPStatus.NOT_MODIFIED)
                    self.send_header("ETag", etag)
                    self.send_header("Cache-Control", cache_control)
                    self._send_security_headers()
                    self.end_headers()
                except (BrokenPipeError, ConnectionResetError):
                    pass
                return
            data = file_path.read_bytes()
        except OSError:
            self._send_json(HTTPStatus.NOT_FOUND, {"ok": False, "error": "File not found."}, head_only=head_only)
            return

        try:
            self.send_response(HTTPStatus.OK)
            self.send_header("Content-Type", content_type or _guess_content_type(file_path))
            self.send_header("Content-Length", str(len(data)))
            self.send_header("ETag", etag)
            self.send_header("Cache-Control", cache_control)
            self._send_security_headers()
            self.end_headers()
            if not head_only:
                self.wfile.write(data)
        except (BrokenPipeError, ConnectionResetError):
            pass

    def _handle_get_or_head(self, head_only: bool) -> None:
        if not self._validate_local_request(is_post=False, head_only=head_only):
            return

        path = urllib.parse.urlsplit(self.path).path

        if path == "/":
            index_file = self.server.web_dir / "index.html"
            if not index_file.is_file():
                self._send_json(
                    HTTPStatus.NOT_FOUND,
                    {"ok": False, "error": "studio/web/index.html not found."},
                    head_only=head_only,
                )
                return
            self._serve_file(
                index_file,
                cache_control="no-cache",
                content_type="text/html; charset=utf-8",
                head_only=head_only,
            )
            return

        if path == "/api/health":
            self._send_json(
                HTTPStatus.OK,
                {"ok": True, "engine_ready": self.server.engine.engine_ready},
                cache_control="no-cache",
                head_only=head_only,
            )
            return

        if path == "/api/import/status":
            self._send_json(HTTPStatus.OK, {"ok": True, "result": self.server.poe_importer.get_auth_status()}, head_only=head_only)
            return

        if path == "/api/import/characters":
            try:
                res = self.server.poe_importer.list_characters()
                self._send_json(HTTPStatus.OK, {"ok": True, "result": res}, head_only=head_only)
            except Exception as exc:
                self._send_json(HTTPStatus.OK, {"ok": False, "error": str(exc)}, head_only=head_only)
            return

        if path == "/api/debug/logs":
            telemetry = self.server.engine.get_debug_telemetry()
            self._send_json(
                HTTPStatus.OK,
                {
                    "ok": True,
                    "result": telemetry,
                    "engineLogs": telemetry.get("engineLogs", []),
                },
                cache_control="no-cache",
                head_only=head_only,
            )
            return

        if path == "/api/economy/leagues":
            try:
                qs = urllib.parse.parse_qs(urllib.parse.urlsplit(self.path).query)
                force = (qs.get("force") or ["0"])[0] in ("1", "true", "yes")
                self._send_json(
                    HTTPStatus.OK,
                    {"ok": True, "result": self.server.economy_client.get_leagues(force=force)},
                    cache_control="no-cache",
                    head_only=head_only,
                )
            except Exception as exc:
                self._send_json(HTTPStatus.OK, {"ok": False, "error": str(exc)}, head_only=head_only)
            return

        if path == "/api/economy/overview":
            try:
                qs = urllib.parse.parse_qs(urllib.parse.urlsplit(self.path).query)
                league = (qs.get("league") or [""])[0]
                category = (qs.get("category") or ["Currency"])[0]
                force = (qs.get("force") or ["0"])[0] in ("1", "true", "yes")
                res = self.server.economy_client.get_economy_overview(league=league, category=category, force=force)
                self._send_json(HTTPStatus.OK, {"ok": True, "result": res}, cache_control="no-cache", head_only=head_only)
            except Exception as exc:
                self._send_json(HTTPStatus.OK, {"ok": False, "error": str(exc)}, head_only=head_only)
            return

        if path == "/api/economy/price_bundle":
            try:
                qs = urllib.parse.parse_qs(urllib.parse.urlsplit(self.path).query)
                league = (qs.get("league") or [""])[0]
                force = (qs.get("force") or ["0"])[0] in ("1", "true", "yes")
                res = self.server.economy_client.get_price_bundle(league=league, force=force)
                self._send_json(HTTPStatus.OK, {"ok": True, "result": res}, cache_control="no-cache", head_only=head_only)
            except Exception as exc:
                self._send_json(HTTPStatus.OK, {"ok": False, "error": str(exc)}, head_only=head_only)
            return

        if path == "/api/trade/metadata":
            try:
                qs = urllib.parse.parse_qs(urllib.parse.urlsplit(self.path).query)
                force = (qs.get("force") or ["0"])[0] in ("1", "true", "yes")
                res = self.server.economy_client.get_trade_metadata(force=force)
                self._send_json(HTTPStatus.OK, {"ok": True, "result": res}, cache_control="no-cache", head_only=head_only)
            except Exception as exc:
                self._send_json(HTTPStatus.OK, {"ok": False, "error": str(exc)}, head_only=head_only)
            return

        if path == "/api/tree/manifest":
            try:
                mf = self.server.tree_assets.get_manifest()
                self._send_json(HTTPStatus.OK, {"ok": True, "result": mf}, cache_control="public, max-age=3600", head_only=head_only)
            except Exception as exc:
                self._send_json(HTTPStatus.INTERNAL_SERVER_ERROR, {"ok": False, "error": str(exc)}, head_only=head_only)
            return

        if path.startswith("/api/tree/atlas/"):
            fname = urllib.parse.unquote(path[len("/api/tree/atlas/") :])
            try:
                atlas_path = self.server.tree_assets.get_atlas_path(fname)
            except Exception as exc:
                self._send_json(HTTPStatus.INTERNAL_SERVER_ERROR, {"ok": False, "error": str(exc)}, head_only=head_only)
                return
            if atlas_path is None:
                self._send_json(HTTPStatus.NOT_FOUND, {"ok": False, "error": f"Atlas not found: {fname}"}, head_only=head_only)
                return
            self._serve_file(atlas_path, cache_control="public, max-age=86400", content_type="image/webp", head_only=head_only)
            return

        if path.startswith("/api/tree/bg/"):
            bg_key = urllib.parse.unquote(path[len("/api/tree/bg/") :])
            try:
                bg_path = self.server.tree_assets.get_background_path(bg_key)
            except Exception as exc:
                self._send_json(HTTPStatus.INTERNAL_SERVER_ERROR, {"ok": False, "error": str(exc)}, head_only=head_only)
                return
            if bg_path is None:
                self._send_json(HTTPStatus.NOT_FOUND, {"ok": False, "error": f"Tree background not found: {bg_key}"}, head_only=head_only)
                return
            self._serve_file(bg_path, cache_control="public, max-age=86400", content_type="image/webp", head_only=head_only)
            return

        if path == "/api/icon":
            qs = urllib.parse.parse_qs(urllib.parse.urlsplit(self.path).query)
            name = (qs.get("name") or [""])[0]
            base = (qs.get("base") or [""])[0]
            rarity = (qs.get("rarity") or [""])[0]
            slot = (qs.get("slot") or [""])[0]
            try:
                icon_path = self.server.icon_fetcher.resolve_icon(name, base, rarity, slot)
            except Exception as exc:
                sys.stderr.write(f"[studio] Icon resolution error for {name or base!r}: {exc}\n")
                sys.stderr.flush()
                icon_path = None
            if icon_path is None:
                self._send_json(HTTPStatus.NOT_FOUND, {"ok": False, "error": "Icon not found."}, head_only=head_only)
                return
            self._serve_file(icon_path, cache_control="public, max-age=86400", head_only=head_only)
            return

        if path.startswith("/web/"):
            rel_path = path[len("/web/") :]
            target, status = _resolve_safe_subpath(self.server.web_dir, rel_path)
            if target is None:
                self._send_json(
                    status,
                    {"ok": False, "error": HTTPStatus(status).phrase},
                    head_only=head_only,
                )
                return
            self._serve_file(
                target,
                cache_control="no-cache",
                head_only=head_only,
            )
            return

        if path.startswith("/assets/"):
            rel_path = path[len("/assets/") :]
            target, status = _resolve_safe_subpath(self.server.assets_dir, rel_path)
            if target is None:
                self._send_json(
                    status,
                    {"ok": False, "error": HTTPStatus(status).phrase},
                    head_only=head_only,
                )
                return
            self._serve_file(
                target,
                cache_control="public, max-age=3600",
                head_only=head_only,
            )
            return

        self._send_json(
            HTTPStatus.NOT_FOUND,
            {"ok": False, "error": f"Not found: {path}"},
            head_only=head_only,
        )

    def do_GET(self) -> None:
        self._handle_get_or_head(head_only=False)

    def do_HEAD(self) -> None:
        self._handle_get_or_head(head_only=True)

    def do_POST(self) -> None:
        if not self._validate_local_request(is_post=True):
            return

        path = urllib.parse.urlsplit(self.path).path
        raw_ctype = (self.headers.get("Content-Type") or "").strip()
        media_type = raw_ctype.split(";", 1)[0].strip().lower()

        if path == "/api/import/signin":
            cl_raw = self.headers.get("Content-Length")
            try:
                cl = int(cl_raw) if cl_raw is not None else 0
            except ValueError:
                self.close_connection = True
                self._send_json(
                    HTTPStatus.BAD_REQUEST,
                    {"ok": False, "error": "Invalid Content-Length header."},
                )
                return
            if cl < 0 or cl > MAX_RPC_BODY_BYTES:
                self.close_connection = True
                self._send_json(
                    HTTPStatus.BAD_REQUEST,
                    {"ok": False, "error": f"Request body size out of range (max {MAX_RPC_BODY_BYTES} bytes)."},
                )
                return
            if (cl > 0 or raw_ctype) and media_type != "application/json":
                self.close_connection = True
                self._send_json(
                    HTTPStatus.UNSUPPORTED_MEDIA_TYPE,
                    {"ok": False, "error": "Content-Type must be application/json."},
                )
                return
            if cl > 0:
                _ = self.rfile.read(cl)
            try:
                res = self.server.poe_importer.start_oauth_signin()
                self._send_json(HTTPStatus.OK, {"ok": True, "result": res})
            except Exception as exc:
                self._send_json(HTTPStatus.OK, {"ok": False, "error": str(exc)})
            return

        if path not in (
            "/api/rpc",
            "/api/import/character",
            "/api/import/code",
            "/api/debug/snapshot",
            "/api/economy/item_price",
            "/api/trade/search",
            "/api/trade/fetch",
            "/api/open_external",
        ):
            self.close_connection = True
            self._send_json(
                HTTPStatus.NOT_FOUND,
                {"ok": False, "error": f"Not found: {path}"},
            )
            return

        content_length_raw = self.headers.get("Content-Length")
        if content_length_raw is None:
            self.close_connection = True
            self._send_json(
                HTTPStatus.BAD_REQUEST,
                {"ok": False, "error": "Missing Content-Length header."},
            )
            return

        try:
            content_length = int(content_length_raw)
        except ValueError:
            self.close_connection = True
            self._send_json(
                HTTPStatus.BAD_REQUEST,
                {"ok": False, "error": "Invalid Content-Length header."},
            )
            return

        if content_length < 0 or content_length > MAX_RPC_BODY_BYTES:
            self.close_connection = True
            self._send_json(
                HTTPStatus.BAD_REQUEST,
                {"ok": False, "error": f"Request body size out of range (max {MAX_RPC_BODY_BYTES} bytes)."},
            )
            return

        if (content_length > 0 or raw_ctype) and media_type != "application/json":
            self.close_connection = True
            self._send_json(
                HTTPStatus.UNSUPPORTED_MEDIA_TYPE,
                {"ok": False, "error": "Content-Type must be application/json."},
            )
            return

        raw_body = self.rfile.read(content_length)
        try:
            payload = json.loads(raw_body.decode("utf-8"), parse_constant=_reject_non_finite)
        except (UnicodeDecodeError, json.JSONDecodeError, ValueError) as exc:
            self._send_json(HTTPStatus.BAD_REQUEST, {"ok": False, "error": f"Invalid JSON: {exc}"})
            return

        if not isinstance(payload, dict):
            self._send_json(
                HTTPStatus.BAD_REQUEST,
                {"ok": False, "error": "JSON request body must be an object."},
            )
            return

        if path == "/api/open_external":
            try:
                target_url = _validate_external_url(payload.get("url"))
            except ValueError as exc:
                self._send_json(HTTPStatus.BAD_REQUEST, {"ok": False, "error": str(exc)})
                return
            try:
                if sys.platform.startswith("linux") and shutil.which("xdg-open"):
                    proc = subprocess.Popen(
                        ["xdg-open", target_url],
                        stdin=subprocess.DEVNULL,
                        stdout=subprocess.DEVNULL,
                        stderr=subprocess.DEVNULL,
                        start_new_session=True,
                    )
                    threading.Thread(
                        target=proc.wait,
                        name="xdg-open-reaper",
                        daemon=True,
                    ).start()
                else:
                    webbrowser.open(target_url)
                self._send_json(HTTPStatus.OK, {"ok": True, "result": {"opened": target_url}})
            except Exception as exc:
                self._send_json(HTTPStatus.OK, {"ok": False, "error": str(exc)})
            return

        if path == "/api/economy/item_price":
            try:
                res = self.server.economy_client.get_item_avg_price(
                    name=str(payload.get("name") or ""),
                    base_type=str(payload.get("baseType") or ""),
                    rarity=str(payload.get("rarity") or ""),
                    league=str(payload.get("league") or ""),
                    category=str(payload.get("category") or ""),
                    allow_trade=bool(payload.get("allowTrade", True)),
                )
                self._send_json(HTTPStatus.OK, {"ok": True, "result": res})
            except Exception as exc:
                self._send_json(HTTPStatus.OK, {"ok": False, "error": str(exc)})
            return

        if path == "/api/trade/search":
            try:
                raw_filters = payload.get("filters")
                if raw_filters is not None and not isinstance(raw_filters, dict):
                    raise ValueError("'filters' must be a JSON object.")
                # Support both nested `filters` object and flat filter params in the POST body.
                reserved_top_keys = {
                    "league",
                    "query",
                    "baseType",
                    "minPrice",
                    "maxPrice",
                    "currency",
                    "onlineOnly",
                    "status",
                    "category",
                    "rarity",
                    "sort",
                    "sortBy",
                    "limit",
                    "filters",
                    "statFilters",
                    "stat_filters",
                    "statGroupType",
                    "stat_group_type",
                    "statGroupMin",
                    "stat_group_min",
                }
                merged_filters: dict[str, Any] = {
                    k: v for k, v in payload.items() if k not in reserved_top_keys
                }
                if isinstance(raw_filters, dict):
                    merged_filters.update(raw_filters)

                stat_filters = (
                    payload.get("statFilters")
                    if "statFilters" in payload
                    else payload.get("stat_filters")
                )
                stat_group_type = str(
                    payload.get("statGroupType")
                    or payload.get("stat_group_type")
                    or ""
                )
                stat_group_min = (
                    payload.get("statGroupMin")
                    if "statGroupMin" in payload
                    else payload.get("stat_group_min")
                )
                res = self.server.economy_client.search_trade2(
                    league=str(payload.get("league") or ""),
                    query_text=str(payload.get("query") or ""),
                    base_type=str(payload.get("baseType") or ""),
                    min_price=payload.get("minPrice"),
                    max_price=payload.get("maxPrice"),
                    currency=str(payload.get("currency") or ""),
                    online_only=bool(payload.get("onlineOnly", True)),
                    sort_by=str(payload.get("sort") or payload.get("sortBy") or "price"),
                    limit=payload.get("limit", 10),
                    status=str(payload.get("status") or ""),
                    category=str(payload.get("category") or ""),
                    rarity=str(payload.get("rarity") or ""),
                    filters=merged_filters or None,
                    stat_filters=stat_filters,
                    stat_group_type=stat_group_type,
                    stat_group_min=stat_group_min,
                )
                self._send_json(HTTPStatus.OK, {"ok": True, "result": res})
            except ValueError as exc:
                self._send_json(HTTPStatus.BAD_REQUEST, {"ok": False, "error": str(exc)})
            except Exception as exc:
                self._send_json(HTTPStatus.OK, {"ok": False, "error": str(exc)})
            return

        if path == "/api/trade/fetch":
            try:
                league = str(payload.get("league") or "")
                raw_qid = payload.get("qid") if "qid" in payload else payload.get("queryId")
                if not isinstance(raw_qid, str) or not raw_qid.strip():
                    raise ValueError("'qid' must be a non-empty string.")
                qid = raw_qid.strip()
                ids = payload.get("ids")
                if not isinstance(ids, list):
                    raise ValueError("'ids' must be a list of up to 10 listing ID strings.")
                if len(ids) > 10:
                    raise ValueError("'ids' cannot contain more than 10 listing IDs per request.")
                if any(not isinstance(item_id, str) or not item_id.strip() for item_id in ids):
                    raise ValueError("Every entry in 'ids' must be a non-empty string.")
                listings = self.server.economy_client.fetch_trade_listings(
                    league=league,
                    qid=qid,
                    ids=ids,
                )
                self._send_json(
                    HTTPStatus.OK,
                    {
                        "ok": True,
                        "result": {
                            "league": league,
                            "qid": qid,
                            "queryId": qid,
                            "listings": listings,
                        },
                    },
                )
            except ValueError as exc:
                self._send_json(HTTPStatus.BAD_REQUEST, {"ok": False, "error": str(exc)})
            except Exception as exc:
                self._send_json(HTTPStatus.OK, {"ok": False, "error": str(exc)})
            return

        if path == "/api/debug/snapshot":
            try:
                snap = {
                    "savedAt": time.strftime("%Y-%m-%dT%H:%M:%SZ", time.gmtime()),
                    "server": self.server.engine.get_debug_telemetry(),
                    "client": payload,
                }
                snap_path = _write_private_snapshot(snap)
                self._send_json(HTTPStatus.OK, {"ok": True, "result": {"path": str(snap_path)}})
            except Exception as exc:
                self._send_json(HTTPStatus.OK, {"ok": False, "error": str(exc)})
            return

        if path == "/api/import/character":
            try:
                char_name = str(payload.get("characterName") or "").strip()
                char_json = self.server.poe_importer.fetch_character(char_name)
                rpc_resp = self.server.engine.call_rpc(
                    "import_poe2_character",
                    {
                        "charData": char_json,
                        "importTree": payload.get("importTree", True),
                        "importItems": payload.get("importItems", True),
                        "newBuild": payload.get("newBuild", True),
                        "name": payload.get("buildName") or char_name,
                        "save": payload.get("save", True),
                    },
                )
                self._send_json(HTTPStatus.OK, rpc_resp)
            except Exception as exc:
                self._send_json(HTTPStatus.OK, {"ok": False, "error": str(exc)})
            return

        if path == "/api/import/code":
            try:
                xml_text = self.server.poe_importer.decode_code_or_url(str(payload.get("code") or ""))
                rpc_resp = self.server.engine.call_rpc(
                    "import_build_xml",
                    {
                        "xml": xml_text,
                        "name": payload.get("buildName") or "Imported",
                        "save": payload.get("save", True),
                    },
                )
                self._send_json(HTTPStatus.OK, rpc_resp)
            except Exception as exc:
                self._send_json(HTTPStatus.OK, {"ok": False, "error": str(exc)})
            return

        method = payload.get("method")
        if not isinstance(method, str) or not method.strip():
            self._send_json(
                HTTPStatus.BAD_REQUEST,
                {"ok": False, "error": "Missing or invalid 'method' field (expected non-empty string)."},
            )
            return

        params = payload.get("params", {})
        if params is None:
            params = {}
        elif not isinstance(params, (dict, list)):
            self._send_json(
                HTTPStatus.BAD_REQUEST,
                {"ok": False, "error": "'params' must be a JSON object or array."},
            )
            return

        try:
            response = self.server.engine.call_rpc(method.strip(), params)
        except EngineError as exc:
            self._send_json(
                HTTPStatus.INTERNAL_SERVER_ERROR,
                {"ok": False, "error": str(exc)},
            )
            return
        except Exception as exc:  # pragma: no cover - defensive fallback
            sys.stderr.write(f"[studio] Unexpected RPC error for '{method}': {exc}\n")
            sys.stderr.flush()
            self._send_json(
                HTTPStatus.INTERNAL_SERVER_ERROR,
                {"ok": False, "error": f"Internal server error: {exc}"},
            )
            return

        self._send_json(HTTPStatus.OK, response)


def parse_args(argv: list[str] | None = None) -> argparse.Namespace:
    parser = argparse.ArgumentParser(
        description="Plan of Exile 2 lightweight HTTP+JSON server (127.0.0.1 only)."
    )
    parser.add_argument(
        "--port",
        type=int,
        default=DEFAULT_PORT,
        help=f"Local TCP port to bind on {HOST} (default: {DEFAULT_PORT}).",
    )
    parser.add_argument(
        "--open",
        action="store_true",
        help="Open the Studio UI in the default web browser once the engine is ready.",
    )
    return parser.parse_args(argv)


def main(argv: list[str] | None = None) -> int:
    args = parse_args(argv)
    if not (1 <= args.port <= 65535):
        sys.stderr.write(f"[studio] Error: invalid port {args.port} (must be 1..65535)\n")
        return 2

    engine = PoBEngine()
    try:
        http_server = StudioHTTPServer((HOST, args.port), StudioRequestHandler, engine=engine)
    except OSError as exc:
        sys.stderr.write(f"[studio] Error: could not bind http://{HOST}:{args.port}: {exc}\n")
        return 1

    stop_event = threading.Event()

    def _handle_signal(_signum: int, _frame: Any) -> None:
        if not stop_event.is_set():
            stop_event.set()
            engine.request_stop()

    signal.signal(signal.SIGINT, _handle_signal)
    signal.signal(signal.SIGTERM, _handle_signal)

    server_thread = threading.Thread(
        target=http_server.serve_forever,
        kwargs={"poll_interval": 0.25},
        name="studio-http-server",
        daemon=True,
    )
    server_thread.start()

    url = f"http://{HOST}:{args.port}/"
    sys.stderr.write(f"[studio] HTTP server listening on {url} (warming up PoB2 engine...)\n")
    sys.stderr.flush()

    exit_code = 0
    try:
        ready_info = engine.start()
        sys.stderr.write(
            f"[studio] PoB2 engine ready: {json.dumps(_sanitize_json_numbers(ready_info), allow_nan=False)}\n"
        )
        sys.stderr.flush()

        if args.open and not stop_event.is_set():
            webbrowser.open(url)

        while not stop_event.is_set():
            stop_event.wait(0.5)
    except EngineError as exc:
        if not stop_event.is_set():
            sys.stderr.write(f"[studio] Engine startup failed:\n{exc}\n")
            sys.stderr.flush()
            exit_code = 1
    except KeyboardInterrupt:
        stop_event.set()
    finally:
        engine.stop()
        http_server.shutdown()
        http_server.server_close()
        server_thread.join(timeout=2.0)

    return exit_code


if __name__ == "__main__":
    sys.exit(main())

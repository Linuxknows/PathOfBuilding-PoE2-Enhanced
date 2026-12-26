"""Live In-Game Telemetry, Client.txt Watcher, Global Ctrl+C Item Scanner & Overlay Manager.

100% Grinding Gear Games Terms-of-Service compliant:
  - ZERO game memory reading, ZERO DLL injection, ZERO packet hooking.
  - Tails Path of Exile 2's official `Client.txt` log file for zone changes & level-ups.
  - Watches the system clipboard for Path of Exile 2's built-in `Ctrl+C` item copies and
    evaluates EVERY live stat change in ~15 ms via the warm PoB2 LuaJIT engine.
  - Diffs live build changes made inside Plan of Exile 2 and streams all updates over
    `/api/live/events` (SSE) + `/api/live/state` to the always-on-top In-Game HUD Overlay.
"""
from __future__ import annotations

from collections import deque
import hashlib
import json
import os
from pathlib import Path
import queue
import re
import shutil
import subprocess
import sys
import threading
import time
from typing import Any


ZONE_RE = re.compile(r"\]\s*:\s*You have entered\s+(.+?)\.\s*$")
LEVEL_RE = re.compile(r"\]\s*:\s*(.+?)\s+\(([^)]+)\)\s+is now level\s+(\d+)", re.IGNORECASE)
BOSS_ZONE_HINTS = (
    "pinnacle",
    "arbiter",
    "citadel",
    "simulacrum",
    "twisted domain",
    "king in the mists",
    "olroth",
    "xesh",
    "trialmaster",
    "zarokh",
    "sekhemas",
    "chaos",
    "boss",
)

STAT_DIFF_FIELDS: list[tuple[str, str, str, bool]] = [
    ("combinedDps", "Combined DPS", "num", True),
    ("hitDps", "Hit DPS", "num", True),
    ("dotDps", "DoT DPS", "num", True),
    ("poisonMaxStackDps", "Max-Stack Poison", "num", True),
    ("ehp", "Total EHP", "num", True),
    ("life", "Max Life", "int", True),
    ("lifeRegen", "Life Regen/s", "dec", True),
    ("evasion", "Evasion", "int", True),
    ("armour", "Armour", "int", True),
    ("es", "Energy Shield", "int", True),
    ("esRegen", "ES Regen/s", "dec", True),
    ("mana", "Max Mana", "int", True),
    ("manaRegen", "Mana Regen/s", "dec", True),
    ("spirit", "Spirit", "int", True),
    ("fireRes", "Fire Res", "pct", True),
    ("coldRes", "Cold Res", "pct", True),
    ("lightRes", "Light Res", "pct", True),
    ("chaosRes", "Chaos Res", "pct", True),
    ("movementSpeed", "Move Speed", "pct", True),
    ("physMaxHit", "Phys Max Hit", "int", True),
    ("fireMaxHit", "Fire Max Hit", "int", True),
    ("coldMaxHit", "Cold Max Hit", "int", True),
    ("lightMaxHit", "Light Max Hit", "int", True),
    ("chaosMaxHit", "Chaos Max Hit", "int", True),
]


def find_poe2_client_log() -> Path | None:
    """Locate Path of Exile 2's Client.txt log file across Linux, Windows, and macOS."""
    env_override = os.environ.get("POE2_CLIENT_LOG", "").strip()
    if env_override:
        p = Path(env_override).expanduser()
        if p.is_file():
            return p

    home = Path.home()
    candidates: list[Path] = []
    if sys.platform.startswith("linux"):
        candidates.extend([
            home / ".local/share/Steam/steamapps/common/Path of Exile 2/logs/Client.txt",
            home / ".steam/steam/steamapps/common/Path of Exile 2/logs/Client.txt",
            home / ".var/app/com.valvesoftware.Steam/.local/share/Steam/steamapps/common/Path of Exile 2/logs/Client.txt",
            home / ".local/share/Steam/steamapps/compatdata/2694490/pfx/drive_c/Program Files (x86)/Grinding Gear Games/Path of Exile 2/logs/Client.txt",
        ])
    elif sys.platform == "win32":
        for drive in ("C:", "D:", "E:", "F:"):
            candidates.extend([
                Path(f"{drive}/Program Files (x86)/Steam/steamapps/common/Path of Exile 2/logs/Client.txt"),
                Path(f"{drive}/SteamLibrary/steamapps/common/Path of Exile 2/logs/Client.txt"),
                Path(f"{drive}/Program Files (x86)/Grinding Gear Games/Path of Exile 2/logs/Client.txt"),
                Path(f"{drive}/Games/Path of Exile 2/logs/Client.txt"),
            ])
    elif sys.platform == "darwin":
        candidates.extend([
            home / "Library/Application Support/Steam/steamapps/common/Path of Exile 2/logs/Client.txt",
            home / "Library/Application Support/Grinding Gear Games/Path of Exile 2/logs/Client.txt",
        ])

    for c in candidates:
        try:
            if c.is_file():
                return c
        except OSError:
            continue
    return None


def read_system_clipboard() -> str:
    """Read plain text from the OS clipboard safely (works even while PoE 2 has focus)."""
    if sys.platform.startswith("linux"):
        # 1) KDE Plasma 6 Klipper D-Bus (works globally on Wayland without window focus!)
        for bus_bin in ("qdbus6", "qdbus"):
            if shutil.which(bus_bin):
                try:
                    res = subprocess.run(
                        [bus_bin, "org.kde.klipper", "/klipper", "getClipboardContents"],
                        capture_output=True,
                        text=True,
                        timeout=0.6,
                    )
                    if res.returncode == 0:
                        return res.stdout
                except Exception:
                    pass
                break
        # 2) wl-paste (Wayland)
        if shutil.which("wl-paste"):
            try:
                res = subprocess.run(
                    ["wl-paste", "--no-newline"],
                    capture_output=True,
                    text=True,
                    timeout=0.6,
                )
                if res.returncode == 0:
                    return res.stdout
            except Exception:
                pass
        # 3) xclip / xsel (X11)
        if shutil.which("xclip"):
            try:
                res = subprocess.run(
                    ["xclip", "-o", "-selection", "clipboard"],
                    capture_output=True,
                    text=True,
                    timeout=0.6,
                )
                if res.returncode == 0:
                    return res.stdout
            except Exception:
                pass
        return ""

    if sys.platform == "darwin":
        try:
            res = subprocess.run(["pbpaste"], capture_output=True, text=True, timeout=0.6)
            return res.stdout if res.returncode == 0 else ""
        except Exception:
            return ""

    if sys.platform == "win32":
        try:
            import ctypes

            CF_UNICODETEXT = 13
            user32 = ctypes.windll.user32  # type: ignore[attr-defined]
            kernel32 = ctypes.windll.kernel32  # type: ignore[attr-defined]
            if not user32.OpenClipboard(0):
                return ""
            try:
                handle = user32.GetClipboardData(CF_UNICODETEXT)
                if not handle:
                    return ""
                ptr = kernel32.GlobalLock(handle)
                if not ptr:
                    return ""
                try:
                    return ctypes.wstring_at(ptr)
                finally:
                    kernel32.GlobalUnlock(handle)
            finally:
                user32.CloseClipboard()
        except Exception:
            return ""

    return ""


def is_poe2_item_clipboard(text: str) -> bool:
    if not text or len(text) < 25 or len(text) > 12000:
        return False
    return ("Item Class:" in text or "Rarity:" in text) and "--------" in text


def _fmt_diff_val(val: float, kind: str) -> str:
    sign = "+" if val > 0 else ""
    if kind == "pct":
        return f"{sign}{val:.0f}%"
    if kind == "int":
        return f"{sign}{int(round(val)):,}"
    if kind == "dec":
        return f"{sign}{val:.1f}"
    av = abs(val)
    if av >= 1_000_000:
        return f"{sign}{val / 1_000_000:.2f}M"
    if av >= 10_000:
        return f"{sign}{val / 1_000:.1f}k"
    return f"{sign}{int(round(val)):,}"


def compute_summary_diffs(before: dict[str, Any] | None, after: dict[str, Any] | None) -> list[dict[str, Any]]:
    if not before or not after:
        return []
    changes: list[dict[str, Any]] = []
    for key, label, kind, higher_better in STAT_DIFF_FIELDS:
        v0 = before.get(key)
        v1 = after.get(key)
        if v0 is None or v1 is None:
            continue
        try:
            f0, f1 = float(v0), float(v1)
        except (TypeError, ValueError):
            continue
        diff = f1 - f0
        thresh = 0.09 if kind == "dec" else 0.5
        if abs(diff) < thresh:
            continue
        pct = ((diff / abs(f0)) * 100.0) if abs(f0) > 1e-6 else None
        good = (diff > 0) if higher_better else (diff < 0)
        changes.append({
            "key": key,
            "label": label,
            "before": f0,
            "after": f1,
            "diff": round(diff, 2),
            "formatted": _fmt_diff_val(diff, kind),
            "pct": round(pct, 1) if pct is not None and kind not in ("pct",) else None,
            "good": good,
        })
    return changes


class LiveOverlayHub:
    """Tracks live build stats, stat-change history, Client.txt events, Ctrl+C clipboard scans, and the HUD window."""

    def __init__(self, engine: Any, economy_client: Any, server_port: int, studio_dir: Path) -> None:
        self.engine = engine
        self.economy_client = economy_client
        self.server_port = server_port
        self.studio_dir = studio_dir

        self._lock = threading.Lock()
        self._stop = threading.Event()
        self._subscribers: list[queue.Queue[str]] = []

        self._build_meta: dict[str, Any] = {}
        self._last_summary: dict[str, Any] | None = None
        self._stat_changes: deque[dict[str, Any]] = deque(maxlen=40)
        self._last_scan: dict[str, Any] | None = None
        self._game_events: deque[dict[str, Any]] = deque(maxlen=30)
        self._current_zone: str = ""
        self._in_boss_zone: bool = False
        self._client_log_path: Path | None = find_poe2_client_log()

        self._clipboard_enabled: bool = True
        self._last_clip_hash: str = ""

        self._overlay_proc: subprocess.Popen[Any] | None = None
        self._overlay_settings: dict[str, Any] = {
            "anchor": "top-right",
            "opacity": 0.90,
            "clickThrough": False,
            "compact": False,
            "clipboardScan": True,
        }

        self._log_thread = threading.Thread(target=self._watch_client_log, name="poe2-client-log", daemon=True)
        self._clip_thread = threading.Thread(target=self._watch_clipboard, name="poe2-clip-scan", daemon=True)
        self._log_thread.start()
        self._clip_thread.start()

    def stop(self) -> None:
        self._stop.set()
        self.stop_overlay()

    # ---------------- SSE Pub/Sub ----------------
    def subscribe(self) -> queue.Queue[str]:
        q: queue.Queue[str] = queue.Queue(maxsize=64)
        with self._lock:
            self._subscribers.append(q)
        return q

    def unsubscribe(self, q: queue.Queue[str]) -> None:
        with self._lock:
            if q in self._subscribers:
                self._subscribers.remove(q)

    def _broadcast(self, event_type: str, data: dict[str, Any]) -> None:
        payload = f"event: {event_type}\ndata: {json.dumps(data, separators=(',', ':'))}\n\n"
        with self._lock:
            dead: list[queue.Queue[str]] = []
            for q in self._subscribers:
                try:
                    q.put_nowait(payload)
                except queue.Full:
                    try:
                        q.get_nowait()
                        q.put_nowait(payload)
                    except Exception:
                        dead.append(q)
            for q in dead:
                if q in self._subscribers:
                    self._subscribers.remove(q)

    # ---------------- Build State & Live Stat Diffs ----------------
    def on_rpc_result(self, method: str, response: dict[str, Any]) -> None:
        if not isinstance(response, dict) or not response.get("ok"):
            return
        res = response.get("result")
        if not isinstance(res, dict):
            return
        st = res.get("state") if isinstance(res.get("state"), dict) else (res if "stats" in res and "character" in res else None)
        if not st or not isinstance(st.get("stats"), dict):
            return

        new_summary = st["stats"]
        char = st.get("character") or {}
        meta = {
            "buildName": str(st.get("buildName") or char.get("name") or "Build"),
            "className": str(char.get("className") or ""),
            "ascendClassName": str(char.get("ascendClassName") or ""),
            "level": int(char.get("level") or 1),
            "mainSkillName": str(char.get("mainSkillName") or st.get("mainSkillName") or ""),
            "activeWeaponSet": int(char.get("weaponSet") or st.get("activeWeaponSet") or 1),
        }

        with self._lock:
            prev_meta = self._build_meta
            prev_summary = self._last_summary
            switched_build = bool(prev_meta) and prev_meta.get("buildName") != meta.get("buildName")
            self._build_meta = meta
            self._last_summary = dict(new_summary)

            changes = [] if switched_build else compute_summary_diffs(prev_summary, new_summary)
            entry = None
            if changes:
                entry = {
                    "ts": int(time.time() * 1000),
                    "source": method,
                    "label": self._friendly_method_label(method),
                    "changes": changes[:10],
                }
                self._stat_changes.appendleft(entry)

        self._broadcast("state", self.get_snapshot())
        if entry:
            self._broadcast("stat_change", entry)

    @staticmethod
    def _friendly_method_label(method: str) -> str:
        labels = {
            "equip_item": "Equipped Gear",
            "unequip_slot": "Unequipped Slot",
            "set_weapon_set": "Swapped Weapon Set",
            "slot_rune": "Socketed Rune / Soul Core",
            "remove_rune": "Removed Rune",
            "update_mod_roll": "Adjusted Item Roll",
            "toggle_condition": "Toggled Conditional Mod",
            "paste_item_text": "Imported Item",
            "toggle_tree_node": "Passive Tree Changed",
            "skill_action": "Skills / Supports Changed",
            "set_config": "Build Config Updated",
            "toggle_flask": "Toggled Flask / Charm",
            "set_main_skill": "Changed Main Skill",
            "undo": "Undo",
            "redo": "Redo",
        }
        return labels.get(method, method.replace("_", " ").title())

    def get_snapshot(self) -> dict[str, Any]:
        with self._lock:
            return {
                "meta": dict(self._build_meta),
                "summary": dict(self._last_summary) if self._last_summary else None,
                "statChanges": list(self._stat_changes)[:12],
                "lastScan": self._last_scan,
                "gameEvents": list(self._game_events)[:10],
                "zone": self._current_zone,
                "inBossZone": self._in_boss_zone,
                "clientLogDetected": self._client_log_path is not None,
                "clientLogPath": str(self._client_log_path) if self._client_log_path else "",
                "overlayRunning": self.is_overlay_running(),
                "overlaySettings": dict(self._overlay_settings),
            }

    def clear_scan(self) -> None:
        with self._lock:
            self._last_scan = None
        self._broadcast("state", self.get_snapshot())

    def update_settings(self, patch: dict[str, Any]) -> dict[str, Any]:
        with self._lock:
            for k in ("anchor", "opacity", "clickThrough", "compact", "clipboardScan"):
                if k in patch:
                    self._overlay_settings[k] = patch[k]
            self._clipboard_enabled = bool(self._overlay_settings.get("clipboardScan", True))
            cur = dict(self._overlay_settings)
        self._broadcast("settings", cur)
        return cur

    # ---------------- Manual / Clipboard Item Evaluation ----------------
    def scan_raw_item(self, raw_text: str, source: str = "clipboard") -> dict[str, Any]:
        rpc = self.engine.call_rpc(
            "preview_delta",
            {"rawText": raw_text, "slotName": "AUTO", "carryAugments": True},
        )
        if not rpc.get("ok"):
            raise RuntimeError(str(rpc.get("error") or "Failed to evaluate item"))
        res = rpc.get("result") or {}
        item = res.get("item") or {}
        delta = res.get("delta") or {}

        # Optional quick price check from cached economy overview
        price = None
        try:
            price = self.economy_client.quick_price_lookup(
                str(item.get("title") or item.get("name") or ""),
                str(item.get("baseName") or ""),
            )
        except Exception:
            price = None

        scan_obj = {
            "ts": int(time.time() * 1000),
            "source": source,
            "slotName": str(res.get("slotName") or ""),
            "replacedName": str(res.get("replacedName") or ""),
            "item": {
                "name": str(item.get("title") or item.get("name") or "Unknown Item"),
                "baseName": str(item.get("baseName") or ""),
                "rarity": str(item.get("rarity") or "RARE"),
                "dps": item.get("dps"),
            },
            "delta": {
                "dpsDelta": delta.get("dpsDelta", 0),
                "dpsPct": delta.get("dpsPct", 0),
                "ehpDelta": delta.get("ehpDelta", 0),
                "ehpPct": delta.get("ehpPct", 0),
                "poisonDelta": delta.get("poisonDelta", 0),
                "poisonPct": delta.get("poisonPct", 0),
                "compareLines": (delta.get("compareLines") or [])[:18],
            },
            "price": price,
            "rawText": raw_text,
        }
        with self._lock:
            self._last_scan = scan_obj
        self._broadcast("clipboard_scan", scan_obj)
        return scan_obj

    # ---------------- Background Client.txt Watcher ----------------
    def _watch_client_log(self) -> None:
        pos = 0
        opened_path: Path | None = None
        while not self._stop.is_set():
            try:
                if self._client_log_path is None or not self._client_log_path.is_file():
                    self._client_log_path = find_poe2_client_log()
                    opened_path = None
                    self._stop.wait(5.0)
                    continue

                if opened_path != self._client_log_path:
                    opened_path = self._client_log_path
                    try:
                        # Start from end of file (tail only live events) — also scan last 8KB for current zone
                        size = opened_path.stat().st_size
                        with opened_path.open("rb") as f:
                            f.seek(max(0, size - 8192))
                            tail_txt = f.read().decode("utf-8", errors="replace")
                            for ln in tail_txt.splitlines():
                                m = ZONE_RE.search(ln)
                                if m:
                                    z = m.group(1).strip()
                                    with self._lock:
                                        self._current_zone = z
                                        self._in_boss_zone = any(h in z.lower() for h in BOSS_ZONE_HINTS)
                            pos = size
                    except OSError:
                        pos = 0

                size = opened_path.stat().st_size
                if size < pos:
                    pos = 0
                if size > pos:
                    with opened_path.open("rb") as f:
                        f.seek(pos)
                        chunk = f.read(min(65536, size - pos)).decode("utf-8", errors="replace")
                        pos = f.tell()
                    for ln in chunk.splitlines():
                        self._parse_client_log_line(ln)
            except Exception:
                pass
            self._stop.wait(1.0)

    def _parse_client_log_line(self, line: str) -> None:
        mz = ZONE_RE.search(line)
        if mz:
            zone = mz.group(1).strip()
            is_boss = any(h in zone.lower() for h in BOSS_ZONE_HINTS)
            ev = {"ts": int(time.time() * 1000), "type": "zone", "text": f"Entered {zone}", "zone": zone, "boss": is_boss}
            with self._lock:
                self._current_zone = zone
                self._in_boss_zone = is_boss
                self._game_events.appendleft(ev)
            self._broadcast("game_event", ev)
            self._broadcast("state", self.get_snapshot())
            return

        ml = LEVEL_RE.search(line)
        if ml:
            char_name, asc, lvl = ml.group(1).strip(), ml.group(2).strip(), int(ml.group(3))
            ev = {
                "ts": int(time.time() * 1000),
                "type": "level_up",
                "text": f"Level Up! {char_name} ({asc}) → Lv {lvl}",
                "level": lvl,
            }
            with self._lock:
                self._game_events.appendleft(ev)
            self._broadcast("game_event", ev)
            self._broadcast("state", self.get_snapshot())

    # ---------------- Background Clipboard Watcher ----------------
    def _watch_clipboard(self) -> None:
        # Seed initial clipboard hash so existing clipboard contents don't trigger on startup
        try:
            init_txt = read_system_clipboard()
            if init_txt:
                self._last_clip_hash = hashlib.sha256(init_txt.encode("utf-8", errors="ignore")).hexdigest()
        except Exception:
            pass

        while not self._stop.is_set():
            try:
                with self._lock:
                    enabled = self._clipboard_enabled
                    has_build = self._last_summary is not None
                if enabled and has_build:
                    txt = read_system_clipboard()
                    if txt:
                        h = hashlib.sha256(txt.encode("utf-8", errors="ignore")).hexdigest()
                        if h != self._last_clip_hash:
                            self._last_clip_hash = h
                            if is_poe2_item_clipboard(txt):
                                try:
                                    self.scan_raw_item(txt, source="clipboard")
                                except Exception:
                                    pass
            except Exception:
                pass
            self._stop.wait(0.45)

    # ---------------- Floating In-Game HUD Overlay Process ----------------
    def is_overlay_running(self) -> bool:
        proc = self._overlay_proc
        return proc is not None and proc.poll() is None

    def launch_overlay(self) -> dict[str, Any]:
        with self._lock:
            if self.is_overlay_running():
                return {"running": True, "alreadyOpen": True}
            overlay_script = self.studio_dir / "overlay_window.py"
            if not overlay_script.is_file():
                raise RuntimeError("Overlay script not found.")
            url = f"http://127.0.0.1:{self.server_port}/web/overlay.html"
            if getattr(sys, "frozen", False):
                cmd = [sys.executable, "--overlay-url", url]
            else:
                cmd = [sys.executable, str(overlay_script), "--url", url]
            popen_kwargs: dict[str, Any] = {
                "stdin": subprocess.DEVNULL,
                "stdout": subprocess.DEVNULL,
                "stderr": subprocess.DEVNULL,
            }
            if os.name == "nt":
                popen_kwargs["creationflags"] = getattr(subprocess, "CREATE_NO_WINDOW", 0x08000000)
            self._overlay_proc = subprocess.Popen(cmd, **popen_kwargs)
        self._broadcast("state", self.get_snapshot())
        return {"running": True, "alreadyOpen": False}

    def stop_overlay(self) -> dict[str, Any]:
        with self._lock:
            proc = self._overlay_proc
            self._overlay_proc = None
        if proc is not None and proc.poll() is None:
            try:
                proc.terminate()
                proc.wait(timeout=1.5)
            except Exception:
                try:
                    proc.kill()
                except Exception:
                    pass
        self._broadcast("state", self.get_snapshot())
        return {"running": False}

#!/usr/bin/env python3
"""Path of Exile 2 Account, Character, Share Code & URL Importer for PoE 2 Build Studio.

Reuses PoB2's existing OAuth token in `src/Settings.xml` (refreshing via GGG's
official OAuth endpoint if expired) and supports:
  1. Official PoE 2 Account OAuth sign-in & character list/download
  2. PoB2 Base64 Share Codes and URLs (pobb.in, pastebin, raw XML)
"""
from __future__ import annotations

import base64
import hashlib
import html
import ipaddress
import json
import os
import re
import secrets
import socket
import threading
import time
import urllib.error
import urllib.parse
import urllib.request
import webbrowser
import xml.etree.ElementTree as ET
import zlib
from http.server import BaseHTTPRequestHandler, HTTPServer
from pathlib import Path
from typing import Any

USER_AGENT = "OAuth pob/2.0 (contact: PathOfBuilding-PoE2-Studio)"
POE_API_BASE = "https://api.pathofexile.com"
POE_TOKEN_URL = "https://www.pathofexile.com/oauth/token"
POE_AUTH_URL = "https://www.pathofexile.com/oauth/authorize"
POE_CLIENT_ID = "pob"
POE_SCOPES = "account:profile account:leagues account:characters account:trade"
POE_OAUTH_PORTS = (49082, 49083, 49084)

MAX_IMPORT_BYTES = 5 * 1024 * 1024  # 5 MiB
OAUTH_CALLBACK_TIMEOUT_SECONDS = 180.0
ALLOWED_IMPORT_HOSTS = frozenset({
    "pobb.in",
    "www.pobb.in",
    "pastebin.com",
    "www.pastebin.com",
    "raw.githubusercontent.com",
    "gist.githubusercontent.com",
})


def _is_public_ip(ip_str: str) -> bool:
    addr = ipaddress.ip_address(ip_str)
    if isinstance(addr, ipaddress.IPv6Address) and addr.ipv4_mapped is not None:
        addr = addr.ipv4_mapped
    return (
        addr.is_global
        and not addr.is_private
        and not addr.is_loopback
        and not addr.is_link_local
        and not addr.is_multicast
        and not addr.is_reserved
        and not addr.is_unspecified
    )


def _validate_import_url(url: str) -> str:
    """Validate that an import URL is HTTPS, on the host allowlist, and resolves to global public IPs."""
    if not url or len(url) > 2048:
        raise ValueError("Invalid import URL.")
    if any(ord(c) < 32 or ord(c) == 127 or c.isspace() for c in url):
        raise ValueError("Import URL contains forbidden whitespace or control characters.")
    parsed = urllib.parse.urlsplit(url)
    if parsed.scheme.lower() != "https":
        raise ValueError("Only https:// URLs from allowed build-sharing hosts are supported.")
    if parsed.username is not None or parsed.password is not None:
        raise ValueError("Import URL must not contain credentials.")
    try:
        port = parsed.port
    except ValueError as exc:
        raise ValueError("Invalid port in import URL.") from exc
    if port is not None and port != 443:
        raise ValueError("Only standard HTTPS port 443 is allowed for build imports.")
    host = (parsed.hostname or "").lower()
    if host not in ALLOWED_IMPORT_HOSTS:
        raise ValueError(f"Host '{host or 'unknown'}' is not on the allowed build import host list.")

    try:
        infos = socket.getaddrinfo(host, 443, type=socket.SOCK_STREAM)
    except OSError as exc:
        raise RuntimeError(f"Failed to resolve host '{host}': {exc}") from exc
    if not infos:
        raise RuntimeError(f"No DNS addresses resolved for host '{host}'.")

    for info in infos:
        ip_str = info[4][0]
        try:
            if not _is_public_ip(ip_str):
                raise ValueError(f"Blocked non-public address resolved for '{host}'.")
        except ValueError:
            raise
    return url


class _SafeImportRedirectHandler(urllib.request.HTTPRedirectHandler):
    """Validates every HTTP redirect target against HTTPS + host allowlist + public IP checks."""

    def redirect_request(self, req, fp, code, msg, headers, newurl):  # type: ignore[override]
        resolved_url = urllib.parse.urljoin(req.full_url, newurl)
        _validate_import_url(resolved_url)
        return super().redirect_request(req, fp, code, msg, headers, resolved_url)


_SAFE_IMPORT_OPENER = urllib.request.build_opener(_SafeImportRedirectHandler())


class _ReusableOAuthHTTPServer(HTTPServer):
    allow_reuse_address = True


class PoEImporter:
    def __init__(self, settings_xml: Path) -> None:
        self.settings_xml = settings_xml
        self._lock = threading.RLock()
        self._oauth_server: HTTPServer | None = None
        self._oauth_timer: threading.Timer | None = None
        self._rate_limited_until: float = 0.0
        self._char_list_cache: tuple[float, list[dict[str, Any]]] | None = None
        self._char_detail_cache: dict[str, tuple[float, dict[str, Any]]] = {}

    # ---------------- Settings.xml Token Storage ----------------
    def _read_tokens(self) -> dict[str, Any]:
        with self._lock:
            info: dict[str, Any] = {
                "accountName": "",
                "realm": "poe2",
                "token": "",
                "refreshToken": "",
                "expiry": 0,
            }
            if not self.settings_xml.is_file():
                return info
            try:
                tree = ET.parse(self.settings_xml)
                root = tree.getroot()
                acc = root.find("Accounts")
                if acc is not None:
                    info["accountName"] = acc.attrib.get("lastAccountName", "")
                    info["realm"] = acc.attrib.get("lastRealm", "poe2") or "poe2"
                    info["token"] = acc.attrib.get("lastToken", "")
                    info["refreshToken"] = acc.attrib.get("lastRefreshToken", "")
                    try:
                        info["expiry"] = int(float(acc.attrib.get("tokenExpiry", "0") or "0"))
                    except ValueError:
                        info["expiry"] = 0
            except Exception:
                pass
            return info

    def _save_tokens(self, token: str, refresh_token: str, expiry: int, account_name: str | None = None) -> None:
        with self._lock:
            self.settings_xml.parent.mkdir(parents=True, exist_ok=True)
            if self.settings_xml.is_file():
                raw = self.settings_xml.read_text(encoding="utf-8")
                try:
                    tree = ET.fromstring(raw)
                except ET.ParseError:
                    tree = ET.fromstring("<PathOfBuilding2><Accounts/></PathOfBuilding2>")
            else:
                tree = ET.fromstring("<PathOfBuilding2><Accounts/></PathOfBuilding2>")

            acc = tree.find("Accounts")
            if acc is None:
                acc = ET.SubElement(tree, "Accounts")
            acc.attrib["lastToken"] = token
            if refresh_token:
                acc.attrib["lastRefreshToken"] = refresh_token
            acc.attrib["tokenExpiry"] = str(int(expiry))
            if account_name:
                acc.attrib["lastAccountName"] = account_name
            acc.attrib["lastRealm"] = "poe2"

            xml_bytes = ET.tostring(tree, encoding="utf-8", xml_declaration=True)
            tmp_path = (
                self.settings_xml.parent
                / f".{self.settings_xml.name}.{os.getpid()}.{threading.get_ident()}.tmp"
            )
            fd = os.open(tmp_path, os.O_WRONLY | os.O_CREAT | os.O_TRUNC, 0o600)
            try:
                try:
                    os.fchmod(fd, 0o600)
                except (AttributeError, OSError):
                    pass
                with os.fdopen(fd, "wb") as f:
                    f.write(xml_bytes)
                    f.flush()
                    os.fsync(f.fileno())
                try:
                    os.chmod(tmp_path, 0o600)
                except OSError:
                    pass
                os.replace(tmp_path, self.settings_xml)
            except Exception:
                try:
                    tmp_path.unlink(missing_ok=True)
                except OSError:
                    pass
                raise

    def get_auth_status(self) -> dict[str, Any]:
        t = self._read_tokens()
        has_token = bool(t["token"] or t["refreshToken"])
        expired = bool(t["expiry"] and time.time() >= t["expiry"] - 60)
        return {
            "signedIn": has_token,
            "accountName": t["accountName"],
            "expired": expired and not bool(t["refreshToken"]),
            "hasRefresh": bool(t["refreshToken"]),
        }

    def _ensure_valid_token(self, force_refresh: bool = False) -> str:
        with self._lock:
            t = self._read_tokens()
            token = t["token"]
            refresh = t["refreshToken"]
            expiry = t["expiry"]

            if not force_refresh and token and (expiry == 0 or time.time() < expiry - 60):
                return token

            if refresh:
                form = urllib.parse.urlencode(
                    {
                        "client_id": POE_CLIENT_ID,
                        "grant_type": "refresh_token",
                        "refresh_token": refresh,
                    }
                ).encode("utf-8")
                req = urllib.request.Request(
                    POE_TOKEN_URL,
                    data=form,
                    headers={
                        "User-Agent": USER_AGENT,
                        "Content-Type": "application/x-www-form-urlencoded",
                    },
                )
                try:
                    with urllib.request.urlopen(req, timeout=15) as resp:
                        raw = resp.read(MAX_IMPORT_BYTES + 1)
                        if len(raw) > MAX_IMPORT_BYTES:
                            raise RuntimeError("OAuth token response exceeded size limit.")
                        body = json.loads(raw.decode("utf-8"))
                    new_tok = body.get("access_token") or ""
                    if not new_tok:
                        raise RuntimeError("OAuth refresh response missing access_token.")
                    new_ref = body.get("refresh_token") or refresh
                    exp_in = int(body.get("expires_in") or 3600)
                    self._save_tokens(new_tok, new_ref, int(time.time()) + exp_in, body.get("username"))
                    return new_tok
                except Exception as exc:
                    raise RuntimeError(f"PoE OAuth token refresh failed ({exc}). Please sign in again.") from exc

            raise RuntimeError("Not signed in to Path of Exile. Click 'Sign in with Path of Exile' first.")

    # ---------------- Official PoE 2 Character API ----------------
    def _api_get(self, endpoint: str, _retried: bool = False, _rate_retried: bool = False) -> dict[str, Any]:
        now = time.time()
        wait_left = self._rate_limited_until - now
        if wait_left > 0.25:
            secs = max(1, int(wait_left + 0.99))
            raise RuntimeError(
                f"Path of Exile API rate limit cooldown — please wait {secs}s before trying again."
            )

        token = self._ensure_valid_token(force_refresh=_retried)
        url = f"{POE_API_BASE}{endpoint}"
        req = urllib.request.Request(
            url,
            headers={
                "Authorization": f"Bearer {token}",
                "User-Agent": USER_AGENT,
                "Accept": "application/json",
            },
        )
        try:
            with urllib.request.urlopen(req, timeout=20) as resp:
                raw = resp.read(MAX_IMPORT_BYTES + 1)
                if len(raw) > MAX_IMPORT_BYTES:
                    raise RuntimeError("Path of Exile API response exceeded size limit.")
                return json.loads(raw.decode("utf-8"))
        except urllib.error.HTTPError as exc:
            body = exc.read(400).decode("utf-8", "ignore")[:300]
            if exc.code == 401:
                if not _retried and self._read_tokens().get("refreshToken"):
                    return self._api_get(endpoint, _retried=True, _rate_retried=_rate_retried)
                raise RuntimeError("Path of Exile session expired (401). Please click 'Sign in with Path of Exile'.") from exc
            if exc.code == 429:
                retry_hdr = exc.headers.get("Retry-After") if exc.headers else None
                try:
                    retry_after = max(1, min(300, int(float(retry_hdr)))) if retry_hdr else 15
                except (TypeError, ValueError):
                    retry_after = 15
                if not _rate_retried and retry_after <= 4:
                    time.sleep(retry_after + 0.25)
                    return self._api_get(endpoint, _retried=_retried, _rate_retried=True)
                self._rate_limited_until = time.time() + retry_after
                raise RuntimeError(
                    f"Path of Exile API rate limit reached — GGG requires waiting {retry_after}s before retrying."
                ) from exc
            raise RuntimeError(f"Path of Exile API error {exc.code}: {body or exc.reason}") from exc
        except urllib.error.URLError as exc:
            raise RuntimeError(f"Could not reach api.pathofexile.com: {exc.reason}") from exc

    def list_characters(self) -> dict[str, Any]:
        now = time.time()
        with self._lock:
            cached = self._char_list_cache
        if cached and (now - cached[0]) < 60.0:
            return {"characters": cached[1], "auth": self.get_auth_status(), "cached": True}
        try:
            data = self._api_get("/character/poe2")
        except RuntimeError:
            if cached:
                return {"characters": cached[1], "auth": self.get_auth_status(), "cached": True}
            raise
        chars = data.get("characters") or []
        cleaned = []
        for c in chars:
            cleaned.append(
                {
                    "name": c.get("name") or "",
                    "class": c.get("class") or "",
                    "league": c.get("league") or "",
                    "level": int(c.get("level") or 1),
                    "realm": c.get("realm") or "poe2",
                }
            )
        cleaned.sort(key=lambda x: (-x["level"], x["name"].lower()))
        with self._lock:
            self._char_list_cache = (time.time(), cleaned)
        return {"characters": cleaned, "auth": self.get_auth_status()}

    def fetch_character(self, char_name: str) -> dict[str, Any]:
        if not char_name:
            raise ValueError("Character name is required.")
        now = time.time()
        with self._lock:
            cached = self._char_detail_cache.get(char_name)
        if cached and (now - cached[0]) < 30.0:
            return cached[1]
        enc = urllib.parse.quote(char_name, safe="")
        data = self._api_get(f"/character/poe2/{enc}")
        with self._lock:
            self._char_detail_cache[char_name] = (time.time(), data)
        return data

    # ---------------- PKCE OAuth Sign-In Flow ----------------
    def _shutdown_oauth_server(self, target_srv: HTTPServer | None = None) -> None:
        with self._lock:
            srv = self._oauth_server
            if target_srv is not None and srv is not target_srv:
                return
            self._oauth_server = None
            timer = self._oauth_timer
            self._oauth_timer = None
        if timer is not None:
            try:
                timer.cancel()
            except Exception:
                pass
        if srv is not None:
            try:
                srv.shutdown()
            except Exception:
                pass
            try:
                srv.server_close()
            except Exception:
                pass

    def start_oauth_signin(self) -> dict[str, Any]:
        """Opens official GGG OAuth consent in browser and captures callback on localhost."""
        self._shutdown_oauth_server()

        verifier = base64.urlsafe_b64encode(secrets.token_bytes(32)).rstrip(b"=").decode("ascii")
        challenge = (
            base64.urlsafe_b64encode(hashlib.sha256(verifier.encode("ascii")).digest())
            .rstrip(b"=")
            .decode("ascii")
        )
        state = secrets.token_urlsafe(16)
        importer = self
        result_holder: dict[str, Any] = {"done": False}

        class OAuthCallbackHandler(BaseHTTPRequestHandler):
            timeout = 15

            def log_message(self, format: str, *args: Any) -> None:
                pass

            def _send_html(self, status: int, body_html: str) -> None:
                data = body_html.encode("utf-8")
                self.send_response(status)
                self.send_header("Content-Type", "text/html; charset=utf-8")
                self.send_header("Content-Length", str(len(data)))
                self.send_header("X-Frame-Options", "DENY")
                self.send_header("Referrer-Policy", "no-referrer")
                self.send_header("X-Content-Type-Options", "nosniff")
                self.end_headers()
                self.wfile.write(data)

            def do_GET(self) -> None:
                qs = urllib.parse.parse_qs(urllib.parse.urlsplit(self.path).query)
                code = (qs.get("code") or [""])[0]
                got_state = (qs.get("state") or [""])[0]
                if not code or not got_state or not secrets.compare_digest(got_state, state):
                    err_code = html.escape((qs.get("error") or ["cancelled_or_invalid_state"])[0][:80])
                    msg = (
                        "<html><body style='background:#0b0c10;color:#e0b878;font-family:sans-serif;"
                        "text-align:center;padding:40px'>"
                        "<h2>Path of Exile Sign-In Cancelled or Invalid State.</h2>"
                        f"<p>Reason: {err_code}</p></body></html>"
                    )
                    self._send_html(400, msg)
                    return

                port = self.server.server_address[1]
                redirect_uri = f"http://localhost:{port}"
                form = urllib.parse.urlencode(
                    {
                        "client_id": POE_CLIENT_ID,
                        "grant_type": "authorization_code",
                        "code": code,
                        "redirect_uri": redirect_uri,
                        "scope": POE_SCOPES,
                        "code_verifier": verifier,
                    }
                ).encode("utf-8")
                try:
                    req = urllib.request.Request(
                        POE_TOKEN_URL,
                        data=form,
                        headers={
                            "User-Agent": USER_AGENT,
                            "Content-Type": "application/x-www-form-urlencoded",
                        },
                    )
                    with urllib.request.urlopen(req, timeout=15) as resp:
                        raw = resp.read(MAX_IMPORT_BYTES + 1)
                        if len(raw) > MAX_IMPORT_BYTES:
                            raise RuntimeError("OAuth token response exceeded size limit.")
                        tok_data = json.loads(raw.decode("utf-8"))
                    tok = tok_data.get("access_token") or ""
                    if not tok:
                        raise RuntimeError("OAuth response missing access_token.")
                    ref = tok_data.get("refresh_token") or ""
                    exp = int(time.time()) + int(tok_data.get("expires_in") or 3600)
                    importer._save_tokens(tok, ref, exp, tok_data.get("username"))
                    result_holder["done"] = True
                    body_html = (
                        "<html><body style='background:#0b0c10;color:#d6b271;font-family:sans-serif;"
                        "text-align:center;padding:40px'><h2>Signed in to Path of Exile 2!</h2>"
                        "<p>You can close this tab and return to PoE 2 Build Studio.</p></body></html>"
                    )
                    self._send_html(200, body_html)
                except urllib.error.HTTPError as exc:
                    safe_reason = html.escape(f"HTTP {exc.code}")
                    body_html = (
                        "<html><body style='background:#0b0c10;color:#e08070;font-family:sans-serif;"
                        "text-align:center;padding:40px'>"
                        f"<h2>OAuth exchange failed ({safe_reason}).</h2>"
                        "<p>Please close this tab and try signing in again.</p></body></html>"
                    )
                    self._send_html(500, body_html)
                except Exception as exc:
                    safe_msg = html.escape(type(exc).__name__)
                    body_html = (
                        "<html><body style='background:#0b0c10;color:#e08070;font-family:sans-serif;"
                        "text-align:center;padding:40px'>"
                        f"<h2>OAuth exchange failed ({safe_msg}).</h2>"
                        "<p>Please close this tab and try signing in again.</p></body></html>"
                    )
                    self._send_html(500, body_html)
                threading.Thread(
                    target=importer._shutdown_oauth_server,
                    args=(self.server,),
                    name="poe-oauth-shutdown",
                    daemon=True,
                ).start()

        # Bind on GGG's registered `pob` OAuth callback ports in order
        srv: HTTPServer | None = None
        last_bind_err: OSError | None = None
        for candidate_port in POE_OAUTH_PORTS:
            try:
                srv = _ReusableOAuthHTTPServer(("127.0.0.1", candidate_port), OAuthCallbackHandler)
                break
            except OSError as exc:
                last_bind_err = exc
        if srv is None:
            ports_str = ", ".join(str(p) for p in POE_OAUTH_PORTS)
            raise RuntimeError(
                f"Could not bind Path of Exile OAuth callback on any registered port ({ports_str}): {last_bind_err}"
            )
        port = srv.server_address[1]
        redirect_uri = f"http://localhost:{port}"
        params = urllib.parse.urlencode(
            {
                "client_id": POE_CLIENT_ID,
                "response_type": "code",
                "scope": POE_SCOPES,
                "state": state,
                "redirect_uri": redirect_uri,
                "code_challenge": challenge,
                "code_challenge_method": "S256",
            }
        )
        auth_url = f"{POE_AUTH_URL}?{params}"

        timer = threading.Timer(
            OAUTH_CALLBACK_TIMEOUT_SECONDS,
            self._shutdown_oauth_server,
            args=(srv,),
        )
        timer.daemon = True

        with self._lock:
            self._oauth_server = srv
            self._oauth_timer = timer

        def _serve() -> None:
            try:
                srv.serve_forever()
            finally:
                try:
                    srv.server_close()
                except Exception:
                    pass
                with self._lock:
                    if self._oauth_server is srv:
                        self._oauth_server = None
                    if self._oauth_timer is timer:
                        self._oauth_timer = None
                try:
                    timer.cancel()
                except Exception:
                    pass

        threading.Thread(target=_serve, name="poe-oauth-callback", daemon=True).start()
        timer.start()
        webbrowser.open(auth_url)
        return {"started": True, "authUrl": auth_url}

    # ---------------- Share Code / URL / Raw XML Decoder ----------------
    @staticmethod
    def decode_code_or_url(raw_input: str) -> str:
        s = (raw_input or "").strip()
        if not s:
            raise ValueError("Paste a PoB2 share code, pobb.in/pastebin URL, or build XML.")

        if len(s.encode("utf-8")) > MAX_IMPORT_BYTES * 2:
            raise ValueError("Build input exceeds maximum allowed size.")

        # Direct XML paste
        if s.startswith("<?xml") or s.startswith("<PathOfBuilding"):
            if len(s.encode("utf-8")) > MAX_IMPORT_BYTES:
                raise ValueError("Build XML exceeds maximum allowed size (5 MiB).")
            return s

        # Reject non-HTTPS URL schemes explicitly before base64 decoding
        if "://" in s[:24]:
            if not s.lower().startswith("https://"):
                raise ValueError("Only https:// URLs from allowed build-sharing hosts are supported.")
            _validate_import_url(s)
            fetch_url = s
            m_pobb = re.match(r"^https://(?:www\.)?pobb\.in/([A-Za-z0-9_-]+)/?$", s)
            if m_pobb:
                fetch_url = f"https://pobb.in/{m_pobb.group(1)}/raw"
            else:
                m_pb = re.match(r"^https://(?:www\.)?pastebin\.com/(?:raw/)?([A-Za-z0-9]+)/?$", s)
                if m_pb:
                    fetch_url = f"https://pastebin.com/raw/{m_pb.group(1)}"
            _validate_import_url(fetch_url)
            req = urllib.request.Request(fetch_url, headers={"User-Agent": "Mozilla/5.0"})
            try:
                with _SAFE_IMPORT_OPENER.open(req, timeout=15) as resp:
                    raw_bytes = resp.read(MAX_IMPORT_BYTES + 1)
                    if len(raw_bytes) > MAX_IMPORT_BYTES:
                        raise ValueError("Downloaded build exceeds maximum allowed size (5 MiB).")
                    s = raw_bytes.decode("utf-8", "ignore").strip()
            except ValueError:
                raise
            except Exception as exc:
                raise RuntimeError(f"Failed to download build from URL ({exc}).") from exc
            if s.startswith("<?xml") or s.startswith("<PathOfBuilding"):
                return s

        # Base64url + zlib compressed PoB2 share code (with bounded decompression)
        cleaned = re.sub(r"\s+", "", s).replace("-", "+").replace("_", "/")
        pad = (-len(cleaned)) % 4
        if pad:
            cleaned += "=" * pad
        try:
            compressed = base64.b64decode(cleaned)
            if len(compressed) > MAX_IMPORT_BYTES:
                raise ValueError("Compressed share code exceeds maximum allowed size (5 MiB).")
            decomp = zlib.decompressobj()
            xml_bytes = decomp.decompress(compressed, MAX_IMPORT_BYTES + 1)
            if len(xml_bytes) > MAX_IMPORT_BYTES or decomp.unconsumed_tail:
                raise ValueError("Decompressed build exceeds maximum allowed size (5 MiB).")
            tail = decomp.flush(MAX_IMPORT_BYTES + 1 - len(xml_bytes))
            if len(xml_bytes) + len(tail) > MAX_IMPORT_BYTES:
                raise ValueError("Decompressed build exceeds maximum allowed size (5 MiB).")
            xml_bytes += tail
            xml_text = xml_bytes.decode("utf-8")
            if "<PathOfBuilding" not in xml_text:
                raise ValueError("Decoded content is not a Path of Building XML.")
            return xml_text
        except ValueError:
            raise
        except Exception as exc:
            raise ValueError(f"Could not decode PoB2 share code: {exc}") from exc

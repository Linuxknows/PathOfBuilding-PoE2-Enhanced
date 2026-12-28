#!/usr/bin/env python3
"""Standalone cross-platform native desktop application for Plan of Exile 2.

Embeds the local PoB2 LuaJIT calculation server and renders the 1:1 PoE 2
Inventory, Stash, Passive Tree, Skills & Live PoB2 UI inside a native desktop
window across all operating systems:
  - Linux:   GTK4 / WebKitGTK 6.0 (or GTK3 / WebKit2GTK 4.1)
  - Windows: Native Edge WebView2 (via pywebview) or Edge/Chrome --app window
  - macOS:   Native WebKit WKWebView (via pywebview) or Safari fallback
"""
from __future__ import annotations

import argparse
import json
import os
import signal
import subprocess
import sys
import threading
import time
import urllib.parse
import urllib.request
import webbrowser
from pathlib import Path

if getattr(sys, "frozen", False):
    _exe_dir = Path(sys.executable).resolve().parent
    for _cand in (_exe_dir / "studio", _exe_dir.parent / "Resources" / "studio", _exe_dir):
        if (_cand / "server.py").is_file():
            STUDIO_DIR = _cand
            break
    else:
        STUDIO_DIR = _exe_dir
else:
    STUDIO_DIR = Path(__file__).resolve().parent
sys.path.insert(0, str(STUDIO_DIR))

from server import (  # noqa: E402
    ASSETS_DIR,
    ENGINE_SCRIPT,
    HOST,
    SRC_DIR,
    WEB_DIR,
    PoBEngine,
    StudioHTTPServer,
    StudioRequestHandler,
)


def start_embedded_server(preferred_port: int = 47821) -> tuple[StudioHTTPServer, PoBEngine, threading.Thread, int]:
    engine = PoBEngine(engine_script=ENGINE_SCRIPT, src_dir=SRC_DIR)
    httpd: StudioHTTPServer | None = None
    last_err: OSError | None = None
    candidates = (preferred_port, 0) if preferred_port > 0 else (0,)
    for candidate in candidates:
        try:
            httpd = StudioHTTPServer(
                (HOST, candidate),
                StudioRequestHandler,
                engine=engine,
                web_dir=WEB_DIR,
                assets_dir=ASSETS_DIR,
            )
            break
        except OSError as exc:
            last_err = exc
    if httpd is None:
        raise RuntimeError(f"Could not bind a localhost port for Plan of Exile 2: {last_err}")

    bound_port = int(httpd.server_address[1])

    def _boot_engine() -> None:
        try:
            engine.start()
        except Exception as exc:
            sys.stderr.write(f"[studio-app] Engine startup error: {exc}\n")
            sys.stderr.flush()

    threading.Thread(target=_boot_engine, name="pob-engine-boot", daemon=True).start()
    http_thread = threading.Thread(
        target=httpd.serve_forever,
        kwargs={"poll_interval": 0.2},
        name="studio-http",
        daemon=True,
    )
    http_thread.start()
    return httpd, engine, http_thread, bound_port


def _is_external_http_uri(uri: str | None) -> bool:
    if not isinstance(uri, str) or not uri or len(uri) > 2048:
        return False
    if any(ord(c) < 32 or ord(c) == 127 or c.isspace() for c in uri):
        return False
    parsed = urllib.parse.urlsplit(uri)
    if parsed.scheme.lower() not in ("http", "https"):
        return False
    try:
        _ = parsed.port
    except ValueError:
        return False
    host = (parsed.hostname or "").lower()
    if not host or host in ("127.0.0.1", "localhost", "::1", "0.0.0.0"):
        return False
    return True


def _open_external_via_server(base_url: str, uri: str, gio_fallback=None) -> None:
    if not _is_external_http_uri(uri):
        return

    def _worker() -> None:
        endpoint = f"{base_url.rstrip('/')}/api/open_external"
        try:
            body = json.dumps({"url": uri}).encode("utf-8")
            req = urllib.request.Request(
                endpoint,
                data=body,
                headers={"Content-Type": "application/json"},
                method="POST",
            )
            with urllib.request.urlopen(req, timeout=3.0) as resp:
                if 200 <= getattr(resp, "status", 200) < 300:
                    return
        except Exception:
            pass
        if gio_fallback is not None:
            try:
                gio_fallback(uri)
                return
            except Exception:
                pass
        try:
            webbrowser.open(uri)
        except Exception:
            pass

    threading.Thread(target=_worker, name="studio-open-external", daemon=True).start()


def _register_glib_unix_signals(glib_mod, quit_cb) -> list[int]:
    """Register SIGINT/SIGTERM directly on the GLib main loop so idle GTK loops wake cleanly."""
    source_ids: list[int] = []
    unix_signal_add = None
    try:
        from gi.repository import GLibUnix  # type: ignore
        unix_signal_add = getattr(GLibUnix, "signal_add", None)
    except Exception:
        unix_signal_add = None
    if unix_signal_add is None:
        unix_signal_add = getattr(glib_mod, "unix_signal_add", None)
    if unix_signal_add is None:
        return source_ids

    def _on_unix_sig() -> bool:
        try:
            quit_cb()
        except Exception:
            pass
        return getattr(glib_mod, "SOURCE_REMOVE", False)

    for sig_name in ("SIGINT", "SIGTERM"):
        sig = getattr(signal, sig_name, None)
        if sig is None:
            continue
        try:
            sid = unix_signal_add(glib_mod.PRIORITY_DEFAULT, sig, _on_unix_sig)
            source_ids.append(sid)
        except Exception:
            pass
    return source_ids


def _remove_glib_sources(glib_mod, source_ids: list[int]) -> None:
    source_remove = getattr(glib_mod, "source_remove", None)
    if source_remove is None:
        return
    for sid in source_ids:
        try:
            source_remove(sid)
        except Exception:
            pass


def run_gtk4_webkit6(url: str, on_close, register_quit=None) -> bool:
    try:
        import gi

        gi.require_version("Gtk", "4.0")
        gi.require_version("Gdk", "4.0")
        gi.require_version("WebKit", "6.0")
        from gi.repository import Gdk, Gio, GLib, Gtk, WebKit
    except Exception:
        return False

    class PoE2StudioApp(Gtk.Application):
        def __init__(self) -> None:
            super().__init__(
                application_id="io.github.linuxknows.PlanOfExile2",
                flags=Gio.ApplicationFlags.NON_UNIQUE,
            )
            self.win = None
            self.webview = None

        def do_activate(self) -> None:
            if self.win is not None:
                self.win.present()
                return

            gtk_settings = Gtk.Settings.get_default()
            if gtk_settings is not None:
                gtk_settings.set_property("gtk-application-prefer-dark-theme", True)

            try:
                Gtk.Window.set_default_icon_name("plan_of_exile_2")
            except Exception:
                pass

            win = Gtk.ApplicationWindow(application=self)
            win.set_title("Plan of Exile 2 — Path of Exile 2 Build Planner")
            try:
                win.set_icon_name("plan_of_exile_2")
            except Exception:
                pass
            win.set_default_size(1600, 960)

            webview = WebKit.WebView()
            settings = webview.get_settings()
            settings.set_enable_developer_extras(True)
            settings.set_enable_smooth_scrolling(True)
            settings.set_javascript_can_access_clipboard(True)
            # Suppress default browser context menu so right-click unsocketing works natively
            webview.connect("context-menu", lambda *_args: True)

            # Open external links (target="_blank" or non-localhost http/https) in the user's browser
            def _open_external(uri: str) -> None:
                _open_external_via_server(
                    url,
                    uri,
                    gio_fallback=lambda u: Gio.AppInfo.launch_default_for_uri(u, None),
                )

            def _on_create(_wv, nav_action):
                try:
                    uri = nav_action.get_request().get_uri()
                    _open_external(uri)
                except Exception:
                    pass
                return None

            def _on_decide_policy(_wv, decision, decision_type):
                try:
                    if decision_type in (
                        WebKit.PolicyDecisionType.NAVIGATION_ACTION,
                        WebKit.PolicyDecisionType.NEW_WINDOW_ACTION,
                    ):
                        uri = decision.get_navigation_action().get_request().get_uri()
                        if _is_external_http_uri(uri):
                            decision.ignore()
                            _open_external(uri)
                            return True
                except Exception:
                    pass
                return False

            webview.connect("create", _on_create)
            webview.connect("decide-policy", _on_decide_policy)

            # Dark obsidian background before page paint
            rgba = Gdk.RGBA()
            rgba.parse("#090a0d")
            webview.set_background_color(rgba)

            # Keyboard shortcuts: F5 reload, F11 fullscreen
            key_ctrl = Gtk.EventControllerKey()

            def _on_key(_ctrl, keyval, _keycode, state):
                if keyval == Gdk.KEY_F5 or (
                    (state & Gdk.ModifierType.CONTROL_MASK) and keyval in (Gdk.KEY_r, Gdk.KEY_R)
                ):
                    webview.reload_bypass_cache()
                    return True
                if keyval == Gdk.KEY_F11:
                    if win.is_fullscreen():
                        win.unfullscreen()
                    else:
                        win.fullscreen()
                    return True
                return False

            key_ctrl.connect("key-pressed", _on_key)
            win.add_controller(key_ctrl)

            win.set_child(webview)
            win.connect("close-request", lambda *_args: (on_close(), False)[1])

            self.win = win
            self.webview = webview
            webview.load_uri(url)
            win.maximize()
            win.present()

    app = PoE2StudioApp()
    if register_quit is not None:
        register_quit(lambda: GLib.idle_add(app.quit))
    sig_sources = _register_glib_unix_signals(GLib, app.quit)
    try:
        app.run(None)
    finally:
        _remove_glib_sources(GLib, sig_sources)
    return True


def run_gtk3_webkit2(url: str, on_close, register_quit=None) -> bool:
    try:
        import gi

        gi.require_version("Gtk", "3.0")
        gi.require_version("WebKit2", "4.1")
        from gi.repository import Gdk, Gio, GLib, Gtk, WebKit2
    except Exception:
        return False

    gtk_settings = Gtk.Settings.get_default()
    if gtk_settings is not None:
        gtk_settings.set_property("gtk-application-prefer-dark-theme", True)

    win = Gtk.Window(title="Plan of Exile 2 — Path of Exile 2 Build Planner")
    win.set_default_size(1600, 960)
    icon_png = STUDIO_DIR / "icon.png"
    if icon_png.is_file():
        try:
            win.set_icon_from_file(str(icon_png))
        except Exception:
            pass
    win.connect("destroy", lambda *_args: (on_close(), Gtk.main_quit()))

    webview = WebKit2.WebView()
    settings = webview.get_settings()
    settings.set_enable_developer_extras(True)
    settings.set_enable_smooth_scrolling(True)
    if hasattr(settings, "set_javascript_can_access_clipboard"):
        settings.set_javascript_can_access_clipboard(True)
    webview.connect("context-menu", lambda *_args: True)

    def _open_external(uri: str) -> None:
        _open_external_via_server(
            url,
            uri,
            gio_fallback=lambda u: Gio.AppInfo.launch_default_for_uri(u, None),
        )

    def _on_create(_wv, nav_action):
        try:
            uri = nav_action.get_request().get_uri()
            _open_external(uri)
        except Exception:
            pass
        return None

    def _on_decide_policy(_wv, decision, decision_type):
        try:
            if decision_type in (
                WebKit2.PolicyDecisionType.NAVIGATION_ACTION,
                WebKit2.PolicyDecisionType.NEW_WINDOW_ACTION,
            ):
                uri = decision.get_navigation_action().get_request().get_uri()
                if _is_external_http_uri(uri):
                    decision.ignore()
                    _open_external(uri)
                    return True
        except Exception:
            pass
        return False

    webview.connect("create", _on_create)
    webview.connect("decide-policy", _on_decide_policy)

    rgba = Gdk.RGBA()
    rgba.parse("#090a0d")
    webview.set_background_color(rgba)

    fs_state = {"active": False}

    def _on_window_state(_w, event):
        fs_state["active"] = bool(event.new_window_state & Gdk.WindowState.FULLSCREEN)
        return False

    def _on_key(_w, event):
        keyval = event.keyval
        state = event.state
        if keyval == Gdk.KEY_F5 or (
            (state & Gdk.ModifierType.CONTROL_MASK) and keyval in (Gdk.KEY_r, Gdk.KEY_R)
        ):
            webview.reload_bypass_cache()
            return True
        if keyval == Gdk.KEY_F11:
            if fs_state["active"]:
                win.unfullscreen()
            else:
                win.fullscreen()
            return True
        return False

    win.connect("window-state-event", _on_window_state)
    win.connect("key-press-event", _on_key)

    win.add(webview)
    webview.load_uri(url)
    win.maximize()
    win.show_all()
    if register_quit is not None:
        register_quit(lambda: GLib.idle_add(Gtk.main_quit))
    sig_sources = _register_glib_unix_signals(GLib, Gtk.main_quit)
    try:
        Gtk.main()
    finally:
        _remove_glib_sources(GLib, sig_sources)
    return True


def run_pywebview(url: str, on_close) -> bool:
    """Native Windows (Edge WebView2) and macOS (WKWebView) standalone window via pywebview."""
    try:
        import webview  # type: ignore
    except Exception:
        return False

    try:
        win = webview.create_window(
            "Plan of Exile 2 — Path of Exile 2 Build Planner",
            url=url,
            width=1600,
            height=960,
            min_size=(1100, 700),
            maximized=True,
            background_color="#090a0d",
            text_select=True,
        )
        try:
            win.events.closed += lambda: on_close()
        except Exception:
            pass
    except Exception:
        return False

    gui_backend = "edgechromium" if sys.platform == "win32" else ("cocoa" if sys.platform == "darwin" else None)
    try:
        webview.start(gui=gui_backend, debug=False)
        return True
    except Exception:
        if gui_backend is not None:
            try:
                webview.start(debug=False)
                return True
            except Exception:
                return False
        return False


def _get_browser_app_profile_dir() -> Path:
    if sys.platform == "win32":
        base = Path(os.environ.get("LOCALAPPDATA") or Path.home())
        profile = base / "PlanOfExile2" / "browser-profile"
    elif sys.platform == "darwin":
        profile = Path.home() / "Library" / "Application Support" / "PlanOfExile2" / "browser-profile"
    else:
        base = Path(os.environ.get("XDG_CACHE_HOME") or (Path.home() / ".cache"))
        profile = base / "PlanOfExile2" / "browser-profile"
    try:
        profile.mkdir(parents=True, exist_ok=True)
    except OSError:
        pass
    return profile


def _wait_browser_proc(proc: subprocess.Popen, stop_event: threading.Event | None) -> bool:
    """Poll app-mode browser alongside stop_event. Returns False if it exited in <3s (handed off)."""
    started_at = time.monotonic()
    try:
        while True:
            if stop_event is not None and stop_event.is_set():
                if proc.poll() is None:
                    try:
                        proc.terminate()
                    except OSError:
                        pass
                return True
            if proc.poll() is not None:
                return (time.monotonic() - started_at) >= 3.0
            if stop_event is not None:
                stop_event.wait(0.5)
            else:
                time.sleep(0.5)
    except KeyboardInterrupt:
        if proc.poll() is None:
            try:
                proc.terminate()
            except OSError:
                pass
        return True


def run_browser_app_fallback(url: str, stop_event: threading.Event | None = None) -> bool:
    """Fallback standalone app-mode browser window (Edge/Chrome --app) or default browser."""
    launched_app_browser = False
    profile_dir = _get_browser_app_profile_dir()

    if sys.platform == "win32":
        for exe in (
            r"C:\Program Files (x86)\Microsoft\Edge\Application\msedge.exe",
            r"C:\Program Files\Microsoft\Edge\Application\msedge.exe",
            r"C:\Program Files\Google\Chrome\Application\chrome.exe",
        ):
            if os.path.isfile(exe):
                proc = subprocess.Popen(
                    [exe, f"--app={url}", f"--user-data-dir={profile_dir}", "--start-maximized"]
                )
                launched_app_browser = True
                if _wait_browser_proc(proc, stop_event):
                    return True
                break
    elif sys.platform == "darwin":
        for app_bin in (
            "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome",
            "/Applications/Microsoft Edge.app/Contents/MacOS/Microsoft Edge",
        ):
            if os.path.isfile(app_bin):
                proc = subprocess.Popen(
                    [app_bin, f"--app={url}", f"--user-data-dir={profile_dir}"]
                )
                launched_app_browser = True
                if _wait_browser_proc(proc, stop_event):
                    return True
                break

    if not launched_app_browser:
        webbrowser.open(url)
    print(f"[Plan of Exile 2] Running at {url} — press Ctrl+C to stop.")
    try:
        while stop_event is None or not stop_event.is_set():
            if stop_event is not None:
                stop_event.wait(0.5)
            else:
                time.sleep(1.0)
    except KeyboardInterrupt:
        pass
    return True


def main(argv: list[str] | None = None) -> int:
    parser = argparse.ArgumentParser(description="Plan of Exile 2 — Standalone PoE 2 Desktop App")
    parser.add_argument("--port", type=int, default=0, help="Local RPC port (0 = auto)")
    args = parser.parse_args(argv)

    preferred_port = args.port if args.port > 0 else 47821
    httpd, engine, _http_thread, port = start_embedded_server(preferred_port)
    url = f"http://{HOST}:{port}/"

    cleanup_lock = threading.Lock()
    cleaned = {"done": False}
    stop_event = threading.Event()
    ui_quit_holder = {"fn": None}

    def register_quit(fn) -> None:
        ui_quit_holder["fn"] = fn

    def cleanup() -> None:
        with cleanup_lock:
            if cleaned["done"]:
                return
            cleaned["done"] = True
        try:
            httpd.shutdown()
            httpd.server_close()
        except Exception:
            pass
        try:
            engine.stop()
        except Exception:
            pass

    def _handle_signal(_signum: int, _frame) -> None:
        # Lock-free signal handler: never acquire httpd/engine locks inside signal context.
        if stop_event.is_set():
            os._exit(130)
        stop_event.set()
        engine.request_stop()
        quit_fn = ui_quit_holder.get("fn")
        if quit_fn is not None:
            try:
                quit_fn()
            except Exception:
                pass

    if hasattr(signal, "SIGINT"):
        signal.signal(signal.SIGINT, _handle_signal)
    if hasattr(signal, "SIGTERM"):
        signal.signal(signal.SIGTERM, _handle_signal)

    try:
        if sys.platform.startswith("linux"):
            ok = (
                run_gtk4_webkit6(url, cleanup, register_quit=register_quit)
                or run_gtk3_webkit2(url, cleanup, register_quit=register_quit)
                or run_pywebview(url, cleanup)
            )
        else:
            ok = run_pywebview(url, cleanup)
        if not ok:
            run_browser_app_fallback(url, stop_event=stop_event)
    finally:
        cleanup()
    return 0


if __name__ == "__main__":
    raise SystemExit(main())

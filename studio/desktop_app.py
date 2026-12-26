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
import os
import shutil
import signal
import socket
import subprocess
import sys
import threading
import time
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


def pick_free_port(preferred: int = 47821) -> int:
    for candidate in (preferred, 0):
        with socket.socket(socket.AF_INET, socket.SOCK_STREAM) as s:
            try:
                s.bind((HOST, candidate))
                return int(s.getsockname()[1])
            except OSError:
                continue
    raise RuntimeError("Could not bind a localhost port for Plan of Exile 2.")


def start_embedded_server(port: int) -> tuple[StudioHTTPServer, PoBEngine, threading.Thread]:
    engine = PoBEngine(engine_script=ENGINE_SCRIPT, src_dir=SRC_DIR)
    httpd = StudioHTTPServer(
        (HOST, port),
        StudioRequestHandler,
        engine=engine,
        web_dir=WEB_DIR,
        assets_dir=ASSETS_DIR,
    )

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
    return httpd, engine, http_thread


def run_gtk4_webkit6(url: str, on_close) -> bool:
    try:
        import gi

        gi.require_version("Gtk", "4.0")
        gi.require_version("Gdk", "4.0")
        gi.require_version("WebKit", "6.0")
        from gi.repository import Gdk, Gio, Gtk, WebKit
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
                if uri and uri.startswith(("http://", "https://")) and not uri.startswith(("http://127.0.0.1", "http://localhost")):
                    try:
                        Gio.AppInfo.launch_default_for_uri(uri, None)
                    except Exception:
                        webbrowser.open(uri)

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
                        if uri and uri.startswith(("http://", "https://")) and not uri.startswith(("http://127.0.0.1", "http://localhost")):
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
    app.run(None)
    return True


def run_gtk3_webkit2(url: str, on_close) -> bool:
    try:
        import gi

        gi.require_version("Gtk", "3.0")
        gi.require_version("WebKit2", "4.1")
        from gi.repository import Gdk, Gtk, WebKit2
    except Exception:
        return False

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
    webview.connect("context-menu", lambda *_args: True)

    rgba = Gdk.RGBA()
    rgba.parse("#090a0d")
    webview.set_background_color(rgba)

    win.add(webview)
    webview.load_uri(url)
    win.maximize()
    win.show_all()
    Gtk.main()
    return True


def run_pywebview(url: str, on_close) -> bool:
    """Native Windows (Edge WebView2) and macOS (WKWebView) standalone window via pywebview."""
    try:
        import webview  # type: ignore
    except Exception:
        return False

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
    gui_backend = "edgechromium" if sys.platform == "win32" else ("cocoa" if sys.platform == "darwin" else None)
    try:
        webview.start(gui=gui_backend, debug=False)
    except Exception:
        webview.start(debug=False)
    return True


def run_browser_app_fallback(url: str) -> bool:
    """Fallback standalone app-mode browser window (Edge/Chrome --app) or default browser."""
    if sys.platform == "win32":
        for exe in (
            r"C:\Program Files (x86)\Microsoft\Edge\Application\msedge.exe",
            r"C:\Program Files\Microsoft\Edge\Application\msedge.exe",
            r"C:\Program Files\Google\Chrome\Application\chrome.exe",
        ):
            if os.path.isfile(exe):
                proc = subprocess.Popen([exe, f"--app={url}", "--start-maximized"])
                proc.wait()
                return True
    elif sys.platform == "darwin":
        for app_bin in (
            "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome",
            "/Applications/Microsoft Edge.app/Contents/MacOS/Microsoft Edge",
        ):
            if os.path.isfile(app_bin):
                proc = subprocess.Popen([app_bin, f"--app={url}"])
                proc.wait()
                return True
    webbrowser.open(url)
    print(f"[Plan of Exile 2] Running at {url} — press Ctrl+C to stop.")
    try:
        while True:
            time.sleep(1.0)
    except KeyboardInterrupt:
        pass
    return True


def main(argv: list[str] | None = None) -> int:
    parser = argparse.ArgumentParser(description="Plan of Exile 2 — Standalone PoE 2 Desktop App")
    parser.add_argument("--port", type=int, default=0, help="Local RPC port (0 = auto)")
    args = parser.parse_args(argv)

    port = pick_free_port(args.port if args.port > 0 else 47821)
    httpd, engine, _http_thread = start_embedded_server(port)
    url = f"http://{HOST}:{port}/"

    cleaned = {"done": False}

    def cleanup() -> None:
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

    if hasattr(signal, "SIGINT"):
        signal.signal(signal.SIGINT, lambda *_: (cleanup(), os._exit(0)))
    if hasattr(signal, "SIGTERM"):
        signal.signal(signal.SIGTERM, lambda *_: (cleanup(), os._exit(0)))

    try:
        if sys.platform.startswith("linux"):
            ok = run_gtk4_webkit6(url, cleanup) or run_gtk3_webkit2(url, cleanup) or run_pywebview(url, cleanup)
        else:
            ok = run_pywebview(url, cleanup)
        if not ok:
            run_browser_app_fallback(url)
    finally:
        cleanup()
    return 0


if __name__ == "__main__":
    raise SystemExit(main())

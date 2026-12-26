#!/usr/bin/env python3
"""Standalone native Linux desktop application for PoE 2 Build Studio.

Embeds the local PoB2 LuaJIT calculation server and renders the 1:1 PoE 2
Inventory, Stash, Drag-and-Drop Sockets & Live Roll Range UI inside a native
GTK4/WebKit6 (or GTK3/WebKit2 4.1) Wayland/X11 desktop window — no browser tab.
"""
from __future__ import annotations

import argparse
import os
import signal
import socket
import sys
import threading
import time
from pathlib import Path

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
    raise RuntimeError("Could not bind a localhost port for PoE 2 Build Studio.")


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
                application_id="io.github.linuxknows.PoE2BuildStudio",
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

            win = Gtk.ApplicationWindow(application=self)
            win.set_title("Path of Exile 2 — Build Studio")
            win.set_default_size(1600, 960)

            webview = WebKit.WebView()
            settings = webview.get_settings()
            settings.set_enable_developer_extras(True)
            settings.set_enable_smooth_scrolling(True)
            settings.set_javascript_can_access_clipboard(True)
            # Suppress default browser context menu so right-click unsocketing works natively
            webview.connect("context-menu", lambda *_args: True)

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

    win = Gtk.Window(title="Path of Exile 2 — Build Studio")
    win.set_default_size(1600, 960)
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


def main(argv: list[str] | None = None) -> int:
    parser = argparse.ArgumentParser(description="PoE 2 Build Studio — Standalone Desktop App")
    parser.add_argument("--port", type=int, default=0, help="Local RPC port (0 = auto)")
    args = parser.parse_args(argv)

    port = pick_free_port(args.port if args.port > 0 else 47821)
    httpd, engine, _http_thread = start_embedded_server(port)
    url = f"http://{HOST}:{port}/"

    # Open the native GTK4 window IMMEDIATELY (~150ms) while the LuaJIT engine
    # finishes warming up in parallel; the frontend polls /api/health until ready.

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

    signal.signal(signal.SIGINT, lambda *_: (cleanup(), os._exit(0)))
    signal.signal(signal.SIGTERM, lambda *_: (cleanup(), os._exit(0)))

    try:
        if not run_gtk4_webkit6(url, cleanup):
            if not run_gtk3_webkit2(url, cleanup):
                sys.stderr.write(
                    "Error: Neither WebKitGTK 6.0 (GTK4) nor WebKit2GTK 4.1 (GTK3) is available.\n"
                )
                return 1
    finally:
        cleanup()
    return 0


if __name__ == "__main__":
    raise SystemExit(main())

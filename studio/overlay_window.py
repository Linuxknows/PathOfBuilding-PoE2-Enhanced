#!/usr/bin/env python3
"""Always-on-top, translucent In-Game HUD Overlay Window for Plan of Exile 2.

Cross-platform overlay renderer:
  - Linux (Wayland — KDE Plasma / Hyprland / Sway): GTK4 + Gtk4LayerShell (Layer.OVERLAY,
    anchored cleanly to any screen corner, translucent obsidian glass, optional click-through)
  - Linux fallback (X11 / without layer-shell): Undecorated floating GTK4 WebKit window
  - Windows & macOS: Frameless, topmost transparent pywebview window
"""
from __future__ import annotations

import argparse
import ctypes
import json
import os
import signal
import sys
import threading
import urllib.request


def _run_gtk4_overlay(url: str) -> bool:
    # Preload libgtk4-layer-shell.so before libwayland-client so Gtk4LayerShell binds cleanly on Wayland
    try:
        ctypes.CDLL("libgtk4-layer-shell.so", mode=ctypes.RTLD_GLOBAL)
    except OSError:
        try:
            ctypes.CDLL("libgtk4-layer-shell.so.0", mode=ctypes.RTLD_GLOBAL)
        except OSError:
            pass

    try:
        import gi

        gi.require_version("Gtk", "4.0")
        gi.require_version("Gdk", "4.0")
        gi.require_version("WebKit", "6.0")
        from gi.repository import Gdk, Gio, GLib, Gtk, WebKit
    except Exception:
        return False

    layer_shell = None
    try:
        gi.require_version("Gtk4LayerShell", "1.0")
        from gi.repository import Gtk4LayerShell

        if Gtk4LayerShell.is_supported():
            layer_shell = Gtk4LayerShell
    except Exception:
        layer_shell = None

    CSS = b"""
    window, window.background {
      background-color: transparent;
      background-image: none;
    }
    """

    class OverlayApp(Gtk.Application):
        def __init__(self) -> None:
            super().__init__(
                application_id="io.github.linuxknows.PlanOfExile2.Overlay",
                flags=Gio.ApplicationFlags.NON_UNIQUE,
            )
            self.win = None
            self.webview = None
            self.anchor = "top-right"
            self.click_through = False

        def _apply_anchor(self, anchor: str) -> None:
            if not layer_shell or not self.win:
                return
            self.anchor = anchor
            Edge = layer_shell.Edge
            is_top = "top" in anchor
            is_left = "left" in anchor
            layer_shell.set_anchor(self.win, Edge.TOP, is_top)
            layer_shell.set_anchor(self.win, Edge.BOTTOM, not is_top)
            layer_shell.set_anchor(self.win, Edge.LEFT, is_left)
            layer_shell.set_anchor(self.win, Edge.RIGHT, not is_left)
            layer_shell.set_margin(self.win, Edge.TOP, 18)
            layer_shell.set_margin(self.win, Edge.BOTTOM, 18)
            layer_shell.set_margin(self.win, Edge.LEFT, 18)
            layer_shell.set_margin(self.win, Edge.RIGHT, 18)

        def _apply_click_through(self, enabled: bool) -> None:
            self.click_through = bool(enabled)
            if not self.win:
                return
            surface = self.win.get_surface()
            if surface is None:
                return
            try:
                import cairo

                if enabled:
                    surface.set_input_region(cairo.Region())
                else:
                    surface.set_input_region(None)
            except Exception:
                pass

        def _poll_settings(self) -> None:
            # Listen to lightweight settings endpoint for corner anchor / click-through / compact changes
            base = url.split("/web/")[0]
            last_sig = ""
            while True:
                try:
                    with urllib.request.urlopen(f"{base}/api/live/state", timeout=2.0) as r:
                        data = json.loads(r.read().decode("utf-8")).get("result") or {}
                    st = data.get("overlaySettings") or {}
                    sig = json.dumps(st, sort_keys=True)
                    if sig != last_sig:
                        last_sig = sig
                        anchor = str(st.get("anchor") or "top-right")
                        ct = bool(st.get("clickThrough", False))
                        compact = bool(st.get("compact", False))
                        GLib.idle_add(self._apply_ui_state, anchor, ct, compact)
                except Exception:
                    pass
                threading.Event().wait(0.8)

        def _apply_ui_state(self, anchor: str, ct: bool, compact: bool) -> bool:
            if anchor != self.anchor:
                self._apply_anchor(anchor)
            if ct != self.click_through:
                self._apply_click_through(ct)
            if self.win:
                self.win.set_default_size(340 if compact else 385, 220 if compact else 490)
            return False

        def do_activate(self) -> None:
            prov = Gtk.CssProvider()
            prov.load_from_data(CSS)
            Gtk.StyleContext.add_provider_for_display(
                Gdk.Display.get_default(), prov, Gtk.STYLE_PROVIDER_PRIORITY_APPLICATION
            )

            win = Gtk.ApplicationWindow(application=self)
            win.set_title("Plan of Exile 2 — Live In-Game HUD")
            win.set_decorated(False)
            win.set_resizable(False)
            win.set_default_size(385, 490)

            if layer_shell is not None:
                layer_shell.init_for_window(win)
                layer_shell.set_namespace(win, "plan-of-exile-2-hud")
                layer_shell.set_layer(win, layer_shell.Layer.OVERLAY)
                layer_shell.set_keyboard_mode(win, layer_shell.KeyboardMode.NONE)
                self.win = win
                self._apply_anchor("top-right")
            else:
                self.win = win

            webview = WebKit.WebView()
            settings = webview.get_settings()
            settings.set_enable_smooth_scrolling(True)
            webview.connect("context-menu", lambda *_args: True)
            rgba = Gdk.RGBA()
            rgba.parse("rgba(0,0,0,0)")
            webview.set_background_color(rgba)
            webview.load_uri(url)

            win.set_child(webview)
            self.webview = webview
            win.present()

            threading.Thread(target=self._poll_settings, daemon=True).start()

    app = OverlayApp()
    app.run([])
    return True


def _run_pywebview_overlay(url: str) -> bool:
    try:
        import webview  # type: ignore
    except Exception:
        return False

    webview.create_window(
        "Plan of Exile 2 — Live HUD",
        url=url,
        width=390,
        height=500,
        x=24,
        y=24,
        frameless=True,
        on_top=True,
        transparent=True,
        easy_drag=True,
        background_color="#090a0d",
    )
    gui_backend = "edgechromium" if sys.platform == "win32" else ("cocoa" if sys.platform == "darwin" else None)
    try:
        webview.start(gui=gui_backend, debug=False)
    except Exception:
        webview.start(debug=False)
    return True


def main(argv: list[str] | None = None) -> int:
    parser = argparse.ArgumentParser(description="Plan of Exile 2 Live In-Game HUD Overlay")
    parser.add_argument("--url", required=True, help="Local studio overlay URL")
    args = parser.parse_args(argv)

    signal.signal(signal.SIGINT, lambda *_: os._exit(0))
    signal.signal(signal.SIGTERM, lambda *_: os._exit(0))

    if sys.platform.startswith("linux"):
        if _run_gtk4_overlay(args.url):
            return 0
    if _run_pywebview_overlay(args.url):
        return 0
    return 1


if __name__ == "__main__":
    sys.exit(main())

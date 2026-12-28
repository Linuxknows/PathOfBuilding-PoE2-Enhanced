#!/usr/bin/env bash
set -euo pipefail

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
PREFIX="${XDG_DATA_HOME:-$HOME/.local/share}/PathOfBuilding-PoE2"
BIN_DIR="$HOME/.local/bin"
APP_DIR="${XDG_DATA_HOME:-$HOME/.local/share}/applications"
USE_OSD=1
AUTO_CLOSE=0
# Classic PoB2 Enhanced (rusty-path-of-building) is OPTIONAL (not mandatory):
# "ask" = show optional unchecked checkbox in OSD / prompt in CLI; "1" = install; "0" = skip
CLASSIC_MODE="ask"
INSTALL_CLASSIC=0

while [[ $# -gt 0 ]]; do
    case "$1" in
        --prefix)
            PREFIX="$2"
            shift 2
            ;;
        --no-gui|--headless)
            USE_OSD=0
            shift
            ;;
        --auto-close)
            AUTO_CLOSE=1
            shift
            ;;
        --with-classic)
            CLASSIC_MODE="1"
            shift
            ;;
        --without-classic|--studio-only)
            CLASSIC_MODE="0"
            shift
            ;;
        -h|--help)
            echo "Usage: ./install.sh [--prefix DIR] [--with-classic|--without-classic] [--no-gui] [--auto-close]"
            exit 0
            ;;
        *)
            shift
            ;;
    esac
done

HAS_CLASSIC_BIN=0
if [[ -f "$SCRIPT_DIR/bin/rusty-path-of-building" ]]; then
    HAS_CLASSIC_BIN=1
fi

HAS_DISPLAY=0
if [[ -n "${WAYLAND_DISPLAY:-}" || -n "${DISPLAY:-}" ]]; then
    HAS_DISPLAY=1
fi

# ---------------- OSD Progress Display Backend ----------------
# Priority:
#   1. Native Dark PoE 2 GTK4 OSD Window (optional Classic PoB2 checkbox + live bar + Launch)
#   2. KDE kdialog + qdbus6/qdbus progress bar + completion popup
#   3. GTK zenity --progress + completion popup
#   4. Clean ANSI terminal progress bar (always printed to terminal too)

OSD_FIFO=""
OSD_CHOICE_FIFO=""
OSD_PID=""
OSD_KIND="none"
KDIALOG_REF=""
QDBUS_BIN=""

osd_notify() {
    local title="$1"
    local body="$2"
    local urgency="${3:-normal}"
    if [[ "$HAS_DISPLAY" -eq 1 ]] && command -v notify-send >/dev/null 2>&1; then
        local icon_arg=()
        if [[ -f "$PREFIX/studio/icon.png" ]]; then
            icon_arg=(-i "$PREFIX/studio/icon.png")
        elif [[ -f "$SCRIPT_DIR/studio/icon.png" ]]; then
            icon_arg=(-i "$SCRIPT_DIR/studio/icon.png")
        fi
        notify-send -a "Plan of Exile 2 Installer" "${icon_arg[@]}" -u "$urgency" "$title" "$body" 2>/dev/null || true
    fi
}

osd_start_and_choose() {
    # Determine whether to wait for user click in GUI
    local need_prompt=0
    if [[ "$CLASSIC_MODE" == "1" ]]; then
        INSTALL_CLASSIC=1
    elif [[ "$CLASSIC_MODE" == "0" || "$AUTO_CLOSE" -eq 1 || "$HAS_CLASSIC_BIN" -eq 0 ]]; then
        INSTALL_CLASSIC=0
    else
        need_prompt=1
    fi

    if [[ "$USE_OSD" -ne 1 || "$HAS_DISPLAY" -ne 1 ]]; then
        if [[ "$need_prompt" -eq 1 && -t 0 ]]; then
            read -r -p "Also install Classic Path of Building (PoE2) Enhanced? (Optional) [y/N]: " ans
            [[ "$ans" =~ ^[Yy]$ ]] && INSTALL_CLASSIC=1
        fi
        return
    fi

    # 1) Try native dark PoE 2 GTK4 OSD window
    if command -v python3 >/dev/null 2>&1 && python3 -c "import gi; gi.require_version('Gtk', '4.0'); from gi.repository import Gtk" >/dev/null 2>&1; then
        OSD_FIFO="$(mktemp -u /tmp/pob2-osd.XXXXXX.fifo)"
        OSD_CHOICE_FIFO="$(mktemp -u /tmp/pob2-choice.XXXXXX.fifo)"
        mkfifo "$OSD_FIFO" "$OSD_CHOICE_FIFO"
        python3 - "$OSD_FIFO" "$OSD_CHOICE_FIFO" "$BIN_DIR/plan-of-exile-2" "$AUTO_CLOSE" "$need_prompt" "$HAS_CLASSIC_BIN" "$INSTALL_CLASSIC" "$PREFIX" <<'PYEOF' >/dev/null 2>&1 &
import os, subprocess, sys, threading
import gi
gi.require_version("Gtk", "4.0")
from gi.repository import Gtk, GLib, Gdk

fifo_path = sys.argv[1]
choice_path = sys.argv[2]
launch_cmd = sys.argv[3]
auto_close = sys.argv[4] == "1"
need_prompt = sys.argv[5] == "1"
has_classic = sys.argv[6] == "1"
default_classic = sys.argv[7] == "1"
install_prefix = sys.argv[8]

CSS = b"""
window {
  background-color: #0e1017;
  color: #e8e2d5;
  border: 1px solid #8c6d3b;
}
.poe-title {
  font-family: Georgia, serif;
  font-size: 16px;
  font-weight: 700;
  color: #f0d08a;
}
.poe-sub {
  font-size: 12px;
  color: #a8b0c2;
}
.poe-opts {
  background-color: #141824;
  border: 1px solid #2d3347;
  border-radius: 6px;
  padding: 10px 12px;
}
.poe-req {
  font-size: 12px;
  font-weight: 700;
  color: #e8e2d5;
}
.poe-opt-desc {
  font-size: 11px;
  color: #8c94a8;
}
.poe-step {
  font-size: 13px;
  color: #e8e2d5;
}
.poe-pct {
  font-size: 13px;
  font-weight: 700;
  color: #f0d08a;
}
progressbar trough {
  min-height: 14px;
  border-radius: 7px;
  background-color: #1a1f2e;
  border: 1px solid #3c4359;
}
progressbar progress {
  min-height: 14px;
  border-radius: 7px;
  background-image: linear-gradient(90deg, #9c722c, #e5be67);
}
.done-banner {
  font-size: 13px;
  font-weight: 700;
  color: #5bd98b;
}
.err-banner {
  font-size: 13px;
  font-weight: 700;
  color: #ef6a6a;
}
button.gold-btn {
  background-image: linear-gradient(180deg, #5a4420, #362811);
  color: #f6dfaa;
  border: 1px solid #b68d46;
  font-weight: 700;
  padding: 6px 14px;
}
"""

class InstallerOSD(Gtk.Application):
    def __init__(self):
        super().__init__(application_id="io.github.linuxknows.planofexile2installer")
        self.win = None
        self.bar = None
        self.step_lbl = None
        self.pct_lbl = None
        self.status_lbl = None
        self.classic_chk = None
        self.install_btn = None
        self.cancel_btn = None
        self.launch_btn = None
        self.close_btn = None
        self.choice_sent = False

    def _send_choice(self, text):
        if self.choice_sent:
            return
        self.choice_sent = True
        try:
            with open(choice_path, "w", encoding="utf-8") as cf:
                cf.write(text + "\n")
        except Exception:
            pass

    def do_activate(self):
        settings = Gtk.Settings.get_default()
        if settings:
            settings.set_property("gtk-application-prefer-dark-theme", True)
        prov = Gtk.CssProvider()
        prov.load_from_data(CSS)
        Gtk.StyleContext.add_provider_for_display(
            Gdk.Display.get_default(), prov, Gtk.STYLE_PROVIDER_PRIORITY_APPLICATION
        )

        self.win = Gtk.ApplicationWindow(application=self)
        self.win.set_title("Plan of Exile 2 v2.0.0 — Installer")
        self.win.set_default_size(520, 290 if has_classic else 220)
        self.win.set_resizable(False)
        self.win.connect("close-request", self._on_window_close)

        box = Gtk.Box(orientation=Gtk.Orientation.VERTICAL, spacing=10)
        box.set_margin_top(18)
        box.set_margin_bottom(16)
        box.set_margin_start(22)
        box.set_margin_end(22)

        title = Gtk.Label(label="Plan of Exile 2  —  v2.0.0")
        title.set_xalign(0)
        title.add_css_class("poe-title")
        box.append(title)

        sub = Gtk.Label(label=f"Install location: {install_prefix}")
        sub.set_xalign(0)
        sub.add_css_class("poe-sub")
        box.append(sub)

        if has_classic:
            opts = Gtk.Box(orientation=Gtk.Orientation.VERTICAL, spacing=6)
            opts.add_css_class("poe-opts")
            req_lbl = Gtk.Label(label="✓  Plan of Exile 2 — Standalone 1:1 PoE 2 Planner (Required)")
            req_lbl.set_xalign(0)
            req_lbl.add_css_class("poe-req")
            opts.append(req_lbl)

            self.classic_chk = Gtk.CheckButton(
                label="Also install Classic Path of Building (PoE2) Enhanced  (Optional)"
            )
            self.classic_chk.set_active(default_classic)
            if not need_prompt:
                self.classic_chk.set_sensitive(False)
            opts.append(self.classic_chk)

            desc = Gtk.Label(label="Adds the classic PoB2 window with Gear Planner & Skill Slots tabs.")
            desc.set_xalign(0)
            desc.set_margin_start(26)
            desc.add_css_class("poe-opt-desc")
            opts.append(desc)
            box.append(opts)

        row = Gtk.Box(orientation=Gtk.Orientation.HORIZONTAL, spacing=8)
        self.step_lbl = Gtk.Label(label="Ready to install Plan of Exile 2." if need_prompt else "Preparing installation…")
        self.step_lbl.set_xalign(0)
        self.step_lbl.set_hexpand(True)
        self.step_lbl.add_css_class("poe-step")
        self.pct_lbl = Gtk.Label(label="0%")
        self.pct_lbl.add_css_class("poe-pct")
        row.append(self.step_lbl)
        row.append(self.pct_lbl)
        box.append(row)

        self.bar = Gtk.ProgressBar()
        self.bar.set_fraction(0.0)
        box.append(self.bar)

        self.status_lbl = Gtk.Label(label="")
        self.status_lbl.set_xalign(0)
        self.status_lbl.set_wrap(True)
        self.status_lbl.set_visible(False)
        box.append(self.status_lbl)

        btn_box = Gtk.Box(orientation=Gtk.Orientation.HORIZONTAL, spacing=10)
        btn_box.set_halign(Gtk.Align.END)

        self.install_btn = Gtk.Button(label="Install Plan of Exile 2")
        self.install_btn.add_css_class("gold-btn")
        self.install_btn.connect("clicked", self._on_install_click)
        self.cancel_btn = Gtk.Button(label="Cancel")
        self.cancel_btn.connect("clicked", self._on_cancel_click)

        self.launch_btn = Gtk.Button(label="Launch Plan of Exile 2")
        self.launch_btn.add_css_class("gold-btn")
        self.launch_btn.connect("clicked", self._on_launch)
        self.launch_btn.set_visible(False)

        self.close_btn = Gtk.Button(label="Done")
        self.close_btn.connect("clicked", lambda *_: self.quit())
        self.close_btn.set_visible(False)

        if not need_prompt:
            self.install_btn.set_visible(False)
            self.cancel_btn.set_visible(False)

        btn_box.append(self.install_btn)
        btn_box.append(self.cancel_btn)
        btn_box.append(self.launch_btn)
        btn_box.append(self.close_btn)
        box.append(btn_box)

        self.win.set_child(box)
        self.win.present()

        if not need_prompt:
            self._send_choice("INSTALL_1" if default_classic else "INSTALL_0")
            threading.Thread(target=self._reader_thread, daemon=True).start()

    def _on_window_close(self, *_):
        if not self.choice_sent:
            self._send_choice("CANCEL")
        return False

    def _on_cancel_click(self, *_):
        self._send_choice("CANCEL")
        self.quit()

    def _on_install_click(self, *_):
        want_classic = bool(self.classic_chk and self.classic_chk.get_active())
        if self.classic_chk:
            self.classic_chk.set_sensitive(False)
        self.install_btn.set_visible(False)
        self.cancel_btn.set_visible(False)
        self.step_lbl.set_text("Preparing installation…")
        self._send_choice("INSTALL_1" if want_classic else "INSTALL_0")
        threading.Thread(target=self._reader_thread, daemon=True).start()

    def _on_launch(self, *_):
        if os.path.isfile(launch_cmd):
            subprocess.Popen(
                [launch_cmd],
                start_new_session=True,
                stdin=subprocess.DEVNULL,
                stdout=subprocess.DEVNULL,
                stderr=subprocess.DEVNULL,
            )
        self.quit()

    def _apply_update(self, pct, msg):
        self.bar.set_fraction(max(0.0, min(1.0, pct / 100.0)))
        self.pct_lbl.set_text(f"{pct}%")
        self.step_lbl.set_text(msg)
        return False

    def _apply_done(self, ok, msg):
        if ok:
            self.bar.set_fraction(1.0)
            self.pct_lbl.set_text("100%")
            self.step_lbl.set_text("Installation complete!")
            self.status_lbl.add_css_class("done-banner")
            self.status_lbl.set_text(f"✓  {msg}")
            self.launch_btn.set_visible(os.path.isfile(launch_cmd))
        else:
            self.status_lbl.add_css_class("err-banner")
            self.status_lbl.set_text(f"✕  {msg}")
            self.launch_btn.set_visible(False)
        self.status_lbl.set_visible(True)
        self.close_btn.set_visible(True)
        if auto_close:
            GLib.timeout_add(1600, lambda: (self.quit(), False)[1])
        return False

    def _reader_thread(self):
        try:
            with open(fifo_path, "r", encoding="utf-8") as f:
                for raw in f:
                    line = raw.rstrip("\r\n")
                    if line.startswith("STEP|"):
                        parts = line.split("|", 2)
                        pct = int(parts[1]) if len(parts) > 1 and parts[1].isdigit() else 0
                        msg = parts[2] if len(parts) > 2 else ""
                        GLib.idle_add(self._apply_update, pct, msg)
                    elif line.startswith("DONE|"):
                        GLib.idle_add(self._apply_done, True, line[5:])
                        return
                    elif line.startswith("FAIL|"):
                        GLib.idle_add(self._apply_done, False, line[5:])
                        return
        except Exception:
            GLib.idle_add(self.quit)

app = InstallerOSD()
app.run([])
PYEOF
        OSD_PID=$!
        local choice=""
        IFS= read -r choice <"$OSD_CHOICE_FIFO" || choice="CANCEL"
        rm -f "$OSD_CHOICE_FIFO" 2>/dev/null || true
        if [[ "$choice" == "CANCEL" ]]; then
            rm -f "$OSD_FIFO" 2>/dev/null || true
            echo "Installation canceled."
            trap - EXIT
            exit 0
        elif [[ "$choice" == "INSTALL_1" ]]; then
            INSTALL_CLASSIC=1
        else
            INSTALL_CLASSIC=0
        fi
        exec 3>"$OSD_FIFO"
        OSD_KIND="gtk4"
        return
    fi

    # 2) Fallback: KDE kdialog
    if command -v kdialog >/dev/null 2>&1; then
        if [[ "$need_prompt" -eq 1 ]]; then
            if kdialog --title "Plan of Exile 2 v2.0.0 — Installer" \
                --yesno "Install Plan of Exile 2?\n\nOptional: Would you ALSO like to install Classic Path of Building (PoE2) Enhanced?" \
                --yes-label "Install Both (+ Classic PoB2)" --no-label "Plan of Exile 2 Only" 2>/dev/null; then
                INSTALL_CLASSIC=1
            else
                INSTALL_CLASSIC=0
            fi
        fi
        if command -v qdbus6 >/dev/null 2>&1; then QDBUS_BIN="qdbus6"
        elif command -v qdbus >/dev/null 2>&1; then QDBUS_BIN="qdbus"
        fi
        if [[ -n "$QDBUS_BIN" ]]; then
            KDIALOG_REF="$(kdialog --title "Plan of Exile 2 v2.0.0 — Installer" --progressbar "Preparing installation…" 100 2>/dev/null || true)"
            if [[ -n "$KDIALOG_REF" ]]; then
                OSD_KIND="kdialog"
                return
            fi
        fi
    fi

    # 3) Fallback: zenity
    if command -v zenity >/dev/null 2>&1; then
        if [[ "$need_prompt" -eq 1 ]]; then
            if zenity --question --title="Plan of Exile 2 v2.0.0 — Installer" \
                --text="Also install Classic Path of Building (PoE2) Enhanced? (Optional)" \
                --ok-label="Yes, Install Both" --cancel-label="No, Plan of Exile 2 Only" 2>/dev/null; then
                INSTALL_CLASSIC=1
            else
                INSTALL_CLASSIC=0
            fi
        fi
        OSD_FIFO="$(mktemp -u /tmp/pob2-zenity.XXXXXX.fifo)"
        mkfifo "$OSD_FIFO"
        zenity --progress \
            --title="Plan of Exile 2 v2.0.0 — Installer" \
            --text="Preparing installation…" \
            --percentage=0 \
            --width=440 \
            --no-cancel <"$OSD_FIFO" >/dev/null 2>&1 &
        OSD_PID=$!
        exec 3>"$OSD_FIFO"
        OSD_KIND="zenity"
        return
    fi
}

osd_step() {
    local pct="$1"
    local msg="$2"
    local filled=$(( pct / 4 ))
    local empty=$(( 25 - filled ))
    local bar_f bar_e
    bar_f="$(printf '%*s' "$filled" '' | tr ' ' '#')"
    bar_e="$(printf '%*s' "$empty" '' | tr ' ' '-')"
    printf "\r  [%s%s] %3d%%  %-52s" "$bar_f" "$bar_e" "$pct" "$msg"

    case "$OSD_KIND" in
        gtk4)
            printf 'STEP|%d|%s\n' "$pct" "$msg" >&3 2>/dev/null || true
            ;;
        kdialog)
            $QDBUS_BIN $KDIALOG_REF Set "" value "$pct" >/dev/null 2>&1 || true
            $QDBUS_BIN $KDIALOG_REF setLabelText "$msg ($pct%)" >/dev/null 2>&1 || true
            ;;
        zenity)
            printf '%d\n# %s (%d%%)\n' "$pct" "$msg" "$pct" >&3 2>/dev/null || true
            ;;
    esac
}

osd_finish() {
    local ok="$1"
    local msg="$2"
    printf "\n"

    case "$OSD_KIND" in
        gtk4)
            if [[ "$ok" -eq 1 ]]; then
                printf 'DONE|%s\n' "$msg" >&3 2>/dev/null || true
            else
                printf 'FAIL|%s\n' "$msg" >&3 2>/dev/null || true
            fi
            exec 3>&- 2>/dev/null || true
            if [[ "$AUTO_CLOSE" -eq 1 && -n "$OSD_PID" ]]; then
                wait "$OSD_PID" 2>/dev/null || true
            fi
            rm -f "$OSD_FIFO" "$OSD_CHOICE_FIFO" 2>/dev/null || true
            ;;
        kdialog)
            $QDBUS_BIN $KDIALOG_REF close >/dev/null 2>&1 || true
            if [[ "$AUTO_CLOSE" -ne 1 ]]; then
                if [[ "$ok" -eq 1 ]]; then
                    kdialog --title "Plan of Exile 2 v2.0.0 — Installed" --msgbox "$msg" >/dev/null 2>&1 &
                else
                    kdialog --title "Plan of Exile 2 — Install Error" --error "$msg" >/dev/null 2>&1 &
                fi
            fi
            ;;
        zenity)
            printf '100\n# %s\n' "$msg" >&3 2>/dev/null || true
            exec 3>&- 2>/dev/null || true
            rm -f "$OSD_FIFO" 2>/dev/null || true
            if [[ "$AUTO_CLOSE" -ne 1 ]]; then
                if [[ "$ok" -eq 1 ]]; then
                    zenity --info --title="Plan of Exile 2 v2.0.0 — Installed" --text="$msg" >/dev/null 2>&1 &
                else
                    zenity --error --title="Plan of Exile 2 — Install Error" --text="$msg" >/dev/null 2>&1 &
                fi
            fi
            ;;
    esac

    if [[ "$ok" -eq 1 ]]; then
        osd_notify "Plan of Exile 2 v2.0.0 Installed" "$msg" "normal"
    else
        osd_notify "Plan of Exile 2 Install Failed" "$msg" "critical"
    fi
}

cleanup_on_err() {
    local rc=$?
    if [[ "$rc" -ne 0 ]]; then
        osd_finish 0 "Installation failed (exit code $rc). Check terminal output for details."
    fi
}
trap cleanup_on_err EXIT

# ---------------- Main Installation Flow ----------------
echo "==> Installing Plan of Exile 2 v2.0.0 to: $PREFIX"
osd_start_and_choose
osd_step 5 "Preparing installation directories…"
mkdir -p "$PREFIX" "$BIN_DIR" "$APP_DIR"

# Preserve existing user builds, settings, and studio artwork caches if upgrading in-place
osd_step 15 "Preserving existing builds, settings & artwork caches…"
TMP_PRESERVE=""
if [[ -d "$PREFIX/src/Builds" || -f "$PREFIX/src/Settings.xml" || -d "$PREFIX/studio/icon_cache" || -d "$PREFIX/studio/tree_cache" ]]; then
    TMP_PRESERVE="$(mktemp -d)"
    [[ -d "$PREFIX/src/Builds" ]] && cp -a "$PREFIX/src/Builds" "$TMP_PRESERVE/Builds"
    [[ -f "$PREFIX/src/Settings.xml" ]] && cp -a "$PREFIX/src/Settings.xml" "$TMP_PRESERVE/Settings.xml"
    [[ -d "$PREFIX/studio/icon_cache" ]] && cp -a "$PREFIX/studio/icon_cache" "$TMP_PRESERVE/icon_cache"
    [[ -d "$PREFIX/studio/tree_cache" ]] && cp -a "$PREFIX/studio/tree_cache" "$TMP_PRESERVE/tree_cache"
fi

osd_step 28 "Copying PoE 2 calculation engine & game data…"
rm -rf "$PREFIX/src" "$PREFIX/runtime" "$PREFIX/spec" "$PREFIX/studio"
cp -a "$SCRIPT_DIR/src" "$PREFIX/src"

osd_step 52 "Copying LuaJIT runtime & specs…"
[[ -d "$SCRIPT_DIR/runtime" ]] && cp -a "$SCRIPT_DIR/runtime" "$PREFIX/runtime"
[[ -d "$SCRIPT_DIR/spec" ]] && cp -a "$SCRIPT_DIR/spec" "$PREFIX/spec"

osd_step 66 "Installing Plan of Exile 2 desktop app…"
cp -a "$SCRIPT_DIR/studio" "$PREFIX/studio"
chmod +x "$PREFIX/studio/launch.sh" "$PREFIX/studio/desktop_app.py" "$PREFIX/studio/server.py" 2>/dev/null || true
for f in LICENSE THIRD_PARTY_NOTICES.md LICENSE.md README.md manifest.xml manifest.cfg help.txt changelog.txt; do
    [[ -f "$SCRIPT_DIR/$f" ]] && cp -a "$SCRIPT_DIR/$f" "$PREFIX/$f"
done

osd_step 78 "Restoring your saved builds & settings…"
mkdir -p "$PREFIX/src/Builds"
if [[ -n "$TMP_PRESERVE" ]]; then
    [[ -d "$TMP_PRESERVE/Builds" ]] && cp -a "$TMP_PRESERVE/Builds/." "$PREFIX/src/Builds/"
    [[ -f "$TMP_PRESERVE/Settings.xml" ]] && cp -a "$TMP_PRESERVE/Settings.xml" "$PREFIX/src/Settings.xml"
    [[ -d "$TMP_PRESERVE/icon_cache" ]] && cp -a "$TMP_PRESERVE/icon_cache" "$PREFIX/studio/icon_cache"
    [[ -d "$TMP_PRESERVE/tree_cache" ]] && cp -a "$TMP_PRESERVE/tree_cache" "$PREFIX/studio/tree_cache"
    rm -rf "$TMP_PRESERVE"
fi

# Required symlink for Lua runtime discovery
[[ -d "$PREFIX/runtime/lua" ]] && ln -sfn ../runtime/lua "$PREFIX/src/lua"

osd_step 88 "Installing launchers & desktop menu shortcuts…"
if [[ "$INSTALL_CLASSIC" -eq 1 && -f "$SCRIPT_DIR/bin/rusty-path-of-building" ]]; then
    install -m 0755 "$SCRIPT_DIR/bin/rusty-path-of-building" "$BIN_DIR/rusty-path-of-building"
    cat > "$BIN_DIR/pob2" <<EOF
#!/usr/bin/env bash
cd "$PREFIX" || exit 1
exec "$BIN_DIR/rusty-path-of-building" poe2 "\$@"
EOF
    chmod 0755 "$BIN_DIR/pob2"

    cat > "$APP_DIR/pob2.desktop" <<EOF
[Desktop Entry]
Name=Path of Building (PoE2) Enhanced
Comment=Classic Path of Building (PoE2) with Gear Planner & Skill Slots
Exec=$BIN_DIR/pob2 %u
Icon=$PREFIX/studio/icon.png
Terminal=false
Type=Application
Categories=Game;Utility;
StartupWMClass=rusty-path-of-building
EOF
    chmod 0644 "$APP_DIR/pob2.desktop"
fi

cat > "$BIN_DIR/plan-of-exile-2" <<EOF
#!/usr/bin/env bash
exec "$PREFIX/studio/launch.sh" "\$@"
EOF
chmod 0755 "$BIN_DIR/plan-of-exile-2"
ln -sfn "$BIN_DIR/plan-of-exile-2" "$BIN_DIR/pob2-studio"

ICON_DIR="${XDG_DATA_HOME:-$HOME/.local/share}/icons/hicolor/512x512/apps"
ICON_PATH="$PREFIX/studio/icon.png"
if [[ -f "$PREFIX/studio/icon.png" ]]; then
    mkdir -p "$ICON_DIR"
    install -m 0644 "$PREFIX/studio/icon.png" "$ICON_DIR/plan_of_exile_2.png"
    rm -f "$ICON_DIR/plan-of-exile-2.png"
    if command -v gtk-update-icon-cache >/dev/null 2>&1; then
        gtk-update-icon-cache -f -t "${XDG_DATA_HOME:-$HOME/.local/share}/icons/hicolor" 2>/dev/null || true
    fi
fi

cat > "$APP_DIR/plan-of-exile-2.desktop" <<EOF
[Desktop Entry]
Name=Plan of Exile 2
Comment=1:1 Path of Exile 2 Inventory, Stash, Passive Tree, Skills & Live PoB2 Planner
Exec=$BIN_DIR/plan-of-exile-2
Icon=$ICON_PATH
Terminal=false
Type=Application
Categories=Game;Utility;
StartupWMClass=io.github.linuxknows.PlanOfExile2
EOF
chmod 0644 "$APP_DIR/plan-of-exile-2.desktop"
rm -f "$APP_DIR/pob2-studio.desktop"

osd_step 96 "Refreshing desktop application database…"
if command -v update-desktop-database >/dev/null 2>&1; then
    update-desktop-database "$APP_DIR" 2>/dev/null || true
fi

osd_step 100 "Installation complete!"
trap - EXIT
if [[ "$INSTALL_CLASSIC" -eq 1 ]]; then
    DONE_TEXT="Installed Plan of Exile 2 and Classic Path of Building (PoE2) Enhanced to $PREFIX."
else
    DONE_TEXT="Installed Plan of Exile 2 to $PREFIX. Launch 'Plan of Exile 2' from your application menu or run 'plan-of-exile-2'."
fi
osd_finish 1 "$DONE_TEXT"

echo ""
echo "Installation complete!"
echo "  Launch Plan of Exile 2 (standalone app):  plan-of-exile-2"
[[ "$INSTALL_CLASSIC" -eq 1 ]] && echo "  Launch Classic Path of Building (PoE2):   pob2"
echo "  Or open 'Plan of Exile 2' from your desktop application menu."
if [[ ":$PATH:" != *":$BIN_DIR:"* ]]; then
    echo "  Note: Add '$BIN_DIR' to your PATH to run 'plan-of-exile-2' directly."
fi

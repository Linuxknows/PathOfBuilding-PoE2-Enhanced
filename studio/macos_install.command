#!/usr/bin/env bash
set -euo pipefail

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
ARCH="$(uname -m)"
if [[ "$ARCH" == "arm64" ]]; then
    ARCH_TAG="arm64"
else
    ARCH_TAG="x64"
fi

APP_NAME="Plan of Exile 2.app"
CLASSIC_APP_NAME="Path of Building (PoE2) Enhanced.app"
TARGET_DIR="/Applications"
if [[ ! -w "$TARGET_DIR" ]]; then
    TARGET_DIR="$HOME/Applications"
    mkdir -p "$TARGET_DIR"
fi
DST_APP="$TARGET_DIR/$APP_NAME"
DST_CLASSIC_APP="$TARGET_DIR/$CLASSIC_APP_NAME"

notify_mac() {
    local title="$1"
    local msg="$2"
    osascript -e "display notification \"$msg\" with title \"$title\"" >/dev/null 2>&1 || true
}

step_bar() {
    local pct="$1"
    local msg="$2"
    local filled=$(( pct / 4 ))
    local empty=$(( 25 - filled ))
    printf "\r  [%s%s] %3d%%  %-52s" \
        "$(printf '%*s' "$filled" '' | tr ' ' '#')" \
        "$(printf '%*s' "$empty" '' | tr ' ' '-')" \
        "$pct" "$msg"
}

# Locate architecture-specific app shell (unified bundle) or direct app fallback
SRC_SHELL="$SCRIPT_DIR/bin-$ARCH_TAG/$APP_NAME"
SRC_SHARED="$SCRIPT_DIR/shared"
SRC_RUSTY="$SCRIPT_DIR/bin-$ARCH_TAG/rusty-path-of-building"
if [[ ! -d "$SRC_SHELL" && -d "$SCRIPT_DIR/$APP_NAME" ]]; then
    SRC_SHELL="$SCRIPT_DIR/$APP_NAME"
fi
if [[ ! -d "$SRC_SHELL" ]]; then
    echo "Error: Could not find '$APP_NAME' for architecture $ARCH_TAG in $SCRIPT_DIR"
    exit 1
fi

# Ask user whether they also want the OPTIONAL Classic Path of Building (PoE2) Enhanced
INSTALL_CLASSIC=0
if [[ -f "$SRC_RUSTY" ]]; then
    PROMPT_CHOICE="$(osascript -e 'button returned of (display dialog "Install Plan of Exile 2 (v2.2.0) into Applications?\n\nOptional: You can also install Classic Path of Building (PoE2) Enhanced (classic PoB2 window with Gear Planner & Skill Slots) alongside Plan of Exile 2." with title "Plan of Exile 2 Installer" buttons {"Cancel", "Install Both (+ Classic PoB2)", "Plan of Exile 2 Only"} default button "Plan of Exile 2 Only")' 2>/dev/null || echo "FALLBACK")"
    if [[ "$PROMPT_CHOICE" == "Cancel" ]]; then
        echo "Installation canceled."
        exit 0
    elif [[ "$PROMPT_CHOICE" == "Install Both (+ Classic PoB2)" ]]; then
        INSTALL_CLASSIC=1
    elif [[ "$PROMPT_CHOICE" == "FALLBACK" && -t 0 ]]; then
        read -r -p "Also install Classic Path of Building (PoE2) Enhanced? (Optional) [y/N]: " ans
        [[ "$ans" =~ ^[Yy]$ ]] && INSTALL_CLASSIC=1
    fi
fi

echo "==> Installing $APP_NAME (v2.2.0, $ARCH_TAG) to $TARGET_DIR"
notify_mac "Plan of Exile 2 Installer" "Installing Plan of Exile 2 v2.2.0 ($ARCH_TAG)…"
step_bar 12 "Preserving existing builds & settings…"

TMP_KEEP=""
RES_DIR="$DST_APP/Contents/Resources"
if [[ -d "$RES_DIR/src/Builds" || -f "$RES_DIR/src/Settings.xml" || -d "$RES_DIR/studio/icon_cache" || -d "$RES_DIR/studio/tree_cache" ]]; then
    TMP_KEEP="$(mktemp -d)"
    [[ -d "$RES_DIR/src/Builds" ]] && cp -a "$RES_DIR/src/Builds" "$TMP_KEEP/Builds"
    [[ -f "$RES_DIR/src/Settings.xml" ]] && cp -a "$RES_DIR/src/Settings.xml" "$TMP_KEEP/Settings.xml"
    [[ -d "$RES_DIR/studio/icon_cache" ]] && cp -a "$RES_DIR/studio/icon_cache" "$TMP_KEEP/icon_cache"
    [[ -d "$RES_DIR/studio/tree_cache" ]] && cp -a "$RES_DIR/studio/tree_cache" "$TMP_KEEP/tree_cache"
fi

step_bar 32 "Installing $APP_NAME ($ARCH_TAG native binary)…"
rm -rf "$DST_APP"
cp -a "$SRC_SHELL" "$DST_APP"
chmod +x "$DST_APP/Contents/MacOS/"* 2>/dev/null || true
chmod +x "$DST_APP/Contents/Resources/bin/luajit" 2>/dev/null || true

if [[ -d "$SRC_SHARED" ]]; then
    step_bar 58 "Copying PoE 2 calculation engine & studio assets…"
    mkdir -p "$DST_APP/Contents/Resources"
    cp -a "$SRC_SHARED/src" "$DST_APP/Contents/Resources/src"
    cp -a "$SRC_SHARED/runtime" "$DST_APP/Contents/Resources/runtime"
    cp -a "$SRC_SHARED/studio" "$DST_APP/Contents/Resources/studio"
    [[ -f "$SRC_SHARED/LICENSE" ]] && cp -a "$SRC_SHARED/LICENSE" "$DST_APP/Contents/Resources/"
    [[ -f "$SRC_SHARED/THIRD_PARTY_NOTICES.md" ]] && cp -a "$SRC_SHARED/THIRD_PARTY_NOTICES.md" "$DST_APP/Contents/Resources/"
    [[ -f "$SRC_SHARED/LICENSE.md" ]] && cp -a "$SRC_SHARED/LICENSE.md" "$DST_APP/Contents/Resources/"
    [[ -f "$SRC_SHARED/README.md" ]] && cp -a "$SRC_SHARED/README.md" "$DST_APP/Contents/Resources/"
fi

step_bar 78 "Clearing macOS quarantine flag…"
xattr -dr com.apple.quarantine "$DST_APP" >/dev/null 2>&1 || true

step_bar 86 "Restoring saved builds & settings…"
mkdir -p "$DST_APP/Contents/Resources/src/Builds"
[[ -d "$DST_APP/Contents/Resources/runtime/lua" ]] && ln -sfn ../runtime/lua "$DST_APP/Contents/Resources/src/lua"
if [[ -n "$TMP_KEEP" ]]; then
    [[ -d "$TMP_KEEP/Builds" ]] && cp -a "$TMP_KEEP/Builds/." "$DST_APP/Contents/Resources/src/Builds/"
    [[ -f "$TMP_KEEP/Settings.xml" ]] && cp -a "$TMP_KEEP/Settings.xml" "$DST_APP/Contents/Resources/src/Settings.xml"
    [[ -d "$TMP_KEEP/icon_cache" ]] && cp -a "$TMP_KEEP/icon_cache" "$DST_APP/Contents/Resources/studio/icon_cache"
    [[ -d "$TMP_KEEP/tree_cache" ]] && cp -a "$TMP_KEEP/tree_cache" "$DST_APP/Contents/Resources/studio/tree_cache"
    rm -rf "$TMP_KEEP"
fi

if [[ "$INSTALL_CLASSIC" -eq 1 && -f "$SRC_RUSTY" ]]; then
    step_bar 93 "Installing optional Classic Path of Building (PoE2) Enhanced…"
    rm -rf "$DST_CLASSIC_APP"
    mkdir -p "$DST_CLASSIC_APP/Contents/MacOS" "$DST_CLASSIC_APP/Contents/Resources"
    cp -a "$SRC_RUSTY" "$DST_CLASSIC_APP/Contents/MacOS/rusty-path-of-building"
    chmod +x "$DST_CLASSIC_APP/Contents/MacOS/rusty-path-of-building"
    if [[ -f "$DST_APP/Contents/Resources/studio/icon.icns" ]]; then
        cp -a "$DST_APP/Contents/Resources/studio/icon.icns" "$DST_CLASSIC_APP/Contents/Resources/icon.icns"
    fi
    cat > "$DST_CLASSIC_APP/Contents/MacOS/launch" <<EOF
#!/usr/bin/env bash
cd "$DST_APP/Contents/Resources" || exit 1
exec "\$(dirname "\$0")/rusty-path-of-building" poe2 "\$@"
EOF
    chmod +x "$DST_CLASSIC_APP/Contents/MacOS/launch"
    cat > "$DST_CLASSIC_APP/Contents/Info.plist" <<'EOF'
<?xml version="1.0" encoding="UTF-8"?>
<!DOCTYPE plist PUBLIC "-//Apple//DTD PLIST 1.0//EN" "http://www.apple.com/DTDs/PropertyList-1.0.dtd">
<plist version="1.0">
<dict>
  <key>CFBundleName</key><string>Path of Building (PoE2) Enhanced</string>
  <key>CFBundleExecutable</key><string>launch</string>
  <key>CFBundleIdentifier</key><string>io.github.linuxknows.pob2enhanced</string>
  <key>CFBundleVersion</key><string>2.2.0</string>
  <key>CFBundleIconFile</key><string>icon.icns</string>
  <key>CFBundlePackageType</key><string>APPL</string>
</dict>
</plist>
EOF
    xattr -dr com.apple.quarantine "$DST_CLASSIC_APP" >/dev/null 2>&1 || true
fi

step_bar 100 "Installation complete!"
printf "\n\nInstalled to: %s\n" "$DST_APP"
[[ "$INSTALL_CLASSIC" -eq 1 ]] && printf "Classic PoB2 installed to: %s\n" "$DST_CLASSIC_APP"
notify_mac "Plan of Exile 2 Installed" "Installed to $TARGET_DIR. Open from Applications or Spotlight."

DONE_MSG="Plan of Exile 2 v2.2.0 has been installed to $TARGET_DIR!"
if [[ "$INSTALL_CLASSIC" -eq 1 ]]; then
    DONE_MSG="$DONE_MSG\n\nClassic Path of Building (PoE2) Enhanced was also installed."
fi
CHOICE="$(osascript -e "button returned of (display dialog \"$DONE_MSG\" with title \"Plan of Exile 2 Installer\" buttons {\"Done\", \"Launch Now\"} default button \"Launch Now\")" 2>/dev/null || echo "Done")"
if [[ "$CHOICE" == "Launch Now" ]]; then
    open "$DST_APP"
fi

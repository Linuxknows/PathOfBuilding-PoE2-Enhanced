#!/usr/bin/env bash
set -euo pipefail

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
APP_NAME="PoE 2 Build Studio.app"
SRC_APP="$SCRIPT_DIR/$APP_NAME"
TARGET_DIR="/Applications"
if [[ ! -w "$TARGET_DIR" ]]; then
    TARGET_DIR="$HOME/Applications"
    mkdir -p "$TARGET_DIR"
fi
DST_APP="$TARGET_DIR/$APP_NAME"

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
    printf "\r  [%s%s] %3d%%  %-50s" \
        "$(printf '%*s' "$filled" '' | tr ' ' '#')" \
        "$(printf '%*s' "$empty" '' | tr ' ' '-')" \
        "$pct" "$msg"
}

echo "==> Installing $APP_NAME (v2.0.0-enhanced) to $TARGET_DIR"
notify_mac "PoE 2 Build Studio Installer" "Installing PoE 2 Build Studio v2.0.0…"
step_bar 15 "Checking existing builds & settings…"

TMP_KEEP=""
RES_DIR="$DST_APP/Contents/Resources"
if [[ -d "$RES_DIR/src/Builds" || -f "$RES_DIR/src/Settings.xml" ]]; then
    TMP_KEEP="$(mktemp -d)"
    [[ -d "$RES_DIR/src/Builds" ]] && cp -a "$RES_DIR/src/Builds" "$TMP_KEEP/Builds"
    [[ -f "$RES_DIR/src/Settings.xml" ]] && cp -a "$RES_DIR/src/Settings.xml" "$TMP_KEEP/Settings.xml"
fi

step_bar 45 "Copying $APP_NAME to $TARGET_DIR…"
rm -rf "$DST_APP"
cp -a "$SRC_APP" "$DST_APP"

step_bar 75 "Clearing macOS quarantine flag…"
xattr -dr com.apple.quarantine "$DST_APP" >/dev/null 2>&1 || true

step_bar 90 "Restoring saved builds & settings…"
mkdir -p "$DST_APP/Contents/Resources/src/Builds"
if [[ -n "$TMP_KEEP" ]]; then
    [[ -d "$TMP_KEEP/Builds" ]] && cp -a "$TMP_KEEP/Builds/." "$DST_APP/Contents/Resources/src/Builds/"
    [[ -f "$TMP_KEEP/Settings.xml" ]] && cp -a "$TMP_KEEP/Settings.xml" "$DST_APP/Contents/Resources/src/Settings.xml"
    rm -rf "$TMP_KEEP"
fi

step_bar 100 "Installation complete!"
printf "\n\nInstalled to: %s\n" "$DST_APP"
notify_mac "PoE 2 Build Studio Installed" "Installed to $TARGET_DIR. Open from Applications or Spotlight."

CHOICE="$(osascript -e "button returned of (display dialog \"PoE 2 Build Studio v2.0.0 has been installed to $TARGET_DIR!\" with title \"PoE 2 Build Studio Installer\" buttons {\"Done\", \"Launch Now\"} default button \"Launch Now\")" 2>/dev/null || echo "Done")"
if [[ "$CHOICE" == "Launch Now" ]]; then
    open "$DST_APP"
fi

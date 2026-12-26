#!/usr/bin/env bash
# App Store screenshots on a 6.9" iPhone simulator (1320 × 2868).
# Builds the Release app for the simulator, opens each screen through the
# -route launch argument, and saves PNGs to app/store/screenshots/ios/.
#
#   app/store/screenshots.sh            # build, then shoot
#   APP=/path/Malayalam.app app/store/screenshots.sh   # reuse a build
set -euo pipefail
cd "$(dirname "$0")/.."

DEVICE_NAME="${DEVICE_NAME:-iPhone 16 Pro Max}"
OUT_DIR="store/screenshots/ios"
BUNDLE_ID="feregrino.no.malayalam"
UDID=$(xcrun simctl list devices available | grep -F "$DEVICE_NAME (" | head -1 | sed -E 's/.*\(([0-9A-F-]{36})\).*/\1/')
[ -n "$UDID" ] || { echo "No simulator named $DEVICE_NAME"; exit 1; }

if [ -z "${APP:-}" ]; then
  DD="${TMPDIR:-/tmp}/malayalam-screens-dd"
  [ -d ios ] || LANG=en_US.UTF-8 npx expo prebuild --platform ios
  (cd ios && LANG=en_US.UTF-8 xcodebuild -workspace Malayalam.xcworkspace -scheme Malayalam \
    -configuration Release -destination "id=$UDID" -derivedDataPath "$DD" build -quiet)
  APP="$DD/Build/Products/Release-iphonesimulator/Malayalam.app"
fi

xcrun simctl boot "$UDID" 2>/dev/null || true
xcrun simctl bootstatus "$UDID" -b >/dev/null
xcrun simctl status_bar "$UDID" override --time "9:41" --batteryState charged --batteryLevel 100 \
  --cellularBars 4 --wifiBars 3 --dataNetwork wifi
xcrun simctl ui "$UDID" appearance light
xcrun simctl uninstall "$UDID" "$BUNDLE_ID" 2>/dev/null || true  # fresh state: default Explain text
xcrun simctl install "$UDID" "$APP"
mkdir -p "$OUT_DIR"

# shot <file> <route> [appearance]: cold-start the app on a route and capture it.
shot() {
  xcrun simctl ui "$UDID" appearance "${3:-light}"
  xcrun simctl terminate "$UDID" "$BUNDLE_ID" 2>/dev/null || true
  # The app reads -route at launch (see useLaunchRoute in app/src/app/(tabs)/_layout.tsx).
  # Deep links can't be used here, since iOS asks "Open in…?" first.
  xcrun simctl launch "$UDID" "$BUNDLE_ID" -route "$2" >/dev/null
  sleep 4
  xcrun simctl io "$UDID" screenshot --type=png "$OUT_DIR/$1.png" >/dev/null 2>&1
  echo "saved $OUT_DIR/$1.png"
}

enc() { node -e 'process.stdout.write(encodeURIComponent(process.argv[1]))' "$1"; }

shot 1-dictionary "/?q=water"
shot 2-word       "/word/$(enc 'നന്ദി')"
shot 3-explain    "/explain"
shot 4-alphabet   "/alphabet"
shot 5-word-dark  "/word/$(enc 'മലയാളം')" dark

xcrun simctl ui "$UDID" appearance light
xcrun simctl status_bar "$UDID" clear

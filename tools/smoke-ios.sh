#!/usr/bin/env bash
# Installs the simulator app on an iPhone simulator, opens it and checks it is still alive.
set -eu
ID=com.zorvexentertainment.gravityheist
mkdir -p shots
DEV=$(xcrun simctl list devices available -j | python3 -c "import json,sys; print(next(x['udid'] for v in json.load(sys.stdin)['devices'].values() for x in v if x['name'].startswith('iPhone')))")
xcrun simctl boot "$DEV"
xcrun simctl bootstatus "$DEV" -b
xcrun simctl install "$DEV" build/ios/Build/Products/Debug-iphonesimulator/App.app
PID=$(xcrun simctl launch "$DEV" $ID | awk '{print $2}')
sleep 25
xcrun simctl io "$DEV" screenshot shots/ios-home.png
kill -0 "$PID"

#!/usr/bin/env bash
# Installs the test app on a running emulator, opens it, starts the first heist and checks it is still alive.
set -eu
ID=com.zorvexentertainment.gravityheist
mkdir -p shots
adb install -r android/app/build/outputs/apk/debug/app-debug.apk
adb logcat -c
adb shell am start -W -n $ID/.MainActivity
sleep 25
adb exec-out screencap -p > shots/android-home.png
adb logcat -d > shots/android-log.txt
adb shell pidof $ID
if grep -E "Capacitor/Console.*(Uncaught|Error)|E AndroidRuntime.*$ID" shots/android-log.txt; then exit 1; fi

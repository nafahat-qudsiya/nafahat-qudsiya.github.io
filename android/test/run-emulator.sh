#!/usr/bin/env bash
# يثبّت الـAPK في المحاكي، يفتحه، ثم يشغّل webview-audio.mjs عبر DevTools.
set -u
adb install -r android/app/build/outputs/apk/debug/app-debug.apk
adb shell am start -n com.nafahat.khalwatiya/.MainActivity
sleep 12
SOCK=$(adb shell cat /proc/net/unix | grep -o 'webview_devtools_remote_[0-9]*' | head -1)
echo "socket: $SOCK"
adb forward tcp:9222 "localabstract:$SOCK"
adb shell dumpsys package com.google.android.webview | grep -m1 versionName || true
node android/test/webview-audio.mjs
RC=$?
adb logcat -d | grep -iE 'chromium|MediaPlayer|AudioTrack|nafahat' | tail -40 || true
exit $RC

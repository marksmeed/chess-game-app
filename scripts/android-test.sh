#!/bin/bash
# Installs the built app on a simulated Android phone, plays it, and leaves pictures and logs in build/results.
set -uo pipefail
OUT=build/results; mkdir -p "$OUT"
echo 'KERNEL=="kvm", GROUP="kvm", MODE="0666", OPTIONS+="static_node=kvm"' | sudo tee /etc/udev/rules.d/99-kvm.rules >/dev/null
sudo udevadm control --reload-rules; sudo udevadm trigger --name-match=kvm
SDK=$ANDROID_HOME; export PATH=$SDK/cmdline-tools/latest/bin:$SDK/platform-tools:$SDK/emulator:$PATH ANDROID_AVD_HOME=$HOME/avd; mkdir -p "$ANDROID_AVD_HOME"
IMG='system-images;android-36;google_apis;x86_64'
yes | sdkmanager --install emulator platform-tools "$IMG" > "$OUT/sdk.txt" 2>&1 || { tail -5 "$OUT/sdk.txt"; exit 1; }
echo no | avdmanager create avd -n t -k "$IMG" -d pixel_6 --force
emulator -avd t -no-window -no-audio -no-boot-anim -no-snapshot -gpu swiftshader_indirect -memory 4096 -cores 4 -skin 720x1600 > "$OUT/emulator.txt" 2>&1 &
timeout 300 adb wait-for-device shell 'while [ "$(getprop sys.boot_completed)" != 1 ]; do sleep 2; done' || { echo "phone did not start"; tail "$OUT/emulator.txt"; exit 1; }
adb shell wm density 320; adb shell svc power stayon true; adb shell input keyevent 82
adb shell dumpsys webviewupdate | grep -i "current webview" | tee "$OUT/webview.txt"
adb logcat -c; adb logcat > "$OUT/logcat.txt" &
fail=0
timeout 720 node tests/android.mjs || fail=1
# The store version is shrunk and can't be inspected, so just check it opens, takes a tap and stays up.
ID=$(node -p "require('./capacitor.config.json').appId")
adb uninstall "$ID" >/dev/null; adb install -r build/android/app-release.apk || fail=1
adb shell am start -W -n "$ID/.MainActivity"; sleep 30; adb exec-out screencap -p > "$OUT/release-1.png"
adb shell input tap 360 800; sleep 10; adb exec-out screencap -p > "$OUT/release-2.png"
adb shell pidof "$ID" && echo "PASS store version still running" || { echo "FAIL store version stopped"; fail=1; }
grep -E "FATAL EXCEPTION|E AndroidRuntime" -A8 "$OUT/logcat.txt" | grep -A8 "$ID" && fail=1
adb emu kill >/dev/null 2>&1; exit $fail

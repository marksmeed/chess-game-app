#!/bin/bash
# Installs the built app on a simulated Android phone, plays it, and leaves pictures and logs in build/results.
set -uo pipefail
OUT=build/results; mkdir -p "$OUT"
echo 'KERNEL=="kvm", GROUP="kvm", MODE="0666", OPTIONS+="static_node=kvm"' | sudo tee /etc/udev/rules.d/99-kvm.rules >/dev/null
sudo udevadm control --reload-rules; sudo udevadm trigger --name-match=kvm
SDK=$ANDROID_HOME; export PATH=$SDK/cmdline-tools/latest/bin:$SDK/platform-tools:$SDK/emulator:$PATH ANDROID_AVD_HOME=$HOME/avd; mkdir -p "$ANDROID_AVD_HOME"
IMG='system-images;android-36;google_apis;x86_64'
yes 2>/dev/null | sdkmanager --install emulator platform-tools "$IMG" > "$OUT/sdk.txt" 2>&1 # "yes" always ends with an error here, so check the result instead
[ -d "$SDK/system-images/android-36/google_apis/x86_64" ] && [ -x "$SDK/emulator/emulator" ] || { tail -c 600 "$OUT/sdk.txt"; exit 1; }
echo no | avdmanager create avd -n t -k "$IMG" -d pixel_6 --force
emulator -avd t -no-window -no-audio -no-boot-anim -no-snapshot -gpu swiftshader_indirect -memory 4096 -cores 4 -skin 360x800 > "$OUT/emulator.txt" 2>&1 &
timeout 300 adb wait-for-device shell 'while [ "$(getprop sys.boot_completed)" != 1 ]; do sleep 2; done' || { echo "phone did not start"; tail "$OUT/emulator.txt"; exit 1; }
adb shell wm density 160 # few pixels, because everything is drawn without a graphics chip; adb shell svc power stayon true; adb shell input keyevent 82
adb shell dumpsys webviewupdate | grep -i "current webview" | tee "$OUT/webview.txt"
adb logcat -c; adb logcat > "$OUT/logcat.txt" &
fail=0
# The Google Play answers say the app reads no files, photos or location, so list what it asks for
PERMS=$("$(ls -d "$SDK"/build-tools/*/ | sort -V | tail -1)aapt2" dump permissions build/android/app-release.apk); echo "$PERMS"
echo "$PERMS" | grep -qiE "STORAGE|MEDIA|LOCATION|CONTACTS|CAMERA" && { echo "FAIL asks for a permission it should not need"; fail=1; } || echo "PASS asks for no storage, photo or location permission"
timeout 1080 node tests/android.mjs || fail=1
# The store version is shrunk and can't be inspected, so just check it opens, takes a tap and stays up.
ID=$(node -p "require('./capacitor.config.json').appId")
adb uninstall "$ID" >/dev/null; adb install -r build/android/app-release.apk || fail=1
adb shell am start -W -n "$ID/.MainActivity"; sleep 30; adb exec-out screencap -p > "$OUT/release-1.png"
adb shell input tap 180 400; sleep 10; adb exec-out screencap -p > "$OUT/release-2.png"
adb shell pidof "$ID" && echo "PASS store version still running" || { echo "FAIL store version stopped"; fail=1; }
grep -E "FATAL EXCEPTION|E AndroidRuntime" -A8 "$OUT/logcat.txt" | grep -A8 "$ID" && fail=1
# A small contact sheet goes in the log, for anyone who can read logs but not download files
montage "$OUT"/[1-9]*.png "$OUT"/release-*.png -resize 240x -tile 5x -geometry +4+4 -quality 60 "$OUT/sheet.jpg" 2>/dev/null || { sudo apt-get install -y -qq imagemagick >/dev/null 2>&1; montage "$OUT"/[1-9]*.png "$OUT"/release-*.png -resize 240x -tile 5x -geometry +4+4 -quality 60 "$OUT/sheet.jpg"; }
echo SHEET-START; base64 -w 1000 "$OUT/sheet.jpg"; echo SHEET-END
adb emu kill >/dev/null 2>&1; exit $fail

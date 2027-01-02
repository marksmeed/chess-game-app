#!/bin/bash
# Opens the shrunk app on a simulated Android phone, answers the permission question, starts a game and joins it from this computer.
set -uo pipefail
APK=android/app/build/outputs/apk/release/app-release.apk ID=com.collieandhen.sidecartest OUT=build/phone; mkdir -p $OUT
echo 'KERNEL=="kvm", GROUP="kvm", MODE="0666", OPTIONS+="static_node=kvm"' | sudo tee /etc/udev/rules.d/99-kvm.rules >/dev/null
sudo udevadm control --reload-rules; sudo udevadm trigger --name-match=kvm
SDK=$ANDROID_HOME; export PATH=$SDK/cmdline-tools/latest/bin:$SDK/platform-tools:$SDK/emulator:$PATH ANDROID_AVD_HOME=$HOME/avd; mkdir -p "$ANDROID_AVD_HOME"
yes 2>/dev/null | sdkmanager --install emulator platform-tools "$IMG" > $OUT/sdk.txt 2>&1
echo no | avdmanager create avd -n t -k "$IMG" -d pixel_6 --force || { tail -c 600 $OUT/sdk.txt; exit 1; }
emulator -avd t -no-window -no-audio -no-boot-anim -no-snapshot -gpu swiftshader_indirect -memory 4096 -cores 4 -skin 360x800 > $OUT/emulator.txt 2>&1 &
timeout 300 adb wait-for-device shell 'while [ "$(getprop sys.boot_completed)" != 1 ]; do sleep 2; done' || { tail $OUT/emulator.txt; exit 1; }
adb shell wm density 160; adb shell input keyevent 82; echo "Android version: $(adb shell getprop ro.build.version.sdk)"
adb logcat -c; adb logcat > $OUT/logcat.txt &
shot(){ adb exec-out screencap -p > "$OUT/$1.png"; }
# tap <words>: finds them on the screen, waiting up to 40 seconds
tap(){ for _ in $(seq 20); do adb shell uiautomator dump /sdcard/u.xml >/dev/null 2>&1; B=$(adb shell cat /sdcard/u.xml | tr '>' '\n' | grep -E "(text|content-desc)=\"$1\"" | head -1 | grep -oE 'bounds="[^"]*"' | grep -oE '[0-9]+' | tr '\n' ' ')
 if [ -n "$B" ]; then set -- "$1" $B; adb shell input tap $((($2+$4)/2)) $((($3+$5)/2)); echo "tapped $1"; return 0; fi; sleep 2; done; echo "FAIL could not find: $1"; adb shell cat /sdcard/u.xml | grep -oE '(text|content-desc)="[^"]+"' | head -20; return 1; }
fail=0
adb install -r $APK || exit 1
adb shell am start -W -n $ID/.MainActivity; sleep 5; shot 1-menu
tap "1. Start on this phone" || fail=1; sleep 2; shot 2-question
if [ "$(adb shell getprop ro.build.version.sdk)" -ge 37 ]; then tap "Allow" && echo "PASS it asked first" || fail=1; fi
sleep 3; shot 3-waiting
adb forward tcp:47653 tcp:47653
node -e '
const s=require("net").connect(47653,"127.0.0.1"),say=o=>s.write(JSON.stringify(o)+"\n");let b="",seen={};
s.on("connect",()=>say({h:{v:1,name:"Computer"}}));s.on("error",e=>console.log(e.message));
s.on("data",d=>{b+=d;let i;while((i=b.indexOf("\n"))>=0){const o=JSON.parse(b.slice(0,i));b=b.slice(i+1);if("p" in o)say({q:o.p});if(o.w){seen.welcome=o.w;say({m:{honk:1}})}if(o.m)seen.dots=(seen.dots||0)+1}});
let t=0;setInterval(()=>say({m:{x:.3+.002*(t++%60),y:.3},x:1}),50);
setTimeout(()=>{const ok=seen.welcome&&seen.welcome.me===1&&seen.dots>60;console.log(ok?"PASS":"FAIL","joined the phone over the network",JSON.stringify(seen));process.exit(ok?0:1)},8000)' & J=$!
sleep 6; shot 4-joined; wait $J || fail=1
adb shell dumpsys servicediscovery 2>/dev/null | grep -i -m3 "sidecar-race" || true
tap "Stop" || fail=1; sleep 1; tap "2. Join from the other phone" || fail=1; sleep 4; shot 5-looking
adb shell pidof $ID >/dev/null && echo "PASS still running" || { echo "FAIL it stopped"; fail=1; }
# Only this app's crashes count: the tool that reads the screen sometimes crashes by itself
crashed(){ grep -E "FATAL EXCEPTION" -A8 "$1" | grep -A8 "Process: $ID"; }; crashed $OUT/logcat.txt && fail=1; grep -iE "Capacitor.*(error|exception)" $OUT/logcat.txt | head
which montage >/dev/null || sudo apt-get install -y -qq imagemagick >/dev/null 2>&1
montage $OUT/[1-9]-*.png -resize 240x -tile 5x -geometry +4+4 -quality 60 $OUT/sheet.jpg; echo SHEET-START; base64 -w 1000 $OUT/sheet.jpg; echo SHEET-END
adb emu kill >/dev/null 2>&1; exit $fail

#!/bin/bash
# Opens the built app on a simulated iPhone and collects pictures and logs in build/results.
# GitHub's Macs have no real graphics chip, so the test copy draws slowly on purpose (see lighten below).
# Every command has a time limit so a stuck one shows up in the log.
set -uo pipefail
OUT=build/results; mkdir -p "$OUT"
lim() { perl -e 'alarm shift; exec @ARGV or exit 127' "$@"; }
note() { echo "$(date +%T) $*" | tee -a "$OUT/steps.txt"; }
case "${1:-run}" in
lighten) # only for the simulator copy, before "cap sync"
  python3 - <<'P'
p='www/index.html'; s=open(p).read()
shim='''<script>/* simulator test only */
Object.defineProperty(window,'devicePixelRatio',{get:()=>1});
window.requestAnimationFrame=f=>setTimeout(()=>f(performance.now()),500);
// the 3D board is not drawn at all: it is hidden behind the title picture, and even a few drawings can hang the Mac
for(const C of [window.WebGLRenderingContext,window.WebGL2RenderingContext])if(C)for(const k of ['clear','drawElements','drawArrays','drawElementsInstanced','drawArraysInstanced'])if(C.prototype[k])C.prototype[k]=()=>{};
window.addEventListener('error',e=>console.error('PAGE ERROR '+e.message));
window.addEventListener('unhandledrejection',e=>console.error('PAGE REJECTION '+e.reason));
// does each kind of sound file load and decode here? "raw" is what the iPhone gives, "game" is what the game gets
const raw=window.fetch.bind(window);addEventListener('load',()=>setTimeout(async()=>{for(const f of ['music/menu','music/cars','music/orcs','music/graveyard-surf','music/neon-static','music/wasteland-blues','sfx/win','voice/k1a']){let m='SOUND CHECK '+f;try{const r=await raw(f+'.mp3');m+=' raw='+r.status+'/'+r.ok;const g=await fetch(f+'.mp3');m+=' game='+g.status+'/'+g.ok;const b=await new OfflineAudioContext(2,44100,44100).decodeAudioData(await g.arrayBuffer());m+=' seconds='+b.duration.toFixed(1)}catch(e){m+=' FAILED '+e}console.log(m)}},3000));
setInterval(()=>{const l=document.getElementById('load'),t=document.getElementById('title');console.log('PAGE STATE loading='+!!l+' title='+!!(t&&!t.hidden)+' size='+innerWidth+'x'+innerHeight+' cutout='+getComputedStyle(document.querySelector('header')).paddingTop)},5000);
</script><style>/* simulator test only */*,*::before,*::after{animation:none!important;transition:none!important}</style>'''
assert '<head>' in s; open(p,'w').write(s.replace('<head>','<head>'+shim,1))
P
  ;;
run)
  ID=$(node -p "require('./capacitor.config.json').appId"); ok=1
  shot() { lim 60 xcrun simctl io "$UDID" screenshot "$OUT/$1.png" && note "picture $1" || note "picture $1 FAILED ($?)"; }
  # if the Mac gets stuck, stop the simulated phone after 5 minutes, so the log and pictures still get out
  ( sleep 300; echo "$(date +%T) STUCK, load $(sysctl -n vm.loadavg)" >> "$OUT/steps.txt"; ps -Ao %cpu,comm -r | head -15 >> "$OUT/steps.txt"; pkill -9 launchd_sim ) & DOG=$!
  shot 0-home
  lim 120 xcrun simctl install "$UDID" build/dd/Build/Products/Debug-iphonesimulator/App.app && note installed || { note "install FAILED ($?)"; ok=0; }
  # stdout from the app includes the page's console messages
  lim 90 xcrun simctl launch --stdout="$PWD/$OUT/app-out.txt" --stderr="$PWD/$OUT/app-err.txt" "$UDID" "$ID" && note launched || { note "launch FAILED ($?)"; ok=0; }
  sleep 15; shot 1-after-15s
  sleep 25; shot 2-after-45s
  lim 60 xcrun simctl spawn "$UDID" launchctl list 2>/dev/null | grep "$ID" >> "$OUT/steps.txt" && note "still running" || { note "app not running"; ok=0; }
  lim 60 xcrun simctl terminate "$UDID" "$ID"; lim 60 xcrun simctl shutdown "$UDID"
  kill $DOG 2>/dev/null; ps -Ao %cpu,comm -r | head -8 | tee -a "$OUT/steps.txt"
  uptime | tee -a "$OUT/steps.txt"
  [ $ok = 1 ] ;;
esac

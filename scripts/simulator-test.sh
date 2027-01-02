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
setInterval(()=>{const l=document.getElementById('load'),t=document.getElementById('title');console.log('PAGE STATE loading='+!!l+' title='+!!(t&&!t.hidden)+' size='+innerWidth+'x'+innerHeight+' cutout='+getComputedStyle(document.querySelector('header')).paddingTop)},5000);
</script><style>/* simulator test only */*,*::before,*::after{animation:none!important;transition:none!important}</style>'''
assert '<head>' in s; open(p,'w').write(s.replace('<head>','<head>'+shim,1))
P
  ;;
sound) # instead of the game, a page that loads the sound files and writes the answers where the picture shows them
  cat > www/index.html <<'H'
<!DOCTYPE html><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover">
<body style="font:15px/1.5 monospace;padding:80px 10px;background:#fff;color:#000"><div id="o">Checking</div>
<script>window.raw=window.fetch.bind(window)</script><script src="lib/sound.js"></script><script>
(async()=>{const o=document.getElementById('o');o.innerHTML='file: iPhone says / game gets / length';
for(const f of ['music/menu','music/cars','music/orcs','music/graveyard-surf','music/neon-static','music/wasteland-blues','sfx/win','voice/k1a','voice/h20a']){let m=f;
try{const r=await raw(f+'.mp3');m+=': '+r.status+' '+(r.ok?'ok':'not ok');const g=await fetch(f+'.mp3');m+=' / '+g.status+' '+(g.ok?'ok':'not ok');const b=await new OfflineAudioContext(2,44100,44100).decodeAudioData(await g.arrayBuffer());m+=' / '+b.duration.toFixed(1)+'s'}catch(e){m+=' FAILED '+e}
o.append(document.createElement('br'),m)}o.append(document.createElement('br'),'finished')})()</script>
H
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
  # the sound page has said all it has to say, and the longer the Mac runs the likelier it locks up
  if grep -q "iPhone says" www/index.html; then [ -s "$OUT/1-after-15s.png" ] || ok=0; kill $DOG 2>/dev/null; pkill -9 launchd_sim; [ $ok = 1 ]; exit; fi
  sleep 25; shot 2-after-45s
  lim 60 xcrun simctl spawn "$UDID" launchctl list 2>/dev/null | grep "$ID" >> "$OUT/steps.txt" && note "still running" || { note "app not running"; ok=0; }
  lim 60 xcrun simctl terminate "$UDID" "$ID"; lim 60 xcrun simctl shutdown "$UDID"
  kill $DOG 2>/dev/null; ps -Ao %cpu,comm -r | head -8 | tee -a "$OUT/steps.txt"
  uptime | tee -a "$OUT/steps.txt"
  [ $ok = 1 ] ;;
esac

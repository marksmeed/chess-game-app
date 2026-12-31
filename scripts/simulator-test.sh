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
// once the menu is open the board is drawn only twice, because drawing it all the time starves the Mac
let opened=false,after=0;
window.requestAnimationFrame=f=>setTimeout(()=>{if(opened)after++;f(performance.now())},500);
for(const C of [window.WebGLRenderingContext,window.WebGL2RenderingContext])if(C)for(const k of ['clear','drawElements','drawArrays','drawElementsInstanced','drawArraysInstanced']){const g=C.prototype[k];if(g)C.prototype[k]=function(...a){if(!opened||after===30||after===50)return g.apply(this,a)}}
window.addEventListener('error',e=>console.error('PAGE ERROR '+e.message));
window.addEventListener('unhandledrejection',e=>console.error('PAGE REJECTION '+e.reason));
setInterval(()=>{const l=document.getElementById('load'),t=document.getElementById('title');console.log('PAGE STATE loading='+!!l+' title='+!!(t&&!t.hidden)+' size='+innerWidth+'x'+innerHeight+' cutout='+getComputedStyle(document.querySelector('header')).paddingTop)},5000);
// nothing can tap this simulated phone, so the page starts itself, to picture the main menu
const w=setInterval(()=>{const t=document.getElementById('title');if(t&&!t.hidden&&!document.getElementById('load')){clearInterval(w);setTimeout(()=>{opened=true;t.click();console.log('PAGE STATE opened the menu')},30000)}},1000);
</script>'''
assert '<head>' in s; open(p,'w').write(s.replace('<head>','<head>'+shim,1))
P
  ;;
run)
  ID=$(node -p "require('./capacitor.config.json').appId"); ok=1
  shot() { lim 60 xcrun simctl io "$UDID" screenshot "$OUT/$1.png" && note "picture $1" || note "picture $1 FAILED ($?)"; }
  shot 0-home
  lim 120 xcrun simctl install "$UDID" build/dd/Build/Products/Debug-iphonesimulator/App.app && note installed || { note "install FAILED ($?)"; ok=0; }
  # stdout from the app includes the page's console messages
  lim 90 xcrun simctl launch --stdout="$PWD/$OUT/app-out.txt" --stderr="$PWD/$OUT/app-err.txt" "$UDID" "$ID" && note launched || { note "launch FAILED ($?)"; ok=0; }
  sleep 15; shot 1-after-15s
  sleep 60; shot 2-menu
  sleep 45; shot 3-menu
  lim 60 xcrun simctl spawn "$UDID" launchctl list 2>/dev/null | grep "$ID" >> "$OUT/steps.txt" && note "still running" || { note "app not running"; ok=0; }
  lim 60 xcrun simctl terminate "$UDID" "$ID"; lim 60 xcrun simctl shutdown "$UDID"
  uptime | tee -a "$OUT/steps.txt"
  [ $ok = 1 ] ;;
esac

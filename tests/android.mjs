// Plays the debug build on a connected Android phone or emulator, through the app's own web view.
import { _android } from 'playwright-core';
import { readFile, mkdir } from 'node:fs/promises';
import { newer } from './newer.mjs';
const out = 'build/results'; await mkdir(out, { recursive: true });
const { appId } = JSON.parse(await readFile('capacitor.config.json', 'utf8'));
const fails = [], ok = (n, v, x = '') => { console.log(v ? 'PASS' : 'FAIL', n, x); if (!v) fails.push(n); };
const [d] = await _android.devices(); d.setDefaultTimeout(60000);
const sh = async c => (await d.shell(c)).toString(), wait = ms => new Promise(r => setTimeout(r, ms));
const shot = n => d.screenshot({ path: `${out}/${n}.png` });
// The simulated phone has no graphics chip and can take many seconds to react, so wait for each result, not a fixed time.
let pg; const until = async (f, arg, ms = 45000) => pg.waitForFunction(f, arg, { timeout: ms, polling: 500 }).then(() => true, () => false);
const screen = () => pg.evaluate(() => document.body.dataset.screen || '');
const back = async () => { const was = await screen(); await sh('input keyevent 4'); await until(x => (document.body.dataset.screen || '') !== x, was); await wait(500); };
await sh(`pm uninstall ${appId}`).catch(() => {});
await d.installApk('build/android/app-debug.apk');
const began = Date.now(); await sh(`am start -W -n ${appId}/.MainActivity`);
const open = async () => (await d.webView({ pkg: appId })).page();
pg = await open(); const errs = []; pg.on('pageerror', e => errs.push(String(e)));
await pg.waitForFunction(() => !document.getElementById('load') && !document.getElementById('title').hidden, null, { timeout: 120000 });
console.log('seconds from launch to the title screen:', ((Date.now() - began) / 1000).toFixed(1));
// memory in MB: the app itself, and the web page it runs in a helper process
const memory = async when => { const m = await sh('dumpsys meminfo'), mb = re => { const x = m.match(re); return x ? Math.round(x[1].replace(/,/g, '') / 1024) : '?'; }; console.log(`memory ${when}: app ${mb(new RegExp('([\\d,]+)K: ' + appId.replace(/\./g, '\\.') + ' '))} MB, web page ${mb(/([\d,]+)K: \S*webview\S*sandboxed\S*/i)} MB`); };
await wait(4000); await shot('1-title');
const env = await pg.evaluate(() => { const c = document.createElement('div'); c.style.cssText = 'position:fixed;top:0;height:0;padding-top:env(safe-area-inset-top);padding-bottom:env(safe-area-inset-bottom)'; document.body.append(c); const s = getComputedStyle(c), o = { top: s.paddingTop, bottom: s.paddingBottom, size: innerWidth + 'x' + innerHeight, dpr: devicePixelRatio, ua: navigator.userAgent }; c.remove(); return o; });
console.log('screen', JSON.stringify(env));
const w = (await sh('wm size')).match(/(\d+)x(\d+)/g).pop().split('x').map(Number);
// This slow phone sometimes loses a tap, so tap again as a person would, and say how many taps it took
let taps = 0, begun = false; while (!begun && taps < 3) { taps++; await sh(`input tap ${w[0] / 2} ${w[1] / 2}`); begun = await until(() => document.getElementById('title').hidden, null, 20000); }
ok('a finger tap starts the game', begun, `after ${taps} tap${taps > 1 ? 's' : ''}`);
if (!begun) { console.log('stopping here: nothing else can be checked behind the title screen'); process.exit(1); } await wait(3000);
ok('a new player is asked whether to learn or play', await screen() === 'ask', await screen()); await shot('1b-question');
await back(); ok('Back from the question goes to the menu', await screen() === 'home', await screen()); await wait(3000); await shot('2-menu');
ok('the menu bar is clear of the navigation bar', await pg.evaluate(() => { const p = document.createElement('div'); p.style.cssText = 'position:fixed;padding-bottom:env(safe-area-inset-bottom)'; document.body.append(p); const b = parseFloat(getComputedStyle(p).paddingBottom); p.remove(); const t = [...document.querySelectorAll('#bar button')].filter(x => x.offsetParent); return t.length >= 3 && t.every(x => x.getBoundingClientRect().bottom <= innerHeight - b + 1); }));
const online = await pg.evaluate(() => { const said = [], look = n => { const t = [...document.querySelectorAll('.panel, header, footer, #bar')].filter(x => x.offsetParent !== null || x.getClientRects().length).map(x => x.innerText).join(' '); if (/online|invite|friend code|play.*link/i.test(t)) said.push(n); }; const go = id => document.getElementById(id).click();
  look('menu'); go('cog'); look('settings'); dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape' })); go('gopass'); look('play a friend'); if (document.body.dataset.screen !== 'setup') said.push('play a friend opens ' + document.body.dataset.screen); dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape' })); if (document.body.dataset.screen !== 'home') said.push('not back on the menu'); return said; }); ok('nothing about playing online shows, as there is no server', !online.length, online.join(', ')); await wait(1500);
ok('the pretend shop is not shown', await pg.evaluate(() => !document.getElementById('goshop').offsetParent));
const press = async s => { await pg.evaluate(q => document.querySelector(q).click(), s); await wait(2500); };
// "Got an idea?" is hidden until it has an address, but its panel must still close with Back
await press('#cog'); const inSet = await screen(); await press('#ideab'); const inIdea = await screen(); await shot('2b-idea'); await back(); const after = await screen(); await back();
ok('Back closes the idea box, then Settings', inSet === 'set' && inIdea === 'idea' && after === 'set' && await screen() === 'home', [inSet, inIdea, after, await screen()].join(' > '));
await press('#godaily'); await press('#gocases'); const inBook = await screen(); await shot('2c-cases'); await back(); const outBook = await screen(); await back();
ok('Back closes the case book, then the daily challenge', inBook === 'cases' && outBook === 'daily' && await screen() === 'home', [inBook, outBook, await screen()].join(' > '));
await press('#gostory'); await shot('3-story'); await memory('in the story'); const inStory = await screen();
ok('the story opens', !['home', ''].includes(inStory), inStory);
for (let i = 0; i < 4 && await screen() !== 'home'; i++) await back();
ok('Back leaves the story for the menu', await screen() === 'home', await screen());
// Lessons: two whose first lines are recorded
await pg.evaluate(() => { const v = window.__voice = { asked: [], played: [] }, f = window.fetch, s = AudioBufferSourceNode.prototype.start; window.fetch = (u, ...a) => { const m = /voice\/(\w+)\.mp3/.exec(u); if (m) v.asked.push(m[1]); return f(u, ...a); }; AudioBufferSourceNode.prototype.start = function (...a) { v.played.push(this.buffer ? +this.buffer.duration.toFixed(2) : 0); return s.apply(this, a); }; });
const lesson = async n => { await press('#goles'); await pg.evaluate(() => { __voice.asked = []; __voice.played = []; }); await press(`#lesl button[data-n="${n}"]`); const words = await until(() => !document.body.dataset.screen && document.getElementById('tip').textContent.length > 15); await wait(8000); return { words, text: await pg.evaluate(() => document.getElementById('tip').textContent), ...await pg.evaluate(() => __voice) }; };
const leave = async () => { for (let i = 0; i < 6 && await screen() !== 'home'; i++) { const s = await screen(); if (s === 'pause') await press('#quit'); else await back(); } return screen(); };
const spoken = await lesson(1); await shot('3b-lesson-spoken'); ok('a recorded lesson line shows and is played', spoken.words && spoken.asked.includes('k1a') && spoken.played.some(x => x > 1.5), JSON.stringify(spoken)); ok('a lesson can be left', await leave() === 'home', await screen());
const fourth = await lesson(4); await shot('3c-lesson-queen'); ok('the queen lesson is spoken too', fourth.words && fourth.asked.includes('k4a') && fourth.played.some(x => x > 1.5), JSON.stringify(fourth)); ok('that lesson can be left too', await leave() === 'home', await screen());
await press('#goai'); await shot('4-setup');
await press('#armyb'); const inMatch = await screen(); await shot('4a-armies'); await back(); ok('Back closes the armies menu', inMatch === 'match' && await screen() === 'setup', [inMatch, await screen()].join(' > '));
await press('#armyb'); await press('#mixown'); ok('every army can be picked', await until(() => document.querySelectorAll('[data-army]').length >= 10 && !document.querySelector('[data-army].shut'))); await shot('4b-armies'); await press('#armydone');
await back(); ok('Back leaves set-up for the menu', await screen() === 'home');
await press('#goai'); await press('#begin'); await wait(3000);
ok('controls are clear of the status and navigation bars', await pg.evaluate(() => { const cs = getComputedStyle(document.documentElement), m = document.getElementById('menu').getBoundingClientRect(), f = [...document.querySelectorAll('footer button')].filter(x => x.offsetParent); const p = document.createElement('div'); p.style.cssText = 'position:fixed;padding-top:env(safe-area-inset-top);padding-bottom:env(safe-area-inset-bottom)'; document.body.append(p); const t = parseFloat(getComputedStyle(p).paddingTop), b = parseFloat(getComputedStyle(p).paddingBottom); p.remove(); return m.top >= t && f.every(x => x.getBoundingClientRect().bottom <= innerHeight - b + 1); }));
const before = await pg.evaluate(() => localStorage.getItem('quirky-chess')); let moved = false;
const key = async k => { await sh(`input keyevent ${k}`); await wait(250); }; await pg.evaluate(() => document.getElementById('c').focus());
outer: for (let up = 0; up < 3; up++) { await key(19); for (let i = 0; i < 6; i++) { await key(66); for (let u = 0; u < 2; u++) { await key(19); await key(66); await wait(700); if (await pg.evaluate(x => localStorage.getItem('quirky-chess') !== x, before)) { moved = true; break outer; } } await key(20); await key(20); await key(22); } }
ok('a move can be played', moved); await wait(15000); await shot('5-game'); await memory('in a match');
const fps = await pg.evaluate(() => new Promise(r => { let n = 0; const t = performance.now(); const f = () => { n++; performance.now() - t > 5000 ? r(n / 5) : requestAnimationFrame(f); }; f(); })); console.log('frames a second on this simulated phone (no real graphics chip):', fps);
await back(); ok('Back pauses a match', await screen() === 'pause', await screen()); await shot('6-paused'); await back();
ok('Back again returns to the match', !(await screen()), await screen());
// Touch: the phone must leave pinch, double tap and press and hold to the game
const cdp = await pg.context().newCDPSession(pg), touch = (type, ...p) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints: p.map(([x, y], id) => ({ x, y, id })) });
const [mx, my] = await pg.evaluate(() => [innerWidth / 2, innerHeight / 2]), zoomed = () => !document.getElementById('wide').hidden, whole = () => document.getElementById('wide').hidden;
// both fingers land together: sent one by one, this slow phone can take the first for a press and hold on the piece under it
const pinch = async () => { await touch('touchStart', [mx - 30, my], [mx + 30, my]); for (let i = 1; i <= 8; i++) { await touch('touchMove', [mx - 30 - i * 10, my], [mx + 30 + i * 10, my]); await wait(120); } await touch('touchEnd'); };
await pinch(); const inn = await until(zoomed, null, 20000), scale = await pg.evaluate(() => visualViewport.scale); await wait(2500); await shot('6a-pinch');
ok('pinch zooms the board, not the page', inn && scale === 1, `page scale ${scale}`);
// A pinch on the words or the buttons must not enlarge the page either: on an iPhone that got stuck
const [qx, qy] = await pg.evaluate(() => { const r = document.getElementById('tip').getBoundingClientRect(); return [innerWidth / 2, r.top + r.height / 2]; });
await touch('touchStart', [qx - 30, qy], [qx + 30, qy]); for (let i = 1; i <= 8; i++) { await touch('touchMove', [qx - 30 - i * 10, qy], [qx + 30 + i * 10, qy]); await wait(120); } await touch('touchEnd'); await wait(1500);
ok('pinching the words does not enlarge the page', await pg.evaluate(() => visualViewport.scale) === 1, `page scale ${await pg.evaluate(() => visualViewport.scale)}`);
// sent together with their times, because this slow phone would stretch two separate taps too far apart
await pg.evaluate(() => { window.__ups = []; document.getElementById('c').addEventListener('pointerup', e => window.__ups.push(e.timeStamp)); }); let doubled = false; for (let n = 0; n < 3 && !doubled; n++) { await wait(1000); const t0 = Date.now() / 1000; await Promise.all([['touchStart', 0], ['touchEnd', .05], ['touchStart', .15], ['touchEnd', .2]].map(([type, at]) => cdp.send('Input.dispatchTouchEvent', { type, timestamp: t0 + at, touchPoints: type === 'touchStart' ? [{ x: mx, y: my, id: 0 }] : [] }))); doubled = await until(whole, null, 8000); }
ok('double tap goes back to the whole board', doubled, 'milliseconds between taps: ' + await pg.evaluate(() => window.__ups.slice(1).map((t, i) => Math.round(t - window.__ups[i])).join(', '))); await wait(3000);
let held = ''; for (const y of [0.6, 0.57, 0.63, 0.54, 0.66]) { const py = Math.round(w[1] - (await pg.evaluate(() => innerHeight)) * (1 - y)), px = Math.round(w[0] / 2 + 14); await sh(`input swipe ${px} ${py} ${px} ${py} 1500`); if (await until(() => document.body.dataset.screen === 'piece', null, 6000)) { held = `at ${y}`; break; } }
ok('press and hold on a piece opens its card', !!held, held); await wait(3000); await shot('6a-card'); if (held) { await back(); ok('Back closes the card', !(await screen()), await screen()); }
// Share: opens the phone's own menu with a real picture, then Back counts as "cancelled"
await pg.evaluate(() => { const c = document.createElement('canvas'); c.width = c.height = 200; c.getContext('2d').fillRect(0, 0, 200, 200); window.__shared = 'waiting'; window.quirkyShare(c.toDataURL('image/jpeg'), 'I beat the orcs').then(() => window.__shared = 'shared', e => window.__shared = e.name + ': ' + e.message); });
let menu = false; for (let i = 0; i < 20 && !menu; i++) { await wait(1500); menu = /mCurrentFocus=.*(Chooser|Resolver)/i.test(await sh('dumpsys window')); }
await wait(4000); await shot('6b-share'); ok("Share opens the phone's share menu", menu, menu ? '' : await pg.evaluate(() => window.__shared));
// Back can be lost while this slow phone is still filling the menu, so press it again only if the menu is still showing
const open6 = async () => /mCurrentFocus=.*(Chooser|Resolver)/i.test(await sh('dumpsys window')); let backs = 0, closed = false;
while (!closed && backs < 3 && (!backs || await open6())) { backs++; await sh('input keyevent 4'); closed = await until(() => window.__shared.startsWith('AbortError'), null, 20000); }
ok('closing the share menu counts as cancelled', closed, `${await pg.evaluate(() => window.__shared)} after ${backs} Back`);
await sh('input keyevent 3'); await wait(3000);
await sh(`am force-stop ${appId}`); await wait(2000); await sh(`am start -W -n ${appId}/.MainActivity`); await wait(3000); pg = await open(); pg.on('pageerror', e => errs.push(String(e)));
await pg.waitForFunction(() => !document.getElementById('load'), null, { timeout: 120000 });
ok('an unfinished match is kept after closing the app', await pg.evaluate(() => { const s = JSON.parse(localStorage.getItem('quirky-chess') || 'null'); return !!(s && s.saved) && /carry on/i.test(document.getElementById('goon').textContent); })); await wait(3000); await shot('7-reopened');
await newer(pg, { ok, shot, until, screen, wait, press });
// an email link must go to the phone, not be opened inside the app
await sh('logcat -c'); await pg.evaluate(() => { const a = document.createElement('a'); a.href = 'mailto:someone@example.com?subject=Test'; a.click(); }); await wait(8000);
const mail = (await sh('logcat -d')).split('\n').filter(l => /ActivityTaskManager.*START.*mailto/i.test(l)); ok('an email link is handed to the phone', mail.length > 0 && await pg.evaluate(() => !!document.getElementById('title')).catch(() => false), (mail[0] || '').slice(0, 220)); await shot('8-email');
ok('no errors', !errs.length, errs.join(' | '));
await d.close(); if (fails.length) { console.log(`${fails.length} failed`); process.exit(1); } process.exit(0);

// Plays the app's copy of the game with the internet cut off, on an iPhone-sized screen with a camera cut-out.
import { chromium } from 'playwright-core';
import { createServer } from 'node:http';
import { readFile, mkdir } from 'node:fs/promises';
import { extname, join, resolve, dirname, normalize } from 'node:path';
import { fileURLToPath } from 'node:url';
const root = resolve(dirname(fileURLToPath(import.meta.url)), '..'), www = join(root, 'www'), shots = join(root, 'build/shots');
await mkdir(shots, { recursive: true });
const type = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.webp': 'image/webp', '.mp3': 'audio/mpeg', '.woff2': 'font/woff2' };
const missing = [], served = new Set();
const srv = createServer(async (q, r) => { const p = normalize(decodeURIComponent(q.url.split('?')[0])); const f = join(www, p === '/' ? 'index.html' : p); try { const b = await readFile(f); served.add(p); r.writeHead(200, { 'content-type': type[extname(f)] || 'application/octet-stream' }).end(b); } catch { if (p !== '/favicon.ico') missing.push(p); r.writeHead(404).end(); } }).listen(0, '127.0.0.1');
await new Promise(y => srv.on('listening', y));
const base = `http://127.0.0.1:${srv.address().port}`;
const b = await chromium.launch({ executablePath: process.env.CHROME || '/usr/bin/google-chrome', args: ['--no-sandbox', '--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--autoplay-policy=no-user-gesture-required'] });
const fails = [], ok = (n, v, x = '') => { console.log(v ? 'PASS' : 'FAIL', n, x); if (!v) fails.push(n); };
try {
  // The testers' copy, with everything open. tests/shop.mjs checks the locked public one.
  const ctx = await b.newContext({ viewport: { width: 393, height: 852 }, isMobile: true, hasTouch: true, deviceScaleFactor: 1 }), pg = await ctx.newPage(), errs = [], outside = [];
  pg.on('pageerror', e => errs.push(String(e)));
  await pg.route('**/*', r => r.request().url().startsWith(base) || /^(blob|data):/.test(r.request().url()) ? r.continue() : (outside.push(r.request().url()), r.abort()));
  await pg.route('**/lib/edition.js', r => r.fulfill({ contentType: 'text/javascript', body: 'window.quirkyEdition={name:"open"}' }));
  await pg.addInitScript(() => { window.__ac = []; window.__started = 0; const O = window.AudioContext; window.AudioContext = class extends O { constructor(...a) { super(...a); window.__ac.push(this); } }; const s = AudioBufferSourceNode.prototype.start; AudioBufferSourceNode.prototype.start = function (...a) { if (this.buffer && this.buffer.duration > 20) window.__started++; return s.apply(this, a); }; });
  await pg.goto(base);
  await pg.addStyleTag({ content: ':root{--st:59px!important;--sb:34px!important}' }); // iPhone 15/16 cut-out and home bar
  await pg.waitForSelector('#title:not([hidden])', { timeout: 40000 });
  await pg.waitForFunction(() => !document.getElementById('load'), null, { timeout: 40000 });
  await pg.waitForFunction(() => window.__started > 0, null, { timeout: 15000 }).catch(() => {});
  ok('music starts on the first screen, before any tap', await pg.evaluate(() => window.__started > 0 && window.__ac.some(a => a.state === 'running')));
  await pg.screenshot({ path: join(shots, '1-title.png') });
  await pg.click('#title', { force: true }); await pg.waitForTimeout(600);
  ok('a new player is asked if they know chess', await pg.evaluate(() => document.body.dataset.screen === 'ask')); await pg.screenshot({ path: join(shots, '1b-question.png') });
  await pg.click('#askskip'); await pg.waitForTimeout(600);
  const online = await pg.evaluate(() => { const said = [], look = n => { const t = [...document.querySelectorAll('.panel, header, footer, #bar')].filter(x => x.offsetParent !== null || x.getClientRects().length).map(x => x.innerText).join(' '); if (/online|invite|friend code|play.*link/i.test(t)) said.push(n); }; const go = id => document.getElementById(id).click();
  look('menu'); go('cog'); look('settings'); dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape' })); go('gopass'); look('play a friend'); if (document.body.dataset.screen !== 'setup') said.push('play a friend opens ' + document.body.dataset.screen); dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape' })); if (document.body.dataset.screen !== 'home') said.push('not back on the menu'); return said; }); ok('nothing about playing online shows, as there is no server', !online.length, online.join(', '));
  await pg.click('#goles'); await pg.waitForTimeout(400); ok('lessons page is below the camera cut-out', await pg.evaluate(() => document.querySelector('#s-les h2').getBoundingClientRect().top >= 59)); await pg.click('#gohome'); await pg.waitForTimeout(400);
  await pg.evaluate(() => { document.getElementById('godaily').click(); document.getElementById('gocases').click(); }); await pg.waitForTimeout(400); ok('case book is below the camera cut-out', await pg.evaluate(() => document.body.dataset.screen === 'cases' && document.querySelector('#s-cases button').getBoundingClientRect().top >= 59)); await pg.screenshot({ path: join(shots, '2b-cases.png') });
  await pg.evaluate(() => { for (let i = 0; i < 2; i++) dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape' })); }); await pg.waitForTimeout(400);
  await pg.screenshot({ path: join(shots, '2-menu.png') });
  ok('hand-drawn fonts loaded from the app', await pg.evaluate(async () => { await document.fonts.ready; return [...document.fonts].filter(f => f.status === 'loaded').length >= 2; }));
  await pg.evaluate(() => [...document.querySelectorAll('#s-home button')].find(x => /computer/i.test(x.textContent)).click());
  await pg.waitForSelector('#s-setup:not([hidden])'); await pg.screenshot({ path: join(shots, '3-setup.png') });
  await pg.click('#begin'); await pg.waitForTimeout(1500);
  ok('menu button is below the camera cut-out', await pg.evaluate(() => document.getElementById('menu').getBoundingClientRect().top >= 59));
  ok('bottom buttons are above the home bar', await pg.evaluate(() => { const b = [...document.querySelectorAll('footer button')].filter(x => x.offsetParent); return b.length > 0 && b.every(x => x.getBoundingClientRect().bottom <= innerHeight - 34); }));
  // make a move with the keyboard controls: find any piece that can move, then the first legal square
  const before = await pg.evaluate(() => localStorage.getItem('quirky-chess'));
  const cv = pg.locator('#c'); let moved = false;
  await cv.focus();
  outer: for (let up = 0; up < 3; up++) { await cv.press('ArrowUp'); for (let i = 0; i < 6 && !moved; i++) { await cv.press('Enter'); await pg.waitForTimeout(60); for (let u = 0; u < 2; u++) { await cv.press('ArrowUp'); await cv.press('Enter'); await pg.waitForTimeout(250); if (await pg.evaluate(x => localStorage.getItem('quirky-chess') !== x, before)) { moved = true; break outer; } } await cv.press('ArrowDown'); await cv.press('ArrowDown'); await cv.press('ArrowRight'); } }
  await pg.waitForTimeout(6000);
  ok('a move can be played', moved);
  ok('game is saved on the phone', await pg.evaluate(() => { const s = JSON.parse(localStorage.getItem('quirky-chess') || 'null'); return !!(s && s.saved); }));
  await pg.screenshot({ path: join(shots, '4-game.png') });
  ok('sound effects loaded', [...served].filter(x => x.startsWith('/sfx/')).length > 10, [...served].filter(x => x.startsWith('/sfx/')).length + ' files');
  await pg.evaluate(() => { document.getElementById('goai').click(); document.getElementById('armyb').click(); }); await pg.waitForTimeout(800); await pg.screenshot({ path: join(shots, '3b-armies.png') }); ok('the armies menu opens and has its own-mix button', await pg.evaluate(() => document.body.dataset.screen === 'match' && !!document.getElementById('mixown').offsetParent)); await pg.evaluate(() => document.getElementById('mixown').click()); await pg.waitForTimeout(1500);
  ok('every army can be picked, as the shop is hidden', await pg.evaluate(() => document.querySelectorAll('[data-army]').length >= 10 && !document.querySelector('[data-army].shut')));
  ok('the privacy policy is in Settings', await pg.evaluate(() => { const d = document.querySelector('#s-set #privacy'); return !!d && /does not collect/.test(d.textContent) && d.nextElementSibling.classList.contains('main'); }));
  ok('nothing asked for the internet', !outside.length, outside.join(' '));
  ok('no missing files', !missing.length, missing.join(' '));
  ok('no errors', !errs.length, errs.join(' | '));
} finally { await b.close(); srv.close(); }
if (fails.length) { console.log(`${fails.length} failed`); process.exit(1); }

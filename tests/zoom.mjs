// Pinches and double taps the board, the words and every box you can type in, on a phone-sized touch screen: the page must
// stay the same size, and the board's own zoom must still work. Usage: node tests/zoom.mjs
import { chromium } from 'playwright-core';
import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { extname, join, resolve, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
const www = join(resolve(dirname(fileURLToPath(import.meta.url)), '..'), 'www'), type = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css' };
const srv = createServer(async (q, r) => { let p = decodeURIComponent(q.url.split('?')[0]); if (p === '/') p = '/index.html'; try { const b = await readFile(join(www, p)); r.writeHead(200, { 'content-type': type[extname(p)] || 'application/octet-stream' }).end(b); } catch { r.writeHead(404).end(); } }).listen(0, '127.0.0.1');
await new Promise(y => srv.on('listening', y));
const b = await chromium.launch({ executablePath: process.env.CHROME || '/usr/bin/google-chrome', args: ['--no-sandbox', '--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
const fails = [], ok = (n, v, x = '') => { console.log(v ? 'PASS' : 'FAIL', n, x); if (!v) fails.push(n); };
try {
  const pg = await (await b.newContext({ viewport: { width: 393, height: 852 }, isMobile: true, hasTouch: true })).newPage(), cdp = await pg.context().newCDPSession(pg);
  await pg.addInitScript(() => localStorage.setItem('quirky-chess', JSON.stringify({ set: { asked: 1, skill: 2.5, anim: 0 }, saved: null })));
  await pg.goto(`http://127.0.0.1:${srv.address().port}/`); await pg.waitForFunction(() => !document.getElementById('load'), null, { timeout: 40000 });
  const click = q => pg.evaluate(x => document.querySelector(x).click(), q), scale = () => pg.evaluate(() => +visualViewport.scale.toFixed(2));
  const touch = (t, ...p) => cdp.send('Input.dispatchTouchEvent', { type: t, touchPoints: p.map(([x, y], id) => ({ x, y, id })) });
  const pinch = async (x, y) => { await touch('touchStart', [x - 30, y], [x + 30, y]); for (let i = 1; i <= 8; i++) { await touch('touchMove', [x - 30 - i * 12, y], [x + 30 + i * 12, y]); await pg.waitForTimeout(40); } await touch('touchEnd'); await pg.waitForTimeout(500); return scale(); };
  // taps sent together with their times, so a slow computer can't stretch them apart
  const taps = async (x, y, n, gap = .12) => { const t0 = Date.now() / 1000, all = []; for (let i = 0; i < n; i++) for (const [type, at] of [['touchStart', 0], ['touchEnd', .04]]) all.push(cdp.send('Input.dispatchTouchEvent', { type, timestamp: t0 + i * gap + at, touchPoints: type === 'touchStart' ? [{ x, y, id: 0 }] : [] })); await Promise.all(all); await pg.waitForTimeout(700); return scale(); };
  const twice = (x, y) => taps(x, y, 2);
  await click('#title'); await pg.waitForTimeout(700);
  ok('pinching the menu', await pinch(196, 560) === 1, `page scale ${await scale()}`);
  await click('#goai'); await pg.waitForTimeout(400); await click('#begin'); await pg.waitForFunction(() => !document.body.dataset.screen); await pg.waitForTimeout(1500);
  const y = await pg.evaluate(() => { const r = document.getElementById('tip').getBoundingClientRect(); return r.top + r.height / 2; });
  ok('double tapping the words', await twice(196, y) === 1, `page scale ${await scale()}`);
  ok('pinching the words', await pinch(196, y) === 1, `page scale ${await scale()}`);
  ok('pinching the board zooms the board only', await pinch(196, 380) === 1 && await pg.evaluate(() => !document.getElementById('wide').hidden), `page scale ${await scale()}`);
  await twice(196, 380); ok('double tap shows the whole board again', await pg.evaluate(() => document.getElementById('wide').hidden) && await scale() === 1);
  // Mashing Undo is what set it off on a real iPhone. Play four moves, then hammer it until it is greyed out and beyond
  const ply = () => pg.evaluate(() => JSON.parse(localStorage.getItem('quirky-chess')).saved?.s.ply ?? 0);
  await pg.evaluate(() => { window.__at = -1; });
  for (let n = 0; n < 4; n++) {
    const was = await ply();
    await pg.evaluate(n => { const s = JSON.parse(localStorage.getItem('quirky-chess')).saved.s, c = document.getElementById('c'), key = x => c.dispatchEvent(new KeyboardEvent('keydown', { key: x, bubbles: true })), all = legal(s), m = all[(n * 7 + 3) % all.length];
      const go = to => { if (window.__at < 0) { key('ArrowRight'); window.__at = s.b.findIndex(p => p && p.s === s.turn); } const y = (to / BW | 0) - (window.__at / BW | 0), x = to % BW - window.__at % BW; for (let i = 0; i < Math.abs(y); i++) key(y < 0 ? 'ArrowUp' : 'ArrowDown'); for (let i = 0; i < Math.abs(x); i++) key(x < 0 ? 'ArrowLeft' : 'ArrowRight'); window.__at = to; key('Enter'); };
      go(m.f); setTimeout(() => go(m.t), 200); }, n);
    await pg.waitForFunction(w => (JSON.parse(localStorage.getItem('quirky-chess')).saved?.s.ply ?? 0) >= w + 2 && !document.getElementById('undo').disabled, was, { timeout: 15000 }); await pg.waitForTimeout(300);
  }
  const [ux, uy] = await pg.evaluate(() => { window.__clicks = 0; const u = document.getElementById('undo'); u.addEventListener('click', () => __clicks++); const r = u.getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height / 2]; }), start = await ply();
  ok('three quick taps on Undo take back three goes', await taps(ux, uy, 3) === 1 && await ply() === start - 6, `${await pg.evaluate(() => __clicks)} taps counted, move ${start} to ${await ply()}, page scale ${await scale()}`);
  ok('mashing Undo until it is greyed out', await taps(ux, uy, 12, .07) === 1 && await pg.evaluate(() => document.getElementById('undo').disabled), `page scale ${await scale()}`);
  ok('mashing the greyed out Undo', await taps(ux, uy, 12, .07) === 1, `page scale ${await scale()}`);
  for (const q of ['#replay', '#hint', '#menu', '#radiob']) { const at = await pg.evaluate(x => { const e = document.querySelector(x); if (!e || !e.offsetParent) return null; const r = e.getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height / 2]; }, q); if (at) ok(`mashing ${q}`, await taps(...at, 9, .08) === 1, `page scale ${await scale()}`); if (await pg.evaluate(() => document.body.dataset.screen === 'pause')) await click('#resume'); }
  ok('boxes you type in have big enough letters that an iPhone does not enlarge them', await pg.evaluate(() => [...document.querySelectorAll('input:not([type=range]),textarea')].every(e => parseFloat(getComputedStyle(e).fontSize) >= 16)));
} finally { await b.close(); srv.close(); }
if (fails.length) { console.log(`${fails.length} failed`); process.exit(1); }

// Plays the app's copy with sound files answered the way an iPhone answers them (no HTTP status), and checks that every
// radio station, the recorded effects and the spoken lines still play. Usage: node tests/radio.mjs
import { chromium } from 'playwright-core';
import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { extname, join, resolve, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
const www = join(resolve(dirname(fileURLToPath(import.meta.url)), '..'), 'www');
const type = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.webp': 'image/webp', '.mp3': 'audio/mpeg', '.woff2': 'font/woff2' };
const srv = createServer(async (q, r) => { const p = decodeURIComponent(q.url.split('?')[0]); try { const b = await readFile(join(www, p === '/' ? 'index.html' : p)); r.writeHead(200, { 'content-type': type[extname(p === '/' ? '.html' : p)] || (p === '/' ? 'text/html' : 'application/octet-stream') }).end(b); } catch { r.writeHead(404).end(); } }).listen(0, '127.0.0.1');
await new Promise(y => srv.on('listening', y));
const b = await chromium.launch({ executablePath: process.env.CHROME || '/usr/bin/google-chrome', args: ['--no-sandbox', '--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--autoplay-policy=no-user-gesture-required'] });
const fails = [], ok = (n, v, x = '') => { console.log(v ? 'PASS' : 'FAIL', n, x); if (!v) fails.push(n); };
try {
  const pg = await (await b.newContext({ viewport: { width: 393, height: 852 } })).newPage();
  await pg.addInitScript(() => {
    const f = window.fetch.bind(window); window.fetch = async (u, ...a) => { const r = await f(u, ...a); if (/\.mp3/.test(String(u))) { Object.defineProperty(r, 'ok', { value: false }); Object.defineProperty(r, 'status', { value: 0 }); } return r; };
    window.__loops = []; window.__short = 0; const s = AudioBufferSourceNode.prototype.start; AudioBufferSourceNode.prototype.start = function (...a) { if (this.buffer?.duration > 20) __loops.push(Math.round(this.buffer.duration)); return s.apply(this, a); };
    window.__decoded = 0; const d = BaseAudioContext.prototype.decodeAudioData; BaseAudioContext.prototype.decodeAudioData = function (...a) { window.__decoded++; return d.apply(this, a); };
    if (!localStorage.getItem('quirky-chess')) localStorage.setItem('quirky-chess', JSON.stringify({ set: { asked: 1, skill: 2.5, anim: 0 }, saved: null }));
  });
  await pg.goto(`http://127.0.0.1:${srv.address().port}/`); await pg.waitForFunction(() => !document.getElementById('load'), null, { timeout: 40000 });
  const click = q => pg.evaluate(x => document.querySelector(x).click(), q);
  await pg.mouse.click(190, 600); await pg.waitForTimeout(1500);
  ok('the recorded effects load', await pg.evaluate(() => window.__decoded > 20), await pg.evaluate(() => window.__decoded + ' sounds decoded'));
  await click('#goai'); await pg.waitForTimeout(400); await click('#begin'); await pg.waitForFunction(() => !document.body.dataset.screen); await pg.waitForTimeout(1500); await click('#radiob');
  for (let i = 0; i < 7; i++) {
    await click('#rnext'); await pg.waitForFunction(() => !/Tuning/.test(document.getElementById('rline').textContent), null, { timeout: 9000 }).catch(() => {});
    const [name, line, last] = await pg.evaluate(() => [rname.textContent, rline.textContent, __loops.at(-1)]);
    ok(`${name} plays`, !/No signal|Tuning/.test(line), `${line}, ${last} seconds long`);
  }
  ok('six different tunes were heard', await pg.evaluate(() => new Set(__loops).size) === 6, await pg.evaluate(() => __loops.join(' ')));
  const n = await pg.evaluate(() => window.__decoded); await click('#menu'); await pg.waitForTimeout(300); await click('#quit'); await pg.waitForTimeout(500); await click('#goles'); await pg.waitForTimeout(400); await click('#lesl button[data-n="1"]'); await pg.waitForTimeout(3000);
  ok('a lesson\'s spoken lines load', await pg.evaluate(() => window.__decoded) > n, `${await pg.evaluate(() => window.__decoded) - n} more decoded`);
} finally { await b.close(); srv.close(); }
if (fails.length) { console.log(`${fails.length} failed`); process.exit(1); }

// Checks the free game's locks, buying and getting purchases back, with a make-believe Google Play. No money, no internet.
// Usage: node tests/shop.mjs    (Chrome; set CHROME to its path if needed). Pictures go in build/shots/
import { chromium } from 'playwright-core';
import { createServer } from 'node:http';
import { readFile, mkdir } from 'node:fs/promises';
import { extname, join, resolve, dirname, normalize } from 'node:path';
import { fileURLToPath } from 'node:url';
const root = resolve(dirname(fileURLToPath(import.meta.url)), '..'), www = join(root, 'www'), shots = join(root, 'build/shots');
await mkdir(shots, { recursive: true });
const type = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.webp': 'image/webp', '.mp3': 'audio/mpeg', '.woff2': 'font/woff2' };
const srv = createServer(async (q, r) => { const p = normalize(decodeURIComponent(q.url.split('?')[0])); try { const b = await readFile(join(www, p === '/' ? 'index.html' : p)); r.writeHead(200, { 'content-type': type[extname(p)] || 'text/html' }).end(b); } catch { r.writeHead(404).end(); } }).listen(0, '127.0.0.1');
await new Promise(y => srv.on('listening', y));
const base = `http://127.0.0.1:${srv.address().port}`;
const b = await chromium.launch({ executablePath: process.env.CHROME || '/usr/bin/google-chrome', args: ['--no-sandbox', '--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
const fails = [], ok = (n, v, x = '') => { console.log(v ? 'PASS' : 'FAIL', n, x); if (!v) fails.push(n); };
const DAY = 864e5, ALL = ['full_game', 'army_road_gang', 'army_scrap_orcs', 'army_knights', 'army_ghosts', 'army_pumpkins'];
// Opens the game as one edition. play = what the make-believe Google says; saved = what the phone remembers.
async function open(edition, { play = null, launched = null, saved = {}, known = null, scale = 1 } = {}) {
  const ctx = await b.newContext({ viewport: { width: 393, height: 852 }, isMobile: true, hasTouch: true, deviceScaleFactor: scale }), pg = await ctx.newPage(), errs = [];
  pg.on('pageerror', e => errs.push(String(e)));
  await pg.route('**/lib/edition.js', r => r.fulfill({ contentType: 'text/javascript', body: edition === null ? '' : `window.quirkyEdition=${JSON.stringify({ name: edition, launched })}` }));
  await pg.addInitScript(({ play, saved, known, ALL }) => {
    if (!localStorage.getItem('quirky-chess')) localStorage.setItem('quirky-chess', JSON.stringify({ set: { asked: 1, played: 1, skill: 3.5, sound: false, music: false, how: new Proxy({}, {}), ...saved }, saved: saved.game || null }));
    if (known && !localStorage.getItem('quirky-bought-public')) localStorage.setItem('quirky-bought-public', JSON.stringify(known));
    if (!play) return;
    window.play = { owned: [], waiting: [], answer: 'bought', online: true, ...play }; window.said = [];
    const P = window.play, now = () => P.online ? { owned: [...P.owned], waiting: [...P.waiting] } : {};
    window.Capacitor = { Plugins: { Shop: {
      addListener: (n, f) => { window.changed = () => f(now()); },
      load: async () => ({ ...now(), products: P.online ? ALL.map(id => ({ id, price: id === 'full_game' ? P.price || '£4.99' : '£1.00' })) : [] }),
      buy: async ({ id }) => { window.said.push(id); if (P.answer === 'bought') P.owned.push(id); if (P.answer === 'pending') P.waiting.push(id); return { ...now(), result: P.answer }; } } } };
    if (P.apple) window.Capacitor.Plugins.Shop.restore = async () => { if (!P.online) throw Error('no App Store'); P.owned.push('full_game'); return now(); }; // the iPhone asks Apple again
  }, { play, saved, known, ALL });
  await pg.goto(base); await pg.waitForFunction(() => !document.getElementById('load'), null, { timeout: 60000 }); await pg.waitForTimeout(300);
  await pg.evaluate(() => document.getElementById('title').click());
  const go = id => pg.evaluate(i => document.getElementById(i).click(), id), at = () => pg.evaluate(() => document.body.dataset.screen), txt = id => pg.evaluate(i => { const e = document.getElementById(i); return e.hidden ? '' : e.textContent; }, id);
  const pick = async md => { await go('goai'); await pg.evaluate(() => document.querySelectorAll('#kinds button')[1].click()); await go('modeb'); await pg.evaluate(m => document.querySelector(`#model [data-md="${m}"]`).click(), md); };
  // starts a game, skips the how-it-works slides, and says whether the board came up
  const begin = async () => { await go('begin'); for (let i = 0; i < 4 && await at() === 'slides'; i++) await go('slx'); return await at() === ''; };
  const shop = s => pg.evaluate(x => document.querySelector('#s-shop ' + x)?.click(), s);
  const modes = () => pg.evaluate(() => Object.fromEntries([...document.querySelectorAll('#model button')].map(x => [x.dataset.md, x.querySelector('em')?.textContent || ''])));
  return { pg, go, at, txt, pick, begin, shop, modes, errs, menu: () => pg.evaluate(() => { document.getElementById('menu').click(); document.getElementById('quit').click(); }), shot: async n => { await pg.waitForTimeout(700); await pg.screenshot({ path: join(shots, n + '.png') }); }, done: async n => { ok(n + ': no errors', !errs.length, errs.join(' | ')); await ctx.close(); } };
}
const jobs = {
  async free() {
    const g = await open('public', { play: {}, scale: 2 });
    await g.go('goai'); ok('classic chess is free', await g.begin()); await g.menu();
    for (const m of ['normal', 'zombie']) { await g.pick(m); ok(m + ' is free', await g.begin()); await g.menu(); }
    await g.go('goai'); await g.pg.evaluate(() => document.querySelectorAll('#kinds button')[1].click()); await g.go('modeb');
    const m = await g.modes(), paid = Object.entries(m).filter(([k]) => !['normal', 'zombie'].includes(k));
    ok('every other game listed is marked Full game', paid.length >= 6 && paid.every(([, v]) => v === 'Full game'), JSON.stringify(m)); ok('monthly games are not out at launch, apart from the free one', !('giant' in m) && !('tick' in m)); await g.shot('lock-1-games');
    await g.go('modeback');
    for (const [k] of paid) { await g.pick(k); const t = await g.txt('begin'); await g.begin(); ok(`"${k}" is locked and leads to the shop`, /full game.*4\.99/i.test(t) && await g.at() === 'shop', t); if (k === 'spikes') await g.shot('lock-2-shop'); await g.go('shopback'); ok(`"${k}": Back returns to the set-up`, await g.at() === 'setup'); if (k === 'spikes') await g.shot('lock-3-setup'); await g.go('gohome'); }
    // worlds: wormholes and roadblocks are paid, the Grave cult's lanterns are fog, so free, but with the free armies
    for (const [i, free] of [[0, 0], [1, 0], [2, 0], [3, 1]]) { await g.pick(''); await g.go('armyb'); await g.pg.evaluate(i => document.querySelectorAll('#worlds button')[i].click(), i); await g.go('matchdone'); const a = await g.txt('armyn'); ok(`world ${i}: only the free armies`, /^Cars v Orcs$/i.test(a), a); ok(`world ${i} ${free ? 'plays' : 'is locked'}`, await g.begin() === !!free); free ? await g.menu() : await g.go('shopback'); await g.go('gohome'); }
    await g.pick('zombie'); await g.go('armyb'); await g.pg.evaluate(() => document.querySelectorAll('#worlds button')[2].click()); ok('unbought armies lead to the shop', await g.at() === 'shop'); await g.go('shopback'); ok('and Back returns to the armies', await g.at() === 'match'); await g.go('mixown');
    ok('five armies are for sale, two are free', await g.pg.evaluate(() => document.querySelectorAll('#armyl [data-i="0"].shut').length === 5)); await g.shot('lock-4-armies'); await g.go('armydone');
    await g.pick('normal'); await g.go('shapeb'); ok('odd-shaped boards are locked', await g.at() === 'shop'); await g.go('shopback'); await g.go('exb'); ok('extras are locked', await g.at() === 'shop'); await g.go('shopback'); await g.go('gohome');
    await g.go('godaily'); await g.go('daygo'); await g.pg.waitForTimeout(300); ok('today’s challenge is free', await g.at() !== 'shop'); await g.pg.evaluate(() => { dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape' })); }); await g.done('free game');
  },
  async learn() {
    const g = await open('public', { play: {} });
    await g.go('goles'); await g.pg.evaluate(() => document.querySelector('#lesl button').click()); await g.pg.waitForTimeout(300); ok('lessons are free', await g.at() === ''); await g.pg.reload(); await g.pg.waitForFunction(() => !document.getElementById('load'), null, { timeout: 60000 }); await g.pg.evaluate(() => document.getElementById('title').click());
    await g.go('gocase2'); await g.pg.evaluate(() => document.querySelector('#casel [data-n="2"]').click()); ok('the second detective case is locked', await g.at() === 'shop'); await g.go('shopback'); ok('and Back returns to the cases', await g.at() === 'cases'); await g.pg.evaluate(() => document.querySelector('#casel [data-n="1"]').click()); await g.pg.waitForTimeout(300); ok('the first case is free', await g.at() !== 'shop'); await g.done('learning');
    const s = await open('public', { play: {}, saved: { story: { won: {}, sec: {}, tries: {}, seen: { 1: 1, 2: 1, 3: 1, 4: 1, 5: 1 }, den: {}, scrap: 0 } } });
    await s.go('gostory'); await s.pg.evaluate(() => document.querySelector('#mapl button').click()); await s.go('lvgo'); for (let i = 0; i < 3 && await s.at() === 'slides'; i++) await s.go('slx'); ok('the story is free', await s.at() === ''); await s.done('story');
  },
  async buy() {
    const g = await open('public', { play: { answer: 'cancelled' } });
    const note = () => g.txt('shopnote'), full = '[data-buy="all"]', wait = () => g.pg.waitForTimeout(200);
    await g.go('goshop'); ok('prices come from Google', await g.pg.evaluate(() => document.querySelector('[data-buy="all"]').textContent === '£4.99' && document.querySelector('[data-buy="ghosts"]').textContent === '£1.00')); ok('no make-believe wording is left', !/pretend/i.test(await g.pg.evaluate(() => document.getElementById('s-shop').innerText)));
    const back = p => g.pg.evaluate(p => { play.price = p; document.dispatchEvent(new Event('visibilitychange')); }, p), shows = () => g.pg.evaluate(() => document.querySelector('[data-buy="all"]').textContent);
    await back('£2.99'); await wait(); ok('a sale price shows when the game comes back to the front', await shows() === '£2.99'); await back('£4.99'); await wait(); ok('and goes when the sale ends', await shows() === '£4.99');
    await g.shop(full); await wait(); ok('cancelling buys nothing', /nothing was bought/i.test(await note())); await g.go('gohome'); await g.pick('spikes'); ok('still locked after cancelling', !await g.begin());
    await g.pg.evaluate(() => { play.answer = 'failed'; }); await g.shop(full); await wait(); ok('a failure buys nothing', /nothing was unlocked/i.test(await note()));
    await g.pg.evaluate(() => { play.answer = 'pending'; }); await g.shop(full); await wait(); ok('a slow payment waits', /waiting/i.test(await note()) && !await g.pg.evaluate(() => document.querySelector('[data-buy="all"]'))); await g.go('gohome'); await g.pick('spikes'); ok('still locked while it waits', !await g.begin());
    await g.pg.evaluate(() => { play.owned.push('full_game'); play.waiting = []; changed(); }); await g.go('shopback'); ok('unlocks by itself when the payment arrives', await g.begin()); await g.menu();
    await g.pick('mob'); ok('every game opens', await g.begin()); await g.menu(); await g.pick('zombie'); await g.go('armyb'); await g.go('mixown'); ok('the full game does not include the armies', await g.pg.evaluate(() => document.querySelectorAll('#armyl [data-i="0"].shut').length === 5)); await g.go('armydone'); await g.go('gohome');
    await g.pg.evaluate(() => { play.answer = 'bought'; }); await g.go('goshop'); await g.shop('[data-buy="ghosts"]'); await wait(); ok('an army can be bought', /Ghosts are yours/.test(await note()), await note()); await g.shop('[data-play="ghosts"]'); ok('and played', /^Ghosts v/.test(await g.txt('armyn')), await g.txt('armyn')); await g.go('gohome');
    await g.pick('normal'); await g.go('shapeb'); ok('odd-shaped boards open', await g.at() === 'shape');
    // no internet next time
    await g.pg.addInitScript(() => { window.play.online = false; }); await g.pg.reload(); await g.pg.waitForFunction(() => !document.getElementById('load'), null, { timeout: 60000 }); await g.go('title'); await g.pick('spikes'); ok('still unlocked with no internet', await g.begin()); await g.menu(); await g.go('goshop'); ok('the shop says it needs the internet', /needs the internet/.test(await g.txt('shopsay')));
    // a refund
    await g.pg.evaluate(() => { play.online = true; play.owned = ['army_ghosts']; changed(); }); await g.go('gohome'); await g.pick('spikes'); ok('a refund locks it again', !await g.begin()); await g.done('buying');
  },
  async restore() {
    const g = await open('public', { play: { online: false, owned: ['full_game', 'army_knights'] } });
    await g.go('goshop'); await g.go('shoprestore'); await g.pg.waitForTimeout(200); ok('getting purchases back says when it can’t reach the shop', /reach the shop/.test(await g.txt('shopnote'))); await g.pg.evaluate(() => { play.online = true; }); await g.go('shoprestore'); await g.pg.waitForTimeout(200); ok('a new phone gets its purchases back', /Found it/.test(await g.txt('shopnote'))); await g.go('gohome'); await g.pick('spikes'); ok('and they work', await g.begin()); await g.done('restoring');
    const a = await open('public', { play: { apple: 1, online: false } }); await a.go('goshop'); await a.go('shoprestore'); await a.pg.waitForTimeout(200); ok('iPhone: says when it can’t reach the shop', /reach the shop/.test(await a.txt('shopnote'))); await a.pg.evaluate(() => { play.online = true; }); await a.go('shoprestore'); await a.pg.waitForTimeout(200); ok('iPhone: the button brings purchases back', /Found it/.test(await a.txt('shopnote'))); await a.go('gohome'); await a.pick('spikes'); ok('iPhone: and they work', await a.begin()); await a.done('iPhone restoring');
    const n = await open('public', { play: { owned: ['full_game'] } }); await n.pick('spikes'); ok('a new phone unlocks without pressing anything', await n.begin()); await n.done('new phone');
  },
  async testers() {
    const g = await open('open'); ok('testers’ copy has no shop', await g.pg.evaluate(() => getComputedStyle(document.getElementById('goshop')).display === 'none')); await g.pick('giant'); ok('testers’ copy has everything open', await g.begin()); await g.menu(); await g.done('testers’ copy');
    const was = { mode: 'ai', w: 3, side: 0, level: 2, md: 'giant', fog: false };
    const p = await open('public', { play: {}, saved: { scrapTest: 1, story: { won: { 1: 1, 2: 1 }, sec: {}, tries: {}, seen: {}, den: {}, scrap: 35 } } }); ok('a tester who gets the public version keeps their progress', /2|3/.test(await p.txt('goon')) && await p.pg.evaluate(() => JSON.parse(localStorage.getItem('quirky-chess')).set.story.scrap === 35)); await p.done('tester to public');
    const n = await open(null); await n.pick('spikes'); ok('with no edition set at all, it is locked', !await n.begin()); await n.done('no edition');
    const q = await open('pretend'); await q.go('goshop'); await q.shop('[data-buy="all"]'); await q.pg.waitForTimeout(200); await q.go('gohome'); await q.pick('spikes'); ok('the pretend shop unlocks without money', await q.begin()); await q.done('pretend shop');
  },
  async week() {
    const now = Date.now(), d = new Date(now - 65 * DAY), iso = d.toISOString().slice(0, 10), set = ago => ({ first: now - 60 * DAY, met: { zombie: now - 60 * DAY, tick: now - ago * DAY } });
    const g = await open('public', { play: {}, launched: iso, saved: set(2) }); await g.pick('tick'); ok('a new monthly game is free for its first week', await g.begin()); await g.menu(); await g.go('goai'); await g.go('modeb'); ok('and says so', (await g.modes()).tick === 'Free this week'); await g.done('free week');
    const h = await open('public', { play: {}, launched: iso, saved: set(8) }); await h.pick('tick'); ok('then it locks', !await h.begin()); await h.done('after the week');
    const n = await open('public', { play: {}, launched: iso }); await n.pick('tick'); ok('a brand new player gets no free week of games already out', !await n.begin()); await n.done('new player');
  },
};
const only = process.argv.slice(2);
try { await Promise.all(Object.entries(jobs).filter(([k]) => !only.length || only.includes(k)).map(async ([k, f]) => { try { await f(); } catch (e) { ok(k + ' finished', false, e.stack.slice(0, 700)); } })); }
finally { await b.close(); srv.close(); }
if (fails.length) { console.log(`${fails.length} failed`); process.exit(1); }

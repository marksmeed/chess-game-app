// Checks for the newer parts of the game, run by android.mjs inside the app: a new player's first game past the
// eighth move (the computer sizes them up after eight), the French pack and back, and a story level past the first five.
// Each part starts from its own saved game. Animations are off, as the simulated phone draws only a few frames a second.
const KEY = 'quirky-chess';
export async function newer(pg, { ok, shot, until, screen, wait, press }) {
  const restart = async (save, lang) => {
    await pg.evaluate(([k, s, l]) => { if (s) localStorage.setItem(k, JSON.stringify(s)); if (l) localStorage.setItem(k + '-lang', l); window.__old = 1; setTimeout(() => location.reload(), 50); }, [KEY, save, lang]);
    await ready();
  };
  const ready = async () => { await until(() => !window.__old && document.readyState === 'complete' && !document.getElementById('load') && !document.getElementById('title').hidden, null, 120000); await wait(1500); await pg.evaluate(() => document.getElementById('title').click()); await until(() => document.getElementById('title').hidden); await wait(1000); };

  await restart({ set: { anim: 0 }, saved: null });
  ok('a new player can choose to play', await screen() === 'ask', await screen());
  await press('#askyes'); await press('#goai'); await press('#begin'); await until(() => !document.body.dataset.screen);
  // Moves go in through the game's own keyboard control; the saved match says whose turn it is, and the rules say what is allowed
  const play = n => pg.evaluate(([k, n]) => {
    const st = JSON.parse(localStorage.getItem(k)).saved; if (!st) return 'no match';
    const c = document.getElementById('c'), key = x => c.dispatchEvent(new KeyboardEvent('keydown', { key: x, bubbles: true })), s = st.s;
    const mine = s.turn, all = legal(s).filter(m => m.f !== undefined && m.t !== undefined && s.b[m.f] && !(s.b[m.f].t === 'p' && (m.t < BW || m.t >= BW * (BH - 1))));
    if (!all.length) return 'no moves'; const m = all[(n * 7 + 3) % all.length];
    window.__at ??= -1; const go = to => { if (window.__at < 0) { key('ArrowRight'); window.__at = Math.max(0, s.b.findIndex(p => p && p.s === mine)); } const d = (a, b, x) => { for (let i = 0; i < a; i++) key(x); }; const y = (to / BW | 0) - (window.__at / BW | 0), x = to % BW - window.__at % BW; d(Math.abs(y), 0, y < 0 ? 'ArrowUp' : 'ArrowDown'); d(Math.abs(x), 0, x < 0 ? 'ArrowLeft' : 'ArrowRight'); window.__at = to; key('Enter'); };
    window.__ply = s.ply; go(m.f); return new Promise(r => setTimeout(() => { go(m.t); r(''); }, 250));
  }, [KEY, n]);
  const replied = () => { const v = JSON.parse(localStorage.getItem('quirky-chess')).saved; return !v || v.s.ply >= window.__ply + 2; };
  await until(() => JSON.parse(localStorage.getItem('quirky-chess')).saved, null, 10000);
  const times = []; let why = '', finished = false;
  for (let i = 0; i < 11 && !why && !finished; i++) {
    // the match is saved a moment before the computer's piece has finished moving, and the game ignores taps until then: Undo lights up when it is ready
    if (i) await until(() => !document.getElementById('undo').disabled, null, 15000);
    const t = Date.now(); why = await play(i); if (why) break;
    // like a person, make the move again if the game did not take it, and say so
    if (!await until(() => { const v = JSON.parse(localStorage.getItem('quirky-chess')).saved; return !v || v.s.ply > window.__ply; }, null, 6000)) { console.log(`move ${i + 1} was not taken the first time, trying again`); why = await play(i); if (why) break; }
    if (!await until(replied, null, 40000)) { why = `no answer to move ${i + 1}`; break; }
    times.push(((Date.now() - t) / 1000).toFixed(1)); finished = await pg.evaluate(() => !JSON.parse(localStorage.getItem('quirky-chess')).saved); await wait(900);
  }
  await shot('7b-first-game');
  const skill = await pg.evaluate(() => JSON.parse(localStorage.getItem('quirky-chess')).set.skill);
  ok("a new player's first game goes past the eighth move", times.length > 8 && !why, `seconds for each answer: ${times.join(' ')}; skill now ${skill}${why && '; ' + why}`);

  const words = () => pg.evaluate(() => ({ lang: document.documentElement.lang, menu: document.getElementById('goai').innerText.replace(/\s+/g, ' ') }));
  await restart({ set: { anim: 0, asked: 1, skill: 2.5 }, saved: null }, 'en'); const english = await words();
  const pick = async l => { await press('#cog'); await pg.evaluate(x => { window.__old = 1; setTimeout(() => document.querySelector(`#langs button[lang="${x}"]`).click(), 50); }, l); await ready(); return words(); };
  const french = await pick('fr'); await shot('7c-french'); const again = await pick('en');
  ok('the game changes to French and back', french.lang === 'fr' && french.menu !== english.menu && again.menu === english.menu && await pg.evaluate(() => document.querySelectorAll('#langs button').length) === 6, [english.menu, french.menu, again.menu].join(' > '));

  const n = 21, won = {}, seen = { [n]: 1 }; for (let i = 1; i < n; i++) won[i] = seen[i] = 1;
  await restart({ set: { anim: 0, asked: 1, skill: 2.5, tipHold: 1, story: { won, seen, sec: {}, tries: {}, scrap: 0, den: {} } }, saved: null });
  await press('#gostory'); await pg.evaluate(() => { const q = [...document.querySelectorAll('#mapl button:not([disabled])')]; q[q.length - 1].click(); }); await wait(2500);
  const title = await pg.evaluate(() => document.getElementById('lvh').innerText); await shot('7d-level'); await press('#lvgo');
  await pg.evaluate(() => [...document.querySelectorAll('#s-slides:not([hidden]) button')].find(b => b.innerText === 'Skip')?.click());
  const on = await until(() => !document.body.dataset.screen && document.getElementById('tip').textContent.length > 3); await wait(3000); await shot('7e-level-board');
  ok('a Graveyard story level opens on its board', on && title.length > 3, `level ${n}: ${title}, screen "${await screen()}"`);
}

// App-only, loaded before the game. Gives the game window.quirkyStore, which is what switches the locks on (see PLAN in game.js for what is free).
(() => {
  const ed = window.quirkyEdition || { name: 'public', launched: null }; // no note of who the build is for: lock it
  if (ed.name === 'open') return;
  document.documentElement.classList.add('selling'); // app.css then shows the shop
  // How many monthly games are out. None until there is a launch date.
  let months = 0;
  if (ed.launched) { const [y, m, d] = ed.launched.split('-').map(Number), n = new Date(); months = (n.getFullYear() - y) * 12 + n.getMonth() + 1 - m - (n.getDate() < d ? 1 : 0); }
  window.quirkyMonth = Math.max(0, months);

  const IDS = { all: 'full_game', road: 'army_road_gang', scrap: 'army_scrap_orcs', knights: 'army_knights', ghosts: 'army_ghosts', pumpkins: 'army_pumpkins' }; // ids in the stores can never be changed or reused
  const KEY = 'quirky-bought-' + ed.name, mine = Object.fromEntries(Object.entries(IDS).map(([k, v]) => [v, k]));
  const read = () => { try { return JSON.parse(localStorage.getItem(KEY)) || []; } catch { return []; } };
  const tell = () => { for (const f of watching) f(); }, watching = [];
  // What the store last said is remembered, so bought things still work with no internet.
  const store = window.quirkyStore = { owned: read().filter(k => IDS[k]), waiting: [], prices: {}, watch: f => watching.push(f), buy: async () => 'failed', restore: async () => false };
  const own = list => { store.owned = list; try { localStorage.setItem(KEY, JSON.stringify(list)); } catch {} };

  if (ed.name === 'pretend') {
    for (const k in IDS) store.prices[k] = k === 'all' ? '£4.99' : '£1';
    store.buy = async k => { own([...new Set([...store.owned, k])]); return 'bought'; };
    store.restore = async () => true;
    return;
  }
  const Shop = window.Capacitor?.Plugins?.Shop;
  if (!Shop) return; // locked, and nothing can be bought
  // The store's own list always wins: it adds what was bought on an old phone, and drops what was refunded.
  const take = r => { const k = a => (a || []).map(i => mine[i]).filter(Boolean); if (r?.owned) own(k(r.owned)); if (r?.waiting) store.waiting = k(r.waiting); for (const p of r?.products || []) if (mine[p.id]) store.prices[mine[p.id]] = p.price; tell(); };
  const look = async () => { const r = await Shop.load({ ids: Object.values(IDS) }); take(r); return !!r.owned; };
  Shop.addListener('changed', take); // a slow payment went through, or the app came back to the front
  store.buy = async k => { const r = await Shop.buy({ id: IDS[k] }); take(r); return r.result; };
  store.restore = async () => { const r = Shop.restore ? await Shop.restore({ ids: Object.values(IDS) }).catch(() => null) : null; if (r) take(r); return r ? !!r.owned : look(); };
  look().catch(() => {});
  addEventListener('online', () => look().catch(() => {}));
  document.addEventListener('visibilitychange', () => { if (!document.hidden) look().catch(() => {}); }); // a sale may have started or ended while the game was in the background
})();

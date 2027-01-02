// App only, loaded before the game. On an iPhone, Capacitor hands the app's own sound files over without an HTTP status,
// so fetch() reports status 0 and "not ok" even though the whole file arrived. The game then threw the sound away:
// every radio station but the menu tune, the recorded effects and the spoken lines. Give such an answer its proper 200.
(() => {
  const real = window.fetch.bind(window);
  window.fetch = async (...a) => {
    const r = await real(...a);
    if (r.status !== 0 || r.type === 'opaque' || r.type === 'error' || r.type === 'opaqueredirect') return r;
    const body = await r.arrayBuffer();
    return body.byteLength ? new Response(body, { status: 200, headers: r.headers }) : r;
  };
})();

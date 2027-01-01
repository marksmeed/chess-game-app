// App-only behaviour. The browser game does not load this file.
(() => {
  const { Share, Filesystem } = window.Capacitor?.Plugins || {};
  // The game's Share button calls this with a JPEG data URL and a line of text. The picture is kept in the
  // app's own cache, so no storage permission is needed. A cancelled share must be an error named AbortError.
  if (Share && Filesystem) window.quirkyShare = async (picture, words) => {
    const { uri } = await Filesystem.writeFile({ path: 'quirky-chess.jpg', data: picture.split(',')[1], directory: 'CACHE' });
    try { await Share.share({ text: words, files: [uri] }); }
    catch (e) { if (/cancel/i.test(e?.message)) throw new DOMException('Share cancelled', 'AbortError'); throw e; }
  };
})();
(() => {
  const App = window.Capacitor?.Plugins?.App;
  if (!App) return;
  App.getInfo().then(i => { if (/\.test$/.test(i.id)) document.documentElement.classList.add('testapp'); }).catch(() => {}); // app.css then shows the pretend shop
  // Android's Back button does what Escape does in the browser game. On the first screens it leaves the app.
  App.addListener('backButton', () => {
    const title = document.getElementById('title'), screen = document.body.dataset.screen;
    if (document.getElementById('load') || (title && !title.hidden) || screen === 'home') { App.minimizeApp(); return; }
    const press = id => document.getElementById(id).click();
    if (!document.getElementById('radio').hidden) press('rclose');
    else if (screen === 'look') press('lookdone');
    else if (screen === 'over') press('tomenu');
    else if (screen === 'done') press(/map/i.test(document.getElementById('dnre').textContent) ? 'dnre' : 'dngo');
    else if (screen !== 'hand') dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape' })); // while passing the phone, Back must not reveal the board
  });
})();

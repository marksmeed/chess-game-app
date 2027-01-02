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
    else if (screen === 'done') press(document.getElementById('dnre').textContent === (window.tr$ || String)('Back to the map') ? 'dnre' : 'dngo');
    else if (screen !== 'hand') dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape' })); // while passing the phone, Back must not reveal the board
  });
})();
// Google Play and Apple want the privacy policy inside the app too. Keep it in step with the public page linked from the stores.
(() => {
  const done = document.querySelector('#s-set .main');
  if (!done) return;
  const d = document.createElement('details');
  d.id = 'privacy';
  d.innerHTML = `<summary>Privacy policy</summary>
<p>Quirky Chess is made by Collie &amp; Hen. It does not collect, share or sell any personal information, from adults or children.</p>
<p>Your settings, unfinished match, story progress and achievements are saved on this device. The game does not send them to us. If you have turned on your phone’s own backup, they may be included in it.</p>
<p>If you choose to share a result, the game makes a picture or message and hands it to the app you pick. It goes nowhere unless you send it.</p>
<p>There are no accounts, adverts, chat, analytics or tracking. The game does not ask for your name, contacts, location, camera or microphone.</p>
<p>To delete what it has saved, uninstall the game. Questions? Use the contact details on the game’s store page.</p>`;
  done.before(d);
})();
// A second guard against the iPhone enlarging the whole page. The board's own pinch uses ordinary touches, so it still works.
for (const t of ['gesturestart', 'gesturechange']) document.addEventListener(t, e => e.preventDefault(), { passive: false });

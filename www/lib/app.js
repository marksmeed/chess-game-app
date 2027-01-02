// App-only behaviour. The browser game does not load this file.
(() => {
  const App = window.Capacitor?.Plugins?.App;
  if (!App) return;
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

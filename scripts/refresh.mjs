// Copies the current browser game into www/ and makes it work with no internet.
// Usage: npm run refresh -- /path/to/game-mocks    Never edits the game itself.
import { cp, mkdir, readFile, rm, writeFile, readdir } from 'node:fs/promises';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const src = resolve(process.argv[2] || '/mnt/project-files/game-mocks');
const www = join(root, 'www'), mod = join(root, 'node_modules');
const { appName } = JSON.parse(await readFile(join(root, 'capacitor.config.json'), 'utf8'));
let html = await readFile(join(src, 'index.html'), 'utf8');
const swap = (what, re, to) => { if (!re.test(html)) throw new Error(`The game's index.html changed: could not find ${what}. Update scripts/refresh.mjs.`); html = html.replace(re, () => to); };
swap('the title', /<title>[^<]*<\/title>/, `<title>${appName}</title>`);
swap('the viewport tag', /<meta name="viewport"[^>]*>/, '<meta name="viewport" content="width=device-width,initial-scale=1,maximum-scale=1,user-scalable=no,viewport-fit=cover">');
swap('the web fonts', /<link[^>]*fonts\.googleapis\.com[^>]*>/, '<link rel="stylesheet" href="lib/fonts.css">');
swap('three.js', /https:\/\/cdnjs\.cloudflare\.com\/ajax\/libs\/three\.js\/r128\/three\.min\.js/, 'lib/three.min.js');
swap('the end of <body>', /<script src="game\.js"><\/script>/, '<script src="lib/sound.js"></script>\n<script src="game.js"></script>\n<script src="lib/app.js"></script>');
swap('the end of <head>', /<\/head>/, '<link rel="stylesheet" href="lib/app.css">\n</head>');
html = html.replace(/<meta name="claude:[^>]*>\n?/g, '');
const js = await readFile(join(src, 'game.js'), 'utf8'), rules = await readFile(join(src, 'rules.js'), 'utf8');
const web = (html + js + rules).match(/https?:\/\/(?!www\.w3\.org)[^\s"'`)]+/g);
if (web) throw new Error('The game now loads something from the internet, so it would break offline: ' + [...new Set(web)].join(', '));
await rm(www, { recursive: true, force: true });
await mkdir(join(www, 'lib'), { recursive: true });
await writeFile(join(www, 'index.html'), html);
await writeFile(join(www, 'game.js'), js);
await writeFile(join(www, 'rules.js'), rules);
for (const d of ['art', 'music', 'sfx']) await cp(join(src, d), join(www, d), { recursive: true });
// Spoken lines: Mark chose on 2026-12-31 to include them in the apps.
await cp(join(src, 'voice'), join(www, 'voice'), { recursive: true, filter: f => !f.endsWith('.json') });
const said = (js.match(/VOICES=new Set\(\[([^\]]*)\]\)/)?.[1].match(/\w+/g) || []), have = await readdir(join(www, 'voice'));
const lost = said.filter(id => !have.includes(id + '.mp3'));
if (lost.length) throw new Error('The game lists spoken lines with no recording: ' + lost.join(', '));
console.log(`${said.length} spoken lines switched on in the game, ${have.length} recordings copied`);
await cp(join(mod, 'three/build/three.min.js'), join(www, 'lib/three.min.js'));
await cp(join(root, 'scripts/app.css'), join(www, 'lib/app.css'));
for (const f of ['title.css', 'title.webp']) await cp(join(src, f), join(www, f)); // the first screen
await cp(join(src, 'challenges.json'), join(www, 'challenges.json')); // without it the Puzzles page hides itself
// Other languages, one file each. The list of them is inside index.html, so a file that is missing here would be a choice that does nothing.
const langs = Object.keys(JSON.parse(html.match(/\bconst ALL=(\{[^}]*\})/)?.[1] || '{}'));
for (const l of langs) await cp(join(src, 'lang', l + '.js'), join(www, 'lang', l + '.js'));
// An iPhone only tells the game its language if the app says it has that language.
const plist = join(root, 'ios/App/App/Info.plist'), info = await readFile(plist, 'utf8'), listed = /(<key>CFBundleLocalizations<\/key>\s*<array>)[^]*?(\n\t<\/array>)/;
if (!listed.test(info)) throw new Error('Info.plist has lost its CFBundleLocalizations list');
await writeFile(plist, info.replace(listed, (_, a, z) => a + ['en', ...langs].map(l => `\n\t\t<string>${l}</string>`).join('') + z));
console.log(langs.length ? `Languages besides English: ${langs.join(', ')}` : 'English only');
for (const f of ['app.js', 'sound.js']) await cp(join(root, 'scripts', f), join(www, 'lib', f));
let css = '';
for (const [family, pkg] of [['Patrick Hand', 'patrick-hand'], ['Permanent Marker', 'permanent-marker']]) {
  for (const set of ['latin-ext', 'latin']) {
    const f = `${pkg}-${set}-400-normal.woff2`;
    if (!(await readdir(join(mod, '@fontsource', pkg, 'files'))).includes(f)) continue;
    await cp(join(mod, '@fontsource', pkg, 'files', f), join(www, 'lib', f));
    css += `@font-face{font-family:"${family}";font-weight:400;font-display:block;src:url(${f}) format("woff2")${set === 'latin-ext' ? ';unicode-range:U+0100-0151,U+0154-02BA,U+1E00-1E9F' : ';unicode-range:U+0000-00FF,U+0152-0153,U+2000-206F,U+20AC,U+2122'}}\n`;
  }
}
await writeFile(join(www, 'lib/fonts.css'), css);
console.log('www/ refreshed from ' + src);

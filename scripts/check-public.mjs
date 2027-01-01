// Stops a build with everything unlocked from reaching the public. Usage: node scripts/check-public.mjs <file.aab or .apk>
import { execFileSync } from 'node:child_process';
const file = process.argv[2], read = (p, text = true) => { for (const at of ['base/', '']) try { return execFileSync('unzip', ['-p', file, at + p], { encoding: text ? 'utf8' : 'latin1', maxBuffer: 1e8, stdio: ['ignore', 'pipe', 'ignore'] }); } catch {} return ''; };
const www = 'assets/public/', bad = [], edition = read(www + 'lib/edition.js').match(/"name":"(\w+)"/)?.[1];
if (edition !== 'public') bad.push(`it is the "${edition}" edition`);
if (!read(www + 'game.js').includes('const PLAN=')) bad.push('the game inside has no locks');
if (!read(www + 'index.html').includes('lib/shop.js')) bad.push('the shop is not loaded');
if (bad.length) { console.log('NOT SAFE FOR THE PUBLIC: ' + bad.join(', ')); process.exit(1); }
console.log('Safe for the public: the full game is locked');

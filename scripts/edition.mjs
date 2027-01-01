// Chooses who a build is for. Usage: node scripts/edition.mjs public|open|pretend    then: npx cap sync, and build.
//   public   the locks are on and things are really for sale. This is what the repository holds, so a forgotten step can't give the full game away.
//   open     everything unlocked and no shop, for the closed test. Never put this one on the production track.
//   pretend  the locks are on, but buying is make-believe and takes no money. For the separate test app only.
import { readFile, writeFile } from 'node:fs/promises';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
const root = resolve(dirname(fileURLToPath(import.meta.url)), '..'), name = process.argv[2] || 'public';
if (!['public', 'open', 'pretend'].includes(name)) throw new Error('Pick public, open or pretend');
// "launched" in scripts/edition.json is the day the public version came out. A month after it the first monthly game appears, and so on.
const { launched } = JSON.parse(await readFile(join(root, 'scripts/edition.json'), 'utf8'));
if (launched !== null && !/^\d{4}-\d\d-\d\d$/.test(launched)) throw new Error('launched must be null or a date like 2027-02-01');
await writeFile(join(root, 'www/lib/edition.js'), `window.quirkyEdition=${JSON.stringify({ name, launched })};\n`);
console.log(`This build is now the "${name}" edition`);

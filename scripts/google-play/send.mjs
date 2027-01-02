// Puts a signed bundle on Google Play's closed test (Alpha), and nowhere else.
//   node send.mjs check                     looks, changes nothing
//   node send.mjs send <signed.aab>         NOTES = what's new, in the store's main language
// TOKEN = a Google access token. Google also limits that login to testing tracks.
import { readFile } from 'node:fs/promises';

const APP = 'com.collieandhen.chessgame', TRACK = 'alpha'; // fixed on purpose: never production
const HOST = process.env.PLAY_API || 'https://androidpublisher.googleapis.com';
const { TOKEN, NOTES = '' } = process.env;
const [what, file] = process.argv.slice(2);
if (!['check', 'send'].includes(what) || (what === 'send' && !file)) throw new Error('Use: check, or send <signed.aab>');
if (!TOKEN) throw new Error('TOKEN is missing');
if (what === 'send' && (!NOTES.trim() || [...NOTES].length > 500)) throw new Error("What's new must be 1 to 500 characters");

async function call(method, path, body, upload) {
  const res = await fetch(`${HOST}${upload ? '/upload' : ''}/androidpublisher/v3/applications/${APP}/edits${path}`, {
    method,
    headers: { authorization: `Bearer ${TOKEN}`, ...(body && { 'content-type': upload ? 'application/octet-stream' : 'application/json' }) },
    body: upload ? body : body && JSON.stringify(body),
    signal: AbortSignal.timeout(upload ? 600_000 : 120_000),
  });
  const text = await res.text();
  if (!res.ok) throw new Error(`Google said no (${res.status}) to ${method} ${path.replace(/^\/[^/:]+/, '/edit') || 'new edit'}: ${text}`);
  return text ? JSON.parse(text) : {};
}

const { id } = await call('POST', '', {});
let sent = false;
try {
  const { defaultLanguage } = await call('GET', `/${id}/details`);
  const { releases = [] } = await call('GET', `/${id}/tracks/${TRACK}`);
  console.log(`Closed test now (${defaultLanguage}):`);
  for (const r of releases) console.log(`  ${r.name || 'no name'}, ${r.status}, build ${(r.versionCodes || []).join(', ')}`);
  if (what === 'send') {
    const other = releases.find(r => r.status !== 'completed');
    if (other) throw new Error(`The closed test has a release marked "${other.status}". Finish or discard it in Play Console first, because sending would replace it.`);
    const newest = Math.max(0, ...releases.flatMap(r => (r.versionCodes || []).map(Number)));
    const { versionCode } = await call('POST', `/${id}/bundles?uploadType=media`, await readFile(file), true);
    if (!(versionCode > newest)) throw new Error(`Build ${versionCode} is not newer than build ${newest}`);
    await call('PUT', `/${id}/tracks/${TRACK}`, {
      track: TRACK,
      releases: [{ status: 'completed', versionCodes: [String(versionCode)], releaseNotes: [{ language: defaultLanguage, text: NOTES.trim() }] }],
    });
    await call('POST', `/${id}:validate`);
    // By default Google cancels a review that is already running and starts again. Stop instead.
    await call('POST', `/${id}:commit?changesInReviewBehavior=ERROR_IF_IN_REVIEW`);
    sent = true;
    console.log(`Build ${versionCode} sent to the closed test. Testers get it once Google has checked it.`);
  } else console.log('The login works. Nothing was changed.');
} finally {
  if (!sent) await call('DELETE', `/${id}`).catch(() => {}); // leave no half-made change behind
}

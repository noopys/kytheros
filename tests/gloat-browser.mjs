// Browser end-to-end for custom gloats with a fake second player, against a LOCAL `wrangler dev` with a FRESH D1.
// Usage: BASE=http://127.0.0.1:8847 KEY=<local SOURCES_KEY> OUT=shots/gloat node tests/gloat-browser.mjs
// Sender finishes -> pop-up ~2 s later (copy checked) -> types a gloat -> Share (link copied, gloat queued) ->
// a custom scene is uploaded via the admin endpoint -> friend opens the /s/ link and LOSES ->
// "You lost to your friend" screen (escaped text, live canvas) -> back to results.
// A Gloat button then opens the same existing share pop-up every player gets (not a replay). Typed text is kept.
// No-change paths: a friend who wins or ties, an unbuilt gloat, the X, an empty-box Share, and the cap (no pop-up at 20).
import { chromium, devices } from 'playwright-core';
import sharp from 'sharp';
import { mkdirSync } from 'node:fs';
import { composeGloat } from '../src/gloat/compose.js';
import { validateScene } from '../src/gloat/scene.js';
const BASE = (process.env.BASE || 'http://127.0.0.1:8787').replace(/\/$/, '');
const KEY = process.env.KEY || '';
const OUT = process.env.OUT || 'shots/gloat'; mkdirSync(OUT, { recursive: true });
if (!/^http:\/\/(127\.0\.0\.1|localhost)(:\d+)?$/.test(BASE) || !KEY) { console.error('local BASE + KEY required (this test writes gloats)'); process.exit(2); }
let fails = 0; const ok = (c, m) => { console.log((c ? '  ok  ' : '  FAIL') + ' ' + m); if (!c) fails++; };
const post = (p, b, h = {}) => fetch(BASE + p, { method: 'POST', headers: { 'content-type': 'application/json', ...h }, body: JSON.stringify(b) }).then((r) => r.json());
const admin = () => fetch(BASE + '/api/admin/gloats', { headers: { 'x-admin-key': KEY } }).then((r) => r.json());
const day = Number(((await (await fetch(BASE + '/api/puzzle?day=0')).json()).error || '').match(/open: \d+-(\d+)/)[1]);
const answers = []; for (let i = 0; i < 6; i++) answers.push((await post('/api/guess', { day, i, guess: 0 })).answer);
async function resultsFor(k) { const out = []; for (let i = 0; i < 6; i++) out.push(await post('/api/guess', { day, i, guess: Math.max(0, Math.floor(answers[i] * k)) })); return out; }
const pid = (t) => `gloatweb-${t}-${crypto.randomUUID()}`.slice(0, 64);
const browser = await chromium.launch({ executablePath: process.env.CHROME || '/usr/bin/google-chrome', args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--font-render-hinting=none'] });

/** A player whose finished-but-unsaved day is seeded in localStorage, so loading / runs the real finish(): score saved, then the gloat flow. */
async function player(tag, k, { viaLink = null, waitRank = true } = {}) {
  const ctx = await browser.newContext({ ...devices['iPhone 13'], timezoneId: 'America/Los_Angeles', locale: 'en-US', permissions: ['clipboard-read', 'clipboard-write'] });
  const page = await ctx.newPage(); const errs = []; page.on('pageerror', (e) => errs.push(e.message));
  const id = pid(tag); const results = await resultsFor(k);
  if (viaLink) { await page.goto(BASE + '/s/' + viaLink, { waitUntil: 'networkidle' }); } else await page.goto(BASE + '/robots.txt');
  await page.evaluate(({ id, day, results }) => { const s = JSON.parse(localStorage.getItem('kytheros:v1') || '{}'); s.playerId = id; s.seenHelp = 1; s.days = { [day]: { results, done: true } }; localStorage.setItem('kytheros:v1', JSON.stringify(s)); }, { id, day, results });
  const t0 = Date.now();
  await page.goto(BASE + '/', { waitUntil: 'domcontentloaded' });
  await page.waitForSelector('.res');
  const resAt = Date.now();
  if (waitRank) await page.waitForFunction(() => / of [0-9,]+ today|first player/.test(document.querySelector('.place')?.textContent || ''), null, { timeout: 15000 });
  return { ctx, page, errs, id, t0, resAt, score: results.reduce((a, r) => a + r.points, 0) };
}
const popupVisible = (page) => page.evaluate(() => !!document.querySelector('#share-nudge.on'));

console.log(`\n== gloat browser e2e @ ${BASE}, day ${day} ==`);
// ---- 1. sender: pop-up copy, timing, gloat share
const S = await player('sender', 0.92);
const before = await S.page.evaluate(() => document.querySelector('.res').outerHTML.replace(/<b id="cd">[^<]*<\/b>/, ''));
await S.page.screenshot({ path: `${OUT}/01-finish-before-popup.png` });
await S.page.waitForSelector('#share-nudge.on', { timeout: 6000 });
const appearedAfter = Date.now() - S.t0;
ok(appearedAfter >= 1800 && appearedAfter < 5000, `pop-up appears ~2 s after the finish screen (${appearedAfter} ms after load)`);
await S.page.waitForTimeout(400);
const copy = await S.page.evaluate(() => ({ title: document.querySelector('#sn-title').textContent, body: document.querySelector('.sn-body') && document.querySelector('.sn-body').textContent, ph: document.querySelector('#sn-desc').placeholder, btn: document.querySelector('#sn-share').textContent, max: document.querySelector('#sn-desc').maxLength }));
ok(copy.title === 'Create a share link. When your friend loses to you, they’ll get your custom gloat animation.', `title: ${copy.title}`);
ok(!copy.body, 'old white body line is gone');
ok(copy.ph === 'Describe your animation' && copy.btn === 'Share' && copy.max === 200, `placeholder "${copy.ph}", button "${copy.btn}", maxlength ${copy.max}`);
await S.page.screenshot({ path: `${OUT}/02-popup-empty.png` });
const GLOAT = 'my dog dancing with a crown <img src=x onerror="window.__pwned=1"> while you cry, fireworks';
await S.page.fill('#sn-desc', GLOAT);
ok(await S.page.textContent('#sn-share') === 'Share', 'button still says "Share" after typing');
await S.page.screenshot({ path: `${OUT}/03-popup-filled.png` });
await S.page.click('#sn-share'); await S.page.waitForTimeout(600);
ok((await S.page.textContent('.toast')) === 'Copied! Your friend will see your animation on loss', 'gloat pop-up copy toast (not the regular SHARE toast)');
await S.page.screenshot({ path: `${OUT}/11-popup-copied-toast.png` });
const clip = await S.page.evaluate(() => navigator.clipboard.readText()).catch(() => '');
const CODE = (clip.match(/\/s\/([2-9A-HJ-NP-Z]{5,6})\s*$/) || [])[1];
ok(!!CODE && clip.startsWith('KYTHEROS #'), `Share copied the normal share text with the link (${CODE})`);
let A = await admin(); const g = A.items.find((r) => r.code === CODE);
ok(A.count === 1 && g && g.status === 'queued' && g.text === GLOAT, 'gloat saved for that link, verbatim, queued pending a custom scene');
await S.page.waitForSelector('#share-nudge', { state: 'detached', timeout: 4000 });
ok(!(await popupVisible(S.page)), 'pop-up gone');
await S.page.reload({ waitUntil: 'networkidle' }); await S.page.waitForTimeout(3000);
ok(!(await popupVisible(S.page)), 'no pop-up again for a player who already made a gloat');
ok(S.errs.length === 0, 'sender: no page errors ' + S.errs.join(' | '));

// ---- 2. the X: closes and leaves the results exactly as they were; a Gloat button reopens the pop-up
const resCore = (page) => page.evaluate(() => {
  const r = document.querySelector('.res'); if (!r) return '';
  const c = r.cloneNode(true);
  c.querySelectorAll('#gloat-reopen, #cd').forEach((e) => { if (e.id === 'cd' && e.parentElement) e.textContent = ''; else e.remove(); });
  return c.innerHTML;
});
const X = await player('closer', 0.7);
const resX = await resCore(X.page);
await X.page.waitForSelector('#share-nudge.on', { timeout: 6000 });
await X.page.fill('#sn-desc', 'my robot flexing');
await X.page.click('#share-nudge .sn-x'); await X.page.waitForSelector('#share-nudge', { state: 'detached', timeout: 3000 });
ok(await X.page.locator('#gloat-reopen').count() === 1, 'Gloat button appears after closing the pop-up');
ok(await resCore(X.page) === resX, 'X closes the pop-up; the results screen is otherwise untouched');
await X.page.screenshot({ path: `${OUT}/04-after-close.png` });
await X.page.click('#gloat-reopen');
await X.page.waitForSelector('#share-nudge.on', { timeout: 4000 });
ok(await X.page.evaluate(() => document.querySelector('#sn-desc').value) === 'my robot flexing', 'reopened pop-up keeps the typed text');
ok(await X.page.locator('#gloat-reopen').count() === 0, 'Gloat button hides while the pop-up is open');
await X.page.waitForTimeout(400);
await X.page.screenshot({ path: `${OUT}/04b-reopened-popup.png` });
await X.page.click('#share-nudge .sn-x'); await X.page.waitForSelector('#share-nudge', { state: 'detached', timeout: 3000 });
ok(await X.page.locator('#gloat-reopen').count() === 1, 'Gloat button returns after closing again');
await X.page.reload({ waitUntil: 'networkidle' }); await X.page.waitForTimeout(3000);
ok(!(await popupVisible(X.page)), 'closed once -> not shown again that day');
ok(await X.page.locator('#gloat-reopen').count() === 1, 'Gloat button still there after reload');
await X.page.click('#gloat-reopen');
await X.page.waitForSelector('#share-nudge.on', { timeout: 4000 });
ok(await X.page.evaluate(() => document.querySelector('#sn-desc').value) === 'my robot flexing', 'typed text is still there after reload');
await X.page.click('#share-nudge .sn-x'); await X.page.waitForSelector('#share-nudge', { state: 'detached', timeout: 3000 });

// ---- 3. empty box: Share is the normal share
const E = await player('empty', 0.65);
await E.page.waitForSelector('#share-nudge.on', { timeout: 6000 });
await E.page.click('#sn-share'); await E.page.waitForTimeout(600);
const clipE = await E.page.evaluate(() => navigator.clipboard.readText()).catch(() => '');
const normal = (await post('/api/share', { day, playerId: E.id })).url;
ok(clipE.trim().endsWith(normal), 'empty box: Share copies the normal share link');
ok((await admin()).count === 1, 'empty box: no gloat created');

// ---- 4. friend before the build: nothing different
const early = await player('early', 0.3, { viaLink: CODE });
await early.page.waitForTimeout(1500);
ok(!(await early.page.$('#gloat-loss')), 'friend who loses BEFORE the gloat is built: no gloat screen');

// ---- 5. upload a custom scene through the validated admin endpoint (the auto-composer does not publish)
const sceneV = validateScene(composeGloat(GLOAT));
ok(sceneV.ok, 'hand-authored scene (compose helper used only in this test) is valid');
const up = await fetch(BASE + '/api/admin/gloats/' + g.id, { method: 'POST', headers: { 'content-type': 'application/json', 'x-admin-key': KEY }, body: JSON.stringify({ scene: sceneV.scene }) }).then((r) => r.json());
ok(up.status === 'ready', 'admin upload marks the gloat ready: ' + JSON.stringify(up));

// ---- 6. friend who LOSES via the real link: the gloat screen
const L = await player('loser', 0.45, { viaLink: CODE, waitRank: false });
await L.page.waitForSelector('#gloat-loss.on', { timeout: 4000 });
const lossMs = Date.now() - L.resAt;
ok(lossMs < 800, `gloat screen appears immediately as results load (${lossMs} ms after .res; not a 1–3 s wait)`);
await L.page.waitForTimeout(800);
const loss = await L.page.evaluate(() => ({ title: document.querySelector('#gl-title').textContent, quote: document.querySelector('.gl-quote').textContent, quoteHtml: document.querySelector('.gl-quote').innerHTML, imgs: document.querySelectorAll('#gloat-loss img').length, pwned: window.__pwned, score: document.querySelector('.gl-score').textContent }));
ok(loss.title === 'You lost to your friend', `loss screen title: ${loss.title}`);
ok(loss.quote === `They gloated on you with “${GLOAT}”` && loss.quoteHtml.includes('&lt;img') && loss.imgs === 0 && loss.pwned === undefined, 'gloat text shown as text (escaped; the <img onerror> never ran)');
ok(/^Their score \d+ · Yours \d+$/.test(loss.score), `score line: ${loss.score}`);
const shot = await L.page.locator('.gl-canvas').screenshot();
const st = await sharp(shot).stats(); const px = st.channels.slice(0, 3).reduce((a, c) => a + c.stdev, 0) / 3;
ok(px > 10, `voxel gloat animation is drawing (pixel sd ${px.toFixed(1)})`);
await L.page.screenshot({ path: `${OUT}/05-friend-loss-screen.png` });
await L.page.waitForTimeout(1300); await L.page.screenshot({ path: `${OUT}/05b-friend-loss-screen-later.png` });
await L.page.click('#gloat-loss .gl-ok'); await L.page.waitForSelector('#gloat-loss', { state: 'detached', timeout: 3000 });
ok(await L.page.isVisible('.res'), 'Back to results -> the normal finish screen');
ok(await L.page.locator('#gloat-reopen').count() === 1, 'Gloat button appears after closing the loss screen');
await L.page.screenshot({ path: `${OUT}/06-friend-after-loss.png` });
await L.page.click('#gloat-reopen');
await L.page.waitForSelector('#share-nudge.on', { timeout: 4000 });
ok(await L.page.textContent('#sn-title') === 'Create a share link. When your friend loses to you, they’ll get your custom gloat animation.', 'Gloat button opens the existing share pop-up');
ok(!(await L.page.$('#gloat-loss')), 'Gloat button does not replay the received gloat');
await L.page.waitForTimeout(400);
await L.page.screenshot({ path: `${OUT}/06b-friend-gloat-create.png` });
await L.page.click('#share-nudge .sn-x'); await L.page.waitForSelector('#share-nudge', { state: 'detached', timeout: 3000 });
ok(await L.page.locator('#gloat-reopen').count() === 1, 'Gloat button returns after closing the share pop-up');
await L.page.reload({ waitUntil: 'networkidle' }); await L.page.waitForTimeout(2500);
ok(!(await L.page.$('#gloat-loss')), 'gloat screen shows once (not again on reload)');
ok(!(await popupVisible(L.page)), 'share pop-up does not auto-open after it was closed');
ok(await L.page.locator('#gloat-reopen').count() === 1, 'Gloat button still there after reload');
await L.page.click('#gloat-reopen');
await L.page.waitForSelector('#share-nudge.on', { timeout: 4000 });
ok(await L.page.textContent('#sn-title') === 'Create a share link. When your friend loses to you, they’ll get your custom gloat animation.', 'after reload, Gloat opens the existing share pop-up');
await L.page.click('#share-nudge .sn-x'); await L.page.waitForSelector('#share-nudge', { state: 'detached', timeout: 3000 });
ok(L.errs.length === 0, 'loser: no page errors ' + L.errs.join(' | '));
ok((await admin()).items.find((r) => r.code === CODE).shown === 1, 'admin count of gloats shown = 1');

// ---- 7. friend who WINS or TIES: nothing different
const Wn = await player('winner', 0.99, { viaLink: CODE });
await Wn.page.waitForTimeout(1200);
await Wn.page.screenshot({ path: `${OUT}/07-friend-wins-no-change.png` });
await Wn.page.waitForTimeout(1500);
ok(!(await Wn.page.$('#gloat-loss')), `friend who WINS (${Wn.score} vs ${S.score}): no gloat screen`);
const Tie = await player('tie', 0.92, { viaLink: CODE });
await Tie.page.waitForTimeout(2500);
ok(Tie.score === S.score && !(await Tie.page.$('#gloat-loss')), `friend who TIES (${Tie.score}): no gloat screen`);

// ---- 8. the cap: at 20 gloats the pop-up stops for everyone
let n = (await admin()).count;
while (n < 20) { const p = pid('fill' + n); const r = await resultsFor(0.2); await post('/api/score', { day, playerId: p, guesses: r.map((x) => x.guess) }); const c = await post('/api/gloat', { day, playerId: p, text: 'filler gloat ' + n }); if (c.gloat) n++; else break; }
ok((await (await fetch(BASE + '/api/gloat/status')).json()).open === false, `cap reached (${n}/20): status closed`);
const late = await player('late', 0.5);
await late.page.waitForTimeout(4500);
ok(!(await popupVisible(late.page)), 'at the cap, a new finisher gets no pop-up');
await late.page.screenshot({ path: `${OUT}/08-cap-reached-no-popup.png` });

await browser.close();
console.log(fails ? `\n${fails} FAILED` : '\nall gloat browser checks passed');
process.exit(fails ? 1 : 0);

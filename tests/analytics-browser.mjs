// Browser check of the PostHog wiring against a local worker (wrangler dev, no POSTHOG_KEY).
// /api/whoami is mocked here to turn analytics on with a fake key, and /ingest/* is captured, so nothing leaves the machine.
// Usage: BASE=http://127.0.0.1:8787 CHROME=/path/to/chrome node tests/analytics-browser.mjs
import { chromium } from 'playwright-core';
import zlib from 'node:zlib';
const BASE = process.env.BASE || 'http://127.0.0.1:8787';
const CHROME = process.env.CHROME || '/usr/bin/google-chrome';
// PostHog drops events from user agents that look like bots (incl. HeadlessChrome), so present a normal phone UA.
const UA = 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.0 Mobile/15E148 Safari/604.1';
const UID = 'aaaaaaaa-0000-4000-8000-00000000a1a1';
let fails = 0; const check = (c, m) => { console.log((c ? '  ok  ' : '  FAIL') + ' ' + m); if (!c) fails++; };

/** posthog-js sends JSON, gzip (compression=gzip-js) or base64 form bodies; return the list of events. */
function decode(url, buf) {
  let text = null;
  if (/compression=gzip-js/.test(url) || (buf[0] === 0x1f && buf[1] === 0x8b)) text = zlib.gunzipSync(buf).toString('utf8');
  else {
    text = buf.toString('utf8');
    if (text.startsWith('data=')) text = Buffer.from(decodeURIComponent(text.slice(5)), 'base64').toString('utf8');
  }
  const j = JSON.parse(text);
  return Array.isArray(j) ? j : j.batch || [j];
}

const browser = await chromium.launch({ executablePath: CHROME, args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] }); // WebGL for the answer scenes
async function visit(label, whoami, path = '/', act = null, until = null) {
  console.log(`\n== ${label} ==`);
  const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true, userAgent: UA, permissions: ['clipboard-read', 'clipboard-write'] });
  await ctx.addCookies([{ name: 'uid', value: UID, domain: new URL(BASE).hostname, path: '/' }]);
  await ctx.addInitScript(() => Object.defineProperty(Navigator.prototype, 'webdriver', { get: () => false })); // automation flag also reads as a bot
  const page = await ctx.newPage();
  const errs = []; page.on('pageerror', (e) => errs.push(e.message));
  const events = [], chunks = [], outside = [];
  page.on('request', (r) => {
    const u = r.url();
    if (/\/assets\/posthog-/.test(u)) chunks.push(u);
    if (/posthog\.com/.test(u)) outside.push(u);
  });
  if (whoami) await page.route('**/api/whoami*', (route) => route.fulfill(whoami));
  await page.route('**/ingest/**', (route) => {
    const req = route.request();
    try { if (req.method() === 'POST') events.push(...decode(req.url(), req.postDataBuffer() || Buffer.alloc(0))); } catch (e) { errs.push('decode: ' + e.message); }
    route.fulfill({ status: 200, contentType: 'application/json', body: '{"status":1}' });
  });
  await page.goto(BASE + path, { waitUntil: 'load' });
  await page.waitForSelector('#gin, .qtext', { timeout: 15000 });
  // posthog-js batches sends (~3 s): wait for the first one, or 6 s when none is expected.
  for (let t = 0; t < 60 && !events.length; t++) await page.waitForTimeout(100);
  await page.waitForTimeout(500);
  if (act) {
    await act(page);
    for (let t = 0; t < 100 && until && !events.some((e) => e.event === until); t++) await page.waitForTimeout(100);
  }
  const store = await page.evaluate(() => JSON.parse(localStorage.getItem('kytheros:v1') || '{}'));
  const phStorage = await page.evaluate(() => Object.keys(localStorage).filter((k) => /^ph_|posthog/i.test(k)).concat(document.cookie.split(';').map((c) => c.trim().split('=')[0]).filter((k) => /^ph_|posthog/i.test(k))));
  const gameUp = (await page.locator('#gin').count()) === 1;
  await ctx.close();
  return { events, chunks, outside, errs, store, phStorage, gameUp };
}

// 1. Real worker without a key: analytics off.
{
  const r = await visit('off (real /api/whoami, no key)', null);
  check(r.gameUp, 'game loads');
  check(r.events.length === 0, 'no events sent');
  check(r.chunks.length === 0, 'posthog chunk is not even downloaded');
  check(r.errs.length === 0, 'no page errors ' + r.errs.join(' | '));
}

// 2. Key present: the $pageview carries our uid and context.
{
  const body = JSON.stringify({ uid: UID, posthog: { key: 'phc_testkey1234567890', ui: 'https://us.posthog.com' } });
  const r = await visit('on (mocked key), arriving from ?utm_source=tiktok', { status: 200, contentType: 'application/json', body }, '/?utm_source=tiktok');
  const pv = r.events.filter((e) => e.event === '$pageview');
  const p = pv[0]?.properties || {};
  check(r.gameUp, 'game loads');
  check(pv.length === 1, `exactly one $pageview (got ${pv.length}; all: ${r.events.map((e) => e.event).join(',')})`);
  check(p.distinct_id === UID, 'distinct_id is the uid cookie');
  check(p.game === 'kytheros' && p.page === 'game', 'game + page properties');
  check(p.player_id === r.store.playerId, 'player_id matches localStorage (joins with D1 scores)');
  check(p.first_source === 'tiktok', 'first-touch source carried even though the URL was cleaned');
  check(r.events.every((e) => !String(e.event).startsWith('$snapshot') && e.event !== '$autocapture'), 'no replay or autocapture events');
  check(r.outside.length === 0, 'nothing sent straight to posthog.com (all via /ingest) ' + r.outside.join(' '));
  check(r.phStorage.length === 0, 'PostHog stored no cookie or localStorage of its own ' + r.phStorage.join(','));
  check(r.errs.length === 0, 'no page errors ' + r.errs.join(' | '));
}

// 3. A full game with analytics on: every event fires once with the right properties.
{
  const body = JSON.stringify({ uid: UID, posthog: { key: 'phc_testkey1234567890', ui: 'https://us.posthog.com' } });
  const play = async (page) => {
    await page.click('#help'); await page.waitForTimeout(200); await page.keyboard.press('Escape');
    await page.evaluate(() => { // click both sister-game promos without leaving the page
      document.addEventListener('click', (e) => { if (e.target.closest('a.gc-card')) e.preventDefault(); });
      document.querySelector('a.gc-card[data-game="paxle"]').click(); document.querySelector('a.gc-card[data-game="standard"]').click();
    });
    for (let i = 0; i < 6; i++) {
      await page.waitForSelector('#gin'); await page.fill('#gin', '3'); await page.click('#gobtn');
      await page.waitForSelector('.reveal', { timeout: 40000 }); await page.click('#next'); await page.waitForTimeout(200);
    }
    await page.waitForSelector('#share', { timeout: 20000 }); await page.waitForTimeout(800);
    await page.click('#share');
    await page.waitForTimeout(4500); // let posthog-js flush its batch so "not sent" checks below are real
  };
  const r = await visit('full game, analytics on', { status: 200, contentType: 'application/json', body }, '/', play, 'promo_clicked');
  const by = (n) => r.events.filter((e) => e.event === n);
  const names = r.events.map((e) => e.event);
  console.log('    events: ' + names.join(', '));
  check(by('help_opened').length === 1 && by('help_opened')[0].properties.from === 'header', 'help_opened (header)');
  check(by('promo_clicked').map((e) => e.properties.target).sort().join() === 'paxle,standard', 'promo_clicked for paxle and standard');
  // Key events moved to the Worker (2026-12-01): the browser must NOT also send them, or PostHog would count them twice.
  for (const n of ['game_started', 'question_answered', 'game_finished', 'share_clicked', 'share_link_opened', 'archive_unlocked']) check(by(n).length === 0, `browser does not send ${n} (the Worker does)`);
  check(r.events.every((e) => e.properties.distinct_id === UID && e.properties.game === 'kytheros'), 'every event has the uid and game');
  check(r.errs.length === 0, 'no page errors ' + r.errs.join(' | '));
}

// 4. whoami fails: the game is unaffected.
{
  const r = await visit('whoami returns 500', { status: 500, body: 'boom' });
  check(r.gameUp, 'game loads');
  check(r.events.length === 0 && r.chunks.length === 0, 'analytics stays off');
  check(r.errs.length === 0, 'no page errors ' + r.errs.join(' | '));
}

await browser.close();
console.log(fails ? `\n${fails} FAILED` : '\nall ok');
process.exit(fails ? 1 : 0);

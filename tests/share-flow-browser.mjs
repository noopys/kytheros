// Browser checks for the share fix at 390px: share-link visit is recorded for a returning player, link is prefetched on the
// results screen, tap copies the exact share text, press is logged, and a failed copy shows a visible manual-copy box.
// Usage: BASE=http://127.0.0.1:8797 DAY=<n> [ENGINE=chromium|webkit] node tests/share-flow-browser.mjs   (LOCAL only: writes rows)
import { chromium, webkit } from 'playwright-core';
import fs from 'node:fs';
import { scoreOf, tierEmoji, MAX_TOTAL, scoringVersionForDay } from '../src/core.js';
const BASE = (process.env.BASE || 'http://127.0.0.1:8797').replace(/\/$/, '');
const DAY = Number(process.env.DAY);
const VER = scoringVersionForDay(DAY);
const ENGINE = process.env.ENGINE || 'chromium';
const OUT = process.env.OUT || '/workspace/kytheros-shots/share-fix'; fs.mkdirSync(OUT, { recursive: true });
let fails = 0; const check = (c, m) => { console.log((c ? '  ok  ' : '  FAIL') + ' ' + m); if (!c) fails++; };
const H = { 'content-type': 'application/json' };
const post = (p, b) => fetch(BASE + p, { method: 'POST', headers: H, body: JSON.stringify(b) }).then((r) => r.json());

const sharer = 'sharetest-' + crypto.randomUUID();
const code = ((await post('/api/share', { day: DAY, playerId: sharer, score: 300 })).url || '').match(/\/s\/(\w+)$/)?.[1];
check(!!code, 'sharer code ' + code);
const results = [];
for (let i = 0; i < 6; i++) { const a = (await post('/api/guess', { day: DAY, i, guess: 0 })).answer; const guess = Math.floor(a * 0.8); results.push({ guess, ...(await post('/api/guess', { day: DAY, i, guess })) }); }
const puzzle = await fetch(`${BASE}/api/puzzle?day=${DAY}`).then((r) => r.json());

const launch = ENGINE === 'webkit' ? () => webkit.launch() : () => chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
const browser = await launch();
const ctxOpts = { viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, isMobile: ENGINE !== 'webkit' ? true : undefined, hasTouch: true, timezoneId: 'America/Los_Angeles' };
const seed = (pid) => ({ seenHelp: 1, playerId: pid, attribution: { source: 'listdle', referrer: '', shareCode: '', at: Date.now() - 864e5 }, days: { [DAY]: { results, done: true } } });

async function run(label, { breakCopy }) {
  const pid = 'sharetest-' + crypto.randomUUID();
  const ctx = await browser.newContext(ctxOpts);
  if (ENGINE === 'chromium' && !breakCopy) await ctx.grantPermissions(['clipboard-read', 'clipboard-write'], { origin: BASE });
  const p = await ctx.newPage();
  const shareCalls = [], presses = [], scores = [];
  p.on('request', (r) => {
    const u = new URL(r.url());
    if (u.pathname === '/api/share') shareCalls.push(Date.now());
    if (u.pathname === '/api/share/press') presses.push(JSON.parse(r.postData() || '{}'));
    if (u.pathname === '/api/score') scores.push(JSON.parse(r.postData() || '{}'));
  });
  if (breakCopy) await p.addInitScript(() => {
    const no = () => Promise.reject(new DOMException('blocked', 'NotAllowedError'));
    try { Object.defineProperty(navigator, 'clipboard', { configurable: true, value: { write: no, writeText: no } }); } catch {}
    try { Object.defineProperty(navigator, 'share', { configurable: true, value: undefined }); } catch {}
    document.execCommand = () => false;
  });
  await p.goto(BASE + '/how-to-play');
  await p.evaluate((s) => localStorage.setItem('kytheros:v1', JSON.stringify(s)), seed(pid));
  await p.goto(BASE + '/s/' + code, { waitUntil: 'networkidle' });
  await p.waitForSelector('#share', { timeout: 15000 });
  await p.waitForTimeout(800);
  const st = await p.evaluate(() => JSON.parse(localStorage.getItem('kytheros:v1')));
  check(new URL(p.url()).search === '', `${label}: tracking params stripped from the address bar (${p.url()})`);
  check(st.lastShare && st.lastShare.code === code, `${label}: lastShare recorded (${JSON.stringify(st.lastShare)})`);
  check(st.attribution.source === 'listdle', `${label}: first-touch source unchanged (listdle)`);
  check(scores.length === 1 && scores[0].clickShareCode === code && scores[0].source === 'listdle', `${label}: /api/score sent clickShareCode=${scores[0]?.clickShareCode} source=${scores[0]?.source}`);
  check(shareCalls.length === 1 && !!st.days[DAY].shareUrl, `${label}: short link prefetched once on the results screen (${shareCalls.length} call)`);
  await p.locator('#share').scrollIntoViewIfNeeded();
  await p.screenshot({ path: `${OUT}/${ENGINE}-${label}-1-results.png` });
  await p.locator('#share').tap();
  await p.waitForTimeout(700);
  const btnTxt = await p.locator('#share').innerText();
  await p.screenshot({ path: `${OUT}/${ENGINE}-${label}-2-after-tap.png` });
  const expected = [`KYTHEROS #${DAY} · ${results.reduce((a, r) => a + scoreOf(r.guess, r.answer, VER).pts, 0)}/${MAX_TOTAL}`, results.map((r) => tierEmoji(scoreOf(r.guess, r.answer, VER).tier)).join(''), st.days[DAY].shareUrl];
  if (!breakCopy) {
    check(/COPIED/i.test(btnTxt), `${label}: button shows COPIED! (${btnTxt.replace(/\s+/g, ' ')})`);
    if (ENGINE === 'chromium') {
      const clip = await p.evaluate(() => navigator.clipboard.readText());
      const lines = clip.split('\n');
      check(lines.length === 3 && lines.every((l, k) => l === expected[k]), `${label}: clipboard has exact 3-line share text`);
      check([...lines[1]].length === 6, `${label}: one tier emoji per question: ${lines[1]}`);
      fs.writeFileSync(`${OUT}/${ENGINE}-${label}-clipboard.txt`, clip);
    }
    check(presses.length === 1 && presses[0].outcome === 'copied' && presses[0].code === st.days[DAY].shareUrl.split('/').pop() && !('playerId' in presses[0]), `${label}: press logged ${JSON.stringify(presses[0])}`);
  } else {
    const box = p.locator('#sharebox');
    check(await box.isVisible(), `${label}: manual-copy box visible`);
    const v = await box.inputValue();
    check(v.split('\n').length === 3 && v.split('\n')[2] === expected[2], `${label}: box holds the share text`);
    check(presses.length === 1 && presses[0].outcome === 'manual', `${label}: press logged ${JSON.stringify(presses[0])}`);
    await box.scrollIntoViewIfNeeded(); await p.screenshot({ path: `${OUT}/${ENGINE}-${label}-3-manual-box.png` });
  }
  await ctx.close();
  return pid;
}
const pids = [await run('ok', { breakCopy: false })];
if (ENGINE === 'chromium') pids.push(await run('copyfail', { breakCopy: true }));
await browser.close();
console.error('CLEAN_PLAYERS=' + [sharer, ...pids].join(','));
console.log(fails ? `\n${fails} FAILED` : '\nALL PASSED'); process.exit(fails ? 1 : 0);

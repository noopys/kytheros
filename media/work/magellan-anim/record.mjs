// Records one run of the LOCAL game (vite dev, mocked API, no prod calls): Q3 question → type guess → STACK IT →
// answer animation (frame-exact, manual clock) → the normal reveal. Writes PNG frames + concat list with durations.
// usage: node record.mjs <A|B|C> <guess> <outdir>
import { chromium } from 'playwright-core';
import fs from 'node:fs';
const [V, G, OUT] = process.argv.slice(2); const FPS = 30;
fs.mkdirSync(OUT, { recursive: true }); for (const f of fs.readdirSync(OUT)) if (/^f\d+\.png$/.test(f)) fs.rmSync(`${OUT}/${f}`); // keep a*.png animation frames so runs can resume
const Q = JSON.parse(fs.readFileSync('/workspace/magellan-anim/app/worker/questions.json'))[11]; // Daily #12 (Nov 21)
const pts = (g, a) => g > a ? 0 : g === a ? 150 : Math.round(100 * g / a);
const seed = { playerId: 'local-recorder', seenHelp: 1, attribution: { source: '', referrer: '', shareCode: '', at: 0 },
  days: { 12: { done: false, results: [[8, 0], [6, 1]].map(([g, i]) => ({ guess: g, answer: Q[i].a, points: pts(g, Q[i].a), over: g > Q[i].a, src: Q[i].src, fact: Q[i].fact })) } } };
const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--font-render-hinting=none', '--hide-scrollbars'] });
const ctx = await b.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 3, timezoneId: 'America/Los_Angeles', locale: 'en-US', hasTouch: false });
await ctx.addInitScript((s) => { if (!localStorage.getItem('kytheros:v1')) localStorage.setItem('kytheros:v1', JSON.stringify(s)); }, seed);
// mock every API call locally: nothing reaches production
await ctx.route('**/api/**', async (route) => { const u = new URL(route.request().url());
  if (u.pathname === '/api/puzzle') return route.fulfill({ json: { day: 12, date: '2026-11-21', questions: Q.map(({ q, unit, icon }) => ({ q, unit, icon })) } });
  if (u.pathname === '/api/guess') { const { i, guess } = route.request().postDataJSON(); const x = Q[i]; return route.fulfill({ json: { i, guess, answer: x.a, unit: x.unit, points: pts(guess, x.a), over: guess > x.a, src: x.src, fact: x.fact } }); }
  return route.fulfill({ json: { ok: true, total: 0 } }); });
const page = await ctx.newPage(); page.on('pageerror', e => console.log('pageerror', e.message)); page.on('console', m => { if (/fail|error/i.test(m.text())) console.log('console', m.text()); });
await page.clock.setFixedTime(new Date('2026-11-21T12:00:00-08:00'));
await page.goto(`http://127.0.0.1:5288/?anim=${V}&animclock=manual&animdpr=3`, { waitUntil: 'networkidle' });
await page.evaluate(() => document.fonts.ready);
await page.click('#next'); await page.waitForSelector('#gin'); await page.evaluate(() => window.scrollTo(0, 0)); await page.waitForTimeout(700);
let n = 0; const list = [];
const shot = async (dur) => { const f = `f${String(n++).padStart(5, '0')}.png`; await page.screenshot({ path: `${OUT}/${f}`, timeout: 240000 }); list.push([f, dur]); };
const shotAnim = async (fi) => { const f = `a${String(fi).padStart(5, '0')}.png`; if (!fs.existsSync(`${OUT}/${f}`)) { await page.evaluate((t) => window.__kyAnim.seek(t), fi / FPS); await page.screenshot({ path: `${OUT}/${f}.tmp.png`, timeout: 240000 }); fs.renameSync(`${OUT}/${f}.tmp.png`, `${OUT}/${f}`); } list.push([f, 1 / FPS]); };
await shot(0.9);
await page.locator('#gin').focus({ preventScroll: true }); await page.evaluate(() => window.scrollTo(0, 0));
for (const ch of String(G)) { await page.keyboard.type(ch); await page.waitForTimeout(30); await shot(0.2); }
await shot(0.35);
await page.click('#gobtn');
await page.waitForFunction(() => window.__kyAnim, null, { timeout: 120000 });
const D = await page.evaluate(() => window.__kyAnim.duration);
const t0 = Date.now();
for (let f = 0; f <= Math.round(D * FPS); f++) { await shotAnim(f); if (f % 30 === 0) console.log(V, G, 'frame', f, ((Date.now() - t0) / 1000).toFixed(0) + 's'); }
await page.evaluate((t) => window.__kyAnim.seek(t), D); await shot(0.5); // hold the verdict
// end the overlay → the game's normal block drop + reveal, slowed 4x so real-time screenshots stay smooth
const cdp = await ctx.newCDPSession(page); await cdp.send('Animation.enable'); await cdp.send('Animation.setPlaybackRate', { playbackRate: 0.25 });
await page.evaluate(() => window.__kyAnim.end());
await page.waitForSelector('.reveal');
let last = Date.now(); const tEnd = Date.now() + 5200;
while (Date.now() < tEnd) { await shot(0); const now = Date.now(); list[list.length - 1][1] = (now - last) / 1000 / 4; last = now; }
await cdp.send('Animation.setPlaybackRate', { playbackRate: 1 }); await page.waitForTimeout(300); await shot(1.4);
fs.writeFileSync(`${OUT}/list.txt`, list.map(([f, d]) => `file '${f}'\nduration ${Math.max(0.001, d).toFixed(4)}`).join('\n') + `\nfile '${list.at(-1)[0]}'\n`);
console.log('done', V, G, n, 'frames');
await b.close();

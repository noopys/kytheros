// Results-screen screenshots for the area rank + chart blurb, against LOCAL wrangler dev started with --var AREA_TEST_HOOK:1
// (fresh --persist-to dir). Seeds fake players with x-test-cf. Usage: BASE=http://127.0.0.1:8833 node tests/area-rank-shots.mjs
import { chromium } from 'playwright-core';
import fs from 'node:fs';
import { puzzleNumber, pointsFor, scoringVersionForDay } from '../src/core.js';
const BASE = process.env.BASE || 'http://127.0.0.1:8833';
const OUT = process.env.OUT || '/workspace/kytheros-shots/local-rank'; fs.mkdirSync(OUT, { recursive: true });
if (!/127\.0\.0\.1|localhost/.test(BASE)) throw new Error('local only');
const DAY = puzzleNumber(new Date());
const VER = scoringVersionForDay(DAY);
const bank = JSON.parse(fs.readFileSync(new URL('../worker/questions.json', import.meta.url), 'utf8'))[(DAY - 1) % 30];
const GL = ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'];
const MOBILE = { viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true };
const DESK = { viewport: { width: 1280, height: 900 } };
const LA = { country: 'US', region: 'California', metroCode: '803', city: 'Los Angeles' };
const WY = { country: 'US', region: 'Wyoming', metroCode: '759', city: 'Cheyenne' };
const NC = { country: 'US', region: 'North Carolina', metroCode: '560', city: 'Raleigh' };
let fails = 0; const check = (c, m) => { console.log((c ? '  ok  ' : '  FAIL') + ' ' + m); if (!c) fails++; };
const post = (pid, guesses, cf) => fetch(BASE + '/api/score', { method: 'POST', headers: { 'content-type': 'application/json', 'x-test-cf': JSON.stringify(cf) }, body: JSON.stringify({ day: DAY, playerId: pid, guesses }) }).then(r => r.json());
// Seed 50 players: deterministic spread of fractions of the answer; 9 in LA, 3 in Wyoming, rest elsewhere.
let seed = 7; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
const others = [{ country: 'US', region: 'New York', metroCode: '501' }, { country: 'US', region: 'Colorado', metroCode: '751' }, { country: 'CA', region: 'Alberta' }, { country: 'GB', region: 'England' }];
for (let i = 0; i < 50; i++) {
  const cf = i < 9 ? LA : i < 12 ? WY : others[i % others.length];
  const g = bank.map(q => Math.max(0, Math.round(q.a * (0.2 + rnd() * 0.95))));
  await post(`arearank-seed-${String(i).padStart(4, '0')}`, g, cf);
}
const guessesMine = bank.map((q, i) => i === 3 ? q.a * 2 : Math.round(q.a * (i % 2 ? 0.7 : 0.85)));
const browser = await chromium.launch({ executablePath: process.env.CHROME || '/usr/bin/google-chrome', args: GL });
async function run(lbl, opts, pid, cf, name) {
  const ctx = await browser.newContext(opts); const p = await ctx.newPage();
  const errs = []; p.on('pageerror', e => errs.push(String(e)));
  let hdr = JSON.stringify(cf);
  await p.route('**/api/{score,today}*', (r) => r.continue({ headers: { ...r.request().headers(), 'x-test-cf': hdr } }));
  const results = guessesMine.map((g, i) => { const a = bank[i].a, over = g > a; return { guess: g, answer: a, over, points: pointsFor(g, a, VER) }; });
  await p.addInitScript(([s, k]) => { if (!sessionStorage.getItem('seeded')) { localStorage.setItem('kytheros:v1', JSON.stringify(s)); sessionStorage.setItem('seeded', '1'); } }, [{ seenHelp: 1, playerId: pid, days: { [DAY]: { results, done: false } } }]);
  await p.goto(BASE + '/', { waitUntil: 'networkidle' }); await p.waitForTimeout(2500);
  const read = () => p.evaluate(() => ({ lines: [...document.querySelectorAll('.cmp small')].map(e => ({ t: e.textContent, fs: getComputedStyle(e).fontSize, ff: getComputedStyle(e).fontFamily, c: getComputedStyle(e).color, w: e.getBoundingClientRect().width, h: e.getBoundingClientRect().height })), cmp: document.querySelector('.cmp')?.textContent, you: document.querySelector('.curve text.youlab')?.textContent, youBox: (() => { const t = document.querySelector('.curve text.youlab'), s = document.querySelector('.curve svg'); if (!t || !s) return null; const a = t.getBoundingClientRect(), b = s.getBoundingClientRect(); return { l: a.left - b.left, r: b.right - a.right, fs: getComputedStyle(t).fontSize }; })(), other: getComputedStyle(document.querySelector('.curve text:not(.youlab)') || document.body).fontSize }));
  const a = await read();
  console.log(`== ${name} ${lbl}`, JSON.stringify(a));
  await p.evaluate(() => window.scrollTo(0, 0));
  await p.locator('.res').first().screenshot({ path: `${OUT}/${name}-${lbl}-card.png` });
  await p.screenshot({ path: `${OUT}/${name}-${lbl}.png`, fullPage: lbl === 'phone390' });
  hdr = 'none'; // reload with no geo at all: the area line must come from the stored row
  await p.reload({ waitUntil: 'networkidle' }); await p.waitForTimeout(2500);
  const b = await read();
  console.log(`   after reload`, JSON.stringify(b.lines.map(l => l.t)));
  await p.evaluate(() => window.scrollTo(0, 0));
  await p.screenshot({ path: `${OUT}/${name}-${lbl}-reload.png`, fullPage: lbl === 'phone390' });
  check(errs.length === 0, `${name} ${lbl}: no page errors ${errs.join(' | ')}`);
  await ctx.close();
  return { a, b };
}
const r1 = await run('phone390', MOBILE, 'arearank-shot-la-phone', LA, 'la');
check(r1.a.lines.length === 2 && /^#\d+ of \d+ today$/.test(r1.a.lines[0].t) && /^#\d+ in Los Angeles today$/.test(r1.a.lines[1].t), 'two lines: global + Los Angeles');
check(r1.a.lines[0].fs === r1.a.lines[1].fs && r1.a.lines[0].ff === r1.a.lines[1].ff && r1.a.lines[0].c === r1.a.lines[1].c, `same size/font/colour (${r1.a.lines[0].fs})`);
check(r1.a.lines.every(l => l.h < 30), 'each line fits on one row at 390px');
check(!/Better than|average/i.test(r1.a.cmp), 'no "Better than" / "average" in the rank block');
check(/^You're better than \d+%$/.test(r1.a.you || '') && r1.a.youBox.l >= 0 && r1.a.youBox.r >= 0, `chart blurb "${r1.a.you}" inside the chart (${JSON.stringify(r1.a.youBox)}; other labels ${r1.a.other})`);
check(r1.b.lines.length === 2 && r1.b.lines[1].t === r1.a.lines[1].t && r1.b.lines[0].t === r1.a.lines[0].t && r1.b.you === r1.a.you, 'rank lines + blurb unchanged after reload with no geo');
const r2 = await run('desktop', DESK, 'arearank-shot-la-desk', LA, 'la');
check(r2.a.lines.length === 2 && r2.b.lines.length === 2, 'desktop: two lines before and after reload');
const r3 = await run('phone390', MOBILE, 'arearank-shot-nc-phone', NC, 'northcarolina');
check(r3.a.lines[1] && /^#\d+ in North Carolina today$/.test(r3.a.lines[1].t) && r3.a.lines[1].h < 30, 'long state name fits on one line');
const r4 = await run('phone390', MOBILE, 'arearank-shot-nogeo', null, 'nogeo');
check(r4.a.lines.length === 1, 'no geo: only the global line');
await browser.close();
console.log(fails ? `\n${fails} FAILED` : '\nall ok');
process.exit(fails ? 1 : 0);

// Reveal-collapse check: after a submit the question text is collapsed so the answer shows first; a ▸ button
// next to the existing "Q# of 6" label expands it (▾, "Hide question") and collapses it again.
// /api is mocked in the browser; nothing is written. Usage: BASE=http://127.0.0.1:4173 TAG=after node tests/reveal-collapse.mjs
import { chromium } from 'playwright-core';
import fs from 'node:fs';
import { puzzleNumber } from '../src/core.js';
const BASE = process.env.BASE || 'http://127.0.0.1:4173', TAG = process.env.TAG || 'after', SUF = process.env.SUFFIX || '';
const OUT = process.env.OUT || '/workspace/kytheros-anim-library/ui-fixes/reveal-collapse'; fs.mkdirSync(OUT, { recursive: true });
const DAY = puzzleNumber(new Date());
const bank = JSON.parse(fs.readFileSync(new URL('../worker/questions.json', import.meta.url), 'utf8'))[DAY - 1];
const STRICT = TAG !== 'before';
let fails = 0; const check = (c, m) => { if (!STRICT) return console.log('  info ' + m + ' = ' + !!c); console.log((c ? '  ok  ' : '  FAIL') + ' ' + m); if (!c) fails++; };
const GL = ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'];
const MOBILE = { viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true };
async function open(browser, path, seed) {
  const ctx = await browser.newContext({ ...MOBILE, timezoneId: 'America/Los_Angeles' });
  const p = await ctx.newPage();
  await p.addInitScript((s) => { localStorage.setItem('kytheros:v1', JSON.stringify(s)); }, { seenHelp: 1, playerId: 'reveal-test', ...seed });
  await p.route(/\/api\//, (r) => { const u = new URL(r.request().url());
    if (u.pathname === '/api/puzzle') return r.fulfill({ json: { day: DAY, questions: bank.map(({ q, unit, icon }) => ({ q, unit, icon })) } });
    if (u.pathname === '/api/guess') { const { i, guess } = JSON.parse(r.request().postData()); const a = bank[i].a, over = guess > a;
      return r.fulfill({ json: { answer: a, points: over ? 0 : guess === a ? 150 : Math.round(100 * guess / a), over, src: bank[i].src, fact: bank[i].fact } }); }
    return r.fulfill({ json: { ok: true } }); });
  await p.goto(BASE + path, { waitUntil: 'networkidle' }); await p.waitForTimeout(1000);
  return p;
}

const qVisible = (p, text) => p.evaluate((t) => [...document.querySelectorAll('#card p, #card .qtext')].some((e) => e.textContent.includes(t) && (e.checkVisibility ? e.checkVisibility({ contentVisibilityAuto: true, visibilityProperty: true }) : e.offsetParent !== null) && e.getBoundingClientRect().height > 0), text);
const state = (p) => p.evaluate(() => { const b = document.querySelector('#card .qtoggle'); if (!b) return null;
  return { label: b.getAttribute('aria-label'), exp: b.getAttribute('aria-expanded'), tag: b.tagName, arrow: b.querySelector('.qarrow')?.textContent.trim(), pillInside: !!b.querySelector('.qpill') || !!b.closest('.qhead')?.querySelector('.qpill') }; });

async function toggleChecks(p, name, qtext, pill) {
  const s0 = await state(p);
  check(!(await qVisible(p, qtext.slice(0, 40))), `${name}: question text collapsed by default`);
  check(s0 && s0.tag === 'BUTTON' && s0.arrow === '▸' && s0.pillInside, `${name}: ▸ button next to the ${pill} label`);
  check(s0 && s0.label === 'Show question' && s0.exp === 'false', `${name}: accessible name "Show question", aria-expanded=false`);
  await p.screenshot({ path: `${OUT}/${TAG}-${name}-1-collapsed${SUF}.png` });
  if (!s0) return;
  await p.click('#card .qtoggle'); await p.waitForTimeout(250);
  const s1 = await state(p);
  check(await qVisible(p, qtext.slice(0, 40)), `${name}: tap shows the question text`);
  check(s1.label === 'Hide question' && s1.exp === 'true' && s1.arrow === '▾', `${name}: open state ▾ / "Hide question" / aria-expanded=true`);
  await p.screenshot({ path: `${OUT}/${TAG}-${name}-2-expanded${SUF}.png` });
  await p.click('#card .qtoggle'); await p.waitForTimeout(250);
  check(!(await qVisible(p, qtext.slice(0, 40))) && (await state(p)).exp === 'false', `${name}: second tap hides it again`);
}

const browser = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: GL });
{ console.log('== daily game reveal ==');
  const p = await open(browser, '/');
  for (let i = 0; i < 2; i++) {
    await p.fill('#gin', String(Math.round(bank[i].a * 0.8) || 1)); await p.click('#gobtn');
    await p.waitForSelector('#stage .kyi', { timeout: 6000 }).catch(() => {});
    await p.waitForTimeout(300); await p.locator('#stage').dispatchEvent('pointerdown').catch(() => {}); // skip the animation
    await p.waitForSelector('.reveal', { timeout: 15000 }); await p.waitForTimeout(400);
    check(await p.locator('.reveal .ans').isVisible() && (await p.locator('.reveal .fact').count()) === 0 && await p.locator('.reveal .src').isVisible() && await p.locator('#next').isVisible(), `Q${i + 1}: answer, guess, source, NEXT kept (no fact line)`);
    check((await p.textContent('.qhead')).includes(`Q${i + 1}`), `Q${i + 1}: label still says Q${i + 1} of 6`);
    if (i === 0) await toggleChecks(p, 'game', bank[0].q, 'Q1 of 6');
    else check(!(await qVisible(p, bank[1].q.slice(0, 40))), 'Q2: collapsed again by default on the next submit');
    await p.click('#next'); await p.waitForSelector('#gin');
  }
  check(await qVisible(p, bank[2].q.slice(0, 40)), 'question screen (before answering) still shows the full question');
  await p.context().close(); }
await browser.close();
console.log(fails ? `\n${fails} FAILED` : '\nall ok'); process.exit(fails ? 1 : 0);

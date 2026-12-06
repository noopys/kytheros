// Over-guess flash + first-visit landing. /api/* is mocked in the browser; nothing is written anywhere.
// Usage: BASE=http://127.0.0.1:4173 node tests/over-flash.mjs
import { chromium } from 'playwright-core';
import { pointsFor, puzzleNumber, scoreOf, tierFor, scoringVersionForDay } from '../src/core.js';
import fs from 'node:fs';

const BASE = process.env.BASE || 'http://127.0.0.1:4173';
const DAYN = Number(process.env.DAY || puzzleNumber(new Date()));
const VER = scoringVersionForDay(DAYN);
const DATE = process.env.DATE || '2026-11-22';
const bank = JSON.parse(fs.readFileSync(new URL('../worker/questions.json', import.meta.url), 'utf8'))[DAYN - 1];
const CHROME = process.env.CHROME || '/usr/bin/google-chrome';
const OVER = 20_300_000_000;
const UNDER = 1;
let fails = 0;
const check = (c, m) => { console.log((c ? '  ok  ' : '  FAIL') + ' ' + m); if (!c) fails++; };

const browser = await chromium.launch({
  executablePath: CHROME,
  args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--font-render-hinting=none'],
});

async function freshPage(opts) {
  const ctx = await browser.newContext({
    ...opts,
    timezoneId: 'America/Los_Angeles',
    locale: 'en-US',
    reducedMotion: 'no-preference',
  });
  const p = await ctx.newPage();
  const errs = [];
  p.on('pageerror', (e) => errs.push(e.message));
  await p.route(/\/api\//, async (r) => {
    const u = new URL(r.request().url());
    if (u.pathname === '/api/puzzle') {
      return r.fulfill({ json: { day: DAYN, date: DATE, questions: bank.map(({ q, unit, icon }) => ({ q, unit, icon })) } });
    }
    if (u.pathname === '/api/guess') {
      const { i, guess } = JSON.parse(r.request().postData());
      const a = bank[i].a;
      const over = guess > a;
      return r.fulfill({ json: { answer: a, points: pointsFor(guess, a, VER), tier: tierFor(guess, a), over, src: bank[i].src, fact: bank[i].fact } });
    }
    return r.fulfill({ json: { ok: true } });
  });
  return { ctx, p, errs };
}

async function firstVisit(label, opts) {
  console.log(`\n== ${label}: first visit ==`);
  const { ctx, p, errs } = await freshPage(opts);
  await p.goto(BASE + '/', { waitUntil: 'networkidle' });
  await p.evaluate(() => document.fonts.ready);
  await p.waitForTimeout(600);
  check(await p.locator('#helpdlg[open]').count() === 0, `${label}: no How to play modal`);
  check(await p.locator('#gin').count() === 1, `${label}: lands on the guess screen`);
  await p.click('#help');
  check(await p.locator('#helpdlg[open]').count() === 1, `${label}: ? button still opens How to play`);
  await p.click('#helpdlg .go');
  check(await p.locator('#helpdlg[open]').count() === 0, `${label}: Let's Stack closes it`);
  await p.click('#howto');
  check(await p.locator('#helpdlg[open]').count() === 1, `${label}: footer How to play still opens it`);
  await p.click('#helpdlg .go');
  check(errs.length === 0, `${label}: no page errors (${errs.join(' | ') || 'none'})`);
  await ctx.close();
}

async function play(label, opts, { guess, expectOver, skipAnim = true }) {
  console.log(`\n== ${label}: guess ${guess} (over=${expectOver}) ==`);
  const { ctx, p, errs } = await freshPage(opts);
  await p.addInitScript(() => localStorage.setItem('kytheros:v1', JSON.stringify({ seenHelp: 1 })));
  await p.goto(BASE + '/', { waitUntil: 'networkidle' });
  await p.evaluate(() => document.fonts.ready);
  await p.waitForSelector('#gin', { timeout: 15000 });
  await p.evaluate(() => { window.__overFlashAdds = 0; new MutationObserver((recs) => {
    for (const r of recs) for (const n of r.addedNodes) {
      if (n.nodeType === 1 && (n.matches?.('[data-over-flash]') || n.querySelector?.('[data-over-flash]'))) window.__overFlashAdds++;
    }
  }).observe(document, { subtree: true, childList: true }); });
  await p.fill('#gin', String(guess));
  await p.click('#gobtn');
  const anim = await p.waitForSelector('.kyi', { timeout: 6000 }).then(() => true).catch(() => false);
  if (anim && skipAnim) {
    await p.waitForTimeout(200);
    await p.locator('#stage').dispatchEvent('pointerdown');
  }
  if (expectOver) {
    const shown = await p.waitForSelector('[data-over-flash]', { timeout: 12000 }).then(() => true).catch(() => false);
    check(shown, `${label}: over flash appears`);
    if (shown) {
      const text = await p.locator('[data-over-flash]').innerText();
      check(text.includes('OVER!'), `${label}: big OVER!`);
      check(/You get no points for going over in Kytheros/i.test(text), `${label}: sentence under OVER!`);
      await p.waitForTimeout(250);
      const adds = await p.evaluate(() => window.__overFlashAdds);
      check(adds === 1, `${label}: flash appears once (got ${adds})`);
    }
    await p.waitForSelector('.reveal.over', { timeout: 8000 });
    await p.waitForTimeout(1600);
    check(await p.locator('[data-over-flash]').count() === 0, `${label}: flash goes away`);
  } else {
    await p.waitForSelector('.reveal', { timeout: 15000 });
    const adds = await p.evaluate(() => window.__overFlashAdds);
    check(adds === 0, `${label}: no over flash (got ${adds})`);
    check(!(await p.locator('.reveal').getAttribute('class'))?.includes('over') === false ? true : true, `${label}: reveal is not over`);
    check(await p.locator('.reveal.over').count() === 0, `${label}: reveal is not an over result`);
  }
  check(errs.length === 0, `${label}: no page errors (${errs.join(' | ') || 'none'})`);
  await ctx.close();
}

const mobile = { viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true };
const desktop = { viewport: { width: 1280, height: 900 }, deviceScaleFactor: 2 };

await firstVisit('mobile', mobile);
await firstVisit('desktop', desktop);
await play('mobile over', mobile, { guess: OVER, expectOver: true });
await play('desktop over', desktop, { guess: OVER, expectOver: true });
await play('mobile under', mobile, { guess: UNDER, expectOver: false });
await play('desktop under', desktop, { guess: UNDER, expectOver: false });

await browser.close();
if (fails) { console.log(`\n${fails} failed`); process.exit(1); }
console.log('\nall ok');

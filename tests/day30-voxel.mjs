// Smoke-test the Dec 9 main-game set without sending guesses or scores to any server.
// BASE=http://127.0.0.1:4173 CHROME=/path/to/chromium node tests/day30-voxel.mjs
import assert from 'node:assert/strict';
import { mkdirSync, readFileSync } from 'node:fs';
import { chromium } from 'playwright-core';
import { findScene } from '../src/anim/index.js';
import { scoreOf, scoringVersionForDay } from '../src/core.js';

const DAY = 30, date = '2026-12-09', ver = scoringVersionForDay(DAY);
const bank = JSON.parse(readFileSync(new URL('../worker/questions.json', import.meta.url), 'utf8'))[DAY - 1];
const ids = ['nfl-live-ball', 'rockefeller-lights', 'titanic-hindenburg', 'tootsie-licks', 'von-trapp', 'daily-trash'];
const seen = bank.map((q, index) => {
  const scene = findScene(q, { index, date });
  assert(scene && scene.max == null, 'Q' + (index + 1) + ' must animate for any guess');
  return scene.id;
});
assert.deepEqual(seen, ids);
if (process.env.REGISTRY_ONLY) {
  for (const [index, q] of bank.entries()) {
    const mod = await findScene(q, { index, date }).load();
    assert.equal(typeof mod.createScene, 'function');
  }
  console.log('Six distinct Dec 9 voxel scenes registered and importable.');
} else {
  const base = new URL(process.env.BASE || 'http://127.0.0.1:4173');
  const browser = await chromium.launch({ executablePath: process.env.CHROME || '/usr/bin/google-chrome',
    args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  const out = process.env.OUT;
  if (out) mkdirSync(out, { recursive: true });
  const desc = process.env.DESKTOP ? 'desktop' : 'phone';
  const reducedMotion = process.env.REDUCED ? 'reduce' : 'no-preference';
  const ctx = await browser.newContext({ ...(process.env.DESKTOP ? { viewport: { width: 1180, height: 900 } } :
    { viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true, deviceScaleFactor: 2 }), reducedMotion });
  try {
    const fakeAnswers = [23, 92000, 31, 422, 17, 21]; // safe for review captures
    assert(bank.every((q, i) => q.a !== fakeAnswers[i]));
    const qrows = bank.map(({ q, unit, icon }) => ({ q, unit, icon }));
    const page = await ctx.newPage();
    const errors = [];
    page.on('pageerror', e => errors.push(String(e)));
    page.on('console', m => { if (/answer anim (?:skipped|frame failed)/.test(m.text())) errors.push(m.text()); });
    await page.addInitScript(() => {
      // Move the calendar while leaving real animation frames and nested browser timers alone.
      const NativeDate = Date, drift = NativeDate.parse('2026-12-09T20:00:00Z') - NativeDate.now();
      globalThis.Date = class extends NativeDate {
        constructor(...args) { super(...(args.length ? args : [NativeDate.now() + drift])); }
        static now() { return NativeDate.now() + drift; }
      };
      localStorage.setItem('kytheros:v1', '{"seenHelp":1}');
    });
    await page.route('**/*', async route => {
      const req = route.request(), url = new URL(req.url());
      if (url.origin !== base.origin) return route.abort();
      if (url.pathname === '/api/puzzle') return route.fulfill({ json: { day: DAY, date, questions: qrows } });
      if (url.pathname === '/api/guess') {
        const { i, guess } = req.postDataJSON();
        const fakeAnswer = fakeAnswers[i];
        const sc = scoreOf(guess, fakeAnswer, ver);
        return route.fulfill({ json: { answer: fakeAnswer, over: guess > fakeAnswer,
          tier: sc.tier, points: sc.pts, src: 'https://example.com/fake-review-answer', fact: 'Fake review result.', i } });
      }
      if (url.pathname.startsWith('/api/')) return route.fulfill({ json: { ok: true, total: 1, average: 0, counts: [], place: 1 } });
      if (req.method() !== 'GET') return route.abort();
      return route.continue();
    });
    await page.goto(base.href, { waitUntil: 'domcontentloaded' });
    const guesses = process.env.EDGE ? [0, 1, 1, 1, 1, 987654321012345] : [16, 8000, 19, 140, 12, 13];
    for (const [index, guess] of guesses.entries()) {
      const q = index + 1;
      assert.equal(await page.locator('.qtext').textContent(), bank[index].q);
      assert.equal(await page.locator('#stage .kyi').count(), 0, 'Q' + q + ' prior scene cleaned up');
      await page.locator('#gin').fill(String(guess));
      await page.locator('#gobtn').click();
      if (reducedMotion !== 'reduce') {
        await page.locator('#stage.kyi-on .kyi canvas').waitFor({ timeout: 5500, state: 'attached' });
        const mid = out && (q === 1 || q === 6) && !process.env.EDGE;
        if (mid) {
          await page.waitForTimeout(1200);
          await page.screenshot({ path: out + '/' + desc + '-q' + q + '-mid.png' });
        }
        await page.locator('#stage.kyi-held .kyi canvas').waitFor({ timeout: 9000, state: 'attached' });
        assert.equal(await page.locator('.kyi-count b').getAttribute('data-v'), String(guess), 'Q' + q + ' count equals the guess, not the mocked answer');
      }
      await page.locator('.reveal').waitFor({ timeout: 35000 }).catch(async err => {
        const state = await page.evaluate(() => ({
          stage: document.querySelector('#stage')?.className,
          tier: document.querySelector('.tpop')?.className,
          toast: document.querySelector('.toast')?.textContent,
          card: document.querySelector('#card')?.textContent?.slice(0, 120),
        }));
        throw new Error('Q' + q + ' never reached reveal: ' + JSON.stringify({ state, errors }), { cause: err });
      });
      if (reducedMotion === 'reduce') assert.equal(await page.locator('#stage .kyi').count(), 0);
      if (out && !process.env.EDGE && reducedMotion !== 'reduce') {
        await page.screenshot({ path: out + '/' + desc + '-q' + q + '-hold.png' });
      }
      console.log('PASS Q' + q + ': ' + ids[index] + ' (' + desc + ', ' + reducedMotion + ')');
      await page.locator('#next').click();
    }
    await page.locator('#bigt').waitFor();
    assert.equal(await page.locator('#stage .kyi').count(), 0);
    assert.deepEqual(errors, []);
  } finally {
    await ctx.close();
    await browser.close();
  }
}

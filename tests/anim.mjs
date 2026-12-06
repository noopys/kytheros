// Answer-animation check (Daily #12 Q3 Magellan ship). /api/* is mocked IN THE BROWSER only, so nothing is written anywhere.
// Usage: BASE=http://127.0.0.1:4173 node tests/anim.mjs     (or BASE=https://kytheros.app for a no-side-effects live check)
import { chromium } from 'playwright-core';
import fs from 'node:fs';
import { pointsFor, scoreOf, tierFor, scoringVersionForDay } from '../src/core.js';
const BASE = process.env.BASE || 'http://127.0.0.1:4173';
const DAYN = Number(process.env.DAY || 12), DATE = process.env.DATE || '2026-11-21';
const VER = scoringVersionForDay(DAYN);
// the animated question (0-based QI), its start count, and its scene chunk name; defaults = Magellan ship
const QI = Number(process.env.QI ?? 2), FROM = String(process.env.FROM ?? 270), CHUNK = process.env.CHUNK || 'style-ship';
const ANIM_RE = new RegExp(`/${CHUNK}-[^/]*\\.js`);   // the scene chunk (three + voxkit now load on page load for the voxel tower)
const OUT = process.env.OUT || 'shots/anim'; fs.mkdirSync(OUT, { recursive: true });
// result-badge stills (src/anim/badge.js): <BADGE_OUT>/<chunk>-<kind>[-live].png
const BADGE_OUT = process.env.BADGE_OUT || '/workspace/kytheros-anim-library/badge'; fs.mkdirSync(BADGE_OUT, { recursive: true });
// FMT=usd: the scene exports FORMAT (compact exact dollars, e.g. '$14.5B'); otherwise the count is the plain number
const usd = (n) => { n = Math.max(0, Math.round(Number(n) || 0)); if (n < 1e6) return '$' + n.toLocaleString('en-US'); const s = String(n), k = n >= 1e12 ? 12 : n >= 1e9 ? 9 : 6, fr = s.slice(s.length - k).replace(/0+$/, ''); return '$' + Number(s.slice(0, s.length - k)).toLocaleString('en-US') + (fr ? '.' + fr : '') + (k === 12 ? 'T' : k === 9 ? 'B' : 'M'); };
const lab = (n) => process.env.FMT === 'usd' ? usd(n) : String(n);
const expKind = (g, a) => { const t = tierFor(g, a); return t === 'bust' ? 'x' : t === 'diamond' || t === 'platinum' ? 'star' : t === 'gold' || t === 'silver' ? 'check' : null; };   // src/anim/badge.js outcome()
const bank = JSON.parse(fs.readFileSync(new URL('../worker/questions.json', import.meta.url), 'utf8'))[DAYN - 1];
// questions that have a scene in src/anim/index.js (by its text regexes): those may animate too
const REG = fs.readFileSync(new URL('../src/anim/index.js', import.meta.url), 'utf8');
const RES = [...REG.matchAll(/text: \/((?:\\\/|[^/])+)\/([a-z]*)/g)].map((m) => new RegExp(m[1], m[2]));
const ANIMATED = new Set(bank.map((q, i) => RES.some((r) => r.test(q.q)) ? i : -1).filter((i) => i >= 0 && i !== QI));
let fails = 0; const check = (c, m) => { console.log((c ? '  ok  ' : '  FAIL') + ' ' + m); if (!c) fails++; };
const browser = await chromium.launch({ executablePath: process.env.CHROME || '/usr/bin/google-chrome', args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });

async function turn(label, { guesses, reduced = false, tapSkip = false, expectAnim = !reduced }) {
  console.log(`\n== ${label} ==`);
  const ctx = await browser.newContext({ ...(process.env.DESKTOP ? { viewport: { width: 1280, height: 900 } } : { viewport: { width: 390, height: 844 }, deviceScaleFactor: 3, isMobile: true, hasTouch: true }), reducedMotion: reduced ? 'reduce' : 'no-preference', timezoneId: 'America/Los_Angeles' });
  const p = await ctx.newPage(); const errs = [], reqs = [];
  p.on('pageerror', (e) => errs.push('pageerror ' + e.message));
  p.on('console', (m) => { if (m.type() === 'error') errs.push('console ' + m.text()); if (process.env.DEBUG && m.type() === 'warning') console.log('   warn:', m.text()); });
  p.on('request', (r) => reqs.push({ url: r.url(), t: Date.now() }));
  await p.addInitScript(() => localStorage.setItem('kytheros:v1', JSON.stringify({ seenHelp: 1 })));
  await p.route(/\/api\//, async (r) => { const u = new URL(r.request().url());
    if (u.pathname === '/api/puzzle' && process.env.LIVE) return r.continue();   // real, read-only
    if (u.pathname === '/api/puzzle') return r.fulfill({ json: { day: DAYN, date: DATE, questions: bank.map(({ q, unit, icon }) => ({ q, unit, icon })) } });
    if (u.pathname === '/api/guess') { const { i, guess } = JSON.parse(r.request().postData()); const a = bank[i].a; const over = guess > a;
      return r.fulfill({ json: { answer: a, points: pointsFor(guess, a, VER), tier: tierFor(guess, a), over, src: bank[i].src, fact: bank[i].fact } }); }
    if (u.pathname === '/api/today') return r.fulfill({ json: { total: 1, average: 300, counts: [], place: 1, lower: 0, betterThan: 0 } });
    return r.fulfill({ json: { ok: true } }); });
  // record count text + .kyi lifetime from inside the page
  await p.addInitScript(() => { window.__kyiLog = []; new MutationObserver(() => { const k = document.querySelector('.kyi'); const now = performance.now();
    if (k && !window.__kyiT0) window.__kyiT0 = now; if (!k && window.__kyiT0 && !window.__kyiT1) window.__kyiT1 = now;
    const b = document.querySelector('.kyi-count b'); if (b && window.__kyiLog.at(-1) !== b.textContent) window.__kyiLog.push(b.textContent); }).observe(document, { subtree: true, childList: true, characterData: true });
    // result badge: kind + when it first became visible (opacity > 0.5) + its box
    const poll = () => { if (document.querySelector('.kyi') && !window.__kyiSeen) window.__kyiSeen = performance.now(); const e = document.querySelector('.kyi-badge'); if (e) { window.__kyiBadge ||= { kind: e.dataset.kind, pop: 0 };
        const op = Number(e.style.opacity || 0); if (op > 0.5 && !window.__kyiBadge.pop) { window.__kyiBadge.pop = performance.now(); const r = e.parentElement.getBoundingClientRect(); const t = e.style.transform.match(/translate\(([-\d.]+)px, ([-\d.]+)px/); window.__kyiBadge.rect = [r.left + Number(t?.[1] || 0), r.top + Number(t?.[2] || 0), e.offsetWidth, e.offsetHeight].map(Math.round); } }
      requestAnimationFrame(poll); }; requestAnimationFrame(poll); });
  await p.goto(BASE + '/', { waitUntil: 'networkidle' });
  const threeBeforeQ3 = [];
  for (let i = 0; i < 6; i++) {
    await p.waitForSelector('#gin');
    await p.evaluate(() => { window.__kyiT0 = window.__kyiT1 = 0; window.__kyiSeen = 0; window.__kyiLog = []; window.__kyiBadge = null; });
    await p.fill('#gin', String(guesses[i]));
    if (i === QI) await p.evaluate(() => window.scrollTo(0, document.body.scrollHeight));   // like a phone scrolled down to the card
    const t0 = Date.now(); await p.click('#gobtn');
    if (i === QI && expectAnim) {
      const appeared = await p.waitForSelector('.kyi', { timeout: 4000 }).then(() => true).catch(() => false);
      check(appeared, `Q${QI + 1}: animation starts`);
      if (appeared && tapSkip) { await p.waitForTimeout(700); await p.locator('#stage').dispatchEvent('pointerdown'); }
      else if (appeared) { await p.waitForTimeout(1600); await p.screenshot({ path: `${OUT}/${label}-mid.png` });
        const ct = await p.evaluate(() => document.querySelector('.kyi-count')?.getBoundingClientRect().top);
        check(ct >= 0 && ct < 300, `count visible on screen while playing (top ${Math.round(ct)} px)`);
        const want = expKind(guesses[i], bank[i].a);
        if (want) { const ok = await p.waitForFunction(() => window.__kyiBadge?.pop && performance.now() - window.__kyiBadge.pop > 300, null, { timeout: 5000, polling: 'raf' }).then(() => true).catch(() => false);
          check(ok, `Q${QI + 1}: ${want} badge popped`);
          if (ok) await p.screenshot({ scale: 'css', clip: await p.evaluate(() => { const r = document.getElementById('stage').getBoundingClientRect(); return { x: 0, y: Math.max(0, r.top), width: innerWidth, height: Math.min(innerHeight, r.height + 10) }; }), path: `${BADGE_OUT}/${CHUNK}-${label}-${want}${process.env.LIVE ? '-live' : ''}${process.env.DESKTOP ? '-desktop' : ''}.png` }); } }
    }
    await p.waitForSelector('.reveal', { timeout: 15000 });
    const st = await p.evaluate(() => ({ dbg: [window.__kyiT0, window.__kyiSeen, window.__kyiT1].map(Math.round), t: window.__kyiT1 && window.__kyiT0 ? (window.__kyiT1 - window.__kyiT0) / 1000 : 0, log: window.__kyiLog, left: !!document.querySelector('.kyi'), tw: document.getElementById('towerwrap').style.opacity }));
    const you = await p.textContent('.you'); const a = bank[i].a, g = guesses[i];
    const exp = pointsFor(g, a, VER);
    check(you.includes(scoreOf(g, a, VER).name), `Q${i + 1}: normal result (${g} vs ${a} -> ${exp})`);
    check(!st.left && st.tw === '', `Q${i + 1}: stage restored`);
    if (i === QI && expectAnim && !tapSkip) {
      check(st.t > 3.3 && st.t < 4.5, `Q${QI + 1}: anim length ${st.t.toFixed(2)} s ${process.env.DEBUG ? st.dbg : ''}`);
      const bd = await p.evaluate(() => window.__kyiBadge); const want = expKind(g, a);
      check(want ? bd?.kind === want && bd.pop > 0 && bd.rect[0] >= 0 && bd.rect[1] >= -10 && bd.rect[1] < 200 : !bd, `Q${QI + 1}: result badge ${want || 'none'} (got ${bd ? bd.kind + ' at ' + bd.rect : 'none'})`);
      check(st.log[0] === lab(FROM) && st.log.at(-1) === lab(g), `Q${QI + 1}: count ${FROM} -> ${g} (${st.log.length} steps: ${st.log.slice(0, 4).join(',')}...${st.log.at(-1)})`);

      await p.waitForTimeout(900); await p.screenshot({ path: `${OUT}/${label}-reveal.png` });
    } else if (i === QI && tapSkip) { check(st.t > 0 && st.t < 1.5, `Q${QI + 1}: tap skipped after ${st.t.toFixed(2)} s`);
      check(!(await p.evaluate(() => window.__kyiBadge?.pop)), `Q${QI + 1}: no badge after tap-skip`); }
    else if (!ANIMATED.has(i)) check(st.t === 0 && st.log.length === 0, `Q${i + 1}: no animation`);
    console.log(`       turn took ${((Date.now() - t0) / 1000).toFixed(1)} s`);
    await p.waitForTimeout(1200);
    if (i === QI - 1) threeBeforeQ3.push(...reqs.filter((r) => ANIM_RE.test(r.url)));   // prefetch starts when Q3 is shown
    await p.click('#next');
  }
  check(threeBeforeQ3.length === 0, 'scene chunk not loaded before Q3');
  const animReqs = reqs.filter((r) => ANIM_RE.test(r.url)).map((r) => r.url.split('/').pop());
  check(reduced ? animReqs.length === 0 : animReqs.length === 1, `anim chunks fetched: ${animReqs.join(', ') || 'none'}`);
  await p.waitForSelector('#bigt', { timeout: 15000 }).catch(() => {});
  check(errs.length === 0, 'no console errors' + (errs.length ? ': ' + errs.join(' | ') : ''));
  await ctx.close();
}
// guesses: 1 everywhere except the animated question (QI); MAX = the scene's registry max (skip above it), if any
const G = (x) => Array.from({ length: 6 }, (_, k) => k === QI ? x : 1), A = bank[QI].a, MAX = process.env.MAX ? Number(process.env.MAX) : null;
await turn('scoring', { guesses: [400, 40, 12, 70, 15, 200].map((x, k) => k === QI ? Math.max(1, Math.round(A * 0.66)) : x) });
if (!process.env.QUICK || process.env.BADGES) {
  await turn('over', { guesses: G(A + Math.max(2, Math.round(A * 0.4))) });
  await turn('exact', { guesses: G(A) });
}
if (!process.env.QUICK) {
  await turn('close', { guesses: G(Math.max(1, Math.ceil(A * 0.92))) });

  await turn('tiny', { guesses: G(0) });
  if (MAX != null) await turn('abovemax', { guesses: G(MAX + 30), expectAnim: false });
  await turn('tapskip', { guesses: G(Math.max(1, Math.round(A / 2))), tapSkip: true });
  await turn('reduced', { guesses: G(1), reduced: true });
}
await browser.close();
console.log(fails ? `\n${fails} FAIL` : '\nall ok'); process.exit(fails ? 1 : 0);

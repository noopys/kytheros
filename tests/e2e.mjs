// End-to-end: plays today's Kytheros on mobile + desktop, checks scoring, reveal, crumble, results, share text,
// cross-promo, SEO routes. Usage: BASE=https://kytheros.madeofgame.workers.dev node tests/e2e.mjs
import { chromium, devices } from 'playwright-core';
import fs from 'node:fs';
const BASE = process.env.BASE || 'http://127.0.0.1:8787';
const CHROME = process.env.CHROME || '/usr/bin/google-chrome';
const OUT = process.env.OUT || 'marketing';
fs.mkdirSync(OUT, { recursive: true });
let fails = 0; const check = (c, m) => { console.log((c ? '  ok  ' : '  FAIL') + ' ' + m); if (!c) fails++; };
const post = (p, b) => fetch(BASE + p, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(b) }).then(r => r.json());

async function run(label, ctxOpts, plan, tag) {
  console.log(`\n== ${label} ==`);
  const browser = await chromium.launch({ executablePath: CHROME, args: ['--font-render-hinting=none'] });
  const ctx = await browser.newContext({ ...ctxOpts, timezoneId: 'America/Los_Angeles', locale: 'en-US', permissions: ['clipboard-read', 'clipboard-write'] });
  const page = await ctx.newPage(); const errs = []; page.on('pageerror', e => errs.push(e.message));
  await page.goto(BASE + '/?ref=e2etest', { waitUntil: 'networkidle' });
  const landed = await page.evaluate(() => {
    const s = JSON.parse(localStorage.getItem('kytheros:v1') || '{}');
    return { source: s.attribution?.source, href: location.href, search: location.search };
  });
  check(landed.source === 'e2etest', 'first-touch source stored from ?ref=');
  check(!/[?&](ref|utm_source|s)=/.test(landed.search) && !/[?&](ref|utm_source|s)=/.test(new URL(landed.href).search), 'tracking params stripped from address bar');
  const day = await page.evaluate(() => Number(document.querySelector('#sub').textContent.match(/#(\d+)/)[1]));
  check(await page.locator('#helpdlg[open]').count() === 0, 'help dialog does not auto-open on first visit');
  check(await page.locator('#gin').count() === 1, 'first visit lands on the guess screen');
  const answers = [];
  for (let i = 0; i < 6; i++) {
    await page.waitForSelector('#gin');
    check((await page.textContent('.qhead')).includes(`Q${i + 1}`), `shows Q${i + 1} of 6`);
    if (i === 3) await page.screenshot({ path: `${OUT}/${tag}-question.png` });
    const g = plan(i);
    await page.fill('#gin', String(g)); await page.click('#gobtn');
    await page.waitForSelector('.reveal');
    const ans = Number((await page.textContent('.ans b')).replace(/,/g, ''));
    answers.push(ans);
    const expected = g > ans ? 0 : g === ans ? 150 : Math.round(100 * g / ans);
    const you = await page.textContent('.you');
    check(g > ans ? you.includes('over') : you.includes('+' + expected), `Q${i + 1}: guess ${g} vs ${ans} -> ${expected}`);
    check((await page.getAttribute('.src', 'href')).startsWith('https://'), `Q${i + 1}: source link`);
    check((await page.textContent('.fact')).length > 20, `Q${i + 1}: fun fact`);
    if (g > ans) { await page.waitForTimeout(500); await page.screenshot({ path: `${OUT}/${tag}-crumble.png` }); }
    await page.waitForTimeout(1600);
    if (i === 2) await page.screenshot({ path: `${OUT}/${tag}-reveal.png` });
    await page.click('#next');
  }
  await page.waitForFunction(() => / of [0-9,]+ today|first player/.test(document.querySelector('.place')?.textContent || ''), null, { timeout: 15000 });
  await page.waitForTimeout(900);
  const total = Number(await page.textContent('#bigt'));
  const exp = plan.guesses.reduce((a, g, i) => a + (g > answers[i] ? 0 : g === answers[i] ? 150 : Math.round(100 * g / answers[i])), 0);
  check(total === exp, `total ${total} == expected ${exp}`);
  check(await page.locator('.curve svg').count() === 1, 'distribution curve rendered');
  check(/ of /.test(await page.textContent('.place')) || /first/.test(await page.textContent('.place')), 'shows X of N today: ' + (await page.textContent('.place')).trim());
  await page.click('#share'); await page.waitForTimeout(300);
  const clip = await page.evaluate(() => navigator.clipboard.readText()).catch(() => '');
  const shareLine = (clip.split('\n')[3] || '').trim();
  check(clip.includes(`KYTHEROS #${day}`) && clip.includes(`Total ${total}/900`) && clip.split('\n').length === 4 && clip.split('\n')[1].split(' · ').length === 6 && (/\/s\/[2-9A-HJ-NP-Z]{5,6}$/.test(shareLine) || /\/r\/share$/.test(shareLine)), 'share text copied (emoji scores + total + short link)');
  console.log(clip.split('\n').map(l => '      | ' + l).join('\n'));
  check(await page.getAttribute('.promo', 'href') === 'https://paxle.kytheros.app/?utm_source=kytheros', 'cross-promo links to Paxle with utm_source');
  // Custom gloat pop-up (~2 s after the finish) while gloats are open; closing it must leave the results untouched.
  const gst = await fetch(BASE + '/api/gloat/status').then((r) => r.json()).catch(() => null);
  if (gst && gst.open === true) {
    const resSig = () => page.evaluate(() => [document.querySelector('#bigt')?.textContent, document.querySelector('.place')?.textContent, !!document.querySelector('.curve svg'), !!document.querySelector('#share')].join('|'));
    const resHtml = await resSig();
    const shown = await page.waitForSelector('#share-nudge.on', { timeout: 6000 }).then(() => true, () => false);
    check(shown, `gloat pop-up appears after the finish (${gst.count}/${gst.cap} gloats made)`);
    if (shown) {
      check(await page.textContent('#sn-title') === 'Create a share link. When your friend loses to you, they’ll get your custom voxel gloat animation.' && await page.textContent('#sn-share') === 'Share' && await page.locator('.sn-body').count() === 0, 'gloat pop-up copy');
      await page.click('#share-nudge .sn-x'); await page.waitForSelector('#share-nudge', { state: 'detached', timeout: 3000 });
      check(await resSig() === resHtml && await page.isVisible('#share'), 'X closes the gloat pop-up; results untouched');
      check(await page.locator('#gloat-reopen').count() === 1, 'Gloat button appears after closing the pop-up');
      await page.click('#gloat-reopen');
      const reopened = await page.waitForSelector('#share-nudge.on', { timeout: 4000 }).then(() => true, () => false);
      check(reopened, 'Gloat button reopens the pop-up');
      if (reopened) {
        await page.click('#share-nudge .sn-x'); await page.waitForSelector('#share-nudge', { state: 'detached', timeout: 3000 });
        check(await page.locator('#gloat-reopen').count() === 1, 'Gloat button returns after closing again');
      }
    }
  } else { await page.waitForTimeout(3000); check(await page.locator('#share-nudge').count() === 0, 'no gloat pop-up while gloats are closed'); }
  await page.evaluate(() => window.scrollTo(0, 0)); await page.waitForTimeout(400);
  await page.screenshot({ path: `${OUT}/${tag}-results.png` });
  await page.screenshot({ path: `${OUT}/${tag}-results-full.png`, fullPage: true });
  // persistence
  await page.reload({ waitUntil: 'networkidle' }); await page.waitForSelector('.res');
  check(Number(await page.textContent('#bigt')) === total, 'reload restores finished results (total)'); /* the tower was replaced by the answer-scene score box in 98e17df: no .block elements any more */
  check(errs.length === 0, 'no page errors ' + errs.join(' | '));
  const sw = await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth + 1);
  check(sw, 'no horizontal overflow');
  await browser.close();
  return { day, answers };
}

const mobilePlan = Object.assign((i) => mobilePlan.guesses[i], { guesses: [] });
const desktopPlan = Object.assign((i) => desktopPlan.guesses[i], { guesses: [] });
// Learn today's answers via the API (no score is recorded by /api/guess), then plan: mostly under, one over.
const day = Number(process.env.DAY) || await (async () => { const b = await chromium.launch({ executablePath: CHROME }); const p = await (await b.newContext({ timezoneId: 'America/Los_Angeles' })).newPage(); await p.goto('about:blank'); const d = await p.evaluate(() => { const n = new Date(); return Math.floor((Date.UTC(n.getFullYear(), n.getMonth(), n.getDate()) - Date.UTC(2026, 10, 11)) / 864e5) + 1; }); await b.close(); return d; })();
const ans = []; for (let i = 0; i < 6; i++) ans.push((await post('/api/guess', { day, i, guess: 0 })).answer);
console.log('day', day, 'answers', ans.join(', '));
mobilePlan.guesses = ans.map((a, i) => i === 4 ? a + Math.max(1, Math.round(a * 0.1)) : Math.max(1, Math.floor(a * [0.91, 0.82, 0.67, 1, 0, 0.72][i])));
desktopPlan.guesses = ans.map((a, i) => Math.max(1, Math.floor(a * [0.6, 0.95, 0.5, 0.88, 0.75, 0.4][i])));
await run('mobile (iPhone 13)', { ...devices['iPhone 13'] }, mobilePlan, 'mobile');
await run('desktop', { viewport: { width: 1280, height: 900 } }, desktopPlan, 'desktop');

console.log('\n== routes ==');
for (const [p, want] of [['/about', 'How to play'], ['/robots.txt', 'Sitemap:'], ['/sitemap.xml', '<urlset'], ['/og.png', null]]) {
  const r = await fetch(BASE + p); const t = want ? await r.text() : '';
  check(r.ok && (!want || t.includes(want)), `${p} ${r.status}`);
}
const r = await fetch(BASE + '/r/e2etest', { redirect: 'manual' }); check(r.status === 302 && r.headers.get('location').includes('ref=e2etest'), '/r/<channel> redirects');
const unknownS = await fetch(BASE + '/s/ZZZZZZ', { redirect: 'manual' });
check(unknownS.status === 302 && !/ref=/.test(unknownS.headers.get('location') || ''), 'unknown /s/<code> redirects home');
check((await fetch(BASE + '/api/sources')).status === 401, '/api/sources requires key');
check((await fetch(BASE + '/api/share', { method: 'POST', headers: { 'content-type': 'application/json' }, body: '{}' })).status === 400, '/api/share validates body');
const html = await (await fetch(BASE + '/')).text();
check(html.includes('og:image') && html.includes('application/ld+json'), 'index has OG + JSON-LD');
check(/<h1[^>]*>Kytheros<\/h1>/.test(html) && html.includes('href="/how-to-play"'), 'index has crawlable H1 + how-to-play link');
const how = await (await fetch(BASE + '/how-to-play')).text();
check(how.includes('<h1>How to play Kytheros</h1>'), 'how-to-play H1 is descriptive');
const priv = await (await fetch(BASE + '/privacy')).text();
check(priv.includes('name="description" content="Privacy policy for Kytheros') && !priv.includes('for Kytheros for Kytheros'), 'privacy meta description is clean');
console.log(fails ? `\n${fails} FAILED` : '\nALL PASSED'); process.exit(fails ? 1 : 0);

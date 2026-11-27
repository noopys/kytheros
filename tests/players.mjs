// /players page + footer link checks. /api is not written to. Usage: BASE=https://kytheros.app SUFFIX=-live node tests/players.mjs
import { chromium } from 'playwright-core';
import fs from 'node:fs';
const BASE = process.env.BASE || 'http://127.0.0.1:4173', TAG = process.env.TAG || 'after', SUF = process.env.SUFFIX || '';
const OUT = process.env.OUT || '/workspace/kytheros-anim-library/players'; fs.mkdirSync(OUT, { recursive: true });
let fails = 0; const check = (c, m) => { console.log((c ? '  ok  ' : '  FAIL') + ' ' + m); if (!c) fails++; };
const UA = { headers: { 'user-agent': 'Mozilla/5.0 KytherosPlayersTest' } };

const browser = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });

{ console.log('== footer: no Daily Dash or Players links ==');
  for (const path of ['/', '/dash']) {
    const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true, timezoneId: 'America/Los_Angeles' });
    const p = await ctx.newPage();
    await p.addInitScript(() => { localStorage.setItem('kytheros:v1', JSON.stringify({ seenHelp: 1, playerId: 'playerpage-test-000000' })); });
    await p.route(/\/api\//, (r) => {
      const u = new URL(r.request().url());
      if (u.pathname === '/api/players') return r.continue();
      if (u.pathname === '/api/dash') return r.fulfill({ json: { state: 'none' } });
      if (u.pathname === '/api/puzzle') return r.fulfill({ json: { day: 1, questions: [] } });
      return r.fulfill({ json: { ok: true } });
    });
    await p.goto(BASE + path, { waitUntil: 'networkidle' });
    await p.waitForTimeout(600);
    const hrefs = await p.evaluate(() => [...document.querySelectorAll('footer a, .foot a, .links a')].map((a) => ({ href: a.getAttribute('href') || '', text: (a.textContent || '').trim() })));
    const bad = hrefs.filter((a) => /\/dash\/?$/.test(a.href) || /\/players\/?$/.test(a.href) || /daily dash/i.test(a.text) || /^players$/i.test(a.text));
    check(!bad.length, `${path} footer has no Daily Dash or Players link (${JSON.stringify(bad)})`);
    await ctx.close();
  }
}

{ console.log('== /players ==');
  const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true, timezoneId: 'America/Los_Angeles' });
  const p = await ctx.newPage();
  const res = await p.goto(BASE + '/players', { waitUntil: 'networkidle' });
  check(res && res.ok(), '/players HTTP ' + (res && res.status()));
  const robots = (res && res.headers()['x-robots-tag'] || '').toLowerCase();
  check(/noindex/.test(robots), 'X-Robots-Tag noindex');
  const meta = await p.locator('meta[name="robots"]').getAttribute('content');
  check(/noindex/i.test(meta || ''), 'meta robots noindex');
  const body = await p.locator('body').innerText();
  check(/Paxle/i.test(body) && /Kytheros/i.test(body), 'visible Paxle + Kytheros totals');
  const titles = await p.locator('h2').allTextContents();
  check(titles.includes('Players per day') && titles.includes('Share-link plays') && titles.includes('Dash sign-ups') && titles.includes('Kytheros new vs returning') && titles.includes('Referrals, last 7 days') && titles.includes('Day-1 return'), 'four charts + referrals + day-1 titles: ' + JSON.stringify(titles));
  check(await p.locator('svg').count() === 6, 'exactly 6 charts (4 + 2 Paxle)');
  check(await p.locator('table.refs').count() === 4, 'referrals, day-1, Paxle and Paxle-areas tables');
  const heads = await p.locator('table.refs:not(.retain)').first().locator('thead th').allTextContents();
  check(heads.map((s) => s.trim()).join('|') === 'Source|Kytheros|Paxle|Total', 'table columns: ' + JSON.stringify(heads));
  const tableRows = await p.locator('table.refs:not(.retain)').first().locator('tbody tr').evaluateAll((trs) => trs.map((tr) => [...tr.children].map((td) => td.textContent.trim())));
  const kyHtml = tableRows.find((r) => r[0] === 'kytheros');
  const moHtml = tableRows.find((r) => r[0] === 'paxle');
  check(!kyHtml || kyHtml[1] === 'n/a', 'table kytheros row shows n/a in Kytheros: ' + JSON.stringify(kyHtml));
  check(!moHtml || moHtml[2] === 'n/a', 'table paxle row shows n/a in Paxle: ' + JSON.stringify(moHtml));
  const i1 = titles.indexOf('Day-1 return');
  check(i1 >= 0 && titles.slice(i1 + 1).every((t) => /^Paxle/.test(t)), 'day-1 is the last Kytheros section, then Paxle: ' + JSON.stringify(titles.slice(i1)));
  check(['Paxle visitors, new vs returning', 'Paxle finishers, new vs returning', 'Paxle', 'Paxle finishers by area, today'].every((t) => titles.includes(t)), 'Paxle section titles');
  const pxRows = await p.locator('table.refs').nth(2).locator('tbody tr').evaluateAll((trs) => trs.map((tr) => [...tr.children].map((td) => td.textContent.trim())));
  check(pxRows.length === 8 && pxRows.every((r) => r.length === 3 && /^\d+$/.test(r[1]) && /^(\d+|—)$/.test(r[2])), 'Paxle table: 8 rows of today/all-time numbers: ' + JSON.stringify(pxRows));
  const retainText = await p.locator('section.chart', { has: p.locator('table.retain') }).innerText();
  check(/Target 10%/.test(retainText), 'day-1 section notes the 10% target: ' + retainText.replace(/\s+/g, ' '));
  const retainRows = await p.locator('table.retain tbody tr').evaluateAll((trs) => trs.map((tr) => [...tr.children].map((td) => td.textContent.trim())));
  check(retainRows.length === 3, 'three day-1 rows: ' + JSON.stringify(retainRows));
  check(retainRows.every((r) => r.length >= 2 && (/→/.test(r[0]) || /->/.test(r[0])) && (r.includes('no data') || /^\d+\/\d+$/.test(r[1]))), 'each row is a day pair with x/y or no data: ' + JSON.stringify(retainRows));
  check(!(await p.locator('a[href="/dash"], a[href="/players"], footer, .foot').count()), 'page has no site footer or self/dash links');
  const n = await p.locator('.tot .n').allTextContents();
  check(n.length >= 2 && n.every((s) => /^(—|\d+)$/.test(s.trim())), 'totals are visible numbers: ' + JSON.stringify(n));
  await p.screenshot({ path: `${OUT}/${TAG}-players-phone${SUF}.png`, fullPage: true });
  await ctx.close();
}

{ console.log('== sitemap / robots ==');
  const robotsTxt = await fetch(BASE + '/robots.txt', UA).then((r) => r.text());
  const sitemap = await fetch(BASE + '/sitemap.xml', UA).then((r) => r.text());
  check(/Disallow:\s*\/players/.test(robotsTxt), 'robots.txt Disallow /players');
  check(!/\/players/.test(sitemap), 'sitemap does not list /players');
}

{ console.log('== /api/players aggregates only ==');
  const r = await fetch(BASE + '/api/players', UA);
  const j = await r.json();
  const hdr = r.headers.get('x-robots-tag') || '';
  check(r.ok && /noindex/i.test(hdr), '/api/players ok + noindex');
  check(j.days && j.totals && j.players && j.shares && j.dash && j.cohort && j.weekSources && j.day1Retention, 'payload has days, totals, players, shares, dash, cohort, weekSources, day1Retention');
  check(j.paxle && j.paxle.today && j.paxle.all && Array.isArray(j.paxle.topAreas) && j.paxle.visitors.new.length === j.paxle.days.length, 'payload has Paxle detail (aggregates only)');
  check(j.weekSources.start && j.weekSources.end === j.today && Array.isArray(j.weekSources.rows), 'weekSources has start, end=today, rows');
  const srcOk = (j.weekSources.rows || []).every((r) => {
    if (!r || typeof r.source !== 'string') return false;
    const kyOk = r.source === 'kytheros' ? r.kytheros == null : Number.isFinite(r.kytheros);
    const moOk = r.source === 'paxle' ? r.paxle == null : Number.isFinite(r.paxle);
    return kyOk && moOk && r.total === (r.kytheros || 0) + (r.paxle || 0);
  });
  check(srcOk, 'weekSources rows are source + counts (self-referral n/a), no PII');
  const kyRow = (j.weekSources.rows || []).find((r) => r.source === 'kytheros');
  const moRow = (j.weekSources.rows || []).find((r) => r.source === 'paxle');
  check(!kyRow || kyRow.kytheros == null, 'API kytheros row has null Kytheros count');
  check(!moRow || moRow.paxle == null, 'API paxle row has null Paxle count');
  const blob = JSON.stringify(j);
  check(!/"phone"/.test(blob) && !/"player_id"/.test(blob) && !/"name"/.test(blob) && !/"uid"/.test(blob), 'no PII or uid keys in payload');
  check(Array.isArray(j.cohort.new) && Array.isArray(j.cohort.returning) && j.cohort.new.length === j.cohort.days.length && j.cohort.returning.length === j.cohort.days.length && j.cohort.days[0] >= '2026-11-21' && j.cohort.days.at(-1) === j.days.at(-1), 'cohort series match cohort days (from 2026-11-21)');
  check(Array.isArray(j.day1Retention) && j.day1Retention.length === 3, 'day1Retention has 3 pairs');
  const d1ok = j.day1Retention.every((r, i) => {
    if (!r || typeof r.label !== 'string' || typeof r.from !== 'string' || typeof r.to !== 'string') return false;
    if (i === 0 && r.to !== j.today) return false;
    if (r.noData) return r.first == null && r.returned == null && r.pct == null;
    if (!Number.isInteger(r.first) || !Number.isInteger(r.returned) || r.first < 0 || r.returned < 0 || r.returned > r.first) return false;
    if (r.first === 0) return r.pct == null;
    return Number.isInteger(r.pct) && r.pct >= 0 && r.pct <= 100;
  });
  check(d1ok, 'day1Retention rows are aggregates only: ' + JSON.stringify(j.day1Retention));
  check(!j.cohort.rows && !j.day1Retention.some((r) => r.uid || r.player_id), 'cohort rows and uids are not in the payload');
}

await browser.close();
console.log(fails ? `\n${fails} FAILED` : '\nall ok');
process.exit(fails ? 1 : 0);

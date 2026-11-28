// Renders the archive mockups from the REAL built game (/tmp/ky-mock-dist) + src/archive.css + src/archive-ui.js at 390x844.
import { chromium } from '/workspace/ky-archive/node_modules/playwright-core/index.mjs';
import http from 'node:http'; import fs from 'node:fs'; import path from 'node:path';
import { unlockLineHtml, tabsHtml, archiveListHtml, archiveResultsHtml, UNLOCKED_TOAST } from '/workspace/ky-archive/src/archive-ui.js';
const DIST = '/tmp/ky-mock-dist', OUT = '/workspace/kytheros-archive-mocks';
const bank = JSON.parse(fs.readFileSync('/workspace/ky-archive/worker/questions.json', 'utf8'));
const types = { '.js': 'text/javascript', '.css': 'text/css', '.html': 'text/html', '.woff2': 'font/woff2', '.woff': 'font/woff', '.png': 'image/png', '.svg': 'image/svg+xml' };
const srv = http.createServer((q, r) => { let p = path.join(DIST, decodeURIComponent(q.url.split('?')[0])); if (!fs.existsSync(p) || fs.statSync(p).isDirectory()) p = path.join(DIST, 'index.html'); r.setHeader('content-type', types[path.extname(p)] || 'application/octet-stream'); fs.createReadStream(p).pipe(r); }).listen(4599);
const css = fs.readFileSync('/workspace/ky-archive/src/archive.css', 'utf8');
const DAYN = 17, DATE = '2026-11-26', b = bank[DAYN - 1];
const guesses = b.map((x, i) => i === 3 ? Math.round(x.a * 1.4) : Math.round(x.a * [0.9, 0.7, 0.95, 1, 0.8, 0.85][i]));
const results = b.map((x, i) => { const g = guesses[i]; const over = g > x.a; return { guess: g, answer: x.a, points: over ? 0 : g === x.a ? 150 : Math.round(100 * g / x.a), over, src: x.src, fact: x.fact }; });
const total = results.reduce((a, r) => a + r.points, 0);
const counts = [[180, 3], [260, 6], [330, 11], [390, 19], [450, 27], [500, 31], [545, 22], [590, 14], [640, 8], [700, 4], [760, 2]].map(([score, n]) => ({ score, n }));
const rank = { place: 41, total: 147, avg: 481, average: 481.3, counts, betterThan: 72, lower: 106, enough: true, area: null, areaPlace: null, areaTotal: null };
function curveSvg(mine, label) {
  const W = 320, H = 120, pl = 12, pr = 12, pt = 26, pb = 26, pw = W - pl - pr, ph = H - pt - pb, base = pt + ph, mx = Math.max(...counts.map(c => c.n));
  const lo = 140, hi = 800, xAt = v => pl + pw * (v - lo) / (hi - lo);
  const pts = [{ x: xAt(lo), y: base }, ...counts.map(c => ({ x: xAt(c.score), y: pt + ph * (1 - c.n / mx) })), { x: xAt(hi), y: base }];
  let d = `M ${pts[0].x} ${base}`; for (let i = 0; i < pts.length - 1; i++) { const a = pts[i], q = pts[i + 1], cx = (a.x + q.x) / 2; d += ` C ${cx} ${a.y}, ${cx} ${q.y}, ${q.x} ${q.y}`; } d += ` L ${xAt(hi)} ${base} Z`;
  const x = xAt(mine), ax = xAt(rank.average);
  return `<div class="curve"><svg viewBox="0 0 ${W} ${H}"><line x1="${pl}" x2="${W - pr}" y1="${base}" y2="${base}" stroke="#3a4378" stroke-width="1.5"/><defs><linearGradient id="cfill" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#ffc21a" stop-opacity=".42"/><stop offset="1" stop-color="#ffc21a" stop-opacity=".04"/></linearGradient></defs><path d="${d}" fill="url(#cfill)" stroke="#ffd95e" stroke-width="2"/>
  <line x1="${ax}" x2="${ax}" y1="${pt - 4}" y2="${base}" stroke="#9aa3d6" stroke-width="1.2" stroke-dasharray="4 3"/><text x="${ax}" y="${H - 6}" text-anchor="middle" fill="#9aa3d6" font-size="11" font-weight="700" font-family="VT323,monospace">avg 481</text>
  <line x1="${x}" x2="${x}" y1="${pt + 6}" y2="${base}" stroke="#ffc21a" stroke-width="2"/><circle cx="${x}" cy="${pt + 6}" r="4" fill="#ffc21a"/><text x="${x}" y="${pt - 2}" text-anchor="middle" fill="#ffc21a" font-size="13" font-weight="700" font-family="VT323,monospace">${label}</text></svg></div>`;
}
const GL = ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'];
const browser = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: GL });
async function open(name, fn, { tower = true } = {}) {
  const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, timezoneId: 'America/Los_Angeles', isMobile: true, hasTouch: true });
  const p = await ctx.newPage();
  await p.addInitScript(([st]) => localStorage.setItem('kytheros:v1', JSON.stringify(st)), [{ seenHelp: 1, playerId: 'mock-player-0000000000', days: { [DAYN]: { results, done: true, rank, shareUrl: 'https://kytheros.app/s/TEST22' } } }]);
  await p.route(/\/api\//, (r) => { const u = new URL(r.request().url());
    if (u.pathname === '/api/puzzle') return r.fulfill({ json: { day: DAYN, date: DATE, questions: b.map(({ q, unit, icon }) => ({ q, unit, icon })) } });
    if (u.pathname === '/api/today') return r.fulfill({ json: { ...rank, total: rank.total } });
    return r.fulfill({ json: { ok: true, url: 'https://kytheros.app/s/TEST22' } }); });
  await p.addInitScript(() => { Date.now = ((n) => () => n)(Date.parse('2026-11-26T20:30:00-07:00')); });
  await p.goto(`http://127.0.0.1:4599/`, { waitUntil: 'networkidle' });
  await p.waitForSelector('#share'); await p.waitForFunction(() => document.querySelectorAll('.vx').length >= 3, null, { timeout: 12000 }).catch(() => {});
  await p.addStyleTag({ content: css }); await p.waitForTimeout(1500);
  await p.evaluate(() => { document.querySelectorAll('.dashsign, .dashpromo, [class*=dash]').forEach(e => e.closest('.res') && e.remove?.()); });
  await fn(p); await p.waitForTimeout(500);
  await p.screenshot({ path: `${OUT}/${name}.png` }); await ctx.close(); console.log('wrote', name);
}
const setShare = (state) => (p) => p.evaluate(([html]) => {
  const s = document.querySelector('#share'); const lab = [...s.querySelectorAll('*')].find(e => /SHARE/i.test(e.textContent) && !e.children.length); (lab || s).textContent = 'SHARE';
  s.insertAdjacentHTML('afterend', html);
  document.querySelector('.res').scrollIntoView({ block: 'end' });
}, [unlockLineHtml(state)]);
await open('1-end-of-game-share', setShare('locked'));
await open('2-pending-waiting-for-friend', async (p) => { await setShare('pending')(p); });
await open('3-unlocked-toast-and-archive-tab', async (p) => {
  await p.evaluate(([tabs, toast]) => { document.querySelector('#sub').insertAdjacentHTML('afterend', tabs); const t = document.createElement('div'); t.className = 'toast unlock'; t.innerHTML = `${toast}<small>Find it in the new Archive tab</small>`; document.body.appendChild(t); window.scrollTo(0, 0); }, [tabsHtml('today'), UNLOCKED_TOAST]);
});
const days = []; for (let d = DAYN - 1; d >= 1; d--) { const dd = new Date(Date.UTC(2026, 10, 11 + d - 1 - (d >= 3 ? 1 : 0))).toISOString().slice(0, 10); days.push({ day: d, date: dd, score: [16, 15, 13, 12, 10, 9, 5, 4, 2].includes(d) ? [622, 548, 487, 701, 455, 590, 512, 433, 670][[16, 15, 13, 12, 10, 9, 5, 4, 2].indexOf(d)] : null }); }
await open('4-archive-list', async (p) => {
  await p.evaluate(([tabs, list]) => { document.querySelector('#stage').remove(); document.querySelector('#sub').textContent = 'Archive'; document.querySelector('#sub').insertAdjacentHTML('afterend', tabs); document.querySelector('#card').innerHTML = list; document.querySelector('.foot')?.remove(); window.scrollTo(0, 0); }, [tabsHtml('archive'), archiveListHtml(days.slice(0, 9))]);
});
await open('5-archive-results-top-percent', async (p) => {
  await p.evaluate(([tabs, html]) => { document.querySelector('#sub').textContent = 'Archive · Daily #12'; document.querySelector('#sub').insertAdjacentHTML('afterend', tabs); document.querySelector('#card').innerHTML = html; window.scrollTo(0, 0); },
    [tabsHtml('archive'), archiveResultsHtml({ day: 12, date: '2026-11-21', total, stats: { total: 147, betterThan: 82, lower: 120, enough: true, place: 28 }, curve: curveSvg(total, "You'd be top 18%") })]);
});
await browser.close(); srv.close();

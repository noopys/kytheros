import { chromium } from 'playwright-core'; import fs from 'fs';
export const day = JSON.parse(fs.readFileSync('/tmp/ky-n22q2/worker/questions.json', 'utf8'))[12];
export const mockAns = [100, 140, 90, 500, 7, 300];   // Q2 faked as 140 (NOT the real answer)
export const FACT = 'The voyage took 66 days, and one baby, named Oceanus, was born at sea.';
export async function open(url, { lite = false } = {}) {
  const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  const p = await b.newPage({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 3, isMobile: true, hasTouch: true, timezoneId: 'America/Los_Angeles' });
  const errs = []; p.on('pageerror', e => { errs.push(e.message); console.log('pageerror', e.message); }); p.on('console', m => { if (/error|warn/i.test(m.type())) { errs.push(m.text()); console.log('console', m.type(), m.text()); } });
  await p.addInitScript(() => { if (!localStorage.getItem('kytheros:v1')) localStorage.setItem('kytheros:v1', JSON.stringify({ seenHelp: 1 })); });
  await p.route(/\/api\//, async (r) => { const u = new URL(r.request().url());
    if (u.pathname === '/api/puzzle') return r.fulfill({ json: { day: 13, date: '2026-11-22', questions: day.map(({ q, unit, icon }) => ({ q, unit, icon })) } });
    if (u.pathname === '/api/guess') { const { i, guess } = JSON.parse(r.request().postData()); const a = mockAns[i]; const over = guess > a;
      return r.fulfill({ json: { answer: a, points: over ? 0 : guess === a ? 150 : Math.round(guess / a * 100), over, src: day[i].src, fact: i === 1 ? FACT : day[i].fact } }); }
    if (u.pathname === '/api/today') return r.fulfill({ json: { total: 1, average: 300, counts: [], place: 1, lower: 0, betterThan: 0 } });
    return r.fulfill({ json: { ok: true } }); });
  return { b, p, errs };
}

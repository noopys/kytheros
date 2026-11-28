import { chromium } from 'playwright-core';
export const FAKE = Number(process.env.FAKE || 1901);
export const QS = [
 {q:'How many keys does a standard modern piano have?',unit:'keys',icon:'music',a:88,src:'https://en.wikipedia.org/wiki/Piano',fact:'Mock.'},
 {q:'In what year did Thomas Edison file the patent for his practical carbon-filament light bulb?',unit:'',icon:'bulb',a:FAKE,src:'https://en.wikipedia.org/wiki/Thomas_Edison',fact:'Mock fact for this capture (the answer shown here is fake).'},
 {q:'How many bones are in the typical adult human body?',unit:'bones',icon:'bone',a:206,src:'x',fact:'Mock.'}];
export async function open({ lite = false, errs = [] } = {}) {
  const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  const p = await b.newPage({ viewport: { width: 390, height: 844 }, deviceScaleFactor: Number(process.env.DSF||3), isMobile: !!process.env.LITE, hasTouch: !!process.env.LITE });
  p.on('pageerror', e => { errs.push('pageerror ' + e.message); console.log('pageerror', e.message); }); p.on('console', m => { if (/error|warn/i.test(m.type())) { errs.push('console ' + m.text()); console.log('console', m.text()); } });
  await p.addInitScript(() => { localStorage.setItem('kytheros:v1', JSON.stringify({ seenHelp: 1 })); });
  await p.route(/\/api\//, async (r) => { const u = new URL(r.request().url());
    if (u.pathname === '/api/puzzle') return r.fulfill({ json: { day: 16, date: '2026-11-25', questions: QS.map(({ q, unit, icon }) => ({ q, unit, icon })) } });
    if (u.pathname === '/api/guess') { const { i, guess } = JSON.parse(r.request().postData()); const a = QS[i].a; const over = guess > a;
      return r.fulfill({ json: { answer: a, points: over ? 0 : guess === a ? 150 : Math.round(100 * guess / a), over, src: QS[i].src, fact: QS[i].fact } }); }
    if (u.pathname === '/api/today') return r.fulfill({ json: { total: 1, average: 300, counts: [], place: 1, lower: 0, betterThan: 0 } });
    return r.fulfill({ json: { ok: true } }); });
  return { b, p };
}

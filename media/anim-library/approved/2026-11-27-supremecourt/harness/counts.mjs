import { chromium } from '/tmp/kyth-n27-supremecourt/node_modules/playwright-core/index.mjs';
const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
const errs=[]; const mk=async()=>{ const p = await (await b.newContext({ viewport: { width: 440, height: 520 } })).newPage(); p.setDefaultTimeout(120000); p.on('pageerror', e => errs.push(e.message)); p.on('console', m => { if (/error/i.test(m.type())) errs.push(m.text()); }); return p; };
for (const to of [1,2,3,9,14,23,24,60,150,151,200]) {
  const p = await mk(); await p.goto(`http://127.0.0.1:5461/prev.html?to=${to}&lite=${to%2}`); await p.waitForFunction(() => window.ready, null, { timeout: 120000 });
  const r = await p.evaluate(() => { const out=[]; for (let t=0;t<=3.6001;t+=0.05) out.push(window.shot(t)); return out; });
  let mono = r.every((c,i)=>i==0||c>=r[i-1]); const last=r.at(-1); const first=r.findIndex(c=>c===to);
  await p.close(); console.log('to',to,'mono',mono,'first=to at t',(first*0.05).toFixed(2),'last',last,'max',Math.max(...r));
}
console.log('errors', errs); await b.close();

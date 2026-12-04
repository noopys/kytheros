import { chromium } from '/workspace/kytheros/node_modules/playwright-core/index.mjs'; import fs from 'fs'; import crypto from 'crypto';
const [PORT, OUT] = process.argv.slice(2);
const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
const p = await b.newPage({ viewport: { width: 390, height: 420 }, deviceScaleFactor: 2 }); const errs=[]; p.on('pageerror',e=>errs.push(e.message)); p.on('console',m=>{if(m.type()==='error')errs.push(m.text())});
await p.goto(`http://127.0.0.1:${PORT}/h.html`); await p.waitForFunction(() => window.ready, null, { timeout: 60000 });
fs.mkdirSync(OUT,{recursive:true});
const res={};
const times=[]; for(let t=0;t<=3.5001;t+=0.1) times.push(+t.toFixed(2));
for (const to of [0,3,135,1000000]) {
  const urls = await p.evaluate(async ({to,times}) => { const s = window.mk(to); const out=[]; const counts=[]; for (const t of times){ const r=s.update(t); counts.push(r.count); s.render(); out.push(document.getElementById('c').toDataURL('image/png')); } s.dispose(); return {out,counts}; }, {to,times});
  res[to]={counts:urls.counts, hashes: urls.out.map(u=>crypto.createHash('md5').update(u).digest('hex').slice(0,8))};
  if (to===135||to===1000000) urls.out.forEach((u,i)=>fs.writeFileSync(`${OUT}/to${to}-t${times[i].toFixed(1)}.png`, Buffer.from(u.split(',')[1],'base64')));
}
// perf: render loop timing
for (const lite of [false,true]) { const r = await p.evaluate(async (lite) => { const s = window.mk(135, lite); const gl=document.getElementById('c'); const ts=[]; for(let i=0;i<60;i++){ const t=(i/60)*3.4; const a=performance.now(); s.update(t); s.render(); const px=new Uint8Array(4); const g=gl.getContext('webgl2')||gl.getContext('webgl'); if(g) g.readPixels(0,0,1,1,g.RGBA,g.UNSIGNED_BYTE,px); ts.push(performance.now()-a);} s.dispose(); ts.sort((a,b)=>a-b); return {med:ts[30],p90:ts[54],mean:ts.reduce((a,b)=>a+b)/ts.length}; }, lite); res['perf'+(lite?'-lite':'')]=r; }
// disposal / leaks: create+dispose x5 and check renderer.info? just ensure no errors
fs.writeFileSync(`${OUT}/res.json`, JSON.stringify({errs,res},null,1));
console.log(PORT,'errs',errs, JSON.stringify(res.perf), JSON.stringify(res['perf-lite']));
const same = times.map((t,i)=> [0,3,135,1000000].every(to=>res[to].hashes[i]===res[135].hashes[i]));
console.log('identical-across-guesses frames:', same.filter(Boolean).length, '/', times.length, 'diff at t=', times.filter((t,i)=>!same[i]).join(','));
console.log('end counts', [0,3,135,1000000].map(to=>res[to].counts.at(-1)).join(','));
await b.close();

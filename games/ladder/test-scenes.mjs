import assert from 'node:assert/strict';
import {readFileSync,mkdirSync} from 'node:fs';
import {createServer} from 'node:http';
import {DatabaseSync} from 'node:sqlite';
import puzzles from './puzzles.mjs';
import worker,{dateInPacific} from './worker.mjs';
import a from './motion-a.mjs';
import b from './motion-b.mjs';
import c from './motion-c.mjs';

const scenes={...a,...b,...c};
const tests=puzzles.map((x,i)=>({index:i,scene:x.scene,name:x.title,round:x.rounds[0],art:scenes[x.scene]}));
for(const t of tests){
  assert.ok(t.art,t.scene);
  const phases=new Set(Array.from(t.art.svg.matchAll(/\bphase-(\d+)\b/g),m=>Number(m[1])));
  assert.ok(phases.size>=3,t.scene);
  assert.ok(!/<script\b|(?:href|src)\s*=\s*["']https?:/i.test(t.art.svg),t.scene);
}
const {chromium}=await import(process.env.PLAYWRIGHT_CORE||'playwright-core');
const packaged=process.env.CHROMIUM_BIN?null:(await import(process.env.SPARTICUZ_CHROMIUM||'@sparticuz/chromium')).default;
const executablePath=process.env.CHROMIUM_BIN||await packaged.executablePath();
const today=Date.parse(dateInPacific(new Date())+'T00:00:00Z');
const databases=tests.map(()=>new DatabaseSync(':memory:'));
for(const db of databases)for(const sql of ['schema.sql','archive.sql'])db.exec(readFileSync(new URL('./'+sql,import.meta.url),'utf8'));
const server=createServer(async(q,s)=>{
  const index=Number(q.headers['x-fixture']??0);
  const native=databases[index];
  const DB={prepare(sql){return {bind(...values){return {first:()=>native.prepare(sql).get(...values),run:()=>({meta:{changes:native.prepare(sql).run(...values).changes}})}}}}};
  try {
    const incoming=[];for await(const chunk of q)incoming.push(chunk);
    const req=new Request(origin+q.url,{method:q.method,headers:{...q.headers,cookie:(q.headers.cookie||'').replace(/ladder-test=/g,'__Host-ladder=')},...(incoming.length?{body:Buffer.concat(incoming)}:{})});
    const env={DB,START_DATE:new Date(today-index*86400000).toISOString().slice(0,10),PUBLIC_ORIGIN:origin};
    const res=await worker.fetch(req,env);const headers=Object.fromEntries(res.headers);
    // Local HTTP fixture only: the actual Worker keeps its Secure __Host- cookie.
    if(headers['set-cookie'])headers['set-cookie']=headers['set-cookie'].replace(/^__Host-ladder=/,'ladder-test=').replace(/; Secure/i,'');
    s.writeHead(res.status,headers);s.end(Buffer.from(await res.arrayBuffer()));
  }catch(e){console.error(e);s.writeHead(500);s.end();}
});
await new Promise(r=>server.listen(0,'0.0.0.0',r));
const origin='http://localhost:'+server.address().port;
const browser=await chromium.launch({executablePath,args:[...new Set([...(packaged?.args||[]),'--no-sandbox'])]});
const captures=process.env.CAPTURE_DIR;
if(captures)mkdirSync(captures,{recursive:true});
try{
  for(const t of tests){
    const ctx=await browser.newContext({viewport:{width:390,height:844},reducedMotion:'reduce',extraHTTPHeaders:{'x-fixture':String(t.index)}});
    const page=await ctx.newPage();
    const errors=[];page.on('pageerror',e=>errors.push(String(e)));
    await page.goto(origin);
    const field=page.getByRole('textbox',{name:'Your answer'});
    await field.waitFor({state:'visible'});
    const stage=page.locator('#daily-scene');
    const assertStage=async (phase,rung)=>{
      assert.equal(await stage.getAttribute('data-scene'),t.scene);
      assert.equal(await stage.getAttribute('data-phase'),String(phase));
      assert.equal(await stage.getAttribute('data-rung'),String(rung));
      assert.equal(await stage.locator('.phase-'+phase).isVisible(),true);
      assert.equal(await stage.locator('.phase-'+((phase+1)%3)).evaluate(el=>getComputedStyle(el).display),'none');
      assert.equal(await stage.evaluate(el=>el.classList.contains('scene-move')),false);
      if(captures)await page.locator('.diorama').screenshot({path:captures+'/'+(t.index+1)+'-'+rung+'.png'});
    };
    await assertStage(0,0);
    assert.notEqual(await page.locator('#daily-theme').textContent(),'Daily Ladder');
    assert.notEqual((await page.locator('#submit').textContent()).trim(),'Next rung ↓');
    assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth),390);
    assert.ok((await field.boundingBox()).width>150);
    const ordered=t.round.direction==='asc'?[...t.round.entries].reverse():t.round.entries;
    for(let k=0;k<2;k++){
      await field.fill(ordered[k].name);
      const rsp=page.waitForResponse(x=>x.url().endsWith('/api/guess'));await page.locator('#submit').click();
      const answerResponse=await rsp;assert.equal(answerResponse.status(),200,(await answerResponse.text())+' '+JSON.stringify((await ctx.cookies()).map(k=>k.name)));
      await page.waitForFunction(n=>document.querySelector('#daily-scene').dataset.rung===String(n),k+1);
      await assertStage(k+1,k+1);
    }
    if(t.scene==='geography'){
      await page.reload();await field.waitFor({state:'visible'});await assertStage(2,2);
      await field.fill(ordered[0].name);
      const rsp=page.waitForResponse(x=>x.url().endsWith('/api/guess'));await page.locator('#submit').click();const answerResponse=await rsp;assert.equal(answerResponse.status(),200,(await answerResponse.text())+' '+JSON.stringify((await ctx.cookies()).map(k=>k.name)));
      await page.getByText('Out of order',{exact:true}).waitFor();
      await assertStage(2,2);
    }
    assert.deepEqual(errors,[]);
    console.log('Themed, ordered, and reduced-motion:',t.scene,t.round.direction);
    await ctx.close();
  }
  const ctx=await browser.newContext({viewport:{width:390,height:844},reducedMotion:'no-preference'});
  const page=await ctx.newPage();await page.goto(origin);
  const field=page.getByRole('textbox',{name:'Your answer'});await field.waitFor();
  assert.equal(await page.locator('#daily-scene.scene-move').count(),1);
  await field.fill(tests[0].round.entries[0].name);
  await page.locator('#submit').click();
  await page.waitForSelector('#daily-scene.scene-move[data-phase="1"][data-rung="1"]');
  assert.equal(await page.locator('#shot-camera.scene-arrive').count(),1);
  await ctx.close();
}finally{await browser.close();server.close();for(const d of databases)d.close();}

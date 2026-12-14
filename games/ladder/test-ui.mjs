import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createServer } from 'node:http';
import { DatabaseSync } from 'node:sqlite';
import worker from './worker.mjs';

const { chromium } = await import(process.env.PLAYWRIGHT_CORE || 'playwright-core');
const chromeModule = process.env.CHROMIUM_BIN ? null : (await import(process.env.SPARTICUZ_CHROMIUM || '@sparticuz/chromium')).default;
const executablePath=process.env.CHROMIUM_BIN || await chromeModule.executablePath();
const d=new DatabaseSync(':memory:');
for(const sql of ['schema.sql','archive.sql'])d.exec(readFileSync(new URL('./'+sql,import.meta.url),'utf8'));
const DB={prepare(sql){return {bind(...values){return {first:()=>d.prepare(sql).get(...values),run:()=>({meta:{changes:d.prepare(sql).run(...values).changes}})}}}}};
const today=new Intl.DateTimeFormat('en-CA',{timeZone:'America/Los_Angeles',year:'numeric',month:'2-digit',day:'2-digit'}).format(new Date());
const server=createServer(async(req,res)=>{
  try {
    const origin='http://localhost:'+server.address().port;
    const chunks=[]; for await(const chunk of req) chunks.push(chunk);
    const request=new Request(origin+req.url,{method:req.method,headers:{...req.headers,cookie:(req.headers.cookie||'').replace(/ladder-test=/g,'__Host-ladder=')},...(chunks.length?{body:Buffer.concat(chunks)}:{})});
    request.cf={country:'US',city:'Los Angeles',regionCode:'CA'};
    const out=await worker.fetch(request,{DB,START_DATE:today,PUBLIC_ORIGIN:origin});
    const headers=Object.fromEntries(out.headers);
    // Local HTTP fixture only: the actual Worker keeps its Secure __Host- cookie.
    if(headers['set-cookie'])headers['set-cookie']=headers['set-cookie'].replace(/^__Host-ladder=/,'ladder-test=').replace(/; Secure/i,'');
    res.writeHead(out.status,headers);res.end(Buffer.from(await out.arrayBuffer()));
  }catch(e){console.error(e);res.writeHead(500);res.end();}
});
await new Promise(resolve=>server.listen(0,'0.0.0.0',resolve));
const origin='http://localhost:'+server.address().port;
const b=await chromium.launch({executablePath,args:[...new Set([...(chromeModule?.args||[]),'--no-sandbox'])]});
try {
  const errors=[];
  for(const width of [360,390,864]) {
    const context=await b.newContext({viewport:{width,height:844},deviceScaleFactor:1,reducedMotion:'reduce',permissions:['clipboard-read','clipboard-write']});
    const page=await context.newPage();
    page.on('pageerror',e=>errors.push(e.message));
    await page.goto(origin);
    const form=page.getByRole('textbox',{name:'Your answer'});
    await form.waitFor({state:'visible'});
    const rect=await form.boundingBox();
    assert.ok(rect && rect.y+rect.height<844 && rect.width>160,JSON.stringify(rect));
    assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth),width);
    assert.ok(Number.parseFloat(await page.evaluate(()=>getComputedStyle(document.querySelector('#bit')).transitionDuration))<.01);
    assert.equal(await page.locator('.diorama').count(),1);
    await page.screenshot({path:'/tmp/ladder-opening-'+width+'.png'});
    console.log(width,JSON.stringify(rect));
    if(width!==390){await context.close();continue;}
    await page.getByRole('button',{name:'How to play'}).click();
    await page.getByRole('heading',{name:'How to play'}).waitFor({state:'visible'});
    await page.keyboard.press('Escape');
    assert.ok(await page.getByRole('button',{name:'How to play'}).isVisible());
    const go=async v=>{await form.fill(v);await page.getByRole('button',{name:'Next stop'}).click();};
    await go('Narnia');
    await page.getByText('No match. Check the spelling and try again.').waitFor({state:'visible'});
    await go('Canada');
    await page.getByText(/less land area than Canada/i).waitFor({state:'visible'});
    await page.reload();
    await page.getByText(/less land area than Canada/i).waitFor({state:'visible'});
    await go('Mexico');
    await page.getByText(/less land area than Mexico/i).waitFor({state:'visible'});
    await go('United States');
    await page.getByRole('heading',{name:'2 rungs'}).waitFor({state:'visible'});
    assert.deepEqual(await page.locator('#records li strong').allTextContents(),['1. Canada','2. Mexico']);
    assert.ok(await page.getByText('United States wasn’t lower than Mexico on this ladder.').isVisible());
    await page.locator('#result-stats').getByText('Average run').waitFor({state:'visible'});
    await page.getByRole('button',{name:'Rankings',exact:true}).click();
    await page.getByText('See the best run in order').click();
    assert.deepEqual(await page.locator('#rank-content li strong').allTextContents(),['1. Canada','2. Mexico']);
    await page.getByRole('button',{name:'Close rankings'}).click();
    await page.getByRole('button',{name:'Copy result'}).click();
    await page.getByText('Result and link copied. Archive unlocked.').waitFor({state:'visible'});
    await page.getByRole('button',{name:'Puzzle archive'}).click();
    await page.getByText('No past ladders yet').waitFor();
    await page.getByRole('button',{name:'Close puzzle archive'}).click();
    const clipboard=await page.evaluate(()=>navigator.clipboard.readText());
    assert.match(clipboard,/Ladder #1.*2 rungs/);
    await page.goto(clipboard.split('\n').at(-1));
    await page.getByRole('heading',{name:'2 rungs'}).waitFor({state:'visible'});
    assert.equal(await page.getByText('1. Canada').isVisible(),false);
    await page.getByText('Show their answers (spoilers)').click();
    assert.equal(await page.getByText('1. Canada').isVisible(),true);
  }
  assert.deepEqual(errors,[]);
  console.log('Passed: first-screen at 360/390/864, reduced motion, help, typo recovery, persistence, bust, ordered ranked results, clipboard and spoiler-safe links.');
}finally{await b.close();server.close();}

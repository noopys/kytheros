import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createServer } from 'node:http';
import { DatabaseSync } from 'node:sqlite';
import worker from './worker.mjs';
import {buildMiniatures} from './build.mjs';
const js=(await buildMiniatures()).contents;

const { chromium } = await import(process.env.PLAYWRIGHT_CORE || 'playwright-core');
const chromeModule = process.env.CHROMIUM_BIN ? null : (await import(process.env.SPARTICUZ_CHROMIUM || '@sparticuz/chromium')).default;
const executablePath=process.env.CHROMIUM_BIN || await chromeModule.executablePath();
const d=new DatabaseSync(':memory:');
for(const sql of ['schema.sql','archive.sql'])d.exec(readFileSync(new URL('./'+sql,import.meta.url),'utf8'));
const DB={prepare(sql){return {bind(...values){return {first:()=>d.prepare(sql).get(...values),run:()=>({meta:{changes:d.prepare(sql).run(...values).changes}})}}}}};
const today=new Intl.DateTimeFormat('en-CA',{timeZone:'America/Los_Angeles',year:'numeric',month:'2-digit',day:'2-digit'}).format(new Date());
const server=createServer(async(req,res)=>{
  try {
    if(req.url==='/miniatures.js'){res.writeHead(200,{'Content-Type':'text/javascript'});res.end(js);return;}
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
  const sandbox=await b.newContext({viewport:{width:320,height:760},reducedMotion:'reduce'});
  const preview=await sandbox.newPage();
  preview.on('pageerror',e=>errors.push(e.message));
  await preview.goto(origin+'/preview2');
  await preview.waitForSelector('.modeled');
  assert.match(await preview.locator('#edition').innerText(),/Preview · #3/);
  await preview.fill('#guess','Mercury');
  await preview.press('#guess','Enter');
  await preview.waitForSelector('#trail li');
  await preview.reload();
  await preview.waitForSelector('#trail li');
  await preview.goto(origin+'/preview');
  await preview.waitForSelector('#guess');
  assert.equal(await preview.locator('#trail li').count(),0);
  await preview.goto(origin+'/preview2');
  preview.once('dialog',dialog=>dialog.accept());
  await preview.click('#advance');
  await preview.waitForSelector('#result-title');
  for(const id of ['share','full-order','ladder-result-archive','result-comparison'])
    assert.ok(await preview.locator('#'+id).isHidden(),id);
  await preview.getByText('Play again').click();
  await preview.waitForSelector('#guess');
  assert.equal(await preview.locator('#trail li').count(),0);
  assert.deepEqual(await sandbox.cookies(),[]);
  await sandbox.close();
  for(const width of [360,390,864]) {
    const context=await b.newContext({viewport:{width,height:844},deviceScaleFactor:1,reducedMotion:'reduce',permissions:['clipboard-read','clipboard-write']});
    const page=await context.newPage();
    await page.addInitScript(()=>Object.defineProperty(navigator,"share",{value:undefined,configurable:true}));
    page.on('pageerror',e=>errors.push(e.message));
    await page.goto(origin);
    const form=page.getByRole('textbox',{name:'Your answer'});
    await form.waitFor({state:'visible'});
    const rect=await form.boundingBox();
    assert.ok(rect && rect.y+rect.height<844 && rect.width>155,JSON.stringify(rect));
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
    const go=async v=>{await form.fill(v);await page.getByRole('button',{name:'Submit',exact:true}).click();};
    await go('Narnia');
    await page.locator('#feedback').getByText('No match on this list. Try another answer.').waitFor({state:'visible'});
    await go('Canada');
    await page.locator('#hint').getByText(/less land area than Canada/i).waitFor({state:'visible'});
    await page.reload();
    await page.locator('#hint').getByText(/less land area than Canada/i).waitFor({state:'visible'});
    await go('Mexico');
    await page.locator('#hint').getByText(/less land area than Mexico/i).waitFor({state:'visible'});
    await go('United States');
    await page.getByRole('heading',{name:'2 countries'}).waitFor({state:'visible'});
    assert.deepEqual(await page.locator('#records .rung-name').allTextContents(),['United States','Mexico','Canada']);
    assert.equal(await page.locator('#records .rung.broke').count(),1);
    assert.ok(await page.locator('#result-desc').getByText(/United States.*Mexico/).isVisible());
    await page.locator('#result-stats').getByText('Average',{exact:true}).waitFor({state:'visible'});
    await page.locator('#best-section summary').getByText('Today’s best ladder').waitFor({state:'visible'});
    assert.deepEqual(await page.locator('#best-orders .rung-name').allTextContents(),['Canada','Mexico']);
    assert.equal(await page.locator('#rank-dialog, #result-ranks').count(),0);
    assert.equal(await page.locator('.share-row button').count(),1);
    const sequence=await page.locator('#result').evaluate(el=>{
      const ids=['result-title','share','result-comparison','records-title','best-section'];
      return ids.map(k=>el.querySelector('#'+k).getBoundingClientRect().top);
    });
    assert.deepEqual(sequence,[...sequence].sort((a,b)=>a-b));
    assert.equal(await page.getByText('Sources',{exact:true}).count(),0);
    // The actual iPhone report: a decimal average must not collide with #3.
    await page.route('**/api/ranks',route=>route.fulfill({json:{
      count:5,average:2.6,highest:6,rank:3,betterThan:40,enough:true,unlocked:false,
      topSequence:['United States','Canada','Mexico','Nicaragua','Honduras','Cuba'].map((name,i)=>({name,value:600-100*i})),
      distribution:[{score:1,count:2},{score:2,count:1},{score:3,count:1},{score:6,count:1}]
    }}));
    await page.reload();
    await page.locator('#result-stats').getByText('2.6',{exact:true}).waitFor();
    await page.locator('#score-distribution').getByText('You',{exact:true}).waitFor();
    assert.equal(await page.locator('#score-distribution .ld-stack i').count(),5);
    for(const width of [320,390,402,430]){
      await page.setViewportSize({width,height:844});
      for(const size of [23,32,40]){
        const checks=await page.locator('#result-stats dd').evaluateAll((els,size)=>els.map(el=>{
          el.style.fontSize=size+'px';
          const range=document.createRange();range.selectNodeContents(el);
          const box=el.getBoundingClientRect();
          return [...range.getClientRects()].every(r=>r.right<=box.right+1 && r.left>=box.left-1);
        }),size);
        assert.deepEqual(checks,[true,true,true],JSON.stringify({width,size,checks}));
      }
    }
    await page.locator('#result-stats dd').evaluateAll(els=>els.forEach(el=>el.style.removeProperty('font-size')));
    // A later category can have hundreds of answers. Validate scores against that list, not a fixed 50.
    await page.unroute('**/api/ranks');
    await page.route('**/api/run',async route=>{
      const response=await route.fetch();
      const json=await response.json();
      json.puzzle.rounds[0].size=560;
      json.puzzle.rounds[0].maxScore=426;
      await route.fulfill({response,json});
    });
    const distribution=Array.from({length:52},(_,score)=>({score,count:1})).concat({score:426,count:1});
    await page.route('**/api/ranks',route=>route.fulfill({json:{count:53,highest:426,average:33.1,rank:51,distribution}}));
    await page.setViewportSize({width:320,height:844});
    await page.reload();
    await page.locator('#score-distribution').getByText('You',{exact:true}).waitFor();
    assert.match(await page.locator('.ld-plot').getAttribute('aria-label'),/1 scored 426/);
    assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth),320);
    await page.unroute('**/api/run');
    await page.unroute('**/api/ranks');
    await page.setViewportSize({width:390,height:844});
    await page.reload();
    await page.locator('#result-title').waitFor();
    await page.locator('#full-order summary').click();
    await page.locator('#all-answers .picked').first().waitFor();
    assert.equal(await page.locator('#all-answers .rung').count(),23);
    assert.equal(await page.locator('#all-answers .picked').count(),2);
    await page.locator('#full-order summary').click();
    await page.evaluate(()=>Object.defineProperty(navigator,'share',{configurable:true,value:async()=>{throw new DOMException('Cancelled','AbortError')}}));
    await page.locator('#share').click();
    await page.waitForSelector('#share:enabled');
    assert.equal(await page.locator('#share-status').textContent(),'');
    assert.equal((await (await page.request.get(origin+'/api/archive')).json()).unlocked,false);
    await page.evaluate(()=>Object.defineProperty(navigator,'share',{value:undefined}));
    await page.getByRole('button',{name:'Copy result & link',exact:true}).click();
    await page.getByText('Result and link copied. Archive unlocked.').waitFor({state:'visible'});
    await page.getByRole('button',{name:'Archive unlocked'}).click();
    await page.getByText('No past ladders yet').waitFor();
    await page.getByRole('button',{name:'Close puzzle archive'}).click();
    await page.getByRole('button',{name:'Copy result & link',exact:true}).click();
    await page.getByText('Result and link copied.',{exact:true}).waitFor();
    const clipboard=await page.evaluate(()=>navigator.clipboard.readText());
    assert.match(clipboard,/Ladder #1.*2 countries/);
    assert.ok(clipboard.includes('North American countries')&&!clipboard.includes('Mexico'));
    const shareHTML=await (await page.request.get(clipboard.split('\n').at(-1))).text();
    assert.match(shareHTML,/og:image" content="[^"]+share-card\.png/);
    const cover=await page.request.get(origin+'/share-card.png');
    assert.equal(cover.headers()['content-type'],'image/png');
    await page.goto(clipboard.split('\n').at(-1));
    await page.getByRole('heading',{name:'2 countries'}).waitFor({state:'visible'});
    const theirs=page.locator('#friend .rung-name').filter({hasText:'Canada'});
    assert.equal(await theirs.isVisible(),false);
    await page.getByText('Show their ladder (spoilers)').click();
    assert.equal(await theirs.isVisible(),true);
  }
  // Simulate iOS Safari shrinking the visual viewport, but not the layout viewport.
  const touch=await b.newContext({viewport:{width:320,height:760},hasTouch:true,isMobile:true});
  await touch.addInitScript(()=>{
    const state=new EventTarget();
    state.height=760;state.offsetTop=0;state.scale=1;
    Object.defineProperty(window,'visualViewport',{value:state});
    window.simulateKeyboard=(height)=>{state.height=height;state.dispatchEvent(new Event('resize'));};
  });
  const mobile=await touch.newPage();
  mobile.on('pageerror',e=>errors.push(String(e)));
  await mobile.goto(origin);
  const answer=mobile.getByRole('textbox',{name:'Your answer'});
  await answer.waitFor();
  await answer.focus();
  await mobile.evaluate(()=>window.simulateKeyboard(290));
  await mobile.waitForSelector('body.keys-up.keys-tight');
  await answer.fill('Canada');
  await answer.press('Enter');
  await mobile.waitForSelector('#daily-scene[data-rung="1"]',{state:'attached'});
  for(const height of [420,340,330,294,270,250,235,210]){
    await mobile.evaluate(h=>window.simulateKeyboard(h),height);
    await mobile.waitForFunction(h=>getComputedStyle(document.documentElement).getPropertyValue('--keyboard-room').trim()===h+'px',height);
    const bounds=await mobile.evaluate(()=>({
      art:document.querySelector('.diorama').getBoundingClientRect().top,
      input:document.getElementById('guess').getBoundingClientRect().bottom,
      focused:document.activeElement.id
    }));
    assert.ok(bounds.art>=0&&bounds.input<=height,JSON.stringify({height,...bounds}));
    assert.equal(bounds.focused,'guess');
  }
  // The retry replaces the hint while typing, and both must fit above the keyboard.
  await answer.fill('Narnia');
  await answer.press('Enter');
  await mobile.locator('#feedback').waitFor({state:'visible'});
  assert.ok(await mobile.locator('#hint').isHidden());
  for(const height of [210,270,295,320,340]){
    await mobile.evaluate(h=>window.simulateKeyboard(h),height);
    await mobile.waitForFunction(h=>document.documentElement.style.getPropertyValue('--keyboard-room')===h+'px',height);
    const box=await mobile.locator('#feedback').boundingBox();
    assert.ok(box.y+box.height<=height,JSON.stringify({height,...box}));
  }
  await answer.fill('M');
  assert.ok(await mobile.locator('#feedback').isHidden());
  assert.match(await mobile.locator('#hint').innerText(),/Canada/);
  await mobile.evaluate(()=>window.simulateKeyboard(760));
  await mobile.waitForSelector('body:not(.keys-up)');
  await touch.close();
    assert.deepEqual(errors,[]);
  console.log('Passed: first-screen at 360/390/864, reduced motion, help, typo recovery, persistence, bust, ordered ranked results, clipboard and spoiler-safe links.');
}finally{await b.close();server.close();}

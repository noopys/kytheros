// Local-only end-to-end: exercises the actual Worker, assets, and D1. Never add test runs to production.
import assert from 'node:assert/strict';
import { chromium } from 'playwright-core';
import { wholeNumber } from '../src/range-input.js';
const base=process.env.BASE||'http://127.0.0.1:8787';
assert(['localhost','127.0.0.1','[::1]'].includes(new URL(base).hostname),'Use a local Worker for write tests.');
for (const [v,want] of [['',null],['1,00',null],['1.5',null],['0','0'],[' 1,000,000 ','1000000'],['1 000','1000'],['−56','-56'],['+000','0'],['7'.repeat(100),'7'.repeat(100)]]) assert.equal(wholeNumber(v),want);
const chrome=await chromium.launch({executablePath:process.env.CHROME||undefined,args:['--no-sandbox','--use-angle=swiftshader','--enable-unsafe-swiftshader']});
const rounds=[
  ['11','11','Diamond',100],['45','55','Platinum',80],['20','30','Gold',70],
  ['100','370','Silver',50],['0','1,000,000','Bronze',30],['6','7','Bust',0],
];
try {
 for (const width of [375,1100]) {
  const context=await chrome.newContext({viewport:{width,height:width<400?667:860},hasTouch:width<400,isMobile:width<400,reducedMotion:width<400?'reduce':'no-preference'});
  const page=await context.newPage(), errors=[], requests=[];
  page.on('pageerror',e=>errors.push(e.message));
  page.on('request',r=>requests.push(new URL(r.url()).pathname));
  await page.goto(base+'/preview'); await page.getByLabel('From',{exact:true}).waitFor();
  await page.getByRole('button',{name:'How to play'}).click();
  assert(await page.locator('#helpdlg').isVisible()); await page.getByRole('button',{name:'Got it'}).click();
  await page.getByRole('button',{name:/Lock in range/}).click(); assert.equal(await page.locator('#low').getAttribute('aria-invalid'),'true');
  await page.locator('#low').fill('11'); await page.locator('#low').press('Enter'); assert(await page.locator('#high').evaluate(el=>document.activeElement===el));
  await page.locator('#high').fill('10'); await page.getByRole('button',{name:/Lock in range/}).click();
  assert.match(await page.locator('#field-error').textContent(),/at least/);
  assert.equal(await page.locator('#low').inputValue(),'11');
  const out=process.env.OUT; if(out){await page.locator('#low').fill(''); await page.locator('#high').fill(''); await page.screenshot({path:out+'/range-'+width+'-entry.png'});}
  await page.addInitScript(()=>{window.__pops=[];new MutationObserver(obs=>obs.forEach(m=>m.addedNodes.forEach(n=>{if(n.classList?.contains('tpop'))window.__pops.push(n.className);}))).observe(document,{subtree:true,childList:true});});
  await page.reload(); await page.locator('#low').waitFor();
  for (const [i,[lo,hi,tier,points]] of rounds.entries()){
    await page.locator('#low').fill(lo);
    if(i===0){await page.getByRole('button',{name:'Use 11 exactly'}).click(); assert.equal(await page.locator('#high').inputValue(),hi);}
    else await page.locator('#high').fill(hi);
    if(width<400 && i===1){
      let intercepted=false;
      await page.route('**/api/range-preview/guess',async route=>{
        if(!intercepted){intercepted=true;await route.fetch();await route.abort();}else await route.continue();
      });
      await page.getByRole('button',{name:/Lock in range/}).click();await page.getByRole('button',{name:'Retry lock-in'}).waitFor();
      assert(await page.locator('#low').evaluate(e=>e.readOnly));
      await page.reload(); await page.getByRole('button',{name:'Retry lock-in'}).click();
    } else await page.getByRole('button',{name:/Lock in range/}).click();
    await page.locator('.reward').waitFor({timeout:35000});
    assert.match(await page.locator('.reward').innerText(),new RegExp(tier+'\\s*\\+'+points));
    assert.equal(await page.locator('.td-c.mine').count(),1);
    assert.equal(await page.locator('.td-c').count(),6);
    if(i===0)assert.equal(await page.locator('.range-read strong').textContent(),'Exactly 11');
    if(i===5)assert.match(await page.locator('.insight').textContent(),/below your range/);
    if(out&&i===0)await page.screenshot({path:out+'/range-'+width+'-reveal.png'});
    if(i===0 && width<400){await page.reload(); await page.getByRole('button',{name:/Next question/}).waitFor();}
    assert(await page.evaluate(()=>document.documentElement.scrollWidth<=window.innerWidth+1),'no horizontal overflow');
    await page.locator('.next').click();
  }
  assert.match(await page.locator('.total').innerText(),/330\s*\/\s*600/);
  assert.equal(await page.locator('.results li').count(),6);
  if(width>400)assert.equal((await page.evaluate(()=>window.__pops)).length,5,'all scoring tier popups played');
  assert.deepEqual(errors,[]);
  assert(!requests.some(p=>p.startsWith('/api/')&&!p.startsWith('/api/range-preview/')),'no daily API calls');
  assert.equal(await page.evaluate(()=>localStorage.getItem('kytheros:v1')),null);
  assert.deepEqual(await context.cookies(),[],'no daily uid');
  await page.getByRole('button',{name:/Play again/}).click();
  await page.locator('#low').fill('9'.repeat(50)); await page.locator('#high').fill('9'.repeat(50));
  await page.locator('#lock').click(); await page.locator('.reward').waitFor();
  assert.match(await page.locator('.reward').innerText(),/Bust/);
  assert.match(await page.locator('.range-read strong').innerText(),/^Exactly 99,999,/);
  if(width<400){
    await page.getByRole('button',{name:/Next question/}).click();
    await page.route('**/api/range-preview/guess',route=>route.fulfill({status:409,body:'{}'}));
    await page.locator('#low').fill('1');await page.locator('#high').fill('2');await page.locator('#lock').click();
    await page.getByRole('button',{name:'Start a fresh preview'}).click();
    assert.match(await page.locator('.hud').innerText(), /QUESTION 1/);
    await page.setViewportSize({width:320,height:620});
    assert(await page.evaluate(()=>document.documentElement.scrollWidth<=window.innerWidth+1),'fits 320 CSS pixels');
  }
  await context.close();console.log('PASS: '+width+'px full six-tier run, distribution, isolate, retry/replay');
 }
} finally {await chrome.close();}

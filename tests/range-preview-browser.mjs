// Local-only: verify the range preview uses the actual daily screens and never writes daily state.
import assert from 'node:assert/strict';
import { chromium, devices } from 'playwright-core';
import { wholeNumber } from '../src/range-input.js';
const base = process.env.BASE || 'http://127.0.0.1:8787';
assert(['localhost','127.0.0.1','[::1]'].includes(new URL(base).hostname), 'Use a local Worker for write tests.');
for (const [value,want] of [['',null],['1,00',null],['1.5',null],['0','0'],[' 1,000,000 ','1000000'],['1 000','1000'],['−56','-56'],['+000','0'],['7'.repeat(100),'7'.repeat(100)]])
  assert.equal(wholeNumber(value),want);
const chrome = await chromium.launch({ executablePath:process.env.CHROME, args:['--use-angle=swiftshader','--enable-unsafe-swiftshader'] });
const rounds = [
  ['11','11','Diamond',100], ['45','55','Platinum',80], ['20','30','Gold',70],
  ['100','370','Silver',50], ['0','1,000,000','Bronze',30], ['0','0','Bust',0],
];
try {
  for (const width of [393,1100]) {
    const context = await chrome.newContext({
      ...(width<400 ? devices['iPhone 13'] : {viewport:{width,height:900}}),
      reducedMotion:width<400?'reduce':'no-preference',
    });
    const page = await context.newPage(), errors = [], requests = [];
    const ref = await chrome.newPage(width<400 ? devices['iPhone 13'] : {viewport:{width,height:900}});
    await ref.goto(base+'/'); await ref.locator('#gin').waitFor();
    const shell = () => ['.top','.rule','.foot','#gobtn'].map(s=>document.querySelector(s).outerHTML);
    const expected = await ref.evaluate(shell);
    const dailyHeight = await ref.locator('.inbox').evaluate(el=>el.offsetHeight);
    const originalHelp = await ref.locator('#helpdlg h2').textContent(); await ref.close();
    page.on('pageerror',e=>errors.push(e.message));
    page.on('request',r=>requests.push(new URL(r.url()).pathname));
    await page.addInitScript(()=>{
      window.__pops=[]; window.__bust=[];
      new MutationObserver(ms=>ms.forEach(m=>m.addedNodes.forEach(n=>{
        if(n.classList?.contains('tpop')) window.__pops.push(n.className);
        if(n.classList?.contains('kyi-over-banner')) window.__bust.push(n.querySelector('b').textContent);
      }))).observe(document,{subtree:true,childList:true});
    });
    await page.goto(base+'/preview'); await page.getByLabel('Min',{exact:true}).waitFor();
    assert.deepEqual(await page.evaluate(shell), expected, 'existing header, divider, footer and submit control are identical');
    assert.equal(await page.getByLabel('Max',{exact:true}).count(),1);
    assert.equal(await page.locator('#range-rule').innerText(),'Catch the answer');
    const prompt = await page.locator('#range-rule').evaluate(el=>[getComputedStyle(el).color,getComputedStyle(el).getPropertyValue('--lav').trim()]);
    assert.equal(prompt[0], await page.evaluate(color=>{
      const probe = document.createElement('span'); probe.style.color=color; document.body.append(probe);
      const result=getComputedStyle(probe).color; probe.remove(); return result;
    },prompt[1]),'the prompt uses the existing purple');
    assert.equal(await page.locator('.range-entry').getByText(/Your range|Tighter hits|Miss the range/).count(),0);
    const bounds = page.locator('.range-entry .inbox');
    assert.equal(await bounds.count(),2);
    for (const el of await bounds.all()) assert.equal(await el.evaluate(e=>e.offsetHeight), dailyHeight, 'each bound uses the normal input-size control');
    assert.equal(await page.locator('#gin').inputValue(),'');
    assert.equal(await page.locator('#gin-hi').inputValue(),'');
    assert.match(await page.locator('#sub').textContent(),/^Daily #30/);
    await page.locator('#help').click();
    assert.equal(await page.locator('#helpdlg h2').textContent(),originalHelp);
    assert.match(await page.locator('#helpdlg').innerText(),/Tighter hits score more/i);
    await page.getByRole('button',{name:"LET'S PLAY"}).click();
    await page.locator('#gobtn').click();
    assert.equal(await page.locator('#gin').getAttribute('aria-invalid'),'true');
    await page.locator('#gin').fill('11');
    await page.locator('#gin').press('Enter');
    assert(await page.locator('#gin-hi').evaluate(el=>document.activeElement===el));
    await page.locator('#gin-hi').fill('10'); await page.locator('#gobtn').click();
    assert.equal(await page.locator('#gin-hi').getAttribute('aria-invalid'),'true');
    const out=process.env.OUT;
    if(out){await page.reload();await page.locator('#gin').waitFor();await page.evaluate(()=>document.fonts.ready);await page.screenshot({path:out+'/parity-'+width+'-entry.png',fullPage:true});}
    for (const [i,[lo,hi,tier,pts]] of rounds.entries()) {
      await page.locator('#gin').fill(lo); await page.locator('#gin-hi').fill(hi);
      await page.locator('#gobtn').click();
      await page.locator('.reveal').waitFor({timeout:35000});
      assert.match(await page.locator('.scorebox').innerText(),new RegExp(tier+'\\s*'+pts,'i'));
      assert.equal(await page.locator('.td-c.mine').count(),1);
      assert.equal(await page.locator('.td-c').count(),6);
      const said = await page.locator('.you').textContent();
      if(i===0) assert.match(said,/^You said 11→Diamond/);
      if(i===4) assert.match(said,/^You said 0 to 1,000,000→Bronze/);
      if(i===5) assert.match(said,/^You said 0→Bust/);
      assert.equal(await page.locator('.reveal .fact').count(),0);
      assert.equal(await page.locator('.src').count(),1);
      assert(await page.evaluate(()=>document.documentElement.scrollWidth<=window.innerWidth+1),'no horizontal overflow');
      if(out && [0,4,5].includes(i)) await page.screenshot({path:out+'/parity-'+width+'-answer-'+(i+1)+'.png'});
      if(i===0 && width<400){await page.reload(); await page.locator('#next').waitFor(); assert.match(await page.locator('.you').textContent(),/Diamond/);}
      assert.equal(await page.locator('#next').textContent(),i===5?'SEE MY SCORE ▸':'NEXT QUESTION ▸');
      await page.locator('#next').click();
    }
    assert.equal(await page.locator('#bigt').textContent(),'330');
    await page.locator('.curve svg').waitFor();
    assert.match(await page.locator('.place').textContent(),/in the preview/);
    for (const selector of ['#share','#cal-open','#cd']) assert.equal(await page.locator(selector).count(),1);
    if(out) await page.screenshot({path:out+'/parity-'+width+'-results.png'});
    if(width>400) assert.equal((await page.evaluate(()=>window.__pops)).length,5,'existing tier animations');
    if(width>400) assert.deepEqual(await page.evaluate(()=>window.__bust),['BUST!']);
    assert.deepEqual(errors,[]);
    assert(!requests.some(p=>p.startsWith('/api/')&&!p.startsWith('/api/range-preview/')),'no daily APIs');
    assert.equal(await page.evaluate(()=>localStorage.getItem('kytheros:v1')),null);
    assert.deepEqual(await context.cookies(),[]);
    await context.close(); console.log('PASS: '+width+'px original daily UI and six range-scored rounds');
  }
} finally { await chrome.close(); }

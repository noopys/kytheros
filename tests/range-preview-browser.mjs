// Local-only: verify the range preview (zooming picker + Go for diamond) uses the daily screens and never writes daily state.
// Run against a local Worker: BASE=http://127.0.0.1:8787 CHROME=/path/to/chrome node tests/range-preview-browser.mjs
import assert from 'node:assert/strict';
import { chromium, devices } from 'playwright-core';
const base = process.env.BASE || 'http://127.0.0.1:8787';
assert(['localhost','127.0.0.1','[::1]'].includes(new URL(base).hostname), 'Use a local Worker for write tests.');
const chrome = await chromium.launch({ executablePath:process.env.CHROME, args:['--use-angle=swiftshader','--enable-unsafe-swiftshader'] });
// Day 30 answers: 11, 50, 25, 364, 10, 5. A row is [Min, Max] or ['=', exact] for Go for diamond.
const rounds = [
  ['=','11','Diamond',100], ['45','55','Platinum',81], ['20','30','Gold',77],
  ['100','400','Silver',57], [null,null,'Bronze',1], ['=','6','Bust',0],
];
try {
  for (const width of [393,1100]) {
    const context = await chrome.newContext({
      ...(width<400 ? devices['iPhone 13'] : {viewport:{width,height:900}}),
      reducedMotion:width<400?'reduce':'no-preference',
    });
    const page = await context.newPage(), errors = [], requests = [];
    const ref = await chrome.newPage(width<400 ? devices['iPhone 13'] : {viewport:{width,height:900}});
    await ref.goto(base+'/'); await ref.locator('#gin-lo').waitFor();
    const shell = () => ['.top','.rule','.foot','#gobtn'].map(s=>document.querySelector(s).outerHTML);
    const expected = await ref.evaluate(shell);
    const dailyHeight = await ref.locator('.range-entry .inbox').first().evaluate(el=>el.offsetHeight);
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
    await page.goto(base+'/preview'); await page.locator('#gin-lo').waitFor();
    assert.deepEqual(await page.evaluate(shell), expected, 'existing header, divider, footer and submit control are identical');
    assert.equal(await page.locator('#gin-lo').inputValue(),'1');
    assert.equal(await page.locator('#gin-hi').inputValue(),'10,000');
    assert.equal(await page.locator('.rpts').getAttribute('aria-label'),'Bronze');
    assert.equal(await page.getByRole('slider').count(),2);
    const bounds = page.locator('.range-entry .inbox');
    assert.equal(await bounds.count(),2);
    for (const el of await bounds.all()) assert.equal(await el.evaluate(e=>e.offsetHeight), dailyHeight, 'each bound uses the normal input-size control');
    assert.match(await page.locator('#sub').textContent(),/^Daily #30/);
    await page.locator('#help').click();
    assert.equal(await page.locator('#helpdlg h2').textContent(),originalHelp);
    assert.match(await page.locator('#helpdlg').innerText(),/The tighter your range, the more points/i);
    await page.getByRole('button',{name:"LET'S PLAY"}).click();
    // Go for diamond: one typed box, no track, and Lock it in waits for a number
    await page.getByRole('button',{name:'Go for diamond'}).click();
    assert.equal(await page.locator('.rzoom').isVisible(),false);
    assert.equal(await page.locator('#gin').getAttribute('placeholder'),'0');
    assert.equal(await page.locator('#gobtn').isDisabled(),true);
    await page.getByRole('button',{name:'Range',exact:true}).click();
    assert.equal(await page.locator('#gin-hi').inputValue(),'10,000','back to Range restores the last range');
    // typing a Max below Min never makes an empty range
    await page.locator('#gin-lo').fill('400'); await page.locator('#gin-hi').fill('300'); await page.locator('#gin-hi').press('Enter');
    assert(Number((await page.locator('#gin-lo').inputValue()).replace(/,/g,'')) < 300);
    await page.locator('#gin-lo').fill('1'); await page.locator('#gin-lo').press('Enter'); await page.locator('#gin-hi').fill('10000'); await page.locator('#gin-hi').press('Enter');
    const out=process.env.OUT;
    if(out){await page.evaluate(()=>document.fonts.ready);await page.screenshot({path:out+'/range-'+width+'-entry.png',fullPage:true});}
    for (const [i,[lo,hi,tier,pts]] of rounds.entries()) {
      if (lo === '=') { await page.getByRole('button',{name:'Go for diamond'}).click(); await page.locator('#gin').fill(hi); await page.locator('#gin').press('Enter'); }
      else { if (lo) { await page.locator('#gin-lo').fill(lo); await page.locator('#gin-hi').fill(hi); } await page.locator('#gobtn').click(); }
      await page.locator('.reveal').waitFor({timeout:35000});
      assert.match(await page.locator('.scorebox').innerText(),new RegExp(tier+'\\s*'+pts,'i'));
      assert.equal(await page.locator('.td-c.mine').count(),1);
      assert.equal(await page.locator('.td-c').count(),6);
      const said = await page.locator('.you').textContent();
      if(i===0) assert.match(said,/^You said 11→Diamond/);
      if(i===4) assert.match(said,/^You said 1 to 10,000→Bronze/);
      if(i===5) assert.match(said,/^You said 6→Bust/);
      assert.equal(await page.locator('.reveal .fact').count(),0);
      assert.equal(await page.locator('.src').count(),1);
      assert(await page.evaluate(()=>document.documentElement.scrollWidth<=window.innerWidth+1),'no horizontal overflow');
      if(out && [0,4,5].includes(i)) await page.screenshot({path:out+'/range-'+width+'-answer-'+(i+1)+'.png'});
      if(i===0 && width<400){await page.reload(); await page.locator('#next').waitFor(); assert.match(await page.locator('.you').textContent(),/Diamond/);}
      assert.equal(await page.locator('#next').textContent(),i===5?'SEE MY SCORE ▸':'NEXT QUESTION ▸');
      await page.locator('#next').click();
    }
    assert.equal(await page.locator('#bigt').textContent(),'316');
    await page.locator('.curve svg').waitFor();
    assert.match(await page.locator('.place').textContent(),/in the preview/);
    for (const selector of ['#share','#cal-open','#cd']) assert.equal(await page.locator(selector).count(),1);
    if(out) await page.screenshot({path:out+'/range-'+width+'-results.png'});
    if(width>400) assert.equal((await page.evaluate(()=>window.__pops)).length,5,'existing tier animations');
    if(width>400) assert.deepEqual(await page.evaluate(()=>window.__bust),['BUST!']);
    assert.deepEqual(errors,[]);
    assert(!requests.some(p=>p.startsWith('/api/')&&!p.startsWith('/api/range-preview/')),'no daily APIs');
    assert.equal(await page.evaluate(()=>localStorage.getItem('kytheros:v1')),null);
    assert.deepEqual(await context.cookies(),[]);
    await context.close(); console.log('PASS: '+width+'px original daily UI and six range-scored rounds');
  }
} finally { await chrome.close(); }

import assert from 'node:assert/strict';
import {spawn} from 'node:child_process';
import {once} from 'node:events';
import {createServer} from 'node:net';
import {chromium} from 'playwright-core';
import {TIMED_FIRST_DAY} from './turn-clock.mjs';

const portPicker=createServer().listen(0,'127.0.0.1');
await once(portPicker,'listening');
const {port}=portPicker.address();
await new Promise(resolve=>portPicker.close(resolve));
const origin='http://localhost:'+port;
const child=spawn(process.execPath,['dev.mjs'],{cwd:new URL('.',import.meta.url),env:{...process.env,PORT:String(port)},stdio:['ignore','pipe','inherit']});
let browser;
try{
  await Promise.race([once(child.stdout,'data'),once(child,'exit').then(()=>{throw Error('Local Ladder did not start');})]);
  const chrome=process.env.CHROMIUM_BIN?null:(await import(process.env.SPARTICUZ_CHROMIUM||'@sparticuz/chromium')).default;
  browser=await chromium.launch({executablePath:process.env.CHROMIUM_BIN||await chrome.executablePath(),args:['--no-sandbox',...(chrome?.args??[])]});
  const flow=async(width)=>{
    const ctx=await browser.newContext({viewport:{width,height:844},reducedMotion:width===320?'reduce':'no-preference',hasTouch:width<800});
    try{
      const page=await ctx.newPage();
      const errors=[];
      page.on('pageerror',err=>errors.push(err.message));
      await page.goto(origin+'/?preview='+TIMED_FIRST_DAY);
      const input=page.locator('#guess'), dial=page.locator('#turn-clock'), number=page.locator('#clock-seconds');
      await input.waitFor();
      assert.equal(await dial.isVisible(),false);
      assert.match(await page.locator('#tip').innerText(),/First answer untimed/);
      const submit=async guess=>{
        const result=page.waitForResponse(x=>x.url().endsWith('/api/guess'));
        await input.fill(guess); await input.press('Enter');
        return (await result).json();
      };
      const first=(await submit('Wyoming')).run;
      await dial.waitFor();
      assert.equal(first.score,1);
      assert.ok(+await number.innerText()>=14);
      if(width===320){
        await page.evaluate(()=>{document.body.classList.add('keys-up','keys-tight');document.documentElement.style.setProperty('--keyboard-room','270px')});
        const [ring,field,scene]=await Promise.all([dial.boundingBox(),input.boundingBox(),page.locator('.diorama').boundingBox()]);
        assert.ok(ring&&field&&scene&&field.width>=150&&field.y+field.height-scene.y<270);
        assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth),width);
      }
      await page.waitForFunction(()=>+document.querySelector('#clock-seconds').textContent<=13);
      assert.equal((await submit('Atlantis')).run.deadline,first.deadline);
      await page.reload();await dial.waitFor();
      assert.ok(+await number.innerText()<=13,'reload must not restart the countdown');
      const second=(await submit('Vermont')).run;
      assert.equal(second.score,2);
      assert.ok(second.deadline>first.deadline);
      assert.ok(+await number.innerText()>=14);
      assert.deepEqual(errors,[]);
      if(width!==390)return;
      await page.waitForFunction(()=>document.querySelector('#turn-clock').classList.contains('is-urgent'),{},{timeout:16000});
      await page.locator('#result-title').waitFor({timeout:18000});
      assert.match(await page.locator('#result-desc').innerText(),/Time’s up. Your score is saved/);
      assert.equal(await page.locator('#result-title').innerText(),'2 states');
      assert.equal(await dial.isVisible(),false);
      await page.reload();await page.locator('#result-title').waitFor();
      assert.equal(await page.locator('#result-title').innerText(),'2 states');
      assert.deepEqual(errors,[]);
    }finally{await ctx.close();}
  };
  await Promise.all([320,390,1024].map(flow));
  console.log('Countdown, retry, reload, renewal, and timeout passed in mobile/desktop Chromium.');
}finally{await browser?.close();child.kill();}

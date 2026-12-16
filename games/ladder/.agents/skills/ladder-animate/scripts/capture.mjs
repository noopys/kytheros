// Capture the real app in a fresh local browser. No preview-only animation hooks.
import {chromium} from 'playwright-core';
import {mkdirSync,mkdtempSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import assert from 'node:assert/strict';
import bank from '../../../../puzzles.mjs';

const day=Number(process.argv[2]);
assert.ok(Number.isInteger(day)&&bank[day-1],'Pass a day number from puzzles.mjs');
const puzzle=bank[day-1], round=puzzle.rounds[0];
const answers=[...new Map(round.entries.map(entry=>[entry.value,entry.name])).values()];
if(round.direction==='asc')answers.reverse();
const moves=Math.min(answers.length,Number(process.argv[3]||2));
assert.ok(Number.isInteger(moves)&&moves>0,'Pass a positive number of moves');
const dir=process.env.CAPTURE_DIR||mkdtempSync(join(tmpdir(),'ladder-review-'));
mkdirSync(dir,{recursive:true});
const origin='http://localhost:'+Number(process.env.PORT||5173);
const prefix=join(dir,'day-'+day+'-');
console.log('Recording in',dir);
const browser=await chromium.launch({executablePath:process.env.CHROMIUM_BIN||undefined});
const errors=[];
try{
  for(const width of [390,320,980]){
    const normal=width===390, viewport={width,height:844};
    const context=await browser.newContext({
      viewport,deviceScaleFactor:1,reducedMotion:normal?'no-preference':'reduce',
      ...(normal&&process.env.NO_VIDEO!=='1'?{recordVideo:{dir,size:viewport}}:{})
    });
    await context.route('**/*',route=>new URL(route.request().url()).origin===origin&&!route.request().url().endsWith('/__changes')?route.continue():route.abort());
    const page=await context.newPage();
    page.setDefaultTimeout(5000);
    page.on('pageerror',e=>errors.push(e.message));
    await page.goto(origin+'/?preview='+day);
    const field=page.locator('#guess'), stage=page.locator('#daily-scene'), art=page.locator('.diorama');
    await field.waitFor();
    await page.waitForSelector('.modeled #miniature[data-pose="0"]');
    await page.evaluate(()=>document.fonts.ready);
    assert.equal(await page.locator('#title').textContent(),puzzle.title,'Wrong day. Is the local preview running?');
    const frame=async label=>art.screenshot({path:prefix+width+'-'+label+'.png'});
    await page.screenshot({path:prefix+width+'-page.png'});
    await frame('start');
    const play=async name=>{
      await field.fill(name);
      const reply=page.waitForResponse(r=>r.url().endsWith('/api/guess'));
      await field.press('Enter');
      return (await reply).status();
    };
    assert.equal(await play('unrecognized test item'),422);
    await page.locator('#feedback').waitFor();
    assert.equal(await stage.getAttribute('data-score'),'0');
    assert.equal(await page.locator('.scene-move').count(),0);
    for(let i=1;i<=moves;i++){
      assert.equal(await play(answers[i-1]),200,'Unexpected response on move '+i);
      await page.locator('#daily-scene[data-score="'+i+'"]').waitFor({state:'attached'});
      await page.waitForSelector('.modeled #miniature[data-pose="'+i+'"]');
      assert.equal(await page.locator('#miniature').getAttribute('data-moving'),String(normal));
      if(normal){
        const began=Date.now();
        for(const t of [120,430,750,1150,1560]){
          await page.waitForTimeout(Math.max(0,began+t-Date.now()));
          await frame('move-'+i+'-'+(Date.now()-began)+'ms');
        }
        await page.waitForFunction(()=>!document.querySelector('.scene-move'));
      }else{
        assert.equal(await page.locator('.scene-move').count(),0);
        assert.equal(await art.evaluate(el=>el.getAnimations({subtree:true}).length),0,'Reduced motion must settle');
      }
      await frame('held-'+i);
      assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth),width,'Overflow at '+width);
    }
    await page.reload();
    await page.locator('#daily-scene[data-score="'+moves+'"]').waitFor({state:'attached'});
    await page.evaluate(()=>document.fonts.ready);
    assert.equal(await page.locator('.scene-move').count(),0);
    await page.waitForSelector('.modeled #miniature[data-pose="'+moves+'"][data-moving="false"]');
    await frame('restore');
    // A fast player must still see the first action reach contact.
    if(normal&&answers.length>=2){
      await page.goto(origin+'/?preview='+day+'&reset=1');
      await page.waitForSelector('.modeled #miniature[data-pose="0"]');
      assert.equal(await play(answers[0]),200);
      await page.waitForSelector('#miniature[data-moving="true"]');
      await page.waitForTimeout(550);
      await frame('quick-before');
      assert.equal(await play(answers[1]),200);
      await page.locator('#daily-scene[data-score="2"]').waitFor({state:'attached'});
      assert.equal(await page.locator('#miniature').getAttribute('data-pose'),'1','Interrupted first action');
      await frame('quick-after');
      await page.waitForSelector('#miniature[data-pose="2"][data-moving="true"]');
      await page.waitForSelector('#miniature[data-moving="false"]');
      await frame('quick-settled');
    }
    const video=page.video();
    await context.close();
    if(video){await video.saveAs(prefix+'turn.webm');await video.delete();}
  }
  assert.deepEqual(errors,[]);
  console.log('Captured opening, retry, '+moves+' move(s), holds and restore at phone and desktop sizes.');
}finally{await browser.close();}

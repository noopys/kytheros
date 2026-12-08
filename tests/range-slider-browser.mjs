// Run against a built local Worker with D1 migrations applied. Never posts to production.
import assert from 'node:assert/strict';
import { mkdirSync } from 'node:fs';
import { chromium } from 'playwright-core';
import { wholeNumber } from '../src/range-input.js';

const base = new URL(process.env.BASE || 'http://127.0.0.1:8787');
assert(['127.0.0.1', 'localhost', '[::1]'].includes(base.hostname), 'Local Worker only.');
const chrome = await chromium.launch({ executablePath: process.env.CHROME,
  args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
const center = async locator => {
  const r = await locator.boundingBox();
  assert(r && r.width && r.height, 'visible touch control');
  return { x: r.x + r.width / 2, y: r.y + r.height / 2 };
};
// Trusted, browser-dispatched touch events exercise capture, scrolling, and overlap selection.
async function drag(cdp, from, to) {
  const contact = (x, y) => [{x, y, id: 1, radiusX: 5, radiusY: 5}];
  await cdp.send('Input.dispatchTouchEvent', {type: 'touchStart', touchPoints: contact(from.x, from.y)});
  for (let i = 1; i <= 12; i++)
    await cdp.send('Input.dispatchTouchEvent', {type: 'touchMove', touchPoints:
      contact(from.x + (to.x-from.x)*i/12, from.y + (to.y-from.y)*i/12)});
  await cdp.send('Input.dispatchTouchEvent', {type: 'touchEnd', touchPoints: []});
}
try {
  for (const width of [320, 390]) {
    const ctx = await chrome.newContext({viewport: {width, height: width===320 ? 667 : 844},
      isMobile: true, hasTouch: true, deviceScaleFactor: 2, reducedMotion: 'reduce'});
    // Keep requests from leaving the test host, including external analytics.
    await ctx.route('**/*', r => {
      const u = new URL(r.request().url());
      return !['http:', 'https:'].includes(u.protocol) || u.origin === base.origin ? r.continue() : r.abort();
    });
    const page = await ctx.newPage(), cdp = await ctx.newCDPSession(page);
    const errors=[]; page.on('pageerror', e => errors.push(e.message));
    await page.goto(new URL('/', base).href);
    await page.locator('#gin').waitFor();
    assert.equal(await page.getByRole('slider').count(), 0, 'daily game has no slider');
    assert.equal(await page.locator('#gin-hi').count(), 0, 'daily game still has only one guess');

    await page.goto(new URL('/preview', base).href);
    const min = page.getByLabel('Min', {exact:true}), max = page.getByLabel('Max', {exact:true});
    const rail = page.locator('#range-slider'), lower = page.getByRole('slider', {name:'Min slider'}),
      upper = page.getByRole('slider', {name:'Max slider'}), exact = page.getByRole('button', {name:'Exact', exact:true});
    const read = async () => Promise.all([min,max].map(async f => wholeNumber(await f.inputValue())));
    await min.waitFor(); await rail.scrollIntoViewIfNeeded();
    const scale = await rail.innerText();
    assert.deepEqual(await read(), [null,null], 'fresh round has no suggested exact guess');
    assert(await exact.isDisabled());
    assert(await page.evaluate(()=>document.documentElement.scrollWidth<=window.innerWidth), 'no horizontal overflow');

    const shot = async name => {
      if (!process.env.OUT) return;
      mkdirSync(process.env.OUT, {recursive:true});
      await page.evaluate(()=>document.fonts.ready);
      await page.screenshot({path:process.env.OUT+'/slider-'+width+'-'+name+'.png'});
    };
    await shot('fresh');
    const freshLow = await center(lower), freshHigh = await center(upper);
    const point = t => ({x:freshLow.x+(freshHigh.x-freshLow.x)*t, y:freshLow.y});
    // Vertical swipes over the rail should scroll normally, not set a guess.
    await drag(cdp, point(.4), {...point(.4), y:point(.4).y-55});
    assert.deepEqual(await read(), [null,null]);
    await rail.scrollIntoViewIfNeeded();
    const railTap = await center(lower), railFar = await center(upper);
    await page.touchscreen.tap(railTap.x+.42*(railFar.x-railTap.x), railTap.y);
    const initial = await read(); assert(initial[0] !== null && initial[0]===initial[1], 'first tap sets an exact guess');
    await min.fill(''); await max.fill('');
    await rail.scrollIntoViewIfNeeded();
    const a = await center(lower), b = await center(upper);
    await drag(cdp, {x:a.x+.2*(b.x-a.x),y:a.y},{x:a.x+.58*(b.x-a.x),y:a.y});
    const selected=await read(); assert(selected[0] !== null && Number(selected[0])<Number(selected[1]), 'first drag creates a range, received '+JSON.stringify(selected));
    await shot('selected');

    await min.fill('0'); await exact.tap();
    assert.deepEqual(await read(), ['0','0'], 'zero works in one tap');
    await shot('zero');
    await max.fill('777'); await exact.tap();
    assert.deepEqual(await read(), ['777','777'], 'one tap uses the most recently edited endpoint');
    await min.fill('9007199254740993'); await exact.tap();
    assert.deepEqual(await read(), ['9007199254740993','9007199254740993'], 'typing above the scale never rounds or clamps');

    await min.fill('12'); await max.fill(''); await rail.scrollIntoViewIfNeeded();
    const unset = await center(upper); await page.touchscreen.tap(unset.x,unset.y);
    assert.deepEqual(await read(), ['12','10000'], 'tap the unset endpoint to use its value');
    await min.fill('5127'); await max.fill('5128'); await rail.scrollIntoViewIfNeeded();
    const tight = await center(upper); await drag(cdp,tight,{x:tight.x+14,y:tight.y});
    let [tightLo,tightHi] = await read();
    assert(tightLo === '5127' && Number(tightHi)>5128, 'the upper handle of a narrow unequal range is separately draggable');
    await min.fill('100'); await max.fill('100');
    await rail.scrollIntoViewIfNeeded();
    const r = await rail.boundingBox();
    const minCenter = await center(lower);
    await drag(cdp, minCenter, {x:minCenter.x-r.width*.13, y:minCenter.y});
    let [lo,hi] = await read();
    assert(lo !== null && Number(lo) < 100 && hi === '100', 'left drag reopens an exact range without moving Max');
    await min.fill('100'); await max.fill('100');
    await rail.scrollIntoViewIfNeeded();
    const maxCenter = await center(upper);
    await drag(cdp, maxCenter, {x:maxCenter.x+r.width*.13, y:maxCenter.y});
    [lo,hi] = await read();
    assert(lo === '100' && Number(hi) > 100, 'right drag reopens an exact range without moving Min');
    // An ordinary tap in the open space near Max adjusts it, no precision grab required.
    await min.fill('0'); await max.fill('10000');
    await rail.scrollIntoViewIfNeeded();
    const start = await center(lower), end = await center(upper);
    await page.touchscreen.tap(start.x + (end.x-start.x)*.87, (start.y+end.y)/2);
    [lo,hi] = await read();
    assert(lo==='0' && +hi > 1000 && +hi < 10000, 'tap in the compressed region adjusts Max');
    // One-unit adjustment must still work at the high end of the nonlinear scale.
    await max.fill('5127'); await upper.focus(); await upper.press('ArrowRight');
    assert.deepEqual(await read(), ['0','5128'], 'keyboard can select individual high numbers');

    await min.fill('11'); await exact.tap();
    const submitted = page.waitForRequest(req => new URL(req.url()).pathname === '/api/range-preview/guess' && req.method()==='POST');
    await page.locator('#gobtn').tap(); const body = (await submitted).postDataJSON();
    assert.deepEqual([body.lo,body.hi], ['11','11']);
    await page.locator('.reveal').waitFor({timeout:35000});
    assert.match(await page.locator('.scorebox').innerText(), /Diamond\s*100/i, 'single-number hit is still perfect');
    await page.locator('#next').tap(); await min.waitFor();
    assert.deepEqual(await read(), [null,null], 'no previous guess leaks into the next round');
    assert(await exact.isDisabled());
    assert.equal(await rail.innerText(), scale, 'scale and labels stay unchanged across questions');
    assert.deepEqual(errors,[]);
    await ctx.close(); console.log('PASS: '+width+'px mobile range slider, trusted touch and exact submission.');
  }
} finally { await chrome.close(); }

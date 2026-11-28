// Full-turn recorder (fake clock, deterministic 30 fps, real local UI, /api mocked, fake answer). usage: node rec.mjs OUTDIR GUESS [stillTimes=comma] [onlyStills=1]
import { open } from './common.mjs'; import fs from 'fs';
const OUT = process.argv[2]; const GUESS = process.argv[3] || '47'; const STILLS = (process.argv[4] || '').split(',').filter(Boolean).map(Number); const ONLY = !!process.argv[5];
const FPS = 30, DT = 1000 / FPS; fs.rmSync(OUT, { recursive: true, force: true }); fs.mkdirSync(OUT, { recursive: true });
const errs = []; const { b, p } = await open({ errs });
await p.clock.install(); await p.goto('http://127.0.0.1:5461/');
await p.waitForSelector('#gin'); await p.fill('#gin', '1'); await p.click('#gobtn'); await p.waitForSelector('#next'); await p.waitForTimeout(800); await p.click('#next');
await p.waitForSelector('#gin'); await p.evaluate(() => document.activeElement?.blur()); await p.waitForTimeout(1500);
await p.evaluate(() => Promise.all([import('/src/anim/n25-edison.js'), import('/src/anim/inline.js')])); await p.evaluate(() => document.fonts.ready);
const now0 = await p.evaluate(() => Date.now()); await p.clock.pauseAt(now0 + 500);
await p.evaluate(() => { window.__vt = 0; window.__stepAnims = () => { for (const a of document.getAnimations()) { if (!a.__tag) { a.__tag = 1; a.__base = a.currentTime || 0; a.__born = window.__vt; a.playbackRate = 1e-6; } a.currentTime = a.__base + (window.__vt - a.__born); } }; window.__stepAnims(); });
let f = 0, acc = 0;
const T = async (name, pr) => { let to; const r = await Promise.race([pr, new Promise((_, rej) => { to = setTimeout(() => rej(new Error('HANG ' + name + ' at frame ' + f)), 90000); })]); clearTimeout(to); return r; };
let doShot = true;
const shot = async () => { if (!doShot) { f++; return; } await T('screenshot', p.screenshot({ path: `${OUT}/f${String(f).padStart(4, '0')}.png`, timeout: 120000 })); f++; };
const step = async () => { acc += DT; const ms = Math.round(acc); acc -= ms; await T('runFor', p.clock.runFor(ms)); await T('stepAnims', p.evaluate((ms) => { window.__vt += ms; window.__stepAnims(); }, ms)); await new Promise(r => setTimeout(r, 5)); await shot(); };
const hold = async (sec) => { for (let i = 0; i < Math.round(sec * FPS); i++) await step(); };
const log = (s) => console.log(`[${(f / FPS).toFixed(2)}s] ${s}`);
if (ONLY) doShot = false;
await shot(); log('card, empty'); if (!ONLY) await hold(0.6);
if (!ONLY) { await p.evaluate(() => document.getElementById('gin').focus()); log('tap input'); await hold(0.35); for (const ch of GUESS) { await p.keyboard.type(ch); await hold(0.22); } await hold(0.35); }
else await p.fill('#gin', GUESS);
await p.evaluate(() => { document.activeElement?.blur(); document.getElementById('gobtn').click(); }); log('tap STACK IT');
const tStack = f;
while (!(await p.evaluate(() => !!document.querySelector('.kyi')))) { await step(); if (f - tStack > 90) throw new Error('anim never started'); }
const animStart = f; log('anim started'); const counts = []; const names = {};
while (await p.evaluate(() => !!document.querySelector('.kyi'))) {
  const k = f - animStart; const tt = k / FPS; if (ONLY) doShot = STILLS.some((s) => Math.abs(s - tt) < DT / 2000 + 1e-6) ; 
  if (doShot && ONLY) names[f] = tt;
  counts.push(await p.evaluate(() => document.querySelector('.kyi-count b')?.textContent)); await step(); }
log(`anim ended (${((f - animStart) / FPS).toFixed(2)} s); counts ${counts[0]} .. ${counts.at(-1)}`);
if (!ONLY) { await T('next', p.waitForSelector('#next')); await hold(2.4); log('reveal shown'); await p.evaluate(() => document.getElementById('next').click()); log('tap NEXT'); await hold(1.3); log('end'); }
await b.close(); fs.writeFileSync(`${OUT}/meta.json`, JSON.stringify({ frames: f, animStart, fps: FPS, counts, names, errs }));
console.log('errors:', errs.filter(e => !/403/.test(e)));

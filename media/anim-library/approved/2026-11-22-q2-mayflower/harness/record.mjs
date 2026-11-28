// Full-turn recording of Q2 in the real local game UI with a fake clock (deterministic 30 fps). /api mocked; Q2 faked as 140.
import { open } from './common.mjs'; import fs from 'fs';
const OUT = process.argv[2] || '/tmp/ky-n22q2/rec'; const GUESS = process.argv[3] || '64'; const FPS = 30, DT = 1000 / FPS;
fs.rmSync(OUT, { recursive: true, force: true }); fs.mkdirSync(OUT, { recursive: true });
const { b, p, errs } = await open();
await p.clock.install({ time: new Date('2026-11-22T10:00:00-08:00') });
await p.goto('http://127.0.0.1:5322/?hq');
await p.waitForSelector('#gin'); await p.fill('#gin', '80'); await p.click('#gobtn'); await p.waitForSelector('#next', { timeout: 30000 }); await p.waitForTimeout(1500); await p.click('#next');
await p.waitForSelector('#gin'); await p.evaluate(() => document.activeElement?.blur()); await p.waitForTimeout(1500);
await p.evaluate(() => import('/src/anim/q2-mayflower.js')); await p.evaluate(() => document.fonts.ready);
const now0 = await p.evaluate(() => Date.now()); await p.clock.pauseAt(now0 + 500);
await p.evaluate(() => { window.__vt = 0; window.__stepAnims = () => { for (const a of document.getAnimations()) { if (!a.__tag) { a.__tag = 1; a.__base = a.currentTime || 0; a.__born = window.__vt; a.playbackRate = 1e-6; } a.currentTime = a.__base + (window.__vt - a.__born); } }; window.__stepAnims(); });
let f = 0, acc = 0;
const T = async (name, pr) => { let to; const r = await Promise.race([pr, new Promise((_, rej) => { to = setTimeout(() => rej(new Error('HANG ' + name + ' at frame ' + f)), 90000); })]); clearTimeout(to); return r; };
const shot = async () => { await T('screenshot', p.screenshot({ path: `${OUT}/f${String(f).padStart(4, '0')}.png` })); f++; };
const step = async () => { acc += DT; const ms = Math.round(acc); acc -= ms; await T('runFor', p.clock.runFor(ms)); await T('stepAnims', p.evaluate((ms) => { window.__vt += ms; window.__stepAnims(); }, ms)); await new Promise(r => setTimeout(r, 5)); await shot(); };
const hold = async (sec) => { for (let i = 0; i < Math.round(sec * FPS); i++) await step(); };
const log = (s) => console.log(`[${(f / FPS).toFixed(2)}s] ${s}`);
await shot(); log('Q2 card, empty'); await hold(0.6);
await p.evaluate(() => document.getElementById('gin').focus()); log('tap input'); await hold(0.35);
for (const ch of GUESS) { await p.keyboard.type(ch); log('type ' + ch); await hold(0.22); }
await hold(0.35);
await p.evaluate(() => { document.activeElement?.blur(); document.getElementById('gobtn').click(); }); log('tap STACK IT');
let animStart = -1; const counts = [];
for (let i = 0; i < 400; i++) { await step(); const st = await p.evaluate(() => ({ on: !!document.querySelector('.kyi'), c: document.querySelector('.kyi-count b')?.textContent, bd: document.querySelector('.kyi-badge')?.dataset.kind }));
  if (st.on && animStart < 0) { animStart = f - 1; log('anim started'); } if (st.on) counts.push(st.c); if (animStart >= 0 && !st.on) break; }
log(`anim ended (${((f - animStart) / FPS).toFixed(2)} s) counts ${counts[0]}..${counts.at(-1)} (${new Set(counts).size} values)`);
await T('next', p.waitForSelector('#next')); await hold(2.4); log('reveal shown');
await p.evaluate(() => document.getElementById('next').click()); log('tap NEXT'); await hold(1.3); log('end');
console.log('errors:', errs.filter(e => !/favicon/.test(e)));
await b.close(); fs.writeFileSync(`${OUT}/meta.json`, JSON.stringify({ frames: f, animStart, fps: FPS }));

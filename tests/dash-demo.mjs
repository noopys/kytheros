// LOCAL demo recordings (wrangler dev :8787 with today's question loaded locally). Nothing touches production.
import { chromium } from 'playwright-core';
import fs from 'node:fs';
const BASE = process.env.BASE || 'http://localhost:8799', OUT = '/workspace/kytheros-anim-library/dash-demo';
const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome' });
// a + b are enrolled and open their personal link (/d/<token>); c is a brand-new visitor on plain /dash typing phone + name
const players = [['a-winner', '(303) 555-0141', 'Logan', '39,619', true], ['b-late-right', '(303) 555-0142', 'Maya', '39,650', true], ['c-late-wrong', '(303) 555-0143', 'Theo', '41,200', false]];
const TOK = {};
for (const [, ph, name, , link] of players) if (link) TOK[name] = (await (await fetch(BASE + '/api/dash/enroll', { method: 'POST', headers: { 'content-type': 'application/json', 'user-agent': 'demo-' + name }, body: JSON.stringify({ phone: ph, name, consent: true }) })).json()).token;
for (const [label, ph, name, guess, link] of players) {
  const ctx = await b.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true });
  const p = await ctx.newPage();
  const FR = `/tmp/dash-frames/${label}`; fs.rmSync(FR, { recursive: true, force: true }); fs.mkdirSync(FR, { recursive: true });
  let n = 0, rec = false; const t0 = Date.now(); const times = [];
  const loop = (async () => { while (true) { if (rec) { const f = `${FR}/${String(n).padStart(4, '0')}.png`; try { await p.screenshot({ path: f }); times.push(Date.now()); n++; } catch { break; } } else await new Promise(r => setTimeout(r, 30)); if (rec === null) break; } })();
  await p.addInitScript((s) => localStorage.setItem('kytheros:v1', JSON.stringify(s)), { seenHelp: 1, playerId: 'demo-' + label + '-0000000000', dash: { tries: {} } });
  await p.goto(BASE + (link ? '/d/' + TOK[name] : '/dash'), { waitUntil: 'networkidle' }); rec = true; await p.waitForTimeout(1200);
  await p.screenshot({ path: `${OUT}/${label}-1-question.png` });
  if (!link) { await p.locator('#dash-tel').pressSequentially(ph.replace(/\D/g, ''), { delay: 60 }); await p.locator('#dash-nm').pressSequentially(name, { delay: 80 }); }
  await p.locator('#gin').pressSequentially(guess.replace(/\D/g, ''), { delay: 110 }); await p.waitForTimeout(500);
  await p.click('#gobtn'); await p.waitForTimeout(label === 'a-winner' ? 3600 : 1800);
  await p.screenshot({ path: `${OUT}/${label}-2-result.png` });
  await p.evaluate(() => window.scrollTo({ top: document.body.scrollHeight, behavior: 'smooth' })); await p.waitForTimeout(1500);
  await p.screenshot({ path: `${OUT}/${label}-3-result-full.png`, fullPage: true });
  rec = null; await loop; await ctx.close();
  const fps = Math.max(2, Math.round(n / ((times.at(-1) - times[0]) / 1000)));
  (await import('node:child_process')).execSync(`ffmpeg -y -loglevel error -framerate ${fps} -i ${FR}/%04d.png -vf "scale=780:-2" -c:v libx264 -pix_fmt yuv420p -movflags +faststart ${OUT}/${label}.mp4`);
  console.log(label, (await (await fetch(BASE + '/api/dash')).json()).state);
}
await b.close();

// Share-button microinteraction test. Usage: GAME=madeof|kytheros BASE=http://127.0.0.1:8080 TAG=new node test.mjs
import { chromium, devices } from '/workspace/made-of/node_modules/playwright-core/index.mjs';
import fs from 'node:fs';
const GAME = process.env.GAME, BASE = process.env.BASE, TAG = process.env.TAG || 'new';
const OUT = process.env.OUT || '/workspace/share-anim/out'; fs.mkdirSync(OUT, { recursive: true });
const CHROME = '/usr/bin/google-chrome';
const KEY = GAME === 'madeof' ? 'madeof:v1' : 'kytheros:v1';
let fails = 0; const check = (c, m) => { console.log((c ? '  ok  ' : '  FAIL') + ' ' + m); if (!c) fails++; };
const post = (p, b) => fetch(BASE + p, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(b) }).then(r => r.json());
const VIEWS = { mobile: { ...devices['iPhone 13'], viewport: { width: 390, height: 844 } }, desktop: { viewport: { width: 1280, height: 860 } } };
const browser = await chromium.launch({ executablePath: CHROME, args: ['--font-render-hinting=none'] });

async function newCtx(view, extra = {}) {
  const ctx = await browser.newContext({ ...VIEWS[view], timezoneId: 'America/Los_Angeles', locale: 'en-US', ...extra });
  await ctx.grantPermissions(['clipboard-read', 'clipboard-write'], { origin: BASE });
  // NOSTATS=1: block the only endpoints that write player/share rows, so production test plays leave no stats.
  if (process.env.NOSTATS) { globalThis.__blocked ||= 0; await ctx.route(/\/api\/(score|share)(\?|$)/, r => { globalThis.__blocked++; return r.abort(); }); }
  await ctx.addInitScript(() => {
    window.__vib = []; navigator.vibrate = (p) => (window.__vib.push(p), true);
    // Count share-sheet calls and which clipboard API was used.
    window.__shareCalls = 0; navigator.share = async () => { window.__shareCalls++; };
    window.__clip = { write: 0, writeText: 0, exec: 0 };
    const c = navigator.clipboard;
    if (c) { const w = c.write?.bind(c), wt = c.writeText?.bind(c);
      c.write = (...a) => { window.__clip.write++; return window.__failClip ? Promise.reject(new Error('blocked')) : w(...a); };
      c.writeText = (...a) => { window.__clip.writeText++; return window.__failClip ? Promise.reject(new Error('blocked')) : wt(...a); }; }
    const ex = document.execCommand.bind(document);
    document.execCommand = (cmd, ...r) => { if (cmd === 'copy') window.__clip.exec++; return ex(cmd, ...r); };
  });
  return ctx;
}
function watch(page) {
  const errs = [];
  page.on('pageerror', e => errs.push('pageerror: ' + e.message));
  page.on('console', m => { if (m.type() === 'error' && !(process.env.NOSTATS && m.text() === 'Failed to load resource: net::ERR_FAILED')) errs.push('console: ' + m.text()); });
  // With NOSTATS the only failed requests allowed are the deliberately blocked /api/score and /api/share.
  page.on('requestfailed', r => { if (!(process.env.NOSTATS && /\/api\/(score|share)(\?|$)/.test(new URL(r.url()).pathname))) errs.push('requestfailed: ' + r.url()); });
  return errs;
}

async function playToEnd(view) {
  const ctx = await newCtx(view); const page = await ctx.newPage(); const pStart = Date.now(); const errs = watch(page);
  await page.goto(BASE + '/', { waitUntil: 'load' });
  if (GAME === 'madeof') {
    await page.waitForSelector('#dlg-help[open]'); await page.click('#dlg-help .close'); await page.waitForTimeout(500);
    await page.click('#play');
    const n = (await (await fetch(BASE + '/api/puzzle')).json()).parts.length;
    const qs = ['Chin', 'Austral', 'Indon', 'Brazi', 'Chil', 'Russ'];
    for (let i = 0; i < n; i++) {
      await page.waitForSelector('#lock'); await page.fill('#search', qs[i]);
      await page.waitForSelector('#results li'); await page.click('#results li >> nth=0');
      await page.click('#lock'); await page.waitForSelector('.reveal'); await page.waitForTimeout(300); await page.click('#next');
    }
    await page.waitForSelector('.end-actions #share');
  } else {
    const day = Number(await page.evaluate(() => document.querySelector('#sub').textContent.match(/#(\d+)/)[1]));
    await page.click('#helpdlg .go');
    for (let i = 0; i < 6; i++) {
      const a = (await post('/api/guess', { day, i, guess: 0 })).answer;
      await page.waitForSelector('#gin'); await page.fill('#gin', String(Math.max(1, Math.floor(a * 0.8))));
      await page.click('#gobtn'); await page.waitForSelector('.reveal'); await page.waitForTimeout(1700); await page.click('#next');
    }
    await page.waitForSelector('.res #share');
  }
  await page.waitForTimeout(3500);
  const ls = await page.evaluate((k) => localStorage.getItem(k), KEY);
  await ctx.close();
  return { ls, errs };
}

async function shareRun(view, ls, { reduced = false, video = false, webShare = false, failClip = false } = {}) {
  const extra = {};
  if (reduced) extra.reducedMotion = 'reduce';
  if (video) extra.recordVideo = { dir: OUT + '/raw', size: VIEWS[view].viewport };
  const ctx = await newCtx(view, extra);
  await ctx.addInitScript(([k, v]) => { localStorage.setItem(k, v); }, [KEY, ls]);
  if (failClip) await ctx.addInitScript(() => { window.__failClip = true; });
  if (webShare) await ctx.addInitScript(() => { window.__shared = []; navigator.share = async (d) => { window.__shared.push(d); }; Object.defineProperty(navigator, 'clipboard', { value: { writeText: () => Promise.reject(new Error('no')) } }); });
  const page = await ctx.newPage(); const pStart = Date.now(); const errs = watch(page);
  await page.goto(BASE + '/', { waitUntil: 'load' });
  if (GAME === 'madeof') { await page.waitForSelector('#play'); await page.click('#play'); }
  await page.waitForSelector('#share');
  if (GAME === 'madeof') await page.waitForTimeout(3200);
  await page.evaluate(() => document.fonts.ready);
  await page.locator('#share').scrollIntoViewIfNeeded();
  await page.evaluate(() => window.scrollBy(0, Math.max(0, document.querySelector('#share').getBoundingClientRect().top - innerHeight * 0.55)));
  await page.waitForTimeout(video ? 1800 : 400);
  const geo = () => page.evaluate(() => { const b = document.querySelector('#share'); const n = b.parentElement.nextElementSibling || b.nextElementSibling; return { w: b.offsetWidth, h: b.offsetHeight, top: b.offsetTop, next: n ? n.getBoundingClientRect().top + scrollY : null, label: b.classList.contains('sfx-on') ? b.querySelector('.sfx-done').innerText.trim() : (b.querySelector('.sfx-label') || b).innerText.trim() }; });
  const before = await geo();
  const box = await page.locator('#share').boundingBox();
  const t0 = Date.now();
  await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
  await page.mouse.down();
  await page.waitForTimeout(95);
  const pressed = await page.evaluate(() => ({ cls: document.querySelector('#share').className, scale: getComputedStyle(document.querySelector('#share')).scale }));
  await page.waitForTimeout(20);
  await page.mouse.up();
  const sample = [];
  for (let i = 0; i < 8; i++) { await page.waitForTimeout(60); sample.push(await page.evaluate(() => ({ on: document.querySelector('#share').classList.contains('sfx-on'), parts: document.querySelectorAll('.sfx-p').length }))); }
  const mid = await geo();
  if (video) await page.screenshot({ path: `${OUT}/${GAME}-${view}-copied.png` });
  await page.waitForTimeout(2200);
  const after = await geo();
  const clip = webShare ? (await page.evaluate(() => window.__shared[0]?.text || '')) : await page.evaluate(() => navigator.clipboard.readText()).catch(() => '');
  const res = await page.evaluate(() => ({ coarse: matchMedia('(pointer: coarse)').matches, shareCalls: window.__shareCalls, clipApi: window.__clip, vib: window.__vib, live: [...document.querySelectorAll('[role=status]')].map(e => e.textContent), parts: document.querySelectorAll('.sfx-p').length, preview: document.querySelector('#share-preview')?.textContent || null }));
  const vpath = video ? await page.video().path() : null;
  await ctx.close();
  const btnBox = box;
  return { before, mid, after, pressed, sample, clip, res, errs, vpath, t0, clickAt: (t0 - pStart) / 1000, btnBox };
}

const results = {};
for (const view of ['mobile', 'desktop']) {
  console.log(`\n== ${GAME} ${view} (${TAG}) ==`);
  const { ls, errs: e0 } = await playToEnd(view);
  check(!!ls, 'finished a round');
  const r = await shareRun(view, ls, { video: TAG === 'new' });
  const errs = [...e0, ...r.errs];
  console.log('      clipboard:\n' + r.clip.split('\n').map(l => '      | ' + l).join('\n'));
  results[view] = r.clip;
  const fmtOk = GAME === 'madeof'
    ? /^Made Of #\d+/.test(r.clip) && /\/s\/[2-9A-HJ-NP-Z]{5,6}$|\/r\/share$/.test(r.clip.trim())
    : r.clip.split('\n').length === 4 && /^KYTHEROS #\d+$/.test(r.clip.split('\n')[0]) && r.clip.split('\n')[1].split(' · ').length === 6 && /\/s\/[2-9A-HJ-NP-Z]{5,6}$|\/r\/share$/.test(r.clip.trim());
  check(fmtOk, 'clipboard has share text + short URL in the usual format');
  if (GAME === 'madeof') check(r.res.preview && r.clip.split('\n').slice(0, -1).join('\n') === r.res.preview.trim().split('\n').slice(0, -1).join('\n'), 'clipboard matches on-page share preview');
  check(errs.length === 0, 'no console/page errors ' + errs.join(' | '));
  if (TAG !== 'new') continue;
  check(/sfx-press/.test(r.pressed.cls) && parseFloat(r.pressed.scale) < 0.97, `instant press feedback on pointerdown (scale ${r.pressed.scale})`);
  check(r.sample.some(s => s.on), 'label morphs to Copied state');
  check(r.sample.some(s => s.parts > 0), `particle burst (max ${Math.max(...r.sample.map(s => s.parts))})`);
  check(r.res.parts === 0, 'particles cleaned up');
  check(JSON.stringify(r.res.vib) === '[12]', 'one 12ms haptic ' + JSON.stringify(r.res.vib));
  check(/Copied/i.test(r.mid.label), `mid label: "${r.mid.label}"`);
  check(r.after.label === r.before.label, `label reverts to "${r.after.label}"`);
  check(r.before.w === r.mid.w && r.before.h === r.mid.h && r.before.top === r.mid.top && r.before.next === r.mid.next, `no layout shift (${JSON.stringify([r.before, r.mid].map(g => [g.w, g.h, g.top, g.next]))})`);
  if (GAME === 'kytheros') check(r.res.live.some(t => /copied/i.test(t)), 'aria-live announcement: ' + JSON.stringify(r.res.live));
  else check(r.res.live.some(t => /Copied/i.test(t)), 'role=status toast announces: ' + JSON.stringify(r.res.live));
  if (r.vpath) { const dst = `${OUT}/${GAME}-${view}.webm`; fs.renameSync(r.vpath, dst); fs.writeFileSync(dst + '.json', JSON.stringify({ clickAt: r.clickAt, box: r.btnBox })); console.log('      video', dst, r.clickAt); }

  const rm = await shareRun(view, ls, { reduced: true });
  check(rm.sample.some(s => s.on) && rm.sample.every(s => s.parts === 0), 'reduced motion: label swap, no particles');
  check(rm.pressed.scale !== '0.95', 'reduced motion: no press scale (' + rm.pressed.scale + ')');
  check(rm.res.vib.length === 0, 'reduced motion: no haptic');
  check(rm.clip === r.clip, 'reduced motion: same clipboard text');
  check(rm.errs.length === 0, 'reduced motion: no errors ' + rm.errs.join(' | '));

  if (GAME === 'madeof') {
    check(r.res.shareCalls === 0 && rm.res.shareCalls === 0, `share sheet never called (touch=${!!VIEWS[view].hasTouch}, pointer:coarse=${r.res.coarse})`);
    check(r.res.clipApi.write === 1, 'primary copy via ClipboardItem ' + JSON.stringify(r.res.clipApi));
    const fb = await shareRun(view, ls, { failClip: true });
    check(fb.res.clipApi.exec === 1 && fb.res.shareCalls === 0, 'fallback: execCommand used, no share sheet ' + JSON.stringify(fb.res.clipApi));
    check(fb.clip === r.clip, 'fallback: clipboard text identical');
    check(/Copied/i.test(fb.mid.label) && fb.sample.some(s => s.parts > 0), `fallback: animation runs ("${fb.mid.label}")`);
    check(fb.errs.length === 0, 'fallback: no errors ' + fb.errs.join(' | '));
    continue;
  }
  const ws = await shareRun(view, ls, { webShare: true });
  check(ws.clip === r.clip || (GAME === 'kytheros' && ws.clip === r.clip), 'share sheet gets same text');
  check(/sfx-press/.test(ws.pressed.cls), 'share sheet path: press feedback');
  check(/Shared/i.test(ws.mid.label), `share sheet path label: "${ws.mid.label}"`);
  check(ws.errs.length === 0, 'share sheet path: no errors ' + ws.errs.join(' | '));
}
fs.writeFileSync(`${OUT}/${GAME}-${TAG}-clip.json`, JSON.stringify(results, null, 2));
await browser.close();
if (process.env.NOSTATS) console.log('blocked stat-writing requests:', globalThis.__blocked);
console.log(fails ? `\n${fails} FAILED` : '\nALL OK');
process.exit(fails ? 1 : 0);

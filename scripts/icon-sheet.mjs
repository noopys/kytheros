// Renders every Kytheros category block with the game's own blockCanvas, labeled, on navy.
// Usage: node scripts/icon-sheet.mjs [out.png] [points]
import { build } from 'esbuild';
import { chromium } from 'playwright-core';
const OUT = process.argv[2] || '/workspace/kytheros-icon-sheet.png';
const PTS = Number(process.argv[3] || 75);
const js = (await build({ stdin: { contents: `import * as P from './src/pixel.js'; import { ART } from './src/art.js'; window.P = P; window.ICONS = ['plane', ...Object.keys(ART)];`, resolveDir: process.cwd() }, bundle: true, write: false, format: 'iife' })).outputFiles[0].text;
const browser = await chromium.launch({ executablePath: process.env.CHROME || '/usr/bin/google-chrome' });
const page = await browser.newPage({ viewport: { width: 1400, height: 800 }, deviceScaleFactor: 1 });
await page.setContent(`<html><body style="margin:0;background:#120e2a;font:11px monospace;color:#cfd6ff">
<style>#g{display:flex;flex-wrap:wrap;gap:14px 10px;padding:14px;align-items:flex-end;width:1372px}.c{display:flex;flex-direction:column;align-items:center;gap:4px}canvas{image-rendering:pixelated}</style>
<div id="g"></div></body></html>`);
await page.addScriptTag({ content: js });
const n = await page.evaluate(([pts, only]) => {
  const g = document.getElementById('g');
  for (const icon of (only.length ? only : window.ICONS)) {
    const { w, h } = window.P.blockSize(pts, icon);
    const c = document.createElement('div'); c.className = 'c';
    c.appendChild(window.P.blockCanvas(icon, w, h, 7));
    const l = document.createElement('div'); l.textContent = icon; c.appendChild(l); g.appendChild(c);
  }
  return (only.length ? only : window.ICONS).length;
}, [PTS, (process.env.ONLY || '').split(',').filter(Boolean)]);
const el = await page.$('#g'); await el.screenshot({ path: OUT });
console.log('rendered', n, 'icons at', PTS, 'points ->', OUT);
// Optional tower preview: TOWER=out.png ICONS=a,b,c,d,e,f POINTS=10,40,...
if (process.env.TOWER) {
  await page.setViewportSize({ width: 420, height: 900 });
  await page.evaluate(({ icons, pts }) => {
    document.body.innerHTML = '<div id="t" style="position:relative;width:420px;height:900px;background:#120e2a"></div>';
    const t = document.getElementById('t'); let y = 20;
    const base = window.P.plinth(252, 27); base.style.cssText = 'position:absolute;left:84px;bottom:' + (y - 20) + 'px'; t.appendChild(base); y = 27;
    icons.forEach((icon, i) => { const { w, h } = window.P.blockSize(pts[i], icon); const cv = window.P.blockCanvas(icon, w, h, i + 1);
      const el = document.createElement('div'); el.style.cssText = `position:absolute;left:50%;bottom:${y}px;margin-left:${-w / 2}px;width:${w}px;height:${h}px;line-height:0;filter:drop-shadow(0 3px 0 rgba(0,0,0,.28))`;
      el.appendChild(cv); const l = document.createElement('span'); l.textContent = '+' + pts[i];
      l.style.cssText = 'position:absolute;left:50%;top:64%;transform:translate(-50%,-50%);font:12px/1 monospace;color:#fff;background:#3b1f0a;border:2px solid #f2c46b;padding:5px 7px 4px;border-radius:5px;white-space:nowrap';
      el.appendChild(l); t.appendChild(el); y += h - 2; });
  }, { icons: (process.env.ICONS || 'globe,trophy,plane,candy,fish,rocket').split(','), pts: (process.env.POINTS || '71,64,96,82,40,120').split(',').map(Number) });
  await page.screenshot({ path: process.env.TOWER }); console.log('tower ->', process.env.TOWER);
}
await browser.close();

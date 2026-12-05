// Headless render self-check for gloat scenes (used by scripts/gloat-builder.mjs and tests/gloat-*.mjs).
// Bundles the trusted player (src/gloat/player.js + three) once with esbuild, opens it in headless Chrome (SwiftShader WebGL),
// renders each scene at a few times and checks: no page errors, the frame is not blank/flat, and it moves between frames.
// Writes a 3-frame strip PNG per scene when outDir is given. The page has no network access (every request is aborted
// except the local bundle), so a scene could not phone home even if the renderer were somehow tricked.
import { build } from 'esbuild';
import { chromium } from 'playwright-core';
import { mkdirSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..', '..');
let bundleP = null;
function bundle() {
  if (!bundleP) bundleP = build({
    stdin: { contents: `import { createGloatScene } from './src/gloat/player.js'; window.createGloatScene = createGloatScene;`, resolveDir: ROOT, loader: 'js' },
    bundle: true, format: 'iife', write: false, minify: true, logLevel: 'silent',
  }).then((r) => r.outputFiles[0].text);
  return bundleP;
}

export async function renderCheck(items, { outDir = null, W = 480, H = 400, times = [0.9, 2.6, 4.4], chrome = process.env.CHROME || '/usr/bin/google-chrome' } = {}) {
  const js = await bundle();
  const browser = await chromium.launch({ executablePath: chrome, args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  const results = [];
  try {
    const ctx = await browser.newContext({ viewport: { width: W, height: H } });
    await ctx.route('**/*', (route) => {
      const u = route.request().url();
      if (u === 'http://gloat.check/') return route.fulfill({ status: 200, contentType: 'text/html', body: `<!doctype html><html><body style="margin:0;background:#000"><canvas id="c" width="${W}" height="${H}"></canvas><script src="/b.js"></script></body></html>` });
      if (u === 'http://gloat.check/b.js') return route.fulfill({ status: 200, contentType: 'text/javascript', body: js });
      return route.abort();
    });
    for (const { id, scene } of items) {
      const page = await ctx.newPage(); const errors = [];
      page.on('pageerror', (e) => errors.push(String(e.message || e)));
      page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
      let r = { id, ok: false };
      try {
        await page.goto('http://gloat.check/');
        const out = await page.evaluate(async ({ scene, times, W, H }) => {
          const canvas = document.getElementById('c');
          const s = window.createGloatScene({ canvas, W, H, scene, lite: false });
          const frames = [];
          const off = document.createElement('canvas'); off.width = W; off.height = H; const g = off.getContext('2d');
          for (const t of times) {
            s.update(t); s.render();
            g.drawImage(canvas, 0, 0);
            const d = g.getImageData(0, 0, W, H).data; let sum = 0, sum2 = 0, n = 0; const step = 4 * 7;
            for (let i = 0; i < d.length; i += step) { const l = 0.3 * d[i] + 0.59 * d[i + 1] + 0.11 * d[i + 2]; sum += l; sum2 += l * l; n++; }
            const mean = sum / n; frames.push({ url: off.toDataURL('image/png'), mean, sd: Math.sqrt(Math.max(0, sum2 / n - mean * mean)), px: Array.from(d.filter((_, i) => i % 97 === 0)) });
          }
          let diff = 0; const a = frames[0].px, b = frames[frames.length - 1].px; for (let i = 0; i < a.length; i++) diff += Math.abs(a[i] - b[i]); diff /= a.length;
          s.dispose();
          return { frames: frames.map(({ url, mean, sd }) => ({ url, mean, sd })), diff };
        }, { scene, times, W, H });
        const flat = out.frames.some((f) => f.sd < 8 || f.mean < 4 || f.mean > 250);
        r = { id, ok: !errors.length && !flat && out.diff > 1.5, errors, diff: +out.diff.toFixed(2), sd: out.frames.map((f) => +f.sd.toFixed(1)) };
        if (outDir) {
          mkdirSync(outDir, { recursive: true });
          const strip = await ctx.newPage();
          await strip.setViewportSize({ width: W * out.frames.length, height: H });
          await strip.setContent(`<body style="margin:0;display:flex">${out.frames.map((f) => `<img src="${f.url}" width="${W}" height="${H}">`).join('')}</body>`);
          const png = join(outDir, `${id}.png`); writeFileSync(png, await strip.screenshot()); r.png = png; await strip.close();
        }
      } catch (e) { r = { id, ok: false, errors: [...errors, String(e.message || e)] }; }
      results.push(r); await page.close();
    }
  } finally { await browser.close(); }
  return results;
}

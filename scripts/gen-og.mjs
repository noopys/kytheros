// LEGACY: renders the old ?og=1 showcase card. The live link preview is public/og-v2.png (also copied to public/og.png),
// designed 2026-12-03 from real voxel scene renders; its source is outside the repo (see deploy-notes "Link previews v2").
// Running this script overwrites public/og.png with the old card.
// Renders public/og.png (1200x630) from the game's own ?og=1 showcase mode. Needs a running server (BASE).
import { chromium } from 'playwright-core';
const BASE = process.env.BASE || 'http://127.0.0.1:8787';
const b = await chromium.launch({ executablePath: process.env.CHROME || '/usr/bin/google-chrome', args: ['--font-render-hinting=none'] });
const p = await b.newPage({ viewport: { width: 1200, height: 630 }, deviceScaleFactor: 1 });
await p.goto(BASE + '/?og=1', { waitUntil: 'networkidle' }); await p.evaluate(() => document.fonts.ready); await p.waitForTimeout(400);
await p.screenshot({ path: new URL('../public/og.png', import.meta.url).pathname }); await b.close(); console.log('wrote public/og.png');

import pkg from '/workspace/kytheros/node_modules/playwright-core/index.js';
const { chromium } = pkg;
import { readFileSync } from 'node:fs';

const css = readFileSync('/tmp/inject.css', 'utf8');
const html = readFileSync('/tmp/enroll.html', 'utf8');
const OUT = '/workspace/kytheros-dash-mock/png/02-enroll.png';

const browser = await chromium.launch({
  executablePath: '/usr/bin/google-chrome',
  args: ['--font-render-hinting=none', '--disable-font-subpixel-positioning'],
});
const ctx = await browser.newContext({
  viewport: { width: 430, height: 930 },
  deviceScaleFactor: 2,
  timezoneId: 'America/Los_Angeles',
  locale: 'en-US',
  userAgent: 'Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.0 Mobile/15E148 Safari/604.1',
  isMobile: true,
  hasTouch: true,
});
const page = await ctx.newPage();
await page.addInitScript(() => {
  try {
    const s = JSON.parse(localStorage.getItem('kytheros:v1') || '{}');
    s.seenHelp = 1;
    localStorage.setItem('kytheros:v1', JSON.stringify(s));
  } catch {}
});
await page.goto('https://kytheros.app/', { waitUntil: 'networkidle', timeout: 45000 });
if (await page.locator('#helpdlg[open]').count()) await page.click('#helpdlg .go');
await page.waitForSelector('#gin', { timeout: 20000 });
await page.waitForSelector('.qblock', { timeout: 15000 });
await page.addStyleTag({ content: css });
await page.evaluate(() => document.fonts && document.fonts.ready);
await page.waitForTimeout(300);

await page.evaluate(() => {
  document.querySelector('.dashsign')?.remove();
  const stage = document.querySelector('.stage');
  const qb = document.querySelector('.qblock');
  const btn = document.createElement('button');
  btn.type = 'button';
  btn.className = 'dashsign';
  btn.innerHTML = '<span class="dashsign-title">DAILY<br>DASH</span><span class="dashsign-cta">click me</span>';
  stage.appendChild(btn);
  const sr = stage.getBoundingClientRect();
  const qr = qb.getBoundingClientRect();
  btn.style.left = Math.round(qr.right - sr.left + 12) + 'px';
  btn.style.top = Math.round(qr.top - sr.top + 2) + 'px';
});

await page.evaluate((h) => {
  document.querySelector('#dashdlg')?.remove();
  document.querySelector('#helpdlg')?.close?.();
  document.body.insertAdjacentHTML('beforeend', h);
  const d = document.getElementById('dashdlg');
  if (d && typeof d.showModal === 'function') d.showModal();
  else if (d) d.setAttribute('open', '');
}, html);
await page.waitForTimeout(250);

const fit = await page.evaluate(() => {
  const d = document.getElementById('dashdlg');
  const r = d.getBoundingClientRect();
  return {
    top: Math.round(r.top),
    bottom: Math.round(r.bottom),
    height: Math.round(r.height),
    scrollHeight: d.scrollHeight,
    clientHeight: d.clientHeight,
    overflow: d.scrollHeight - d.clientHeight,
    vh: window.innerHeight,
  };
});
console.log(JSON.stringify(fit, null, 2));
await page.screenshot({ path: OUT, type: 'png' });
console.log('wrote', OUT);
await browser.close();

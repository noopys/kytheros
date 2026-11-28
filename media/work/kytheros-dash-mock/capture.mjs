import pkg from '/workspace/kytheros/node_modules/playwright-core/index.js';
const { chromium } = pkg;
import { pathToFileURL } from 'node:url';
import path from 'node:path';

const CHROME = process.env.CHROME || '/usr/bin/google-chrome';
const OUT = '/workspace/kytheros-dash-mock/png';
const BASE = process.env.BASE || 'https://kytheros.app/';
const VIEW = { width: 430, height: 930 };

const INJECT_CSS = `
.qblock, .sky i.t { animation: none !important; }
.dashsign {
  position: absolute;
  z-index: 80;
  transform: rotate(-8deg);
  background: linear-gradient(#ffe27a 0%, #ffc21a 38%, #f2a900 70%, #d98a00 100%);
  border: 3px solid #3b1f0a;
  border-radius: 7px;
  padding: 8px 8px 7px;
  box-shadow: 0 4px 0 #1c0d03, 3px 6px 0 rgba(0,0,0,.28);
  cursor: pointer;
  text-align: center;
  line-height: 1.2;
  min-width: 92px;
  color: #3b1f0a;
}
.dashsign::after {
  content: '';
  position: absolute;
  left: 50%;
  bottom: -14px;
  width: 8px; height: 14px;
  margin-left: -4px;
  background: #6a3a14;
  box-shadow: inset 2px 0 0 #3b1f0a, inset -2px 0 0 #8a5a22, 0 2px 0 rgba(0,0,0,.25);
}
.dashsign-title {
  font-family: 'Press Start 2P', monospace;
  font-size: 8px;
  letter-spacing: 0.4px;
  display: block;
  text-shadow: 0 1px 0 #fff1a0;
}
.dashsign-cta {
  display: block;
  margin-top: 6px;
  font-family: 'Silkscreen', 'Press Start 2P', monospace;
  font-size: 9px;
  color: #9a2048;
  background: #fff6d6;
  border: 2px solid #3b1f0a;
  border-radius: 4px;
  padding: 3px 4px 2px;
  letter-spacing: 0.3px;
}
#dashdlg { max-width: min(400px, 92vw); max-height: calc(100dvh - 24px); overflow: auto; z-index: 200; }
#dashdlg::backdrop { background: rgba(5, 8, 25, .72); }
#dashdlg .dlg { padding: 16px 16px 14px; }
#dashdlg h2 { margin-bottom: 10px; }
#dashdlg .lead { margin: 0 0 8px; }
#dashdlg .hours { margin: 0 0 12px; color: var(--muted); font-size: 16px; }
html.font-a #dashdlg .hours { font-size: 18px; }
#dashdlg form { margin: 0; }
#dashdlg .flab {
  display: block;
  font-family: var(--label, var(--pixel));
  font-size: 10px;
  color: var(--lav);
  letter-spacing: 0.5px;
  margin: 0 0 6px;
}
#dashdlg .finbox {
  display: flex; align-items: center;
  background: #fff; border-radius: 10px;
  padding: 0 12px; height: 48px;
  border: 3px solid #cfd4ee;
  box-shadow: inset 0 3px 0 rgba(0,0,0,.08);
  margin-bottom: 4px;
}
#dashdlg .finbox input {
  flex: 1; min-width: 0; border: 0; outline: 0; background: transparent;
  font: 400 24px var(--read);
  color: #101740; width: 100%;
}
#dashdlg .finbox input::placeholder { color: #c1c5d6; }
#dashdlg .helper {
  margin: 0 0 12px;
  color: var(--muted);
  font-size: 14px;
  line-height: 1.25;
}
html.font-a #dashdlg .helper { font-size: 17px; }
#dashdlg .go { margin-top: 2px; height: 52px; font-size: 16px; }
html.font-a #dashdlg .go { font-size: 18px; }
#dashdlg .legal {
  margin: 10px 0 0;
  text-align: center;
  color: var(--muted);
  font-size: 12px;
  line-height: 1.3;
}
html.font-a #dashdlg .legal { font-size: 15px; }
#dashdlg .confirm {
  text-align: center;
  padding: 8px 4px 4px;
}
#dashdlg .confirm .star {
  font-size: 42px;
  color: var(--gold);
  text-shadow: 0 3px 0 #6b4300;
  line-height: 1;
  margin-bottom: 8px;
}
#dashdlg .confirm p {
  margin: 0 0 16px;
  font-size: 22px;
}
html.font-a #dashdlg .confirm p { font-size: 26px; }
.dashcard .qtext { font-size: 22px; }
html.font-a .dashcard .qtext { font-size: 24px; }
.winbox {
  display: flex; flex-direction: column; gap: 8px; margin-top: 8px;
}
.winbox label {
  font-family: var(--label, var(--pixel));
  font-size: 10px;
  color: var(--lav);
  letter-spacing: 0.5px;
}
.winbox .finbox {
  display: flex; align-items: center;
  background: #fff; border-radius: 10px;
  padding: 0 12px; min-height: 48px;
  border: 3px solid #cfd4ee;
  box-shadow: inset 0 3px 0 rgba(0,0,0,.08);
}
.winbox textarea, .winbox input {
  flex: 1; min-width: 0; border: 0; outline: 0; background: transparent;
  font: 400 22px var(--read);
  color: #101740; width: 100%;
  resize: none;
}
.winbox textarea { padding: 8px 0; height: 72px; line-height: 1.15; }
.winnote { color: var(--muted); font-size: 14px; margin: 8px 0 4px; text-align: center; }
html.font-a .winnote { font-size: 17px; }
`;

const ENROLL_HTML = `
<dialog id="dashdlg">
  <div class="dlg">
    <h2>DAILY DASH</h2>
    <p class="lead">For more fun enroll in the daily dash. Every day at a random time you get a hard question that is <b>unlikely to be found on the internet</b>. Feel free to try to search, no holds barred. Be the first to open the app and answer it to win Kytheros gold.</p>
    <p class="hours">Sent between 9 AM and 9 PM PT</p>
    <form autocomplete="off" onsubmit="return false">
      <label class="flab" for="dash-phone">Phone number</label>
      <div class="finbox"><input id="dash-phone" type="tel" inputmode="tel" placeholder="(555) 555-0100" /></div>
      <p class="helper">We will only ever text you for the Daily Dash</p>
      <label class="flab" for="dash-name">Display name</label>
      <div class="finbox"><input id="dash-name" type="text" placeholder="Your name" /></div>
      <p class="helper">Shown to others when you win</p>
      <button class="go" type="button">ENROLL</button>
      <p class="legal">Msg &amp; data rates may apply. Reply STOP to opt out.</p>
    </form>
  </div>
</dialog>`;

const CONFIRM_HTML = `
<dialog id="dashdlg">
  <div class="dlg confirm">
    <h2>YOU'RE IN!</h2>
    <div class="star" aria-hidden="true">★</div>
    <p>Watch for a text.</p>
    <form method="dialog"><button class="go">BACK TO THE TOWER</button></form>
  </div>
</dialog>`;

const Q = "The living-presidents club is down to five, and it’s not getting any younger. Add up their ages today, in years. What’s the total?";

const DASH_CARD = `
  <div class="qhead"><span class="qpill">DASH</span> first correct answer wins</div>
  <p class="qtext">${Q}</p>
  <form class="guess" id="gform" autocomplete="off" onsubmit="return false">
    <label class="inbox"><span class="hash" aria-hidden="true">#</span>
      <input id="gin" inputmode="numeric" placeholder="0" value="" />
      <span class="unit">years</span></label>
    <div class="steps"><button type="button" class="step" aria-label="Increase">▲</button><button type="button" class="step" aria-label="Decrease">▼</button></div>
    <button class="go stack" id="gobtn" type="button"><span aria-hidden="true">✦</span> GO FOR GOLD <span aria-hidden="true">✦</span></button>
  </form>`;

const WIN_CARD = `
  <div class="res dashcard">
    <div class="restitle">KYTHEROS GOLD</div>
    <p class="qtext" style="margin:8px 0 4px;text-align:center">You won Kytheros gold!</p>
    <p class="winnote">Pick tomorrow’s question</p>
    <div class="winbox">
      <label for="wq">Question</label>
      <div class="finbox"><textarea id="wq" placeholder="A hard number question…"></textarea></div>
      <label for="wa">Answer</label>
      <div class="finbox"><input id="wa" inputmode="numeric" placeholder="Whole number" /></div>
      <label for="ws">Source</label>
      <div class="finbox"><input id="ws" placeholder="https://" /></div>
    </div>
    <button class="go" type="button" style="margin-top:12px"><span aria-hidden="true">✦</span> SUBMIT <span aria-hidden="true">✦</span></button>
  </div>`;

async function readyGame(page) {
  await page.addInitScript(() => {
    try {
      const s = JSON.parse(localStorage.getItem('kytheros:v1') || '{}');
      s.seenHelp = 1;
      localStorage.setItem('kytheros:v1', JSON.stringify(s));
    } catch {}
  });
  await page.goto(BASE, { waitUntil: 'networkidle', timeout: 45000 });
  if (await page.locator('#helpdlg[open]').count()) {
    await page.click('#helpdlg .go');
  }
  await page.waitForSelector('#gin', { timeout: 20000 });
  await page.waitForSelector('.qblock', { timeout: 15000 });
  await page.addStyleTag({ content: INJECT_CSS });
  await page.evaluate(() => document.fonts && document.fonts.ready);
  await page.waitForTimeout(400);
}

async function addSign(page) {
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
}

async function showDialog(page, html) {
  await page.evaluate((h) => {
    document.querySelector('#dashdlg')?.remove();
    document.querySelector('#helpdlg')?.close?.();
    document.body.insertAdjacentHTML('beforeend', h);
    const d = document.getElementById('dashdlg');
    if (d && typeof d.showModal === 'function') d.showModal();
    else if (d) d.setAttribute('open', '');
  }, html);
  await page.waitForTimeout(250);
}

async function shot(page, name) {
  const file = path.join(OUT, name);
  await page.screenshot({ path: file, type: 'png' });
  console.log('wrote', file);
}

const browser = await chromium.launch({
  executablePath: CHROME,
  args: ['--font-render-hinting=none', '--disable-font-subpixel-positioning'],
});
const ctx = await browser.newContext({
  viewport: VIEW,
  deviceScaleFactor: 2,
  timezoneId: 'America/Los_Angeles',
  locale: 'en-US',
  userAgent: 'Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.0 Mobile/15E148 Safari/604.1',
  isMobile: true,
  hasTouch: true,
});
const page = await ctx.newPage();

await readyGame(page);
console.log('sub', await page.textContent('#sub'));
console.log('q', (await page.textContent('.qtext') || '').slice(0, 80));

await addSign(page);
await page.evaluate(() => window.scrollTo(0, 0));
await page.waitForTimeout(200);
await shot(page, '01-game-banner.png');

await showDialog(page, ENROLL_HTML);
await shot(page, '02-enroll.png');

await showDialog(page, CONFIRM_HTML);
await shot(page, '03-enrolled.png');

await page.evaluate(() => document.querySelector('#dashdlg')?.remove());
await page.evaluate((card) => {
  const sub = document.getElementById('sub');
  if (sub) sub.textContent = 'Daily Dash · first correct answer wins';
  const cardEl = document.getElementById('card');
  cardEl.classList.add('dashcard');
  cardEl.innerHTML = card;
}, DASH_CARD);
await addSign(page);
await page.evaluate(() => {
  document.querySelector('.dashsign')?.remove();
  window.scrollTo(0, 0);
});
await page.waitForTimeout(200);
await shot(page, '05-dash-answer.png');

await page.evaluate((card) => {
  const sub = document.getElementById('sub');
  if (sub) sub.textContent = 'Daily Dash · you won';
  document.getElementById('card').innerHTML = card;
  const qb = document.querySelector('.qblock');
  if (qb) qb.hidden = true;
  document.querySelector('.dashwin-star')?.remove();
  const stage = document.querySelector('.stage');
  const star = document.createElement('div');
  star.className = 'dashwin-star';
  star.textContent = '★';
  star.style.cssText = 'position:absolute;left:50%;top:18%;transform:translateX(-50%);font-size:72px;color:#ffc21a;text-shadow:0 4px 0 #6b4300;line-height:1;z-index:80;filter:drop-shadow(0 4px 0 rgba(0,0,0,.3));';
  stage.appendChild(star);
  window.scrollTo(0, 0);
}, WIN_CARD);
await page.waitForTimeout(200);
await shot(page, '06-winner.png');

const sms = await ctx.newPage();
await sms.goto(pathToFileURL('/workspace/kytheros-dash-mock/html/sms.html').href, { waitUntil: 'networkidle' });
await sms.evaluate(() => document.fonts && document.fonts.ready);
await sms.waitForTimeout(300);
await sms.screenshot({ path: path.join(OUT, '04-sms.png'), type: 'png' });
console.log('wrote', path.join(OUT, '04-sms.png'));

await browser.close();
console.log('done');

import '@fontsource/press-start-2p/400.css';
import '@fontsource/pixelify-sans/500.css';
import '@fontsource/pixelify-sans/700.css';
import './style.css';
import './fonts.js';
import { puzzleNumber, fmt, MAX_TOTAL, QUESTIONS_PER_DAY, nextRollover, dateForPuzzle } from './core.js';
import { blockCanvas, questionBlock, plinth, themeColors, blockSize } from './pixel.js';
import { shareFx } from './share-fx.js';
import { isDashPath, dashSign, dashPage } from './dash.js';
import { qToggleHead, bindQToggle } from './qtoggle.js';
import { playAnswerAnim, prefetchAnswerAnim, speculateAnswerAnim, skipAnswerAnim } from './anim/index.js'; // per-question voxel answer animations (lazy; see src/anim/README.md)
import { archiveRoute, archiveStatus, insertTabs, showUnlockToast, unlockLineHtml, archiveListHtml, archiveResultsHtml } from './archive-client.js'; // share-to-unlock archive

const SITE = 'https://kytheros.app';
const MADEOF = 'https://paxle.kytheros.app/?utm_source=kytheros'; // cross-promo: Paxle (replaced Made Of 2026-11-27)
// Private preview (/preview/<token>, see worker/preview.js): plays a not-yet-open day read-only. No scores, stats, shares or feedback;
// separate storage that starts fresh on every load.
const PREVIEW = (typeof window !== 'undefined' && window.__KY_PREVIEW && Number.isInteger(window.__KY_PREVIEW.day)) ? window.__KY_PREVIEW : null;
const ARC = PREVIEW ? null : archiveRoute(); // /archive (list) or /archive/<day> (play a past day); null = the normal game
const KEY = PREVIEW ? 'kytheros:preview' : ARC && ARC.mode === 'play' ? 'kytheros:archive' : 'kytheros:v1';
const $ = (s, r = document) => r.querySelector(s);
const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const reduceMotion = matchMedia('(prefers-reduced-motion: reduce)').matches;

// ---------- persistent state ----------
function load() { if (PREVIEW) return {}; try { return JSON.parse(localStorage.getItem(KEY)) || {}; } catch { return {}; } }
const store = load();
if (ARC) { try { const main = JSON.parse(localStorage.getItem('kytheros:v1')) || {}; if (main.playerId) store.playerId = main.playerId; } catch {} } // archive plays reuse the daily player id
const save = () => { try { localStorage.setItem(KEY, JSON.stringify(store)); } catch {} };
if (!store.playerId) { store.playerId = (crypto.randomUUID ? crypto.randomUUID() : Math.random().toString(36).slice(2) + Date.now().toString(36) + Math.random().toString(36).slice(2)); }
store.days = store.days || {};
// First-touch attribution (silent). Capture ?ref= / utm_source / ?s=, then strip them from the address bar.
function cleanTrackingParams() {
  try {
    const u = new URL(location.href);
    if (!u.searchParams.has('ref') && !u.searchParams.has('utm_source') && !u.searchParams.has('s')) return;
    u.searchParams.delete('ref');
    u.searchParams.delete('utm_source');
    u.searchParams.delete('s');
    const qs = u.searchParams.toString();
    history.replaceState(null, '', u.pathname + (qs ? '?' + qs : '') + u.hash);
  } catch {}
}
const SHARE_CODE_RE = /^[2-9A-HJ-NP-Z]{5,6}$/;
const SHARE_TOUCH_MS = 24 * 3600 * 1000;
(function attribution() {
  // Last share link opened (every visit, not just the first): lets a returning player who taps a friend's link count as a share play.
  try {
    const s = (new URLSearchParams(location.search).get('s') || '').trim().toUpperCase();
    if (SHARE_CODE_RE.test(s)) store.lastShare = { code: s, at: Date.now() };
  } catch {}
  if (!store.attribution) {
    const p = new URLSearchParams(location.search);
    const raw = (p.get('ref') || p.get('utm_source') || '').trim().toLowerCase();
    const shareCode = /^[2-9A-HJ-NP-Z]{5,6}$/.test((p.get('s') || '').toUpperCase()) ? (p.get('s') || '').toUpperCase() : '';
    const source = /^[a-z][a-z0-9_-]{0,31}$/.test(raw) ? raw : (shareCode ? 'share' : '');
    let referrer = '';
    try { if (document.referrer && new URL(document.referrer).host !== location.host) referrer = document.referrer; } catch {}
    store.attribution = { source, referrer, shareCode, at: Date.now() };
  }
  cleanTrackingParams();
})();
save();
/** Share code clicked in the last ~24h (sent with the score as clickShareCode; the server also has a ks cookie backup). */
const recentShareCode = () => {
  const ls = store.lastShare;
  return ls && SHARE_CODE_RE.test(ls.code || '') && Date.now() - (ls.at || 0) < SHARE_TOUCH_MS ? ls.code : '';
};

const OG = new URLSearchParams(location.search).has('og');
const DASH = !OG && isDashPath();
let syncDashSign = null; // Daily Dash sign in the stage corner (game screen only)
const dashCtx = { dashHideQ: false };
const DAY = PREVIEW ? PREVIEW.day : ARC && ARC.mode === 'play' ? ARC.day : puzzleNumber(new Date());
const day = store.days[DAY] = store.days[DAY] || { results: [], done: false };
let puzzle = null;
let busy = false;

// ---------- layout ----------
const app = $('#app');
app.innerHTML = `
<div class="sky" aria-hidden="true"></div>
<header class="top">
  <button class="iconbtn" id="help" aria-label="How to play">?</button>
  <h1 class="wordmark" aria-label="Kytheros">${wordmarkSvg()}</h1>
  <div class="badge" id="badge" aria-label="Points so far"><span class="st">★</span><span id="total">0</span></div>
</header>
<div class="rule" aria-hidden="true"><i class="d gold"></i><span></span><i class="d blue"></i><span></span><i class="d pink"></i></div>
<div class="sub" id="sub">Daily #${DAY}</div>
<section class="stage" id="stage" aria-label="Your tower">
  <div class="towerwrap" id="towerwrap"><div class="tower" id="tower"></div></div>
</section>
<section class="card" id="card" aria-live="polite"></section>
<footer class="foot">
  <div class="promos">
    <a class="promo promo-madeof" href="${MADEOF}" rel="noopener">
      <span class="promo-ico" aria-hidden="true">🌍</span>
      <span class="promo-txt"><b>Also try Paxle</b><span class="promo-kicker">Region guessing game</span></span>
      <span class="promo-go" aria-hidden="true">▸</span>
    </a>
    <a class="promo promo-listdle" href="https://listdle.com/games/kytheros/" target="_blank" rel="noopener" aria-label="Rate on Listdle">
      <span class="ld-copy">Rate on <b>Listdle</b></span>
      <span class="ld-stars" aria-hidden="true">★★★★★</span>
    </a>
  </div>
  <nav class="links"><a href="/how-to-play" id="howto">How to play</a> · <a href="#feedback" id="leavefb">Leave feedback</a> · <span>New tower every day at midnight PT</span></nav>
</footer>
<dialog id="helpdlg"><div class="dlg">
  <h2>HOW TO PLAY</h2>
  <p>Six questions a day. Every answer is a <b>whole number</b>.</p>
  <ul>
    <li>Guess as close as you can <b>without going over</b>.</li>
    <li>Score = guess ÷ answer × 100.</li>
    <li>Go over and that block <b>crumbles</b> for 0.</li>
    <li>Get it exact and you get <b>150</b>.</li>
    <li>Bigger scores drop bigger blocks. Max score: <b>900</b>.</li>
  </ul>
  <p class="dlg-about">Kytheros is a free daily game by <b>Annapurna Games</b>. Also try <a href="${MADEOF}" rel="noopener">Paxle</a>, a region guessing game.</p>
  <form method="dialog"><button class="go">LET'S STACK</button></form>
</div></dialog>
<dialog id="fbdlg" aria-labelledby="fb-h"><div class="dlg">
  <h2 id="fb-h">LEAVE FEEDBACK</h2>
  <form id="fbform">
    <label class="fblab" for="fbmsg">What's on your mind?</label>
    <textarea id="fbmsg" name="message" required maxlength="2000" rows="5" placeholder="A bug, an idea, or anything else."></textarea>
    <label class="fblab" for="fbemail">Email <span class="opt">(optional, if you'd like a reply)</span></label>
    <div class="fbbox"><input id="fbemail" name="email" type="email" maxlength="200" placeholder="you@example.com" autocomplete="email"></div>
    <input class="hp" name="website" type="text" tabindex="-1" autocomplete="off" aria-hidden="true">
    <p class="fberr" id="fberr" hidden></p>
    <button class="go" type="submit" id="fbsend">SEND</button>
    <button type="button" class="linkish" id="fbcancel">Cancel</button>
  </form>
  <div id="fbthanks" hidden>
    <p>Thanks — we got it.</p>
    <form method="dialog"><button class="go">OK</button></form>
  </div>
</div></dialog>`;

(function stars() {
  const sky = $('.sky'); let seed = 7; const r = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
  for (let i = 0; i < 46; i++) { const s = document.createElement('i'); s.style.left = (r() * 100).toFixed(2) + '%'; s.style.top = (r() * 92).toFixed(2) + '%'; if (i % 9 === 0) { s.className = 't'; s.style.animationDelay = (r() * 3).toFixed(2) + 's'; } else if (i % 3 === 0) s.className = 'd'; sky.appendChild(s); }
})();
const tower = $('#tower'), towerwrap = $('#towerwrap'), stage = $('#stage'), card = $('#card');
const base = document.createElement('div'); base.className = 'plinth'; base.appendChild(plinth(252, 27)); tower.appendChild(base);
const qb = document.createElement('div'); qb.className = 'qblock'; qb.appendChild(questionBlock(54)); tower.appendChild(qb);
let stackH = 27; // px above the tower floor
// Voxel tower: three.js re-renders every piece as voxels; loads right after first paint, pixel art stays if WebGL fails.
if (!OG && !(ARC && ARC.mode === 'list')) requestAnimationFrame(() => setTimeout(() => import('./stack/voxstack.js').then((m) => m.start(tower)).catch(() => {}), 0));
let blockIdx = 0;

$('#help').onclick = () => $('#helpdlg').showModal();
$('#howto').onclick = (e) => { e.preventDefault(); $('#helpdlg').showModal(); };
function openFeedback(e) {
  e?.preventDefault?.();
  $('#helpdlg')?.close?.();
  const form = $('#fbform'), thanks = $('#fbthanks'), err = $('#fberr');
  form.hidden = false; thanks.hidden = true; err.hidden = true; err.textContent = '';
  form.reset();
  $('#fbsend').disabled = false;
  $('#fbdlg').showModal();
  try { if (location.hash === '#feedback') history.replaceState(null, '', location.pathname + location.search); } catch {}
}
$('#leavefb').onclick = openFeedback;
$('#fbcancel').onclick = () => $('#fbdlg').close();
$('#fbform').onsubmit = async (e) => {
  e.preventDefault();
  const form = $('#fbform'), err = $('#fberr'), btn = $('#fbsend');
  const message = ($('#fbmsg').value || '').trim();
  if (!message) { err.textContent = 'Please write a message.'; err.hidden = false; return; }
  const email = ($('#fbemail').value || '').trim();
  err.hidden = true; btn.disabled = true;
  const page = `daily #${DAY}` + (DASH ? ' · dash' : '') + (day.done ? ' · finished' : '');
  try {
    if (PREVIEW) throw new Error('preview');
    const r = await fetch('/api/feedback', {
      method: 'POST', headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ message, email, page, playerId: store.playerId || '', website: form.website?.value || '' }),
    });
    if (r.status === 429) { err.textContent = 'Please wait a bit before sending another.'; err.hidden = false; btn.disabled = false; return; }
    if (!r.ok) {
      let msg = 'Could not send — try again?';
      try { const j = await r.json(); if (j.error === 'invalid email') msg = 'That email does not look right.'; } catch {}
      err.textContent = msg; err.hidden = false; btn.disabled = false; return;
    }
    form.hidden = true; $('#fbthanks').hidden = false;
  } catch {
    err.textContent = 'Could not send — try again?'; err.hidden = false; btn.disabled = false;
  }
};
if (!OG && location.hash === '#feedback') {
  store.seenHelp = 1; save();
  setTimeout(() => openFeedback(), 300);
}

function wordmarkSvg() {
  return `<svg viewBox="0 0 330 52" role="img" aria-hidden="true"><defs>
  <linearGradient id="gold" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fff1a0"/><stop offset=".34" stop-color="#ffd84a"/><stop offset=".35" stop-color="#ffc21a"/><stop offset=".7" stop-color="#f2a900"/><stop offset=".71" stop-color="#d98a00"/><stop offset="1" stop-color="#c47800"/></linearGradient></defs>
  <text x="165" y="45" text-anchor="middle" class="wm-shadow">KYTHEROS</text>
  <text x="165" y="41" text-anchor="middle" class="wm-out">KYTHEROS</text>
  <text x="165" y="41" text-anchor="middle" class="wm-fill">KYTHEROS</text></svg>`;
}

// ---------- tower ----------
// The stage is only as tall as the tower needs (base + blocks + headroom), so there's no empty sky on first load;
// it grows and pushes the card down as blocks stack, up to the CSS max-height, after which the tower scales down.
function updateScale(animate = true) {
  const availW = stage.clientWidth - 8, sW = Math.min(1, availW / 300);
  const done = DASH ? false : day.done;
  const need = stackH + (done ? 18 : 104);
  let avail = stage.clientHeight - 14;
  if (!OG) {
    const maxH = parseFloat(getComputedStyle(stage).maxHeight) || 520;
    const h = Math.round(Math.min(maxH, need * sW + 14));
    stage.classList.toggle('grow', animate && !reduceMotion);
    stage.style.height = h + 'px'; avail = h - 14;
  }
  const s = Math.min(1, avail / need, sW);
  towerwrap.style.transition = animate && !reduceMotion ? 'transform .6s cubic-bezier(.2,.8,.2,1)' : 'none';
  towerwrap.style.transform = `scale(${s.toFixed(3)})`;
  qb.style.bottom = stackH + 30 + 'px';
  qb.hidden = DASH ? dashCtx.dashHideQ : done;
  if (syncDashSign) syncDashSign();
}

function addBlock(q, r, animate) {
  const i = blockIdx++;
  if (r.over) return crumble(q, r, animate, i);
  const { w, h } = blockSize(r.points, q.icon);
  const el = document.createElement('div'); el.className = 'block' + (q.icon === 'plane' ? ' plane' : ' art');
  el.dataset.icon = q.icon; el._kq = q; // read by the voxel tower (src/stack)
  el.style.width = w + 'px'; el.style.height = h + 'px'; el.style.bottom = stackH + 'px'; el.style.marginLeft = -w / 2 + 'px';
  el.style.zIndex = 10 + i;
  const cv = blockCanvas(q.icon, w, h, DAY * 7 + i); el.appendChild(cv);
  const lbl = document.createElement('span'); lbl.className = 'lbl'; lbl.textContent = '+' + r.points; el.appendChild(lbl);
  // hand-drawn objects: put the score beside the drawing when there's room, otherwise on its slab
  const objR = Number(cv.dataset.objRight || 0); if (objR && w - objR >= 58) { lbl.classList.add('side'); lbl.style.left = objR + 4 + 'px'; }
  tower.appendChild(el);
  stackH += h - (q.icon === 'plane' ? 2 : 0);
  updateScale(animate);
  if (animate && !reduceMotion) {
    const drop = stage.clientHeight + 120;
    el.animate([{ transform: `translateY(${-drop}px)` }, { transform: 'translateY(0)', offset: 0.78 }, { transform: 'translateY(0) scale(1.06,.88)', offset: 0.88 }, { transform: 'translateY(0) scale(1,1)' }],
      { duration: 620, easing: 'cubic-bezier(.5,0,.75,.4)' });
    setTimeout(() => dust(el, w), 480);
  }
}

function dust(el, w) {
  const y = parseFloat(el.style.bottom);
  for (let k = 0; k < 8; k++) {
    const d = document.createElement('i'); d.className = 'dust';
    const side = k % 2 ? 1 : -1; d.style.bottom = y + 'px'; d.style.left = `calc(50% + ${side * (w / 2 - 4)}px)`;
    tower.appendChild(d);
    d.animate([{ transform: 'translate(0,0)', opacity: 0.9 }, { transform: `translate(${side * (14 + Math.random() * 26)}px, ${-6 - Math.random() * 16}px)`, opacity: 0 }],
      { duration: 500 + Math.random() * 300, easing: 'ease-out' }).onfinish = () => d.remove();
  }
}

function crumble(q, r, animate, i) {
  const { w, h } = blockSize(55, q.icon);
  const y = stackH;
  const chip = document.createElement('div'); chip.className = 'rubble'; chip.style.bottom = y + 'px'; chip.title = `Q${i + 1}: over`;
  const tag = document.createElement('div'); tag.className = 'overtag'; tag.textContent = '0 · over!'; tag.style.bottom = y + 6 + 'px';
  const finish = () => { tower.appendChild(chip); tower.appendChild(tag); if (animate && !reduceMotion) tag.animate([{ transform: 'scale(.3) rotate(-14deg)', opacity: 0 }, { transform: 'scale(1.12) rotate(-6deg)', opacity: 1, offset: .6 }, { transform: 'scale(1) rotate(-6deg)', opacity: 1 }], { duration: 380, easing: 'ease-out' }); };
  if (!animate || reduceMotion) { finish(); return; }
  const el = document.createElement('div'); el.className = 'block vx-crumble'; el.dataset.icon = q.icon; el._kq = q; el.style.width = w + 'px'; el.style.height = h + 'px'; el.style.bottom = y + 'px'; el.style.marginLeft = -w / 2 + 'px'; el.style.zIndex = 40;
  const cv = blockCanvas(q.icon === 'plane' ? 'castle' : q.icon, w, h, DAY * 7 + i); el.appendChild(cv); tower.appendChild(el);
  const drop = stage.clientHeight + 120;
  el.animate([{ transform: `translateY(${-drop}px)` }, { transform: 'translateY(0)', offset: .8 }, { transform: 'translateY(0) rotate(0)' }], { duration: 560, easing: 'cubic-bezier(.5,0,.75,.4)' }).onfinish = () => {
    el.animate([{ transform: 'rotate(0) translateX(0)' }, { transform: 'rotate(3deg) translateX(4px)', offset: .3 }, { transform: 'rotate(-2deg) translateX(-2px)', offset: .6 }, { transform: 'rotate(9deg) translateX(14px)' }], { duration: 300, easing: 'ease-in', fill: 'forwards' }).onfinish = () => {
      shatter(el, cv, w, h, y, q.icon); el.remove(); finish();
    };
  };
}

function shatter(el, cv, w, h, y, icon) {
  const cols = 8, rows = 4, cs = w / cols, rs = h / rows; const ctx = cv.getContext('2d'); const pal = themeColors(icon);
  for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) {
    let col = pal[(r + c) % pal.length];
    try { const d = ctx.getImageData(Math.floor((c + .5) * cv.width / cols), Math.floor((r + .5) * cv.height / rows), 1, 1).data; if (d[3] > 0) col = `rgb(${d[0]},${d[1]},${d[2]})`; } catch {}
    const f = document.createElement('i'); f.className = 'frag'; const sz = Math.max(6, Math.round(Math.min(cs, rs) * (0.55 + Math.random() * 0.45)));
    f.style.width = f.style.height = sz + 'px'; f.style.background = col;
    f.style.left = `calc(50% + ${-w / 2 + c * cs + 14}px)`; f.style.bottom = y + (rows - 1 - r) * rs + 'px';
    tower.appendChild(f);
    const dx = 30 + Math.random() * 120 + c * 6, dy = 160 + Math.random() * 260, rot = (Math.random() * 2 - 1) * 260;
    f.animate([{ transform: 'translate(0,0) rotate(0)', opacity: 1 }, { transform: `translate(${dx * 0.45}px, ${-18 - Math.random() * 20}px) rotate(${rot * 0.3}deg)`, opacity: 1, offset: .25 },
      { transform: `translate(${dx}px, ${dy}px) rotate(${rot}deg)`, opacity: 0 }], { duration: 900 + Math.random() * 500, easing: 'cubic-bezier(.3,.1,.8,.6)' }).onfinish = () => f.remove();
  }
}

function setTotal(animate) {
  const t = day.results.reduce((a, r) => a + r.points, 0);
  const el = $('#total'); const from = Number(el.textContent) || 0;
  if (!animate || reduceMotion || from === t) { el.textContent = t; return; }
  const t0 = performance.now(); const step = (now) => { const k = Math.min(1, (now - t0) / 600); el.textContent = Math.round(from + (t - from) * k); if (k < 1) requestAnimationFrame(step); };
  requestAnimationFrame(step); $('#badge').animate([{ transform: 'scale(1)' }, { transform: 'scale(1.18)' }, { transform: 'scale(1)' }], { duration: 400 });
}

// ---------- cards ----------
const unitText = (q) => q.unit ? ` ${esc(q.unit)}` : '';
const host = (u) => { try { return new URL(u).host.replace(/^www\./, ''); } catch { return 'source'; } };

function renderQuestion() {
  const i = day.results.length, q = puzzle.questions[i];
  prefetchAnswerAnim(q, { index: i, date: puzzle.date });
  card.innerHTML = `
  <div class="qhead"><span class="qpill">Q${i + 1}</span> of ${QUESTIONS_PER_DAY}:</div>
  <p class="qtext">${esc(q.q)}</p>
  <form class="guess" id="gform" autocomplete="off">
    <label class="inbox"><span class="hash" aria-hidden="true">#</span>
      <input id="gin" inputmode="numeric" enterkeyhint="go" aria-label="Your guess${q.unit ? ' in ' + esc(q.unit) : ''}" placeholder="0" maxlength="19" />
      ${q.unit ? `<span class="unit">${esc(q.unit)}</span>` : ''}</label>
    <div class="steps"><button type="button" class="step" data-d="1" aria-label="Increase">▲</button><button type="button" class="step" data-d="-1" aria-label="Decrease">▼</button></div>
    <button class="go stack" id="gobtn" type="submit"><span aria-hidden="true">✦</span> STACK IT <span aria-hidden="true">✦</span></button>
  </form>`;
  const inp = $('#gin');
  const val = () => Number((inp.value || '').replace(/\D/g, '') || NaN);
  const spec = () => speculateAnswerAnim(q, { index: i, date: puzzle.date }, val());   // pre-builds this guess's animation once the player pauses
  inp.addEventListener('input', () => { const d = inp.value.replace(/\D/g, '').replace(/^0+(?=\d)/, '').slice(0, 15); inp.value = d ? fmt(Number(d)) : ''; spec(); });
  card.querySelectorAll('.step').forEach(b => b.onclick = () => { const v = Number.isFinite(val()) ? val() : 0; inp.value = fmt(Math.max(0, v + Number(b.dataset.d))); spec(); });
  $('#gform').onsubmit = (e) => { e.preventDefault(); const g = val(); if (!Number.isFinite(g)) { inp.closest('.inbox').animate([{ transform: 'translateX(0)' }, { transform: 'translateX(-6px)' }, { transform: 'translateX(6px)' }, { transform: 'translateX(0)' }], { duration: 240 }); inp.focus(); return; } showStage(); submitGuess(i, g); };
  if (matchMedia('(pointer:fine)').matches) inp.focus();
}

async function submitGuess(i, guess) {
  if (busy) return; busy = true; $('#gobtn').disabled = true;
  try {
    // The animation starts the instant the player submits, in parallel with the request (it only needs the result for the badge).
    const resP = api('/api/guess', { day: DAY, i, guess }).then((r) => ({ guess, answer: r.answer, points: r.points, over: r.over, src: r.src, fact: r.fact }));
    resP.catch(() => {});
    const anim = playAnswerAnim(puzzle.questions[i], resP, { index: i, date: puzzle.date, guess }); // plays only if this question has a scene; never throws
    let res; try { res = await resP; } catch (e) { skipAnswerAnim(); await anim; throw e; }
    day.results.push(res); save();
    await anim;
    if (res.over) {
      try {
        const { playOverFlash, overFlashPlayed, resetOverFlash } = await import('./anim/over-flash.js');
        if (!overFlashPlayed()) await playOverFlash(document.getElementById('stage'));
        resetOverFlash();
      } catch {}
    }
    if (window.scrollY > 40) window.scrollTo({ top: 0, behavior: reduceMotion ? 'auto' : 'smooth' });
    addBlock(puzzle.questions[i], res, true); setTotal(true);
    renderReveal(i, true);
  } catch (e) { toast('Network hiccup. Try again.'); $('#gobtn').disabled = false; }
  busy = false;
}

function renderReveal(i, fresh) {
  const q = puzzle.questions[i], r = day.results[i], last = i === QUESTIONS_PER_DAY - 1;
  card.innerHTML = `
  ${qToggleHead(`<span class="qpill">Q${i + 1}</span> of ${QUESTIONS_PER_DAY}`)}
  <p class="qtext small" id="qbody" hidden>${esc(q.q)}</p>
  <div class="reveal ${r.over ? 'over' : ''}">
    <div class="ans"><span class="k">ANSWER</span><b>${fmt(r.answer)}</b>${unitText(q)}</div>
    <div class="you">You said ${fmt(r.guess)} → ${r.over ? '<b class="bad">over! 0 pts</b>' : r.guess === r.answer ? '<b class="good">exact! +150</b>' : `<b class="good">+${r.points}</b>`}</div>
    <p class="fact">${esc(r.fact)}</p>
    <a class="src" href="${esc(r.src)}" target="_blank" rel="noopener">Source: ${esc(host(r.src))} ↗</a>
  </div>
  <button class="go" id="next">${last ? 'SEE MY TOWER ▸' : 'NEXT QUESTION ▸'}</button>`;
  bindQToggle(card);
  $('#next').onclick = () => last ? finish() : renderQuestion();
  if (fresh) card.animate([{ opacity: 0.4, transform: 'translateY(8px)' }, { opacity: 1, transform: 'none' }], { duration: 260, easing: 'ease-out' });
  if (fresh) setTimeout(() => $('#next')?.focus({ preventScroll: true }), 50);
}

async function finish() {
  day.done = true; save(); updateScale(true);
  window.scrollTo({ top: 0, behavior: reduceMotion ? 'auto' : 'smooth' });
  renderResults(null);
  if (PREVIEW) return;
  try {
    const a = store.attribution || {};
    const r = await api('/api/score', { day: DAY, playerId: store.playerId, guesses: day.results.map(x => x.guess), source: a.source || '', referrer: a.referrer || '', shareCode: a.shareCode || '', clickShareCode: recentShareCode() });
    day.rank = pickStats(r); save();
    renderResults(day.rank);
  } catch { renderResults({ error: true }); }
}

const pickStats = (r) => ({ place: r.place, total: r.total, avg: r.avg, average: r.average, counts: r.counts, betterThan: r.betterThan, lower: r.lower, enough: r.enough,
  area: r.area || null, areaPlace: r.areaPlace ?? null, areaTotal: r.areaTotal ?? null });
const placeLabel = (s) => s && s.total && Number.isInteger(s.place) ? `#${fmt(s.place)} of ${fmt(s.total)} today` : '';
/** One short line for the share text. */
function compareLine(s) {
  if (!s || !s.total) return '';
  if (!s.enough) return ['One of the first players', placeLabel(s)].join(' · ');
  if (!s.betterThan) return placeLabel(s);
  return [`Better than ${s.betterThan}%`, placeLabel(s)].join(' · ');
}
const ICON_EMOJI = { plane:'✈️', flag:'🚩', candy:'🍬', trophy:'🏆', moon:'🌙', castle:'🏰', ball:'⚽', bone:'🦴', music:'🎵', globe:'🌍', bolt:'⚡', medal:'🏅', fish:'🐟', film:'🎬', rocket:'🚀', mountain:'⛰️', food:'🍔', atom:'⚛️', game:'🎮', clock:'⏰', wave:'🌊', chess:'♟️', paw:'🐾', scroll:'📜', star:'⭐', crown:'👑', letter:'🔤', book:'📚', planet:'🪐', building:'🏢', brick:'🧱', ship:'🚢', dice:'🎲', bee:'🐝', bridge:'🌉', card:'🃏', target:'🎯', leaf:'🍃', cup:'☕',
  // Added Nov 2026 (category expansion)
  tree:'🌳', forest:'🌲', flower:'🌸', bird:'🐦', cat:'🐱', horse:'🐴', whale:'🐋', butterfly:'🦋', dinosaur:'🦕', egg:'🥚', snake:'🐍', turtle:'🐢', penguin:'🐧', spider:'🕷️', mushroom:'🍄', cactus:'🌵', sun:'☀️', cloud:'☁️', snow:'❄️', fire:'🔥', volcano:'🌋', rainbow:'🌈', island:'🏝️', pizza:'🍕', apple:'🍎', bread:'🍞', cheese:'🧀', cake:'🎂', chili:'🌶️', corn:'🌽', train:'🚂', car:'🚗', bike:'🚲', helicopter:'🚁', balloon:'🎈', guitar:'🎸', violin:'🎻', drum:'🥁', trumpet:'🎺', camera:'📷', paint:'🎨', theater:'🎭', microphone:'🎤', computer:'💻', phone:'📱', robot:'🤖', satellite:'🛰️', battery:'🔋', radio:'📻', telescope:'🔭', microscope:'🔬', flask:'🧪', dna:'🧬', key:'🔑', lamp:'💡', umbrella:'☂️', hat:'🎩', shoe:'👟', candle:'🕯️', bell:'🔔', gift:'🎁', ring:'💍', coin:'🪙', map:'🗺️', pyramid:'🔺', compass:'🧭', anchor:'⚓', hourglass:'⏳', thermometer:'🌡️', gem:'💎', magnet:'🧲', shell:'🐚', mailbox:'📬', ice:'🧊' };
function shareText(url = SITE) {
  const t = day.results.reduce((a, r) => a + r.points, 0);
  const cats = day.results.map((r, i) => `${ICON_EMOJI[puzzle.questions[i].icon] || '🧱'} ${r.points}`).join(' · ');
  return [`KYTHEROS #${DAY}`, cats, `Total ${t}/${MAX_TOTAL}`, url].join('\n');
}
const fallbackShareUrl = () => SITE + '/r/share';
let shareUrlP = null;
/** The short /s/ link for today's result. Created once when the results screen opens (so a Share tap never waits on the network). */
function resolveShareUrl() {
  if (day.shareUrl) return Promise.resolve(day.shareUrl);
  if (!shareUrlP) {
    shareUrlP = (async () => {
      try {
        const t = day.results.reduce((a, r) => a + r.points, 0);
        const r = await api('/api/share', { day: DAY, playerId: store.playerId, score: t });
        if (r && r.url) { day.shareUrl = r.url; save(); return r.url; }
      } catch {}
      shareUrlP = null; // let the next tap retry
      return fallbackShareUrl();
    })();
  }
  return shareUrlP;
}
function compareHtml(s) {
  if (!s) return '<span class="muted">Counting today\'s players…</span>';
  if (s.error) return '<span class="muted">Couldn\'t reach the leaderboard. Your tower is saved.</span>';
  if (!s.total) return 'You\'re the <b>first</b> player today!';
  const place = `<small><b>#${fmt(s.place)}</b> of ${fmt(s.total)} today</small>`;
  const local = s.area && Number.isInteger(s.areaPlace) && s.areaTotal ? `<small class="arearank"><b>#${fmt(s.areaPlace)}</b> of ${fmt(s.areaTotal)} in ${esc(s.area)} today</small>` : '';
  if (!s.enough) return `🏁 You're one of the first players today${place}${local}`;
  return place + local;
}
/** Chart label at your score: "You're better than 66%" once there are enough players and you beat someone, else just "You". */
const youLabel = (s) => s && s.enough && s.betterThan > 0 ? `You're better than ${s.betterThan}%` : 'You';
/** Smooth distribution of today's scores (0-600, higher is better, right side), with "You" and a dashed average. */
function curveHtml(counts, mine, average, label = 'You') {
  const scores = (counts || []).map(c => c.score); if (Number.isInteger(mine)) scores.push(mine);
  if (!scores.length) return '';
  let min = Math.min(...scores), max = Math.max(...scores);
  if (average != null) { min = Math.min(min, Math.floor(average)); max = Math.max(max, Math.ceil(average)); }
  if (max - min < 24) { const mid = (min + max) / 2; min = Math.max(0, Math.floor(mid - 12)); max = Math.min(MAX_TOTAL, Math.ceil(mid + 12)); }
  const width = Math.max(1, Math.ceil((max - min + 1) / 10));
  const bins = []; for (let lo = min; lo <= max; lo += width) { const hi = Math.min(max, lo + width - 1); let n = 0; for (const c of counts || []) if (c.score >= lo && c.score <= hi) n += c.n; bins.push({ lo, hi, n, mid: (lo + hi) / 2 }); }
  bins.unshift({ n: 0, mid: bins[0].mid - width }); bins.push({ n: 0, mid: bins.at(-1).mid + width });
  const W = 320, H = 120, pl = 12, pr = 12, pt = 26, pb = 26, pw = W - pl - pr, ph = H - pt - pb, base = pt + ph;
  const mx = Math.max(1, ...bins.map(b => b.n)), x0 = bins[0].mid, x1 = bins.at(-1).mid;
  const xAt = (v) => pl + pw * (v - x0) / (x1 - x0 || 1);
  const pts = bins.map(b => ({ x: xAt(b.mid), y: pt + ph * (1 - b.n / mx) }));
  let d = `M ${pts[0].x.toFixed(1)} ${base} L ${pts[0].x.toFixed(1)} ${pts[0].y.toFixed(1)}`;
  for (let i = 0; i < pts.length - 1; i++) { const a = pts[i], b = pts[i + 1], cx = (a.x + b.x) / 2; d += ` C ${cx.toFixed(1)} ${a.y.toFixed(1)}, ${cx.toFixed(1)} ${b.y.toFixed(1)}, ${b.x.toFixed(1)} ${b.y.toFixed(1)}`; }
  d += ` L ${pts.at(-1).x.toFixed(1)} ${base} Z`;
  const yAtScore = (v) => { const k = bins.findIndex(b => b.lo != null && v >= b.lo && v <= b.hi); if (k < 0) return base; return pts[k].y; };
  const anchor = (x) => x < pl + 28 ? 'start' : x > W - pr - 28 ? 'end' : 'middle';
  const ax = average == null ? null : xAt(average);
  const showMin = ax == null || ax - pl > 58, showMax = ax == null || W - pr - ax > 58;
  const avg = average == null ? '' : (() => { const x = xAt(average).toFixed(1); return `<line x1="${x}" x2="${x}" y1="${pt - 4}" y2="${base}" stroke="#9aa3d6" stroke-width="1.2" stroke-dasharray="4 3"/><text x="${x}" y="${H - 6}" text-anchor="${anchor(x)}" fill="#9aa3d6" font-size="11" font-weight="700">avg ${Math.round(average)}</text>`; })();
  // Long label: anchor so it stays inside the 320-wide viewBox (≈7.5 units per character at the label size).
  const half = Math.max(28, label.length * 3.8);
  const youAnchor = (x) => x < pl + half ? 'start' : x > W - pr - half ? 'end' : 'middle';
  const you = !Number.isInteger(mine) ? '' : (() => { const xv = xAt(mine), x = xv.toFixed(1), y = yAtScore(mine).toFixed(1), a = youAnchor(xv), tx = a === 'start' ? Math.max(2, xv - 6).toFixed(1) : a === 'end' ? Math.min(W - 2, xv + 6).toFixed(1) : x; return `<line x1="${x}" x2="${x}" y1="${(Number(y) - 6).toFixed(1)}" y2="${base}" stroke="#ffc21a" stroke-width="2"/><circle cx="${x}" cy="${y}" r="5" fill="#ffc21a" stroke="#1a1f45" stroke-width="2"/><text class="youlab" x="${tx}" y="13" text-anchor="${a}" fill="#ffc21a" font-size="13.5" font-weight="800">${esc(label)}</text>`; })();
  return `<div class="curve" role="img" aria-label="Today's scores${Number.isInteger(mine) ? `, with your ${mine}` : ''}"><svg viewBox="0 0 ${W} ${H}">
    <line x1="${pl}" x2="${W - pr}" y1="${base}" y2="${base}" stroke="#3a4378" stroke-width="1.5"/>
    <defs><linearGradient id="cfill" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#ffc21a" stop-opacity=".42"/><stop offset="1" stop-color="#ffc21a" stop-opacity=".04"/></linearGradient></defs><path d="${d}" fill="url(#cfill)" stroke="#ffd95e" stroke-width="2"/>${avg}${you}
    ${showMin ? `<text x="${pl}" y="${H - 6}" fill="#9aa3d6" font-size="11" font-weight="700">${min}</text>` : ''}${showMax ? `<text x="${W - pr}" y="${H - 6}" text-anchor="end" fill="#9aa3d6" font-size="11" font-weight="700">${max}</text>` : ''}</svg></div>`;
}

// ---------- share-to-unlock archive ----------
let arcState = (() => { const a = store.arch || {}; return { unlocked: !!a.unlocked, pending: !!store.arcPending }; })();
function arcShareLine() { return arcState.unlocked || PREVIEW ? '' : unlockLineHtml(arcState.pending ? 'pending' : 'locked'); }
function arcRefreshLine() { // keep the line under Share in step with the latest status (removed once unlocked)
  const el = $('#unlockline'); if (!el) return;
  if (arcState.unlocked) { el.remove(); return; }
  el.outerHTML = unlockLineHtml(arcState.pending ? 'pending' : 'locked');
}
function arcMarkPending() { if (arcState.unlocked) return; arcState.pending = true; store.arcPending = 1; save(); arcRefreshLine(); }
/** Ask the server whether this browser (uid cookie) has unlocked the archive: adds the Archive tab, shows the toast once. */
async function archiveInit() {
  const st = await archiveStatus(); if (!st) return;
  arcState = { unlocked: !!st.unlocked, pending: !!st.pending || !!store.arcPending };
  if (st.unlocked) { store.arch = { unlocked: 1 }; save(); } else if (store.arch) { delete store.arch; save(); }
  if (!st.unlocked) document.querySelector('.tabs')?.remove(); // stale cache (cookie lost)
  if (ARC && !st.unlocked) { location.replace('/'); return; } // locked: nothing to see here
  if (st.unlocked) { insertTabs(ARC ? 'archive' : 'today'); if (st.toast) showUnlockToast(); }
  arcRefreshLine();
}
async function archiveList() {
  stage.hidden = true; qb.hidden = true; $('#sub').textContent = 'Archive'; $('#total').textContent = '';
  $('#badge').style.visibility = 'hidden';
  card.innerHTML = '<p class="muted" style="text-align:center">Loading the archive…</p>';
  try {
    const r = await api('/api/archive/days');
    card.innerHTML = archiveListHtml(r.days, r.max);
  } catch (e) { card.innerHTML = '<p class="qtext">Couldn\'t load the archive. Check your connection and refresh.</p>'; }
}
function renderArchiveResults(rank) {
  const t = day.results.reduce((a, r) => a + r.points, 0);
  const ok = rank && !rank.error && rank.total != null;
  const top = ok && rank.enough && rank.betterThan > 0 ? Math.max(1, 100 - rank.betterThan) : 0;
  const curve = ok && rank.total && rank.counts ? curveHtml(rank.counts, t, rank.average, top ? `You'd be top ${top}%` : 'You') : '';
  card.innerHTML = archiveResultsHtml({ day: DAY, date: puzzle && puzzle.date, total: t, stats: ok ? rank : null, curve });
  if (rank && rank.error) card.querySelector('.cmp').innerHTML = '<span class="muted">Couldn\'t reach that day\'s stats. Your tower is saved.</span>';
}

function renderResults(rank) {
  if (ARC && ARC.mode === 'play') return renderArchiveResults(rank);
  const t = day.results.reduce((a, r) => a + r.points, 0);
  const overs = day.results.filter(r => r.over).length;
  const curve = rank && !rank.error && rank.total && rank.counts ? curveHtml(rank.counts, t, rank.average, youLabel(rank)) : '';
  card.innerHTML = `
  <div class="res">
    <div class="restitle">TOWER COMPLETE</div>
    <div class="big"><b id="bigt">${t}</b><span>/ ${MAX_TOTAL}</span></div>
    <div class="place cmp">${compareHtml(rank)}</div>
    ${curve}
    <button class="go" id="share">SHARE</button>${arcShareLine()}
    <div class="next">Next tower in <b id="cd">--:--:--</b></div>
    ${overs === 0 ? '<div class="muted small">No crumbles today. Nice.</div>' : ''}
  </div>`;
  const sfx = shareFx($('#share'), { theme: 'kytheros', copiedLabel: 'COPIED!', sharedLabel: 'SHARED!' });
  // The clipboard call starts synchronously inside the tap (no await before it) so iOS Safari keeps the user gesture.
  $('#share').onclick = () => {
    const textP = day.shareUrl ? Promise.resolve(shareText(day.shareUrl)) : resolveShareUrl().then((u) => shareText(u));
    share(textP).then((kind) => { if (kind === 'copied' || kind === 'shared') sfx.done(kind); logSharePress(kind || 'failed'); if (kind === 'copied' || kind === 'shared' || kind === 'manual') arcMarkPending(); });
  };
  if (day.done && puzzle) resolveShareUrl(); // prefetch the short link
  tick();
}

/** Copy the share text. Order: ClipboardItem with a pending blob (keeps the tap's user activation on iOS Safari while the link
 *  resolves) -> clipboard.writeText -> hidden-textarea execCommand -> share sheet -> a visible box to copy by hand.
 *  Returns 'copied' | 'shared' | 'manual' | 'failed'. */
async function share(textP) {
  textP = Promise.resolve(textP);
  if (window.ClipboardItem && navigator.clipboard && navigator.clipboard.write) {
    try {
      await navigator.clipboard.write([new ClipboardItem({ 'text/plain': textP.then((t) => new Blob([t], { type: 'text/plain' })) })]);
      toast('Copied! Paste it anywhere.'); return 'copied';
    } catch {}
  }
  let text = '';
  try { text = await textP; } catch {}
  if (!text) { toast('Couldn\'t make your share text. Try again.'); return 'failed'; }
  try { await navigator.clipboard.writeText(text); toast('Copied! Paste it anywhere.'); return 'copied'; } catch {}
  if (copyViaTextarea(text)) { toast('Copied! Paste it anywhere.'); return 'copied'; }
  if (navigator.share) {
    try { await navigator.share({ text }); return 'shared'; } catch (e) { if (e && e.name === 'AbortError') { showManualCopy(text); return 'manual'; } }
  }
  showManualCopy(text);
  toast('Couldn\'t copy. Press and hold the text below to copy it.');
  return 'manual';
}
function copyViaTextarea(text) {
  const btn = document.activeElement;
  const ta = document.createElement('textarea');
  ta.value = text; ta.setAttribute('readonly', ''); ta.contentEditable = 'true';
  ta.style.cssText = 'position:fixed;top:0;left:0;width:1px;height:1px;opacity:0;font-size:16px;border:0;padding:0;';
  document.body.appendChild(ta);
  let ok = false;
  try {
    ta.focus({ preventScroll: true }); ta.select();
    const range = document.createRange(); range.selectNodeContents(ta);
    const sel = getSelection(); sel.removeAllRanges(); sel.addRange(range);
    ta.setSelectionRange(0, text.length);
    ok = document.execCommand('copy');
  } catch {}
  ta.remove(); try { getSelection()?.removeAllRanges(); } catch {}
  btn?.focus?.({ preventScroll: true });
  return ok;
}
/** Last resort: show the share text in a selectable box under the button. */
function showManualCopy(text) {
  const btn = $('#share'); if (!btn) return;
  let box = $('#sharebox');
  if (!box) {
    box = document.createElement('textarea');
    box.id = 'sharebox'; box.className = 'sharebox'; box.readOnly = true; box.setAttribute('aria-label', 'Your result, select and copy');
    btn.insertAdjacentElement('afterend', box);
  }
  box.value = text; box.rows = text.split('\n').length + 1;
  try { box.focus({ preventScroll: true }); box.select(); } catch {}
}
/** Private stat: one row per Share tap and its outcome (no player id). Fire-and-forget. */
function logSharePress(outcome) {
  try {
    const code = ((day.shareUrl || '').match(/\/s\/([2-9A-HJ-NP-Z]{5,6})$/) || [])[1] || '';
    if (!PREVIEW) fetch('/api/share/press', { method: 'POST', keepalive: true, headers: { 'content-type': 'application/json' }, body: JSON.stringify({ day: DAY, code, outcome }) }).catch(() => {});
  } catch {}
}

let cdTimer;
function tick() {
  clearInterval(cdTimer);
  const f = () => {
    const el = $('#cd'); if (!el) return clearInterval(cdTimer);
    const s = Math.max(0, Math.floor((nextRollover() - Date.now()) / 1000));
    if (s === 0) { location.reload(); return; }
    const hh = String(Math.floor(s / 3600)).padStart(2, '0'), mm = String(Math.floor(s / 60) % 60).padStart(2, '0'), ss = String(s % 60).padStart(2, '0');
    el.textContent = `${hh}:${mm}:${ss}`;
  };
  f(); cdTimer = setInterval(f, 1000);
}

function scheduleRollover() {
  const delay = Math.max(50, nextRollover() - Date.now() + 1000);
  setTimeout(() => {
    const midRound = day.results.length > 0 && !day.done;
    if (!midRound) location.reload();
    else scheduleRollover();
  }, delay);
}

function toast(msg) { const t = document.createElement('div'); t.className = 'toast'; t.textContent = msg; document.body.appendChild(t); setTimeout(() => t.classList.add('out'), 1800); setTimeout(() => t.remove(), 2300); }

async function api(path, body) {
  if (ARC && ARC.mode === 'play') path = path.replace(/^\/api\/(puzzle|guess|score|today)\b/, (m, k) => '/api/archive/' + (k === 'today' ? 'stats' : k)); // archive plays use their own endpoints
  if (PREVIEW && !/^\/api\/(puzzle|guess)\b/.test(path)) throw new Error('preview');
  const headers = { ...(body ? { 'content-type': 'application/json' } : {}), ...(PREVIEW ? { 'x-preview-token': PREVIEW.token } : {}) };
  const r = await fetch(path, body ? { method: 'POST', headers, body: JSON.stringify(body) } : { headers });
  if (!r.ok) throw new Error(`${r.status}`);
  return r.json();
}

// ---------- boot ----------
async function boot() {
  const d = new Date(dateForPuzzle(DAY) + 'T12:00:00Z'); $('#sub').textContent = ARC ? `Archive · Daily #${DAY}` : `Daily #${DAY} · ${d.toLocaleDateString('en-US', { month: 'short', day: 'numeric', timeZone: 'UTC' })}`;
  if (PREVIEW) $('#sub').textContent = `PREVIEW · Daily #${DAY}`;
  updateScale(false);
  try { puzzle = await api(`/api/puzzle?day=${DAY}`); }
  catch { card.innerHTML = `<p class="qtext">Couldn't load today's questions. Check your connection and refresh.</p>`; return; }
  day.results.forEach((r, i) => addBlock(puzzle.questions[i], r, false));
  setTotal(false); updateScale(false);
  if (day.done) {
    renderResults(day.rank || null);
    if (!day.rank || day.rank.error) finish();
    else api(`/api/today?day=${DAY}&score=${day.results.reduce((a, r) => a + r.points, 0)}&playerId=${encodeURIComponent(store.playerId || '')}`).then(r => { day.rank = pickStats(r); save(); renderResults(day.rank); }).catch(() => {});
  } else if (day.results.length === QUESTIONS_PER_DAY) finish();
  else if (day.results.length) renderReveal(day.results.length - 1, false);
  else renderQuestion();
}

// Social-card mode (used by scripts/gen-og.mjs): a static showcase tower.
function og() {
  document.body.classList.add('og');
  const demo = [['globe', 71], ['trophy', 64], ['plane', 96], ['candy', 82]];
  demo.forEach(([icon, p], i) => addBlock({ icon }, { points: p }, false));
  blockIdx = 5; crumble({ icon: 'castle' }, { over: true }, false, 4);
  card.innerHTML = `<div class="ogtag">How close can you get<br/><b>without going over?</b></div><div class="ogsub">6 number questions a day · stack the tallest tower</div><div class="ogurl">kytheros.app</div>`;
  qb.hidden = false; qb.style.bottom = stackH + 26 + 'px';
  $('#total').textContent = '313'; towerwrap.style.transform = 'scale(1.22)';
}
if (OG) og();
else if (DASH) {
  Object.assign(dashCtx, { $, esc, api, toast, store, save, card, qb, stage, fmt, updateScale, showStage: () => showStage(), setSub: (t) => { $('#sub').textContent = t; } });
  $('#sub').textContent = 'Daily Dash';
  updateScale(false);
  dashPage(dashCtx);
} else {
  if (!PREVIEW && !ARC) syncDashSign = dashSign({ $, esc, api, toast, store, save }, stage, qb);
  if (ARC && ARC.mode === 'list') archiveList(); else boot();
  if (!ARC) scheduleRollover();
  if (!PREVIEW) { if (arcState.unlocked) insertTabs(ARC ? 'archive' : 'today'); archiveInit(); } // cached unlock shows the tabs at once (no layout jump)
}
addEventListener('resize', () => updateScale(false));

// Mobile answer entry (game + /dash): while an answer field in the card has focus (keyboard up), hide the footer
// (Made Of card) so only the question, input and the submit button sit above the keyboard; it comes back on blur.
const touchUI = matchMedia('(hover: none) and (pointer: coarse)');
function kbSync() {
  const el = document.activeElement;
  const typing = touchUI.matches && !!el && el.matches?.('#card input, #card textarea');
  document.body.classList.toggle('typing', typing);
  // room to scroll the submit button above the keyboard even where the page itself is shorter than that
  document.documentElement.style.setProperty('--kbpad', typing && kbOpen() ? Math.round(innerHeight - window.visualViewport.height) + 'px' : '0px');
  if (!typing) return;
  const b = $('#gobtn'); if (!b) return;
  const vv = window.visualViewport, top = vv ? vv.offsetTop : 0, h = vv ? vv.height : innerHeight;
  const d = b.getBoundingClientRect().bottom + 10 - (top + h);
  if (d > 0) scrollBy(0, d);
}
addEventListener('focusin', kbSync);
addEventListener('resize', kbSync);
window.visualViewport?.addEventListener('resize', kbSync);

// Submit / keyboard close (game + /dash): scroll back to the top so the stage, where the answer animation, the new block
// and the Dash trophy play, is on screen from the start. The keyboard (iOS especially) closes late and may restore its
// own scroll, so the scroll is re-asserted on every viewport resize until the keyboard is down and the page sits at
// the top (capped at 3 s; a couple of fallback checks cover browsers that never fire a late resize).
const kbOpen = () => { const vv = window.visualViewport; return !!vv && innerHeight - vv.height > 120; };
let stageUntil = 0;
function settleStage() {
  if (!stageUntil) return;
  if (Date.now() > stageUntil) { stageUntil = 0; return; }
  if (kbOpen()) return; // keyboard still on its way down: the next visualViewport resize lands here again
  const vvTop = window.visualViewport ? window.visualViewport.offsetTop : 0;
  if (window.scrollY > 2 || vvTop > 2) window.scrollTo({ top: 0, behavior: 'auto' });
}
function showStage({ blur = true } = {}) {
  const el = document.activeElement;
  if (blur && el && el.blur && el.matches?.('input, textarea')) el.blur(); // closes the keyboard
  document.body.classList.remove('typing');
  stageUntil = Date.now() + 3000;
  if (!kbOpen()) window.scrollTo({ top: 0, behavior: reduceMotion ? 'auto' : 'smooth' });
  else settleStage();
  for (const ms of [450, 1000, 1800]) setTimeout(settleStage, ms);
}
window.visualViewport?.addEventListener('resize', settleStage);

// Open dialogs (Dash sign-up) with the keyboard up: pin the dialog to the visible area (visualViewport, which iOS shrinks
// for the keyboard + AutoFill bar while the layout viewport stays full height), scroll inside it, keep the submit button
// stuck to its bottom, and show the title + start of the instructions whenever the focused field still fits under them.
function fitDialogs() {
  const vv = window.visualViewport, kb = kbOpen();
  document.querySelectorAll('dialog').forEach((d) => {
    const on = d.open && kb;
    d.classList.toggle('kbfit', on);
    if (on) { d.style.setProperty('--vvt', Math.round(vv.offsetTop) + 'px'); d.style.setProperty('--vvh', Math.round(vv.height) + 'px'); }
    else { d.style.removeProperty('--vvt'); d.style.removeProperty('--vvh'); }
  });
  const f = document.activeElement, d = f?.closest?.('dialog.kbfit');
  if (!d || !f.matches('input, textarea')) return;
  const go = d.querySelector('form .go'), reserve = go ? go.offsetHeight + 14 : 0;
  const fieldBottom = f.getBoundingClientRect().bottom - d.getBoundingClientRect().top + d.scrollTop; // in dialog content coords
  d.scrollTop = fieldBottom <= d.clientHeight - reserve ? 0 : fieldBottom - (d.clientHeight - reserve) + 8;
}
window.visualViewport?.addEventListener('resize', fitDialogs);
window.visualViewport?.addEventListener('scroll', fitDialogs);
addEventListener('focusin', () => requestAnimationFrame(fitDialogs));
addEventListener('resize', settleStage);
addEventListener('scrollend', settleStage);
// keyboard dismissed without submitting (tapped outside the answer form): don't leave the view stuck down at the input
addEventListener('focusout', (e) => {
  setTimeout(kbSync, 60);
  const t = e.target, to = e.relatedTarget;
  if (!touchUI.matches || !t?.matches?.('#card input, #card textarea') || stageUntil) return;
  if (to && to.closest?.('#card form')) return; // ▲/▼ or another field in the same form: keep the position
  setTimeout(() => { if (!document.activeElement?.matches?.('#card input, #card textarea') && window.scrollY > 2) showStage({ blur: false }); }, 80);
});

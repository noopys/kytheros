import '@fontsource/press-start-2p/400.css';
import '@fontsource/pixelify-sans/500.css';
import '@fontsource/pixelify-sans/700.css';
import './style.css';
import './fonts.js';
import { puzzleNumber, bar, fmt, MAX_TOTAL, QUESTIONS_PER_DAY, nextRollover } from './core.js';
import { blockCanvas, questionBlock, plinth, themeColors, blockSize } from './pixel.js';

const SITE = 'https://kytheros.madeofgame.workers.dev';
const MADEOF = 'https://made-of.madeofgame.workers.dev/r/kytheros';
const KEY = 'kytheros:v1';
const $ = (s, r = document) => r.querySelector(s);
const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const reduceMotion = matchMedia('(prefers-reduced-motion: reduce)').matches;

// ---------- persistent state ----------
function load() { try { return JSON.parse(localStorage.getItem(KEY)) || {}; } catch { return {}; } }
const store = load();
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
(function attribution() {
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

const OG = new URLSearchParams(location.search).has('og');
const DAY = puzzleNumber(new Date());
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
  <a class="promo" href="${MADEOF}" rel="noopener">
    <span class="promo-ico" aria-hidden="true">🌍</span>
    <span><b>Also try Made Of:</b> trace everyday objects to the countries that make them</span>
    <span class="promo-go" aria-hidden="true">▸</span>
  </a>
  <nav class="links"><a href="/about">About</a> · <a href="/about#how-to-play">How to play</a> · <span>New tower every day at midnight PT</span></nav>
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
  <form method="dialog"><button class="go">LET'S STACK</button></form>
</div></dialog>`;

(function stars() {
  const sky = $('.sky'); let seed = 7; const r = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
  for (let i = 0; i < 46; i++) { const s = document.createElement('i'); s.style.left = (r() * 100).toFixed(2) + '%'; s.style.top = (r() * 92).toFixed(2) + '%'; if (i % 9 === 0) { s.className = 't'; s.style.animationDelay = (r() * 3).toFixed(2) + 's'; } else if (i % 3 === 0) s.className = 'd'; sky.appendChild(s); }
})();
const tower = $('#tower'), towerwrap = $('#towerwrap'), stage = $('#stage'), card = $('#card');
const base = document.createElement('div'); base.className = 'plinth'; base.appendChild(plinth(252, 27)); tower.appendChild(base);
const qb = document.createElement('div'); qb.className = 'qblock'; qb.appendChild(questionBlock(54)); tower.appendChild(qb);
let stackH = 27; // px above the tower floor
let blockIdx = 0;

$('#help').onclick = () => $('#helpdlg').showModal();
if (!store.seenHelp && !OG) { store.seenHelp = 1; save(); setTimeout(() => $('#helpdlg').showModal(), 300); }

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
  const need = stackH + (day.done ? 18 : 104);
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
  qb.hidden = day.done;
}

function addBlock(q, r, animate) {
  const i = blockIdx++;
  if (r.over) return crumble(q, r, animate, i);
  const { w, h } = blockSize(r.points, q.icon);
  const el = document.createElement('div'); el.className = 'block' + (q.icon === 'plane' ? ' plane' : ' art');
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
  const el = document.createElement('div'); el.className = 'block'; el.style.width = w + 'px'; el.style.height = h + 'px'; el.style.bottom = y + 'px'; el.style.marginLeft = -w / 2 + 'px'; el.style.zIndex = 40;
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
  inp.addEventListener('input', () => { const d = inp.value.replace(/\D/g, '').replace(/^0+(?=\d)/, '').slice(0, 15); inp.value = d ? fmt(Number(d)) : ''; });
  card.querySelectorAll('.step').forEach(b => b.onclick = () => { const v = Number.isFinite(val()) ? val() : 0; inp.value = fmt(Math.max(0, v + Number(b.dataset.d))); });
  $('#gform').onsubmit = (e) => { e.preventDefault(); const g = val(); if (!Number.isFinite(g)) { inp.closest('.inbox').animate([{ transform: 'translateX(0)' }, { transform: 'translateX(-6px)' }, { transform: 'translateX(6px)' }, { transform: 'translateX(0)' }], { duration: 240 }); inp.focus(); return; } submitGuess(i, g); };
  if (matchMedia('(pointer:fine)').matches) inp.focus();
}

async function submitGuess(i, guess) {
  if (busy) return; busy = true; $('#gobtn').disabled = true;
  try {
    const r = await api('/api/guess', { day: DAY, i, guess });
    const res = { guess, answer: r.answer, points: r.points, over: r.over, src: r.src, fact: r.fact };
    day.results.push(res); save();
    if (window.scrollY > 40) window.scrollTo({ top: 0, behavior: reduceMotion ? 'auto' : 'smooth' });
    addBlock(puzzle.questions[i], res, true); setTotal(true);
    renderReveal(i, true);
  } catch (e) { toast('Network hiccup. Try again.'); $('#gobtn').disabled = false; }
  busy = false;
}

function renderReveal(i, fresh) {
  const q = puzzle.questions[i], r = day.results[i], last = i === QUESTIONS_PER_DAY - 1;
  card.innerHTML = `
  <div class="qhead"><span class="qpill">Q${i + 1}</span> of ${QUESTIONS_PER_DAY}</div>
  <p class="qtext small">${esc(q.q)}</p>
  <div class="reveal ${r.over ? 'over' : ''}">
    <div class="ans"><span class="k">ANSWER</span><b>${fmt(r.answer)}</b>${unitText(q)}</div>
    <div class="you">You said ${fmt(r.guess)} → ${r.over ? '<b class="bad">over! 0 pts</b>' : r.guess === r.answer ? '<b class="good">exact! +150</b>' : `<b class="good">+${r.points}</b>`}</div>
    <p class="fact">${esc(r.fact)}</p>
    <a class="src" href="${esc(r.src)}" target="_blank" rel="noopener">Source: ${esc(host(r.src))} ↗</a>
  </div>
  <button class="go" id="next">${last ? 'SEE MY TOWER ▸' : 'NEXT QUESTION ▸'}</button>`;
  $('#next').onclick = () => last ? finish() : renderQuestion();
  if (fresh) card.animate([{ opacity: 0.4, transform: 'translateY(8px)' }, { opacity: 1, transform: 'none' }], { duration: 260, easing: 'ease-out' });
  if (fresh) setTimeout(() => $('#next')?.focus({ preventScroll: true }), 50);
}

async function finish() {
  day.done = true; save(); updateScale(true);
  window.scrollTo({ top: 0, behavior: reduceMotion ? 'auto' : 'smooth' });
  renderResults(null);
  try {
    const a = store.attribution || {};
    const r = await api('/api/score', { day: DAY, playerId: store.playerId, guesses: day.results.map(x => x.guess), source: a.source || '', referrer: a.referrer || '', shareCode: a.shareCode || '' });
    day.rank = pickStats(r); save();
    renderResults(day.rank);
  } catch { renderResults({ error: true }); }
}

const pickStats = (r) => ({ place: r.place, total: r.total, avg: r.avg, average: r.average, counts: r.counts, betterThan: r.betterThan, lower: r.lower, enough: r.enough });
const placeLabel = (s) => s && s.total && Number.isInteger(s.place) ? `#${fmt(s.place)} of ${fmt(s.total)} today` : '';
const avgText = (s) => s.average == null ? '-' : fmt(Math.round(s.average));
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
async function resolveShareUrl() {
  if (day.shareUrl) return day.shareUrl;
  try {
    const t = day.results.reduce((a, r) => a + r.points, 0);
    const r = await api('/api/share', { day: DAY, playerId: store.playerId, score: t });
    if (r && r.url) { day.shareUrl = r.url; save(); return r.url; }
  } catch {}
  return fallbackShareUrl();
}
function compareHtml(s) {
  if (!s) return '<span class="muted">Counting today\'s players…</span>';
  if (s.error) return '<span class="muted">Couldn\'t reach the leaderboard. Your tower is saved.</span>';
  if (!s.total) return 'You\'re the <b>first</b> player today!';
  const place = `<small><b>#${fmt(s.place)}</b> of ${fmt(s.total)} today · average <b>${avgText(s)}</b></small>`;
  if (!s.enough) return `🏁 You're one of the first players today${place}`;
  if (!s.betterThan) return `Today's average is <b>${avgText(s)}</b><small><b>#${fmt(s.place)}</b> of ${fmt(s.total)} today</small>`;
  return `🏆 Better than <b>${s.betterThan}%</b> of players today${place}`;
}
/** Smooth distribution of today's scores (0-600, higher is better, right side), with "You" and a dashed average. */
function curveHtml(counts, mine, average) {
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
  const you = !Number.isInteger(mine) ? '' : (() => { const x = xAt(mine).toFixed(1), y = yAtScore(mine).toFixed(1); return `<line x1="${x}" x2="${x}" y1="${(Number(y) - 6).toFixed(1)}" y2="${base}" stroke="#ffc21a" stroke-width="2"/><circle cx="${x}" cy="${y}" r="5" fill="#ffc21a" stroke="#1a1f45" stroke-width="2"/><text x="${x}" y="13" text-anchor="${anchor(x)}" fill="#ffc21a" font-size="12" font-weight="800">You ${mine}</text>`; })();
  return `<div class="curve" role="img" aria-label="Today's scores${Number.isInteger(mine) ? `, with your ${mine}` : ''}"><svg viewBox="0 0 ${W} ${H}">
    <line x1="${pl}" x2="${W - pr}" y1="${base}" y2="${base}" stroke="#3a4378" stroke-width="1.5"/>
    <defs><linearGradient id="cfill" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#ffc21a" stop-opacity=".42"/><stop offset="1" stop-color="#ffc21a" stop-opacity=".04"/></linearGradient></defs><path d="${d}" fill="url(#cfill)" stroke="#ffd95e" stroke-width="2"/>${avg}${you}
    ${showMin ? `<text x="${pl}" y="${H - 6}" fill="#9aa3d6" font-size="11" font-weight="700">${min}</text>` : ''}${showMax ? `<text x="${W - pr}" y="${H - 6}" text-anchor="end" fill="#9aa3d6" font-size="11" font-weight="700">${max}</text>` : ''}</svg></div>`;
}

function renderResults(rank) {
  const t = day.results.reduce((a, r) => a + r.points, 0);
  const overs = day.results.filter(r => r.over).length;
  const curve = rank && !rank.error && rank.total && rank.counts ? curveHtml(rank.counts, t, rank.average) : '';
  card.innerHTML = `
  <div class="res">
    <div class="restitle">TOWER COMPLETE</div>
    <div class="big"><b id="bigt">${t}</b><span>/ ${MAX_TOTAL}</span></div>
    <div class="place cmp">${compareHtml(rank)}</div>
    ${curve}
    <ol class="recap">${day.results.map((r, i) => `<li><span class="qn">Q${i + 1}</span><span class="bar">${bar(r.points, r.over)}</span><span class="pts ${r.over ? 'bad' : ''}">${r.over ? 'over' : '+' + r.points}</span><span class="aa">${fmt(r.guess)} / ${fmt(r.answer)}</span></li>`).join('')}</ol>
    <button class="go" id="share">SHARE MY TOWER</button>
    <div class="next">Next tower in <b id="cd">--:--:--</b></div>
    ${overs === 0 ? '<div class="muted small">No crumbles today. Nice.</div>' : ''}
  </div>`;
  $('#share').onclick = share;
  tick();
}

async function share() {
  const text = shareText(await resolveShareUrl());
  try { await navigator.clipboard.writeText(text); toast('Copied! Paste it anywhere.'); }
  catch { if (navigator.share) { try { await navigator.share({ text }); } catch {} } else { prompt('Copy your result:', text); } }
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
  const r = await fetch(path, body ? { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(body) } : {});
  if (!r.ok) throw new Error(`${r.status}`);
  return r.json();
}

// ---------- boot ----------
async function boot() {
  const d = new Date(); $('#sub').textContent = `Daily #${DAY} · ${d.toLocaleDateString('en-US', { month: 'short', day: 'numeric' })}`;
  updateScale(false);
  try { puzzle = await api(`/api/puzzle?day=${DAY}`); }
  catch { card.innerHTML = `<p class="qtext">Couldn't load today's questions. Check your connection and refresh.</p>`; return; }
  day.results.forEach((r, i) => addBlock(puzzle.questions[i], r, false));
  setTotal(false); updateScale(false);
  if (day.done) {
    renderResults(day.rank || null);
    if (!day.rank || day.rank.error) finish();
    else api(`/api/today?day=${DAY}&score=${day.results.reduce((a, r) => a + r.points, 0)}`).then(r => { day.rank = pickStats(r); save(); renderResults(day.rank); }).catch(() => {});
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
  card.innerHTML = `<div class="ogtag">How close can you get<br/><b>without going over?</b></div><div class="ogsub">6 number questions a day · stack the tallest tower</div><div class="ogurl">kytheros.madeofgame.workers.dev</div>`;
  qb.hidden = false; qb.style.bottom = stackH + 26 + 'px';
  $('#total').textContent = '313'; towerwrap.style.transform = 'scale(1.22)';
}
if (OG) og(); else { boot(); scheduleRollover(); }
addEventListener('resize', () => updateScale(false));

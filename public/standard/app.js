// Standard: the daily averages game (front end, no build step). Server: worker/standard.js.
import './game-carousel.js';
import { mountArt } from './art.js';

const $ = (s, el = document) => el.querySelector(s);
const STORE = 'standard:v1';
const TZ = 'America/Los_Angeles';
const PER_DAY = 5;

// ---------- saved state ----------
function load() { try { return JSON.parse(localStorage.getItem(STORE)) || {}; } catch { return {}; } }
const S = load();
const save = () => { try { localStorage.setItem(STORE, JSON.stringify(S)); } catch { /* private mode */ } };
if (!S.playerId) {
  const a = crypto.getRandomValues(new Uint8Array(12));
  S.playerId = 'p' + [...a].map((x) => x.toString(16).padStart(2, '0')).join('');
}
S.days = S.days || {};
// First-touch attribution, then strip it from the address bar.
{
  const u = new URL(location.href), ref = (u.searchParams.get('utm_source') || u.searchParams.get('ref') || '').toLowerCase().replace(/[^a-z0-9_-]/g, '').slice(0, 32);
  const code = (u.searchParams.get('s') || '').toUpperCase();
  if (ref && !S.source) S.source = ref;
  if (/^[2-9A-HJ-NP-Z]{6}$/.test(code) && !S.clickCode) S.clickCode = code;
  // Live smoke tests: ?pid=e2etest<9+ more> plays as a test player, whose guesses the server never stores.
  const pid = u.searchParams.get('pid') || '';
  if (/^e2etest[A-Za-z0-9-]{9,57}$/.test(pid) && pid !== S.playerId) { S.playerId = pid; S.days = {}; } // a new test player starts fresh // same rule as the server: 16-64 letters, digits or dashes
  if (u.search) history.replaceState(null, '', u.pathname);
}
save();

// ---------- number formatting ----------
const decimalsOf = (step) => { const s = String(step); return s.includes('.') ? s.split('.')[1].length : 0; };
const fmtN = (v, dec) => Number(v).toLocaleString('en-US', { minimumFractionDigits: dec, maximumFractionDigits: dec });
function fmt(q, v, dec = decimalsOf(q.step)) { return (q.pre || '') + fmtN(v, dec) + (q.suf ? (q.suf.startsWith('°') ? q.suf : ' ' + q.suf) : ''); }
function fmtHtml(q, v) {
  const n = fmtN(v, decimalsOf(q.step));
  return (q.pre ? `<span class="p">${q.pre}</span>` : '') + n + (q.suf ? `<span class="u">${esc(q.suf)}</span>` : '');
}
const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
function snap(q, v) {
  const c = Math.min(q.max, Math.max(q.min, v));
  return +(q.min + Math.round((c - q.min) / q.step) * q.step).toFixed(decimalsOf(q.step));
}
// Short label for chart axes: 523,800 -> 524K
function shortN(q, v) {
  const a = Math.abs(v);
  const s = a >= 1e6 ? (v / 1e6).toFixed(a >= 1e7 ? 0 : 1).replace(/\.0$/, '') + 'M' : a >= 1e4 ? Math.round(v / 1e3) + 'K' : fmtN(v, Math.min(decimalsOf(q.step), a < 10 ? 1 : 0));
  return (q.pre || '') + s;
}
const NICE = [1, 2, 2.5, 5];
function niceAtLeast(x) {
  const p = Math.pow(10, Math.floor(Math.log10(x)));
  for (const m of [...NICE, 10]) if (m * p >= x - 1e-12) return m * p;
  return 10 * p;
}

// ---------- api ----------
async function api(path, body) {
  const r = await fetch(path, body ? { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(body) } : { cache: 'no-store' });
  const d = await r.json().catch(() => ({}));
  if (!r.ok) throw Object.assign(new Error(d.error || 'request failed'), { status: r.status });
  return d;
}

// ---------- the dial ----------
// A ruler that slides under a fixed needle. Drag (with momentum), wheel, arrow keys, the two nudge buttons, or type.
function makeDial(host, q, start, onChange) {
  const span = q.max - q.min;
  const dial = document.createElement('div');
  dial.className = 'dial';
  dial.tabIndex = 0;
  dial.setAttribute('role', 'slider');
  dial.setAttribute('aria-label', 'Your guess');
  dial.setAttribute('aria-valuemin', q.min); dial.setAttribute('aria-valuemax', q.max);
  dial.innerHTML = '<canvas></canvas><div class="needle"></div>';
  host.appendChild(dial);
  const cv = dial.querySelector('canvas'), ctx = cv.getContext('2d');
  let W = 0, H = 0, ppu = 1, v = start, raf = 0, vel = 0, lastMajor = null;

  function layout() {
    const r = dial.getBoundingClientRect(); W = r.width; H = r.height;
    const dpr = Math.min(3, window.devicePixelRatio || 1);
    cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr); ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ppu = (W * 2.6) / span; // the whole range is about 2.6 dial-widths of travel
    draw();
  }
  function draw() {
    if (!W) return;
    ctx.clearRect(0, 0, W, H);
    const minor = niceAtLeast(9 / ppu), label = niceAtLeast(78 / ppu);
    const major = label;
    const x = (val) => W / 2 + (val - v) * ppu;
    const lo = v - W / 2 / ppu, hi = v + W / 2 / ppu;
    // outside the range: hatched
    ctx.fillStyle = 'rgba(29,36,51,.07)';
    if (lo < q.min) ctx.fillRect(0, 0, x(q.min), H);
    if (hi > q.max) ctx.fillRect(x(q.max), 0, W - x(q.max), H);
    ctx.strokeStyle = '#1d2433'; ctx.fillStyle = '#1d2433';
    ctx.font = '700 12px ui-sans-serif, system-ui, -apple-system, Segoe UI, sans-serif';
    ctx.textAlign = 'center'; ctx.textBaseline = 'top';
    const first = Math.ceil(Math.max(lo, q.min) / minor) * minor;
    const base = H - 6;
    for (let t = first; t <= Math.min(hi, q.max) + 1e-9; t += minor) {
      const tt = +t.toFixed(10), px = Math.round(x(tt)) + 0.5;
      const isMajor = Math.abs(tt / major - Math.round(tt / major)) < 1e-6;
      const isMid = !isMajor && Math.abs(tt / (major / 2) - Math.round(tt / (major / 2))) < 1e-6;
      const h = isMajor ? 30 : isMid ? 20 : 12;
      ctx.globalAlpha = isMajor ? 1 : .55; ctx.lineWidth = isMajor ? 2 : 1.25;
      ctx.beginPath(); ctx.moveTo(px, base); ctx.lineTo(px, base - h); ctx.stroke();
      if (isMajor) { ctx.globalAlpha = .9; ctx.fillText(shortN(q, tt), px, 10); }
    }
    ctx.globalAlpha = 1;
    // range ends
    ctx.lineWidth = 3;
    for (const end of [q.min, q.max]) { const px = x(end); if (px > -2 && px < W + 2) { ctx.beginPath(); ctx.moveTo(px, 4); ctx.lineTo(px, H - 4); ctx.stroke(); } }
    ctx.beginPath(); ctx.lineWidth = 1.5; ctx.globalAlpha = .35; ctx.moveTo(Math.max(0, x(q.min)), base + .5); ctx.lineTo(Math.min(W, x(q.max)), base + .5); ctx.stroke(); ctx.globalAlpha = 1;
    // haptic tick on each labelled mark
    const m = Math.round(v / major);
    if (lastMajor !== null && m !== lastMajor && navigator.vibrate && dragging) { try { navigator.vibrate(4); } catch { /* ignore */ } }
    lastMajor = m;
  }
  function set(val, fromUser = true) {
    const nv = Math.min(q.max, Math.max(q.min, val));
    v = nv;
    const s = snap(q, v);
    dial.setAttribute('aria-valuenow', s); dial.setAttribute('aria-valuetext', fmt(q, s));
    draw();
    onChange(s, fromUser);
  }
  // pointer drag + momentum
  let dragging = false, px0 = 0, v0 = 0, samples = [];
  dial.addEventListener('pointerdown', (e) => {
    cancelAnimationFrame(raf); dragging = true; px0 = e.clientX; v0 = v; samples = [[e.timeStamp, e.clientX]];
    dial.setPointerCapture(e.pointerId); dial.focus({ preventScroll: true });
  });
  dial.addEventListener('pointermove', (e) => {
    if (!dragging) return;
    set(v0 - (e.clientX - px0) / ppu);
    samples.push([e.timeStamp, e.clientX]); if (samples.length > 6) samples.shift();
  });
  const end = (e) => {
    if (!dragging) return; dragging = false;
    const a = samples[0], b = samples[samples.length - 1];
    const dt = b && a ? b[0] - a[0] : 0;
    vel = dt > 0 && e.timeStamp - b[0] < 80 ? -(b[1] - a[1]) / dt / ppu : 0; // units per ms
    // only fling the way the finger was going
    if (b && Math.sign(vel) !== Math.sign(px0 - b[1])) vel = 0;
    if (Math.abs(vel * ppu) > 0.15) glide(); else set(snap(q, v));
  };
  dial.addEventListener('pointerup', end); dial.addEventListener('pointercancel', end);
  function glide() {
    let t0 = null;
    const step = (t) => {
      // A frame's timestamp can be older than the release, so never step backwards in time.
      const dt = t0 === null ? 16 : Math.max(0, Math.min(40, t - t0)); t0 = t;
      set(v + vel * dt);
      vel *= Math.pow(0.9955, dt);
      if ((v <= q.min || v >= q.max) || Math.abs(vel * ppu) < 0.02) { set(snap(q, v)); return; }
      raf = requestAnimationFrame(step);
    };
    raf = requestAnimationFrame(step);
  }
  dial.addEventListener('wheel', (e) => {
    e.preventDefault(); cancelAnimationFrame(raf);
    const d = Math.abs(e.deltaX) > Math.abs(e.deltaY) ? e.deltaX : e.deltaY;
    set(snap(q, v + d / ppu));
  }, { passive: false });
  const fine = () => q.step;
  const coarse = () => Math.max(q.step, niceAtLeast(span / 50));
  dial.addEventListener('keydown', (e) => {
    const k = e.key; let nv = null;
    if (k === 'ArrowRight' || k === 'ArrowUp') nv = v + (e.shiftKey ? coarse() : fine());
    else if (k === 'ArrowLeft' || k === 'ArrowDown') nv = v - (e.shiftKey ? coarse() : fine());
    else if (k === 'PageUp') nv = v + coarse(); else if (k === 'PageDown') nv = v - coarse();
    else if (k === 'Home') nv = q.min; else if (k === 'End') nv = q.max;
    if (nv !== null) { e.preventDefault(); cancelAnimationFrame(raf); set(snap(q, nv)); }
  });
  new ResizeObserver(layout).observe(dial);
  requestAnimationFrame(() => { layout(); set(start, false); });
  return {
    el: dial,
    get value() { return snap(q, v); },
    set: (val) => { cancelAnimationFrame(raf); set(snap(q, val)); },
    nudge: (dir, big) => { cancelAnimationFrame(raf); set(snap(q, snap(q, v) + dir * (big ? coarse() : fine()))); },
  };
}

// Hold-to-repeat for the nudge buttons (speeds up the longer you hold).
function repeater(btn, fn) {
  let t = 0, n = 0;
  const stop = () => { clearTimeout(t); t = 0; };
  const tick = () => { n++; fn(n > 12); t = setTimeout(tick, n < 4 ? 160 : n < 12 ? 70 : 45); };
  btn.addEventListener('pointerdown', (e) => { e.preventDefault(); n = 0; fn(false); t = setTimeout(tick, 380); });
  for (const ev of ['pointerup', 'pointerleave', 'pointercancel']) btn.addEventListener(ev, stop);
  btn.addEventListener('keydown', (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); fn(false); } });
}

// ---------- the bell curve ----------
// bins: 40 counts over [min, max]. Smoothed with a small Gaussian so a handful of guesses still reads as a curve.
function curveSvg(q, bins, marks, opts = {}) {
  const Wv = 340, Hv = opts.h || 150, top = 22, base = Hv - 22, n = bins.length;
  const total = bins.reduce((a, b) => a + b, 0) || 1;
  const sig = Math.max(1.1, 3.2 - Math.log10(total + 1)); // fewer guesses -> wider smoothing
  const sm = bins.map((_, i) => bins.reduce((acc, c, j) => acc + c * Math.exp(-((i - j) ** 2) / (2 * sig * sig)), 0));
  const peak = Math.max(...sm) || 1;
  const X = (val) => 10 + ((val - q.min) / (q.max - q.min)) * (Wv - 20);
  const pts = sm.map((y, i) => [10 + ((i + 0.5) / n) * (Wv - 20), base - (y / peak) * (base - top)]);
  let d = `M10 ${base} L${pts[0][0].toFixed(1)} ${base} `;
  // Catmull-Rom through the points
  for (let i = 0; i < pts.length; i++) {
    const p0 = pts[Math.max(0, i - 1)], p1 = pts[i], p2 = pts[Math.min(pts.length - 1, i + 1)], p3 = pts[Math.min(pts.length - 1, i + 2)];
    if (i === 0) { d += `L${p1[0].toFixed(1)} ${p1[1].toFixed(1)} `; }
    if (i < pts.length - 1) {
      const c1 = [p1[0] + (p2[0] - p0[0]) / 6, p1[1] + (p2[1] - p0[1]) / 6], c2 = [p2[0] - (p3[0] - p1[0]) / 6, p2[1] - (p3[1] - p1[1]) / 6];
      d += `C${c1[0].toFixed(1)} ${c1[1].toFixed(1)} ${c2[0].toFixed(1)} ${c2[1].toFixed(1)} ${p2[0].toFixed(1)} ${p2[1].toFixed(1)} `;
    }
  }
  d += `L${pts[pts.length - 1][0].toFixed(1)} ${base} L${Wv - 10} ${base} Z`;
  const tv = [q.min, (q.min + q.max) / 2, q.max].map((t) => snap(q, t));
  // One number style for all three axis labels (no "2.0 · 7.0 · 12").
  const tl = tv.every((t) => Math.abs(t) < 1e4 && Number.isInteger(t)) ? tv.map((t) => (q.pre || '') + fmtN(t, 0)) : tv.map((t) => shortN(q, t));
  const ticks = tv.map((t, i) => `<text class="axis" x="${X(t)}" y="${Hv - 6}" text-anchor="${['start', 'middle', 'end'][i]}">${esc(tl[i])}</text>`).join('');
  // markers: [{ v, color, label, dash, cls, w }]. Each is a line with a dot on top; the legend under the chart names them.
  const mk = marks.map((m) => {
    const x = X(Math.min(q.max, Math.max(q.min, m.v)));
    return `<g class="${m.cls || ''}" style="animation-delay:${m.delay || 0}s"><line x1="${x}" x2="${x}" y1="${top - 10}" y2="${base}" stroke="${m.color}" stroke-width="${m.w || 2.5}" ${m.dash ? 'stroke-dasharray="4 3"' : ''} stroke-linecap="round"/>`
      + `<circle cx="${x}" cy="${top - 12}" r="${m.dash ? 4 : 5}" fill="${m.color}" stroke="#1d2433" stroke-width="1.5"/></g>`;
  }).join('');
  return `<svg viewBox="0 0 ${Wv} ${Hv}" role="img" aria-label="${esc(opts.aria || 'Bell curve of guesses')}">
    <line x1="10" x2="${Wv - 10}" y1="${base}" y2="${base}" stroke="#1d2433" stroke-width="1.5"/>
    <path class="curve curve-grow" d="${d}"/>${ticks}${mk}</svg>`;
}

// ---------- scoring words ----------
const tierOf = (p) => (p >= 90 ? 5 : p >= 70 ? 4 : p >= 40 ? 3 : p >= 15 ? 2 : 1);
const EMOJI = { 5: '🟩', 4: '🟩', 3: '🟨', 2: '🟧', 1: '🟥' };
const emojiFor = (p) => (p >= 97 ? '🎯' : EMOJI[tierOf(p)]);
function titleFor(total) {
  if (total >= 450) return 'Off the charts';
  if (total >= 350) return 'Above average';
  if (total >= 250) return 'Perfectly average';
  if (total >= 150) return 'Below average';
  return 'Outlier';
}
const sigmaText = (s) => (s < 0.05 ? 'Dead on' : `${s.toFixed(1)}σ off`);

// ---------- screens ----------
let P = null; // today's puzzle
const stage = $('#stage');
const dayState = () => (S.days[P.day] = S.days[P.day] || { r: [] });

function setMeta() {
  const d = new Date(P.date + 'T12:00:00Z');
  $('#meta').textContent = `#${P.day} · ${d.toLocaleDateString('en-US', { month: 'short', day: 'numeric', timeZone: 'UTC' })}`;
}
function pips(cur) {
  const r = dayState().r;
  $('#pips').innerHTML = Array.from({ length: PER_DAY }, (_, i) => {
    const res = r[i];
    if (res) return `<li class="done" aria-label="Question ${i + 1}: ${res.points} points"><i class="t${tierOf(res.points)}"></i></li>`;
    return `<li class="${i === cur ? 'cur' : ''}" aria-label="Question ${i + 1}"></li>`;
  }).join('');
}

function showQuestion(i) {
  const q = P.questions[i];
  pips(i);
  const ds = dayState();
  const start = ds.draft && ds.draft.n === i ? ds.draft.v : snap(q, (q.min + q.max) / 2);
  stage.innerHTML = `<section class="card fade-in">
    <div class="qhead"><span class="pill">Q${i + 1} of ${PER_DAY}</span><span class="pill soft">Average</span></div>
    <h1 class="qtext">${esc(q.q)}</h1>
    <div class="art" id="art"></div>
    <div class="readout">
      <button class="nudge" id="minus" aria-label="Lower"><svg viewBox="0 0 16 16"><path d="M3 8h10" stroke="currentColor" stroke-width="2.6" stroke-linecap="round"/></svg></button>
      <button class="value" id="value" aria-label="Your guess, tap to type"></button>
      <button class="nudge" id="plus" aria-label="Higher"><svg viewBox="0 0 16 16"><path d="M3 8h10M8 3v10" stroke="currentColor" stroke-width="2.6" stroke-linecap="round"/></svg></button>
    </div>
    <div id="dialhost"></div>
    <p class="dial-hint ${S.dragged ? 'gone' : ''}" id="hint">Drag the dial to set your guess</p>
    <button class="btn primary" id="lock">Lock it in</button>
  </section>`;
  const valueEl = $('#value');
  const art = mountArt($('#art'), q.art);
  const dial = makeDial($('#dialhost'), q, start, (s, fromUser) => {
    valueEl.innerHTML = fmtHtml(q, s);
    art((s - q.min) / (q.max - q.min), s);
    ds.draft = { n: i, v: s };
    if (fromUser && !S.dragged) { S.dragged = 1; $('#hint').classList.add('gone'); }
  });
  repeater($('#minus'), (big) => dial.nudge(-1, big));
  repeater($('#plus'), (big) => dial.nudge(1, big));
  valueEl.addEventListener('click', () => typeIn(q, dial, valueEl));
  $('#lock').addEventListener('click', () => lock(i, dial.value));
}

function typeIn(q, dial, valueEl) {
  const inp = document.createElement('input');
  inp.className = 'value-input'; inp.inputMode = 'decimal'; inp.enterKeyHint = 'done';
  inp.value = String(dial.value); inp.setAttribute('aria-label', 'Type your guess');
  valueEl.replaceWith(inp); inp.focus(); inp.select();
  let done = false;
  const finish = (apply) => {
    if (done) return; done = true;
    if (apply) {
      const raw = inp.value.replace(/[^0-9.\-]/g, '');
      let n = parseFloat(raw);
      if (/k$/i.test(inp.value.trim())) n *= 1e3; if (/m$/i.test(inp.value.trim())) n *= 1e6;
      if (Number.isFinite(n)) dial.set(n);
    }
    inp.replaceWith(valueEl); valueEl.innerHTML = fmtHtml(q, dial.value);
  };
  inp.addEventListener('keydown', (e) => { if (e.key === 'Enter') finish(true); if (e.key === 'Escape') finish(false); });
  inp.addEventListener('blur', () => finish(true));
}

async function lock(i, value) {
  const btn = $('#lock'); btn.disabled = true; btn.textContent = 'Checking…';
  try {
    const res = await api('/api/guess', { day: P.day, n: i + 1, playerId: S.playerId, guess: value });
    const ds = dayState();
    ds.r[i] = { guess: res.guess, answer: res.answer, points: res.points, sigmas: res.sigmas, crowd: res.crowd, source: res.source, year: res.year, url: res.url, fact: res.fact };
    delete ds.draft; save();
    showReveal(i, true);
  } catch (e) {
    btn.disabled = false; btn.textContent = 'Lock it in';
    toast(e.status === 400 && /not open/.test(e.message) ? 'A new day started. Reloading…' : 'Could not reach the server. Try again.');
    if (e.status === 400 && /not open/.test(e.message)) setTimeout(() => location.reload(), 1200);
  }
}

function showReveal(i, animate) {
  const q = P.questions[i], r = dayState().r[i], c = r.crowd;
  pips(i + 1 < PER_DAY ? i + 1 : -1);
  const marks = [
    { v: c.mean, color: '#b98a12', label: 'Crowd', dash: true, cls: animate ? 'fade-in' : '', delay: .5 },
    { v: r.guess, color: '#2f5bea', label: 'You', cls: animate ? 'fade-in' : '', delay: .3 },
    { v: r.answer, color: '#e0563b', label: 'Answer', w: 3.5, cls: animate ? 'drop' : '', delay: .9 },
  ];
  const chips = [
    `<span class="chip you">You: ${esc(fmt(q, r.guess))}</span>`,
    `<span class="chip">${esc(sigmaText(r.sigmas))}</span>`,
    c.closerThan == null ? `<span class="chip">One of the first guesses today</span>` : c.closerThan > 0 ? `<span class="chip">Closer than ${c.closerThan}% of players</span>` : '',
    c.count > 1 ? (c.beat ? '<span class="chip win">Beat the crowd</span>' : '<span class="chip">Crowd was closer</span>') : '',
  ].join('');
  const last = i === PER_DAY - 1;
  stage.innerHTML = `<section class="card ${animate ? 'fade-in' : ''}">
    <div class="qhead"><span class="pill">Q${i + 1} of ${PER_DAY}</span></div>
    <h1 class="qtext" style="font-size:19px;margin-bottom:8px">${esc(q.q)}</h1>
    <div class="chart">${curveSvg(q, c.bins, marks, { aria: `Guesses from ${c.count} players. Crowd average ${fmt(q, c.mean)}, your guess ${fmt(q, r.guess)}, answer ${fmt(q, r.answer)}.` })}</div>
    <p class="legend"><span><i class="ans"></i>Answer</span><span><i class="you"></i>You</span><span><i class="crowd"></i>Crowd avg ${esc(fmt(q, snap(q, c.mean)))}</span></p>
    ${c.count < 12 ? `<p class="few">${c.count === 1 ? 'You are the first guess today. The curve fills in as people play.' : `${c.count} guesses so far today.`}</p>` : ''}
    <div class="answer-row"><div><div class="k">The average</div><div class="big">${esc(fmt(q, r.answer))}</div></div>
      <div><div class="k" style="text-align:right">Points</div><div class="pts" id="pts">${animate ? 0 : r.points}<small>/100</small></div></div></div>
    <div class="chips">${chips}</div>
    <p class="fact">${esc(r.fact)}</p>
    <p class="src">Source: ${r.url ? `<a href="${esc(r.url)}" target="_blank" rel="noopener nofollow">${esc(r.source)}</a>` : esc(r.source)}${r.year ? ', ' + esc(r.year) : ''}</p>
    <button class="btn primary" id="next">${last ? 'See my results' : 'Next question'}</button>
  </section>`;
  if (animate) countUp($('#pts'), r.points, 900, 700);
  $('#next').addEventListener('click', () => (last ? showResults(true) : showQuestion(i + 1)));
  $('#next').focus({ preventScroll: true });
}

function countUp(el, to, delay, dur) {
  const t0 = performance.now() + delay;
  const f = (t) => {
    const k = Math.min(1, Math.max(0, (t - t0) / dur)), e = 1 - Math.pow(1 - k, 3);
    el.firstChild.nodeValue = Math.round(to * e);
    if (k < 1) requestAnimationFrame(f);
  };
  requestAnimationFrame(f);
}

function streakInfo() {
  const days = Object.keys(S.days).map(Number).filter((d) => S.days[d].done).sort((a, b) => a - b);
  let streak = 0;
  for (let d = P.day; S.days[d] && S.days[d].done; d--) streak++;
  const totals = days.map((d) => S.days[d].total);
  return { played: days.length, streak, avg: totals.length ? Math.round(totals.reduce((a, b) => a + b, 0) / totals.length) : 0 };
}

function shareText(ds) {
  const pts = ds.r.map((r) => r.points);
  const beat = ds.r.filter((r) => r.crowd && r.crowd.beat).length;
  return `STANDARD #${P.day} · ${ds.total}/500\n${titleFor(ds.total)}\n${pts.map(emojiFor).join('')}\nBeat the crowd ${beat}/5`;
}

async function showResults(fresh) {
  const ds = dayState();
  ds.total = ds.r.reduce((a, r) => a + r.points, 0);
  if (!ds.done) { ds.done = 1; ds.doneAt = Date.now(); }
  save();
  pips(-1);
  const st = streakInfo();
  const beat = ds.r.filter((r) => r.crowd && r.crowd.beat).length;
  stage.innerHTML = `<section class="card ${fresh ? 'fade-in' : ''}">
    <div class="res-head">
      <span class="pill">Standard #${P.day}</span>
      <div class="res-title">${titleFor(ds.total)}</div>
      <div class="res-total"><b class="num">${ds.total}</b> / 500 · beat the crowd ${beat}/5</div>
      <div class="bellbar">${ds.r.map((r, i) => `<span class="t${tierOf(r.points)}" style="height:${Math.max(10, r.points * 0.64)}px;animation-delay:${i * 0.08}s" title="Q${i + 1}: ${r.points}"></span>`).join('')}</div>
    </div>
    <p class="rank" id="rank"></p>
    <button class="btn primary share-btn" id="share">Share result</button>
    <ul class="rows">${ds.r.map((r, i) => {
      const q = P.questions[i];
      return `<li><span class="rq">${esc(q.q)}</span><span class="rp">${r.points}</span><span class="rd">You <span class="you">${esc(fmt(q, r.guess))}</span> · Average <span class="ans">${esc(fmt(q, r.answer))}</span></span></li>`;
    }).join('')}</ul>
    <div class="stats"><div><b>${st.played}</b><span>Played</span></div><div><b>${st.streak}</b><span>Streak</span></div><div><b>${st.avg}</b><span>Your avg</span></div></div>
    <p class="next" id="next-in"></p>
  </section>
  <div class="more" id="more"></div>`;
  $('#share').addEventListener('click', () => doShare(ds));
  tickNext();
  try { globalThis.GameCarousel && globalThis.GameCarousel.mount($('#more'), { self: 'standard', heading: 'More daily games' }); } catch { /* row is optional */ }
  try {
    const sc = await api('/api/score', { day: P.day, playerId: S.playerId, source: S.source, shareCode: S.clickCode, guesses: ds.r.map((r) => r.guess) });
    const el = $('#rank'); if (!el) return;
    if (sc.players < 5 || sc.betterThan == null) el.textContent = `You're one of the first ${sc.players > 1 ? sc.players + ' players' : 'players'} today.`;
    else if (sc.betterThan === 0) el.textContent = `Today's average score is ${sc.average}.`;
    else el.textContent = `Better than ${sc.betterThan}% of players today. Average score: ${sc.average}.`;
  } catch { /* results still show */ }
}

let nextTimer = 0;
function tickNext() {
  clearInterval(nextTimer);
  const el = () => $('#next-in');
  const f = () => {
    const e = el(); if (!e) return clearInterval(nextTimer);
    const p = Object.fromEntries(new Intl.DateTimeFormat('en-US', { timeZone: TZ, hourCycle: 'h23', hour: '2-digit', minute: '2-digit', second: '2-digit' }).formatToParts(new Date()).map((x) => [x.type, x.value]));
    let left = 86400 - (+p.hour * 3600 + +p.minute * 60 + +p.second);
    if (left <= 0 || left > 86400) left = 0;
    const h = Math.floor(left / 3600), m = Math.floor(left / 60) % 60, s = left % 60;
    e.textContent = `New questions in ${h}:${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
    if (left <= 1) { clearInterval(nextTimer); setTimeout(() => location.reload(), 2500); }
  };
  f(); nextTimer = setInterval(f, 1000);
}

async function doShare(ds) {
  const btn = $('#share');
  let link = ds.link;
  if (!link) {
    try { link = (await api('/api/share', { day: P.day, playerId: S.playerId, total: ds.total })).url; ds.link = link; save(); }
    catch { link = 'https://standard.kytheros.app/?ref=share'; }
  }
  const text = shareText(ds) + '\n' + link;
  let ok = false;
  const touch = matchMedia('(pointer: coarse)').matches;
  if (touch && navigator.share) { try { await navigator.share({ text }); ok = true; } catch (e) { if (e && e.name === 'AbortError') return; } }
  if (!ok) {
    try { await navigator.clipboard.writeText(text); ok = true; }
    catch {
      const ta = document.createElement('textarea'); ta.value = text; ta.style.position = 'fixed'; ta.style.opacity = '0'; document.body.appendChild(ta); ta.select();
      try { ok = document.execCommand('copy'); } catch { ok = false; } ta.remove();
    }
    if (ok) { btn.classList.add('copied'); btn.textContent = 'Copied!'; confetti(btn); setTimeout(() => { btn.classList.remove('copied'); btn.textContent = 'Share result'; }, 1800); }
    else toast('Could not copy. Long-press to copy instead.');
  }
}

// A little burst of tiny bell curves from the share button.
function confetti(from) {
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  const r = from.getBoundingClientRect();
  const colors = ['#e0563b', '#2f5bea', '#f2c14e', '#2e9e5b', '#1d2433'];
  for (let k = 0; k < 18; k++) {
    const s = document.createElement('span');
    const a = (Math.PI * 2 * k) / 18 + Math.random() * .3, d = 60 + Math.random() * 70;
    Object.assign(s.style, { position: 'fixed', left: r.left + r.width / 2 + 'px', top: r.top + r.height / 2 + 'px', width: '8px', height: '8px', borderRadius: k % 2 ? '50%' : '2px',
      background: colors[k % colors.length], pointerEvents: 'none', zIndex: 30, transition: 'transform .7s cubic-bezier(.2,.8,.3,1), opacity .7s ease .2s' });
    document.body.appendChild(s);
    requestAnimationFrame(() => { s.style.transform = `translate(${Math.cos(a) * d}px, ${Math.sin(a) * d - 20}px) rotate(${Math.random() * 360}deg)`; s.style.opacity = '0'; });
    setTimeout(() => s.remove(), 1000);
  }
  try { navigator.vibrate && navigator.vibrate(12); } catch { /* ignore */ }
}

let toastT = 0;
function toast(msg) {
  let t = $('.toast'); if (!t) { t = document.createElement('div'); t.className = 'toast'; t.setAttribute('role', 'status'); document.body.appendChild(t); }
  t.textContent = msg; t.classList.add('on'); clearTimeout(toastT); toastT = setTimeout(() => t.classList.remove('on'), 2600);
}

// ---------- start ----------
const help = $('#help');
$('#help-btn').addEventListener('click', () => help.showModal());
help.addEventListener('click', (e) => { if (e.target === help) help.close(); });

async function start() {
  try { P = await api('/api/puzzle'); }
  catch { stage.innerHTML = '<div class="card err"><p>Could not load today\'s questions.</p><button class="btn primary" onclick="location.reload()">Try again</button></div>'; return; }
  setMeta();
  const ds = dayState();
  if (!S.seenHelp) { S.seenHelp = 1; save(); help.showModal(); }
  const nextI = ds.r.findIndex((r) => !r);
  const answered = ds.r.filter(Boolean).length;
  if (ds.done || answered >= PER_DAY) showResults(false);
  else if (answered > 0 && nextI === -1 && ds.r.length < PER_DAY) showReveal(ds.r.length - 1, false);
  else showQuestion(nextI === -1 ? ds.r.length : nextI);
}
start();

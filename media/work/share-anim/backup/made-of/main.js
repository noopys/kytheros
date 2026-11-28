import '@fontsource/fraunces/500.css';
import '@fontsource/fraunces/700.css';
import '@fontsource/fraunces/800.css';
import '@fontsource/fraunces/600-italic.css';
import '@fontsource/fraunces/500-italic.css';
import '@fontsource/dm-sans/400.css';
import '@fontsource/dm-sans/500.css';
import '@fontsource/dm-sans/700.css';
import '@fontsource/dm-sans/800.css';
import './style.css';
import COUNTRY_LIST from './data/countries.json';
import { puzzleNumber, square, tier, UNRANKED, nextRollover } from './core.js';
import { createMap } from './map.js';
import { hubFromTimezone } from './hub.js';

const CONFIG = Object.assign({ apiBase: '', shareUrl: '' }, window.MADEOF_CONFIG || {});
const API = (CONFIG.apiBase ?? '').replace(/\/$/, '') || (import.meta.env.VITE_API_BASE || '');
const COUNTRIES = new Map(COUNTRY_LIST.map(c => [c.id, c]));
const CONTINENT = { AF: 'Africa', AS: 'Asia', EU: 'Europe', NA: 'North America', SA: 'South America', OC: 'Oceania' };
const STORE_KEY = 'madeof:v1';
const $ = (s, r = document) => r.querySelector(s);
const app = $('#app');

// ---------------- storage ----------------
function load() {
  try { const s = JSON.parse(localStorage.getItem(STORE_KEY)); if (s && s.history) return s; } catch {}
  return { history: {}, seenHelp: false };
}
function save() { localStorage.setItem(STORE_KEY, JSON.stringify(state)); }
const state = load();
if (!state.playerId) { state.playerId = (crypto.randomUUID?.() ?? (Date.now().toString(36) + Math.random().toString(36).slice(2) + Math.random().toString(36).slice(2))); save(); }

// First-touch attribution only. Silent: no UI change. Capture ?ref= / utm_source / ?s=, then strip them from the address bar.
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
function captureAttribution() {
  if (!state.attribution) {
    const params = new URLSearchParams(location.search);
    const raw = (params.get('ref') || params.get('utm_source') || '').trim().toLowerCase();
    const shareCode = /^[2-9A-HJ-NP-Z]{5,6}$/.test((params.get('s') || '').toUpperCase()) ? (params.get('s') || '').toUpperCase() : '';
    const source = /^[a-z][a-z0-9_-]{0,31}$/.test(raw) ? raw.slice(0, 32) : (shareCode ? 'share' : '');
    let referrer = '';
    try {
      if (document.referrer) {
        const u = new URL(document.referrer);
        if (u.origin !== location.origin) referrer = (u.origin + u.pathname).slice(0, 200);
      }
    } catch {}
    state.attribution = { source, referrer, shareCode, at: Date.now() };
    save();
  }
  cleanTrackingParams();
}
captureAttribution();

let day = puzzleNumber();
let puzzle = null;
function entryFor(n) { return (state.history[n] ||= { picks: [], ranks: [], done: false }); }

function applySavedReveals(e) {
  if (!puzzle || !e?.reveals) return;
  e.reveals.forEach((rev, i) => {
    if (rev && puzzle.parts[i]) Object.assign(puzzle.parts[i], rev);
  });
}

async function loadPuzzle() {
  const n = puzzleNumber();
  try {
    const data = await api(`/api/puzzle?day=${n}`);
    day = data.day;
    puzzle = data;
    const e = entryFor(day);
    if (e.emoji == null && data.emoji) { e.emoji = data.emoji; e.name = data.name; save(); }
    applySavedReveals(e);
    return true;
  } catch {
    renderLoadError();
    return false;
  }
}

function renderLoadError() {
  renderBrand();
  app.innerHTML = `
    <section class="start">
      <div class="kicker">Made Of #${day}</div>
      <h1>Couldn't load today's puzzle<small>Check your connection and try again.</small></h1>
      <button class="btn accent block" id="play">Try again</button>
    </section>`;
  $('#play').onclick = () => boot();
}

async function ensureReveals(e) {
  applySavedReveals(e);
  if (puzzle?.parts?.every((part) => part.ranked && part.ranked[0])) return;
  if (!e?.picks || e.picks.length !== puzzle?.parts?.length) return;
  try {
    const attr = state.attribution || {};
    const res = await api('/api/score', { method: 'POST', body: JSON.stringify({ day, picks: e.picks, playerId: state.playerId, source: attr.source || '', referrer: attr.referrer || '', shareCode: attr.shareCode || '' }) });
    e.submitted = true;
    if (Array.isArray(res.parts)) {
      res.parts.forEach((part, i) => { if (puzzle.parts[i]) Object.assign(puzzle.parts[i], part); });
      e.reveals = res.parts;
    }
    if (Array.isArray(res.ranks)) e.ranks = res.ranks;
    if (Number.isInteger(res.score)) e.score = res.score;
    if (res && res.day != null) e.today = res;
    save();
  } catch {}
}

async function boot() {
  const ok = await loadPuzzle();
  if (!ok) return;
  const e = entryFor(day);
  if (e.done) await ensureReveals(e);
  renderStart();
}

// ---------------- helpers ----------------
const flag = iso2 => iso2 ? String.fromCodePoint(...[...iso2.toUpperCase()].map(c => 127397 + c.charCodeAt(0))) : '🏳️';
const cname = id => COUNTRIES.get(id)?.name ?? id;
const norm = s => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9 ]/g, '');
const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const sum = a => a.reduce((x, y) => x + y, 0);
function toast(msg) { const t = $('#toast'); t.textContent = msg; t.classList.add('show'); clearTimeout(toast.t); toast.t = setTimeout(() => t.classList.remove('show'), 1800); }
function rankLabel(r) { return r >= UNRANKED ? '15+' : '#' + r; }
function continentsOf(p) { return new Set((p.parts || []).map(x => x.ranked?.[0] && COUNTRIES.get(x.ranked[0].id)?.continent).filter(Boolean)); }

function renderBrand() { $('#brand-num').textContent = '#' + day; }

// ---------------- start screen ----------------
function renderStart() {
  renderBrand();
  const e = entryFor(day);
  const inProgress = e.picks.length > 0 && !e.done;
  const date = new Date().toLocaleDateString(undefined, { weekday: 'long', month: 'long', day: 'numeric' });
  app.innerHTML = `
    <section class="start">
      <div class="kicker">Made Of #${day} · ${esc(date)}</div>
      <div class="hero-emoji" aria-hidden="true">${puzzle.emoji}</div>
      <h1>${esc(puzzle.name)}<small>What's it made of — and where?</small></h1>
      <div class="mystery" aria-label="${puzzle.parts.length} parts">${puzzle.parts.map((p, i) => i < e.picks.length ? `<span style="border-style:solid;color:inherit">${p.emoji}</span>` : '<span>?</span>').join('')}</div>
      <p class="sub">Trace ${puzzle.parts.length} ingredients to the country that produces the most of each. Lower score wins.</p>
      <button class="btn accent block" id="play">${e.done ? 'See today’s results' : inProgress ? 'Continue' : 'Start tracing'}</button>
      <div class="meta"><button class="textlink" id="howto">How to play</button></div>
    </section>`;
  $('#play').onclick = () => (e.done ? renderEnd() : renderRound());
  $('#howto').onclick = () => openHelp();
}

// ---------------- round ----------------
let map = null;
function renderRound() {
  renderBrand();
  const e = entryFor(day);
  const i = e.picks.length;
  if (i >= puzzle.parts.length) return finish();
  const part = puzzle.parts[i];
  let selected = null;

  app.innerHTML = `
    <section class="round">
      <div class="objbar">
        <span class="obj-emoji">${puzzle.emoji}</span><span class="obj-name">${esc(puzzle.name)}</span>
        <div class="chips">${puzzle.parts.map((p, j) => `<span class="chip ${j === i ? 'current' : ''}" ${j < i ? `data-tier="${tier(e.ranks[j])}"` : ''} title="${esc(p.label)}">${p.emoji}</span>`).join('')}</div>
      </div>
      <div class="question">
        <div class="q-emoji">${part.emoji}</div>
        <div><div class="q-step">Part ${i + 1} of ${puzzle.parts.length}</div><h2>${esc(part.label)}</h2><p>Which country produces the most?</p></div>
      </div>
      <div id="mapslot" style="display:contents"></div>
      <div class="side" id="side">
        <div class="picker" id="picker">
          <div class="searchbox">
            <svg class="mag" width="18" height="18" viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="M10 2a8 8 0 0 1 6.3 12.9l5.4 5.4-1.4 1.4-5.4-5.4A8 8 0 1 1 10 2zm0 2a6 6 0 1 0 0 12 6 6 0 0 0 0-12z"/></svg>
            <input id="search" type="text" role="combobox" aria-expanded="false" aria-controls="results" aria-autocomplete="list" autocomplete="off" placeholder="Tap the map or search a country…" />
            <ul class="listbox" id="results" role="listbox" hidden></ul>
          </div>
          <div class="lockrow">
            <div class="selected-pill empty" id="pill">No country selected</div>
            <button class="btn accent" id="lock" disabled>Lock in</button>
          </div>
        </div>
      </div>
    </section>`;

  map = createMap($('#mapslot'), { countries: COUNTRIES, onPick: id => choose(id, false) });
  const input = $('#search'), list = $('#results');
  let active = -1, results = [];

  function choose(id, fromSearch) {
    selected = id;
    map.select(id);
    if (fromSearch) map.focus(id);
    const c = COUNTRIES.get(id);
    const pill = $('#pill'); pill.classList.remove('empty');
    pill.innerHTML = `<span class="flag">${flag(c.iso2)}</span><span>${esc(c.name)}</span>`;
    $('#lock').disabled = false;
  }
  function showResults() {
    const q = norm(input.value.trim());
    if (!q) { list.hidden = true; input.setAttribute('aria-expanded', 'false'); return; }
    results = COUNTRY_LIST.map(c => {
      const names = [c.name, ...(c.aliases || [])].map(norm);
      const score = names.some(n => n.startsWith(q)) ? 0 : names.some(n => n.split(' ').some(w => w.startsWith(q))) ? 1 : names.some(n => n.includes(q)) ? 2 : 9;
      return { c, score };
    }).filter(x => x.score < 9).sort((a, b) => a.score - b.score || a.c.name.localeCompare(b.c.name)).slice(0, 8).map(x => x.c);
    active = results.length ? 0 : -1;
    list.innerHTML = results.length ? results.map((c, j) => `<li role="option" id="opt-${c.id}" data-id="${c.id}" aria-selected="${j === active}"><span class="flag">${flag(c.iso2)}</span>${esc(c.name)}</li>`).join('')
      : '<li aria-disabled="true" style="color:var(--muted)">No match</li>';
    list.hidden = false; input.setAttribute('aria-expanded', 'true');
  }
  function highlight() { [...list.children].forEach((li, j) => li.setAttribute('aria-selected', j === active)); if (results[active]) input.setAttribute('aria-activedescendant', 'opt-' + results[active].id); }
  input.addEventListener('input', showResults);
  input.addEventListener('keydown', ev => {
    if (ev.key === 'ArrowDown') { active = Math.min(results.length - 1, active + 1); highlight(); ev.preventDefault(); }
    else if (ev.key === 'ArrowUp') { active = Math.max(0, active - 1); highlight(); ev.preventDefault(); }
    else if (ev.key === 'Enter') {
      if (!list.hidden && results[active]) { pick(results[active].id); ev.preventDefault(); }
      else if (selected) lock();
    } else if (ev.key === 'Escape') { list.hidden = true; }
  });
  list.addEventListener('mousedown', ev => ev.preventDefault());
  list.addEventListener('click', ev => { const li = ev.target.closest('li[data-id]'); if (li) pick(li.dataset.id); });
  input.addEventListener('blur', () => setTimeout(() => (list.hidden = true), 120));
  function pick(id) { input.value = ''; list.hidden = true; choose(id, true); input.blur(); }
  $('#lock').onclick = lock;

  async function lock() {
    if (!selected) return;
    const btn = $('#lock');
    btn.disabled = true;
    try {
      const res = await api('/api/guess', { method: 'POST', body: JSON.stringify({ day, i, pick: selected }) });
      Object.assign(part, res.part || {});
      e.picks.push(selected);
      e.ranks.push(res.rank);
      e.reveals = e.reveals || [];
      e.reveals[i] = res.part;
      if (puzzle.emoji) { e.emoji = puzzle.emoji; e.name = puzzle.name; }
      save();
      showReveal(part, selected, res.rank, i);
    } catch {
      btn.disabled = false;
      toast("Couldn't score that guess. Check your connection and try again.");
    }
  }
}

function showReveal(part, pickId, rank, i) {
  const t = tier(rank);
  map.reveal(part, pickId, t);
  map.resetZoom();
  const chip = document.querySelectorAll('.chip')[i]; chip?.setAttribute('data-tier', t);
  const top = part.ranked[0];
  const n = cname(pickId);
  const head = {
    gold: [`Spot on!`, `${n} is the world's #1 producer.`],
    good: [`So close — #${rank}`, `${n} is a top-3 producer. #1 is ${cname(top.id)}.`],
    ok: [`${n} is #${rank}`, `A solid producer, but #1 is ${cname(top.id)}.`],
    miss: rank >= UNRANKED ? [`Not in the top 15`, `${n} isn't a major producer. #1 is ${cname(top.id)}.`] : [`${n} is #${rank}`, `Way down the list. #1 is ${cname(top.id)}.`],
  }[t];
  const podium = part.ranked.filter(r => r.rank <= 3).slice(0, 3);
  const youRow = podium.some(r => r.id === pickId) ? null : (part.ranked.find(r => r.id === pickId) || { id: pickId, rank: null, share: null });
  const maxShare = Math.max(...part.ranked.map(r => r.share), 1);
  const row = (r, you) => `<li class="${r.id === pickId ? 'you' : ''}"><span class="pos">${r.rank ? '#' + r.rank : '—'}</span><span class="flag">${flag(COUNTRIES.get(r.id)?.iso2)}</span>
      <span class="bar"><i data-w="${r.share ? (100 * r.share / maxShare).toFixed(1) : 0}"></i><span>${esc(cname(r.id))}${you ? ' · you' : ''}</span></span><span class="pct">${r.share != null ? r.share + '%' : '<1%'}</span></li>`;
  const last = i === puzzle.parts.length - 1;
  const est = part.source.startsWith('USGS') ? ' (estimates)' : part.estimate ? ' (some top-3 figures are FAO estimates)' : '';
  const side = $('#side');
  side.innerHTML = `
    <div class="reveal">
      <div class="verdict"><div class="badge ${t}">${rank >= UNRANKED ? '<small>15+</small>' : '#' + rank}</div><div><h3>${esc(head[0])}</h3><p>${esc(head[1])}</p></div></div>
      <ul class="podium">${podium.map(r => row(r, r.id === pickId)).join('')}${youRow ? row(youRow, true) : ''}</ul>
      <p class="fact">💡 ${esc(part.fact)}</p>
      <div class="source">Source: <a href="${part.url}" target="_blank" rel="noopener">${esc(part.source)}</a> · ${esc(part.item)}, ${part.year} data${est}. Share of world production.</div>
      <button class="btn block ${last ? 'accent' : ''}" id="next">${last ? 'See the journey →' : 'Next part →'}</button>
    </div>`;
  requestAnimationFrame(() => requestAnimationFrame(() => side.querySelectorAll('.bar i').forEach(b => (b.style.width = b.dataset.w + '%'))));
  if (t === 'gold') burst(part.emoji);
  $('#next').onclick = () => (last ? finish() : renderRound());
  $('#next').focus({ preventScroll: true });
  if (window.matchMedia('(max-width: 899px)').matches) side.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
}

function burst(emoji) {
  const b = $('.badge')?.getBoundingClientRect(); if (!b) return;
  for (let k = 0; k < 14; k++) {
    const s = document.createElement('span'); s.className = 'confetti';
    s.textContent = k % 3 ? emoji : '✨';
    s.style.left = b.left + b.width / 2 + 'px'; s.style.top = b.top + b.height / 2 + 'px';
    const a = Math.random() * Math.PI * 2, d = 60 + Math.random() * 110;
    s.style.setProperty('--dx', Math.cos(a) * d + 'px'); s.style.setProperty('--dy', Math.sin(a) * d - 40 + 'px'); s.style.setProperty('--r', (Math.random() * 360 - 180) + 'deg');
    document.body.appendChild(s); setTimeout(() => s.remove(), 1200);
  }
}

// ---------------- finish / end ----------------
function finish() {
  const e = entryFor(day);
  if (!e.done) { e.done = true; e.score = sum(e.ranks); e.finishedAt = Date.now(); save(); }
  renderEnd();
}

function placeLabel(stats) {
  if (!stats || !stats.total) return '';
  if (Number.isInteger(stats.place)) return `#${stats.place} of ${stats.total.toLocaleString()} today`;
  return `${stats.total.toLocaleString()} player${stats.total === 1 ? '' : 's'} today`;
}

function compareLine(stats) {
  const place = placeLabel(stats);
  if (!stats || !stats.total || !stats.enough) {
    return stats?.total ? `One of ${stats.total.toLocaleString()} players today` : 'One of the first players today';
  }
  // “Better than 0%” is accurate for a tied-or-unique worst score, but it looks bad.
  if (!stats.betterThan) {
    return [`Today’s average ${avgLabel(stats.average)}`, place].filter(Boolean).join(' · ');
  }
  return [`Better than ${stats.betterThan}%`, place].filter(Boolean).join(' · ');
}

function siteOrigin() {
  return (CONFIG.shareUrl || location.origin).replace(/\/$/, '');
}
function fallbackShareUrl() {
  return siteOrigin() + '/r/share';
}
async function resolveShareUrl(e) {
  if (e.shareUrl) return e.shareUrl;
  try {
    const r = await api('/api/share', { method: 'POST', body: JSON.stringify({ day, playerId: state.playerId, score: e.score }) });
    if (r && r.url) { e.shareUrl = r.url; save(); return r.url; }
  } catch {}
  return fallbackShareUrl();
}
function shareText(e, stats, url) {
  const grid = puzzle.parts.map((p, j) => p.emoji + square(e.ranks[j])).join(' ');
  const cont = continentsOf(puzzle).size;
  const lines = [`Made Of #${day} ${puzzle.emoji} ${puzzle.name}`, grid,
    `Score ${e.score} · ${compareLine(stats)} · ${cont} continent${cont === 1 ? '' : 's'}`];
  lines.push(url || e.shareUrl || fallbackShareUrl());
  return lines.join('\n');
}

/** Smooth histogram of today’s raw scores. Lower (better) is on the left. */
function scoreCurveHtml(counts, mine, { dark = false, average = null } = {}) {
  const scores = (counts || []).flatMap(c => [c.score]);
  if (Number.isInteger(mine)) scores.push(mine);
  if (average != null) scores.push(average);
  if (!scores.length) return '<p class="small">No scores to chart yet.</p>';
  let min = Math.min(...scores);
  let max = Math.max(...scores);
  if (min === max) { min = Math.max(1, min - 1); max = max + 1; }
  const span = max - min;
  const width = span <= 16 ? 1 : Math.ceil(span / 12);
  const bins = [];
  for (let lo = min; lo <= max; lo += width) {
    const hi = Math.min(max, lo + width - 1);
    let n = 0;
    for (const c of counts || []) if (c.score >= lo && c.score <= hi) n += c.n;
    bins.push({ lo, hi, n, mid: (lo + hi) / 2 });
  }
  // Pad a zero bin on each side so the area eases to the baseline.
  const step = bins[0] ? (bins[0].hi - bins[0].lo + 1) : 1;
  bins.unshift({ lo: bins[0].lo - step, hi: bins[0].lo - 1, n: 0, mid: bins[0].lo - step / 2, pad: true });
  bins.push({ lo: bins.at(-1).hi + 1, hi: bins.at(-1).hi + step, n: 0, mid: bins.at(-1).hi + step / 2, pad: true });

  const w = 320, h = 118, padL = 10, padR = 10, padT = 26, padB = 26;
  const plotW = w - padL - padR, plotH = h - padT - padB;
  const mx = Math.max(1, ...bins.map(b => b.n));
  const xMin = bins[0].mid, xMax = bins.at(-1).mid;
  const xAt = (score) => padL + plotW * (score - xMin) / (xMax - xMin || 1);
  const pts = bins.map(b => ({
    x: xAt(b.mid),
    y: padT + plotH * (1 - b.n / mx),
    ...b,
  }));
  const baseY = padT + plotH;
  let area = `M ${pts[0].x.toFixed(1)} ${baseY.toFixed(1)} L ${pts[0].x.toFixed(1)} ${pts[0].y.toFixed(1)}`;
  for (let i = 0; i < pts.length - 1; i++) {
    const a = pts[i], b = pts[i + 1];
    const cx = (a.x + b.x) / 2;
    area += ` C ${cx.toFixed(1)} ${a.y.toFixed(1)}, ${cx.toFixed(1)} ${b.y.toFixed(1)}, ${b.x.toFixed(1)} ${b.y.toFixed(1)}`;
  }
  area += ` L ${pts.at(-1).x.toFixed(1)} ${baseY.toFixed(1)} Z`;
  const fill = dark ? 'rgba(255,212,138,.38)' : 'rgba(30,42,58,.14)';
  const stroke = dark ? '#FFD48A' : 'var(--ink)';
  const axis = dark ? 'rgba(255,255,255,.55)' : 'var(--muted)';
  const avgX = average != null ? xAt(average) : null;
  const youX = Number.isInteger(mine) ? xAt(mine) : null;
  const youY = (() => {
    if (!Number.isInteger(mine)) return baseY;
    const hit = (counts || []).find(c => c.score === mine);
    const n = hit ? hit.n : 0;
    return padT + plotH * (1 - n / mx);
  })();
  const avgLine = avgX == null ? '' : `<line class="avg-line" x1="${avgX.toFixed(1)}" x2="${avgX.toFixed(1)}" y1="${padT}" y2="${baseY}" stroke="${axis}" stroke-dasharray="3 3" stroke-width="1"/>
    <text x="${avgX.toFixed(1)}" y="${h - 6}" text-anchor="middle" fill="${axis}" font-size="10" font-weight="700">avg ${average}</text>`;
  const youMark = youX == null ? '' : `<line x1="${youX.toFixed(1)}" x2="${youX.toFixed(1)}" y1="${(youY - 6).toFixed(1)}" y2="${baseY}" stroke="${stroke}" stroke-width="2"/>
    <circle cx="${youX.toFixed(1)}" cy="${youY.toFixed(1)}" r="4.5" fill="${stroke}" stroke="${dark ? 'var(--ink)' : '#fff'}" stroke-width="1.5"/>
    <text x="${youX.toFixed(1)}" y="14" text-anchor="middle" fill="${stroke}" font-size="11" font-weight="800">You</text>`;
  return `<div class="score-curve-wrap${dark ? ' dark' : ''}" role="img" aria-label="${Number.isInteger(mine) ? `Your score ${mine} among today’s players` : `Today’s score distribution`}">
    <svg class="score-curve" viewBox="0 0 ${w} ${h}" preserveAspectRatio="xMidYMid meet">
      <path d="${area}" fill="${fill}" stroke="${stroke}" stroke-width="1.8"/>
      ${avgLine}
      ${youMark}
      <text x="${padL}" y="${h - 6}" fill="${axis}" font-size="10" font-weight="700">${min}</text>
      <text x="${w - padR}" y="${h - 6}" text-anchor="end" fill="${axis}" font-size="10" font-weight="700">${max}</text>
    </svg>
  </div>`;
}

function countHtml(stats) {
  if (!stats?.total) return '';
  if (Number.isInteger(stats.place)) {
    return `<small class="place-count"><b>#${stats.place}</b> of ${stats.total.toLocaleString()} today</small>`;
  }
  return `<small class="place-count">${stats.total.toLocaleString()} player${stats.total === 1 ? '' : 's'} today</small>`;
}

function renderCompare(stats, played) {
  if (!stats) return `<span>🌍</span><span>Comparing your score…</span>`;
  if (!stats.total) return `<span>🌍</span><span>No one else is on the board yet. You’re first today.</span>`;
  if (!played) {
    return `<span>🌍</span><span><b>${stats.total.toLocaleString()}</b> player${stats.total === 1 ? ' has' : 's have'} finished today. Play to see how you compare.</span>`;
  }
  const count = countHtml(stats);
  if (!stats.enough) return `<span>🏁</span><span>You’re one of the first players today${count}</span>`;
  if (!stats.betterThan) return `<span>🌍</span><span>Today’s average is <b>${avgLabel(stats.average)}</b>${count}</span>`;
  return `<span>🏆</span><span>Better than <b>${stats.betterThan}%</b> of players today${count}</span>`;
}

function avgLabel(average) {
  if (average == null) return '—';
  return Number.isInteger(average) ? String(average) : average.toFixed(1);
}

function renderEnd() {
  renderBrand();
  const e = entryFor(day);
  const sources = puzzle.parts.map(p => { const top = p.ranked?.[0]; const c = top && COUNTRIES.get(top.id); return c ? { id: top.id, lp: c.lp, emoji: p.emoji } : null; }).filter(Boolean);
  const conts = [...continentsOf(puzzle)].map(c => CONTINENT[c]);
  app.innerHTML = `
    <section class="end">
      <div class="end-head"><div class="kicker">Made Of #${day} · ${conts.length} continent${conts.length === 1 ? '' : 's'}</div>
        <h1>Your ${esc(puzzle.name.toLowerCase())}’s journey ${puzzle.emoji}</h1></div>
      <div id="mapslot" style="display:contents"></div>
      <div class="end-side">
        <div class="scorecard">
          <div class="score-top">
            <div class="bigscore"><small>Your score</small>${e.score}</div>
            <div class="today-avg" id="today-avg"><small>Today’s average</small><b>—</b></div>
          </div>
          <div class="place" id="place"><span>🌍</span><span>Comparing your score…</span></div>
          <div class="today-dist" id="today-dist" hidden></div>
          <ul class="rows">${puzzle.parts.map((p, j) => {
            const r = e.ranks[j], t = tier(r);
            return `<li style="animation-delay:${.25 + j * .08}s"><span style="font-size:20px">${p.emoji}</span>
              <span class="lbl">${esc(p.label)}<small>You: ${flag(COUNTRIES.get(e.picks[j])?.iso2)} ${esc(cname(e.picks[j]))}${r === 1 || !p.ranked?.[0] ? '' : ` · #1 ${flag(COUNTRIES.get(p.ranked[0].id)?.iso2)} ${esc(cname(p.ranked[0].id))}`}</small></span>
              <span class="rk ${t}">${rankLabel(r)}</span></li>`;
          }).join('')}</ul>
        </div>
        <pre class="share-preview" id="share-preview"></pre>
        <div class="end-actions">
          <button class="btn accent block" id="share">Share result</button>
          <button class="btn ghost block" id="stats2">Statistics</button>
        </div>
        <aside class="cross-promo">
          <a href="https://kytheros.madeofgame.workers.dev/r/madeof">
            <strong>Also try Kytheros</strong>
            <span>6 number questions a day, closest without going over</span>
          </a>
        </aside>
        <div class="next">Next object in <b id="countdown">--:--:--</b></div>
      </div>
    </section>`;
  const updatePreview = () => ($('#share-preview').textContent = shareText(e, e.today));
  updatePreview();
  resolveShareUrl(e).then(() => { if ($('#share-preview')) updatePreview(); });
  const jm = createMap($('#mapslot'), { countries: COUNTRIES, interactive: false });
  const hub = hubFromTimezone(sources.map(s => s.lp));
  setTimeout(() => jm.journey(sources, hub.coords, hub.label), 60);
  $('#share').onclick = async () => share(shareText(e, e.today, await resolveShareUrl(e)));
  $('#stats2').onclick = openStats;
  startCountdown();
  syncLeaderboard(e).then(updatePreview);
}

function paintToday(e, stats) {
  e.today = stats;
  const box = $('#place');
  if (box) box.innerHTML = renderCompare(stats, true);
  const avg = $('#today-avg');
  if (avg) avg.innerHTML = `<small>Today’s average</small><b>${avgLabel(stats?.average)}</b>`;
  const chart = $('#today-dist');
  if (chart) {
    if (stats && stats.total) {
      chart.hidden = false;
      chart.innerHTML = `<div class="today-dist-label">Today’s scores</div>${scoreCurveHtml(stats.counts, e.score, { dark: true, average: stats.average })}`;
    } else {
      chart.hidden = true;
    }
  }
}

async function syncLeaderboard(e) {
  const box = $('#place');
  try {
    let res;
    if (!e.submitted) {
      const attr = state.attribution || {};
      res = await api('/api/score', { method: 'POST', body: JSON.stringify({ day, picks: e.picks, playerId: state.playerId, source: attr.source || '', referrer: attr.referrer || '', shareCode: attr.shareCode || '' }) });
      e.submitted = true;
      if (Array.isArray(res.parts)) {
        res.parts.forEach((part, i) => { if (puzzle.parts[i]) Object.assign(puzzle.parts[i], part); });
        e.reveals = res.parts;
      }
      if (Array.isArray(res.ranks)) e.ranks = res.ranks;
      if (Number.isInteger(res.score)) e.score = res.score;
    } else {
      res = await api(`/api/rank?day=${day}&score=${e.score}`);
    }
    save();
    paintToday(e, res);
  } catch (err) {
    if (e.today) paintToday(e, e.today);
    else if (box) box.innerHTML = '<span>📴</span><span>Today’s scores are unavailable right now. Your score is saved on this device.</span>';
  }
}
async function api(path, opts = {}) {
  const ctl = new AbortController(); const to = setTimeout(() => ctl.abort(), 12000);
  try {
    const headers = { ...(opts.headers || {}) };
    if (opts.body && !headers['content-type']) headers['content-type'] = 'application/json';
    const r = await fetch(API + path, { ...opts, signal: ctl.signal, headers, credentials: 'include' });
    const data = await r.json().catch(() => ({}));
    if (!r.ok) {
      const err = new Error(data.error || ('HTTP ' + r.status));
      err.status = r.status;
      err.body = data;
      throw err;
    }
    return data;
  } finally { clearTimeout(to); }
}

async function share(text) {
  const mobile = matchMedia('(pointer: coarse)').matches && navigator.share;
  if (mobile) { try { await navigator.share({ text }); return; } catch (err) { if (err?.name === 'AbortError') return; } }
  try { await navigator.clipboard.writeText(text); toast('Copied to clipboard!'); }
  catch {
    const ta = document.createElement('textarea'); ta.value = text; document.body.appendChild(ta); ta.select();
    try { document.execCommand('copy'); toast('Copied to clipboard!'); } catch { toast('Copy failed'); } ta.remove();
  }
}

function startCountdown() {
  clearInterval(startCountdown.t);
  const tick = () => {
    const s = Math.max(0, Math.floor((nextRollover() - Date.now()) / 1000));
    const el = $('#countdown'); if (el) el.textContent = [s / 3600, (s % 3600) / 60, s % 60].map(v => String(Math.floor(v)).padStart(2, '0')).join(':');
  };
  tick(); startCountdown.t = setInterval(tick, 1000);
}

// Rollover at 4 PM PT on 12 Nov 2026 (extra puzzle), then every midnight PT.
function scheduleRollover() {
  const delay = Math.max(50, nextRollover() - Date.now() + 1000);
  setTimeout(() => {
    const e = entryFor(day);
    const midRound = e.picks.length > 0 && !e.done;
    if (!midRound) boot();
    scheduleRollover();
  }, delay);
}

// ---------------- stats & help ----------------
function localHistoryPayload() {
  let history = { ...state.history };
  try {
    const stored = JSON.parse(localStorage.getItem(STORE_KEY));
    if (stored && stored.history) history = { ...stored.history, ...state.history };
  } catch {}
  return Object.entries(history)
    .filter(([, e]) => e && e.done && Number.isInteger(e.score) && Array.isArray(e.ranks))
    .map(([n, e]) => ({ day: +n, score: e.score, ranks: e.ranks }));
}

async function fetchTodayStats(score) {
  const q = `/api/today?day=${day}` + (Number.isInteger(score) ? `&score=${score}` : '');
  return api(q);
}

function renderTodayBlock(today, entry) {
  if (!today) return `<p class="small">Couldn’t load today’s scores right now.</p>`;
  const played = !!(entry && entry.done && Number.isInteger(entry.score));
  const avg = today.average != null
    ? `Today’s average score is <b>${avgLabel(today.average)}</b>.`
    : `No one is on today’s board yet. Finish the puzzle to take the first spot.`;
  const rank = played && today.total && Number.isInteger(today.place)
    ? `<b>#${today.place}</b> of ${today.total.toLocaleString()} today.`
    : (!played && today.total
      ? `<b>${today.total.toLocaleString()}</b> player${today.total === 1 ? ' has' : 's have'} finished today. Play to see how you compare.`
      : (today.total ? `${today.total.toLocaleString()} player${today.total === 1 ? '' : 's'} today.` : ''));
  const compare = played
    ? (today.enough
      ? (today.betterThan > 0 ? `Better than <b>${today.betterThan}%</b> of players today.` : '')
      : (today.total ? `You’re one of the first players today.` : `You’re the first to finish today.`))
    : '';
  return `
    <p class="place-line">${avg}${rank ? ' ' + rank : ''}${compare ? ' ' + compare : ''}</p>
    <div class="small" style="margin:10px 0 6px;font-weight:700">Today’s scores</div>
    ${today.total ? scoreCurveHtml(today.counts, played ? entry.score : null, { average: today.average }) : '<p class="small">The distribution appears once someone finishes today.</p>'}`;
}

function historyRows(history) {
  if (!history?.length) return '<p class="small">No saved rounds yet.</p>';
  return `<ul class="history-list">${history.map(h => {
    const pz = { emoji: h.emoji || '', name: h.name || 'Puzzle' };
    return `<li><span>#${h.day} ${pz.emoji} ${esc(pz.name)}</span><span class="hist-score">${h.score}</span></li>`;
  }).join('')}</ul>`;
}

function renderAccountBlock(me) {
  if (me && me.account) {
    const s = me.stats || {};
    return `
      <div class="stats-section">
        <h3>Your stats</h3>
        <p class="small" style="margin-top:0">Signed in as <b>${esc(me.account.email)}</b>. These are your results across every day, on any device you sign in from.</p>
        <div class="statgrid">
          <div><b>${s.played ?? 0}</b><span>Played</span></div>
          <div><b>${s.avg ?? '–'}</b><span>Avg score</span></div>
          <div><b>${s.streak ?? 0}</b><span>Streak</span></div>
          <div><b>${s.best ?? '–'}</b><span>Best</span></div>
        </div>
        <div class="small" style="margin-bottom:8px;font-weight:700">History</div>
        ${historyRows(me.history)}
        <button class="btn ghost block" id="btn-signout" style="margin-top:12px">Sign out</button>
      </div>`;
  }
  return `
    <div class="stats-section" id="auth-panel">
      <h3>Save stats across days</h3>
      <p class="small">Want played, average, streak, best, and a history of every round? Create a free account. Playing never requires one — this is only if you want your stats to follow you.</p>
      <div class="auth-tabs">
        <button type="button" class="auth-tab on" data-mode="register">Create account</button>
        <button type="button" class="auth-tab" data-mode="login">Sign in</button>
      </div>
      <form class="auth-form" id="auth-form" autocomplete="on">
        <label>Email <input name="email" type="email" autocomplete="email" inputmode="email" required maxlength="254" spellcheck="false"></label>
        <label>Password <input name="password" type="password" autocomplete="new-password" required minlength="8" maxlength="128"></label>
        <p class="auth-error" id="auth-error" hidden></p>
        <button class="btn block" id="auth-submit" type="submit">Create account</button>
      </form>
    </div>`;
}

let statsBusy = false;
async function openStats() {
  const body = $('#stats-body');
  const entry = state.history[day];
  body.innerHTML = `<p class="small">Loading today’s leaderboard…</p>`;
  $('#dlg-stats').showModal();
  let today = null, me = { account: null };
  try { today = await fetchTodayStats(entry?.done ? entry.score : undefined); } catch {}
  try { me = await api(`/api/auth/me?day=${day}`); } catch {}
  body.innerHTML = `
    <div class="stats-section" style="border:0;padding-top:0;margin-top:0">
      <h3>Today</h3>
      ${renderTodayBlock(today, entry)}
    </div>
    ${renderAccountBlock(me)}`;
  wireStatsActions(body);
}

function wireStatsActions(root) {
  const signout = root.querySelector('#btn-signout');
  if (signout) signout.onclick = async () => {
    try { await api('/api/auth/logout', { method: 'POST', body: '{}' }); } catch {}
    openStats();
  };
  const form = root.querySelector('#auth-form');
  if (!form) return;
  let mode = 'register';
  root.querySelectorAll('.auth-tab').forEach(btn => {
    btn.onclick = () => {
      mode = btn.dataset.mode;
      root.querySelectorAll('.auth-tab').forEach(b => b.classList.toggle('on', b === btn));
      form.password.autocomplete = mode === 'register' ? 'new-password' : 'current-password';
      root.querySelector('#auth-submit').textContent = mode === 'register' ? 'Create account' : 'Sign in';
      const err = root.querySelector('#auth-error'); err.hidden = true;
    };
  });
  form.onsubmit = async ev => {
    ev.preventDefault();
    if (statsBusy) return;
    const err = root.querySelector('#auth-error');
    const submit = root.querySelector('#auth-submit');
    const email = form.email.value.trim();
    const password = form.password.value;
    err.hidden = true;
    statsBusy = true; submit.disabled = true;
    try {
      await api(`/api/auth/${mode}?day=${day}`, {
        method: 'POST',
        body: JSON.stringify({ email, password, playerId: state.playerId, history: localHistoryPayload() }),
      });
      toast(mode === 'register' ? 'Account created. Your plays on this device are saved.' : 'Signed in. Your plays on this device are saved.');
      openStats();
    } catch (e) {
      err.textContent = e.message || 'Something went wrong.';
      err.hidden = false;
    } finally { statsBusy = false; submit.disabled = false; }
  };
}
function openHelp() { $('#dlg-help').showModal(); state.seenHelp = true; save(); }
for (const d of document.querySelectorAll('dialog')) d.addEventListener('click', ev => { if (ev.target === d) d.close(); });
$('#btn-help').onclick = openHelp;
$('#btn-stats').onclick = openStats;

// ---------------- boot ----------------
boot();
scheduleRollover();
if (!state.seenHelp && !new URLSearchParams(location.search).has('nohelp')) setTimeout(openHelp, 350);
window.__madeof = { state, get day() { return day; }, get puzzle() { return puzzle; } };

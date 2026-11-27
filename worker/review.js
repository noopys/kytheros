// /review: private question-review page (served only with ?key=<SOURCES_KEY>), added 2026-11-20.
// Lists every bank question from the day AFTER tomorrow (today+2; tomorrow's animations may already be built) through the end
// of the bank, in day order, plus queued Daily Dash drafts at the bottom. Approve ('yes') / Reject ('no') votes with an optional typed
// or dictated reason are saved (v3: Reject or a 1-5 star rating, each with an optional comment; stars = approval; migrations/0014_review_stars.sql) to D1 table question_reviews (migrations/0005_reviews.sql). API values stay 'yes'/'no'.
// scripts/reflow-bank.mjs consumes the votes; scripts/rejection-stats.mjs and taste-rules.md log them.
// API: GET /api/review and POST /api/review {qid, vote, stars, reason|comment}, both with the key in the x-dash-key header.
// Same auth as /dash/admin: anything without the key is a 404.
import DAYS from './questions.json';
import { puzzleNumber, dateForPuzzle } from '../src/core.js';
import { keyOk } from './dash.js';

const json = (body, status = 200) => new Response(JSON.stringify(body), {
  status, headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store', 'x-robots-tag': 'noindex, nofollow' },
});
const bad = (msg, status = 400) => json({ error: msg }, status);
const notFound = () => new Response('Not found', { status: 404, headers: { 'cache-control': 'no-store' } });
const adminKey = (request, url) => request.headers.get('x-dash-key') || url.searchParams.get('key') || '';
const domainOf = (u) => { try { return new URL(u).hostname.replace(/^www\./, ''); } catch { return ''; } };
const QID_RE = /^(?:\d{1,3}\.\d|dash:\d{1,9})$/;
const MAX_REASON = 2000;

async function dashDrafts(env) {
  try {
    const r = await env.DB.prepare('SELECT id, question, unit, answer, source FROM dash_questions WHERE date IS NULL ORDER BY id').all();
    return r.results || [];
  } catch { return []; }
}

/** First reviewable day: today + 2 (tomorrow is excluded; its answer animations may already exist). */
export const reviewFirstDay = (today) => today + 2;

/** Current items: bank days from today+2 to the end of the bank, then queued Dash drafts. */
async function currentItems(env, now = Date.now()) {
  const items = [];
  const today = puzzleNumber(new Date(now));
  for (let day = reviewFirstDay(today); day <= DAYS.length; day++) {
    const date = dateForPuzzle(day);
    DAYS[day - 1].forEach((q, i) => items.push({ qid: `${day}.${i + 1}`, group: `Day ${day}`, date, day, n: i + 1,
      question: q.q, answer: String(q.a), unit: q.unit || '', source: q.src || '', domain: domainOf(q.src), fact: q.fact || '' }));
  }
  for (const d of await dashDrafts(env)) {
    items.push({ qid: `dash:${d.id}`, group: 'Daily Dash (queued)', date: null, day: null, n: null,
      question: d.question, answer: String(d.answer), unit: d.unit || '', source: d.source || '', domain: domainOf(d.source), fact: '' });
  }
  return { today, items };
}

async function getReview(env) {
  const { today, items } = await currentItems(env);
  const rows = (await env.DB.prepare('SELECT qid, question, answer, vote, reason, stars, updated_at FROM question_reviews').all()).results || [];
  const byId = new Map(rows.map(r => [r.qid, r]));
  // A vote follows its exact question+answer text, so an approved question that scripts/reflow-bank.mjs moves to another
  // day/slot keeps its vote. (Latest vote wins if the same text was voted under several ids.)
  const byText = new Map();
  for (const r of rows) { if (!r.vote) continue; const k = r.question + '\u0000' + r.answer; const o = byText.get(k); if (!o || (r.updated_at || 0) > (o.updated_at || 0)) byText.set(k, r); }
  let reviewed = 0;
  const out = items.map(it => {
    const own = byId.get(it.qid);
    const r = own && own.question === it.question && own.answer === it.answer ? own : (byText.get(it.question + '\u0000' + it.answer) || own);
    // A vote counts only for the exact question/answer it was cast on; after a swap the item shows as unreviewed.
    const same = r && r.question === it.question && r.answer === it.answer;
    const vote = same ? r.vote || null : null;
    if (vote) reviewed++;
    const stars = same && vote === 'yes' ? (r.stars || null) : null;
    return { ...it, vote, stars, reason: same ? r.reason || '' : '', comment: same ? r.reason || '' : '', updated_at: same ? r.updated_at || null : null,
      changed: !!(r && !same && r.vote), prev_vote: r && !same ? r.vote || null : null };
  });
  return json({ generated_at: new Date().toISOString(), today, first_day: reviewFirstDay(today), last_day: DAYS.length,
    total: out.length, reviewed, items: out });
}

async function postReview(request, env) {
  let b; try { b = await request.json(); } catch { return bad('invalid JSON'); }
  const qid = typeof b?.qid === 'string' ? b.qid.trim() : '';
  if (!QID_RE.test(qid)) return bad('invalid qid');
  // Stars 1-5 count as approval (vote 'yes'); 'no' = Reject; 'yes' without stars = approved but unrated. `reason` or `comment` = optional note on either.
  const stars = b.stars == null ? null : Number(b.stars);
  if (stars != null && !(Number.isInteger(stars) && stars >= 1 && stars <= 5)) return bad('stars must be 1-5 or null');
  const vote = stars ? 'yes' : (b.vote === 'yes' || b.vote === 'no' ? b.vote : null);
  if (!stars && b.vote != null && !vote) return bad("vote must be 'yes', 'no' or null");
  const note = b.reason ?? b.comment;
  const reason = typeof note === 'string' ? note.replace(/[\u0000-\u0009\u000b-\u001f\u007f]/g, '').trim().slice(0, MAX_REASON) : '';
  const { items } = await currentItems(env);
  const it = items.find(x => x.qid === qid);
  if (!it) return bad('unknown qid (not an upcoming question or queued Dash draft)', 404);
  const now = Date.now();
  await env.DB.prepare(`INSERT INTO question_reviews (qid, question, answer, vote, reason, stars, updated_at) VALUES (?1, ?2, ?3, ?4, ?5, ?7, ?6)
    ON CONFLICT(qid) DO UPDATE SET question = excluded.question, answer = excluded.answer, vote = excluded.vote, reason = excluded.reason, stars = excluded.stars, updated_at = excluded.updated_at`)
    .bind(qid, it.question, it.answer, vote, reason || null, now, stars).run();
  return json({ ok: true, qid, vote, stars, reason: reason || '', comment: reason || '', updated_at: now });
}

/** Routes /review and /api/review. Returns a Response or null. */
export async function handleReview(request, env, url) {
  const p = url.pathname, m = request.method;
  if (p !== '/review' && p !== '/review/' && p !== '/api/review') return null;
  if (!keyOk(adminKey(request, url), env)) return p === '/api/review' ? bad('not found', 404) : notFound();
  if (p === '/api/review') {
    if (m === 'GET') return getReview(env);
    if (m === 'POST') return postReview(request, env);
    return bad('not found', 404);
  }
  if (m !== 'GET' && m !== 'HEAD') return notFound();
  return new Response(m === 'HEAD' ? null : reviewPage(), { headers: { 'content-type': 'text/html; charset=utf-8', 'cache-control': 'no-store',
    'x-robots-tag': 'noindex, nofollow', 'referrer-policy': 'no-referrer' } });
}

export function reviewPage() {
  return `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover">
<meta name="robots" content="noindex,nofollow"><meta name="referrer" content="no-referrer"><title>Kytheros question review</title>
<link rel="icon" href="/favicon.svg" type="image/svg+xml">
<style>
*{box-sizing:border-box}html{-webkit-text-size-adjust:100%}
body{margin:0;background:#0b1030;color:#eef0ff;font:16px/1.45 system-ui,-apple-system,Segoe UI,sans-serif}
main{max-width:720px;margin:0 auto;padding:0 12px 80px}
header{position:sticky;top:0;z-index:5;background:#0b1030;padding:12px 0 10px;border-bottom:2px solid #3a4378}
h1{color:#ffc21a;font-size:20px;margin:0 0 6px;letter-spacing:1px}
.sub{font-size:13px;color:#9aa3d6;margin:-2px 0 4px}.count{font-size:15px;color:#cfd4ff}.count b{color:#6ef05a}.count .rj b{color:#ff7b7b}.bar{height:6px;background:#2a3166;border-radius:3px;margin:6px 0 10px;overflow:hidden}
.bar i{display:block;height:100%;background:#6ef05a;width:0}
.filters{display:flex;gap:8px}.filters button{flex:1;min-height:44px;border-radius:10px;border:2px solid #3a4378;background:#1a1f45;color:#eef0ff;font:600 15px system-ui,sans-serif}
.filters button.on{background:#a99bff;border-color:#a99bff;color:#0b1030}
h2 small{font-size:12px;color:#ff9b9b;text-transform:none;letter-spacing:0;margin-left:6px}h2{font-size:14px;color:#a99bff;text-transform:uppercase;letter-spacing:1.5px;margin:22px 0 8px}
.card{background:#1a1f45;border:2px solid #3a4378;border-radius:12px;padding:12px;margin-top:10px}
.card.yes{border-color:#3c8a35}.card.no{border-color:#a24a4a}
.id{font:700 13px ui-monospace,Menlo,monospace;color:#ffc21a;margin-right:6px}.tag{font-size:12px;color:#9aa3d6}
.q{margin:6px 0 8px;font-size:16px}.a{font-size:15px}.a b{color:#ffd95e;font-size:17px}
.src{font-size:13px;color:#9aa3d6;word-break:break-all}.src a{color:#9aa3d6}
.fact{font-size:13px;color:#9aa3d6;margin-top:4px}
.chg{font-size:13px;color:#ffd95e;margin-top:6px}
.btns{display:flex;gap:10px;margin-top:8px}
.btns button{flex:1;min-height:52px;border-radius:12px;border:2px solid #3a4378;background:#0f1438;color:#eef0ff;font:700 18px system-ui,sans-serif;touch-action:manipulation}
.btns .n.on{background:#a83a3a;border-color:#ff7b7b;color:#fff}
.stars{display:flex;gap:6px;margin-top:10px}.stars button{flex:1;min-height:52px;border-radius:12px;border:2px solid #3a4378;background:#0f1438;color:#5a639a;font:700 26px system-ui,sans-serif;touch-action:manipulation;padding:0}
.stars button.on{color:#ffc21a;border-color:#a99bff}
.rl{font-size:12px;color:#9aa3d6;margin-top:10px}
textarea{width:100%;min-height:84px;margin-top:10px;border-radius:10px;border:2px solid #3a4378;background:#0f1438;color:#eef0ff;font-size:16px;padding:10px;font-family:inherit;resize:vertical}
.st{font-size:13px;color:#9aa3d6;margin-top:6px;min-height:18px}.st.ok{color:#6ef05a}.st.err{color:#ff7b7b}
.empty{color:#9aa3d6;text-align:center;margin-top:30px}
</style></head><body><main>
<header><h1>Question review</h1>
<div class="sub" id="range"></div>
<div class="count"><b id="nRev">0</b> / <span id="nTot">0</span> reviewed &middot; <span class="ap"><b id="nYes">0</b> liked</span> <span id="avg"></span> &middot; <span class="rj"><b id="nNo">0</b> rejected</span></div>
<div class="bar"><i id="bar"></i></div>
<div class="filters"><button data-f="all" class="on">All</button><button data-f="un">Unreviewed</button><button data-f="yes">Liked</button><button data-f="no">Rejected</button></div>
</header>
<div id="list"><p class="empty">Loading…</p></div>
</main>
<script>
const KEY = new URLSearchParams(location.search).get('key') || '';
const $ = (s) => document.querySelector(s);
const esc = (s) => String(s == null ? '' : s).replace(/[&<>"']/g, (c) => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const fmtN = (v, u) => /^-?\\d+$/.test(v) ? (!u && v >= 1000 && v <= 2100 ? v : Number(v).toLocaleString('en-US')) : v;
const fmtDate = (iso) => new Date(iso + 'T12:00:00Z').toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric', timeZone: 'UTC' });
let ITEMS = [], FILTER = 'all';
const byId = new Map();
async function api(body) {
  const r = await fetch('/api/review', { method: body ? 'POST' : 'GET', headers: { 'x-dash-key': KEY, 'content-type': 'application/json' }, body: body ? JSON.stringify(body) : undefined });
  const j = await r.json().catch(() => ({}));
  if (!r.ok) throw new Error(j.error || ('HTTP ' + r.status));
  return j;
}
function counts() {
  const rev = ITEMS.filter(i => i.vote).length, no = ITEMS.filter(i => i.vote === 'no').length, yes = rev - no;
  const rated = ITEMS.filter(i => i.stars);
  $('#avg').textContent = rated.length ? '(avg ' + (rated.reduce((t, i) => t + i.stars, 0) / rated.length).toFixed(1) + '★)' : '';
  $('#nYes').textContent = yes; $('#nRev').textContent = rev; $('#nTot').textContent = ITEMS.length; $('#nNo').textContent = no;
  $('#bar').style.width = ITEMS.length ? (100 * rev / ITEMS.length) + '%' : '0';
}
function visible(it) { return FILTER === 'all' || (FILTER === 'un' ? !it.vote : it.vote === FILTER); }
const label = (v, st) => v === 'yes' ? (st ? st + ' star' + (st > 1 ? 's' : '') : 'approved (unrated)') : v === 'no' ? 'rejected' : '';
function cardHtml(it) {
  const unit = it.unit ? ' ' + esc(it.unit) : '';
  const src = it.source ? '<div class="src">Source: <a href="' + esc(it.source) + '" target="_blank" rel="noopener noreferrer">' + esc(it.domain || it.source) + '</a></div>' : '';
  const tag = it.n === 1 ? '<span class="tag">Q1 · current-events slot, stays on this day</span>' : '';
  const chg = it.changed ? '<div class="chg">Question changed since your last vote (' + esc(label(it.prev_vote, null)) + ').</div>' : '';
  return '<div class="card ' + (it.vote || '') + '" id="c-' + esc(it.qid) + '" data-q="' + esc(it.qid) + '">'
    + '<div><span class="id">' + esc(it.qid) + '</span>' + tag + '</div>'
    + '<div class="q">' + esc(it.question) + '</div>'
    + '<div class="a">Answer: <b>' + esc(fmtN(it.answer, it.unit)) + '</b>' + unit + '</div>' + src
    + (it.fact ? '<div class="fact">' + esc(it.fact) + '</div>' : '') + chg
    + '<div class="rl">Rate it (stars count as approval)</div><div class="stars">' + [1, 2, 3, 4, 5].map(n => '<button data-s="' + n + '" class="' + (it.stars >= n ? 'on' : '') + '" aria-label="' + n + ' star' + (n > 1 ? 's' : '') + '">★</button>').join('') + '</div>'
    + '<div class="btns"><button class="n' + (it.vote === 'no' ? ' on' : '') + '" data-v="no" aria-pressed="' + (it.vote === 'no') + '">Reject</button></div>'
    + '<textarea rows="3" autocapitalize="sentences" spellcheck="true" enterkeyhint="done" aria-label="Optional comment" placeholder="' + (it.vote === 'no' ? 'Why reject?' : 'Comment (optional)') + ' Type here, or tap the keyboard mic to dictate." ' + (it.vote ? '' : 'hidden') + '>' + esc(it.reason || '') + '</textarea>'
    + '<div class="st' + (it.vote ? ' ok' : '') + '">' + (it.vote ? 'Saved: ' + label(it.vote, it.stars) : '') + '</div></div>';
}
function render() {
  const groups = [];
  for (const it of ITEMS) {
    if (!visible(it)) continue;
    const g = it.date ? it.group + ' · ' + fmtDate(it.date) : it.group;
    if (!groups.length || groups[groups.length - 1].g !== g) groups.push({ g, q: it.qid.split('.')[0], items: [] });
    groups[groups.length - 1].items.push(it);
  }
  $('#list').innerHTML = groups.length ? groups.map(x => { const nr = ITEMS.filter(i => i.day != null && String(i.day) === x.q && i.vote === 'no').length; return '<h2>' + esc(x.g) + (nr ? '<small>' + nr + ' rejected</small>' : '') + '</h2>' + x.items.map(cardHtml).join(''); }).join('')
    : '<p class="empty">' + (FILTER === 'un' ? 'Everything is reviewed.' : FILTER === 'no' ? 'Nothing rejected yet.' : FILTER === 'yes' ? 'Nothing approved yet.' : 'Nothing to review.') + '</p>';
  counts();
}
const timers = new Map();
async function save(it, card, why) {
  const st = card.querySelector('.st');
  st.className = 'st'; st.textContent = 'Saving…';
  try {
    const r = await api({ qid: it.qid, vote: it.vote, stars: it.stars || null, reason: it.reason || '' });
    st.className = 'st ok'; st.textContent = r.vote ? 'Saved: ' + label(r.vote, r.stars) + (why === 'reason' ? ' + comment' : '') : 'Cleared';
  } catch (e) { st.className = 'st err'; st.textContent = 'Not saved (' + e.message + '). Tap again.'; }
  counts();
}
$('#list').addEventListener('click', (e) => {
  const b = e.target.closest('.btns button, .stars button'); if (!b) return;
  const card = b.closest('.card'), it = byId.get(card.dataset.q);
  if (b.dataset.s) { const n = +b.dataset.s; if (it.stars === n) { it.stars = null; it.vote = null; } else { it.stars = n; it.vote = 'yes'; } }
  else { it.vote = it.vote === 'no' ? null : 'no'; it.stars = null; } // tapping the active choice clears it
  it.changed = false;
  card.className = 'card ' + (it.vote || '');
  card.querySelectorAll('.stars button').forEach(x => x.classList.toggle('on', (it.stars || 0) >= +x.dataset.s));
  const nb = card.querySelector('.btns .n'); nb.classList.toggle('on', it.vote === 'no'); nb.setAttribute('aria-pressed', it.vote === 'no');
  card.querySelector('.chg')?.remove();
  const ta = card.querySelector('textarea');
  ta.hidden = !it.vote; ta.placeholder = (it.vote === 'no' ? 'Why reject?' : 'Comment (optional)') + ' Type here, or tap the keyboard mic to dictate.';
  save(it, card, 'vote');
});
$('#list').addEventListener('input', (e) => {
  if (e.target.tagName !== 'TEXTAREA') return;
  const card = e.target.closest('.card'), it = byId.get(card.dataset.q);
  it.reason = e.target.value;
  clearTimeout(timers.get(it.qid));
  timers.set(it.qid, setTimeout(() => save(it, card, 'reason'), 1200));
});
$('#list').addEventListener('focusout', (e) => {
  if (e.target.tagName !== 'TEXTAREA') return;
  const card = e.target.closest('.card'), it = byId.get(card.dataset.q);
  clearTimeout(timers.get(it.qid));
  it.reason = e.target.value;
  save(it, card, 'reason');
});
document.querySelectorAll('.filters button').forEach(b => b.addEventListener('click', () => {
  FILTER = b.dataset.f;
  document.querySelectorAll('.filters button').forEach(x => x.classList.toggle('on', x === b));
  render();
}));
api().then(j => { ITEMS = j.items;
  const days = ITEMS.filter(i => i.day != null);
  $('#range').textContent = days.length ? 'Days ' + j.first_day + '–' + j.last_day + ' (' + fmtDate(days[0].date) + ' to ' + fmtDate(days[days.length - 1].date) + '), tomorrow excluded' : 'No upcoming days'; ITEMS.forEach(i => byId.set(i.qid, i)); render(); })
  .catch(e => { $('#list').innerHTML = '<p class="empty">Could not load (' + esc(e.message) + ').</p>'; });
</script></body></html>`;
}

// /dash/admin: private control page for the Daily Dash (served only with ?key=<SOURCES_KEY>).
// The page itself holds no data; it calls /api/dash/admin* with the key in the x-dash-key header.
export function adminPage() {
  return `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<meta name="robots" content="noindex,nofollow"><meta name="referrer" content="no-referrer"><title>Daily Dash admin</title>
<link rel="icon" href="/favicon.svg" type="image/svg+xml">
<style>
*{box-sizing:border-box}body{margin:0;background:#0b1030;color:#eef0ff;font:16px/1.45 system-ui,-apple-system,Segoe UI,sans-serif}
main{max-width:720px;margin:0 auto;padding:18px 14px 60px}h1{color:#ffc21a;font-size:22px;margin:4px 0 2px;letter-spacing:1px}
h2{font-size:15px;color:#a99bff;text-transform:uppercase;letter-spacing:1.5px;margin:0 0 10px}
.card{background:#1a1f45;border:2px solid #3a4378;border-radius:12px;padding:14px;margin-top:14px}
.muted{color:#9aa3d6}.small{font-size:13px}.warn{color:#ffd95e}.bad{color:#ff7b7b}.ok{color:#6ef05a}
label{display:block;font-size:12px;color:#a99bff;text-transform:uppercase;letter-spacing:1px;margin:10px 0 4px}
input,textarea{width:100%;font:16px system-ui,sans-serif;padding:10px;border-radius:8px;border:2px solid #cfd4ee;background:#fff;color:#101740}
textarea{min-height:84px;resize:vertical}.row{display:flex;gap:10px;flex-wrap:wrap}.row>*{flex:1;min-width:140px}
button,.btn{display:inline-block;font:700 15px system-ui,sans-serif;padding:11px 16px;border-radius:10px;border:0;cursor:pointer;background:#4b4fc9;color:#fff;text-decoration:none;margin:8px 8px 0 0}
.go{background:linear-gradient(#5ee04a,#3fbf2e);color:#0b1a05}.gold{background:#ffc21a;color:#3b1f0a}.ghost{background:transparent;border:2px solid #3a4378;color:#b8c0ff}
.status{font-size:18px;font-weight:700}.pill{display:inline-block;font-size:12px;font-weight:800;padding:3px 8px;border-radius:6px;background:#3a4378;margin-right:6px}
.pill.live{background:#ff5c8a}.pill.won{background:#ffc21a;color:#3b1f0a}
pre{white-space:pre-wrap;background:#0f1438;border:1px solid #3a4378;border-radius:8px;padding:10px;font:15px/1.4 ui-monospace,Menlo,monospace;margin:6px 0 0}
table{width:100%;border-collapse:collapse;font-size:15px}td{padding:7px 4px;border-top:1px solid #2a3270;vertical-align:middle}td .btn,td button{margin:0;padding:7px 10px;font-size:13px}
.q{border-top:1px solid #2a3270;padding:10px 0}#toast{position:fixed;left:50%;bottom:20px;transform:translateX(-50%);background:#ffc21a;color:#3b1f0a;font-weight:800;padding:10px 16px;border-radius:10px;display:none}
</style></head><body><main>
<h1>DAILY DASH · ADMIN</h1><div class="muted small" id="when"></div>
<div class="card" id="statusCard"><h2>Today</h2><div id="status" class="status">Loading…</div><div id="statusMore" class="muted small"></div><div id="actions"></div></div>
<div class="card" id="clickCard"><h2>Link clicks</h2><div id="clicks" class="muted small">No data yet.</div></div>
<div class="card" id="smsCard"><h2>Text to send</h2>
  <div class="small warn">Release first, then text. Text people one at a time; a group text would show everyone's numbers to each other.</div>
  <pre id="sms">—</pre><button id="copySms">Copy text</button></div>
<div class="card"><h2>Enrolled (<span id="nEnr">0</span>)</h2>
  <div class="muted small" id="stopped"></div>
  <button id="copyNums">Copy all numbers</button> <button id="copyLinks">Copy names + personal links</button>
  <div class="small muted">Each person's "Text" button now uses their own personal link (https://kytheros.app/d/…), so they never type their number.</div>
  <table id="enr"></table></div>
<div class="card"><h2>Set today's question</h2>
  <label for="fq">Question</label><textarea id="fq"></textarea>
  <div class="row"><div><label for="fa">Answer (whole number)</label><input id="fa" inputmode="numeric"></div><div><label for="fu">Unit (shown in the box)</label><input id="fu" placeholder="e.g. years"></div></div>
  <div class="row"><div><label for="fmin">Accept from (optional)</label><input id="fmin" inputmode="numeric" placeholder="exact only"></div><div><label for="fmax">Accept to (optional)</label><input id="fmax" inputmode="numeric" placeholder="exact only"></div></div>
  <label for="fr">Public explanation (shown after answering)</label><textarea id="fr" style="min-height:56px"></textarea>
  <label for="fs">Source URL</label><input id="fs" placeholder="https://">
  <label for="fn">Private note (how you verified it)</label><textarea id="fn" style="min-height:56px"></textarea>
  <button class="gold" id="save">Save for today</button></div>
<div class="card"><h2>Queued questions</h2><div id="drafts" class="muted">None.</div></div>
<div class="card"><h2>Past week</h2><div id="past" class="muted">None yet.</div></div>
<div class="card"><h2>Texting</h2><div id="twilio" class="muted small"></div></div>
<div id="toast"></div>
<script>
const KEY = new URLSearchParams(location.search).get('key') || '';
const $ = (s) => document.querySelector(s);
const esc = (s) => String(s == null ? '' : s).replace(/[&<>"']/g, (c) => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const fmtN = (n) => Number(n).toLocaleString('en-US');
const t = (ms) => ms ? new Date(ms).toLocaleTimeString('en-US', { timeZone: 'America/Los_Angeles', hour: 'numeric', minute: '2-digit' }) + ' PT' : '';
const pretty = (p) => p.replace(/^\\+1(\\d{3})(\\d{3})(\\d{4})$/, '($1) $2-$3');
const absLink = (l) => (l || '').startsWith('https://') || (l || '').startsWith('http://') ? l : 'https://' + (l || '');
let S = null;
function toast(m) { const e = $('#toast'); e.textContent = m; e.style.display = 'block'; clearTimeout(toast.t); toast.t = setTimeout(() => e.style.display = 'none', 1800); }
async function call(path, body) {
  const r = await fetch('/api/dash/admin' + path, { method: body ? 'POST' : 'GET', headers: { 'x-dash-key': KEY, 'content-type': 'application/json' }, body: body ? JSON.stringify(body) : undefined });
  const j = await r.json().catch(() => ({}));
  if (!r.ok) { toast(j.error || ('Error ' + r.status)); throw new Error(j.error); }
  S = j; render(); return j;
}
async function copy(text, msg) { try { await navigator.clipboard.writeText(text); toast(msg); } catch { prompt('Copy:', text); } }
function render() {
  $('#when').textContent = S.date + ' (Pacific) · refreshed ' + t(S.now);
  const d = S.dash, A = $('#actions');
  A.innerHTML = '';
  if (!d) { $('#status').innerHTML = '<span class="pill">EMPTY</span> No question set for today'; $('#statusMore').textContent = S.drafts.length ? 'Use a queued question below or write one.' : 'Write one below.'; }
  else {
    const pill = d.winner ? '<span class="pill won">WON</span>' : d.live ? '<span class="pill live">LIVE</span>' : '<span class="pill">READY · NOT RELEASED</span>';
    $('#status').innerHTML = pill + esc(d.question) + (d.unit ? ' <span class="muted">(' + esc(d.unit) + ')</span>' : '');
    let more = 'Answer: <b>' + fmtN(d.answer) + '</b>' + (d.answer_min != null ? ' (accepts ' + fmtN(d.answer_min) + '–' + fmtN(d.answer_max) + ')' : '') + (d.source ? ' · <a style="color:#8fd3ff" href="' + esc(d.source) + '" target="_blank" rel="noopener noreferrer">source</a>' : '');
    if (d.live) more += ' · released ' + t(d.released_at) + ' · ' + d.attempts + ' attempt' + (d.attempts === 1 ? '' : 's');
    if (d.winner) more += ' · <span class="ok">won by ' + esc(d.winner.name) + ' (' + esc(pretty(d.winner.phone)) + ') in ' + esc(d.winner.elapsed) + '</span>';
    if (d.sent_at) more += ' · texted ' + (d.sent_count || 0) + ' via Twilio';
    $('#statusMore').innerHTML = more;
    if (!d.released_at) A.innerHTML = '<button class="go" id="rel">Release now</button><button class="ghost" id="unq">Move back to queue</button>';
    else if (!d.winner) A.innerHTML = '<button class="ghost" id="unrel">Pull back (hide again)</button>';
    if (S.twilio.configured && d.released_at && !d.sent_at) A.innerHTML += '<button class="gold" id="tw">Send texts via Twilio</button>';
    if (!$('#fq').value || $('#fq').dataset.loaded !== String(d.id)) { $('#fq').value = d.question; $('#fa').value = d.answer; $('#fu').value = d.unit || ''; $('#fs').value = d.source || ''; $('#fn').value = d.note || ''; $('#fmin').value = d.answer_min ?? ''; $('#fmax').value = d.answer_max ?? ''; $('#fr').value = d.reveal || ''; $('#fq').dataset.loaded = d.id; }
  }
  $('#rel') && ($('#rel').onclick = () => confirm('Release now? The question goes live on kytheros.app/dash immediately and the clock starts.') && call('/release', {}).then(() => toast('Released. Now send the texts.')));
  $('#unq') && ($('#unq').onclick = () => call('/unqueue', {}));
  $('#unrel') && ($('#unrel').onclick = () => confirm('Hide the question again and clear today\\'s attempts?') && call('/unrelease', {}));
  $('#tw') && ($('#tw').onclick = () => confirm('Text all ' + S.enrollments.length + ' enrolled numbers now?') && call('/twilio-send', {}).then(() => toast('Sending…')));
  $('#sms').textContent = S.sms || '(set a question first)';
  $('#nEnr').textContent = S.enrollments.length;
  const C = S.clicks, tm = (ms) => ms ? new Date(ms).toLocaleTimeString('en-US', { timeZone: 'America/Denver', hour: 'numeric', minute: '2-digit' }) + ' MT' : '';
  if (C) $('#clicks').innerHTML = '<div class="status"><b>' + C.clickers + '/' + C.texted + '</b> clicked (' + C.click_pct + '%) · <b>' + C.answered + '/' + C.texted + '</b> answered (' + C.answered_pct + '%) · ' + C.total_opens + ' opens</div>' +
    '<table>' + C.people.map(p => '<tr><td>' + esc(p.name) + ' <span class="muted">•••-' + esc(p.last4) + '</span></td><td>' + (p.clicked ? 'clicked ' + tm(p.first_click_at) + (p.opens > 1 ? ' (' + p.opens + ' opens)' : '') : 'not clicked') +
      '</td><td>' + (p.answered ? 'answered ' + tm(p.answered_at) : '') + '</td></tr>').join('') + '</table>' +
    (C.history.length ? '<div class="small muted">Earlier: ' + C.history.map(h => esc(h.date) + ' ' + h.clickers + ' clickers').join(' · ') + '</div>' : '') +
    '<div class="small muted">Texted = all active players. Clicks count personal-link (/d/…) opens, first per person per day.</div>';
  $('#stopped').textContent = S.stopped ? S.stopped + ' opted out (hidden)' : '';
  const body = S.sms ? encodeURIComponent(S.sms) : '';
  $('#enr').innerHTML = S.enrollments.map(e => '<tr><td>' + esc(e.name) + '<div class="small muted" style="word-break:break-all">' + esc(e.link || '') + '</div></td><td>' + esc(pretty(e.phone)) + '</td><td style="text-align:right;white-space:nowrap">' +
    '<a class="btn go" href="sms:' + esc(e.phone) + (e.sms ? '?&body=' + encodeURIComponent(e.sms) : body ? '?&body=' + body : '') + '">Text</a> <button class="ghost" data-link="' + esc(e.link || '') + '">Copy link</button> <button class="ghost" data-out="' + esc(e.phone) + '">Opt out</button></td></tr>').join('') || '<tr><td class="muted">Nobody yet.</td></tr>';
  document.querySelectorAll('[data-link]').forEach(b => b.onclick = () => copy(absLink(b.dataset.link), 'Link copied'));
  document.querySelectorAll('[data-out]').forEach(b => b.onclick = () => confirm('Opt out ' + pretty(b.dataset.out) + '? (Use this when someone replies STOP.)') && call('/optout', { phone: b.dataset.out }));
  $('#drafts').innerHTML = S.drafts.map(q => '<div class="q"><div>' + esc(q.question) + '</div><div class="small muted">Answer ' + fmtN(q.answer) + (q.unit ? ' ' + esc(q.unit) : '') +
    (q.source ? ' · <a style="color:#8fd3ff" href="' + esc(q.source) + '" target="_blank" rel="noopener noreferrer">source</a>' : '') + (q.note ? '<br>' + esc(q.note) : '') + '</div>' +
    ((!S.dash || !S.dash.released_at) ? '<button class="gold" data-use="' + q.id + '">Use for today</button>' : '') + '</div>').join('') || 'None.';
  document.querySelectorAll('[data-use]').forEach(b => b.onclick = () => call('/use', { id: Number(b.dataset.use) }).then(() => { $('#fq').dataset.loaded = ''; toast('Set for today (not released).'); }));
  $('#past').innerHTML = S.past.map(p => '<div class="q small"><b>' + esc(p.date) + '</b> · ' + esc(p.question) + ' <span class="muted">(' + fmtN(p.answer) + ')</span> · ' +
    (p.winner ? '<span class="ok">' + esc(p.winner) + ' in ' + esc(p.elapsed) + '</span>' : p.released_at ? 'no winner' : 'never released') + '</div>').join('') || 'None yet.';
  $('#twilio').innerHTML = S.twilio.configured ? (S.twilio.auto ? 'Twilio connected · auto-send ON (random 9 AM–9 PM PT).' : 'Twilio connected · auto-send off (set DASH_AUTO_SEND=1 and add the cron trigger).')
    : 'Twilio not connected yet (waiting on toll-free verification). Texts are sent by hand: Release now, then tap Text for each person.';
}
$('#copySms').onclick = () => S && S.sms && copy(S.sms, 'Text copied');
$('#copyNums').onclick = () => S && copy(S.enrollments.map(e => e.phone).join(', '), S.enrollments.length + ' numbers copied');
$('#copyLinks') && ($('#copyLinks').onclick = () => S && copy(S.enrollments.map(e => e.name + ': ' + absLink(e.link)).join(String.fromCharCode(10)), S.enrollments.length + ' links copied'));
$('#save').onclick = () => call('/save', { question: $('#fq').value, answer: $('#fa').value, unit: $('#fu').value, source: $('#fs').value, note: $('#fn').value, answer_min: $('#fmin').value, answer_max: $('#fmax').value, reveal: $('#fr').value }).then(() => toast('Saved for today (not released).'));
call('');
setInterval(() => { if (document.visibilityState === 'visible' && document.activeElement.tagName !== 'TEXTAREA' && document.activeElement.tagName !== 'INPUT') call('').catch(() => {}); }, 20000);
</script></main></body></html>`;
}

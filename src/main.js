import '@fontsource/press-start-2p/400.css';
import '@fontsource/pixelify-sans/500.css';
import '@fontsource/pixelify-sans/700.css';
import './style.css';
import './fonts.js';
import { puzzleNumber, fmt, MAX_TOTAL, QUESTIONS_PER_DAY, nextRollover, dateForPuzzle, TIERS, TIER_ORDER, scoreOf, tierEmoji, scoringVersionForDay, tierPoints } from './core.js';
import { distHtml } from './tier-dist.js';
import { emblemHtml, playTierPop, warmTierArt } from './tiers.js'; // ranked tiers: voxel emblems + the pop-up after each answer
import { shareFx } from './share-fx.js';
import { qToggleHead, bindQToggle } from './qtoggle.js';
import { playAnswerAnim, prefetchAnswerAnim, speculateAnswerAnim, skipAnswerAnim } from './anim/index.js'; // per-question voxel answer animations (lazy; see src/anim/README.md)
import { initAnalytics, track } from './analytics.js'; // PostHog (off until the Worker has POSTHOG_KEY)
import { archiveRoute, archiveStatus, insertTabs, showUnlockToast, unlockLineHtml, archiveListHtml, archiveResultsHtml } from './archive-client.js'; // share-to-unlock archive
import { scheduleShareNudge, prepareShareNudge, setNudgeDraft, armNudgeReopen } from './gloat/nudge.js'; // custom gloat pop-up (the loss screen + player are lazy chunks)
import { syncGloatReopen } from './gloat/reopen.js';
import { loadPartnerRail } from './partner-rail.js'; // relaydle partner rail
import { wholeNumber, formatBound } from './range-input.js';
import { rangeSliderHtml, bindRangeSlider } from './range-slider.js';

const SITE = 'https://kytheros.app';
const MADEOF = 'https://paxle.kytheros.app/?utm_source=kytheros'; // cross-promo: Paxle (replaced Made Of 2026-11-27)
const NUDGE = 'https://nudge.kytheros.app/?utm_source=kytheros'; // sister game: Nudge (word game), same footer card as Paxle
const SPEEDOMETER = 'https://speedometer.kytheros.app/?utm_source=kytheros';
// Preview play keeps progress in memory and skips daily rankings, sharing and feedback.
const PAIR_PREVIEW = /^\/preview\/paired\/?$/.test(location.pathname) && (import.meta.env.DEV || window.__KY_PREVIEW?.paired === true);
const PREVIEW = Number.isInteger(window.__KY_PREVIEW?.day) ? window.__KY_PREVIEW : PAIR_PREVIEW ? { day: 22 } : null;
const FAST_FORWARD = PREVIEW?.fastForward === true;
const RANGE = PREVIEW?.range === true;
const RANGE_RULES = { diamond: 'Exact single number', platinum: 'Width up to 20% of answer¹', gold: 'Width up to 50% of answer', silver: 'Width up to 80% of answer', bronze: 'Any wider hit', bust: 'Answer outside your range' };
const RANGE_BUST = { title: 'BUST!', line: 'You get no points when the answer is outside your range' };
const ARC = PREVIEW ? null : archiveRoute(); // /archive (list) or /archive/<day> (play a past day); null = the normal game
const KEY = RANGE ? 'kytheros:range-preview:daily-ui' : ARC && ARC.mode === 'play' ? 'kytheros:archive' : 'kytheros:v1';
const $ = (s, r = document) => r.querySelector(s);
const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const reduceMotion = matchMedia('(prefers-reduced-motion: reduce)').matches;

// ---------- persistent state ----------
function load() { if (PREVIEW && !RANGE) return {}; try { return JSON.parse((RANGE ? sessionStorage : localStorage).getItem(KEY)) || {}; } catch { return {}; } }
const store = load();
if (ARC) { try { const main = JSON.parse(localStorage.getItem('kytheros:v1')) || {}; if (main.playerId) store.playerId = main.playerId; } catch {} } // archive plays reuse the daily player id
const save = () => { if (PREVIEW && !RANGE) return; try { (RANGE ? sessionStorage : localStorage).setItem(KEY, JSON.stringify(store)); } catch {} };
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
    if (SHARE_CODE_RE.test(s)) { store.lastShare = { code: s, at: Date.now() }; } // share_link_opened is sent by the Worker (/s/<code>)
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

const OG = !PAIR_PREVIEW && !RANGE && new URLSearchParams(location.search).has('og');
const DAY = PREVIEW ? PREVIEW.day : ARC && ARC.mode === 'play' ? ARC.day : puzzleNumber(new Date());
const SCORING = scoringVersionForDay(DAY);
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
  <span class="hdr-spacer" aria-hidden="true"></span>
</header>
<div class="rule" aria-hidden="true"><i class="d gold"></i><span></span><i class="d blue"></i><span></span><i class="d pink"></i></div>
<div class="sub" id="sub">Daily #${DAY}</div>
<section class="stage" id="stage" aria-label="Answer scene">
  <div class="towerwrap" id="towerwrap"><div class="tower" id="tower"></div></div>
</section>
<section class="card" id="card" aria-live="polite"></section>
<footer class="foot">
  <section class="moregames" aria-labelledby="kygames-h">
    <h2 class="moregames-h" id="kygames-h">Also try these games from Kytheros</h2>
    <div class="promos">
      <a class="promo promo-madeof" href="${MADEOF}" rel="noopener">
        <span class="promo-ico" aria-hidden="true">🌍</span>
        <span class="promo-txt"><b>Paxle</b><span class="promo-kicker">Daily globe guessing game</span></span>
        <span class="promo-go" aria-hidden="true">▸</span>
      </a>
      <a class="promo promo-nudge" href="${NUDGE}" rel="noopener">
        <span class="promo-ico" aria-hidden="true">✏️</span>
        <span class="promo-txt"><b>Nudge</b><span class="promo-kicker">Daily word game</span></span>
        <span class="promo-go" aria-hidden="true">▸</span>
      </a>
      <a class="promo promo-speedometer" href="${SPEEDOMETER}" rel="noopener">
        <span class="promo-ico" aria-hidden="true">🎯</span>
        <span class="promo-txt"><b>Speedometer</b><span class="promo-kicker">Daily percent game</span></span>
        <span class="promo-go" aria-hidden="true">▸</span>
      </a>
    </div>
  </section>
  <section class="moregames partners" id="partners" aria-labelledby="partners-h" hidden>
    <h2 class="moregames-h" id="partners-h">And these games from partner developers</h2>
    <div class="prail" id="prail" role="list"></div>
  </section>
  <a class="promo promo-listdle" href="https://listdle.com/games/kytheros/" target="_blank" rel="noopener" aria-label="Rate on Listdle">
    <span class="ld-copy">Rate on <b>Listdle</b></span>
    <span class="ld-stars" aria-hidden="true">★★★★★</span>
  </a>
  <nav class="links"><a href="/how-to-play" id="howto">How to play</a> · <a href="#feedback" id="leavefb">Leave feedback</a> · <span>New questions every day at midnight PT</span></nav>
  <p class="rd-credit" id="rdcredit" hidden><a href="https://relaydle.com/" target="_blank" rel="noopener">Supported by relaydle</a></p>
</footer>
<dialog id="helpdlg"><div class="dlg">
  <h2>HOW TO PLAY</h2>
  <p>Six questions a day. Every answer is a <b>whole number</b>. ${RANGE ? 'Choose a Min and Max that include the answer. Both ends count. Tighter hits score more. For an exact guess, enter the same number twice.' : 'Guess as close as you can <b>without going over</b>.'}</p>
  <ul class="tierlist">${TIER_ORDER.map((k) => `<li class="tl-${k}">${emblemHtml(k)}<b>${TIERS[k].name}</b><span>${RANGE ? RANGE_RULES[k] : TIERS[k].rule}</span><i>${tierPoints(k, SCORING)}</i></li>`).join('')}
  </ul>
  ${RANGE ? '<p>¹ A width of 1 also earns Platinum for small answers.</p>' : ''}
  <p class="tl-max">Points out of 100 a question. Best day: <b>${MAX_TOTAL}</b>.</p>
  <p class="dlg-about">Kytheros is a free daily game by <b>Annapurna Games</b>. Also try <a href="${MADEOF}" rel="noopener">Paxle</a>, a region guessing game, <a href="${NUDGE}" rel="noopener">Nudge</a>, a daily word game, and <a href="${SPEEDOMETER}" rel="noopener">Speedometer</a>, a daily percent game.</p>
  <form method="dialog"><button class="go">LET'S PLAY</button></form>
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
</div></dialog>
<dialog id="caldlg" aria-labelledby="cal-h"><div class="dlg">
  <h2 id="cal-h">ADD TO CALENDAR</h2>
  <div class="cal-opts">
    <a class="cal-logo" id="cal-apple" data-provider="apple" href="#" title="Apple Calendar" aria-label="Apple Calendar">${appleMarkSvg()}</a>
    <a class="cal-logo" id="cal-google" data-provider="google" href="#" target="_blank" rel="noopener" title="Google Calendar" aria-label="Google Calendar">${googleMarkSvg()}</a>
    <a class="cal-logo" id="cal-outlook" data-provider="outlook" href="#" target="_blank" rel="noopener" title="Outlook" aria-label="Outlook">${outlookMarkSvg()}</a>
  </div>
  <button type="button" class="linkish" id="cal-cancel">Cancel</button>
</div></dialog>`;

(function stars() {
  const sky = $('.sky'); let seed = 7; const r = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
  for (let i = 0; i < 46; i++) { const s = document.createElement('i'); s.style.left = (r() * 100).toFixed(2) + '%'; s.style.top = (r() * 92).toFixed(2) + '%'; if (i % 9 === 0) { s.className = 't'; s.style.animationDelay = (r() * 3).toFixed(2) + 's'; } else if (i % 3 === 0) s.className = 'd'; sky.appendChild(s); }
})();
const tower = $('#tower'), towerwrap = $('#towerwrap'), stage = $('#stage'), card = $('#card');
// No tower: after each answer the stage keeps that question's voxel scene on screen with an x/100 score box (src/anim, keep mode).
const qb = document.createElement('div'); qb.className = 'qblock';
let releaseScene = null; // clears the answer scene held in the stage

$('#help').onclick = () => { $('#helpdlg').showModal(); track('help_opened', { from: 'header' }); };
$('#howto').onclick = (e) => { e.preventDefault(); $('#helpdlg').showModal(); track('help_opened', { from: 'footer' }); };
function openFeedback(e) {
  e?.preventDefault?.();
  $('#helpdlg')?.close?.();
  const form = $('#fbform'), thanks = $('#fbthanks'), err = $('#fberr');
  form.hidden = false; thanks.hidden = true; err.hidden = true; err.textContent = '';
  form.reset();
  $('#fbsend').disabled = false;
  $('#fbdlg').showModal();
  track('feedback_opened');
  try { if (location.hash === '#feedback') history.replaceState(null, '', location.pathname + location.search); } catch {}
}
$('#leavefb').onclick = openFeedback;
$('#fbcancel').onclick = () => $('#fbdlg').close();

// Brand marks only: the Apple silhouette, the four-color Google G, and the Outlook tile.
function appleMarkSvg() {
  return `<svg viewBox="0 0 17 20" aria-hidden="true"><path fill="#f2f2f4" d="M13.55 10.55c-.02-2.28 1.86-3.37 1.95-3.42-1.06-1.55-2.71-1.76-3.3-1.79-1.4-.14-2.74.83-3.45.83-.72 0-1.82-.81-3-.79-1.54.02-2.96.9-3.76 2.28-1.6 2.78-.41 6.9 1.15 9.16.76 1.1 1.67 2.34 2.86 2.29 1.15-.05 1.58-.74 2.97-.74 1.38 0 1.77.74 2.98.72 1.24-.02 2.02-1.12 2.78-2.23.87-1.28 1.23-2.52 1.25-2.58-.03-.01-2.4-.92-2.43-3.73zM11.7 3.9c.63-.76 1.05-1.82.94-2.88-1 .04-2.2.66-2.91 1.42-.64.7-1.2 1.82-1.05 2.89 1.11.09 2.24-.56 3.02-1.43z"/></svg>`;
}
function googleMarkSvg() {
  return `<svg viewBox="0 0 48 48" aria-hidden="true"><path fill="#EA4335" d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5z"/><path fill="#4285F4" d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.26 5.48-4.78 7.18l7.73 6C43.4 37.36 46.98 31.45 46.98 24.55z"/><path fill="#FBBC05" d="M10.53 28.59c-.48-1.45-.76-2.99-.76-4.59s.27-3.14.76-4.59l-7.98-6.19C.92 16.46 0 20.12 0 24c0 3.88.92 7.54 2.56 10.78l7.97-6.19z"/><path fill="#34A853" d="M24 48c6.48 0 11.93-2.13 15.89-5.81l-7.73-6c-2.15 1.45-4.92 2.3-8.16 2.3-6.26 0-11.57-4.22-13.47-9.91l-7.98 6.19C6.51 42.62 14.62 48 24 48z"/></svg>`;
}
function outlookMarkSvg() {
  return `<svg viewBox="0 0 48 48" aria-hidden="true"><rect width="48" height="48" rx="6" fill="#0F6CBD"/><path fill="#28A8EA" d="M20 12h22.5a1.5 1.5 0 0 1 1.5 1.5v21a1.5 1.5 0 0 1-1.5 1.5H20V12z"/><path fill="#50C2F7" d="M20 12.8 32.2 23.2 44 12.8z"/><path fill="#0A4E96" d="M20 35.2 31.2 24.6 20 16.2z" opacity=".35"/><circle cx="18.5" cy="24" r="14" fill="#0F6CBD"/><circle cx="18.5" cy="24" r="8.2" fill="none" stroke="#fff" stroke-width="2.7"/></svg>`;
}
function openCalendar(e) {
  e?.preventDefault?.();
  let tz = '';
  try { tz = Intl.DateTimeFormat().resolvedOptions().timeZone || ''; } catch {}
  if (!/^[A-Za-z0-9_+-]{1,32}(?:\/[A-Za-z0-9_+-]{1,32}){0,2}$/.test(tz)) tz = '';
  const q = tz ? `?tz=${encodeURIComponent(tz)}` : '';
  const httpsUrl = `${location.origin}/daily.ics${q}`;
  const webcalUrl = `webcal://${location.host}/daily.ics${q}`;
  // Google rejects an https cid ("Unable to add calendar"). Its own UI uses render?cid= with the webcal form.
  $('#cal-google').href = `https://calendar.google.com/calendar/render?cid=${encodeURIComponent(webcalUrl)}`;
  // addcalendar is a dead path. addfromweb opens "Subscribe from web" with the URL and name filled in.
  $('#cal-outlook').href = `https://outlook.live.com/calendar/0/addfromweb/?url=${encodeURIComponent(httpsUrl)}&name=${encodeURIComponent('Kytheros')}`;
  $('#cal-apple').href = webcalUrl;
  $('#caldlg').showModal();
  track('calendar_button_clicked', { day: DAY });
}
// Send the choice before leaving the page. sendBeacon survives the navigation; a new tab also keeps a queued event alive.
function chooseCalendar(e) {
  e.preventDefault();
  const a = e.currentTarget;
  track('calendar_option_selected', { day: DAY, provider: a.dataset.provider }, { transport: 'sendBeacon' });
  if (a.target === '_blank') window.open(a.href, '_blank', 'noopener');
  else location.href = a.href;
}
for (const id of ['cal-apple', 'cal-google', 'cal-outlook']) $('#' + id).addEventListener('click', chooseCalendar);
// close() does not fire cancel, so each path names itself. Escape is the dialog's own cancel event.
let calDismiss = '';
function dismissCalendar(method) { calDismiss = method; $('#caldlg').close(); }
$('#cal-cancel').onclick = () => dismissCalendar('cancel');
$('#caldlg').addEventListener('click', (e) => { if (e.target === e.currentTarget) dismissCalendar('backdrop'); });
$('#caldlg').addEventListener('cancel', () => { calDismiss = 'escape'; });
$('#caldlg').addEventListener('close', () => {
  if (!calDismiss) return;
  const method = calDismiss;
  calDismiss = '';
  track('calendar_chooser_dismissed', { day: DAY, method });
});
$('#fbform').onsubmit = async (e) => {
  e.preventDefault();
  const form = $('#fbform'), err = $('#fberr'), btn = $('#fbsend');
  const message = ($('#fbmsg').value || '').trim();
  if (!message) { err.textContent = 'Please write a message.'; err.hidden = false; return; }
  const email = ($('#fbemail').value || '').trim();
  err.hidden = true; btn.disabled = true;
  const page = `daily #${DAY}` + (day.done ? ' · finished' : '');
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
    track('feedback_sent', { with_email: !!email });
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

// ---------- stage: answer scene + score box ----------
// Empty until the first answer. While a scene plays or is held, src/anim/inline.js owns the stage height.
function updateScale() {
  qb.hidden = day.done;
  if (OG || stage.classList.contains('kyi-on') || stage.classList.contains('kyi-held')) return;
  stage.style.height = (stage.querySelector('.scorebox') ? 112 : 0) + 'px';
}

function clearStage() {
  try { releaseScene?.(); } catch {}
  releaseScene = null;
  stage.querySelector('.scorebox')?.remove();
  updateScale();
}

/** The answer's tier, points and distance, from the guess and answer under this day's scoring version. */
const sc = (r) => RANGE ? { tier: r.tier, pts: r.points, name: TIERS[r.tier].name } : scoreOf(r.guess, r.answer, SCORING);
const dayTotal = () => day.results.reduce((a, r) => a + sc(r).pts, 0);
/** The tier + x/100 box for one answer. Sits over the bottom of the held scene, or alone when there's no scene. */
function showScore(r, animate) {
  stage.querySelector('.scorebox')?.remove();
  const s = sc(r);
  const el = document.createElement('div');
  el.className = `scorebox sb-${s.tier}` + (s.tier === 'bust' ? ' over' : '');
  const label = s.tier === 'bust' && !RANGE ? 'Over' : s.name;
  el.setAttribute('aria-label', `${label}: ${s.pts} out of 100`);
  el.innerHTML = `${s.tier === 'bust' && !RANGE ? '' : emblemHtml(s.tier, 'sb-em')}<span class="sb-tag">${label.toUpperCase()}</span><b>${s.pts}</b><span class="sb-of">/100</span>`;
  stage.appendChild(el);
  updateScale();
  if (animate && !reduceMotion) el.animate([{ transform: 'translateX(-50%) scale(.4)', opacity: 0 }, { transform: 'translateX(-50%) scale(1.12)', opacity: 1, offset: .65 }, { transform: 'translateX(-50%) scale(1)', opacity: 1 }], { duration: 380, easing: 'ease-out' });
}

// ---------- cards ----------
const unitText = (q) => q.unit ? ` ${esc(q.unit)}` : '';
const host = (u) => { try { return new URL(u).host.replace(/^www\./, ''); } catch { return 'source'; } };

function renderQuestion() {
  armGloatPrefetch();
  warmTierArt();
  const i = day.results.length, q = puzzle.questions[i];
  clearStage();
  prefetchAnswerAnim(q, { index: i, date: puzzle.date });
  card.innerHTML = `
  <div class="qhead"><span class="qpill">Q${i + 1}</span> of ${QUESTIONS_PER_DAY}:</div>
  <p class="qtext">${esc(q.q)}</p>
  <form class="guess" id="gform" autocomplete="off">
    ${RANGE ? `<div class="range-entry" role="group" aria-label="Answer range${q.unit ? ' in ' + esc(q.unit) : ''}" aria-describedby="range-rule">
      <div class="range-caption">
        <p class="range-rule" id="range-rule">Catch the answer</p>
        ${q.unit ? `<span class="range-unit" aria-hidden="true">${esc(q.unit)}</span>` : ''}
      </div>
      <div class="range-bounds">
        <label class="range-bound"><span class="range-label">Min</span><span class="inbox"><input id="gin" inputmode="numeric" enterkeyhint="next" placeholder="—" maxlength="1400"></span></label>
        <button class="range-exact" id="range-exact" type="button" disabled><span aria-hidden="true">=</span>Exact</button>
        <label class="range-bound"><span class="range-label">Max</span><span class="inbox"><input id="gin-hi" inputmode="numeric" enterkeyhint="go" placeholder="—" maxlength="1400"></span></label>
      </div>
      ${rangeSliderHtml}
    </div>` : `<label class="inbox"><span class="hash" aria-hidden="true">#</span>
      <input id="gin" inputmode="numeric" enterkeyhint="go" aria-label="Your guess${q.unit ? ' in ' + esc(q.unit) : ''}" placeholder="0" maxlength="19" />
      ${q.unit ? `<span class="unit">${esc(q.unit)}</span>` : ''}</label>`}
    <button class="go stack" id="gobtn" type="submit"><span aria-hidden="true">✦</span> LOCK IT IN <span aria-hidden="true">✦</span></button>
  </form>`;
  const inp = $('#gin');
  if (RANGE) {
    const hi = $('#gin-hi');
    inp.addEventListener('keydown', e => { if (e.key === 'Enter') { e.preventDefault(); hi.focus(); } });
    for (const field of [inp, hi]) {
      const fit = () => {
        field.toggleAttribute('data-wide', field.value.length > 7);
        field.toggleAttribute('data-long', field.value.length > 12);
      };
      field.addEventListener('input', () => { field.removeAttribute('aria-invalid'); fit(); });
      field.addEventListener('blur', () => {
        const v = wholeNumber(field.value); if (v !== null) field.value = formatBound(v);
        fit();
      });
    }
    bindRangeSlider($('#range-slider'), [inp, hi], $('#range-exact'));
    const invalid = (field, msg) => { field.setAttribute('aria-invalid', 'true'); toast(msg); field.focus(); };
    $('#gform').onsubmit = e => {
      e.preventDefault();
      const lo = wholeNumber(inp.value), to = wholeNumber(hi.value);
      if (lo === null) return invalid(inp, 'Enter a whole number for Min.');
      if (to === null) return invalid(hi, 'Enter a whole number for Max.');
      if (BigInt(lo) > BigInt(to)) return invalid(hi, 'Max must be at least Min.');
      showStage(); submitGuess(i, { lo, hi: to });
    };
    if (matchMedia('(pointer:fine)').matches) inp.focus();
    return;
  }
  const val = () => Number((inp.value || '').replace(/\D/g, '') || NaN);
  const spec = () => speculateAnswerAnim(q, { index: i, date: puzzle.date }, val());   // pre-builds this guess's animation once the player pauses
  inp.addEventListener('input', () => { const d = inp.value.replace(/\D/g, '').replace(/^0+(?=\d)/, '').slice(0, 15); inp.value = d ? fmt(Number(d)) : ''; spec(); });
  $('#gform').onsubmit = (e) => { e.preventDefault(); const g = val(); if (!Number.isFinite(g)) { inp.closest('.inbox').animate([{ transform: 'translateX(0)' }, { transform: 'translateX(-6px)' }, { transform: 'translateX(6px)' }, { transform: 'translateX(0)' }], { duration: 240 }); inp.focus(); return; } showStage(); submitGuess(i, g); };
  if (matchMedia('(pointer:fine)').matches) inp.focus();
}

async function submitGuess(i, guess) {
  if (busy) return; busy = true; $('#gobtn').disabled = true;
  try {
    // The animation starts the instant the player submits, in parallel with the request (it only needs the result for the badge).
    const resP = RANGE
      ? api('/api/guess', { round: i, runId: store.playerId, ...guess }).then(r => ({ ...r, over: r.tier === 'bust', bustFlash: RANGE_BUST }))
      : api('/api/guess', { day: DAY, i, guess, playerId: store.playerId }).then((r) => ({ guess, answer: r.answer, points: r.points, tier: r.tier, over: r.over, src: r.src, fact: r.fact, dist: r.dist || null }));
    resP.catch(() => {});
    clearStage();
    const play = (shown) => playAnswerAnim(puzzle.questions[i], resP, { index: i, date: puzzle.date, guess: shown, keep: true });
    const anim = RANGE ? resP.then(r => play(r.answer), () => null) : play(guess); // the range has no single guessed count
    let res; try { res = await resP; } catch (e) { skipAnswerAnim(); await anim; throw e; }
    day.results.push(res); save();
    // game_started / question_answered are sent by the Worker (/api/guess), not the browser.
    releaseScene = (await anim) || null; // the scene stays on screen until the next question
    if (res.over) {
      try {
        const { playOverFlash, overFlashPlayed, resetOverFlash } = await import('./anim/over-flash.js');
        if (!overFlashPlayed()) await playOverFlash(document.getElementById('stage'), res.bustFlash);
        resetOverFlash();
      } catch {}
    } else {
      try { await playTierPop(stage, sc(res)); } catch {}   // the tier emblem pops where the OVER banner would
    }
    if (window.scrollY > 40) window.scrollTo({ top: 0, behavior: reduceMotion ? 'auto' : 'smooth' });
    showScore(res, true);
    renderReveal(i, true);
    if (day.results.length === QUESTIONS_PER_DAY) armGloatPrefetch();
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
    <div class="you${RANGE ? ' range-guess' : ''}">You said ${RANGE ? (r.lo === r.hi ? formatBound(r.lo) : formatBound(r.lo) + ' to ' + formatBound(r.hi)) : fmt(r.guess)}${(() => { const s = sc(r); return `<span class="you-to yt yt-${s.tier}">→${emblemHtml(s.tier)}<b>${s.name}</b></span>`; })()}</div>
    ${distHtml(r.dist, sc(r).tier, RANGE)}
    <a class="src" href="${esc(r.src)}" target="_blank" rel="noopener">Source: ${esc(host(r.src))} ↗</a>
  </div>
  <button class="go" id="next">${last ? 'SEE MY SCORE ▸' : 'NEXT QUESTION ▸'}</button>`;
  bindQToggle(card);
  $('#next').onclick = () => last ? finish() : renderQuestion();
  if (fresh) card.animate([{ opacity: 0.4, transform: 'translateY(8px)' }, { opacity: 1, transform: 'none' }], { duration: 260, easing: 'ease-out' });
  if (fresh) setTimeout(() => $('#next')?.focus({ preventScroll: true }), 50);
}

async function finish() {
  // game_finished is sent by the Worker when it saves the score (/api/score, /api/archive/score): ad blockers cannot hide it.
  day.done = true; save(); clearStage();
  window.scrollTo({ top: 0, behavior: reduceMotion ? 'auto' : 'smooth' });
  renderResults(null);
  if (RANGE) { await loadRangeRank(); return; }
  if (PREVIEW) return;
  armGloatPrefetch();
  gloatFlow(true); // start the loss screen as soon as the prefetched check lands; do not wait on rank
  try {
    const r = await saveScore();
    day.rank = pickStats(r); save();
    renderResults(day.rank);
  } catch { renderResults({ error: true }); }
}

async function loadRangeRank() {
  try {
    day.rank = pickStats(await api('/api/stats?run=' + encodeURIComponent(store.playerId)));
    save(); renderResults(day.rank);
  } catch { renderResults({ error: true }); }
}

// ---------- custom gloats ----------
// The ONLY additions to the daily finish: (1) a friend who came through a gloat link and LOST sees the sender's gloat
// screen immediately as the results appear (the server decides, from saved scores; the check and renderer are prefetched
// while they play or as the last answer is submitted); (2) ~2 s after the results open, the "custom gloat animation"
// share pop-up for the creator, while the global cap of 20 isn't reached. The 2 s delay is only for that pop-up.
// Errors anywhere here change nothing.
let gloatStarted = false, gloatModsP = null, gloatForP = null, scoreP = null;
function gloatShareCode() {
  return recentShareCode() || ((store.attribution || {}).shareCode && Date.now() - (store.attribution.at || 0) < SHARE_TOUCH_MS ? store.attribution.shareCode : '') || '';
}
function saveScore() {
  if (scoreP) return scoreP;
  const a = store.attribution || {};
  scoreP = api('/api/score', { day: DAY, playerId: store.playerId, guesses: day.results.map((x) => x.guess), source: a.source || '', referrer: a.referrer || '', shareCode: a.shareCode || '', clickShareCode: recentShareCode() })
    .catch((e) => { scoreP = null; throw e; });
  return scoreP;
}
function prefetchGloatModules() {
  if (PREVIEW || ARC || OG) return;
  if (!gloatModsP) gloatModsP = import('./gloat/loss.js').then((m) => { try { m.prefetchGloatLoss(); } catch {} return m; }).catch(() => null);
}
/** If this player came in on a share link, start loading the loss renderer (and, once all 6 answers exist, save the
 *  score and run /api/gloat/for) so a loss screen can paint the instant the results card is on screen. */
function armGloatPrefetch() {
  if (PREVIEW || ARC || OG || day.gloatChecked) return;
  const code = gloatShareCode(); if (!code) return;
  prefetchGloatModules();
  if (gloatForP || day.results.length < QUESTIONS_PER_DAY) return;
  const url = `/api/gloat/for?code=${encodeURIComponent(code)}&day=${DAY}&playerId=${encodeURIComponent(store.playerId)}`;
  gloatForP = saveScore()
    .then(() => fetch(url, { headers: { accept: 'application/json' } }))
    .then((r) => r.ok ? r.json() : null)
    .catch(() => { gloatForP = null; return null; });
}
function gloatFlow(fresh) {
  if (gloatStarted || PREVIEW || ARC || OG || !day.done) return; gloatStarted = true;
  const opened = Date.now();
  const status = fetch(`/api/gloat/status?playerId=${encodeURIComponent(store.playerId)}`).then((r) => r.ok ? r.json() : null).catch(() => null);
  let lossP = Promise.resolve(false);
  const code = fresh && !day.gloatChecked ? gloatShareCode() : '';
  if (code) {
    day.gloatChecked = 1; save();
    prefetchGloatModules();
    if (!gloatForP) {
      const url = `/api/gloat/for?code=${encodeURIComponent(code)}&day=${DAY}&playerId=${encodeURIComponent(store.playerId)}`;
      gloatForP = fetch(url, { headers: { accept: 'application/json' } }).then((r) => r.ok ? r.json() : null).catch(() => null);
    }
    lossP = Promise.all([gloatForP, gloatModsP]).then(([g, m]) => {
      if (!(g && g.show === true && m && m.showGloatLoss)) return false;
      return m.showGloatLoss(g).then((shown) => {
        if (shown) { day.gloatReceived = 1; save(); }
        return shown;
      });
    }).catch(() => false);
  }
  prepareShareNudge({
    onShare: nudgeShare,
    onClosed: (draft) => { day.nudgeClosed = 1; day.nudgeDraft = typeof draft === 'string' ? draft : (day.nudgeDraft || ''); save(); },
  });
  setNudgeDraft(day.nudgeDraft || '');
  const canMakeGloat = (s) => !!(s && s.open === true && s.mine === false);
  // One Gloat button, opening the existing share pop-up: after that pop-up is closed, and for players who arrived via a gloat.
  if (day.nudgeClosed || day.gloatReceived || day.gloatLoss) {
    status.then((s) => { if (canMakeGloat(s)) armNudgeReopen(); });
  }
  lossP.then((shown) => {
    if (shown) status.then((s) => { if (canMakeGloat(s)) armNudgeReopen(); });
    scheduleShareNudge({
      ready: status.then((s) => !!(canMakeGloat(s) && !day.nudgeClosed)),
      delay: shown ? 2000 : Math.max(0, 2000 - (Date.now() - opened)),
      onShare: nudgeShare,
      onShown: () => track('gloat_popup_shown'),
      onClosed: (draft) => { day.nudgeClosed = 1; day.nudgeDraft = typeof draft === 'string' ? draft : (day.nudgeDraft || ''); save(); },
    });
  });
}
/** The pop-up's Share: the same share flow as the results button. With text, the link is made through /api/gloat (same link, gloat saved). */
function nudgeShare(text) {
  const t = dayTotal();
  const urlP = text
    ? api('/api/gloat', { day: DAY, playerId: store.playerId, text }).then((r) => { if (r && r.url) { day.shareUrl = r.url; save(); return r.url; } return resolveShareUrl(); }).catch(() => resolveShareUrl())
    : resolveShareUrl();
  track('gloat_popup_share', { with_gloat: !!text, score: t });
  return share(urlP.then((u) => shareText(u)), { copiedToast: 'Copied! Your friend will see your animation on loss' }).then((kind) => {
    logSharePress(kind || 'failed');
    if (kind === 'copied' || kind === 'shared' || kind === 'manual') arcMarkPending();
    return kind;
  });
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
/** KYTHEROS #26 · 330/600, then one tier emoji per question (💎💠🥇🥈🥉💥), then the link. */
function shareText(url = SITE) {
  return [`KYTHEROS #${DAY} · ${dayTotal()}/${MAX_TOTAL}`, day.results.map((r) => tierEmoji(sc(r).tier)).join(''), url].join('\n');
}
const fallbackShareUrl = () => SITE + '/r/share';
let shareUrlP = null;
/** The short /s/ link for today's result. Created once when the results screen opens (so a Share tap never waits on the network). */
function resolveShareUrl() {
  if (RANGE) return Promise.resolve(SITE + '/preview');
  if (day.shareUrl) return Promise.resolve(day.shareUrl);
  if (!shareUrlP) {
    shareUrlP = (async () => {
      try {
        const t = dayTotal();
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
  if (!s) return RANGE ? '<span class="muted">Counting preview runs…</span>' : '<span class="muted">Counting today\'s players…</span>';
  if (s.error) return '<span class="muted">Couldn\'t reach the leaderboard. Your score is saved.</span>';
  if (!s.total) return 'You\'re the <b>first</b> player today!';
  const place = `<small><b>#${fmt(s.place)}</b> of ${fmt(s.total)} ${RANGE ? 'in the preview' : 'today'}</small>`;
  const local = s.area && Number.isInteger(s.areaPlace) && s.areaTotal ? `<small class="arearank"><b>#${fmt(s.areaPlace)}</b> in ${esc(s.area)} today</small>` : '';
  if (!s.enough) return `🏁 You're one of the first players ${RANGE ? 'in the preview' : 'today'}${place}${local}`;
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
  return `<div class="curve" role="img" aria-label="${RANGE ? 'Preview scores' : "Today's scores"}${Number.isInteger(mine) ? `, with your ${mine}` : ''}"><svg viewBox="0 0 ${W} ${H}">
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
  if (st.unlocked) { insertTabs(ARC ? 'archive' : 'today'); if (st.toast) { showUnlockToast(); /* archive_unlocked is sent by the Worker when the unlock is saved */ } }
  arcRefreshLine();
}
async function archiveList() {
  track('archive_list_viewed');
  stage.hidden = true; qb.hidden = true; $('#sub').textContent = 'Archive';
  card.innerHTML = '<p class="muted" style="text-align:center">Loading the archive…</p>';
  try {
    const r = await api('/api/archive/days');
    card.innerHTML = archiveListHtml(r.days, r.max);
  } catch (e) { card.innerHTML = '<p class="qtext">Couldn\'t load the archive. Check your connection and refresh.</p>'; }
}
function renderArchiveResults(rank) {
  const t = dayTotal();
  const ok = rank && !rank.error && rank.total != null;
  const top = ok && rank.enough && rank.betterThan > 0 ? Math.max(1, 100 - rank.betterThan) : 0;
  const curve = ok && rank.total && rank.counts ? curveHtml(rank.counts, t, rank.average, top ? `You'd be top ${top}%` : 'You') : '';
  card.innerHTML = archiveResultsHtml({ day: DAY, date: puzzle && puzzle.date, total: t, max: MAX_TOTAL, stats: ok ? rank : null, curve });
  if (rank && rank.error) card.querySelector('.cmp').innerHTML = '<span class="muted">Couldn\'t reach that day\'s stats. Your score is saved.</span>';
  loadPartnerRail();
}

function renderResults(rank) {
  if (ARC && ARC.mode === 'play') return renderArchiveResults(rank);
  const t = dayTotal();
  if (FAST_FORWARD) {
    card.innerHTML = `
    <div class="res">
      <div class="restitle">ALL DONE</div>
      <div class="big"><b id="bigt">${t}</b><span>/ ${MAX_TOTAL}</span></div>
      <button class="go" id="replay">PLAY AGAIN ▸</button>
    </div>`;
    $('#replay').onclick = () => location.reload();
    return;
  }
  const curve = rank && !rank.error && rank.total && rank.counts ? curveHtml(rank.counts, t, rank.average, youLabel(rank)) : '';
  card.innerHTML = `
  <div class="res">
    <div class="restitle">ALL DONE</div>
    <div class="big"><b id="bigt">${t}</b><span>/ ${MAX_TOTAL}</span></div>
    <div class="place cmp">${compareHtml(rank)}</div>
    ${curve}
    <button class="go" id="share">SHARE</button>${arcShareLine()}
    <button class="go cal-btn" id="cal-open">Add to calendar</button>
    <div class="next">Next questions in <b id="cd">--:--:--</b></div>
  </div>`;
  const sfx = shareFx($('#share'), { theme: 'kytheros', copiedLabel: 'COPIED!', sharedLabel: 'SHARED!' });
  // The clipboard call starts synchronously inside the tap (no await before it) so iOS Safari keeps the user gesture.
  $('#share').onclick = () => {
    const textP = day.shareUrl ? Promise.resolve(shareText(day.shareUrl)) : resolveShareUrl().then((u) => shareText(u));
    share(textP).then((kind) => { if (kind === 'copied' || kind === 'shared') sfx.done(kind); logSharePress(kind || 'failed');
      /* share_clicked is sent by the Worker (/api/share/press) */ if (!RANGE && (kind === 'copied' || kind === 'shared' || kind === 'manual')) arcMarkPending(); });
  };
  $('#cal-open').onclick = openCalendar;
  if (day.done && puzzle) resolveShareUrl(); // prefetch the short link
  loadPartnerRail(); // partner games: fetched only once the results are on screen
  tick();
  syncGloatReopen();
}

/** Copy the share text. Order: ClipboardItem with a pending blob (keeps the tap's user activation on iOS Safari while the link
 *  resolves) -> clipboard.writeText -> hidden-textarea execCommand -> share sheet -> a visible box to copy by hand.
 *  Returns 'copied' | 'shared' | 'manual' | 'failed'. */
async function share(textP, opts = {}) {
  const copiedToast = opts.copiedToast || 'Copied! Paste it anywhere.';
  textP = Promise.resolve(textP);
  if (window.ClipboardItem && navigator.clipboard && navigator.clipboard.write) {
    try {
      await navigator.clipboard.write([new ClipboardItem({ 'text/plain': textP.then((t) => new Blob([t], { type: 'text/plain' })) })]);
      toast(copiedToast); return 'copied';
    } catch {}
  }
  let text = '';
  try { text = await textP; } catch {}
  if (!text) { toast('Couldn\'t make your share text. Try again.'); return 'failed'; }
  try { await navigator.clipboard.writeText(text); toast(copiedToast); return 'copied'; } catch {}
  if (copyViaTextarea(text)) { toast(copiedToast); return 'copied'; }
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
    if (!PREVIEW) fetch('/api/share/press', { method: 'POST', keepalive: true, headers: { 'content-type': 'application/json' }, body: JSON.stringify({ day: DAY, code, outcome, mode: ARC ? 'archive' : 'daily', score: dayTotal() }) }).catch(() => {});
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
  if (PREVIEW && !/^\/api\/(puzzle|guess)\b/.test(path) && !(RANGE && path.startsWith('/api/stats?'))) throw new Error('preview');
  if (RANGE) path = path.replace('/api/', '/api/range-preview/');
  if (FAST_FORWARD) path = path.replace('/api/', '/api/fast-forward/');
  const headers = { ...(body ? { 'content-type': 'application/json' } : {}), ...(PREVIEW?.token ? { 'x-preview-token': PREVIEW.token } : {}) };
  const r = await fetch(path, { ...(body ? { method: 'POST', body: JSON.stringify(body) } : {}), headers, ...(RANGE ? { credentials: 'omit' } : {}) });
  if (!r.ok) throw new Error(`${r.status}`);
  return r.json();
}

// ---------- boot ----------
async function boot() {
  armGloatPrefetch();
  const d = new Date(dateForPuzzle(DAY) + 'T12:00:00Z'); $('#sub').textContent = ARC ? `Archive · Daily #${DAY}` : `Daily #${DAY} · ${d.toLocaleDateString('en-US', { month: 'short', day: 'numeric', timeZone: 'UTC' })}`;
  if (PREVIEW && !RANGE) $('#sub').textContent = `${FAST_FORWARD ? 'FAST-FORWARD' : 'PREVIEW'} · Daily #${DAY}`;
  updateScale(false);
  try { puzzle = await api(`/api/puzzle?day=${DAY}`); }
  catch { card.innerHTML = `<p class="qtext">Couldn't load ${FAST_FORWARD ? 'the next puzzle' : "today's questions"}. Check your connection and refresh.</p>`; return; }
  updateScale();
  if (day.done) {
    renderResults(day.rank || null);
    if (RANGE) loadRangeRank();
    else if (!day.rank || day.rank.error) finish();
    else { api(`/api/today?day=${DAY}&score=${dayTotal()}&playerId=${encodeURIComponent(store.playerId || '')}`).then(r => { day.rank = pickStats(r); save(); renderResults(day.rank); }).catch(() => {}); gloatFlow(false); }
  } else if (day.results.length === QUESTIONS_PER_DAY) finish();
  else if (day.results.length) { renderReveal(day.results.length - 1, false); showScore(day.results[day.results.length - 1], false); }
  else renderQuestion();
}

// Social-card mode (used by scripts/gen-og.mjs): a static showcase score.
function og() {
  document.body.classList.add('og');
  card.innerHTML = `<div class="ogtag">How close can you get<br/><b>without going over?</b></div><div class="ogsub">6 number questions a day</div><div class="ogurl">kytheros.app</div>`;
  showScore({ points: 96, guess: 96, answer: 100 }, false);
}
if (!OG && !PREVIEW) {
  const a = store.attribution || {};
  initAnalytics({ page: ARC ? 'archive' : 'game', player_id: store.playerId, first_source: a.source, first_referrer: a.referrer, first_share_code: a.shareCode });
}
if (OG) og();
else if (PAIR_PREVIEW) {
  stage.hidden = true;
  $('.foot').hidden = true;
  $('#sub').textContent = `Preview · Daily #${DAY} · Dec. 1`;
  document.title = 'Kytheros · Two-question preview';
  import('./pair-preview.js').then(({ startPairPreview }) => {
    startPairPreview({ card, stage, help: $('#helpdlg .dlg'), esc, showStage });
  });
}
else {
  if (ARC && ARC.mode === 'list') archiveList(); else boot();
  if (!ARC) scheduleRollover();
  if (!PREVIEW) { if (arcState.unlocked) insertTabs(ARC ? 'archive' : 'today'); archiveInit(); } // cached unlock shows the tabs at once (no layout jump)
}
addEventListener('resize', () => updateScale(false));
// Outbound links: sister-game promos and question sources.
document.addEventListener('click', (e) => {
  const a = e.target.closest && e.target.closest('a[href]'); if (!a) return;
  const href = a.getAttribute('href') || '';
  const game = /paxle\.kytheros\.app/.test(href) ? 'paxle' : /nudge\.kytheros\.app/.test(href) ? 'nudge' : /speedometer\.kytheros\.app/.test(href) ? 'speedometer' : '';
  if (game) track('promo_clicked', { target: game, where: a.closest('dialog') ? 'help' : 'footer' });
  else if (a.classList.contains('src')) track('source_clicked', { day: DAY, host: (() => { try { return new URL(href).hostname; } catch { return ''; } })() });
}, true);

// Mobile answer entry: while an answer field in the card has focus (keyboard up), hide the footer
// so only the question, input and the submit button sit above the keyboard; it comes back on blur.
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

// Submit / keyboard close: scroll back to the top so the stage, where the answer animation and the new block
// play, is on screen from the start. The keyboard (iOS especially) closes late and may restore its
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

// Open dialogs with the keyboard up: pin the dialog to the visible area (visualViewport, which iOS shrinks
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

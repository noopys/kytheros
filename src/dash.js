// Daily Dash UI (added 2026-11-20): the gold "DAILY DASH / click me" sign beside the ? block, the enroll dialog
// (How-to-play style), and the /dash answer page. Server side: worker/dash.js.
import { track as ph } from './analytics.js';
import './dash.css';
import { qToggleHead, bindQToggle } from './qtoggle.js';

export const isDashPath = () => /^\/(dash|d\/[A-Za-z0-9_-]{20,64})\/?$/.test(location.pathname);
const linkToken = () => (location.pathname.match(/^\/d\/([A-Za-z0-9_-]{20,64})\/?$/) || [])[1] || null;
/** Remember who this device is (personal-link token from enroll / answer / a /d/<token> visit). */
const keepWho = (store, j, phone) => { if (j && j.token) { store.dash = { ...(store.dash || {}), token: j.token, name: j.name || store.dash?.name, last4: j.last4 || (phone ? String(phone).slice(-4) : store.dash?.last4), phone: phone || store.dash?.phone }; } };

const ENROLL_HTML = `
<dialog id="dashdlg" aria-labelledby="dash-h">
  <div class="dlg" id="dash-enroll">
    <h2 id="dash-h">DAILY DASH</h2>
    <p class="lead">For more fun enroll in the daily dash. Every day at a random time everyone on Kytheros gets a hard question that is <b>unlikely to be found on the internet</b>. Feel free to try to search, no holds barred. Be the first to open the site and answer it to win Kytheros gold.</p>
    <p class="hours">Sent between 9 AM and 9 PM PT</p>
    <form id="dash-form" autocomplete="on" novalidate>
      <label class="flab" for="dash-phone">Phone number</label>
      <div class="finbox"><input id="dash-phone" name="tel" type="tel" inputmode="tel" autocomplete="tel-national" placeholder="(555) 555-0100" maxlength="20" required /></div>
      <p class="helper" id="dash-phone-help">We will only ever text you for the Daily Dash</p>
      <label class="flab" for="dash-name">Display name</label>
      <div class="finbox"><input id="dash-name" name="nickname" type="text" autocomplete="nickname" placeholder="Your name" maxlength="20" required /></div>
      <p class="helper" id="dash-name-help">Shown to others when you win</p>
      <button class="go" type="submit" id="dash-go">ENROLL</button>
      <p class="legal">Msg &amp; data rates may apply. Reply STOP to opt out.<br><a href="/terms" target="_blank" rel="noopener">Terms</a> · <a href="/privacy" target="_blank" rel="noopener">Privacy</a></p>
    </form>
  </div>
  <div class="dlg confirm" id="dash-done" hidden>
    <h2>YOU'RE IN!</h2>
    <div class="star" aria-hidden="true">★</div>
    <p>Watch for a text.</p>
    <form method="dialog"><button class="go">BACK TO THE GAME</button></form>
  </div>
</dialog>`;

const PHONE_HELP = 'We will only ever text you for the Daily Dash', NAME_HELP = 'Shown to others when you win';
const fmtPhone = (v) => { let d = String(v || '').replace(/\D/g, ''); if (d.length === 11 && d[0] === '1') d = d.slice(1); return d.length === 10 ? `(${d.slice(0, 3)}) ${d.slice(3, 6)}-${d.slice(6)}` : v; };
const validPhone = (v) => { let d = String(v || '').replace(/\D/g, ''); if (d.length === 11 && d[0] === '1') d = d.slice(1); return /^[2-9]\d{2}[2-9]\d{6}$/.test(d); };

/** Private funnel stat. Fire-and-forget; never awaited, never shown. Mirrored to PostHog as dash_<step>. */
const PH_DASH = { impression: 'dash_sign_seen', click: 'dash_clicked', open: 'dash_enroll_opened', submit: 'dash_enroll_submitted', enrolled: 'dash_enrolled' };
function track(ctx, event, src) {
  if (PH_DASH[event]) ph(PH_DASH[event], { src: src || '' });
  try {
    const playerId = ctx.store && ctx.store.playerId;
    if (!playerId) return;
    fetch('/api/dash/event', { method: 'POST', keepalive: true, headers: { 'content-type': 'application/json' }, body: JSON.stringify({ event, playerId, src: src || '' }) }).catch(() => {});
  } catch {}
}

/** Shared by the game and /dash. ctx = { $, esc, api, toast, store, save, onEnrolled } */
export function enrollDialog(ctx) {
  const { $, store, save } = ctx;
  let src = '';
  if (!$('#dashdlg')) document.body.insertAdjacentHTML('beforeend', ENROLL_HTML);
  const dlg = $('#dashdlg'), form = $('#dash-form'), phone = $('#dash-phone'), name = $('#dash-name');
  const ph = $('#dash-phone-help'), nh = $('#dash-name-help');
  const err = (el, help, msg) => { el.textContent = msg; el.classList.add('err'); help === 'p' ? phone.focus() : name.focus(); };
  const reset = () => { ph.textContent = PHONE_HELP; nh.textContent = NAME_HELP; ph.classList.remove('err'); nh.classList.remove('err'); };
  dlg.addEventListener('click', (e) => { if (e.target === dlg) dlg.close(); }); // tap outside to close
  phone.addEventListener('blur', () => { if (validPhone(phone.value)) phone.value = fmtPhone(phone.value); });
  form.onsubmit = async (e) => {
    e.preventDefault(); reset();
    if (!validPhone(phone.value)) return err(ph, 'p', 'Enter a 10-digit US mobile number');
    const n = name.value.trim();
    if (!n) return err(nh, 'n', 'Pick a display name');
    track(ctx, 'submit', src);
    const btn = $('#dash-go'); btn.disabled = true;
    try {
      const r = await fetch('/api/dash/enroll', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ phone: phone.value, name: n, consent: true }) });
      const j = await r.json().catch(() => ({}));
      if (!r.ok) { j.field === 'name' ? err(nh, 'n', j.error) : err(ph, 'p', j.error || 'Something went wrong. Try again.'); return; }
      store.dash = { ...(store.dash || {}), phone: phone.value.replace(/\D/g, '').slice(-10), name: j.name, at: Date.now() }; keepWho(store, j, store.dash.phone); save();
      $('#dash-enroll').hidden = true; $('#dash-done').hidden = false;
      track(ctx, 'enrolled', src);
      ctx.onEnrolled && ctx.onEnrolled();
    } catch { err(ph, 'p', 'Network hiccup. Try again.'); }
    finally { btn.disabled = false; }
  };
  return {
    open(from) {
      src = from || ''; track(ctx, 'open', src);
      reset(); $('#dash-enroll').hidden = false; $('#dash-done').hidden = true;
      document.querySelector('#helpdlg')?.close?.();
      // phones: open on the dialog itself (title + instructions from the top), not straight into the phone field
      const h = $('#dash-h'); h.tabIndex = -1; h.toggleAttribute('autofocus', matchMedia('(pointer: coarse)').matches);
      dlg.showModal(); dlg.scrollTop = 0;
    },
  };
}

/** Compact Daily Dash sign-up for result screens (game results, /dash results). Hidden once enrolled.
 *  Opens the same enroll dialog (same fields, same consent text). */
export function dashPromo(ctx, container, src = '') {
  if (!container || (ctx.store.dash && (ctx.store.dash.phone || ctx.store.dash.token))) return;
  const box = document.createElement('div'); box.className = 'dashpromo';
  box.innerHTML = `<div class="dashpromo-t"><b>DAILY DASH</b> One hard question a day by text. First right answer wins Kytheros gold.</div>
    <button type="button" class="dashpromo-go">SIGN ME UP</button>`;
  container.appendChild(box);
  const dlg = enrollDialog({ ...ctx, onEnrolled: () => { box.innerHTML = '<div class="dashpromo-t"><b>YOU\'RE IN!</b> Watch for a text.</div>'; ctx.onEnrolled && ctx.onEnrolled(); } });
  box.querySelector('button').onclick = () => { track(ctx, 'click', src); dlg.open(src); };
}

/** The gold "DAILY DASH / click me" sign. One fixed spot for every screen size: the top-left corner of the stage
 *  (outside the scaled tower), so it never moves while blocks stack or the answer animation plays. Hidden with the
 *  ? block (finished tower). */
export function dashSign(ctx, stage, qb) {
  const dlg = enrollDialog(ctx);
  const btn = document.createElement('button');
  btn.type = 'button'; btn.className = 'dashsign'; btn.setAttribute('aria-label', 'Daily Dash: click me to enroll');
  btn.innerHTML = '<span class="dashsign-title">DAILY<br>DASH</span><span class="dashsign-cta">click me</span>';
  btn.onclick = () => { track(ctx, 'click', 'sign'); dlg.open('sign'); };
  stage.appendChild(btn);
  let seen = false;
  return function sync() {
    btn.hidden = qb.hidden;
    if (!btn.hidden && !seen) { seen = true; track(ctx, 'impression', 'sign'); }
  };
}

// ---------- /dash page ----------
/** ctx = { $, esc, api, toast, store, save, card, qb, stage, fmt, setSub, updateScale } */
export async function dashPage(ctx) {
  const { $, esc, store, save, card, qb, stage, fmt } = ctx;
  document.title = 'Daily Dash · Kytheros';
  store.dash = store.dash || {}; store.dash.tries = store.dash.tries || {};
  // personal link: kytheros.app/d/<token> identifies an enrolled player on this device, then tidies the URL to /dash
  const lt = linkToken();
  if (lt) {
    try {
      const r = await fetch('/api/dash/me?t=' + encodeURIComponent(lt)); const j = await r.json().catch(() => ({}));
      if (r.ok && j.name) { store.dash = { ...store.dash, token: lt, name: j.name, last4: j.last4 }; save(); }
      else setTimeout(() => ctx.toast("That personal link isn't valid anymore"), 400);
    } catch {}
    history.replaceState(null, '', '/dash');
  }
  const dlg = enrollDialog({ ...ctx, onEnrolled: () => render() });
  let D = null, showAnswer = false;
  const unit = () => D && D.unit ? `<span class="unit">${esc(D.unit)}</span>` : '';
  const head = `<div class="qhead"><span class="qpill">DASH</span> first correct answer wins</div>`;
  const star = (on) => {
    stage.querySelector('.dashwin-star')?.remove();
    qb.hidden = !!on; ctx.dashHideQ = !!on;
    if (on) { const s = document.createElement('div'); s.className = 'dashwin-star'; s.textContent = '★'; s.setAttribute('aria-hidden', 'true'); stage.appendChild(s); }
  };
  const goGame = `<button class="go" type="button" id="dash-play">PLAY KYTHEROS ▸</button>`;
  const bindPlay = () => { const b = $('#dash-play'); if (b) b.onclick = () => { location.href = '/'; }; };
  const enrolledLine = () => (store.dash.token || store.dash.phone) ? `<p class="winnote">You're enrolled as <b>${esc(store.dash.name || '')}</b> (•••-${esc(String(store.dash.last4 || store.dash.phone || '').slice(-4))}).</p>` : '';

  const sourceEl = (source) => {
    if (!source) return '';
    if (/^https?:\/\//i.test(source)) return `<a class="src" href="${esc(source)}" target="_blank" rel="noopener">Source ↗</a>`;
    return `<div class="src src-text">${esc(source)}</div>`;
  };
  /** Multi-line Dash explanation (e.g. a numbered chain) must be fully visible, not a single wrapped line. */
  const formatReveal = (text) => {
    const lines = String(text || '').split(/\n/).map((s) => s.trim()).filter(Boolean);
    if (!lines.length) return '';
    const numbered = lines.filter((l) => /^\d+\.\s/.test(l)).length >= 2;
    if (numbered) {
      return `<ol class="dashreveal">${lines.map((l) => `<li>${esc(l.replace(/^\d+\.\s*/, ''))}</li>`).join('')}</ol>`;
    }
    if (lines.length > 1) return `<div class="dashreveal">${lines.map((l) => esc(l)).join('<br>')}</div>`;
    return `<div class="dashreveal">${esc(lines[0])}</div>`;
  };

  const compare = (mine, answer) => `<div class="wincmp">${mine != null ? `<div><span class="k">YOUR ANSWER</span><b>${fmt(mine)}</b></div>` : ''}<div><span class="k">${D && D.range ? 'ANSWER' : 'EXACT ANSWER'}</span><b>${answer != null ? fmt(answer) : '?'}</b></div></div>`;
  function answerReveal(answer, source, winner, reveal) {
    const text = reveal != null ? reveal : (D && D.reveal) || '';
    return `<div class="reveal"><div class="ans"><span class="k">ANSWER</span><b>${fmt(answer)}</b>${D.unit ? ' ' + esc(D.unit) : ''}</div>
      ${D.range ? `<div class="you small">Accepted ${fmt(D.range.min)}–${fmt(D.range.max)}</div>` : ''}
      ${formatReveal(text)}
      ${winner ? `<div class="you">Won by <b class="good">${esc(winner.name)}</b> in ${esc(winner.elapsed)}</div>` : ''}
      ${sourceEl(source)}</div>`;
  }

  function render() {
    try { stopWin?.(); } catch {} stopWin = null; stage.querySelector('.dashwin-host')?.remove();
    star(false);
    if (!D || D.state === 'none') {
      ctx.setSub('Daily Dash');
      card.innerHTML = `${head}<p class="qtext">No dash yet today — watch for a text.</p>
        ${(store.dash.token || store.dash.phone) ? enrolledLine() + goGame : `<p class="winnote">Not enrolled yet? It's free.</p><button class="go" type="button" id="dash-en">ENROLL IN THE DASH</button>`}`;
      const en = $('#dash-en'); if (en) en.onclick = () => dlg.open('dashpage');
      bindPlay(); return ctx.updateScale(false);
    }
    const mine = store.dash.tries[D.id];
    if (mine && mine.result === 'won') return renderWon(mine);
    // the API never says the dash was won (no spoilers before answering): a late result comes from this device's own answer
    const lateMine = mine && (['late', 'taken', 'closed'].includes(mine.result) || (mine.result === 'already' && mine.late));
    if (lateMine && D.state !== 'won') D = { ...D, state: 'won', answer: mine.answer, range: mine.range || null, reveal: mine.reveal || '', source: mine.source, winner: mine.winner || null };
    const done = () => { bindPlay(); return ctx.updateScale(false); };
    if (D.state === 'won' && mine) {
      ctx.setSub('Daily Dash · gold is taken');
      const w = D.winner ? esc(D.winner.name) : 'someone faster';
      const beaten = `You didn't win, you were beaten by <b>${w}</b>.`;
      let msg = '';
      if (mine) {
        const said = Number.isFinite(mine.guess) ? ` You said ${fmt(mine.guess)}.` : '';
        const right = mine.result === 'taken' || (mine.result === 'late' && mine.correct) || (mine.result === 'already' && mine.guess === D.answer && Number.isFinite(mine.guess));
        if (mine.result === 'already' && !Number.isFinite(mine.guess)) msg = `You already answered today's Dash. ${beaten}`;
        else msg = right ? `<span class="good">You got it right!</span>${said} ${beaten}` : `<span class="bad">Not quite.</span>${said} ${beaten}`;
      }
      const right2 = mine && /good/.test(msg);
      card.innerHTML = `<div class="dashcard dashres">
        ${mine && Number.isFinite(mine.guess) ? `<div class="verdict ${right2 ? 'good' : 'bad'}">${right2 ? '✓ RIGHT!' : '✗ NOT QUITE'}</div>` : `<div class="verdict">GOLD IS TAKEN</div>`}
        ${msg ? `<p class="dashmsg dashlate">${msg}</p>` : `<p class="dashmsg dashlate">Won by <b>${w}</b>${D.winner ? ` in ${esc(D.winner.elapsed)}` : ''}.</p>`}
        ${compare(mine && Number.isFinite(mine.guess) ? mine.guess : null, D.answer)}
        ${answerReveal(D.answer, D.source, D.winner, (D && D.reveal) || (mine && mine.reveal) || '')}
        ${goGame}
        <details class="dashmore"><summary>Question</summary>
          <p class="qtext small">${esc(D.question)}</p>
        </details></div>`;
      if (!store.dash.token && !store.dash.phone) dashPromo({ ...ctx, onEnrolled: () => render() }, card.querySelector('.dashres'), 'dashpage');
      return done();
    }
    // open
    if (D.state === 'open') ctx.setSub('Daily Dash · first correct answer wins');
    if (mine && D.state === 'open') {
      const shown = { ...D, range: mine.range || D.range || null };
      const prevD = D; D = shown;
      const body = `${qToggleHead('<span class="qpill">DASH</span>', ' first correct answer wins')}<p class="qtext small" id="qbody" hidden>${esc(prevD.question)}</p>
        <p class="qtext dashmsg">${mine.result === 'wrong' ? "That's not it. One shot per Dash." : "You've already answered today's Dash."}</p>
        ${(mine.answer != null || mine.reveal) ? answerReveal(mine.answer, mine.source, mine.winner, mine.reveal || '') : ''}
        <p class="winnote">Watch for tomorrow's text.</p>${goGame}`;
      D = prevD;
      card.innerHTML = body;
      bindQToggle(card);
      return done();
    }
    const late = false; // pre-answer screen is identical whether or not someone already won
    const known = !!store.dash.token; // personal link -> no phone typing; plain /dash -> new players sign up + play here
    card.innerHTML = `${head}${late ? `<p class="winnote dashlatenote">The gold is taken${D.winner ? ` (won by <b>${esc(D.winner.name)}</b> in ${esc(D.winner.elapsed)})` : ''}, but you can still answer and see if you were right.</p>` : ''}<p class="qtext">${esc(D.question)}</p>
      <form class="guess" id="gform" autocomplete="off" novalidate>
        <label class="inbox"><span class="hash" aria-hidden="true">#</span>
          <input id="gin" inputmode="numeric" enterkeyhint="go" aria-label="Your answer${D.unit ? ' in ' + esc(D.unit) : ''}" placeholder="0" maxlength="19" />${unit()}</label>
        <div class="steps"><button type="button" class="step" data-d="1" aria-label="Increase">▲</button><button type="button" class="step" data-d="-1" aria-label="Decrease">▼</button></div>
        ${known ? '' : `<div class="dashwho" id="dash-ph">
          <div class="finbox"><input id="dash-tel" type="tel" inputmode="tel" autocomplete="tel-national" placeholder="Phone number" aria-label="Phone number" maxlength="20" /></div>
          <div class="finbox"><input id="dash-nm" type="text" autocomplete="nickname" placeholder="Display name" aria-label="Display name" maxlength="20" /></div>
          <p class="helper dashwho-err" id="dash-who-err" role="alert" hidden></p>
          <p class="dashlegal">Playing enrolls you in the Daily Dash: one text a day (9 AM–9 PM PT) with a new question. Msg &amp; data rates may apply. Reply STOP to opt out.</p>
        </div>`}
        <button class="go stack" id="gobtn" type="submit"><span aria-hidden="true">✦</span> ${late ? 'CHECK IT' : 'GO FOR GOLD'} <span aria-hidden="true">✦</span></button>
        ${known ? `<p class="asline">Answering as <b>${esc(store.dash.name || '')}</b> · •••-${esc(String(store.dash.last4 || '').slice(-4))} · <button type="button" class="linkbtn" id="dash-chg">not you?</button></p>` : `<p class="asline">One shot. Already enrolled? Use the personal link in your texts.</p>`}
        ${late ? `<p class="asline"><button type="button" class="linkbtn" id="dash-show">Just show me the answer</button></p>` : ''}
      </form>`;
    const sh = $('#dash-show'); if (sh) sh.onclick = () => { showAnswer = true; render(); };
    const inp = $('#gin'), tel = $('#dash-tel'), nm = $('#dash-nm'), werr = $('#dash-who-err');
    const val = () => Number((inp.value || '').replace(/\D/g, '') || NaN);
    inp.addEventListener('input', () => { const d = inp.value.replace(/\D/g, '').replace(/^0+(?=\d)/, '').slice(0, 15); inp.value = d ? fmt(Number(d)) : ''; });
    card.querySelectorAll('.step').forEach(b => b.onclick = () => { const v = Number.isFinite(val()) ? val() : 0; inp.value = fmt(Math.max(0, v + Number(b.dataset.d))); });
    if (tel) tel.addEventListener('blur', () => { if (validPhone(tel.value)) tel.value = fmtPhone(tel.value); });
    const chg = $('#dash-chg'); if (chg) chg.onclick = () => { const t = store.dash.tries; store.dash = { tries: t }; save(); render(); };
    const shake = (el) => el.animate([{ transform: 'translateX(0)' }, { transform: 'translateX(-6px)' }, { transform: 'translateX(6px)' }, { transform: 'translateX(0)' }], { duration: 240 });
    const whoErr = (msg, el) => { werr.textContent = msg; werr.hidden = false; if (el) { shake(el.closest('.finbox')); el.focus(); } };
    $('#gform').onsubmit = async (e) => {
      e.preventDefault();
      const g = val(); if (!Number.isFinite(g)) { shake(inp.closest('.inbox')); inp.focus(); return; }
      if (!known) {
        werr.hidden = true;
        if (!validPhone(tel.value)) return whoErr('Enter a 10-digit US mobile number', tel);
        if (!nm.value.trim()) return whoErr('Pick a display name', nm);
      }
      ctx.showStage?.(); // close the keyboard and bring the stage (trophy / result) back on screen
      const btn = $('#gobtn'); btn.disabled = true;
      const phone10 = known ? null : tel.value.replace(/\D/g, '').slice(-10);
      try {
        const body = known ? { token: store.dash.token, answer: g, deviceId: store.playerId } : { phone: tel.value, name: nm.value.trim(), consent: true, answer: g, deviceId: store.playerId };
        const r = await fetch('/api/dash/answer', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(body) });
        const j = await r.json().catch(() => ({}));
        if (j.result === 'use_link') { btn.disabled = false; return whoErr(j.error || 'That number is already enrolled. Open your personal link from your texts.', tel); }
        if (j.result === 'bad_link') { const t = store.dash.tries; store.dash = { tries: t }; save(); ctx.toast("That personal link isn't valid anymore"); return render(); }
        if (j.field === 'name' || j.field === 'phone') { btn.disabled = false; return whoErr(j.error, j.field === 'name' ? nm : tel); }
        if (j.result === 'none') { D = { state: 'none' }; return render(); }
        if (!j.result) { ctx.toast(j.error || 'Network hiccup. Try again.'); btn.disabled = false; return; }
        keepWho(store, j, phone10);
        ph('dash_answered', { result: j.result, correct: j.correct === true, late: !!j.late, new_enrollment: !known });
        if (j.result === 'won') { store.dash.name = j.name || store.dash.name; }
        store.dash.tries[D.id] = { result: j.result, late: !!j.late, guess: j.result === 'already' ? undefined : g, elapsed: j.elapsed, correct: j.correct === true, answer: j.answer, range: j.range || null, reveal: j.reveal || '', source: j.source, winner: j.winner || null, at: Date.now() }; save();
        if (j.result === 'won') return renderWon(store.dash.tries[D.id], { burst: true });
        if (j.result === 'taken' || j.result === 'closed' || j.result === 'late' || (j.result === 'already' && j.late)) {
          D = { ...D, state: 'won', answer: j.answer, range: j.range || null, reveal: j.reveal || '', source: j.source, winner: j.winner || D.winner }; return render(); }
        render();
      } catch { ctx.toast('Network hiccup. Try again.'); btn.disabled = false; }
    };
    if (matchMedia('(pointer:fine)').matches) (known ? inp : inp).focus();
    ctx.updateScale(false);
  }

  let stopWin = null;
  function renderWon(mine, { burst = false } = {}) {
    ctx.setSub('Daily Dash · you won');
    star(true);
    const answer = mine.answer ?? (D && D.answer);
    const reveal = mine.reveal || (D && D.reveal) || '';
    card.innerHTML = `<div class="res dashcard dashwincard">
      <div class="wintitle">YOU WON<b>KYTHEROS GOLD</b></div>
      ${compare(Number.isFinite(mine.guess) ? mine.guess : null, answer)}
      ${formatReveal(reveal)}
      ${sourceEl(mine.source || (D && D.source) || '')}
      <p class="winnote">You answered in ${esc(mine.elapsed || '')}. Your name is on today's Dash.</p>
      <button class="go" type="button" id="dash-share">SHARE MY WIN ▸</button>
      ${goGame}</div>`;
    const sh = $('#dash-share');
    sh.onclick = async () => {
      const text = `I won Kytheros gold in today's Daily Dash! Think you're faster? ${location.origin}/dash`;
      ph('share_clicked', { mode: 'dash_win' });
      try { if (navigator.share) { await navigator.share({ text }); return; } } catch (e) { if (e && e.name === 'AbortError') return; }
      try { await navigator.clipboard.writeText(text); ctx.toast('Copied! Paste it anywhere.'); } catch { ctx.toast(text); }
    };
    bindPlay(); ctx.updateScale(false);
    // the big moment: voxel trophy drop + confetti (lazy; keeps the ★ if WebGL is missing)
    import('./dash-win.js').then((m) => {
      try { stopWin?.(); } catch {}
      const host = document.createElement('div'); host.className = 'dashwin-host'; stage.appendChild(host);
      const stop = m.celebrate(host, { burst, shakeEl: card.parentElement });
      if (stop) { stage.querySelector('.dashwin-star')?.remove(); stopWin = () => { stop(); host.remove(); }; }
      else host.remove();
    }).catch(() => {});
  }

  card.innerHTML = `${head}<p class="qtext small">Loading today's Dash…</p>`;
  try { D = await ctx.api('/api/dash'); } catch { card.innerHTML = `${head}<p class="qtext">Couldn't load the Dash. Check your connection and refresh.</p>`; return; }
  render();
}

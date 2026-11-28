// Daily Dash (added 2026-11-20): opt-in SMS race. One hard whole-number question a day, released at a random
// daytime moment; the first enrolled phone to answer correctly on /dash wins Kytheros gold.
//
// Tables: migrations/0003_dash.sql. Race safety: dash_winners.dash_id is the PRIMARY KEY, so exactly one
// INSERT OR IGNORE can succeed per dash (D1 serializes writes); every later correct answer sees changes = 0.
//
// Sending: until Twilio toll-free verification is approved, Logan sends texts by hand from /dash/admin.
// Twilio sender + cron auto-send + STOP webhook are wired below but stay inert until these secrets exist:
//   TWILIO_ACCOUNT_SID, TWILIO_AUTH_TOKEN, and TWILIO_FROM (+1… toll-free) or TWILIO_MESSAGING_SERVICE_SID,
//   plus DASH_AUTO_SEND = '1' to let the cron pick a random 9 AM–9 PM PT time and blast the text.
import { zonedParts, zonedDateToMs, ptYmd } from '../src/core.js';
import { adminPage } from './dash-admin.js';
import { readUid, touchVisitor } from './uid.js';

export const DASH_CONSENT = 'For more fun enroll in the daily dash. Every day at a random time everyone on Kytheros gets a hard question that is unlikely to be found on the internet. Feel free to try to search, no holds barred. Be the first to open the site and answer it to win Kytheros gold. Sent between 9 AM and 9 PM PT. We will only ever text you for the Daily Dash. Display name is shown to others when you win. Msg & data rates may apply. Reply STOP to opt out.';
export const SITE = 'https://kytheros.app';
export const DASH_LINK = SITE + '/dash';
export const SMS_INVITE_LINE = 'Want to include your friends? Just respond with their number.';
/** SMS has no bold: map A-Z / a-z / 0-9 to Unicode Mathematical Sans-Serif Bold; everything else stays as is. */
export const smsBold = (t) => String(t).replace(/[A-Za-z0-9]/g, (c) => { const n = c.charCodeAt(0);
  return String.fromCodePoint(n <= 57 ? 0x1D7EC + n - 48 : n <= 90 ? 0x1D5D4 + n - 65 : 0x1D5EE + n - 97); });
export const smsText = (q, link = DASH_LINK) => `Kytheros daily dash. Drop everything if you want a chance at Kytheros gold.\n\n${smsBold(q)}\n\n${link}\n\n${SMS_INVITE_LINE}`;
export const personalLink = (token) => `${SITE}/d/${token}`;
const TOKEN_RE = /^[A-Za-z0-9_-]{20,64}$/;
export const newToken = () => { const b = crypto.getRandomValues(new Uint8Array(18)); return btoa(String.fromCharCode(...b)).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, ''); };
const USE_LINK = "That number is already enrolled. Open your personal Daily Dash link (it's in your texts) to play.";

const SEND_START_H = 9, SEND_END_H = 21; // PT; last random pick is 20:45 so the texts finish before 9 PM
const DEVICE_RE = /^[A-Za-z0-9-]{16,64}$/;
const MAX_ANSWER = 1e15;
const ENROLL_LIMIT_PER_VISITOR_DAY = 5;
const INVITE_LIMIT_PER_VISITOR_DAY = 5;
const INVITE_MAX_AGE_MS = 7 * 86400000;   // a pending invite older than this is never sent
export const inviteText = (name) => `${name || 'A friend'} invited you to the Kytheros Daily Dash: one hard trivia question a day by text (9 AM-9 PM PT). First right answer wins Kytheros gold. Msg & data rates may apply. Reply YES to join the Daily Dash, STOP to opt out.`;

const json = (body, status = 200) => new Response(JSON.stringify(body), {
  status, headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store' },
});
const bad = (msg, status = 400, extra = {}) => json({ error: msg, ...extra }, status);

export function ptDate(ms = Date.now()) {
  return ptYmd(ms);
}

/** US numbers only, normalized to E.164 (+1NXXNXXXXXX). Returns '' if invalid. */
export function normPhone(v) {
  if (typeof v !== 'string' && typeof v !== 'number') return '';
  let d = String(v).replace(/\D/g, '');
  if (d.length === 11 && d[0] === '1') d = d.slice(1);
  return /^[2-9]\d{2}[2-9]\d{6}$/.test(d) ? '+1' + d : '';
}
export function cleanName(v) {
  if (typeof v !== 'string') return '';
  const t = v.normalize('NFKC').replace(/[\u0000-\u001f\u007f<>]/g, '').replace(/\s+/g, ' ').trim();
  if (t.length < 1 || t.length > 20) return '';
  if (/https?:|www\.|\.(com|net|org|io|app|gg|ly|xyz)\b/i.test(t)) return '';
  return t;
}
export const fmtElapsed = (ms) => {
  const s = Math.max(0, Math.round(ms / 1000));
  const h = Math.floor(s / 3600), m = Math.floor(s / 60) % 60, r = s % 60;
  return h ? `${h}h ${m}m` : m ? `${m}m ${r}s` : `${r}s`;
};

export function keyOk(given, env) {
  const want = env.SOURCES_KEY || '';
  if (!want || typeof given !== 'string' || given.length !== want.length) return false;
  let x = 0; for (let i = 0; i < want.length; i++) x |= given.charCodeAt(i) ^ want.charCodeAt(i);
  return x === 0;
}
const adminKey = (request, url) => request.headers.get('x-dash-key') || url.searchParams.get('key') || '';

async function visitorHash(request, env) {
  const data = new TextEncoder().encode(`${env.SOURCES_KEY || ''}|${request.headers.get('CF-Connecting-IP') || ''}|${request.headers.get('User-Agent') || ''}`);
  return [...new Uint8Array(await crypto.subtle.digest('SHA-256', data))].map(b => b.toString(16).padStart(2, '0')).join('');
}

const todayRow = (env, date = ptDate()) => env.DB.prepare('SELECT * FROM dash_questions WHERE date = ?1').bind(date).first();
const winnerFor = (env, id) => env.DB.prepare('SELECT * FROM dash_winners WHERE dash_id = ?1').bind(id).first();
/** Correct = inside [answer_min, answer_max] when the question has a range, else exactly the answer. */
export const isCorrect = (row, g) => Number.isFinite(row.answer_min) && Number.isFinite(row.answer_max) && row.answer_min != null && row.answer_max != null
  ? g >= row.answer_min && g <= row.answer_max : g === row.answer;
const rangeOf = (row) => row.answer_min != null && row.answer_max != null ? { min: row.answer_min, max: row.answer_max } : null;
/** Whole number from a number or a string like "39,619 m". */
export const parseAnswer = (v) => {
  if (typeof v === 'number') return v;
  if (typeof v !== 'string') return NaN;
  const t = v.replace(/[,\s_]/g, '').replace(/(meters?|metres?|m)$/i, '');
  return /^\d+$/.test(t) ? Number(t) : NaN;
};
const isLive = (row, now = Date.now()) => !!(row && row.released_at && row.released_at <= now);

// ---------- public ----------
async function getDash(env) {
  const date = ptDate(), row = await todayRow(env, date);
  if (!isLive(row)) return json({ state: 'none', date });
  // Never reveal before answering whether (or by whom) today's dash was won, nor the answer: a won dash looks exactly
  // like an open one. Winner + answer come back only in the player's own /api/dash/answer response.
  return json({ state: 'open', id: row.id, date, question: row.question, unit: row.unit, released_at: row.released_at });
}

async function enroll(request, env) {
  let b; try { b = await request.json(); } catch { return bad('invalid JSON'); }
  const phone = normPhone(b && b.phone);
  if (!phone) return bad('Enter a 10-digit US phone number.', 400, { field: 'phone' });
  const name = cleanName(b && b.name);
  if (!name) return bad('Pick a display name (1–20 characters, no links).', 400, { field: 'name' });
  if (b.consent !== true) return bad('consent required');
  const r = await enrollPhone(request, env, phone, name);
  if (r.error) return r.error;
  return json({ ok: true, last4: phone.slice(-4), name, token: r.token });
}

/** New (or previously stopped) phone -> active enrollment with a fresh personal-link token. An ACTIVE phone is never
 *  re-enrolled from the web (that would let anyone who knows a number play as its owner): { error: 409 use_link }. */
async function enrollPhone(request, env, phone, name) {
  const existing = await env.DB.prepare('SELECT status FROM dash_enrollments WHERE phone = ?1').bind(phone).first();
  if (existing && existing.status === 'active') return { error: bad(USE_LINK, 409, { result: 'use_link', field: 'phone' }) };
  const now = Date.now(), vh = await visitorHash(request, env);
  const recent = await env.DB.prepare('SELECT COUNT(*) AS n FROM dash_enrollments WHERE visitor_hash = ?1 AND opted_in_at > ?2 AND phone <> ?3')
    .bind(vh, now - 86400000, phone).first();
  if (recent && recent.n >= ENROLL_LIMIT_PER_VISITOR_DAY) return { error: bad('Too many sign-ups from this device today.', 429) };
  const token = newToken();
  await env.DB.prepare(`INSERT INTO dash_enrollments (phone, name, status, opted_in_at, consent_text, stopped_at, updated_at, visitor_hash, token)
      VALUES (?1, ?2, 'active', ?3, ?4, NULL, ?3, ?5, ?6)
      ON CONFLICT(phone) DO UPDATE SET name = excluded.name, status = 'active', opted_in_at = excluded.opted_in_at,
        consent_text = excluded.consent_text, stopped_at = NULL, updated_at = excluded.updated_at, visitor_hash = excluded.visitor_hash, token = excluded.token`)
    .bind(phone, name, now, DASH_CONSENT, vh, token).run();
  return { token };
}

/** GET /api/dash/me?t=<token> -> { name, last4 } for a personal link. */
async function me(env, url, ctx) {
  const t = url.searchParams.get('t') || '';
  if (!TOKEN_RE.test(t)) return bad('invalid link', 404);
  const e = await env.DB.prepare("SELECT phone, name FROM dash_enrollments WHERE token = ?1 AND status = 'active'").bind(t).first();
  if (!e) return bad('invalid link', 404);
  // click-through: first open per enrollment per PT day + total opens (only a fresh /d/<token> visit calls this)
  if (url.searchParams.get('open') !== '0') {
    const now = Date.now();
    const w = env.DB.prepare(`INSERT INTO dash_link_opens (date, phone, first_at, last_at, opens) VALUES (?1, ?2, ?3, ?3, 1)
        ON CONFLICT(date, phone) DO UPDATE SET last_at = excluded.last_at, opens = opens + 1`).bind(ptDate(now), e.phone, now).run().catch(() => {});
    ctx && ctx.waitUntil ? ctx.waitUntil(w) : await w;
  }
  return json({ name: e.name, last4: e.phone.slice(-4) });
}

async function answer(request, env) {
  let b; try { b = await request.json(); } catch { return bad('invalid JSON'); }
  const now = Date.now();
  const row = await todayRow(env);
  if (!isLive(row)) return bad('No dash yet today.', 409, { result: 'none' });
  const guess = parseAnswer(b && b.answer);
  if (!Number.isSafeInteger(guess) || guess < 0 || guess > MAX_ANSWER) return bad('Answer must be a whole number.', 400, { field: 'answer' });
  const deviceId = typeof b.deviceId === 'string' && DEVICE_RE.test(b.deviceId) ? b.deviceId : '';
  if (!deviceId) return bad('invalid deviceId');
  // who: a personal link token (enrolled players), or a NEW phone + name (signs up and plays in one step)
  let phone, enr, token = null;
  if (b.token) {
    const e = TOKEN_RE.test(String(b.token)) ? await env.DB.prepare("SELECT phone, name FROM dash_enrollments WHERE token = ?1 AND status = 'active'").bind(String(b.token)).first() : null;
    if (!e) return bad("That personal link isn't valid anymore.", 403, { result: 'bad_link' });
    phone = e.phone; enr = { name: e.name };
  } else {
    phone = normPhone(b.phone);
    if (!phone) return bad('Enter your 10-digit US phone number.', 400, { field: 'phone' });
    const name = cleanName(b.name);
    if (!name) return bad('Pick a display name (1–20 characters, no links).', 400, { field: 'name' });
    if (b.consent !== true) return bad('consent required');
    const r = await enrollPhone(request, env, phone, name);
    if (r.error) return r.error;
    token = r.token; enr = { name };
  }
  const who = token ? { token, name: enr.name, last4: phone.slice(-4) } : {};
  const already = await winnerFor(env, row.id);
  const correct = isCorrect(row, guess) ? 1 : 0;
  const info = { answer: row.answer, range: rangeOf(row), reveal: row.reveal || '', source: row.source };
  if (already) {
    // late answer: the gold is gone, but the guess is still recorded (one per phone/device) and checked
    const winner = { name: already.name, elapsed: fmtElapsed(already.elapsed_ms) };
    const lateAtt = await env.DB.prepare('INSERT OR IGNORE INTO dash_attempts (dash_id, phone, device_id, answer, correct, ts) VALUES (?1, ?2, ?3, ?4, ?5, ?6)')
      .bind(row.id, phone, deviceId, guess, correct, now).run();
    if (!lateAtt.meta || lateAtt.meta.changes !== 1) return json({ result: 'already', late: true, ...info, winner, ...who }, 409);
    return json({ result: 'late', correct: !!correct, ...info, winner, ...who });
  }
  const att = await env.DB.prepare('INSERT OR IGNORE INTO dash_attempts (dash_id, phone, device_id, answer, correct, ts) VALUES (?1, ?2, ?3, ?4, ?5, ?6)')
    .bind(row.id, phone, deviceId, guess, correct, now).run();
  if (!att.meta || att.meta.changes !== 1) return json({ result: 'already', ...info, ...who }, 409);
  // After the one shot is used, the player may see the answer and explanation. GET /api/dash still never leaks them.
  if (!correct) return json({ result: 'wrong', ...info, ...who });
  const elapsed = Math.max(0, now - row.released_at);
  const win = await env.DB.prepare('INSERT OR IGNORE INTO dash_winners (dash_id, phone, name, answer, won_at, elapsed_ms) VALUES (?1, ?2, ?3, ?4, ?5, ?6)')
    .bind(row.id, phone, enr.name, guess, now, elapsed).run();
  if (win.meta && win.meta.changes === 1) return json({ result: 'won', name: enr.name, elapsed: fmtElapsed(elapsed), elapsed_ms: elapsed, ...info, ...who });
  const w = await winnerFor(env, row.id);
  return json({ result: 'taken', ...info, winner: w ? { name: w.name, elapsed: fmtElapsed(w.elapsed_ms) } : null, ...who });
}

// ---------- friend invites ----------
const ptHourOk = (now = Date.now()) => { const h = zonedParts(now).h; return h >= SEND_START_H && h < SEND_END_H; };
/** Store invites from an active enrollment `by` (an SMS reply with friends' numbers). Limit: 5/day per inviter.
 *  Numbers that are already enrolled / stopped / invited store nothing new. Returns { added, known, limited }. */
export async function addInvites(env, ctx, phones, { by, name, vh }) {
  const now = Date.now(), out = { added: 0, known: 0, limited: false };
  for (const phone of phones) {
    if (phone === by) continue;
    const recent = await env.DB.prepare('SELECT COUNT(*) AS n FROM dash_invites WHERE (visitor_hash = ?1 OR inviter = ?2) AND invited_at > ?3').bind(vh, by, now - 86400000).first();
    if (recent && recent.n >= INVITE_LIMIT_PER_VISITOR_DAY) { out.limited = true; break; }
    const known = await env.DB.prepare('SELECT 1 FROM dash_enrollments WHERE phone = ?1').bind(phone).first();
    if (known) { out.known++; continue; }
    const ins = await env.DB.prepare(`INSERT OR IGNORE INTO dash_invites (phone, status, inviter, inviter_name, visitor_hash, invited_at, updated_at)
        VALUES (?1, 'invited', ?2, ?3, ?4, ?5, ?5)`).bind(phone, by, name, vh, now).run();
    if (ins.meta && ins.meta.changes === 1) out.added++; else out.known++;
  }
  if (out.added && twilioConfigured(env)) ctx.waitUntil(flushInvites(env).catch(() => {}));
  return out;
}
/** Phone numbers in a free-text SMS reply (US, 10 digits with optional +1 and separators). */
export function phonesIn(text) {
  const out = [];
  for (const m of String(text || '').matchAll(/(?:\+?1[\s.-]?)?\(?\d{3}\)?[\s.-]?\d{3}[\s.-]?\d{4}/g)) { const p = normPhone(m[0]); if (p && !out.includes(p)) out.push(p); }
  return out.slice(0, 10);
}

/** Send each pending invite's ONE text (claimed first, never retried). Inert until Twilio is configured; 9 AM-9 PM PT only. */
export async function flushInvites(env, now = Date.now(), limit = 20) {
  if (!twilioConfigured(env) || !ptHourOk(now)) return 0;
  const list = (await env.DB.prepare("SELECT phone, inviter_name FROM dash_invites WHERE status = 'invited' AND sent_at IS NULL AND invited_at > ?1 ORDER BY invited_at LIMIT ?2")
    .bind(now - INVITE_MAX_AGE_MS, limit).all()).results || [];
  let n = 0;
  for (const inv of list) {
    const claim = await env.DB.prepare("UPDATE dash_invites SET sent_at = ?1, updated_at = ?1 WHERE phone = ?2 AND sent_at IS NULL AND status = 'invited'").bind(Date.now(), inv.phone).run();
    if (!claim.meta || claim.meta.changes !== 1) continue;
    const enrolled = await env.DB.prepare('SELECT 1 FROM dash_enrollments WHERE phone = ?1').bind(inv.phone).first();
    if (enrolled) continue;
    try { if (await sendSms(env, inv.phone, inviteText(inv.inviter_name))) n++; } catch {}
    await new Promise(r => setTimeout(r, 350));
  }
  return n;
}

// ---------- admin (SOURCES_KEY) ----------
const cleanQ = (v, max) => typeof v === 'string' ? v.replace(/[\u0000-\u0009\u000b-\u001f\u007f]/g, '').trim().slice(0, max) : '';
async function inviteStats(env) {
  try {
    const rows = (await env.DB.prepare('SELECT status, COUNT(*) AS n, SUM(CASE WHEN sent_at IS NULL THEN 0 ELSE 1 END) AS sent FROM dash_invites GROUP BY status').all()).results || [];
    const o = { invited: 0, joined: 0, stopped: 0, texted: 0 };
    for (const r of rows) { o[r.status] = r.n; o.texted += r.sent || 0; }
    return o;
  } catch { return null; }
}
async function adminState(env) {
  const date = ptDate();
  const row = await todayRow(env, date);
  const winner = row ? await winnerFor(env, row.id) : null;
  const attempts = row ? await env.DB.prepare('SELECT COUNT(*) AS n, SUM(correct) AS c FROM dash_attempts WHERE dash_id = ?1').bind(row.id).first() : null;
  const drafts = (await env.DB.prepare('SELECT id, question, unit, answer, source, note FROM dash_questions WHERE date IS NULL ORDER BY id').all()).results || [];
  // backfill personal-link tokens for enrollments made before 0008
  const missing = (await env.DB.prepare("SELECT phone FROM dash_enrollments WHERE token IS NULL").all()).results || [];
  for (const m of missing) await env.DB.prepare('UPDATE dash_enrollments SET token = ?1 WHERE phone = ?2 AND token IS NULL').bind(newToken(), m.phone).run();
  const enr = ((await env.DB.prepare("SELECT phone, name, opted_in_at, token FROM dash_enrollments WHERE status = 'active' ORDER BY opted_in_at").all()).results || [])
    .map(e => ({ ...e, link: personalLink(e.token), sms: row ? smsText(row.question, personalLink(e.token)) : null }));
  const stopped = await env.DB.prepare("SELECT COUNT(*) AS n FROM dash_enrollments WHERE status <> 'active'").first();
  const past = (await env.DB.prepare(`SELECT q.date, q.question, q.answer, q.released_at, w.name AS winner, w.elapsed_ms
      FROM dash_questions q LEFT JOIN dash_winners w ON w.dash_id = q.id WHERE q.date IS NOT NULL AND q.date < ?1 ORDER BY q.date DESC LIMIT 7`).bind(date).all()).results || [];
  const clicks = await clickStats(env, date, row, enr);
  return {
    date, now: Date.now(), clicks,
    dash: row ? { ...row, live: isLive(row), winner: winner ? { ...winner, elapsed: fmtElapsed(winner.elapsed_ms) } : null,
      attempts: attempts ? attempts.n : 0, correct: attempts ? attempts.c || 0 : 0 } : null,
    sms: row ? smsText(row.question) : null,
    drafts, enrollments: enr, stopped: stopped ? stopped.n : 0,
    past: past.map(p => ({ ...p, elapsed: p.elapsed_ms == null ? null : fmtElapsed(p.elapsed_ms) })),
    twilio: { configured: twilioConfigured(env), auto: twilioConfigured(env) && env.DASH_AUTO_SEND === '1' },
    funnel: await dashFunnel(env),
    invites: await inviteStats(env),
  };
}

/** Personal-link click-through for a PT day: texted = active enrollees who were enrolled when the dash was released
 *  (every active enrollee; texts are sent by hand); clicked = opened their /d/<token> link that day; answered = made an attempt. */
async function clickStats(env, date, row, enr) {
  const opens = (await env.DB.prepare('SELECT phone, first_at, opens FROM dash_link_opens WHERE date = ?1').bind(date).all()).results || [];
  const att = row ? ((await env.DB.prepare('SELECT phone, ts FROM dash_attempts WHERE dash_id = ?1').bind(row.id).all()).results || []) : [];
  const byO = new Map(opens.map(o => [o.phone, o])), byA = new Map(att.map(a => [a.phone, a]));
  const texted = enr; // texts go out by hand from the admin page, so: every active enrollee counts as texted
  const people = texted.map(e => { const o = byO.get(e.phone), a = byA.get(e.phone);
    return { name: e.name, last4: e.phone.slice(-4), clicked: !!o, first_click_at: o ? o.first_at : null, opens: o ? o.opens : 0, answered: !!a, answered_at: a ? a.ts : null }; });
  const n = people.length, c = people.filter(p => p.clicked).length, a = people.filter(p => p.answered).length;
  const pct = (x) => n ? Math.round(1000 * x / n) / 10 : 0;
  const hist = (await env.DB.prepare('SELECT date, COUNT(*) AS clickers, SUM(opens) AS opens FROM dash_link_opens WHERE date < ?1 GROUP BY date ORDER BY date DESC LIMIT 7').bind(date).all()).results || [];
  return { date, texted: n, clickers: c, click_pct: pct(c), answered: a, answered_pct: pct(a), total_opens: opens.reduce((s, o) => s + o.opens, 0), people, history: hist };
}

async function adminPost(action, request, env, ctx) {
  let b = {}; try { b = await request.json(); } catch {}
  const date = ptDate(), now = Date.now();
  const row = await todayRow(env, date);
  if (action === 'save') {
    const question = cleanQ(b.question, 400), unit = cleanQ(b.unit, 24), source = cleanQ(b.source, 400), note = cleanQ(b.note, 1000);
    const ans = parseAnswer(b.answer), reveal = cleanQ(b.reveal, 600);
    const opt = (v) => v === undefined || v === null || v === '' ? null : parseAnswer(v);
    const amin = opt(b.answer_min), amax = opt(b.answer_max);
    if (question.length < 10) return bad('Question is too short.');
    if (!Number.isSafeInteger(ans) || ans < 0) return bad('Answer must be a whole number.');
    if ((amin === null) !== (amax === null)) return bad('Give both ends of the accepted range, or neither.');
    if (amin !== null && (!Number.isSafeInteger(amin) || !Number.isSafeInteger(amax) || amin > ans || amax < ans)) return bad('Accepted range must be whole numbers around the answer (min <= answer <= max).');
    if (row && row.released_at && await winnerFor(env, row.id)) return bad("Today's dash was already won; it can't be edited.", 409);
    if (row) await env.DB.prepare('UPDATE dash_questions SET question = ?1, unit = ?2, answer = ?3, source = ?4, note = ?5, updated_at = ?6, answer_min = ?8, answer_max = ?9, reveal = ?10 WHERE id = ?7')
      .bind(question, unit, ans, source, note, now, row.id, amin, amax, reveal).run();
    else await env.DB.prepare('INSERT INTO dash_questions (date, question, unit, answer, source, note, created_at, updated_at, answer_min, answer_max, reveal) VALUES (?1, ?2, ?3, ?4, ?5, ?6, ?7, ?7, ?8, ?9, ?10)')
      .bind(date, question, unit, ans, source, note, now, amin, amax, reveal).run();
  } else if (action === 'use') {
    const id = Number(b.id);
    if (!Number.isInteger(id)) return bad('id required');
    if (row && row.released_at) return bad("Today's dash is already released.", 409);
    const draft = await env.DB.prepare('SELECT id FROM dash_questions WHERE id = ?1 AND date IS NULL').bind(id).first();
    if (!draft) return bad('No such queued question.', 404);
    const stmts = [];
    if (row) stmts.push(env.DB.prepare('UPDATE dash_questions SET date = NULL, release_at = NULL, updated_at = ?1 WHERE id = ?2').bind(now, row.id));
    stmts.push(env.DB.prepare('UPDATE dash_questions SET date = ?1, updated_at = ?2 WHERE id = ?3').bind(date, now, id));
    await env.DB.batch(stmts);
  } else if (action === 'unqueue') {
    if (!row) return bad('Nothing set for today.', 404);
    if (row.released_at) return bad("Today's dash is already released.", 409);
    await env.DB.prepare('UPDATE dash_questions SET date = NULL, release_at = NULL, updated_at = ?1 WHERE id = ?2').bind(now, row.id).run();
  } else if (action === 'release') {
    if (!row) return bad('Set a question for today first.', 409);
    await env.DB.prepare('UPDATE dash_questions SET released_at = ?1, updated_at = ?1 WHERE id = ?2 AND released_at IS NULL').bind(now, row.id).run();
  } else if (action === 'unrelease') {
    if (!row || !row.released_at) return bad('Not released.', 409);
    if (await winnerFor(env, row.id)) return bad('Already won; cannot pull back.', 409);
    await env.DB.batch([
      env.DB.prepare('UPDATE dash_questions SET released_at = NULL, updated_at = ?1 WHERE id = ?2').bind(now, row.id),
      env.DB.prepare('DELETE FROM dash_attempts WHERE dash_id = ?1').bind(row.id),
    ]);
  } else if (action === 'optout') {
    const phone = normPhone(b.phone);
    if (!phone) return bad('invalid phone');
    await env.DB.prepare("UPDATE dash_enrollments SET status = 'stopped', stopped_at = ?1, updated_at = ?1 WHERE phone = ?2").bind(now, phone).run();
  } else if (action === 'twilio-send') {
    if (!twilioConfigured(env)) return bad('Twilio is not set up yet (TWILIO_* secrets missing).', 501);
    if (!row || !row.released_at) return bad('Release the dash first.', 409);
    if (row.sent_at) return bad('Already sent.', 409);
    ctx.waitUntil(blast(env, row));
  } else return bad('unknown action', 404);
  return json(await adminState(env));
}

// ---------- Twilio (inert until secrets exist) ----------
export const twilioConfigured = (env) => !!(env.TWILIO_ACCOUNT_SID && env.TWILIO_AUTH_TOKEN && (env.TWILIO_FROM || env.TWILIO_MESSAGING_SERVICE_SID));

export async function sendSms(env, to, body) {
  const form = new URLSearchParams({ To: to, Body: body });
  if (env.TWILIO_MESSAGING_SERVICE_SID) form.set('MessagingServiceSid', env.TWILIO_MESSAGING_SERVICE_SID); else form.set('From', env.TWILIO_FROM);
  const r = await fetch(`https://api.twilio.com/2010-04-01/Accounts/${env.TWILIO_ACCOUNT_SID}/Messages.json`, {
    method: 'POST', body: form,
    headers: { authorization: 'Basic ' + btoa(`${env.TWILIO_ACCOUNT_SID}:${env.TWILIO_AUTH_TOKEN}`), 'content-type': 'application/x-www-form-urlencoded' },
  });
  return r.ok;
}

async function blast(env, row) {
  const claim = await env.DB.prepare('UPDATE dash_questions SET sent_at = ?1 WHERE id = ?2 AND sent_at IS NULL').bind(Date.now(), row.id).run();
  if (!claim.meta || claim.meta.changes !== 1) return; // someone else is sending
  const list = (await env.DB.prepare("SELECT phone, token FROM dash_enrollments WHERE status = 'active'").all()).results || [];
  let ok = 0;
  for (const { phone, token } of list) {
    try { if (await sendSms(env, phone, smsText(row.question, token ? personalLink(token) : DASH_LINK))) ok++; } catch {}
    await new Promise(r => setTimeout(r, 350)); // toll-free throughput is ~3 msg/s
  }
  await env.DB.prepare('UPDATE dash_questions SET sent_at = ?1, sent_count = ?2 WHERE id = ?3').bind(Date.now(), ok, row.id).run();
}

/** Cron hook (e.g. every 5 minutes). Does nothing until Twilio is configured AND DASH_AUTO_SEND = '1'. */
export async function dashCron(env, ctx, now = Date.now()) {
  if (twilioConfigured(env)) await flushInvites(env, now).catch(() => {});
  if (!twilioConfigured(env) || env.DASH_AUTO_SEND !== '1') return 'disabled';
  const date = ptDate(now), row = await todayRow(env, date);
  if (!row || row.released_at) return 'nothing';
  const { y, m, d } = zonedParts(now);
  const start = zonedDateToMs(y, m, d, SEND_START_H, 0), last = zonedDateToMs(y, m, d, SEND_END_H - 1, 45);
  if (now > last) return 'too late';
  if (!row.release_at) {
    const lo = Math.max(start, now);
    const at = lo + Math.floor(Math.random() * Math.max(1, last - lo));
    await env.DB.prepare('UPDATE dash_questions SET release_at = ?1 WHERE id = ?2 AND release_at IS NULL').bind(at, row.id).run();
    return 'scheduled';
  }
  if (now < row.release_at) return 'waiting';
  const rel = await env.DB.prepare('UPDATE dash_questions SET released_at = ?1, updated_at = ?1 WHERE id = ?2 AND released_at IS NULL').bind(now, row.id).run();
  if (rel.meta && rel.meta.changes === 1) ctx.waitUntil(blast(env, { ...row, released_at: now }));
  return 'released';
}

// Twilio inbound webhook (STOP/START/HELP). Point the number's "A message comes in" webhook at https://kytheros.app/api/dash/twilio.
async function twilioSignatureOk(request, env, params) {
  const sig = request.headers.get('X-Twilio-Signature') || '';
  const data = request.url + [...params.keys()].sort().map(k => k + params.get(k)).join('');
  const key = await crypto.subtle.importKey('raw', new TextEncoder().encode(env.TWILIO_AUTH_TOKEN), { name: 'HMAC', hash: 'SHA-1' }, false, ['sign']);
  const mac = new Uint8Array(await crypto.subtle.sign('HMAC', key, new TextEncoder().encode(data)));
  const want = btoa(String.fromCharCode(...mac));
  if (sig.length !== want.length) return false;
  let x = 0; for (let i = 0; i < want.length; i++) x |= sig.charCodeAt(i) ^ want.charCodeAt(i);
  return x === 0;
}
const twiml = (msg) => new Response(`<?xml version="1.0" encoding="UTF-8"?><Response>${msg ? `<Message>${msg.replace(/&/g, '&amp;').replace(/</g, '&lt;')}</Message>` : ''}</Response>`,
  { headers: { 'content-type': 'text/xml; charset=utf-8' } });
async function twilioInbound(request, env, ctx) {
  if (!env.TWILIO_AUTH_TOKEN) return bad('Twilio not configured', 503);
  const params = new URLSearchParams(await request.text());
  if (!(await twilioSignatureOk(request, env, params))) return bad('bad signature', 403);
  const phone = normPhone(params.get('From') || '');
  const word = (params.get('Body') || '').trim().toUpperCase();
  const now = Date.now();
  if (phone && /^(STOP|STOPALL|UNSUBSCRIBE|CANCEL|END|QUIT|OPTOUT|REVOKE)$/.test(word)) {
    await env.DB.batch([
      env.DB.prepare("UPDATE dash_enrollments SET status = 'stopped', stopped_at = ?1, updated_at = ?1 WHERE phone = ?2").bind(now, phone),
      env.DB.prepare("UPDATE dash_invites SET status = 'stopped', updated_at = ?1 WHERE phone = ?2").bind(now, phone),
    ]);
    return twiml(''); // the carrier/Twilio sends the standard opt-out confirmation
  }
  if (phone && /^(START|UNSTOP|YES|Y)$/.test(word)) {
    const up = await env.DB.prepare("UPDATE dash_enrollments SET status = 'active', stopped_at = NULL, updated_at = ?1 WHERE phone = ?2").bind(now, phone).run();
    if (up.meta && up.meta.changes === 1) {
      await env.DB.prepare("UPDATE dash_invites SET status = 'joined', joined_at = ?1, updated_at = ?1 WHERE phone = ?2 AND status = 'invited'").bind(now, phone).run();
      return twiml('');
    }
    // an invited friend replying YES to their invite text becomes an active enrollment
    const inv = await env.DB.prepare("SELECT inviter_name FROM dash_invites WHERE phone = ?1 AND status IN ('invited', 'stopped')").bind(phone).first();
    if (inv) {
      const name = 'Dasher ' + String(100 + Math.floor(Math.random() * 900)), token = newToken();
      await env.DB.batch([
        env.DB.prepare(`INSERT INTO dash_enrollments (phone, name, status, opted_in_at, consent_text, stopped_at, updated_at, visitor_hash, token)
            VALUES (?1, ?2, 'active', ?3, ?4, NULL, ?3, NULL, ?5) ON CONFLICT(phone) DO NOTHING`).bind(phone, name, now, 'Replied ' + word + ' to invite text: ' + inviteText(inv.inviter_name), token),
        env.DB.prepare("UPDATE dash_invites SET status = 'joined', joined_at = ?1, updated_at = ?1 WHERE phone = ?2").bind(now, phone),
      ]);
      return twiml(`You're in the Kytheros Daily Dash as ${name}. Your personal link: ${personalLink(token)} Reply STOP to opt out.`);
    }
    return twiml('');
  }
  // an enrolled player replying with friends' number(s) (the Dash text asks for this) invites them
  const nums = phone ? phonesIn(params.get('Body') || '') : [];
  if (nums.length) {
    const me = await env.DB.prepare("SELECT name FROM dash_enrollments WHERE phone = ?1 AND status = 'active'").bind(phone).first();
    if (!me) return twiml('');
    const r = await addInvites(env, ctx, nums, { by: phone, name: me.name, vh: 'sms:' + phone });
    const n = r.added + r.known;
    if (!n && r.limited) return twiml(`That's ${INVITE_LIMIT_PER_VISITOR_DAY} invites today. Try again tomorrow.`);
    if (!n) return twiml('');
    return twiml(`Thanks! We'll text ${n === 1 ? 'your friend' : `those ${n} friends`} one invite to join the Daily Dash.${r.limited ? ` (Limit ${INVITE_LIMIT_PER_VISITOR_DAY} a day, so we stopped there.)` : ''}`);
  }
  if (/^(HELP|INFO)$/.test(word)) return twiml('Kytheros Daily Dash by Annapurna Games: 1 question text a day, 9 AM-9 PM PT. Msg & data rates may apply. Reply STOP to opt out. Help: e3szdsjy@mail.grokbot.com');
  return twiml('');
}

// ---------- funnel tracking (private) ----------
const DASH_EVENT_CAPS = { impression: 1, click: 20, open: 20, submit: 10, enrolled: 5, invite: 5 };
const TEST_PLAYER_SQL = "player_id NOT LIKE 'test-%' AND player_id NOT LIKE 'sharetest-%' AND player_id NOT LIKE 'dashtest-%'";
/** Fire-and-forget funnel event. Always 204 so the client never cares. */
async function dashEvent(request, env) {
  const ok = new Response(null, { status: 204 });
  let b; try { b = await request.json(); } catch { return ok; }
  const event = b && typeof b.event === 'string' ? b.event : '';
  const cap = DASH_EVENT_CAPS[event];
  const playerId = b && typeof b.playerId === 'string' ? b.playerId : '';
  if (!cap || !DEVICE_RE.test(playerId)) return ok;
  const src = b.src === 'sign' || b.src === 'dashpage' ? b.src : null;
  const date = ptDate();
  try {
    const n = await env.DB.prepare('SELECT COUNT(*) AS n FROM dash_events WHERE player_id = ?1 AND date = ?2 AND event = ?3').bind(playerId, date, event).first();
    if (!n || n.n < cap) await env.DB.prepare('INSERT INTO dash_events (ts, date, player_id, event, src) VALUES (?1, ?2, ?3, ?4, ?5)').bind(Date.now(), date, playerId, event, src).run();
    const uid = readUid(request);
    if (uid) await touchVisitor(env.DB, uid, Date.now(), playerId).catch(() => {});
  } catch { /* stats only */ }
  return ok;
}
/** Funnel counts per Pacific day: events and distinct players per event (test players excluded). */
export async function dashFunnel(env) {
  try {
    const rows = (await env.DB.prepare(`SELECT date, event, COUNT(*) AS n, COUNT(DISTINCT player_id) AS players FROM dash_events WHERE ${TEST_PLAYER_SQL} GROUP BY date, event ORDER BY date DESC`).all()).results || [];
    const by = {};
    for (const r of rows) (by[r.date] ||= { date: r.date })[r.event] = { events: r.n, players: r.players };
    return { note: 'impression = DAILY DASH sign shown (once per player/day); click = sign tapped; open = enroll dialog opened (sign or /dash page); submit = valid form sent; enrolled = server accepted', by_day: Object.values(by) };
  } catch { return { by_day: [] }; }
}

/** Routes /api/dash* and /dash/admin. Returns a Response or null. */
export async function handleDash(request, env, ctx, url) {
  const p = url.pathname, m = request.method;
  if (p === '/dash/admin' || p === '/dash/admin/') {
    if (!keyOk(adminKey(request, url), env)) return new Response('Not found', { status: 404, headers: { 'cache-control': 'no-store' } });
    return new Response(adminPage(), { headers: { 'content-type': 'text/html; charset=utf-8', 'cache-control': 'no-store', 'x-robots-tag': 'noindex, nofollow', 'referrer-policy': 'no-referrer' } });
  }
  if (!p.startsWith('/api/dash')) return null;
  if (p === '/api/dash' && m === 'GET') return getDash(env);
  if (p === '/api/dash/me' && m === 'GET') return me(env, url, ctx);
  if (p === '/api/dash/enroll' && m === 'POST') return enroll(request, env);
  if (p === '/api/dash/event' && m === 'POST') return dashEvent(request, env);
  if (p === '/api/dash/answer' && m === 'POST') return answer(request, env);
  if (p === '/api/dash/twilio' && m === 'POST') return twilioInbound(request, env, ctx);
  const am = p.match(/^\/api\/dash\/admin(?:\/([a-z-]+))?$/);
  if (am) {
    if (!keyOk(adminKey(request, url), env)) return bad('not found', 404);
    if (!am[1] && m === 'GET') return json(await adminState(env));
    if (am[1] && m === 'POST') return adminPost(am[1], request, env, ctx);
  }
  return bad('not found', 404);
}

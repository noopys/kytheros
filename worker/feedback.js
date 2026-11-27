// Public Leave feedback form: stores a D1 row and emails Logan at submit time.
// Optional: GET /api/admin/feedback?since_id=N (SOURCES_KEY via ?key= or x-dash-key)
import { readUid } from './uid.js';

const json = (body, status = 200) => new Response(JSON.stringify(body), {
  status, headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store' },
});
const bad = (msg, status = 400) => json({ error: msg }, status);

const PLAYER_RE = /^[A-Za-z0-9-]{16,64}$/;
const MAX_MSG = 2000;
const MAX_EMAIL = 200;
const MAX_PAGE = 200;
const RATE_LIMIT = 5;
const RATE_WINDOW_MS = 60 * 60 * 1000;
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const FROM = { email: 'feedback@kytheros.app', name: 'Kytheros' };
const TO = 'loganschottland@gmail.com';

function keyOk(got, env) {
  const want = env.SOURCES_KEY || '';
  if (!want || got.length !== want.length) return false;
  let x = 0; for (let i = 0; i < want.length; i++) x |= got.charCodeAt(i) ^ want.charCodeAt(i);
  return x === 0;
}
const adminKey = (request, url) => request.headers.get('x-dash-key') || url.searchParams.get('key') || '';

function sanitizeMessage(v) {
  if (typeof v !== 'string') return '';
  return v.replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f]/g, '').trim().slice(0, MAX_MSG);
}
function sanitizeEmail(v) {
  if (typeof v !== 'string' || !v.trim()) return '';
  const t = v.replace(/[\u0000-\u001f\u007f]/g, '').trim().slice(0, MAX_EMAIL);
  return EMAIL_RE.test(t) ? t : null;
}
function sanitizePage(v) {
  if (typeof v !== 'string' || !v) return '';
  return v.replace(/[\u0000-\u001f\u007f]/g, '').trim().slice(0, MAX_PAGE);
}
function sanitizePlayerId(v) {
  if (typeof v !== 'string') return '';
  const t = v.trim();
  return PLAYER_RE.test(t) ? t : '';
}
const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

function formatWhen(ms) {
  const d = new Date(ms);
  const pt = d.toLocaleString('en-US', { timeZone: 'America/Los_Angeles', month: 'short', day: 'numeric', year: 'numeric', hour: 'numeric', minute: '2-digit' });
  return `${pt} PT`;
}

async function deliver(env, row) {
  if (!env.EMAIL || typeof env.EMAIL.send !== 'function') return false;
  const when = formatWhen(row.created_at);
  const ctx = row.page || 'kytheros.app';
  const reply = row.email || '';
  const subject = row.page ? `Kytheros feedback (${row.page})` : 'Kytheros feedback';
  const text = `New feedback on Kytheros\nWhen: ${when}\nContext: ${ctx}\nReply-to: ${reply || '(none given)'}\n\n${row.message}\n`;
  const html = `<p>New feedback on Kytheros</p>
<p><b>When:</b> ${esc(when)}<br>
<b>Context:</b> ${esc(ctx)}<br>
<b>Reply-to:</b> ${reply ? esc(reply) : '(none given)'}</p>
<pre style="white-space:pre-wrap;font:16px/1.45 system-ui,sans-serif">${esc(row.message)}</pre>`;
  const msg = { to: TO, from: FROM, subject, text, html };
  if (reply) msg.replyTo = reply;
  await env.EMAIL.send(msg);
  return true;
}

async function postFeedback(request, env) {
  let b; try { b = await request.json(); } catch { return bad('invalid JSON'); }
  // Honeypot: bots fill a hidden field; return a fake success and do not store or email.
  if (typeof b?.website === 'string' ? b.website.trim() : b?.website) return json({ ok: true });
  const message = sanitizeMessage(b?.message);
  if (!message) return bad('message required');
  const email = sanitizeEmail(b?.email);
  if (email === null) return bad('invalid email');
  const page = sanitizePage(b?.page);
  const playerId = sanitizePlayerId(b?.playerId || b?.player_id);
  const now = Date.now();
  const hash = await visitorHash(request, env);

  const recent = await env.DB.prepare(
    `SELECT COUNT(*) AS n FROM feedback
     WHERE created_at > ?1 AND (visitor_hash = ?2 OR (?3 != '' AND player_id = ?3))`
  ).bind(now - RATE_WINDOW_MS, hash, playerId).first();
  if ((recent?.n || 0) >= RATE_LIMIT) return bad('too many', 429);

  const inserted = await env.DB.prepare(
    `INSERT INTO feedback (created_at, message, email, page, visitor_hash, player_id, emailed_at)
     VALUES (?1, ?2, ?3, ?4, ?5, ?6, NULL)`
  ).bind(now, message, email || null, page || null, hash, playerId || null).run();
  const id = inserted?.meta?.last_row_id;
  try {
    const sent = await deliver(env, { created_at: now, message, email, page });
    if (sent && id) await env.DB.prepare('UPDATE feedback SET emailed_at = ?1 WHERE id = ?2').bind(Date.now(), id).run();
  } catch {
    // Leave emailed_at null so a later send can be retried once Email Sending is ready.
  }
  return json({ ok: true });
}

async function visitorHash(request, env) {
  const uid = readUid(request) || '';
  const data = new TextEncoder().encode(`${env.SOURCES_KEY || ''}|${request.headers.get('CF-Connecting-IP') || ''}|${uid || request.headers.get('User-Agent') || ''}`);
  return [...new Uint8Array(await crypto.subtle.digest('SHA-256', data))].map(b => b.toString(16).padStart(2, '0')).join('');
}

function rowOut(r) {
  return {
    id: r.id,
    created_at: r.created_at,
    message: r.message,
    email: r.email || null,
    page: r.page || null,
    visitor_hash: r.visitor_hash || null,
    player_id: r.player_id || null,
    emailed_at: r.emailed_at ?? null,
  };
}

async function listFeedback(url, env) {
  const since = Number(url.searchParams.get('since_id') || 0);
  const sinceId = Number.isInteger(since) && since >= 0 ? since : 0;
  const rawLimit = Number(url.searchParams.get('limit') || 50);
  const limit = Number.isInteger(rawLimit) ? Math.min(100, Math.max(1, rawLimit)) : 50;
  const includeEmailed = url.searchParams.get('include_emailed') === '1';
  const sql = includeEmailed
    ? 'SELECT id, created_at, message, email, page, visitor_hash, player_id, emailed_at FROM feedback WHERE id > ?1 ORDER BY id ASC LIMIT ?2'
    : 'SELECT id, created_at, message, email, page, visitor_hash, player_id, emailed_at FROM feedback WHERE id > ?1 AND emailed_at IS NULL ORDER BY id ASC LIMIT ?2';
  const rows = (await env.DB.prepare(sql).bind(sinceId, limit).all()).results || [];
  const maxId = rows.reduce((m, r) => Math.max(m, r.id), sinceId);
  return json({ feedback: rows.map(rowOut), max_id: maxId });
}

/** Routes /api/feedback and GET /api/admin/feedback. Returns a Response or null. */
export async function handleFeedback(request, env, url) {
  const p = url.pathname.replace(/\/$/, '') || '/';
  const m = request.method;
  if (p === '/api/feedback') {
    if (m === 'POST') return postFeedback(request, env);
    return bad('method not allowed', 405);
  }
  if (p === '/api/admin/feedback') {
    if (!keyOk(adminKey(request, url), env)) return bad('not found', 404);
    if (m === 'GET') return listFeedback(url, env);
    return bad('method not allowed', 405);
  }
  return null;
}

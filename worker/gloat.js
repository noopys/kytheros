// Custom gloat animations: API for the share pop-up, the friend's loss screen and the box-side builder.
//   GET  /api/gloat/status?playerId=       -> { cap, count, open, mine }     (pop-up shows only if open && !mine)
//   POST /api/gloat  { day, playerId, text } -> { url, gloat: bool, reason? } (always returns the player's share link)
//   GET  /api/gloat/for?code=&day=&playerId= -> { show: false } | { show: true, text, scene, theirs, yours }
//        show is true ONLY when a custom scene has been uploaded (status ready), it is the same puzzle day, and this player's SAVED score is below the sender's.
//   After a gloat is accepted under the cap, the Worker POSTs {event,id,text} to the Cursor automation webhook in ctx.waitUntil
//   (never blocks or fails share creation). A 30-min fallback sweep retries undelivered pushes: POST /api/admin/gloats/sweep.
//   Admin (x-admin-key header or ?key=, the SOURCES_KEY):
//   GET  /api/admin/gloats                 -> counts + every row (for Logan)
//   GET  /api/admin/gloats/queue           -> [{ id, text, attempts, created_at }] still-pending gloats (id + text only)
//   POST /api/admin/gloats/<id>            { scene } (validated; marks ready) | { status: 'building'|'failed' } (legacy)
//   POST /api/admin/gloats/switch          { enabled: true|false }   kill switch (no deploy)
//   POST /api/admin/gloats/sweep           retry webhooks for queued gloats whose create-time push did not land
// Gloat text is untrusted DATA: stored as given (cleaned, <= 200 chars), returned only as JSON, never put into HTML here.
import { GLOAT_CAP, GLOAT_MAX_CHARS, cleanGloatText, gloatLength, validateScene } from '../src/gloat/scene.js';
import { readUid } from './uid.js';
import { trackServer } from './analytics.js';

const PLAYER_RE = /^[A-Za-z0-9-]{16,64}$/;
const SHARE_RE = /^[2-9A-HJ-NP-Z]{5,6}$/;
const ID_RE = /^g[0-9a-z]{12}$/;
const STALE_BUILD_MS = 10 * 60 * 1000;
const MAX_ATTEMPTS = 3;

export const isGloatPath = (p) => p === '/api/gloat' || p.startsWith('/api/gloat/') || p === '/api/admin/gloats' || p.startsWith('/api/admin/gloats/');

const newId = () => 'g' + [...crypto.getRandomValues(new Uint8Array(12))].map((b) => '0123456789abcdefghijklmnopqrstuvwxyz'[b % 36]).join('');

async function enabled(env) {
  try { const r = await env.DB.prepare("SELECT v FROM gloat_settings WHERE k = 'enabled'").first(); return !r || r.v !== '0'; } catch { return false; }
}
async function count(env) {
  const r = await env.DB.prepare('SELECT COUNT(*) AS n FROM gloats').first(); return r?.n || 0;
}
function adminOk(request, url, env, keyOk) {
  const h = request.headers.get('x-admin-key');
  if (h != null) { const u = new URL(url); u.searchParams.set('key', h); return keyOk(u, env); }
  return keyOk(url, env);
}

// JSON with <, >, & and U+2028/9 as \u escapes, plus nosniff: gloat text can never be read as markup, even if mis-served.
const json = (body, status = 200) => new Response(JSON.stringify(body).replace(/[<>&\u2028\u2029]/g, (c) => '\\u' + c.charCodeAt(0).toString(16).padStart(4, '0')), {
  status, headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store', 'x-content-type-options': 'nosniff' },
});
const bad = (msg, status = 400) => json({ error: msg }, status);

const GLOAT_WEBHOOK_URL = 'https://api2.cursor.sh/automations/webhook/2518ad4d-fb11-5493-9ec5-4c964e1d807b';

/** Fire-and-forget create notification. Never throws to the caller. Marks webhook_sent=1 only after a 2xx. */
async function sendGloatWebhook(env, { id, text }) {
  const secret = String(env.GLOAT_WEBHOOK_SECRET || '').trim();
  if (!secret) { console.log('gloat webhook skipped: no GLOAT_WEBHOOK_SECRET'); return { ok: false, skipped: true }; }
  if (!ID_RE.test(id) || typeof text !== 'string') return { ok: false };
  const url = String(env.GLOAT_WEBHOOK_URL || GLOAT_WEBHOOK_URL).trim();
  try {
    const r = await fetch(url, {
      method: 'POST',
      headers: { 'content-type': 'application/json', authorization: 'Bearer ' + secret },
      body: JSON.stringify({ event: 'gloat.created', id, text }),
      signal: AbortSignal.timeout(8000),
    });
    if (!r.ok) {
      console.log('gloat webhook failed', id, r.status);
      return { ok: false, status: r.status };
    }
    try { await env.DB.prepare('UPDATE gloats SET webhook_sent = 1, updated_at = ?2 WHERE id = ?1 AND webhook_sent = 0').bind(id, Date.now()).run(); } catch (e) {
      console.log('gloat webhook mark failed', id, String(e && e.message || e).slice(0, 120));
    }
    return { ok: true, status: r.status };
  } catch (e) {
    console.log('gloat webhook error', id, String(e && e.message || e).slice(0, 160));
    return { ok: false };
  }
}
function notifyGloatCreated(env, ctx, job) {
  const run = sendGloatWebhook(env, job);
  if (ctx && typeof ctx.waitUntil === 'function') ctx.waitUntil(run);
  return run;
}

export async function handleGloat(request, env, ctx, url, { shareFor, keyOk, checkDay }) {
  const p = url.pathname, m = request.method;
  if (p.startsWith('/api/admin/gloats')) return admin(request, env, url, { keyOk });

  if (p === '/api/gloat/status' && m === 'GET') {
    let n = 0, on = false, mine = false;
    try { on = await enabled(env); n = await count(env); } catch { return json({ cap: GLOAT_CAP, count: null, open: false, mine: false }); }
    const pid = url.searchParams.get('playerId') || '';
    const uid = readUid(request);
    if (PLAYER_RE.test(pid) || uid) {
      const r = await env.DB.prepare('SELECT 1 AS x FROM gloats WHERE player_id = ?1 OR (?2 IS NOT NULL AND uid = ?2) LIMIT 1').bind(PLAYER_RE.test(pid) ? pid : '', uid || null).first().catch(() => null);
      mine = !!r;
    }
    return json({ cap: GLOAT_CAP, count: n, open: on && n < GLOAT_CAP, mine });
  }

  if (p === '/api/gloat' && m === 'POST') {
    let b; try { b = await request.json(); } catch { return bad('invalid JSON'); }
    const { day, playerId } = b || {};
    const err = checkDay(day); if (err) return bad(err);
    if (typeof playerId !== 'string' || !PLAYER_RE.test(playerId)) return bad('invalid playerId');
    if (typeof b.text !== 'string') return bad('text required');
    if (b.text.length > GLOAT_MAX_CHARS * 4) return bad('text too long');
    const text = cleanGloatText(b.text);
    if (!text) return bad('text required');
    if (gloatLength(text) > GLOAT_MAX_CHARS) return bad('text too long');
    // The sender's score is the one SAVED for today (never a number from the browser).
    const row = await env.DB.prepare('SELECT score FROM scores WHERE day = ?1 AND player_id = ?2').bind(day, playerId).first();
    if (!row || !Number.isInteger(row.score)) return bad('finish today first', 409);
    const share = await shareFor(request, env, ctx, day, playerId, row.score);
    if (!share) return bad('could not create link', 500);
    if (!(await enabled(env))) return json({ url: share.url, gloat: false, reason: 'off' });
    const uid = readUid(request) || null;
    const id = newId(), now = Date.now();
    let changes = 0;
    try {
      // Atomic: the cap and one-per-user are checked in the same statement that inserts (D1 runs writes one at a time).
      const r = await env.DB.prepare(
        `INSERT INTO gloats (id, code, player_id, uid, day, score, text, status, created_at, updated_at)
         SELECT ?1, ?2, ?3, ?4, ?5, ?6, ?7, 'queued', ?8, ?8
         WHERE (SELECT COUNT(*) FROM gloats) < ?9
           AND NOT EXISTS (SELECT 1 FROM gloats WHERE player_id = ?3 OR code = ?2 OR (?4 IS NOT NULL AND uid = ?4))`
      ).bind(id, share.code, playerId, uid, day, row.score, text, now, GLOAT_CAP).run();
      changes = r?.meta?.changes || 0;
    } catch { changes = 0; }
    if (!changes) {
      const n = await count(env).catch(() => GLOAT_CAP);
      return json({ url: share.url, gloat: false, reason: n >= GLOAT_CAP ? 'cap' : 'exists' });
    }
    trackServer(env, ctx, request, 'gloat_created', { day, share_code: share.code, chars: gloatLength(text) }, { idParts: ['gloat', id] });
    notifyGloatCreated(env, ctx, { id, text });
    return json({ url: share.url, gloat: true });
  }

  if (p === '/api/gloat/for' && m === 'GET') {
    const none = json({ show: false });
    const code = (url.searchParams.get('code') || '').trim().toUpperCase();
    const day = Number(url.searchParams.get('day'));
    const pid = url.searchParams.get('playerId') || '';
    if (!SHARE_RE.test(code) || !PLAYER_RE.test(pid) || checkDay(day)) return none;
    let g;
    try { g = await env.DB.prepare("SELECT id, player_id, uid, day, score, text, scene FROM gloats WHERE code = ?1 AND status = 'ready'").bind(code).first(); } catch { return none; }
    if (!g || g.day !== day || g.player_id === pid || !g.scene) return none;
    const uid = readUid(request);
    if (uid && g.uid && uid === g.uid) return none; // the sender on another device
    const mine = await env.DB.prepare('SELECT score FROM scores WHERE day = ?1 AND player_id = ?2').bind(day, pid).first();
    // compare against the sender's CURRENT saved score (re-scored if the gloat was made under scoring v1), else the one stored with the gloat
    const theirs = await env.DB.prepare('SELECT score FROM scores WHERE day = ?1 AND player_id = ?2').bind(day, g.player_id).first().catch(() => null);
    if (theirs && Number.isInteger(theirs.score)) g.score = theirs.score;
    if (!mine || !Number.isInteger(mine.score) || !(mine.score < g.score)) return none; // only a LOSS; a win or tie changes nothing
    const v = validateScene(g.scene); if (!v.ok) return none;
    try { await env.DB.prepare('UPDATE gloats SET shown = shown + 1 WHERE id = ?1').bind(g.id).run(); } catch {}
    trackServer(env, ctx, request, 'gloat_shown', { day, share_code: code }, { idParts: ['gloat_shown', g.id, pid] });
    return json({ show: true, text: g.text, scene: v.scene, theirs: g.score, yours: mine.score });
  }
  return null;
}

async function admin(request, env, url, { keyOk }) {
  if (!adminOk(request, url, env, keyOk)) return bad('not found', 404);
  const p = url.pathname, m = request.method;
  if (p === '/api/admin/gloats' && m === 'GET') {
    const rows = await env.DB.prepare('SELECT id, code, day, score, text, status, attempts, error, shown, webhook_sent, created_at, updated_at FROM gloats ORDER BY created_at').all();
    const items = rows.results || [];
    return json({ cap: GLOAT_CAP, count: items.length, enabled: await enabled(env), open: (await enabled(env)) && items.length < GLOAT_CAP,
      by_status: items.reduce((a, r) => ((a[r.status] = (a[r.status] || 0) + 1), a), {}), shown_total: items.reduce((a, r) => a + (r.shown || 0), 0), items });
  }
  if (p === '/api/admin/gloats/queue' && m === 'GET') {
    const stale = Date.now() - STALE_BUILD_MS;
    const rows = await env.DB.prepare(`SELECT id, text, attempts, created_at FROM gloats WHERE status = 'queued' OR (status = 'building' AND updated_at < ?1) ORDER BY created_at LIMIT 20`).bind(stale).all();
    return json({ jobs: rows.results || [] });
  }
  if (p === '/api/admin/gloats/sweep' && m === 'POST') {
    const rows = await env.DB.prepare("SELECT id, text FROM gloats WHERE status = 'queued' AND IFNULL(webhook_sent, 0) = 0 ORDER BY created_at LIMIT 20").all();
    const pending = rows.results || [];
    const results = [];
    for (const job of pending) {
      const r = await sendGloatWebhook(env, { id: job.id, text: job.text });
      results.push({ id: job.id, ok: !!r.ok, skipped: !!r.skipped });
    }
    return json({ ok: true, pending: pending.length, sent: results.filter((x) => x.ok).length, results });
  }
  if (p === '/api/admin/gloats/switch' && m === 'POST') {
    let b; try { b = await request.json(); } catch { return bad('invalid JSON'); }
    if (typeof b?.enabled !== 'boolean') return bad('enabled must be true or false');
    await env.DB.prepare("INSERT INTO gloat_settings (k, v) VALUES ('enabled', ?1) ON CONFLICT(k) DO UPDATE SET v = excluded.v").bind(b.enabled ? '1' : '0').run();
    return json({ enabled: b.enabled });
  }
  const one = p.match(/^\/api\/admin\/gloats\/([^/]+)$/);
  if (one && m === 'POST') {
    const id = one[1]; if (!ID_RE.test(id)) return bad('bad id');
    let b; try { b = await request.json(); } catch { return bad('invalid JSON'); }
    const now = Date.now();
    if (b && b.scene !== undefined) {
      const v = validateScene(b.scene); if (!v.ok) return bad('scene rejected: ' + v.error, 422);
      const r = await env.DB.prepare("UPDATE gloats SET scene = ?2, status = 'ready', error = NULL, updated_at = ?3 WHERE id = ?1").bind(id, JSON.stringify(v.scene), now).run();
      return r?.meta?.changes ? json({ ok: true, status: 'ready' }) : bad('not found', 404);
    }
    if (b?.status === 'building') {
      const r = await env.DB.prepare("UPDATE gloats SET status = 'building', attempts = attempts + 1, updated_at = ?2 WHERE id = ?1 AND status IN ('queued', 'building')").bind(id, now).run();
      return r?.meta?.changes ? json({ ok: true, status: 'building' }) : bad('not claimable', 409);
    }
    if (b?.status === 'failed') {
      const e = typeof b.error === 'string' ? b.error.slice(0, 200) : 'failed';
      const r = await env.DB.prepare("UPDATE gloats SET status = CASE WHEN attempts >= ?3 THEN 'failed' ELSE 'queued' END, error = ?2, updated_at = ?4 WHERE id = ?1 AND status != 'ready'").bind(id, e, MAX_ATTEMPTS, now).run();
      return r?.meta?.changes ? json({ ok: true }) : bad('not found', 404);
    }
    return bad('nothing to do');
  }
  return bad('not found', 404);
}

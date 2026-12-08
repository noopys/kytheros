// First-party uid cookie: a random label (crypto.randomUUID) so we can count returning
// players if localStorage is cleared. HttpOnly, Secure, SameSite=Lax. No PII.
import { CANONICAL_HOST } from './domain.js';

export const UID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const MAX_AGE = 31536000;
import { effectiveMs } from '../src/core.js';
const TZ = 'America/Los_Angeles';
const ptFmt = new Intl.DateTimeFormat('en-CA', { timeZone: TZ, year: 'numeric', month: '2-digit', day: '2-digit' });
export const ptDate = (ms) => ptFmt.format(new Date(effectiveMs(+ms)));

/** The first VALID uid cookie: an invalid or duplicate `uid=` pair is skipped, never a reason to lose the visitor
 *  (`uid=bad; uid=<valid>` used to read as null, and the minted uid appended after it was never seen). */
export function readUid(request) {
  const raw = request.headers.get('Cookie') || '';
  for (const part of raw.split(';')) {
    const i = part.indexOf('=');
    if (i < 0) continue;
    const k = part.slice(0, i).trim(), v = part.slice(i + 1).trim();
    if (k !== 'uid') continue;
    try {
      const id = decodeURIComponent(v).trim();
      if (UID_RE.test(id)) return id.toLowerCase();
    } catch { /* ignore bad encoding, try the next uid= */ }
  }
  return null;
}

export function issueUid() {
  return crypto.randomUUID().toLowerCase();
}

export function cookieString(uid, url) {
  const parts = [`uid=${uid}`, `Max-Age=${MAX_AGE}`, 'Path=/', 'HttpOnly', 'SameSite=Lax'];
  if (url.protocol === 'https:') parts.push('Secure');
  const host = url.hostname;
  if (host === CANONICAL_HOST || host.endsWith('.' + CANONICAL_HOST)) parts.push('Domain=' + CANONICAL_HOST);
  return parts.join('; ');
}

const isRedirect = ({ status }) => status >= 300 && status < 400 && status !== 304;

/** HTML, JSON API, or a same-site redirect — not static assets. */
export function isUidSurface(url, response) {
  if (url.pathname.startsWith('/api/')) return true;
  if (response.status === 304) return false; // a cache revalidation is not a visit or redirect
  const ct = (response.headers.get('content-type') || '').toLowerCase();
  if (ct.includes('text/html')) return true;
  if (isRedirect(response)) return true;
  return false;
}

/** Attach Set-Cookie and keep the response out of shared caches. */
export function attachUid(response, url, uid) {
  const headers = new Headers(response.headers);
  headers.append('Set-Cookie', cookieString(uid, url));
  const cc = headers.get('Cache-Control') || '';
  if (!/private|no-store|no-cache/i.test(cc)) {
    const max = cc.match(/max-age=\d+/i);
    headers.set('Cache-Control', max ? `private, ${max[0]}` : 'private');
  }
  return new Response(response.body, { status: response.status, statusText: response.statusText, headers });
}

/** Set or refresh the cookie on a first visit, and on API/redirects (about once a day for active players). */
export function shouldSetCookie(issued, url, response) {
  if (!isUidSurface(url, response)) return false;
  if (issued) return true;
  if (url.pathname.startsWith('/api/')) return true;
  if (isRedirect(response)) return true;
  return false;
}

/**
 * Upsert visitors.last_seen at most once per Pacific day. If playerId is set,
 * also record the uid↔player_id link (never overwrites first_seen).
 */
export async function touchVisitor(db, uid, now, playerId) {
  if (!db || !uid || !UID_RE.test(uid)) return;
  const day = ptDate(now);
  const row = await db.prepare('SELECT last_seen FROM visitors WHERE uid = ?1').bind(uid).first();
  if (!row) {
    await db.prepare('INSERT INTO visitors (uid, first_seen, last_seen, first_day) VALUES (?1, ?2, ?2, ?3)')
      .bind(uid, now, day).run();
  } else if (ptDate(row.last_seen) < day) {
    await db.prepare('UPDATE visitors SET last_seen = ?2 WHERE uid = ?1').bind(uid, now).run();
  }
  if (playerId) {
    await db.prepare(
      'INSERT INTO visitor_players (uid, player_id, first_seen) VALUES (?1, ?2, ?3) ON CONFLICT(uid, player_id) DO NOTHING'
    ).bind(uid, playerId, now).run();
  }
}

export function resolveUid(request) {
  const existing = readUid(request);
  return { uid: existing || issueUid(), issued: !existing };
}

/** So the first request that gets a new cookie (e.g. POST /api/score) can also store that same uid. */
export function withUidCookie(request, uid) {
  if (readUid(request) === uid) return request;
  const headers = new Headers(request.headers);
  const prev = headers.get('Cookie');
  headers.set('Cookie', [prev, `uid=${uid}`].filter(Boolean).join('; '));
  return new Request(request, { headers });
}

/** Stamp a uid cookie when needed and touch the visitors row in the background. */
export function finalizeUid(request, url, response, env, ctx, uid, issued) {
  if (!uid || !isUidSurface(url, response)) return response;
  let out = response;
  if (shouldSetCookie(!!issued, url, response)) out = attachUid(response, url, uid);
  if (env && env.DB && ctx && ctx.waitUntil) {
    ctx.waitUntil(touchVisitor(env.DB, uid, Date.now(), null).catch(() => {}));
  }
  return out;
}

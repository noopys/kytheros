// PostHog product analytics (added 2026-11-29). Off until env.POSTHOG_KEY is set (a public phc_… key, wrangler.jsonc "vars").
//
// - /api/whoami hands the page its uid (the HttpOnly cookie) plus the PostHog config, and records a server-side
//   `visit_server` event. Ad blockers cannot stop that one, so in PostHog:
//     block rate = 1 - (players with $pageview) / (players with visit_server)
// - /ingest/* relays posthog-js traffic to PostHog from our own domain, so most blockers do not drop it.
//   Cookies are stripped; the client IP is passed on (X-Forwarded-For) so PostHog can geolocate.
import { readUid } from './uid.js';
import { scoringVersionForDay } from '../src/core.js';

export const GAME = 'kytheros';
const HOSTS = {
  us: { api: 'us.i.posthog.com', assets: 'us-assets.i.posthog.com', ui: 'https://us.posthog.com' },
  eu: { api: 'eu.i.posthog.com', assets: 'eu-assets.i.posthog.com', ui: 'https://eu.posthog.com' },
};
const region = (env) => HOSTS[String(env.POSTHOG_REGION || 'us').toLowerCase()] || HOSTS.us;
const KEY_RE = /^phc_[A-Za-z0-9_-]{10,80}$/;
// Crawlers that run JS still call /api/whoami, but posthog-js drops their events; skip them here too so they don't read as blocked.
const BOT_RE = /bot|crawl|spider|slurp|headless|lighthouse|pagespeed|preview|facebookexternalhit|embedly|quora link|whatsapp|telegram|discord|slack|python|curl|wget|node-fetch|axios|go-http|java\/|inspectiontool|mediapartners|ia_archiver|archive\.org|okhttp|httpclient|libwww|scrapy|postman|iframely|read-aloud|httpx|^node$|undici/i;
export const isBot = (ua) => !ua || BOT_RE.test(ua);
// Only the live sites report: local `wrangler dev`, deploy-gate runs and workers.dev previews stay out of the data.
// The host alone is not enough: `wrangler dev` rewrites request.url to the custom-domain route (e.g. standard.kytheros.app),
// so also require a real client IP (Cloudflare always sets cf-connecting-ip; local runs are loopback/private).
export const isLiveHost = (host) => host === 'kytheros.app' || String(host).endsWith('.kytheros.app');
const PRIVATE_IP = /^(127\.|10\.|192\.168\.|172\.(1[6-9]|2\d|3[01])\.|169\.254\.|::1$|fc|fd|fe80:|::ffff:127\.)/i;
export const isLiveRequest = (request, url) => {
  const ip = request.headers.get('cf-connecting-ip') || '';
  return isLiveHost(url.hostname) && !!ip && !PRIVATE_IP.test(ip);
};
export const posthogKey = (env) => (KEY_RE.test(env.POSTHOG_KEY || '') ? env.POSTHOG_KEY : '');

const json = (body) => new Response(JSON.stringify(body), {
  headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'private, no-store' },
});

/** GET /api/whoami[?path=/archive]. Returns { uid, posthog: { key, ui } | null }. */
export function whoami(request, env, ctx, url) {
  const uid = readUid(request);
  const key = posthogKey(env);
  if (!key || !uid || !isLiveRequest(request, url)) return json({ uid, posthog: null });
  const path = String(url.searchParams.get('path') || '/').slice(0, 200);
  if (!isBot(request.headers.get('user-agent') || '')) {
    const send = captureServer(env, uid, 'visit_server', { path }, request);
    if (ctx && ctx.waitUntil) ctx.waitUntil(send.catch(() => {}));
  }
  return json({ uid, posthog: { key, ui: region(env).ui } });
}

/** Server-side capture straight to PostHog (not through a browser, so it cannot be blocked).
 *  `uuid` (optional) makes the event idempotent: PostHog treats a repeat of the same uuid as the same event. */
export function captureServer(env, distinctId, event, props = {}, request = null, uuid = null) {
  const key = posthogKey(env);
  if (!key || !distinctId) return Promise.resolve();
  const ip = request && request.headers.get('cf-connecting-ip');
  const body = {
    api_key: key, event, distinct_id: distinctId, timestamp: new Date().toISOString(), ...(uuid ? { uuid } : {}),
    properties: { game: GAME, $lib: 'kytheros-worker', ...(ip ? { $ip: ip } : {}), ...props },
  };
  return fetch(`https://${region(env).api}/i/v0/e/`, {
    method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(body),
  });
}

/** Deterministic UUID (v5-shaped, from SHA-256) for a server event, so a retry or a later backfill of the same fact is the same event. */
export async function eventUuid(...parts) {
  const d = new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(parts.map(String).join('|'))));
  d[6] = (d[6] & 0x0f) | 0x50; d[8] = (d[8] & 0x3f) | 0x80;
  const h = [...d.slice(0, 16)].map((b) => b.toString(16).padStart(2, '0')).join('');
  return `${h.slice(0, 8)}-${h.slice(8, 12)}-${h.slice(12, 16)}-${h.slice(16, 20)}-${h.slice(20, 32)}`;
}

/** Fire-and-forget server event for something the Worker just saw (score saved, share made, ...). Never throws, never awaits:
 *  the send runs in ctx.waitUntil so it cannot slow or break the request. Live sites only (same gate as visit_server).
 *  opts: uid (default: the request's uid cookie), anonParts (hashed distinct id when there is no cookie), idParts (-> deterministic uuid), noIp (event is about a different person than this request). */
export function trackServer(env, ctx, request, event, props = {}, opts = {}) {
  try {
    if (!posthogKey(env) || !request) return;
    if (!isLiveRequest(request, new URL(request.url))) return;
    // Calendar apps fetch /daily.ics with no uid cookie. opts.anonParts still gives them a distinct id (hashed, not a shared one).
    const cookieUid = opts.uid || readUid(request);
    if (!cookieUid && !(opts.anonParts && opts.anonParts.length)) return;
    const send = (async () => {
      const who = cookieUid || await eventUuid('anon', ...opts.anonParts);
      if (!who) return;
      const uuid = opts.idParts ? await eventUuid(GAME, event, ...opts.idParts) : null;
      const r = await captureServer(env, who, event, opts.noIp ? { $geoip_disable: true, ...props } : props, opts.noIp ? null : request, uuid);
      try { await r.arrayBuffer(); } catch { /* body not needed */ }
    })().catch(() => {});
    if (ctx && ctx.waitUntil) ctx.waitUntil(send);
  } catch { /* analytics must never touch the response */ }
}

/** Server-side PostHog events for a guess: game_started (first question) + question_answered. Same names/properties the browser used to send. */
export function trackGuess(env, ctx, request, { day, i, points, tier, over, exact, ver, mode }) {
  const props = { day, mode };
  if (i === 0) trackServer(env, ctx, request, 'game_started', props);
  // scoring_version 4 = range (from #33; over = outside the range); 3 = 100/80/70/50/30/0 (from #27); 2 = 100/80/50/20/0/0; none = v1 (0-150)
  trackServer(env, ctx, request, 'question_answered', { ...props, question: i + 1, points, tier, scoring_version: ver ?? scoringVersionForDay(day), over, exact });
}

/** /ingest/* → PostHog. Returns null for other paths. */
export async function ingestProxy(request, env, url) {
  if (url.pathname !== '/ingest' && !url.pathname.startsWith('/ingest/')) return null;
  if (!posthogKey(env)) return new Response('not found', { status: 404 });
  const r = region(env);
  const rest = url.pathname.slice('/ingest'.length) || '/';
  const host = rest.startsWith('/static/') || rest.startsWith('/array/') ? r.assets : r.api; // scripts + remote config (replays)
  const headers = new Headers(request.headers);
  headers.delete('cookie');
  headers.set('host', host);
  const ip = request.headers.get('cf-connecting-ip');
  if (ip) headers.set('x-forwarded-for', ip);
  const init = { method: request.method, headers, redirect: 'manual' };
  if (request.method !== 'GET' && request.method !== 'HEAD') init.body = await request.arrayBuffer();
  const res = await fetch(`https://${host}${rest}${url.search}`, init);
  const out = new Headers(res.headers);
  out.delete('set-cookie');
  return new Response(res.body, { status: res.status, statusText: res.statusText, headers: out });
}

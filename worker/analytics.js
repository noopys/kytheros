// PostHog product analytics (added 2026-11-29). Off until env.POSTHOG_KEY is set (a public phc_… key, wrangler.jsonc "vars").
//
// - /api/whoami hands the page its uid (the HttpOnly cookie) plus the PostHog config, and records a server-side
//   `visit_server` event. Ad blockers cannot stop that one, so in PostHog:
//     block rate = 1 - (players with $pageview) / (players with visit_server)
// - /ingest/* relays posthog-js traffic to PostHog from our own domain, so most blockers do not drop it.
//   Cookies are stripped; the client IP is passed on (X-Forwarded-For) so PostHog can geolocate.
import { readUid } from './uid.js';

export const GAME = 'kytheros';
const HOSTS = {
  us: { api: 'us.i.posthog.com', assets: 'us-assets.i.posthog.com', ui: 'https://us.posthog.com' },
  eu: { api: 'eu.i.posthog.com', assets: 'eu-assets.i.posthog.com', ui: 'https://eu.posthog.com' },
};
const region = (env) => HOSTS[String(env.POSTHOG_REGION || 'us').toLowerCase()] || HOSTS.us;
const KEY_RE = /^phc_[A-Za-z0-9_-]{10,80}$/;
// Crawlers that run JS still call /api/whoami, but posthog-js drops their events; skip them here too so they don't read as blocked.
const BOT_RE = /bot|crawl|spider|slurp|headless|lighthouse|pagespeed|preview|facebookexternalhit|embedly|quora link|whatsapp|telegram|discord|slack|python|curl|wget|node-fetch|axios|go-http|java\//i;
export const isBot = (ua) => !ua || BOT_RE.test(ua);
// Only the live sites report: local `wrangler dev`, deploy-gate runs and workers.dev previews stay out of the data.
// The host alone is not enough: `wrangler dev` rewrites request.url to the custom-domain route (e.g. nudge.kytheros.app),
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

/** Server-side capture straight to PostHog (not through a browser, so it cannot be blocked). */
export function captureServer(env, distinctId, event, props = {}, request = null) {
  const key = posthogKey(env);
  if (!key || !distinctId) return Promise.resolve();
  const ip = request && request.headers.get('cf-connecting-ip');
  const body = {
    api_key: key, event, distinct_id: distinctId, timestamp: new Date().toISOString(),
    properties: { game: GAME, $lib: 'kytheros-worker', ...(ip ? { $ip: ip } : {}), ...props },
  };
  return fetch(`https://${region(env).api}/i/v0/e/`, {
    method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(body),
  });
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

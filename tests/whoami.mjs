// /api/whoami: returns the uid cookie to page JS, issuing one on a first visit. No network, no D1.
// Usage: node tests/whoami.mjs
import { build } from 'esbuild';
import { mkdtempSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { UID_RE } from '../worker/uid.js';

// The Worker imports JSON without import attributes, so bundle it first (as wrangler does).
const out = join(mkdtempSync(join(tmpdir(), 'whoami-')), 'worker.mjs');
await build({ entryPoints: [new URL('../worker/index.js', import.meta.url).pathname], bundle: true, format: 'esm', platform: 'neutral', outfile: out, logLevel: 'error' });
const { default: worker } = await import(out);

let fails = 0;
const check = (c, m) => { console.log((c ? '  ok  ' : '  FAIL') + ' ' + m); if (!c) fails++; };

// Stub outbound fetch (PostHog) and record what the Worker sends.
let sent = [];
globalThis.fetch = async (input, init = {}) => {
  sent.push({ url: String(input), init });
  return new Response('{"status":1}', { status: 200, headers: { 'content-type': 'application/json', 'set-cookie': 'ph=1' } });
};
const KEY = 'phc_testkey1234567890';
const ctxs = [];
const ctx = { waitUntil(p) { ctxs.push(p); } };
const envOff = { ASSETS: { fetch: () => new Response('asset') } };
const envOn = { ...envOff, POSTHOG_KEY: KEY };
const settle = () => Promise.all(ctxs.splice(0));
const known = '0b3f6a2e-1c4d-4e5f-8a9b-0c1d2e3f4a5b';
const call = (env, path, { cookie, method = 'GET', body, headers = {} } = {}) => worker.fetch(new Request('https://kytheros.app' + path,
  { method, body, headers: { ...(cookie ? { cookie } : {}), 'cf-connecting-ip': '203.0.113.7', 'user-agent': 'Mozilla/5.0 (Macintosh) Chrome/131 Safari/537.36', ...headers } }), env, ctx);

console.log('== whoami, analytics off (no key) ==');
let r = await call(envOff, '/api/whoami', { cookie: `uid=${known}` });
let body = await r.json(); await settle();
check(r.status === 200 && body.uid === known, 'returns the existing uid');
check(body.posthog === null, 'posthog config is null without a key');
check(sent.length === 0, 'nothing sent to PostHog');
check(/no-store/.test(r.headers.get('cache-control') || ''), 'not cacheable');
check(/uid=0b3f6a2e/.test(r.headers.get('set-cookie') || ''), 'refreshes the cookie (rolling one-year expiry)');
check((await call({ ...envOff, POSTHOG_KEY: 'not-a-key' }, '/api/whoami', { cookie: `uid=${known}` }).then(x => x.json())).posthog === null, 'a malformed key counts as off');

console.log('== whoami, first visit ==');
r = await call(envOff, '/api/whoami');
body = await r.json();
const set = r.headers.get('set-cookie') || '';
check(UID_RE.test(body.uid || ''), 'issues a fresh uid');
check(set.includes(`uid=${body.uid}`), 'Set-Cookie carries the same uid it returned');
check(/HttpOnly/.test(set) && /Domain=kytheros.app/.test(set), 'cookie stays HttpOnly, shared across *.kytheros.app');

console.log('== whoami, odd cookies ==');
r = await call(envOff, '/api/whoami', { cookie: `uid=bad; uid=${known}` });
check((await r.json()).uid === known, 'uid=bad; uid=<valid>: the first valid uid is returned (not null, not a fresh one)');
check(new RegExp('uid=' + known).test(r.headers.get('set-cookie') || ''), 'and that same uid is the one refreshed in Set-Cookie');

console.log('== whoami, analytics on ==');
sent = [];
r = await call(envOn, '/api/whoami?path=%2Farchive', { cookie: `uid=${known}` });
body = await r.json(); await settle();
check(body.posthog && body.posthog.key === KEY && body.posthog.ui === 'https://us.posthog.com', 'returns the key and UI host');
check(sent.length === 1 && sent[0].url === 'https://us.i.posthog.com/i/v0/e/', 'sends one server event to PostHog');
const ev = sent[0] && JSON.parse(sent[0].init.body);
check(ev && ev.event === 'visit_server' && ev.distinct_id === known && ev.api_key === KEY, 'visit_server for this uid');
check(ev && ev.properties.game === 'kytheros' && ev.properties.path === '/archive' && ev.properties.$ip === '203.0.113.7', 'carries game, path and client IP');
sent = [];
await call({ ...envOn, POSTHOG_REGION: 'eu' }, '/api/whoami', { cookie: `uid=${known}` }); await settle();
check(sent[0] && sent[0].url.startsWith('https://eu.i.posthog.com/'), 'POSTHOG_REGION=eu uses the EU host');
check((await call(envOn, '/api/whoami', { cookie: `uid=${known}`, method: 'POST' })).status === 404, 'POST is not routed');
sent = [];
await call(envOn, '/api/whoami', { cookie: `uid=${known}`, headers: { 'user-agent': 'Mozilla/5.0 (compatible; Googlebot/2.1; +http://www.google.com/bot.html)' } }); await settle();
check(sent.length === 0, 'no visit_server for a crawler (would read as blocked)');
for (const ua of ['ia_archiver', 'Mozilla/5.0 (compatible; Google-InspectionTool/1.0)', 'Mediapartners-Google', 'okhttp/4.12.0', 'Apache-HttpClient/4.5', 'libwww-perl/6.72', 'Scrapy/2.11', 'PostmanRuntime/7.39.0', 'Iframely/1.3.1', 'Google-Read-Aloud', 'python-httpx/0.27', 'node']) {
  sent = [];
  await call(envOn, '/api/whoami', { cookie: `uid=${known}`, headers: { 'user-agent': ua } }); await settle();
  check(sent.length === 0, `no visit_server for the crawler/CLI UA "${ua.slice(0, 30)}"`);
}
sent = [];
await call(envOn, '/api/whoami', { cookie: `uid=${known}`, headers: { 'user-agent': 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.0 Mobile/15E148 Safari/604.1' } }); await settle();
check(sent.length === 1, 'visit_server for a real phone browser');

for (const host of ['http://127.0.0.1:8787', 'https://kytheros.madeofgame.workers.dev']) {
  sent = [];
  const res = await worker.fetch(new Request(host + '/api/whoami', { headers: { cookie: `uid=${known}`, 'user-agent': 'Mozilla/5.0 (Macintosh) Chrome/131 Safari/537.36' } }), envOn, ctx);
  const j = await res.json(); await settle();
  check(j.posthog === null && sent.length === 0, `off on ${new URL(host).hostname} even with a key (keeps tests out of the data)`);
}
for (const ip of ['127.0.0.1', '::1', '192.168.1.20', null]) {
  sent = [];
  const headers = { cookie: `uid=${known}`, 'user-agent': 'Mozilla/5.0 (Macintosh) Chrome/131 Safari/537.36', ...(ip ? { 'cf-connecting-ip': ip } : {}) };
  const j = await (await worker.fetch(new Request('https://kytheros.app/api/whoami', { headers }), envOn, ctx)).json(); await settle();
  check(j.posthog === null && sent.length === 0, `off for client IP ${ip || '(none)'} on kytheros.app (wrangler dev rewrites the host)`);
}
sent = [];
await worker.fetch(new Request('https://paxle.kytheros.app/api/whoami', { headers: { cookie: `uid=${known}`, 'cf-connecting-ip': '203.0.113.7', 'user-agent': 'Mozilla/5.0 (Macintosh) Chrome/131 Safari/537.36' } }), envOn, ctx); await settle();
check(sent.length === 1, 'on for a kytheros.app subdomain');

console.log('== /ingest relay ==');
sent = [];
r = await call(envOff, '/ingest/i/v0/e/?ver=1', { method: 'POST', body: 'x' });
check(r.status === 404 && sent.length === 0, 'off without a key');
r = await call(envOn, '/ingest/i/v0/e/?ver=1', { method: 'POST', body: 'payload', cookie: `uid=${known}; other=1` });
check(r.status === 200, 'relays the response status');
check(sent[0] && sent[0].url === 'https://us.i.posthog.com/i/v0/e/?ver=1', 'events go to the API host with the query string');
const h = sent[0] && new Headers(sent[0].init.headers);
check(h && !h.has('cookie'), 'our cookies are not forwarded');
check(h && h.get('x-forwarded-for') === '203.0.113.7', 'client IP forwarded for geolocation');
check(sent[0] && new TextDecoder().decode(sent[0].init.body) === 'payload', 'body forwarded intact');
check(!r.headers.get('set-cookie'), 'PostHog cookies are not passed back, and no uid cookie is attached');
sent = [];
await call(envOn, '/ingest/static/array.js');
check(sent[0] && sent[0].url === 'https://us-assets.i.posthog.com/static/array.js', 'static files go to the assets host');
sent = [];
await call(envOn, `/ingest/array/${KEY}/config`);
check(sent[0] && sent[0].url === `https://us-assets.i.posthog.com/array/${KEY}/config`, 'remote config (session replay settings) goes to the assets host');
sent = [];
await call(envOn, '/ingest/s/?compression=gzip-js', { method: 'POST', body: 'snap' });
check(sent[0] && sent[0].url === 'https://us.i.posthog.com/s/?compression=gzip-js', 'replay snapshots go to the API host');

console.log(fails ? `\n${fails} FAILED` : '\nall ok');
process.exit(fails ? 1 : 0);

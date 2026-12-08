// /preview/<PREVIEW_TOKEN>: private, read-only preview of the next (not yet open) puzzle day, added 2026-11-26.
// PREVIEW_TOKEN is a Worker secret (wrangler secret put PREVIEW_TOKEN), separate from SOURCES_KEY; it only unlocks
// /api/puzzle and /api/guess for one day past the open window (header x-preview-token). The client in preview mode never calls
// /api/score, /api/today, /api/share or /api/feedback, keeps progress in memory, and starts fresh on every load.
import { validDays } from '../src/core.js';
import { isPairPreview, PAIR_PREVIEW } from './pair-preview.js';
import { isRangePage, RANGE_DAY } from './range-preview.js';

const tokenOk = (t, env) => {
  const k = env && env.PREVIEW_TOKEN;
  if (!k || typeof k !== 'string' || k.length < 20 || typeof t !== 'string' || t.length !== k.length) return false;
  let d = 0; for (let i = 0; i < k.length; i++) d |= k.charCodeAt(i) ^ t.charCodeAt(i);
  return d === 0;
};
export const previewHeaderOk = (request, env) => tokenOk(request.headers.get('x-preview-token') || '', env);
/** Highest day a valid preview token may read: one past the open window. */
export const previewMaxDay = (now = Date.now()) => validDays(now)[1] + 1;

const notFound = () => new Response('Not found', { status: 404, headers: { 'content-type': 'text/plain', 'cache-control': 'no-store' } });

export const isFastForward = (path) => /^\/fast-forward\/?$/.test(path);

export async function handlePreview(request, env, url) {
  if (request.method !== 'GET' && request.method !== 'HEAD') return null;
  if (isRangePage(url.pathname)) return previewPage(request, env, url, { day: RANGE_DAY, range: true });
  if (isPairPreview(url.pathname)) return previewPage(request, env, url, PAIR_PREVIEW);
  if (isFastForward(url.pathname)) {
    return previewPage(request, env, url, { day: previewMaxDay(), fastForward: true });
  }
  const m = url.pathname.match(/^\/preview\/([A-Za-z0-9_-]{20,64})\/?$/);
  if (!m) return null;
  if (!tokenOk(m[1], env)) return notFound();
  const [lo] = validDays(Date.now()); const hi = previewMaxDay();
  const want = Number(url.searchParams.get('day'));
  const day = Number.isInteger(want) && want >= lo && want <= hi ? want : hi;
  return previewPage(request, env, url, { day, token: m[1] });
}

async function previewPage(request, env, url, preview) {
  const res = await env.ASSETS.fetch(new Request(new URL('/', url).toString(), { headers: { accept: 'text/html' } }));
  let html = await res.text();
  const inject = `<meta name="robots" content="noindex,nofollow"><meta name="referrer" content="no-referrer">` +
    `<script>window.__KY_PREVIEW=${JSON.stringify(preview)};</script>`;
  html = html.replace(/<meta name="robots"[^>]*>/gi, '').replace('<head>', '<head>' + inject);
  return new Response(request.method === 'HEAD' ? null : html, { headers: { 'content-type': 'text/html; charset=utf-8',
    'cache-control': 'no-store', 'x-robots-tag': 'noindex, nofollow', 'referrer-policy': 'no-referrer' } });
}

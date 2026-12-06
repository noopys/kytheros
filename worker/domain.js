// Domain routing (added 2026-11-18): https://kytheros.app is the canonical home.
// - www.kytheros.app -> 301 to apex (same path + query).
// - kytheros.madeofgame.workers.dev (old home):
//     /api/*            served as before (open tabs / old clients keep working; POST can't be safely redirected)
//     /r/*, /s/*        handled as before (click counted on the old host), then 302 to old /?ref=..., which hops below
//     browser page loads  tiny migration page: copies localStorage to kytheros.app via URL fragment (one time), then replaces location
//     everything else   (bots, crawlers, assets, HEAD, non-HTML) plain 301 to https://kytheros.app + same path + query
export const CANONICAL_HOST = 'kytheros.app';
export const CANONICAL = 'https://' + CANONICAL_HOST;
const OLD_HOSTS = new Set(['kytheros.madeofgame.workers.dev']);
const BOT_RE = /bot|crawl|spider|slurp|bingpreview|facebookexternalhit|meta-externalagent|embedly|quora link|outbrain|pinterest|vkshare|w3c_validator|whatsapp|telegram|discord|slack|skype|redditbot|applebot|yandex|baidu|duckduck|semrush|ahrefs|lighthouse|pagespeed|google-|curl|wget|python|httpx|go-http|java\/|okhttp|axios|node-fetch|undici|libwww|scrapy|preview/i;
// Google Search Console's Change of Address validator fetches the old homepage with a browser-like UA/Accept,
// so it used to get the 200 migration page. Googlebot UAs already match BOT_RE and 301; Google's network
// (ASN 15169 + Cloud 396982, plus 19527/36040/43515) always gets a plain 301 instead.
const GOOGLE_ASNS = new Set([15169, 396982, 19527, 36040, 43515]);

const permanent = (url) => new Response(null, { status: 301, headers: { location: CANONICAL + url.pathname + url.search, 'cache-control': 'public, max-age=86400' } });

function isBrowserPageLoad(request) {
  if (request.method !== 'GET') return false;
  const ua = request.headers.get('User-Agent') || '';
  if (!ua || BOT_RE.test(ua)) return false;
  const accept = request.headers.get('Accept') || '';
  const mode = request.headers.get('Sec-Fetch-Mode');
  if (mode && mode !== 'navigate') return false;
  return accept.includes('text/html');
}

function migrationPage(url) {
  const dest = CANONICAL + url.pathname + url.search;
  const esc = (s) => s.replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;');
  // Reads the old origin's saved game (key kytheros:v1) and hands it to kytheros.app in the fragment (never sent to any server).
  const js = `(function(){var d=${JSON.stringify(dest)},h='';try{var raw=localStorage.getItem('kytheros:v1');var r=document.referrer||'';try{if(new URL(r).host===location.host)r='';}catch(e){}var p={v:1,r:r};if(raw){p.s=raw;}var b=btoa(unescape(encodeURIComponent(JSON.stringify(p)))).replace(/\\+/g,'-').replace(/\\//g,'_').replace(/=+$/,'');h='#kmig='+b;}catch(e){}location.replace(d+h);})();`;
  return new Response(`<!doctype html><html lang="en"><head><meta charset="utf-8"><title>Kytheros has moved to kytheros.app</title>
<meta name="robots" content="noindex"><link rel="canonical" href="${esc(dest)}"><meta name="viewport" content="width=device-width,initial-scale=1">
<noscript><meta http-equiv="refresh" content="0;url=${esc(dest)}"></noscript>
<style>body{margin:0;background:#0b1030;color:#e9ecff;font:16px system-ui,sans-serif;display:grid;place-items:center;min-height:100vh}a{color:#f7c531}</style>
</head><body><p>Kytheros has moved to <a href="${esc(dest)}">kytheros.app</a>…</p><script>${js}</script></body></html>`, {
    status: 200,
    headers: { 'content-type': 'text/html; charset=utf-8', 'cache-control': 'no-store', 'x-robots-tag': 'noindex' },
  });
}

/** Returns a Response for host-level routing, or null to continue with normal handling. */
export function routeHost(request, url) {
  const host = url.hostname;
  if (host === 'www.' + CANONICAL_HOST) return permanent(url);
  if (!OLD_HOSTS.has(host)) return null;
  const p = url.pathname;
  if (p.startsWith('/api/') || /^\/(r|s)\/[^/]+\/?$/.test(p)) return null;
  if (p === '/google005493f7c8060400.html' || p === '/googlec9a5383b681ae95e.html') return null; // keep Search Console HTML files verified (old property + new)
  if (GOOGLE_ASNS.has(Number(request.cf?.asn))) return permanent(url);
  if (isBrowserPageLoad(request)) return migrationPage(url);
  return permanent(url);
}

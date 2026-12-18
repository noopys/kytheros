// Games carousel network (kytheros.app/carousel). One list, served fresh to every carousel:
//   GET /carousel                 the page for other developers (how it works + the two-line tag + copy-for-LLM instructions)
//   GET /carousel/games?game=NAME[&link=URL&image=URL&description=TEXT]  which games to show on that game's results screen (JSON, CORS
//                                 open, never cached). Logs one "view" per game shown and records the game in carousel_sites,
//                                 with the picture and line of text it wants on its own card (its link preview when left out).
//   GET /carousel/go?from=&to=    counted click, then a redirect to the game
//   GET /carousel/art/<id>.svg    drawn card art for games that have it
//   GET /carousel/img/<id>        the game's link-preview picture (its og:image), fetched once a day and served from here
//   GET /carousel/stats?key=      who sends players to whom, and which sites use the carousel (SOURCES_KEY)
//   GET /carousel/<4 letters>    the same page, with one click counted for that code (links Logan hands out)
//   POST /carousel/stats/show?key=&src=&on=1|0   put an outside game into everyone's rows, or take it out
// The embed itself is /carousel.js (public/, written by scripts/build-data.mjs from src/game-carousel.js + src/carousel-embed.js).
import '../src/game-carousel.js';
import PAGE from './carousel-page.json';
import { isBot } from './analytics.js';

const ORIGIN = 'https://kytheros.app';
const CRAWLER = /bot|crawl|spider|slurp|lighthouse|pagespeed|preview|facebookexternalhit|embedly|quora link|whatsapp|telegram|discord|slack|inspectiontool|mediapartners|ia_archiver|archive\.org|iframely|scrapy/i;
const { GAMES, ART } = globalThis.GameCarousel;

// Every game in the network. hosts: the sites that count as that game (to leave it out of its own row and credit its clicks).
// To add a game: add it here (and to GAMES in src/game-carousel.js if it should also be in the built-in fallback list).
const HOSTS = { kytheros: ['kytheros.app'], paxle: ['paxle.kytheros.app'], speedometer: ['speedometer.kytheros.app'], standard: ['standard.kytheros.app'], ladder: ['ladder.kytheros.app'], contexto: ['contexto.me'], kabloom: ['kabloom.io'] };
const NETWORK = GAMES.map((g) => ({ ...g, hosts: HOSTS[g.id] || [new URL(g.url).hostname] }));
const BY_ID = new Map(NETWORK.map((g) => [g.id, g]));
// Pinned: shown first in every row (before Logan's own games) until `until`, then the normal order comes back by itself.
// The entry stays here afterwards so links already handed out keep redirecting; delete it any time after it ends.
const PINNED = [
  // Five Flags was pinned first on 2026-12-15, then Logan took the pin off the same morning; it now shows as a normal
  // outside game (carousel_sites 'five-flags', approved). Kept here, already ended, so links handed out during the pin still redirect.
  { id: 'fiveflags', name: 'Five Flags', kicker: 'Name the country each flag is in', url: 'https://fiveflags.gg/', image: 'https://fiveflags.gg/og-v5.jpg',
    hosts: ['fiveflags.gg'], outside: true, until: Date.parse('2026-12-15T17:00:00Z') },
];
const PIN_BY_ID = new Map(PINNED.map((g) => [g.id, g]));
// Card pictures: each game's link-preview image. Known ones are listed; for the rest the og:image on the game's home page is used.
const PREVIEW = { kytheros: 'https://kytheros.app/og-v2.png', paxle: 'https://paxle.kytheros.app/og-v2.png', standard: 'https://standard.kytheros.app/og.png' };

// Which games to show to a given requester, and in what order. This is the one place to change the rules.
//  - Rank: each game's score is the players it sent to other games through its own carousel (clicks out, from= on /go)
//    over the last 28 days, with recent days counting more (a day's clicks count half as much a week later).
//  - Click spam: a click only counts when that game's row actually showed that card that day (clicks are capped at
//    views for each from/to pair per day), and clicks to itself never count.
//  - New games: for their first 7 days (from the first time they call the carousel) they get a score boost on top of
//    their clicks. The boost starts equal to the top game's score and fades evenly to nothing over the 7 days, so a new
//    game with no clicks starts near the front and then has to earn its place. Games that were in the carousel when it
//    launched (first seen before LAUNCH) never got a boost: they joined an empty carousel, not a running one.
//  - One-time boost (Logan's call, Dec 17): Ladder and Paxle count as if each sent 50 players on Dec 18. It fades like
//    real clicks (half a week later) and ends on Dec 25. Ladder also gets 100 more from Dec 18, 7:36 AM PT, for a week,
//    and Kytheros loses 50 over the same week (a one-time penalty, Logan's call).
//  - Every game ranks on the same score, Logan's own included; ties keep list order.
//  - Never the requester itself. Outside games show on their own (Logan's call, Dec 17) once they call from their real site
//    (confirmed, with a link); Logan can take one out from the stats page. carousel_sites.approved: 1 shown, 0 not yet, -1 taken out.
const RANK_DAYS = 28, HALF_LIFE_DAYS = 7, NEW_DAYS = 7, LAUNCH = Date.parse('2026-12-14T12:00:00Z');
const EXTRA = [
  { ids: ['ladder', 'paxle'], clicks: 50, from: Date.parse('2026-12-18T01:30:00Z'), until: Date.parse('2026-12-25T01:30:00Z') },
  { ids: ['ladder'], clicks: 100, from: Date.parse('2026-12-18T15:36:00Z'), until: Date.parse('2026-12-25T15:36:00Z') },
  { ids: ['kytheros'], clicks: -50, from: Date.parse('2026-12-18T15:37:00Z'), until: Date.parse('2026-12-25T15:37:00Z') },
];
async function pickGames(who, env) {
  const [sites, rank] = await Promise.all([joinedGames(env), rankInfo(env)]);
  const network = NETWORK.map((g) => withOwnLook(g, sites.get(g.id)));
  const outside = [...sites.values()].filter((r) => r.approved > 0 && !BY_ID.has(r.src) && !isRetired(r.src, r.actual) && r.url && !isDevHost(hostOf(r.url)) && !isDevHost(r.actual)).map(outsideGame);
  // A pinned game never shows in its own row: matched by id, by the site the request came from, or by the name it sent.
  const isPinSelf = (g) => g.id === who.src || g.id === who.fromSite || g.hosts.includes(who.actual) || g.hosts.includes(who.src) || slug(g.name) === who.src || g.id === slug(who.src);
  const pins = PINNED.filter((g) => Date.now() < g.until && !isPinSelf(g));
  const pinned = (g) => pins.some((p) => p.id === g.id || (g.hosts || []).some((h) => p.hosts.includes(h)));
  const list = [...network, ...outside].filter((g) => g.id !== who.src && g.id !== who.fromSite && !pinned(g));
  const now = Date.now(), extra = (g) => EXTRA.reduce((t, e) => t + (e.ids.includes(g.id) && now >= e.from && now < e.until
    ? e.clicks * Math.pow(0.5, (now - e.from) / 864e5 / HALF_LIFE_DAYS) : 0), 0);
  const clicks = (g) => (rank.score.get(g.id) || 0) + extra(g);
  const top = Math.max(1, ...list.map((g) => rank.score.get(g.id) || 0)); // real clicks only (not the one-time boost); at least 1, so a new game still moves up when nobody has clicks yet
  const boost = (g) => {
    const first = rank.firstSeen.get(g.id), age = first && first >= LAUNCH ? (Date.now() - first) / 864e5 : Infinity;
    return age < NEW_DAYS ? top * (1 - age / NEW_DAYS) : 0;
  };
  const ordered = list.map((g, i) => [g, clicks(g) + boost(g), i]).sort((x, y) => y[1] - x[1] || x[2] - y[2]).map((x) => x[0]);
  const out = [...pins, ...ordered]; out.sites = sites.state || 'live';
  return out;
}
// Each game's score (players it sent out, recent days weighted more) and when it first called the carousel.
let lastRank = null;
async function rankInfo(env) {
  const out = { score: new Map(), firstSeen: new Map() };
  if (!env.DB) return out;
  try {
    const since = new Date(Date.now() - (RANK_DAYS - 1) * 864e5).toISOString().slice(0, 10);
    const [clicks, seen] = await Promise.all([
      env.DB.prepare(`SELECT c.day, c.src, MIN(c.n, COALESCE(v.n, 0)) AS n FROM carousel_counts c
        LEFT JOIN carousel_counts v ON v.kind = 'view' AND v.day = c.day AND v.src = c.src AND v.dst = c.dst
        WHERE c.kind = 'click' AND c.day >= ?1 AND c.src != c.dst`).bind(since).all(),
      env.DB.prepare('SELECT src, first_seen FROM carousel_sites').all(),
    ]);
    const today = Date.parse(new Date().toISOString().slice(0, 10));
    for (const x of clicks.results || []) {
      const age = Math.max(0, (today - Date.parse(x.day)) / 864e5);
      out.score.set(x.src, (out.score.get(x.src) || 0) + x.n * Math.pow(0.5, age / HALF_LIFE_DAYS));
    }
    for (const x of seen.results || []) out.firstSeen.set(x.src, x.first_seen);
    lastRank = out;
  } catch (e) { console.error('carousel: reading ranking failed', String(e && e.message || e)); return lastRank || out; /* the last good one, else list order */ }
  return out;
}
// Games that added the tag, keyed by src. Read once per request; empty when the database isn't there.
// A failed read used to return an empty list, which silently dropped every outside game (Five Flags) from that request's row.
// Now it tries twice and, if the database still fails, reuses the last list this Worker read successfully.
let lastSites = null;
async function joinedGames(env) {
  if (!env.DB) return new Map();
  for (let i = 0; i < 2; i++) {
    try {
      if (i) await ensure(env).catch(() => {}); // only after a failed read: the tables exist, and the check costs a trip to the database
      const r = await env.DB.prepare('SELECT src, claimed, actual, verified, url, image, description, page_image, page_description, approved FROM carousel_sites WHERE approved = 1 OR image IS NOT NULL OR description IS NOT NULL').all();
      lastSites = new Map((r.results || []).map((x) => [x.src, x]));
      lastSites.state = i ? 'retry' : 'live';
      return lastSites;
    } catch (e) { console.error('carousel: reading joined games failed (try ' + (i + 1) + ')', String(e && e.message || e)); }
  }
  const kept = new Map(lastSites || []); kept.state = lastSites ? 'cached' : 'none';
  return kept;
}
// A network game uses the picture and description its own tag sent, but only when that came from its real site.
function withOwnLook(g, r) {
  if (!r || !r.verified || !g.hosts.includes(r.actual)) return g;
  return { ...g, kicker: r.description || g.kicker, image: r.image || null };
}
function outsideGame(r) {
  return { id: r.src, name: r.claimed || r.src, kicker: r.description || r.page_description || '', url: r.url, image: r.image || r.page_image || null, hosts: [r.actual], outside: true };
}
const imgUrl = (g) => `${ORIGIN}/carousel/img/${encodeURIComponent(g.id)}` + (g.image ? `?v=${hash(g.image)}` : '');
const hash = (s) => { let h = 0; for (let i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) | 0; return (h >>> 0).toString(36); };
const httpsUrl = (s) => { try { const u = new URL(String(s || '').trim()); return u.protocol === 'https:' && u.href.length <= 500 ? u.href : ''; } catch { return ''; } };
const text = (s, n) => String(s || '').replace(/[\u0000-\u001f<>]/g, ' ').replace(/\s+/g, ' ').trim().slice(0, n);

const hostOf = (s) => { try { return new URL(s).hostname.toLowerCase().replace(/^www\./, ''); } catch { return ''; } };
// A developer's own machine or private network (a game being tested before it goes live). Requests from these are never
// recorded and their clicks never count, so a game under test never joins, shows or ranks; it joins from its real site.
const isDevHost = (h) => { h = String(h || '').toLowerCase().replace(/^\[|\]$/g, '');
  return !!h && (h === 'localhost' || h.endsWith('.localhost') || h.endsWith('.local') || h.endsWith('.test') || h.endsWith('.internal')
    || h === '0.0.0.0' || h === '::1' || /^127\./.test(h) || /^10\./.test(h) || /^192\.168\./.test(h) || /^172\.(1[6-9]|2\d|3[01])\./.test(h)
    || /^169\.254\./.test(h) || /^f[cd][0-9a-f]{2}:/.test(h) || /^fe80:/.test(h)); };
const idForHost = (h) => { for (const g of NETWORK) if (g.hosts.includes(h)) return g.id; return ''; };
const clean = (s) => String(s || '').toLowerCase().replace(/[^a-z0-9.\-]/g, '').slice(0, 80);
const today = () => new Date().toISOString().slice(0, 10);
const CORS = { 'access-control-allow-origin': '*', 'access-control-allow-methods': 'GET, OPTIONS', 'access-control-max-age': '86400' };
const jsonRes = (body, status = 200) => new Response(JSON.stringify(body), { status, headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store', ...CORS } });
const html = (s, cache = 'public, max-age=300') => new Response(s, { headers: { 'content-type': 'text/html; charset=utf-8', 'cache-control': cache } });

// Who is asking: the game the tag names (a game name like "Wordy", or a URL), and the site the request really came from
// (Origin, else Referer). src is the key used for counts: a network game's id, else a slug of the name or host.
const slug = (s) => String(s || '').toLowerCase().normalize('NFKD').replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 60);
const label = (s) => String(s || '').replace(/[^\p{L}\p{N} .,'&!?:-]/gu, '').trim().slice(0, 80);
const idForName = (n) => { const k = slug(n); for (const g of NETWORK) if (k && (k === g.id || k === slug(g.name))) return g.id; return ''; };
function requester(request, url) {
  const raw = (url.searchParams.get('game') || '').trim();
  const isUrl = /^https?:\/\//i.test(raw);
  const actual = hostOf(request.headers.get('origin') || '') || hostOf(request.headers.get('referer') || '');
  if (isUrl && hostOf(raw) === 'kytheros.app' && /^\/carousel\/?$/.test((() => { try { return new URL(raw).pathname; } catch { return ''; } })())) {
    return { src: 'carousel-page', claimed: 'Carousel page', actual: clean(actual), verified: 1 };
  }
  const claimedHost = isUrl ? hostOf(raw) : '';
  const known = isUrl ? idForHost(claimedHost) : idForName(raw);
  const fromSite = idForHost(actual);
  const src = known || fromSite || (isUrl ? clean(claimedHost) : slug(raw)) || clean(actual) || 'unknown';
  // Confirmed when the site the request came from matches the game it claims to be (for a new game: any real site).
  const g = BY_ID.get(src);
  const verified = actual ? (g ? (g.hosts.includes(actual) ? 1 : 0) : (!isUrl || claimedHost === actual ? 1 : 0)) : 0;
  const opt = (n) => { const v = url.searchParams.get(n) || ''; return /^\s*optional\b/i.test(v) ? '' : v; }; // "optional" left in the tag = use the link preview
  const image = httpsUrl(opt('image')), description = text(opt('description'), 120);
  // Where players go: the game's own page (link=) when it is on the site the request came from; else that site's home page.
  // A request with no Origin/Referer (sent from a server) can still give its link; the site is then taken from the link, unconfirmed.
  const link = httpsUrl(opt('link')), linkHost = hostOf(link);
  const sameSite = (a, b) => !!a && !!b && (a === b || a.endsWith('.' + b) || b.endsWith('.' + a));
  let home = '', site = actual;
  if (!g) {
    if (link && (!actual || sameSite(linkHost, actual))) { home = link; site = actual || linkHost; }
    else if (actual) home = `https://${clean(actual)}/`;
  }
  const dev = isDevHost(actual) || (!actual && isDevHost(hostOf(opt('link')))); // testing on localhost or a private network
  return { src, claimed: label(isUrl ? claimedHost : raw) || src, actual: clean(site), verified, fromSite, image, description, home, dev };
}

// Tables are created on first use (same SQL as migrations/0021_carousel.sql, which is safe to apply later).
let ready = null;
function ensure(env) {
  if (!ready) ready = env.DB.batch([
    env.DB.prepare('CREATE TABLE IF NOT EXISTS carousel_counts (day TEXT NOT NULL, kind TEXT NOT NULL, src TEXT NOT NULL, dst TEXT NOT NULL, n INTEGER NOT NULL DEFAULT 0, PRIMARY KEY (day, kind, src, dst))'),
    env.DB.prepare('CREATE TABLE IF NOT EXISTS carousel_links (code TEXT PRIMARY KEY, clicks INTEGER NOT NULL DEFAULT 0, first_click INTEGER NOT NULL, last_click INTEGER NOT NULL)'),
    env.DB.prepare('CREATE TABLE IF NOT EXISTS carousel_sites (src TEXT PRIMARY KEY, claimed TEXT, actual TEXT, verified INTEGER NOT NULL DEFAULT 0, first_seen INTEGER NOT NULL, last_seen INTEGER NOT NULL, loads INTEGER NOT NULL DEFAULT 0, url TEXT, image TEXT, description TEXT, page_image TEXT, page_description TEXT, approved INTEGER NOT NULL DEFAULT 0)'),
  ]).catch((e) => { ready = null; throw e; });
  return ready;
}
const bump = (env, kind, src, dst) => env.DB.prepare('INSERT INTO carousel_counts (day, kind, src, dst, n) VALUES (?1, ?2, ?3, ?4, 1) ON CONFLICT (day, kind, src, dst) DO UPDATE SET n = n + 1').bind(today(), kind, src, dst);

// The same test as isDevHost, for a site already stored (rows recorded from a test machine before it was filtered).
const DEV_SQL = "(actual = 'localhost' OR actual LIKE '%.localhost' OR actual LIKE '%.local' OR actual LIKE '%.test' OR actual LIKE '127.%' OR actual LIKE '10.%' OR actual LIKE '192.168.%' OR actual = '0.0.0.0')";
async function logViews(env, who, shown) {
  await ensure(env).catch((e) => console.error('carousel ensure failed before recording', who.src, e)); // the tables exist already; don't let this stop a new game being recorded
  const now = Date.now(), verified = who.verified ? 1 : 0, trusted = !BY_ID.has(who.src) || verified === 1;
  await env.DB.batch([
    ...shown.map((g) => bump(env, 'view', who.src, g.id)),
    // The first site to use a name keeps it: only requests from that same site can change its name, link, picture or text.
    env.DB.prepare(`INSERT INTO carousel_sites (src, claimed, actual, verified, first_seen, last_seen, loads, url, image, description, approved) VALUES (?1, ?2, ?3, ?4, ?5, ?5, 1, ?6, ?7, ?8, AUTO)
      ON CONFLICT (src) DO UPDATE SET last_seen = ?5, loads = loads + 1, first_seen = CASE WHEN ?9 = -1 AND DEVROW THEN ?5 ELSE first_seen END,
        claimed = CASE WHEN same THEN ?2 ELSE claimed END, url = CASE WHEN same AND ?6 IS NOT NULL THEN ?6 ELSE url END,
        image = CASE WHEN same THEN ?7 ELSE image END, description = CASE WHEN same THEN ?8 ELSE description END,
        actual = CASE WHEN ?9 = 1 OR COALESCE(actual, '') = '' THEN ?3 ELSE actual END, verified = CASE WHEN same THEN MAX(verified, ?4) ELSE verified END,
        approved = CASE WHEN approved = 0 AND same AND AUTO = 1 THEN 1 ELSE approved END`
      // A network game (?9 = 1 or 0) can only be changed from its real site; any other game by the site that first used its name (?9 = -1).
      .replace(/\bsame\b/g, `(?9 = 1 OR (?9 = -1 AND (COALESCE(actual, '') = '' OR actual = ?3 OR ${DEV_SQL})))`).replace('DEVROW', DEV_SQL).replace(/\bAUTO\b/g, '?10').replace("COALESCE(actual, '') = '' THEN ?3", `COALESCE(actual, '') = '' OR (?9 = -1 AND ${DEV_SQL}) THEN ?3`))
      // A network game's picture and line are only kept when the request came from its real site.
      .bind(who.src, who.claimed, who.actual, verified, now, who.home || null, (trusted && who.image) || null, (trusted && who.description) || null, BY_ID.has(who.src) ? verified : -1,
        // Shown on its own: an outside game confirmed from its real site with a link, and not one Logan retired.
        !BY_ID.has(who.src) && !isRetired(who.src, who.actual) && verified === 1 && who.home ? 1 : 0),
  ]);
}

function artSvg(id) {
  const a = ART[id]; if (!a) return null;
  return a.replace('<svg ', '<svg xmlns="http://www.w3.org/2000/svg" ').replace(' aria-hidden="true" focusable="false"', '');
}

// The game's preview picture, cached at the edge for a day. Falls back to the drawn art (or a 404) when there is none.
async function findPreview(g) {
  if (g.image) return g.image;
  if (PREVIEW[g.id]) return PREVIEW[g.id];
  const r = await fetch(g.url, { headers: { 'user-agent': 'Mozilla/5.0 (compatible; KytherosCarousel/1.0; +https://kytheros.app/carousel)', accept: 'text/html' }, cf: { cacheTtl: 86400, cacheEverything: true }, redirect: 'follow' });
  if (!r.ok) return null;
  const head = (await r.text()).slice(0, 200000);
  const m = head.match(/<meta[^>]+(?:property|name)=["'](?:og:image|twitter:image)["'][^>]*>/i);
  const c = m && m[0].match(/content=["']([^"']+)["']/i);
  if (!c) return null;
  try { const u = new URL(c[1].replace(/&amp;/g, '&'), r.url || g.url); return u.protocol === 'https:' ? u.href : null; } catch { return null; }
}
async function previewImage(request, env, ctx, id) {
  const g = await gameById(env, id);
  if (!g) return new Response('not found', { status: 404 });
  const cache = caches.default, key = new Request(imgUrl(g));
  const hit = await cache.match(key);
  if (hit) return hit;
  let res = null;
  try {
    const src = await findPreview(g);
    if (src) {
      const r = await fetch(src, { cf: { cacheTtl: 86400, cacheEverything: true } });
      const type = r.headers.get('content-type') || '';
      const len = +(r.headers.get('content-length') || 0);
      if (r.ok && /^image\/(png|jpe?g|webp|gif|avif)/i.test(type) && len < 3e6) {
        res = new Response(r.body, { headers: { 'content-type': type, 'cache-control': 'public, max-age=86400', ...CORS } });
      }
    }
  } catch {}
  if (!res) {
    const svg = artSvg(id);
    res = svg ? new Response(svg, { headers: { 'content-type': 'image/svg+xml', 'cache-control': 'public, max-age=3600', ...CORS } }) : new Response('not found', { status: 404, headers: { 'cache-control': 'public, max-age=3600' } });
  }
  ctx.waitUntil(cache.put(key, res.clone()).catch(() => {}));
  return res;
}

// A game's link preview (og:image and og:description), read from its home page.
async function pagePreview(pageUrl) {
  const r = await fetch(pageUrl, { headers: { 'user-agent': 'Mozilla/5.0 (compatible; KytherosCarousel/1.0; +https://kytheros.app/carousel)', accept: 'text/html' }, redirect: 'follow' });
  if (!r.ok) return {};
  const head = (await r.text()).slice(0, 200000);
  const meta = (names) => { for (const n of names) { const m = head.match(new RegExp(`<meta[^>]+(?:property|name)=["']${n}["'][^>]*>`, 'i')); const c = m && m[0].match(/content=["']([^"']*)["']/i); if (c && c[1]) return c[1].replace(/&amp;/g, '&').replace(/&quot;/g, '"').replace(/&#39;/g, "'"); } return ''; };
  let image = meta(['og:image', 'twitter:image']);
  try { image = image ? httpsUrl(new URL(image, r.url || pageUrl).href) : ''; } catch { image = ''; }
  return { image, description: text(meta(['og:description', 'twitter:description', 'description']), 120) };
}

// Any game a card can point at: a network game, or an outside game Logan has turned on.
// Games taken out of the carousel (Logan, Dec 15). Kept only so a click from a page that still shows the old card lands on the game.
const isRetired = (id, host) => RETIRED.has(id) || [...RETIRED.values()].some((g) => g.id === slug(id) || g.hosts.includes(host) || g.hosts.includes(id));
const RETIRED = new Map([
  ['contexto', { id: 'contexto', name: 'Contexto', url: 'https://contexto.me/', hosts: ['contexto.me'] }],
  ['kabloom', { id: 'kabloom', name: 'Kabloom', url: 'https://kabloom.io/', hosts: ['kabloom.io'] }],
  ['nudge', { id: 'nudge', name: 'Nudge', url: 'https://nudge.kytheros.app/', own: true, hosts: ['nudge.kytheros.app'] }],
]);
async function gameById(env, id) {
  const sites = await joinedGames(env);
  if (BY_ID.has(id)) return withOwnLook(BY_ID.get(id), sites.get(id));
  if (PIN_BY_ID.has(id)) return PIN_BY_ID.get(id);
  if (RETIRED.has(id)) return RETIRED.get(id);
  const r = sites.get(id);
  return r && r.approved > 0 && r.url ? outsideGame(r) : null;
}

function keyOk(url, env) {
  const key = url.searchParams.get('key') || '', want = env.SOURCES_KEY || '';
  if (!want || key.length !== want.length) return false;
  let x = 0; for (let i = 0; i < want.length; i++) x |= key.charCodeAt(i) ^ want.charCodeAt(i);
  return x === 0;
}

const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const name = (id) => (BY_ID.get(id) || {}).name || id;

async function stats(env, url) {
  await ensure(env);
  const days = Math.min(365, Math.max(1, parseInt(url.searchParams.get('days') || '30', 10) || 30));
  const since = new Date(Date.now() - (days - 1) * 864e5).toISOString().slice(0, 10);
  const [pairs, sites] = await Promise.all([
    env.DB.prepare(`SELECT src, dst, SUM(CASE WHEN kind='view' THEN n ELSE 0 END) AS views, SUM(CASE WHEN kind='click' THEN n ELSE 0 END) AS clicks
      FROM carousel_counts WHERE day >= ?1 GROUP BY src, dst ORDER BY clicks DESC, views DESC`).bind(since).all().then((r) => r.results || []),
    env.DB.prepare('SELECT * FROM carousel_sites ORDER BY first_seen DESC').all().then((r) => r.results || []),
  ]);
  if (url.searchParams.get('format') === 'json') return jsonRes({ days, since, pairs, sites });
  const sent = new Map(), got = new Map();
  for (const p of pairs) { sent.set(p.src, (sent.get(p.src) || 0) + p.clicks); got.set(p.dst, (got.get(p.dst) || 0) + p.clicks); }
  const ids = [...new Set([...sent.keys(), ...got.keys()])].sort((a, b) => (got.get(b) || 0) - (got.get(a) || 0));
  const d = (ms) => new Date(ms).toISOString().slice(0, 16).replace('T', ' ') + ' UTC';
  const t = (head, rows) => `<table><tr>${head.map((h) => `<th>${h}</th>`).join('')}</tr>${rows.join('') || `<tr><td colspan="${head.length}" class="m">Nothing yet</td></tr>`}</table>`;
  return html(`<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="robots" content="noindex">
<title>Carousel stats</title><style>body{margin:0;background:#0b1030;color:#e9ecff;font:15px/1.5 system-ui,sans-serif}main{max-width:760px;margin:0 auto;padding:24px 16px 48px}
h1{color:#ffd23f;font-size:22px}h2{color:#b9b3ff;font-size:17px;margin-top:28px}table{border-collapse:collapse;width:100%;background:#1a1f45;border:2px solid #3a4378;border-radius:10px;overflow:hidden}
th,td{text-align:left;padding:7px 10px;border-bottom:1px solid #2a3270}th{color:#a3a9d6;font-weight:600}td.r,th.r{text-align:right}.m{color:#a3a9d6}a{color:#8fd3ff}td img{display:block;width:96px;aspect-ratio:1.91;object-fit:cover;border-radius:6px;margin-bottom:4px}button{font:inherit;padding:4px 10px;border-radius:8px;border:2px solid #3a4378;background:#262c5c;color:#e9ecff;cursor:pointer}</style></head><body><main>
<h1>Games carousel stats</h1><p class="m">Last ${days} days (since ${since}). Clicks are players sent from one game to another; views are times a game was shown.</p>
<h2>Sites using the carousel (${sites.length})</h2>${t(['Game or site', 'Seen from', 'First seen', 'Last seen', 'Loads', 'In rows'], sites.map((s) => {
  const known = BY_ID.has(s.src), pic = s.image || s.page_image, line = s.description || s.page_description;
  const show = known || s.src === 'carousel-page' ? '<span class="m">-</span>'
    : `<form method="post" action="/carousel/stats/show?key=${encodeURIComponent(url.searchParams.get('key') || '')}&amp;src=${encodeURIComponent(s.src)}&amp;on=${s.approved > 0 ? 0 : 1}"><button>${s.approved > 0 ? 'Take out' : 'Show it'}</button></form>`;
  return `<tr><td>${pic ? `<img src="${esc(pic)}" alt="" loading="lazy" referrerpolicy="no-referrer">` : ''}<b>${esc(known ? name(s.src) : (s.claimed || s.src))}</b>${line ? `<br><span class="m">${esc(line)}</span>` : ''}</td><td>${s.url ? `<a href="${esc(s.url)}" rel="noopener noreferrer" target="_blank">${esc(s.actual)}</a>` : esc(s.actual || '?')}${s.verified ? '' : ' <span class="m">(not confirmed)</span>'}</td><td>${d(s.first_seen)}</td><td>${d(s.last_seen)}</td><td class="r">${s.loads}</td><td>${show}</td></tr>`;
}))}
<p class="m">Outside games appear in everyone's rows only after you press Show it. Their card uses the picture and line their tag sends, or their page's link preview.</p>
<h2>Players sent and received</h2>${t(['Game', 'Sent', 'Received'], ids.map((id) => `<tr><td>${esc(name(id))}</td><td class="r">${sent.get(id) || 0}</td><td class="r">${got.get(id) || 0}</td></tr>`))}
<h2>From each game to each game</h2>${t(['From', 'To', 'Views', 'Clicks'], pairs.map((p) => `<tr><td>${esc(name(p.src))}</td><td>${esc(name(p.dst))}</td><td class="r">${p.views}</td><td class="r">${p.clicks}</td></tr>`))}
<p class="m">Change the window with &amp;days=7 or &amp;days=90. Raw data: &amp;format=json.</p></main></body></html>`, 'no-store');
}

// kytheros.app/carousel-adds: tracked link clicks, then every game that uses the carousel. Open to anyone (Logan's call).
// One entry per site: rows for the same site (e.g. a game that called by name and later by address) are merged, and
// requests with no game name and no site are left out. Each game shows the players it sent out and the players it got.
// kytheros.app/carousel/privacy: what the carousel records, linked from /carousel. Keep it true when the recording changes.
const privacyPage = () => `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>Games carousel privacy · Kytheros</title><meta name="description" content="What the games carousel records: no player data, only daily counts of clicks and card views.">
<link rel="canonical" href="${ORIGIN}/carousel/privacy"><link rel="icon" href="/favicon.svg" type="image/svg+xml">
<style>html{background:#0b1030}body{margin:0;color:#eef0ff;font:500 17px/1.5 ui-rounded,system-ui,sans-serif}main{max-width:620px;margin:0 auto;padding:28px 16px 40px}
h1{font-size:24px;color:#ffd23f;margin:0 0 6px}h2{font-size:18px;color:#b9b3ff;margin:24px 0 6px}p{margin:0 0 10px}.m{color:#a3a9d6;font-size:15px}a{color:#8fd3ff}</style></head><body><main>
<h1>Games carousel privacy</h1>
<h2>Nothing about players</h2><p>The carousel keeps no information about the people who see it or click it. It sets no cookies and stores no IP addresses, accounts or device IDs.</p>
<h2>What we count</h2><p>Each day we count how many times each game's carousel showed another game's card, and how many clicks went from one game to another. These are totals only.</p>
<h2>What we keep about each game</h2><p>For each game that uses the carousel: its name, website and link, the picture and description it sends, when it first and last loaded the carousel, and how many times. This ranks the games, and the totals are shown at <a href="/carousel-adds">kytheros.app/carousel-adds</a>.</p>
<h2>Other games</h2><p>A card takes you to that game's own site, where its own privacy policy applies.</p>
<p class="m"><a href="/carousel">Back to the games carousel</a></p></main></body></html>`;

async function adds(env, url) {
  const t0 = Date.now(), t1 = t0; // no table check up front: the tables exist, and the check cost ~300 ms on the first load after each deploy
  const read = () => Promise.all([
    env.DB.prepare("SELECT * FROM carousel_sites WHERE src != 'carousel-page' ORDER BY last_seen DESC").all().then((r) => r.results || []),
    env.DB.prepare('SELECT * FROM carousel_links ORDER BY last_click DESC').all().then((r) => r.results || []),
    env.DB.prepare("SELECT src, dst, SUM(n) AS n FROM carousel_counts WHERE kind = 'click' AND src != dst GROUP BY src, dst").all().then((r) => r.results || []),
  ]);
  let data;
  try { data = await read(); } catch (e) {
    console.error('carousel-adds: read failed, retrying', e);
    await ensure(env).catch(() => {});
    try { data = await read(); } catch (e2) {
      console.error('carousel-adds: read failed twice', e2);
      return new Response('<!doctype html><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Carousel adds</title><body style="background:#0b1030;color:#e9ecff;font:16px system-ui;padding:24px">The numbers could not be loaded just now. Refresh in a moment.</body>', { status: 503, headers: { 'content-type': 'text/html; charset=utf-8', 'cache-control': 'no-store', 'retry-after': '5' } });
    }
  }
  const [rows, links, flows] = data;
  const t2 = Date.now();
  const ago = (ms) => { const m = Math.round((Date.now() - ms) / 6e4); return m < 60 ? `${m} min ago` : m < 2880 ? `${Math.round(m / 60)} h ago` : `${Math.round(m / 1440)} days ago`; };
  const siteOf = (s) => (BY_ID.has(s.src) ? BY_ID.get(s.src).hosts[0] : '') || hostOf(s.url || '') || clean(s.actual);
  const looksLikeHost = (t) => /^[a-z0-9.-]+\.[a-z]{2,}$/i.test(t || '');
  const games = new Map();
  for (const s of rows) {
    const site = siteOf(s);
    if (!site || s.src === 'unknown') continue; // no name and no site: nothing to show
    if (isDevHost(s.actual) || isDevHost(hostOf(s.url || ''))) continue; // recorded from a test machine before this was filtered
    const g = games.get(site) || { site, ids: new Set(), rows: [], loads: 0, last: 0, approved: 0, verified: 0, url: '' };
    g.ids.add(s.src); g.rows.push(s); g.loads += s.loads || 0; g.last = Math.max(g.last, s.last_seen || 0);
    g.approved ||= s.approved > 0 ? 1 : 0; g.verified ||= s.verified ? 1 : 0; g.url ||= s.url || '';
    games.set(site, g);
  }
  for (const g of games.values()) {
    const net = NETWORK.find((n) => n.hosts.includes(g.site));
    if (net) g.ids.add(net.id);
    g.net = net;
    const word = [...g.ids].find((id) => id && !looksLikeHost(id));
    g.name = net ? net.name : (g.rows.map((r) => r.claimed).find((c) => c && !looksLikeHost(c)) || (word ? word.replace(/(^|-)(\w)/g, (m, d, c) => (d ? ' ' : '') + c.toUpperCase()) : '') || g.rows[0].claimed || g.site);
    g.out = flows.filter((f) => g.ids.has(f.src)).reduce((t, f) => t + f.n, 0);
    g.in = flows.filter((f) => g.ids.has(f.dst) && !g.ids.has(f.src)).reduce((t, f) => t + f.n, 0);
  }
  const list = [...games.values()].sort((x, y) => y.out - x.out || y.in - x.in || y.last - x.last);
  const li = list.map((g) => {
    const href = g.url || `https://${g.site}/`, shown = g.url ? g.url.replace(/^https:\/\/(www\.)?/, '').replace(/\/$/, '') : g.site;
    return `<li><b>${esc(g.name)}</b>${g.net && g.net.own ? ' <span class="tag">yours</span>' : ''}${g.approved ? ' <span class="tag on">in rows</span>' : ''}<br><a href="${esc(href)}" target="_blank" rel="noopener noreferrer">${esc(shown)}</a>${g.verified ? '' : ' <span class="m">(not confirmed)</span>'}
<div class="io"><span><b>${g.out}</b> clicks out</span><span><b>${g.in}</b> clicks in</span></div><span class="m">Last seen ${ago(g.last)} · ${g.loads} loads</span></li>`;
  }).join('');
  const res = html(`<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="robots" content="noindex">
<title>Carousel adds</title><style>body{margin:0;background:#0b1030;color:#e9ecff;font:16px/1.45 system-ui,sans-serif}main{max-width:620px;margin:0 auto;padding:24px 16px 48px}
h1{color:#ffd23f;font-size:22px;margin:0 0 4px}.m{color:#a3a9d6;font-size:14px}ul{list-style:none;padding:0;margin:18px 0 0;display:grid;gap:10px}
li{background:#1a1f45;border:2px solid #3a4378;border-radius:12px;padding:12px 14px;overflow-wrap:anywhere}a{color:#8fd3ff}
.io{display:flex;gap:18px;margin:6px 0 2px}.io b{color:#ffd23f;font-size:18px}
.tag{font-size:12px;padding:1px 7px;border-radius:99px;background:#262c5c;color:#b9b3ff}.tag.on{background:#2d4a2a;color:#9be39b}</style></head><body><main>
<h1>Games using the carousel (${list.length})</h1><p class="m">Clicks out: players this game sent to other games from its carousel. Clicks in: players other games sent to it. All time, most clicks out first.</p>
<ul>${li || '<li class="m">No games yet.</li>'}</ul>
<h1 style="margin-top:28px">Carousel links clicked (${links.length})</h1><p class="m">Any kytheros.app/carousel/ link ending in four letters opens the carousel page and is counted here.</p>
<ul>${links.map((l) => `<li><b>kytheros.app/carousel/${esc(l.code)}</b><br><span class="m">${l.clicks} ${l.clicks === 1 ? 'click' : 'clicks'} · last ${ago(l.last_click)}</span></li>`).join('') || '<li class="m">No link clicks yet.</li>'}</ul></main></body></html>`, 'no-store');
  const timing = `setup;dur=${t1 - t0}, db;dur=${t2 - t1}, render;dur=${Date.now() - t2}`;
  res.headers.set('server-timing', timing);
  if (url && url.searchParams.has('timing')) {
    const page = (await res.text()).replace('</main>', `<p class="m">Server: setup ${t1 - t0} ms, database ${t2 - t1} ms, page ${Date.now() - t2} ms</p></main>`);
    return new Response(page, { headers: { 'content-type': 'text/html; charset=utf-8', 'cache-control': 'no-store', 'server-timing': timing } });
  }
  return res;
}

/** kytheros.app/carousel-adds. Returns a Response. */
export async function handleCarouselAdds(request, env, url) {
  if (!env.DB) return new Response('not found', { status: 404 });
  return adds(env, url);
}

/** Routes /carousel and /carousel/*. Returns a Response or null. */
export async function handleCarousel(request, env, ctx, url) {
  const p = url.pathname;
  if (!(p === '/carousel' || p.startsWith('/carousel/'))) return null;
  if (request.method === 'OPTIONS') return new Response(null, { status: 204, headers: CORS });
  if (p === '/carousel/stats/show' && request.method === 'POST') {
    if (!keyOk(url, env) || !env.DB) return new Response('not found', { status: 404 });
    await ensure(env);
    const src = url.searchParams.get('src') || '', on = url.searchParams.get('on') === '1' ? 1 : -1; // -1: taken out by Logan, so it doesn't come back on its own
    const row = await env.DB.prepare('SELECT src, url FROM carousel_sites WHERE src = ?1').bind(src).first();
    if (row && !BY_ID.has(src)) {
      let pv = {};
      if (on > 0 && row.url) { try { pv = await pagePreview(row.url); } catch {} }
      await env.DB.prepare('UPDATE carousel_sites SET approved = ?2, page_image = COALESCE(?3, page_image), page_description = COALESCE(?4, page_description) WHERE src = ?1')
        .bind(src, on, pv.image || null, pv.description || null).run();
    }
    return Response.redirect(`${ORIGIN}/carousel/stats?key=${encodeURIComponent(url.searchParams.get('key') || '')}`, 303);
  }
  if (request.method !== 'GET' && request.method !== 'HEAD') return null;
  if (p === '/carousel' || p === '/carousel/') return html(PAGE.html);
  if (p === '/carousel/privacy' || p === '/carousel/privacy/') return html(privacyPage());
  const code = p.match(/^\/carousel\/([a-zA-Z]{4})\/?$/);
  if (code) {
    const c = code[1].toLowerCase();
    if (request.method === 'GET' && env.DB && !isBot(request.headers.get('user-agent') || '')) {
      const now = Date.now();
      ctx.waitUntil(ensure(env).then(() => env.DB.prepare('INSERT INTO carousel_links (code, clicks, first_click, last_click) VALUES (?1, 1, ?2, ?2) ON CONFLICT (code) DO UPDATE SET clicks = clicks + 1, last_click = ?2').bind(c, now).run()).catch(() => {}));
    }
    return html(PAGE.html, 'no-store');
  }

  if (p === '/carousel/games') {
    const who = requester(request, url);
    const shown = await pickGames(who, env);
    const from = encodeURIComponent(who.src);
    const games = shown.map((g) => ({
      id: g.id, name: g.name, kicker: g.kicker, own: !!g.own,
      url: `${ORIGIN}/carousel/go?from=${from}&to=${encodeURIComponent(g.id)}`,
      image: imgUrl(g),
    }));
    // A game may call this from its own server (no browser), so plain HTTP clients and an empty user agent count too.
    // Only crawlers and link-preview bots are left out.
    if (!who.dev && !CRAWLER.test(request.headers.get('user-agent') || '') && env.DB) ctx.waitUntil(logViews(env, who, shown).catch((e) => console.error('carousel record failed', who.src, who.actual, e)));
    const res = jsonRes({ games });
    res.headers.set('x-carousel-sites', shown.sites || 'live'); // live, retry, cached or none: how the outside games were read
    res.headers.set('access-control-expose-headers', 'x-carousel-sites');
    return res;
  }

  if (p === '/carousel/go') {
    const g = await gameById(env, url.searchParams.get('to') || '');
    if (!g) return Response.redirect(`${ORIGIN}/carousel`, 302);
    const src = clean(url.searchParams.get('from')) || 'unknown';
    const fromDev = isDevHost(hostOf(request.headers.get('referer') || '')); // a click on a page being tested locally doesn't count
    if (!fromDev && !isBot(request.headers.get('user-agent') || '') && env.DB && request.method === 'GET') ctx.waitUntil(ensure(env).then(() => bump(env, 'click', src, g.id).run()).catch(() => {}));
    const dest = g.own ? g.url + (g.url.includes('?') ? '&' : '?') + 'utm_source=' + encodeURIComponent(src) + '&utm_medium=carousel' : g.url;
    return new Response(null, { status: 302, headers: { location: dest, 'cache-control': 'no-store', 'referrer-policy': 'origin' } });
  }

  const img = p.match(/^\/carousel\/img\/([a-z0-9-]+)$/);
  if (img) return previewImage(request, env, ctx, img[1]);

  const art = p.match(/^\/carousel\/art\/([a-z0-9-]+)\.svg$/);
  if (art) {
    const svg = artSvg(art[1]);
    if (!svg) return new Response('not found', { status: 404 });
    return new Response(svg, { headers: { 'content-type': 'image/svg+xml', 'cache-control': 'public, max-age=86400', ...CORS } });
  }

  if (p === '/carousel/stats') {
    if (!keyOk(url, env)) return new Response('not found', { status: 404 });
    return stats(env, url);
  }
  return new Response('not found', { status: 404 });
}

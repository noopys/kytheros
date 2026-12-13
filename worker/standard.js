// Standard (https://standard.kytheros.app): the daily averages game. Served by this same Worker, by host name.
//   Five questions a day, every answer an average. Players slide a dial; after each guess they see the bell curve of
//   everyone's guesses, the crowd's average and the real answer. Day 1 = 13 Dec 2026, new day at midnight Pacific.
//
//   GET  /                      the game (public/standard/index.html; static files live in public/standard/)
//   GET  /api/puzzle            today's five questions, without answers
//   POST /api/guess             { day, n, playerId, guess } -> answer, points, source, crowd curve (first guess per question is kept)
//   POST /api/score             { day, playerId } -> the day's total (worked out here from the stored guesses) + how it ranks
//   POST /api/share             { day, playerId } -> { url } short link https://standard.kytheros.app/s/CODE
//   GET  /s/CODE                counted share click, then 302 to /?s=CODE
//   GET  /how-to-play, /robots.txt, /sitemap.xml
// Tables (created on first use, never dropped): standard_guesses, standard_scores, standard_shares.
// Player ids starting "e2etest" are answered normally but never stored (live smoke tests).
import DAYS from './standard-questions.js';
import ART from './standard-art.js';
import { ptYmd } from '../src/core.js';
import { captureServer, isLiveRequest, isBot } from './analytics.js';

export const STANDARD_HOST = 'standard.kytheros.app';
export const STANDARD_ORIGIN = 'https://' + STANDARD_HOST;
export const PER_DAY = 5;
export const EPOCH = '2026-12-13'; // Standard #1
const BINS = 40;
const PLAYER_RE = /^[A-Za-z0-9-]{16,64}$/;
const SHARE_ALPHABET = '23456789ABCDEFGHJKMNPQRSTUVWXYZ';
const SHARE_RE = /^[2-9A-HJ-NP-Z]{6}$/;
const SOURCE_RE = /^[a-z][a-z0-9_-]{0,31}$/;

export const isStandardHost = (host) => host === STANDARD_HOST || host === 'standard.localhost' || host.startsWith('standard.localhost:');

const dayNum = (ymd) => Math.floor(Date.parse(ymd + 'T12:00:00Z') / 864e5);
/** Today's Standard number (Pacific calendar day). */
export function standardDay(nowMs = Date.now()) { return Math.max(1, dayNum(ptYmd(nowMs)) - dayNum(EPOCH) + 1); }
export function dateFor(day) { return new Date((dayNum(EPOCH) + day - 1) * 864e5).toISOString().slice(0, 10); }
export const questionsFor = (day) => DAYS[(day - 1) % DAYS.length];

/** Points for one guess: a bell centred on the answer. Its "sigma" is a tenth of the dial's span: 1 sigma off = 61, 2 = 14. */
export function sigmaOf(q) { return (q.max - q.min) / 10; }
export function pointsFor(q, guess) {
  const z = Math.abs(guess - q.answer) / sigmaOf(q);
  return Math.round(100 * Math.exp(-0.5 * z * z));
}
export function decimalsOf(step) { const s = String(step); return s.includes('.') ? s.split('.')[1].length : 0; }
/** Snap a guess to the question's dial (step and range). Returns null for anything that isn't a finite number. */
export function snap(q, v) {
  if (typeof v !== 'number' || !Number.isFinite(v)) return null;
  const c = Math.min(q.max, Math.max(q.min, v));
  const k = Math.round((c - q.min) / q.step);
  return +(q.min + k * q.step).toFixed(decimalsOf(q.step));
}

const json = (body, status = 200) => new Response(JSON.stringify(body), {
  status, headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store' },
});
const bad = (msg, status = 400) => json({ error: msg }, status);

let ready = null;
async function ensure(env) {
  if (!ready) {
    ready = env.DB.batch([
      env.DB.prepare('CREATE TABLE IF NOT EXISTS standard_guesses (day INTEGER NOT NULL, n INTEGER NOT NULL, player_id TEXT NOT NULL, guess REAL NOT NULL, ts INTEGER NOT NULL, PRIMARY KEY (day, n, player_id))'),
      env.DB.prepare('CREATE TABLE IF NOT EXISTS standard_scores (day INTEGER NOT NULL, player_id TEXT NOT NULL, total INTEGER NOT NULL, beats INTEGER NOT NULL DEFAULT 0, source TEXT, share_code TEXT, ts INTEGER NOT NULL, PRIMARY KEY (day, player_id))'),
      env.DB.prepare('CREATE INDEX IF NOT EXISTS standard_scores_day_total ON standard_scores (day, total)'),
      env.DB.prepare('CREATE TABLE IF NOT EXISTS standard_shares (code TEXT PRIMARY KEY, day INTEGER NOT NULL, player_id TEXT NOT NULL, total INTEGER, created_at INTEGER NOT NULL, clicks INTEGER NOT NULL DEFAULT 0)'),
      env.DB.prepare('CREATE UNIQUE INDEX IF NOT EXISTS standard_shares_player_day ON standard_shares (player_id, day)'),
    ]).catch((e) => { ready = null; throw e; });
  }
  return ready;
}

const publicQ = (q, i) => ({ n: i + 1, q: q.q, pre: q.pre, suf: q.suf, min: q.min, max: q.max, step: q.step, art: ART[q.id] || null });
function checkDay(day, now = Date.now()) {
  const today = standardDay(now);
  // Yesterday stays open so someone mid-game at midnight can finish.
  if (!Number.isInteger(day) || day < Math.max(1, today - 1) || day > today) return `day ${day} is not open`;
  return null;
}
const testId = (id) => id.startsWith('e2etest');

function track(env, ctx, request, url, playerId, event, props) {
  if (!isLiveRequest(request, url) || isBot(request.headers.get('user-agent') || '') || testId(playerId)) return;
  const p = captureServer(env, 'standard:' + playerId, event, { game: 'standard', ...props }, request);
  if (ctx && ctx.waitUntil) ctx.waitUntil(p.catch(() => {}));
}

/** The crowd for one question: a 40-bin histogram over the dial, the mean, and how many guesses were further off than `err`. */
async function crowdFor(env, day, n, q, err) {
  const span = q.max - q.min;
  const [hist, worse] = await env.DB.batch([
    env.DB.prepare(`SELECT MIN(${BINS - 1}, MAX(0, CAST((guess - ?3) * ${BINS} / ?4 AS INTEGER))) AS b, COUNT(*) AS c, SUM(guess) AS s
      FROM standard_guesses WHERE day = ?1 AND n = ?2 GROUP BY b`).bind(day, n, q.min, span),
    env.DB.prepare('SELECT COUNT(*) AS w FROM standard_guesses WHERE day = ?1 AND n = ?2 AND ABS(guess - ?3) > ?4').bind(day, n, q.answer, err + 1e-9),
  ]);
  const bins = new Array(BINS).fill(0);
  let count = 0, sum = 0;
  for (const r of hist.results || []) { bins[r.b] = r.c; count += r.c; sum += r.s; }
  return { bins, count, sum, worse: worse.results?.[0]?.w || 0 };
}

async function guess(request, env, ctx, url) {
  let b; try { b = await request.json(); } catch { return bad('invalid JSON'); }
  const { day, n, playerId } = b || {};
  const err0 = checkDay(day); if (err0) return bad(err0);
  if (!Number.isInteger(n) || n < 1 || n > PER_DAY) return bad('n must be 1-5');
  if (typeof playerId !== 'string' || !PLAYER_RE.test(playerId)) return bad('invalid playerId');
  const q = questionsFor(day)[n - 1];
  let g = snap(q, b.guess);
  if (g == null) return bad('guess must be a number');
  await ensure(env);
  const store = !testId(playerId);
  if (store) {
    await env.DB.prepare('INSERT OR IGNORE INTO standard_guesses (day, n, player_id, guess, ts) VALUES (?1, ?2, ?3, ?4, ?5)').bind(day, n, playerId, g, Date.now()).run();
    const first = await env.DB.prepare('SELECT guess FROM standard_guesses WHERE day = ?1 AND n = ?2 AND player_id = ?3').bind(day, n, playerId).first();
    if (first) g = first.guess; // a second try never changes the first answer
  }
  const err = Math.abs(g - q.answer);
  const c = await crowdFor(env, day, n, q, err);
  if (!store) { // count the test guess in this answer only
    const b2 = Math.min(BINS - 1, Math.max(0, Math.floor((g - q.min) * BINS / (q.max - q.min)))); c.bins[b2]++; c.count++; c.sum += g;
  }
  const mean = c.count ? c.sum / c.count : g;
  const others = c.count - 1;
  const points = pointsFor(q, g);
  track(env, ctx, request, url, playerId, 'standard_guess', { day, n, points });
  return json({
    day, n, guess: g, answer: q.answer, points, sigmas: +(err / sigmaOf(q)).toFixed(2),
    source: q.source, year: q.year, url: q.url, fact: q.fact, kind: q.kind,
    crowd: {
      count: c.count, mean: +mean.toFixed(decimalsOf(q.step) + 1), bins: c.bins,
      closerThan: others > 0 ? Math.round(100 * c.worse / others) : null, // % of other players who were further off
      beat: err < Math.abs(mean - q.answer), // closer than the crowd's average guess
    },
  });
}

async function score(request, env, ctx, url) {
  let b; try { b = await request.json(); } catch { return bad('invalid JSON'); }
  const { day, playerId } = b || {};
  const e = checkDay(day); if (e) return bad(e);
  if (typeof playerId !== 'string' || !PLAYER_RE.test(playerId)) return bad('invalid playerId');
  await ensure(env);
  const qs = questionsFor(day);
  let total = 0, beats = 0;
  if (testId(playerId)) {
    const gs = Array.isArray(b.guesses) ? b.guesses : [];
    if (gs.length !== PER_DAY) return bad('need five guesses');
    for (let i = 0; i < PER_DAY; i++) { const g = snap(qs[i], gs[i]); if (g == null) return bad('bad guess'); total += pointsFor(qs[i], g); }
  } else {
    const rows = (await env.DB.prepare('SELECT n, guess FROM standard_guesses WHERE day = ?1 AND player_id = ?2').bind(day, playerId).all()).results || [];
    if (rows.length !== PER_DAY) return bad('answer all five first', 409);
    const means = (await env.DB.prepare('SELECT n, AVG(guess) AS m FROM standard_guesses WHERE day = ?1 GROUP BY n').bind(day).all()).results || [];
    const meanOf = new Map(means.map((r) => [r.n, r.m]));
    for (const r of rows) {
      const q = qs[r.n - 1]; total += pointsFor(q, r.guess);
      if (Math.abs(r.guess - q.answer) < Math.abs((meanOf.get(r.n) ?? r.guess) - q.answer)) beats++;
    }
    const src = typeof b.source === 'string' && SOURCE_RE.test(b.source) ? b.source : null;
    const code = typeof b.shareCode === 'string' && SHARE_RE.test(b.shareCode) ? b.shareCode : null;
    const ins = await env.DB.prepare('INSERT OR IGNORE INTO standard_scores (day, player_id, total, beats, source, share_code, ts) VALUES (?1, ?2, ?3, ?4, ?5, ?6, ?7)')
      .bind(day, playerId, total, beats, src, code, Date.now()).run();
    if (ins.meta?.changes) track(env, ctx, request, url, playerId, 'standard_finished', { day, score: total, source: src || undefined });
  }
  const [agg, lower] = await env.DB.batch([
    env.DB.prepare('SELECT COUNT(*) AS n, AVG(total) AS avg FROM standard_scores WHERE day = ?1').bind(day),
    env.DB.prepare('SELECT COUNT(*) AS n FROM standard_scores WHERE day = ?1 AND total < ?2').bind(day, total),
  ]);
  const players = agg.results?.[0]?.n || 0;
  const below = lower.results?.[0]?.n || 0;
  return json({ day, total, max: PER_DAY * 100, players, average: players ? Math.round(agg.results[0].avg) : null,
    betterThan: players > 1 ? Math.floor(100 * below / players) : null });
}

async function share(request, env, ctx, url) {
  let b; try { b = await request.json(); } catch { return bad('invalid JSON'); }
  const { day, playerId } = b || {};
  const e = checkDay(day); if (e) return bad(e);
  if (typeof playerId !== 'string' || !PLAYER_RE.test(playerId)) return bad('invalid playerId');
  const total = Number.isInteger(b.total) && b.total >= 0 && b.total <= 500 ? b.total : null;
  if (testId(playerId)) return json({ url: STANDARD_ORIGIN + '/s/TEST22' });
  await ensure(env);
  const out = (code) => json({ url: STANDARD_ORIGIN + '/s/' + code });
  const have = await env.DB.prepare('SELECT code FROM standard_shares WHERE player_id = ?1 AND day = ?2').bind(playerId, day).first();
  if (have) return out(have.code);
  for (let i = 0; i < 6; i++) {
    let code = ''; const r = crypto.getRandomValues(new Uint8Array(6));
    for (const x of r) code += SHARE_ALPHABET[x % SHARE_ALPHABET.length];
    try {
      await env.DB.prepare('INSERT INTO standard_shares (code, day, player_id, total, created_at) VALUES (?1, ?2, ?3, ?4, ?5)').bind(code, day, playerId, total, Date.now()).run();
      track(env, ctx, request, url, playerId, 'standard_share', { day, score: total ?? undefined });
      return out(code);
    } catch {
      const again = await env.DB.prepare('SELECT code FROM standard_shares WHERE player_id = ?1 AND day = ?2').bind(playerId, day).first();
      if (again) return out(again.code);
    }
  }
  return bad('could not make a link', 500);
}

async function shareClick(env, code, url, request) {
  const dest = new URL('/', url);
  if (SHARE_RE.test(code)) {
    dest.search = '?ref=share&s=' + code;
    if (!isBot(request.headers.get('user-agent') || '')) {
      try { await ensure(env); await env.DB.prepare('UPDATE standard_shares SET clicks = clicks + 1 WHERE code = ?1').bind(code).run(); } catch { /* never block the redirect */ }
    }
  }
  return new Response(null, { status: 302, headers: { location: dest.toString(), 'cache-control': 'no-store', 'referrer-policy': 'no-referrer' } });
}

const HOW = `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>How to play Standard, the daily averages game</title>
<meta name="description" content="Standard is a free daily game: five questions, every answer an average. Slide the dial, then see how your guess compares with everyone else's.">
<link rel="canonical" href="${STANDARD_ORIGIN}/how-to-play"><link rel="icon" href="/favicon.svg" type="image/svg+xml">
<meta property="og:image" content="${STANDARD_ORIGIN}/og.png">
<style>body{margin:0;background:#f6f1e6;color:#1d2433;font:17px/1.55 ui-sans-serif,system-ui,-apple-system,"Segoe UI",sans-serif}
main{max-width:620px;margin:0 auto;padding:32px 20px 60px}h1{font-size:30px;letter-spacing:-.02em;margin:0 0 8px}h2{font-size:19px;margin:28px 0 6px}
a{color:#c4472f}.card{background:#fffdf7;border:1.5px solid #1d2433;border-radius:14px;padding:14px 16px;margin:10px 0;box-shadow:3px 3px 0 #1d2433}
.btn{display:inline-block;background:#1d2433;color:#fffdf7;text-decoration:none;padding:12px 18px;border-radius:999px;font-weight:700;margin-top:12px}</style></head>
<body><main><h1>How to play Standard</h1><p>Standard is a free daily game. You get five questions, and every answer is an average:
the average height of a person, the average price of a new car, the average depth of the ocean.</p>
<h2>Guess with the dial</h2><p>Drag the dial left or right until the number reads what you think the average is. Tap the arrows to fine-tune, or tap the number to type it. Then lock it in.</p>
<h2>See the crowd</h2><p>After each guess you see the bell curve of everyone's guesses that day, the crowd's average, and the real answer with its source.</p>
<h2>Scoring</h2><p>Each question is worth up to 100 points. Your points follow a bell curve around the right answer: dead on is 100, and points fall away the further off you are.
One "sigma" is a tenth of the dial's width: one sigma off is worth 61 points, two sigma is worth 14. The best possible day is 500.</p>
<p>You also see whether you beat the crowd: whether your guess was closer than the average of everyone's guesses.</p>
<h2>A new game every day</h2><p>New questions go live at midnight Pacific time. Share your result with a link; your guesses stay hidden.</p>
<a class="btn" href="/">Play today's Standard</a>
<div class="card">Also try <a href="https://kytheros.app/?utm_source=standard"><strong>Kytheros</strong></a>, daily number trivia,
<a href="https://paxle.kytheros.app/?utm_source=standard"><strong>Paxle</strong></a>, drop a pin on the globe, and
<a href="https://speedometer.kytheros.app/?utm_source=standard"><strong>Speedometer</strong></a>, the daily percent game.</div>
</main></body></html>`;

const asset = (env, request, path) => env.ASSETS.fetch(new Request(new URL('/standard' + path, request.url), request));

/** Everything on standard.kytheros.app. */
export async function handleStandard(request, env, ctx, url) {
  const p = url.pathname;
  try {
    if (p === '/api/puzzle' && request.method === 'GET') {
      const day = standardDay();
      return json({ day, date: dateFor(day), questions: questionsFor(day).map(publicQ) });
    }
    if (request.method === 'POST' && p === '/api/guess') return await guess(request, env, ctx, url);
    if (request.method === 'POST' && p === '/api/score') return await score(request, env, ctx, url);
    if (request.method === 'POST' && p === '/api/share') return await share(request, env, ctx, url);
    if (p.startsWith('/api/')) return bad('not found', 404);
  } catch (e) { return bad('server error', 500); }
  const s = /^\/s\/([^/]+)\/?$/.exec(p);
  if (s) return shareClick(env, s[1].toUpperCase(), url, request);
  if (p === '/how-to-play' || p === '/how-to-play/') return new Response(HOW, { headers: { 'content-type': 'text/html; charset=utf-8', 'cache-control': 'public, max-age=600' } });
  if (p === '/robots.txt') return new Response(`User-agent: *\nAllow: /\nDisallow: /api/\nDisallow: /s/\nSitemap: ${STANDARD_ORIGIN}/sitemap.xml\n`, { headers: { 'content-type': 'text/plain' } });
  if (p === '/sitemap.xml') return new Response(`<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9"><url><loc>${STANDARD_ORIGIN}/</loc></url><url><loc>${STANDARD_ORIGIN}/how-to-play</loc></url></urlset>\n`, { headers: { 'content-type': 'application/xml' } });
  if (request.method !== 'GET' && request.method !== 'HEAD') return bad('method not allowed', 405);
  if (/^\/[a-z0-9-]+\.(js|css|svg|png|ico|webmanifest)$/.test(p)) {
    const r = await asset(env, request, p);
    if (r.status === 304 || (r.ok && !(r.headers.get('content-type') || '').includes('text/html'))) return r; // 304: the browser's copy is current
    return new Response('not found', { status: 404 });
  }
  // Every other path is the game page.
  const page = await asset(env, new Request(new URL('/', url)), '/');
  return new Response(page.body, { status: 200, headers: { 'content-type': 'text/html; charset=utf-8', 'cache-control': 'no-cache' } });
}

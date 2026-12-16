// Kytheros — Cloudflare Worker: puzzle + answer API, leaderboard (D1), attribution, SEO pages, static assets.
import DAYS from './questions.json';
import { validDays, puzzleNumber, dateForPuzzle, QUESTIONS_PER_DAY, MAX_TOTAL, isRangeDay, parseGuess, scoreGuess, isRangeGuess, versionForGuesses, scoringVersionForDay } from '../src/core.js';
import { rescoreDay } from './rescore.js';
import { handleSeo } from './seo.js';
import { routeHost, CANONICAL } from './domain.js';
import { handleLegal } from './legal.js';
import { handleReview } from './review.js';
import { handlePreview, isFastForward, previewHeaderOk } from './preview.js';
import { handlePairPreviewApi, isPairPreview, isPairPreviewApi } from './pair-preview.js';
import { RANGE_DAY, isRangeApi, isRangePage, rangeApi } from './range-preview.js';
import { handlePlayers } from './players.js';
import { readUid, touchVisitor, finalizeUid, resolveUid, withUidCookie } from './uid.js';
import { whoami, ingestProxy, trackServer, trackGuess, isBot } from './analytics.js';
import { handleFeedback } from './feedback.js';
import { areaFor, isArea } from './area.js';
import { handleArchive, maybeUnlock } from './archive.js';
import { handleGloat, isGloatPath } from './gloat.js';
import { distFor } from './tierdist.js';
import { handleCalendarFeed, validTimeZone, calendarUaFamily } from './calendar.js';
import { handleCarousel, handleCarouselAdds } from './carousel.js';
import { handleStandard, isStandardHost, STANDARD_ORIGIN } from './standard.js';

const json = (body, status = 200, extra = {}) => new Response(JSON.stringify(body), {
  status, headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store', ...extra },
});
const bad = (msg, status = 400) => json({ error: msg }, status);
const PLAYER_RE = /^[A-Za-z0-9-]{16,64}$/;
const CHANNEL_RE = /^[a-z][a-z0-9_-]{0,31}$/;
const SHARE_ALPHABET = '23456789ABCDEFGHJKMNPQRSTUVWXYZ';
const SHARE_LEN = 6;
const SHARE_RE = /^[2-9A-HJ-NP-Z]{5,6}$/;

const questionsFor = (n) => DAYS[(n - 1) % DAYS.length];

function checkDay(day, preview = false) {
  if (!Number.isInteger(day)) return 'day must be an integer';
  const [lo, today] = validDays(); const hi = preview ? today + 1 : today;
  if (day < lo || day > hi) return `day ${day} is not open (open: ${lo}-${hi})`;
  return null;
}
function sanitizeSource(v) {
  if (typeof v !== 'string') return '';
  const t = v.trim().toLowerCase().replace(/[^a-z0-9_-]/g, '').slice(0, 32);
  return CHANNEL_RE.test(t) ? t : '';
}
function sanitizeReferrer(v) {
  if (typeof v !== 'string' || !v) return '';
  const c = v.replace(/[\u0000-\u001f\u007f]/g, '').trim().slice(0, 300);
  try { const u = new URL(c); if (!/^https?:$/.test(u.protocol)) return ''; return (u.origin + u.pathname).slice(0, 200); }
  catch { return c.slice(0, 200); }
}
function sanitizeShareCode(v) {
  if (typeof v !== 'string') return '';
  const t = v.trim().toUpperCase();
  return SHARE_RE.test(t) ? t : '';
}
/** Short-lived backup of the last share link this browser opened (set on the /s/<code> redirect, read by /api/score). */
const KS_MAX_AGE = 86400;
function readShareCookie(request) {
  const raw = request.headers.get('Cookie') || '';
  for (const part of raw.split(';')) {
    const i = part.indexOf('=');
    if (i < 0 || part.slice(0, i).trim() !== 'ks') continue;
    return sanitizeShareCode(part.slice(i + 1));
  }
  return '';
}
function shareCookie(code, url) {
  return [`ks=${code}`, `Max-Age=${KS_MAX_AGE}`, 'Path=/', 'HttpOnly', 'SameSite=Lax', ...(url.protocol === 'https:' ? ['Secure'] : [])].join('; ');
}
/** The share link this finisher clicked in the last ~24h (client record, else the ks cookie), if it is a real code and not their own. */
async function clickShareFor(env, request, b, playerId) {
  const code = sanitizeShareCode(b.clickShareCode || b.click_share_code) || readShareCookie(request);
  if (!code) return null;
  try {
    const row = await env.DB.prepare('SELECT player_id FROM shares WHERE code = ?1').bind(code).first();
    if (!row || row.player_id === playerId) return null;
    return code;
  } catch { return null; }
}
function randomShareCode() {
  const bytes = crypto.getRandomValues(new Uint8Array(SHARE_LEN));
  let out = '';
  for (const b of bytes) out += SHARE_ALPHABET[b % SHARE_ALPHABET.length];
  return out;
}
function keyOk(url, env) {
  const key = url.searchParams.get('key') || '', want = env.SOURCES_KEY || '';
  if (!want || key.length !== want.length) return false;
  let x = 0; for (let i = 0; i < want.length; i++) x |= key.charCodeAt(i) ^ want.charCodeAt(i);
  return x === 0;
}
async function visitorHash(request, env) {
  const data = new TextEncoder().encode(`${env.SOURCES_KEY || ''}|${request.headers.get('CF-Connecting-IP') || ''}|${request.headers.get('User-Agent') || ''}`);
  return [...new Uint8Array(await crypto.subtle.digest('SHA-256', data))].map(b => b.toString(16).padStart(2, '0')).join('');
}

function getPuzzle(url, preview = false) {
  const day = Number(url.searchParams.get('day'));
  const err = checkDay(day, preview); if (err) return bad(err);
  const qs = questionsFor(day).map(({ q, unit, icon }) => ({ q, unit, icon }));
  return json({ day, date: dateForPuzzle(day), range: isRangeDay(day), questions: qs });
}

async function postGuess(request, preview = false, env = null, ctx = null) {
  let b; try { b = await request.json(); } catch { return bad('invalid JSON'); }
  const { day, i } = b || {};
  const err = checkDay(day, preview); if (err) return bad(err);
  if (!Number.isInteger(i) || i < 0 || i >= QUESTIONS_PER_DAY) return bad('invalid question index');
  // A whole number, or { lo, hi } on a range day. A plain number still works on a range day (a page loaded before the switch).
  const guess = parseGuess(b.guess, day); if (guess === null) return bad('guess must be a whole number or a range from 1 to 10,000');
  const Q = questionsFor(day)[i];
  const { points, tier, over, exact, version: ver } = scoreGuess(guess, Q.a, day);
  if (!preview && env) trackGuess(env, ctx, request, { day, i, points, tier, over, exact, ver, mode: 'daily' });
  // Tier breakdown for this question ("How players did"): records this player's tier first, so they are in the numbers. Daily play only, never previews.
  const playerId = typeof b.playerId === 'string' && PLAYER_RE.test(b.playerId) ? b.playerId : null;
  const dist = !preview && env ? await distFor(env, ctx, { day, q: i, playerId, tier }) : null;
  return json({ i, guess, ...(isRangeGuess(guess) ? guess : {}), answer: Q.a, unit: Q.unit, points, tier, scoring: ver, over, src: Q.src, fact: Q.fact, dist });
}


const PERCENTILE_MIN = 5;
/** Today's stats. Higher scores are better. betterThan = share of today's players with a strictly LOWER score (ties don't count). */
async function todayStats(db, day, score) {
  const rows = await db.prepare('SELECT score, COUNT(*) AS n FROM scores WHERE day = ?1 GROUP BY score ORDER BY score').bind(day).all();
  const counts = (rows.results || []).map(r => ({ score: r.score, n: r.n }));
  let total = 0, sum = 0; const buckets = Array(10).fill(0);   // ten equal bins over 0..MAX_TOTAL
  for (const r of counts) { total += r.n; sum += r.score * r.n; buckets[Math.max(0, Math.min(9, Math.floor((r.score * 10) / MAX_TOTAL)))] += r.n; }
  const out = { day, total, avg: total ? Math.round(sum / total) : null, average: total ? Math.round((sum / total) * 10) / 10 : null, counts, buckets, enough: total >= PERCENTILE_MIN };
  if (score != null) {
    let lower = 0, higher = 0;
    for (const r of counts) { if (r.score < score) lower += r.n; else if (r.score > score) higher += r.n; }
    Object.assign(out, { score, place: higher + 1, lower, betterThan: total ? Math.floor((100 * lower) / total) : 0 });
  }
  return out;
}

/** Local rank: 1 + same-day finishers in the same area with a higher score; areaTotal = finishers in that area today. */
async function areaStats(db, day, area, score) {
  if (!isArea(area) || !Number.isInteger(score)) return { area: null, areaPlace: null, areaTotal: null };
  const r = await db.prepare('SELECT COUNT(*) AS n, SUM(CASE WHEN score > ?3 THEN 1 ELSE 0 END) AS higher FROM scores WHERE day = ?1 AND area = ?2')
    .bind(day, area, score).first();
  const n = r?.n || 0;
  if (!n) return { area: null, areaPlace: null, areaTotal: null };
  return { area, areaPlace: (r.higher || 0) + 1, areaTotal: n };
}
// Local-only test hook: lets tests fake request.cf. Only active when the AREA_TEST_HOOK var is '1' (never bound in production).
function cfOf(request, env) {
  if (env && env.AREA_TEST_HOOK === '1') {
    const h = request.headers.get('x-test-cf');
    if (h != null) { try { return h === 'none' ? null : JSON.parse(h); } catch { return null; } }
  }
  return request.cf;
}

async function postScore(request, env, ctx) {
  let b; try { b = await request.json(); } catch { return bad('invalid JSON'); }
  const { day, playerId, guesses } = b || {};
  const err = checkDay(day); if (err) return bad(err);
  if (typeof playerId !== 'string' || !PLAYER_RE.test(playerId)) return bad('invalid playerId');
  const gs = Array.isArray(guesses) && guesses.length === QUESTIONS_PER_DAY ? guesses.map((g) => parseGuess(g, day)) : null;
  if (!gs || gs.includes(null)) return bad('guesses must be 6 whole numbers or ranges');
  const qs = questionsFor(day);
  const ver = versionForGuesses(gs, day);
  const scored = gs.map((g, i) => scoreGuess(g, qs[i].a, day));
  const points = scored.map((s) => s.points);
  const score = points.reduce((a, c) => a + c, 0);
  const uid = readUid(request);
  const now = Date.now();
  const area = areaFor(cfOf(request, env));
  const clickShare = await clickShareFor(env, request, b, playerId);
  const vals = [day, playerId, score, JSON.stringify(points), JSON.stringify(gs),
    sanitizeSource(b.source) || null, sanitizeReferrer(b.referrer) || null,
    sanitizeShareCode(b.shareCode || b.share_code) || null, now, uid, area, clickShare];
  const insert = (versioned) => env.DB.prepare(
    `INSERT OR IGNORE INTO scores (day, player_id, score, points, guesses, source, referrer, share_code, created_at, uid, area, click_share_code${versioned ? ', scoring_version' : ''})
     VALUES (?1, ?2, ?3, ?4, ?5, ?6, ?7, ?8, ?9, ?10, ?11, ?12${versioned ? ', ?13' : ''})`
  ).bind(...vals, ...(versioned ? [ver] : [])).run();
  // Before migration 0019 (scoring_version column) is applied, fall back to the old column list so finishes are never lost.
  const ins = await insert(true).catch((e) => /scoring_version/.test(String(e && e.message)) ? insert(false) : Promise.reject(e));
  await rescoreDay(env.DB, day, qs.map((q) => q.a));
  if (uid) await touchVisitor(env.DB, uid, now, playerId).catch(() => {});
  // Share-to-unlock archive: a new finish that came through someone else's share link unlocks that sharer. Never affects the response.
  if (ins?.meta?.changes > 0) {
    // PostHog, from the server (the source of truth: ad blockers cannot stop it). Only a NEW row counts, so a retry or replay is not a second finish.
    // The uuid is derived from the row (day + player), so PostHog treats any repeat of this same row as one event.
    trackServer(env, ctx, request, 'game_finished', {
      day, mode: 'daily', score, scoring_version: ver, tiers: scored.map((s) => s.tier),
      overs: scored.filter((s) => s.over).length, exact: scored.filter((s) => s.exact).length,
      player_id: playerId, ...(sanitizeSource(b.source) ? { first_source: sanitizeSource(b.source) } : {}), ...(area ? { area } : {}),
    }, { idParts: ['daily', day, playerId] });
  }
  if (ins?.meta?.changes > 0 && uid) {
    try { await maybeUnlock(env, request, { uid, playerId, code: clickShare || sanitizeShareCode(b.shareCode || b.share_code), ctx }); } catch { /* archive only */ }
  }
  const existing = await ownRow(env, request, day, playerId);
  return json({ ...(await todayStats(env.DB, day, existing.score)), ...(await areaStats(env.DB, day, existing.area, existing.score)), points, max: MAX_TOTAL, scoring: ver });
}

/** This player's row for the day. A row saved before areas existed (area NULL) gets its own label filled from this request, once. */
async function ownRow(env, request, day, playerId) {
  const row = await env.DB.prepare('SELECT score, area FROM scores WHERE day = ?1 AND player_id = ?2').bind(day, playerId).first();
  if (row && row.area == null) {
    const area = areaFor(cfOf(request, env));
    if (area) {
      await env.DB.prepare('UPDATE scores SET area = ?3 WHERE day = ?1 AND player_id = ?2 AND area IS NULL').bind(day, playerId, area).run().catch(() => {});
      row.area = area;
    }
  }
  return row;
}

async function getToday(request, url, env) {
  const day = Number(url.searchParams.get('day'));
  const err = checkDay(day); if (err) return bad(err);
  const s = url.searchParams.get('score');
  let score = s == null || s === '' ? null : Number(s);
  if (score != null && (!Number.isInteger(score) || score < 0 || score > MAX_TOTAL)) return bad('invalid score');
  await rescoreDay(env.DB, day, questionsFor(day).map((q) => q.a));
  const pid = url.searchParams.get('playerId');
  const row = pid && PLAYER_RE.test(pid) ? await ownRow(env, request, day, pid) : null;
  if (row && Number.isInteger(row.score)) score = row.score; // rank by the stored (re-scored) score: it is the one on the leaderboard
  const out = await todayStats(env.DB, day, score);
  // unknown player -> no area line
  if (pid && PLAYER_RE.test(pid)) Object.assign(out, row ? await areaStats(env.DB, day, row.area, row.score) : { area: null, areaPlace: null, areaTotal: null });
  return json({ ...out, scoring: scoringVersionForDay(day) });
}

async function redirectClick(request, env, channel, countIt) {
  const tag = sanitizeSource(channel);
  const dest = new URL(tag ? `/?ref=${encodeURIComponent(tag)}` : '/', request.url);
  if (tag && countIt) {
    try {
      await env.DB.prepare('INSERT INTO clicks (channel, ts, day, referrer, visitor_hash) VALUES (?1, ?2, ?3, ?4, ?5)')
        .bind(tag, Date.now(), puzzleNumber(new Date()), sanitizeReferrer(request.headers.get('Referer') || '') || null, await visitorHash(request, env)).run();
    } catch { /* never block the redirect */ }
  }
  return new Response(null, { status: 302, headers: { location: dest.toString(), 'cache-control': 'no-store', 'referrer-policy': 'no-referrer' } });
}

async function createShare(request, env, ctx) {
  let b; try { b = await request.json(); } catch { return bad('invalid JSON'); }
  const { day, playerId, score } = b || {};
  const err = checkDay(day); if (err) return bad(err);
  if (typeof playerId !== 'string' || !PLAYER_RE.test(playerId)) return bad('invalid playerId');
  let sc = null;
  if (score != null && score !== '') {
    if (!Number.isInteger(score) || score < 0 || score > MAX_TOTAL) return bad('invalid score');
    sc = score;
  }
  const r = await shareFor(request, env, ctx, day, playerId, sc);
  return r ? json({ url: r.url }) : bad('could not create link', 500);
}

/** The player's one short link for the day (created on first ask). Returns { code, url } or null. Inputs must already be validated. */
async function shareFor(request, env, ctx, day, playerId, sc) {
  const reqUrl = new URL(request.url);
  const origin = reqUrl.hostname.endsWith('.workers.dev') || reqUrl.hostname === 'www.kytheros.app' ? CANONICAL : reqUrl.origin;
  const uid = readUid(request);
  if (uid) await touchVisitor(env.DB, uid, Date.now(), playerId).catch(() => {});
  const stamp = async (code) => { // archive: remember who made the link (uid + visitor hash). Best effort.
    if (!uid) return;
    try { await env.DB.prepare('UPDATE shares SET uid = COALESCE(uid, ?2), creator_hash = COALESCE(creator_hash, ?3) WHERE code = ?1').bind(code, uid, await visitorHash(request, env)).run(); } catch { /* column missing / db hiccup: sharing still works */ }
  };
  const out = (code) => ({ code, url: `${origin}/s/${code}` });
  const existing = await env.DB.prepare('SELECT code FROM shares WHERE player_id = ?1 AND day = ?2').bind(playerId, day).first();
  if (existing?.code) { await stamp(existing.code); return out(existing.code); }
  for (let i = 0; i < 8; i++) {
    const code = randomShareCode();
    try {
      const r = await env.DB.prepare(
        'INSERT INTO shares (code, created_at, player_id, day, score) VALUES (?1, ?2, ?3, ?4, ?5)'
      ).bind(code, Date.now(), playerId, day, sc).run();
      if (r.meta && r.meta.changes === 0) continue;
      await stamp(code);
      trackServer(env, ctx, request, 'share_created', { day, mode: 'daily', ...(sc != null ? { score: sc, scoring_version: scoringVersionForDay(day) } : {}), share_code: code }, { idParts: [code] });
      return out(code);
    } catch {
      const again = await env.DB.prepare('SELECT code FROM shares WHERE player_id = ?1 AND day = ?2').bind(playerId, day).first();
      if (again?.code) return out(again.code);
    }
  }
  return null;
}

const PRESS_OUTCOMES = new Set(['copied', 'shared', 'manual', 'failed']);
/** Private stat: one row per Share tap and how it ended. No player id or IP stored. Always 204. */
async function sharePress(request, env, ctx) {
  const none = new Response(null, { status: 204, headers: { 'cache-control': 'no-store' } });
  let b; try { b = await request.json(); } catch { return none; }
  const { day, outcome } = b || {};
  const [lo, hi] = validDays(Date.now());
  if (!Number.isInteger(day) || day < lo - 1 || day > hi || !PRESS_OUTCOMES.has(outcome)) return none;
  const code = sanitizeShareCode(b.code) || null;
  // PostHog share_clicked (the Share button), counted here so it does not depend on the browser analytics script. Not capped like the table below.
  trackServer(env, ctx, request, 'share_clicked', {
    day, mode: b.mode === 'archive' ? 'archive' : 'daily', outcome,
    ...(Number.isInteger(b.score) && b.score >= 0 && b.score <= MAX_TOTAL ? { score: b.score, scoring_version: scoringVersionForDay(day) } : {}),
  });
  try {
    const n = await env.DB.prepare(code ? 'SELECT COUNT(*) AS n FROM share_presses WHERE day = ?1 AND code = ?2' : 'SELECT COUNT(*) AS n FROM share_presses WHERE day = ?1 AND code IS NULL')
      .bind(...(code ? [day, code] : [day])).first();
    if ((n?.n || 0) < (code ? 20 : 2000)) {
      await env.DB.prepare('INSERT INTO share_presses (ts, day, code, outcome) VALUES (?1, ?2, ?3, ?4)').bind(Date.now(), day, code, outcome).run();
    }
  } catch { /* stats only */ }
  return none;
}

async function redirectShare(request, env, raw, countIt, ctx) {
  const code = sanitizeShareCode(raw);
  const dest = new URL('/', request.url);
  let setKs = false;
  if (code) {
    const row = await env.DB.prepare('SELECT code FROM shares WHERE code = ?1').bind(code).first();
    if (row) {
      dest.searchParams.set('ref', 'share');
      dest.searchParams.set('s', code);
      setKs = countIt;
      // PostHog share_link_opened from the server (real people only: link-preview bots never ran the browser script either).
      if (countIt && !isBot(request.headers.get('user-agent') || '')) trackServer(env, ctx, request, 'share_link_opened', { share_code: code });
      if (countIt) {
        try {
          const day = puzzleNumber(new Date());
          const referrer = sanitizeReferrer(request.headers.get('Referer') || '') || null;
          const hash = await visitorHash(request, env);
          const ts = Date.now();
          await env.DB.prepare('INSERT INTO share_clicks (code, ts, day, referrer, visitor_hash, uid) VALUES (?1, ?2, ?3, ?4, ?5, ?6)')
            .bind(code, ts, day, referrer, hash, readUid(request)).run();
          await env.DB.prepare('INSERT INTO clicks (channel, ts, day, referrer, visitor_hash) VALUES (?1, ?2, ?3, ?4, ?5)')
            .bind('share', ts, day, referrer, hash).run();
        } catch { /* never block the redirect */ }
      }
    }
  }
  const headers = new Headers({ location: dest.toString(), 'cache-control': 'no-store', 'referrer-policy': 'no-referrer' });
  if (setKs) headers.append('Set-Cookie', shareCookie(code, new URL(request.url)));
  return new Response(null, { status: 302, headers });
}

// A share-link play: first-touch share (source/share_code) OR clicked a share link within ~24h before finishing (click_share_code).
const SHARE_PLAY_SQL = `(source = 'share' OR (share_code IS NOT NULL AND share_code != '') OR (click_share_code IS NOT NULL AND click_share_code != ''))`;
async function shareStats(env) {
  const q = (sql) => env.DB.prepare(sql).all().then(r => r.results || []);
  const one = (sql) => env.DB.prepare(sql).first();
  const [createdRow, createdByDay, clickRow, clicksByDay, playersRow, top, firstRow, pressRow, pressByDay] = await Promise.all([
    one('SELECT COUNT(*) AS total FROM shares'),
    q('SELECT day, COUNT(*) AS created FROM shares GROUP BY day ORDER BY day'),
    one('SELECT COUNT(*) AS clicks, COUNT(DISTINCT visitor_hash) AS unique_clicks FROM share_clicks'),
    q('SELECT day, COUNT(*) AS clicks, COUNT(DISTINCT visitor_hash) AS unique_clicks FROM share_clicks GROUP BY day ORDER BY day'),
    one(`SELECT COUNT(*) AS completions, COUNT(DISTINCT player_id) AS players FROM scores WHERE ${SHARE_PLAY_SQL}`),
    q(`SELECT s.code, s.day, s.score, s.created_at,
              COALESCE(c.clicks, 0) AS clicks, COALESCE(c.unique_clicks, 0) AS unique_clicks,
              COALESCE(p.players, 0) AS players, COALESCE(p.completions, 0) AS completions
       FROM shares s
       LEFT JOIN (SELECT code, COUNT(*) AS clicks, COUNT(DISTINCT visitor_hash) AS unique_clicks FROM share_clicks GROUP BY code) c ON c.code = s.code
       LEFT JOIN (SELECT COALESCE(NULLIF(click_share_code, ''), share_code) AS code, COUNT(*) AS completions, COUNT(DISTINCT player_id) AS players
                  FROM scores WHERE ${SHARE_PLAY_SQL} AND COALESCE(NULLIF(click_share_code, ''), share_code) IS NOT NULL GROUP BY 1) p ON p.code = s.code
       ORDER BY clicks DESC, players DESC, s.created_at DESC
       LIMIT 50`),
    one(`SELECT COUNT(*) AS completions, COUNT(DISTINCT player_id) AS players
         FROM scores WHERE source = 'share' OR (share_code IS NOT NULL AND share_code != '')`),
    one(`SELECT COUNT(*) AS presses, SUM(outcome IN ('copied','shared')) AS ok, SUM(outcome = 'manual') AS manual, SUM(outcome = 'failed') AS failed FROM share_presses`).catch(() => null),
    q(`SELECT day, COUNT(*) AS presses, SUM(outcome IN ('copied','shared')) AS ok, SUM(outcome = 'failed') AS failed FROM share_presses GROUP BY day ORDER BY day`).catch(() => []),
  ]);
  return {
    created: { total: createdRow?.total || 0, by_day: createdByDay, note: 'since 2026-11-24 links are created when the results screen opens; see presses for actual Share taps' },
    presses: { total: pressRow?.presses || 0, ok: pressRow?.ok || 0, manual: pressRow?.manual || 0, failed: pressRow?.failed || 0, by_day: pressByDay },
    clicks: { total: clickRow?.clicks || 0, unique_clicks: clickRow?.unique_clicks || 0, by_day: clicksByDay },
    // Any share-link play (first-touch share OR clicked a share link within ~24h before finishing).
    players: playersRow?.players || 0,
    completions: playersRow?.completions || 0,
    // Players whose first-touch source is a share link (the old definition).
    first_touch: { players: firstRow?.players || 0, completions: firstRow?.completions || 0 },
    top_codes: top,
  };
}

async function getSources(url, env) {
  if (!keyOk(url, env)) return bad('unauthorized', 401);
  const q = (sql) => env.DB.prepare(sql).all().then(r => r.results || []);
  const [clickDay, scoreDay, clickTot, scoreTot, refs] = await Promise.all([
    q(`SELECT channel AS source, day, COUNT(*) AS clicks, COUNT(DISTINCT visitor_hash) AS unique_clicks FROM clicks GROUP BY 1, 2`),
    q(`SELECT COALESCE(NULLIF(source,''),'(untagged)') AS source, day, COUNT(*) AS completions, COUNT(DISTINCT player_id) AS players, ROUND(AVG(score)) AS avg_score FROM scores GROUP BY 1, 2`),
    q(`SELECT channel AS source, COUNT(*) AS clicks, COUNT(DISTINCT visitor_hash) AS unique_clicks FROM clicks GROUP BY 1`),
    q(`SELECT COALESCE(NULLIF(source,''),'(untagged)') AS source, COUNT(*) AS completions, COUNT(DISTINCT player_id) AS players FROM scores GROUP BY 1`),
    q(`SELECT referrer, COUNT(DISTINCT player_id) AS players FROM scores WHERE (source IS NULL OR source='') AND referrer IS NOT NULL AND referrer != '' GROUP BY 1 ORDER BY 2 DESC LIMIT 25`),
  ]);
  const merge = (a, b, keyf) => {
    const m = new Map();
    for (const r of [...a, ...b]) { const k = keyf(r); m.set(k, { clicks: 0, unique_clicks: 0, players: 0, completions: 0, ...(m.get(k) || {}), ...r }); }
    return [...m.values()];
  };
  const byDay = merge(clickDay, scoreDay, r => `${r.source}\t${r.day}`);
  const days = new Map(); for (const r of byDay) { if (!days.has(r.day)) days.set(r.day, []); days.get(r.day).push(r); }
  return json({
    generated_at: new Date().toISOString(),
    by_source: merge(clickTot, scoreTot, r => r.source).sort((a, b) => b.completions - a.completions || b.clicks - a.clicks),
    by_day: [...days.entries()].sort((a, b) => a[0] - b[0]).map(([day, sources]) => ({ day, sources })),
    untagged_referrers: refs,
    shares: await shareStats(env),
  });
}

async function handleRequest(request, env, ctx, url) {
    // Calendar subscription feed
    if (url.pathname === '/daily.ics' && (request.method === 'GET' || request.method === 'HEAD')) {
      // No uid on most calendar-app fetches, so anonParts keeps them countable. Each fetch is its own event (no idParts).
      // HEAD is for Google and other probes; same feed headers, no body, no analytics event.
      if (request.method === 'GET') {
        trackServer(env, ctx, request, 'calendar_feed_fetched', {
          tz: validTimeZone(url.searchParams.get('tz')) || 'floating',
          ua_family: calendarUaFamily(request.headers.get('user-agent') || ''),
        }, { anonParts: ['calendar-feed', request.headers.get('cf-connecting-ip') || '', request.headers.get('user-agent') || ''] });
      }
      return handleCalendarFeed(url, request.method);
    }
    const click = url.pathname.match(/^\/r\/([^/]+)\/?$/);
    if (click && (request.method === 'GET' || request.method === 'HEAD')) return redirectClick(request, env, click[1], request.method === 'GET');
    const sharePath = url.pathname.match(/^\/s\/([^/]+)\/?$/);
    if (sharePath && (request.method === 'GET' || request.method === 'HEAD')) return redirectShare(request, env, sharePath[1], request.method === 'GET', ctx);
    if (/^\/(carousel-ads|carousel-add|carousel_adds|carouseladds|carousel-adds\.html)\/?$/i.test(url.pathname)) return Response.redirect(url.origin + '/carousel-adds', 302); // common misspellings
    if (url.pathname === '/carousel-adds' || url.pathname === '/carousel-adds/') {
      try { return await handleCarouselAdds(request, env, url); } catch (e) { console.error('carousel-adds failed', e); return bad('server error', 500); }
    }
    if (url.pathname === '/carousel' || url.pathname.startsWith('/carousel/')) {
      try { const r = await handleCarousel(request, env, ctx, url); if (r) return r; } catch (e) { return bad('server error', 500); }
    }
    if (url.pathname === '/review' || url.pathname === '/review/' || url.pathname === '/api/review') {
      try { const r = await handleReview(request, env, url); if (r) return r; } catch (e) { return bad('server error', 500); }
    }
    if (isPairPreview(url.pathname) || isFastForward(url.pathname) || url.pathname.startsWith('/preview/')) {
      try { const r = await handlePreview(request, env, url); if (r) return r; } catch (e) { return bad('server error', 500); }
    }
    // Daily Dash is retired: old /dash and /d/<token> links go to the daily game. /api/dash* 404s with the other APIs.
    if (/^\/dash(\/|$)/.test(url.pathname) || /^\/d\/[A-Za-z0-9_-]{8,}\/?$/.test(url.pathname)) {
      return Response.redirect(new URL('/', url).href, 301);
    }
    try { const r = await handlePlayers(request, env, url); if (r) return r; } catch (e) { return bad('server error', 500); }
    if (url.pathname.startsWith('/api/archive')) {
      try { const r = await handleArchive(request, env, url, ctx); if (r) return r; } catch (e) { return bad('server error', 500); }
    }
    if (isGloatPath(url.pathname)) {
      try { const r = await handleGloat(request, env, ctx, url, { shareFor, keyOk, checkDay }); if (r) return r; } catch (e) { return bad('server error', 500); }
    }
    if (url.pathname.startsWith('/api/feedback') || url.pathname.startsWith('/api/admin/feedback')) {
      try { const r = await handleFeedback(request, env, url); if (r) return r; } catch (e) { return bad('server error', 500); }
    }
    if (url.pathname.startsWith('/api/fast-forward/')) {
      if (url.pathname === '/api/fast-forward/puzzle' && request.method === 'GET') return getPuzzle(url, true);
      if (url.pathname === '/api/fast-forward/guess' && request.method === 'POST') return postGuess(request, true);
      return bad('not found', 404);
    }
    if (url.pathname.startsWith('/api/')) {
      try {
        if (url.pathname === '/api/puzzle' && request.method === 'GET') return getPuzzle(url, previewHeaderOk(request, env));
        if (url.pathname === '/api/guess' && request.method === 'POST') return await postGuess(request, previewHeaderOk(request, env), env, ctx);
        if (url.pathname === '/api/score' && request.method === 'POST') return await postScore(request, env, ctx);
        if (url.pathname === '/api/today' && request.method === 'GET') return await getToday(request, url, env);
        if (url.pathname === '/api/share' && request.method === 'POST') return await createShare(request, env, ctx);
        if (url.pathname === '/api/share/press' && request.method === 'POST') return await sharePress(request, env, ctx);
        if (url.pathname === '/api/sources' && request.method === 'GET') return await getSources(url, env);
        if (url.pathname === '/api/whoami' && request.method === 'GET') return whoami(request, env, ctx, url);
        if (url.pathname === '/api/health') return json({ ok: true, days: DAYS.length });
        return bad('not found', 404);
      } catch (e) { return bad('server error', 500); }
    }
    const seo = handleSeo(url);
    if (seo) return seo;
    const legal = handleLegal(url);
    if (legal) return legal;
    return env.ASSETS.fetch(request);
}

export default {
  async fetch(request, env, ctx) {
    const url = new URL(request.url);
    if (isStandardHost(url.hostname)) return handleStandard(request, env, ctx, url); // Standard, the daily averages game (worker/standard.js)
    if (/^\/standard(\/|$)/.test(url.pathname)) return Response.redirect(STANDARD_ORIGIN + '/', 301);
    const moved = routeHost(request, url);
    if (moved) return moved;
    if (url.pathname === '/ingest' || url.pathname.startsWith('/ingest/')) { try { return await ingestProxy(request, env, url); } catch { return bad('bad gateway', 502); } }
    if (/^\/range-preview(?:\.html)?\/?$/.test(url.pathname)) return Response.redirect(new URL('/preview', url), 302);
    if (isRangePage(url.pathname)) {
      try { return await handlePreview(request, env, url) || bad('method not allowed', 405); } catch { return bad('server error', 500); }
    }
    if (isRangeApi(url.pathname)) return rangeApi(request, env, url, DAYS[RANGE_DAY - 1]);
    if (isPairPreviewApi(url.pathname)) return handlePairPreviewApi(request, env, url);
    if (isPairPreview(url.pathname) || isFastForward(url.pathname) || url.pathname.startsWith('/api/fast-forward/') || url.pathname.startsWith('/preview/')) { try { return await handleRequest(request, env, ctx, url); } catch { return bad('server error', 500); } }
    const { uid, issued } = resolveUid(request);
    const req = issued ? withUidCookie(request, uid) : request;
    let res;
    try { res = await handleRequest(req, env, ctx, url); }
    catch { res = bad('server error', 500); }
    return finalizeUid(req, url, res, env, ctx, uid, issued);
  },
};

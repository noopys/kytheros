// Share-to-unlock archive. A player (uid cookie) who shares a result link unlocks the archive for good once someone ELSE opens that link
// and finishes a game. Unlocked players can play any past day; those plays live in archive_plays and never touch scores.
import DAYS from './questions.json';
import { validDays, puzzleNumber, pointsFor, dateForPuzzle, QUESTIONS_PER_DAY, MAX_TOTAL, EPOCH, isRangeDay, parseGuess, scoreGuess, isRangeGuess, versionForGuesses } from '../src/core.js';
import { rescoreDay } from './rescore.js';
import { readUid } from './uid.js';
import { trackServer, trackGuess } from './analytics.js';

const json = (body, status = 200) => new Response(JSON.stringify(body), { status, headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store' } });
const bad = (msg, status = 400) => json({ error: msg }, status);
const PLAYER_RE = /^[A-Za-z0-9-]{16,64}$/;
const MAX_GUESS = 1e15;
const isGuess = (g) => Number.isSafeInteger(g) && g >= 0 && g <= MAX_GUESS;
const questionsFor = (n) => DAYS[(n - 1) % DAYS.length];
const PERCENTILE_MIN = 5;

async function visitorHash(request, env) {
  const data = new TextEncoder().encode(`${env.SOURCES_KEY || ''}|${request.headers.get('CF-Connecting-IP') || ''}|${request.headers.get('User-Agent') || ''}`);
  return [...new Uint8Array(await crypto.subtle.digest('SHA-256', data))].map(b => b.toString(16).padStart(2, '0')).join('');
}

export async function isUnlocked(env, uid) {
  if (!uid) return false;
  const r = await env.DB.prepare('SELECT 1 AS x FROM archive_unlocks WHERE uid = ?1').bind(uid).first();
  return !!r;
}

/** Called after a NEW daily score row was saved. Unlocks the sharer of `code` when the finisher is a different person who opened that link.
 *  Never throws into the game: callers wrap it. Returns the reason string (handy for tests). */
export async function maybeUnlock(env, request, { uid, playerId, code, ctx }) {
  if (!uid || !code) return 'no-code';
  const row = await env.DB.prepare('SELECT code, player_id, uid, creator_hash FROM shares WHERE code = ?1').bind(code).first();
  if (!row) return 'unknown-code';
  if (row.player_id === playerId) return 'self-player';
  let sharer = row.uid;
  if (!sharer) { // links made before this feature: the uid linked to the sharing player_id
    const v = await env.DB.prepare('SELECT uid FROM visitor_players WHERE player_id = ?1 ORDER BY first_seen LIMIT 1').bind(row.player_id).first();
    sharer = v?.uid || null;
  }
  if (!sharer) return 'sharer-unknown';
  if (sharer === uid) return 'self-uid';
  const mine = await env.DB.prepare('SELECT 1 AS x FROM visitor_players WHERE uid = ?1 AND player_id = ?2').bind(uid, row.player_id).first();
  if (mine) return 'self-player-link';
  const hash = await visitorHash(request, env);
  if (row.creator_hash && row.creator_hash === hash) return 'self-hash';
  // The finisher must really have opened the link (a /s/<code> click by this uid or this visitor hash).
  const click = await env.DB.prepare('SELECT 1 AS x FROM share_clicks WHERE code = ?1 AND (uid = ?2 OR visitor_hash = ?3) LIMIT 1').bind(code, uid, hash).first();
  if (!click) return 'no-click';
  const ins = await env.DB.prepare('INSERT OR IGNORE INTO archive_unlocks (uid, unlocked_at, by_code, by_uid, by_player_id) VALUES (?1, ?2, ?3, ?4, ?5)')
    .bind(sharer, Date.now(), code, uid, playerId).run();
  // PostHog archive_unlocked, for the SHARER (not this request's player): no IP/geo from this request, one event per sharer.
  if (ins?.meta?.changes > 0) trackServer(env, ctx, request, 'archive_unlocked', { by_code: code }, { uid: sharer, noIp: true, idParts: [sharer] });
  return 'unlocked';
}

/** First instant the next puzzle is live (end of `day`), honouring the extra 12 Nov puzzle and early rollovers. */
const endCache = new Map();
export function dayEndMs(day) {
  if (endCache.has(day)) return endCache.get(day);
  let lo = Date.UTC(EPOCH.y, EPOCH.m - 1, EPOCH.d), hi = Date.now() + 3 * 86400000;
  while (hi - lo > 1000) { const mid = Math.floor((lo + hi) / 2); if (puzzleNumber(new Date(mid)) > day) hi = mid; else lo = mid; }
  endCache.set(day, hi); return hi;
}

/** A finished day's stats, frozen: only scores saved before that day ended. Same shape as /api/today. */
async function frozenStats(db, day, score) {
  await rescoreDay(db, day, questionsFor(day).map((q) => q.a));   // that day's leaderboard on the v2 scale
  const end = dayEndMs(day);
  const rows = await db.prepare('SELECT score, COUNT(*) AS n FROM scores WHERE day = ?1 AND created_at < ?2 GROUP BY score ORDER BY score').bind(day, end).all();
  const counts = (rows.results || []).map(r => ({ score: r.score, n: r.n }));
  let total = 0, sum = 0; const buckets = Array(10).fill(0);
  for (const r of counts) { total += r.n; sum += r.score * r.n; buckets[Math.max(0, Math.min(9, Math.floor((r.score * 10) / MAX_TOTAL)))] += r.n; }
  const out = { day, total, avg: total ? Math.round(sum / total) : null, average: total ? Math.round((sum / total) * 10) / 10 : null, counts, buckets, enough: total >= PERCENTILE_MIN, frozen: true };
  if (score != null) {
    let lower = 0, higher = 0;
    for (const r of counts) { if (r.score < score) lower += r.n; else if (r.score > score) higher += r.n; }
    Object.assign(out, { score, place: higher + 1, lower, betterThan: total ? Math.floor((100 * lower) / total) : 0 });
  }
  return out;
}

function pastDay(day) {
  if (!Number.isInteger(day)) return 'day must be an integer';
  const today = validDays(Date.now())[1];
  if (day < 1 || day >= today) return `day ${day} is not in the archive (1-${today - 1})`;
  return null;
}

export async function handleArchive(request, env, url, ctx) {
  const p = url.pathname;
  if (!p.startsWith('/api/archive')) return null;
  const uid = readUid(request);
  const unlocked = await isUnlocked(env, uid);

  if (p === '/api/archive/status' && request.method === 'GET') {
    if (!uid) return json({ unlocked: false, pending: false, toast: false });
    if (unlocked) {
      const u = await env.DB.prepare('SELECT toast_seen_at FROM archive_unlocks WHERE uid = ?1').bind(uid).first();
      return json({ unlocked: true, pending: false, toast: !u?.toast_seen_at });
    }
    const pr = await env.DB.prepare('SELECT 1 AS x FROM share_presses WHERE code IN (SELECT code FROM shares WHERE uid = ?1) AND outcome IN (\'copied\',\'shared\',\'manual\') LIMIT 1').bind(uid).first();
    return json({ unlocked: false, pending: !!pr, toast: false });
  }
  if (p === '/api/archive/seen' && request.method === 'POST') {
    if (unlocked) await env.DB.prepare('UPDATE archive_unlocks SET toast_seen_at = ?2 WHERE uid = ?1 AND toast_seen_at IS NULL').bind(uid, Date.now()).run();
    return json({ ok: true });
  }
  if (!unlocked) return bad('archive locked', 403);

  const today = validDays(Date.now())[1];
  if (p === '/api/archive/days' && request.method === 'GET') {
    const plays = await env.DB.prepare('SELECT day, score, guesses, scoring_version FROM archive_plays WHERE uid = ?1').bind(uid).all();
    // Use the stored score once a play is on a ranked-tier /600 scale (v2+). Do not recompute with the current rule, or older bronze/gold/silver scores would jump.
    // Leftover v1 rows (if any) are shown on the v2 scale from their guesses.
    const playScore = (r) => {
      if (Number.isInteger(r.scoring_version) && r.scoring_version >= 2 && Number.isInteger(r.score)) return Math.min(r.score, MAX_TOTAL);
      try { const g = JSON.parse(r.guesses), qs = questionsFor(r.day); if (Array.isArray(g) && g.length === QUESTIONS_PER_DAY && g.every(isGuess)) return g.reduce((a, x, i) => a + pointsFor(x, qs[i].a, 2), 0); } catch {}
      return Math.min(r.score, MAX_TOTAL);
    };
    const by = new Map((plays.results || []).map(r => [r.day, playScore(r)]));
    const days = []; for (let d = today - 1; d >= 1; d--) days.push({ day: d, date: dateForPuzzle(d), score: by.has(d) ? by.get(d) : null });
    return json({ today, max: MAX_TOTAL, days });
  }
  if (p === '/api/archive/puzzle' && request.method === 'GET') {
    const day = Number(url.searchParams.get('day'));
    const err = pastDay(day); if (err) return bad(err);
    return json({ day, date: dateForPuzzle(day), range: isRangeDay(day), questions: questionsFor(day).map(({ q, unit, icon }) => ({ q, unit, icon })) });
  }
  if (p === '/api/archive/guess' && request.method === 'POST') {
    let b; try { b = await request.json(); } catch { return bad('invalid JSON'); }
    const { day, i } = b || {};
    const err = pastDay(day); if (err) return bad(err);
    if (!Number.isInteger(i) || i < 0 || i >= QUESTIONS_PER_DAY) return bad('invalid question index');
    const guess = parseGuess(b.guess, day); if (guess === null) return bad('guess must be a whole number or a range from 1 to 10,000');
    const Q = questionsFor(day)[i];
    const { points, tier, over, exact, version: ver } = scoreGuess(guess, Q.a, day);
    trackGuess(env, ctx, request, { day, i, points, tier, over, exact, ver, mode: 'archive' });
    return json({ i, guess, ...(isRangeGuess(guess) ? guess : {}), answer: Q.a, unit: Q.unit, points, tier, scoring: ver, over, src: Q.src, fact: Q.fact });
  }
  if (p === '/api/archive/score' && request.method === 'POST') {
    let b; try { b = await request.json(); } catch { return bad('invalid JSON'); }
    const { day, playerId, guesses } = b || {};
    const err = pastDay(day); if (err) return bad(err);
    if (typeof playerId !== 'string' || !PLAYER_RE.test(playerId)) return bad('invalid playerId');
    const gs = Array.isArray(guesses) && guesses.length === QUESTIONS_PER_DAY ? guesses.map((g) => parseGuess(g, day)) : null;
    if (!gs || gs.includes(null)) return bad('guesses must be 6 whole numbers or ranges');
    const qs = questionsFor(day);
    const ver = versionForGuesses(gs, day);
    const scored = gs.map((g, i) => scoreGuess(g, qs[i].a, day));
    const points = scored.map((s) => s.points);
    const score = points.reduce((a, c) => a + c, 0);
    const vals = [day, uid, playerId, score, JSON.stringify(points), JSON.stringify(gs), Date.now()];
    const insert = (versioned) => env.DB.prepare(`INSERT OR IGNORE INTO archive_plays (day, uid, player_id, score, points, guesses, created_at${versioned ? ', scoring_version' : ''}) VALUES (?1, ?2, ?3, ?4, ?5, ?6, ?7${versioned ? ', ?8' : ''})`)
      .bind(...vals, ...(versioned ? [ver] : [])).run();
    const ins = await insert(true).catch((e) => /scoring_version/.test(String(e && e.message)) ? insert(false) : Promise.reject(e));   // before migration 0019
    if (ins?.meta?.changes > 0) { // a new archive play = a finished game in mode 'archive' (same event the browser sent)
      trackServer(env, ctx, request, 'game_finished', {
        day, mode: 'archive', score, scoring_version: ver, tiers: scored.map((s) => s.tier), overs: scored.filter((s) => s.over).length, exact: scored.filter((s) => s.exact).length, player_id: playerId,
      }, { idParts: ['archive', day, uid] });
    }
    const mine = await env.DB.prepare('SELECT score FROM archive_plays WHERE day = ?1 AND uid = ?2').bind(day, uid).first();
    return json({ ...(await frozenStats(env.DB, day, mine.score)), points, max: MAX_TOTAL, archive: true });
  }
  if (p === '/api/archive/stats' && request.method === 'GET') {
    const day = Number(url.searchParams.get('day'));
    const err = pastDay(day); if (err) return bad(err);
    const mine = await env.DB.prepare('SELECT score FROM archive_plays WHERE day = ?1 AND uid = ?2').bind(day, uid).first();
    return json({ ...(await frozenStats(env.DB, day, mine ? mine.score : null)), max: MAX_TOTAL, archive: true });
  }
  return bad('not found', 404);
}

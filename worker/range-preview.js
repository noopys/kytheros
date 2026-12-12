// Public playable prototype of a single specified example, not a day selector.
// No daily scores, player IDs, cookies, share codes or analytics are read or written.
import { dateForPuzzle, TIER_ORDER, tierPcts } from '../src/core.js';
import { validRangeBound, scoreRange } from '../src/range-core.js';

export const RANGE_DAY = 30;
const DATE = dateForPuzzle(RANGE_DAY);
const COHORT = DATE + '-range-v2'; // v2: ranges from 1 to 10,000 scored by tightness (v1 runs stay apart)
const API = '/api/range-preview';
const UUID = /^[a-f0-9]{8}-[a-f0-9]{4}-4[a-f0-9]{3}-[89ab][a-f0-9]{3}-[a-f0-9]{12}$/i;
const HEADERS = { 'cache-control': 'no-store', 'x-robots-tag': 'noindex, nofollow', 'referrer-policy': 'no-referrer' };
const json = (value, status = 200) => Response.json(value, { status, headers: HEADERS });
const fail = (message, status = 400) => json({ error: message }, status);
const BODY_LIMIT = 4096;
export const isRangePage = (path) => /^\/preview\/?$/.test(path);
export const isRangeApi = (path) => path === API || path.startsWith(API + '/');

async function bodyOf(request) {
  if (Number(request.headers.get('content-length')) > BODY_LIMIT) return { error: fail('Range is too long.', 413) };
  const reader = request.body?.getReader();
  if (!reader) return { error: fail('Invalid JSON.') };
  const chunks = []; let bytes = 0;
  try {
    for (;;) {
      const chunk = await reader.read();
      if (chunk.done) break;
      bytes += chunk.value.byteLength;
      if (bytes > BODY_LIMIT) { void reader.cancel(); return { error: fail('Range is too long.', 413) }; }
      chunks.push(chunk.value);
    }
    const buf = new Uint8Array(bytes);
    let at = 0; for (const part of chunks) { buf.set(part, at); at += part.byteLength; }
    return { value: JSON.parse(new TextDecoder().decode(buf)) };
  } catch { return { error: fail('Invalid JSON.') }; }
  finally { reader.releaseLock(); }
}

// First submission wins atomically. A network retry with the same interval is
// idempotent, including if the user has already advanced to a later round.
async function recordGuess(db, id, round, lo, hi, tier, points, lastRound) {
  const data = JSON.stringify({ lo, hi, tier });
  const saved = round === 0
    ? await db.prepare(`INSERT INTO pair_preview_runs (puzzle,run_id,guesses,rounds,score)
        VALUES (?,?,json_array(json(?)),1,?) ON CONFLICT(puzzle,run_id) DO NOTHING RETURNING id`)
      .bind(COHORT, id, data, points).first()
    : await db.prepare(`UPDATE pair_preview_runs SET guesses=json_insert(guesses,'$[#]',json(?)),
        rounds=rounds+1, score=score+?, finished_at=? WHERE puzzle=? AND run_id=? AND rounds=? RETURNING id`)
      .bind(data, points, round === lastRound ? Date.now() : null, COHORT, id, round).first();
  if (saved) return true;
  const existing = await db.prepare("SELECT json_extract(guesses, ?) AS guess FROM pair_preview_runs WHERE puzzle=? AND run_id=?")
    .bind(`$[${round}]`, COHORT, id).first();
  const previous = existing?.guess && JSON.parse(existing.guess);
  return previous?.lo === lo && previous?.hi === hi;
}

async function distribution(db, round) {
  const { results } = await db.prepare(`SELECT json_extract(guesses, ?) AS tier, count(*) AS n
    FROM pair_preview_runs WHERE puzzle=? AND rounds>? GROUP BY 1`).bind(`$[${round}].tier`, COHORT, round).all();
  const counts = Object.fromEntries(TIER_ORDER.map(k => [k, 0]));
  for (const row of results) if (TIER_ORDER.includes(row.tier)) counts[row.tier] = row.n;
  const n = Object.values(counts).reduce((a,b) => a+b, 0);
  return n ? { n, pct: tierPcts(counts) } : null;
}

async function finishedStats(db, id) {
  const row = await db.prepare('SELECT score FROM pair_preview_runs WHERE puzzle=? AND run_id=? AND finished_at IS NOT NULL')
    .bind(COHORT, id).first();
  if (!row) return fail('Finish the preview to see your score.', 404);
  const { results: counts } = await db.prepare('SELECT score, COUNT(*) AS n FROM pair_preview_runs WHERE puzzle=? AND finished_at IS NOT NULL GROUP BY score ORDER BY score')
    .bind(COHORT).all();
  let sum = 0, total = 0, higher = 0, lower = 0;
  for (const item of counts) {
    sum += item.score * item.n; total += item.n;
    if (item.score > row.score) higher += item.n;
    if (item.score < row.score) lower += item.n;
  }
  return json({ counts, total, place: higher + 1, lower, enough: total >= 5,
    average: total ? Math.round(sum / total * 10) / 10 : null, betterThan: total ? Math.floor(lower / total * 100) : 0 });
}

export async function rangeApi(request, env, url, questions) {
  const path = url.pathname;
  try {
    if (path === API + '/stats' && request.method === 'GET') {
      const id = url.searchParams.get('run') || '';
      if (!UUID.test(id)) return fail('Invalid preview run.');
      return await finishedStats(env.DB, id.toLowerCase());
    }
    if (path === API + '/puzzle' && request.method === 'GET')
      return json({ day: RANGE_DAY, date: DATE, questions: questions.map(({ q, unit, icon }) => ({ q, unit, icon })) });
    if (path !== API + '/guess' || request.method !== 'POST') return fail('Not found.', 404);
    const { value, error } = await bodyOf(request); if (error) return error;
    const { runId, round, lo, hi } = value || {};
    if (typeof runId !== 'string' || !UUID.test(runId)) return fail('Invalid preview run.');
    if (!Number.isInteger(round) || round < 0 || round >= questions.length) return fail('Invalid question.');
    if (!validRangeBound(lo) || !validRangeBound(hi)) return fail('Enter whole numbers from 1 to 10,000.');
    if (Number(hi) < Number(lo)) return fail('Max must be at least Min.');
    const { a: answer, unit, fact, src } = questions[round];
    const { tier, points } = scoreRange(lo, hi, answer);
    if (!await recordGuess(env.DB, runId.toLowerCase(), round, lo, hi, tier, points, questions.length - 1))
      return fail('That range is already locked, or this question is out of order.', 409);
    // The player's result is durable even if the optional chart cannot load.
    let dist = null; try { dist = await distribution(env.DB, round); } catch { /* optional */ }
    return json({ round, lo, hi, answer, unit, fact, src, tier, points, dist });
  } catch (e) {
    console.error('Range preview unavailable:', e?.name);
    return fail('The preview could not save your range. Try again.', 503);
  }
}

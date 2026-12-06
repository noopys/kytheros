// Scoring v2 re-scores leftover v1 rows from their stored guesses (100/80/50/20/0/0), so pre-v2 rows share the ranked
// /600 scale with other v2 plays. Never rewrites rows already on v2 or later (v3 is 100/80/70/50/30/0 and is not backfilled).
// Rows saved under v1 (guess÷answer×100, 150 exact, day /900) have scoring_version 1 (migration 0019 default); this rewrites
// their score + points with the v2 rule in one SQL statement per day and table and marks them 2. Idempotent, cheap when
// nothing is left (filtered on the day index), and never blocks a response.
// Bulk backfill for every day: scripts/rescore-v2.mjs (prints the same SQL for `wrangler d1 execute`).
import { QUESTIONS_PER_DAY } from '../src/core.js';

const V2 = 2;

/** SQL for one question's v2 points, from the stored guesses JSON (mirrors core.js pointsFor(..., 2) exactly). */
function pointsSql(i, a) {
  if (!Number.isSafeInteger(a) || a < 1) throw new Error('bad answer');
  const g = `CAST(json_extract(guesses, '$[${i}]') AS INTEGER)`;
  return `(CASE WHEN ${g} IS NULL OR ${g} > ${a} OR ${g} <= 0 THEN 0 WHEN ${g} = ${a} THEN 100 ` +
    `WHEN 5 * (${a} - ${g}) <= ${a} OR ${a} - ${g} = 1 THEN 80 WHEN 2 * ${g} >= ${a} THEN 50 WHEN 5 * ${g} >= ${a} THEN 20 ELSE 0 END)`;
}
/** UPDATE statements (scores + archive_plays) that re-score one day's leftover v1 rows. `answers` = the day's 6 answers. */
export function rescoreSql(day, answers) {
  if (!Number.isInteger(day) || answers.length !== QUESTIONS_PER_DAY) throw new Error('bad day');
  const each = answers.map((a, i) => pointsSql(i, a));
  const set = `score = ${each.join(' + ')}, points = json_array(${each.join(', ')}), scoring_version = ${V2}`;
  const where = `day = ${day} AND scoring_version < ${V2} AND json_valid(guesses) AND json_array_length(guesses) = ${QUESTIONS_PER_DAY}`;
  return [`UPDATE scores SET ${set} WHERE ${where}`, `UPDATE archive_plays SET ${set} WHERE ${where}`];
}

const lastRun = new Map();   // day -> ms (per isolate): re-check at most once a minute, so rows from a pre-deploy isolate still get caught
const TTL = 60000;
/** Re-score this day's leftover v1 rows if any are left. Swallows every error (e.g. migration 0019 not applied yet). */
export async function rescoreDay(db, day, answers) {
  const now = Date.now();
  if (!db || now - (lastRun.get(day) || 0) < TTL) return;
  lastRun.set(day, now);
  try { await db.batch(rescoreSql(day, answers).map((s) => db.prepare(s))); } catch { /* column missing / db hiccup: stats still work */ }
}

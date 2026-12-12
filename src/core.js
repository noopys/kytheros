// Shared game logic (browser + Worker).
import { scoreRange, validRangeBound } from './range-core.js';
export const EPOCH = { y: 2026, m: 11, d: 11 }; // Kytheros #1 = 11 Nov 2026
export const TZ = 'America/Los_Angeles';
// 4 PM Pacific on 12 Nov 2026 (PST = UTC−8): one extra puzzle that afternoon,
// then a new puzzle every midnight PT thereafter.
export const EXTRA_PUZZLE_AT = Date.parse('2026-11-13T00:00:00.000Z');
export const QUESTIONS_PER_DAY = 6;
export const MAX_POINTS = 100;
export const MAX_TOTAL = QUESTIONS_PER_DAY * MAX_POINTS; // 600
/** Bump when the per-question rule changes. Stored with every score row and analytics event so old stats never mix with new.
 *  v1: guess÷answer×100, 150 if exact. v2: ranked tiers 100/80/50/20/0/0. v3 (from #27): 100/80/70/50/30/0.
 *  v4 (from #33, 12 Dec 2026): range answers (range-core.js). A plain number sent on a range day still scores as v3. */
export const SCORING_VERSION = 4;
export const V3_START_DAY = 27;
/** First puzzle answered with a range. Earlier days, and their archive plays, keep the single-number game. */
export const RANGE_START_DAY = 33;
export const isRangeDay = (day) => Number.isInteger(day) && day >= RANGE_START_DAY;
export function scoringVersionForDay(day) {
  return isRangeDay(day) ? 4 : Number.isInteger(day) && day >= V3_START_DAY ? 3 : 2;
}

// One-off early rollovers: from the given instant the next PT day's puzzle is live.
// 2026-11-22: rolled at midnight Mountain (07:00Z) instead of midnight Pacific (08:00Z).
// 2026-11-27: Day 18 opened early at 9:40 PM MT Nov 26 (04:40Z), treated as the midnight PT rollover.
export const EARLY_ROLLOVER = { '2026-11-22': '2026-11-22T07:00:00.000Z', '2026-11-27': '2026-11-27T04:40:00.000Z' };
const EARLY = Object.entries(EARLY_ROLLOVER).map(([iso, at]) => {
  const [y, m, d] = iso.split('-').map(Number);
  return [Date.parse(at), Date.UTC(y, m - 1, d, 12)]; // [start, a moment safely inside that PT day]
});
/** Instant used for "which PT day is it": inside an early-rollover window, jump to the next day. */
export function effectiveMs(ms) {
  for (const [start, inside] of EARLY) {
    if (ms >= start && ms < inside && zonedParts(ms).d !== zonedParts(inside).d) return inside;
  }
  return ms;
}
/** PT calendar date (YYYY-MM-DD) for an instant, honouring early rollovers. */
export function ptYmd(ms = Date.now()) {
  const { y, m, d } = zonedParts(effectiveMs(+ms));
  return `${y}-${String(m).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
}

const dayIndex = (y, m, d) => Math.floor(Date.UTC(y, m - 1, d) / 86400000);

const dtf = new Intl.DateTimeFormat('en-US', {
  timeZone: TZ,
  year: 'numeric',
  month: '2-digit',
  day: '2-digit',
  hour: '2-digit',
  minute: '2-digit',
  second: '2-digit',
  hourCycle: 'h23',
});

/** Calendar and clock parts in America/Los_Angeles for a UTC instant. */
export function zonedParts(ms) {
  const o = {};
  for (const { type, value } of dtf.formatToParts(new Date(ms))) {
    if (type !== 'literal') o[type] = value;
  }
  return { y: +o.year, m: +o.month, d: +o.day, h: +o.hour, min: +o.minute, s: +o.second };
}

/** UTC ms for a wall-clock time in America/Los_Angeles (handles DST). */
export function zonedDateToMs(y, mo, d, h = 0, min = 0, s = 0) {
  let guess = Date.UTC(y, mo - 1, d, h + 8, min, s);
  for (let i = 0; i < 8; i++) {
    const p = zonedParts(guess);
    const want = Date.UTC(y, mo - 1, d, h, min, s);
    const got = Date.UTC(p.y, p.m - 1, p.d, p.h, p.min, p.s);
    const diff = want - got;
    if (diff === 0) return guess;
    guess += diff;
  }
  return guess;
}

/** Puzzle number for an instant. Same worldwide: rolls at midnight Pacific Time.
 *  On 12 Nov 2026 a second puzzle starts at 4 PM PT so that calendar day has
 *  two games instead of stretching the morning puzzle until midnight. */
export function puzzleNumber(date = new Date()) {
  const ms = +date;
  const { y, m, d } = zonedParts(effectiveMs(ms));
  let n = dayIndex(y, m, d) - dayIndex(EPOCH.y, EPOCH.m, EPOCH.d) + 1;
  if (ms >= EXTRA_PUZZLE_AT) n += 1;
  return Math.max(1, n);
}

/** Today's puzzle, as a [lo, hi] range. Everyone worldwide shares one day. */
export function validDays(nowMs = Date.now()) {
  const n = puzzleNumber(new Date(nowMs));
  return [n, n];
}

/** Instant the next puzzle goes live (4 PM PT on 12 Nov 2026, then every midnight PT). */
export function nextRollover(nowMs = Date.now()) {
  if (nowMs < EXTRA_PUZZLE_AT) return EXTRA_PUZZLE_AT;
  const p = zonedParts(effectiveMs(nowMs));
  const tmr = new Date(Date.UTC(p.y, p.m - 1, p.d + 1));
  return zonedDateToMs(tmr.getUTCFullYear(), tmr.getUTCMonth() + 1, tmr.getUTCDate(), 0, 0, 0);
}

/** PT calendar date this puzzle starts on (days 2 and 3 both start on 2026-11-12). */
export function dateForPuzzle(n) {
  const extraNum = puzzleNumber(new Date(EXTRA_PUZZLE_AT));
  let days = n - 1;
  if (n >= extraNum) days -= 1;
  return new Date(Date.UTC(EPOCH.y, EPOCH.m - 1, EPOCH.d + days)).toISOString().slice(0, 10);
}

export function puzzleNumbersForIso(iso) {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(iso);
  if (!m) return [];
  const y = +m[1], mo = +m[2], d = +m[3];
  const days = dayIndex(y, mo, d) - dayIndex(EPOCH.y, EPOCH.m, EPOCH.d);
  if (days < 0) return [];
  const extraNum = puzzleNumber(new Date(EXTRA_PUZZLE_AT));
  const shareIso = dateForPuzzle(extraNum);
  if (iso === shareIso) return [extraNum - 1, extraNum];
  const [sy, smo, sd] = shareIso.split('-').map(Number);
  if (dayIndex(y, mo, d) > dayIndex(sy, smo, sd)) return [days + 2];
  return [days + 1];
}

// ---------- scoring: ranked tiers ----------
// Single-number days (before #33): closest without going over, in tiers by how far UNDER the answer the guess is. Boundaries are inclusive and pure integer
// math (no floats): Platinum if 5×(answer−guess) ≤ answer, Gold if 2×guess ≥ answer, Silver if 5×guess ≥ answer.
// Tiny answers: when 20% of the answer is under 1 (answers 2–4), being 1 under still counts as Platinum. A guess of 0 never scores.
// Points (v3, from puzzle #27): Diamond 100, Platinum 80, Gold 70, Silver 50, Bronze 30, Bust 0. v2 was 100/80/50/20/0/0.
export const TIERS = {
  diamond:  { key: 'diamond',  name: 'Diamond',  pts: 100, emoji: '💎', rule: 'Exact' },
  platinum: { key: 'platinum', name: 'Platinum', pts: 80,  emoji: '💠', rule: 'Within 20% under' },
  gold:     { key: 'gold',     name: 'Gold',     pts: 70,  emoji: '🥇', rule: 'Within 50% under' },
  silver:   { key: 'silver',   name: 'Silver',   pts: 50,  emoji: '🥈', rule: 'Within 80% under' },
  bronze:   { key: 'bronze',   name: 'Bronze',   pts: 30,  emoji: '🥉', rule: 'More than 80% under' },
  bust:     { key: 'bust',     name: 'Bust',     pts: 0,   emoji: '💥', rule: 'Over the answer' },
};
export const TIER_ORDER = ['diamond', 'platinum', 'gold', 'silver', 'bronze', 'bust'];
const TIER_PTS = {
  2: { diamond: 100, platinum: 80, gold: 50, silver: 20, bronze: 0, bust: 0 },
  3: { diamond: 100, platinum: 80, gold: 70, silver: 50, bronze: 30, bust: 0 },
};
TIER_PTS[4] = TIER_PTS[3]; // a single number on a range day
/** Players needed on a question before its tier breakdown is shown (below this the card shows no breakdown). */
export const DIST_MIN = 20;
/** Whole-number percent per tier from raw counts, always adding to 100 (largest remainder). All zeros when there are no players. */
export function tierPcts(counts) {
  const n = TIER_ORDER.reduce((a, k) => a + (counts?.[k] || 0), 0);
  if (!n) return Object.fromEntries(TIER_ORDER.map((k) => [k, 0]));
  const raw = TIER_ORDER.map((k) => ((counts[k] || 0) * 100) / n), out = raw.map(Math.floor);
  let left = 100 - out.reduce((a, b) => a + b, 0);
  raw.map((v, i) => [v - Math.floor(v), i]).sort((a, b) => b[0] - a[0] || a[1] - b[1]).forEach(([, i]) => { if (left > 0) { out[i]++; left--; } });
  return Object.fromEntries(TIER_ORDER.map((k, i) => [k, out[i]]));
}
/** Points for a named tier on a given scoring version (v2 or current). */
export function tierPoints(tier, version = SCORING_VERSION) {
  const table = TIER_PTS[version] || TIER_PTS[SCORING_VERSION];
  return table[tier] ?? 0;
}
/** Tier key for a guess: 'diamond' | 'platinum' | 'gold' | 'silver' | 'bronze' | 'bust'. */
export function tierFor(guess, answer) {
  if (!Number.isFinite(guess) || !Number.isFinite(answer) || guess < 0) return 'bronze';
  if (guess > answer) return 'bust';
  if (guess === answer) return 'diamond';
  if (guess <= 0) return 'bronze';
  const short = answer - guess;
  if (5 * short <= answer || short === 1) return 'platinum';
  if (2 * guess >= answer) return 'gold';
  if (5 * guess >= answer) return 'silver';
  return 'bronze';
}
/** Points out of 100 for one guess (the tier's points on that scoring version). A guess of 0 never scores. */
export function pointsFor(guess, answer, version = SCORING_VERSION) {
  if (!Number.isFinite(guess) || guess <= 0) return 0;
  return tierPoints(tierFor(guess, answer), version);
}
/** The guess's tier, points and a plain "how far off" line ("Exact", "12 under", "3 over"). */
export function scoreOf(guess, answer, version = SCORING_VERSION) {
  const tier = tierFor(guess, answer), t = TIERS[tier];
  const d = answer - guess;
  const off = d === 0 ? 'Exact' : d > 0 ? `${fmt(d)} under` : `${fmt(-d)} over`;
  return { tier, name: t.name, pts: pointsFor(guess, answer, version), emoji: t.emoji, off };
}
/** One emoji per question for the share text. */
export const tierEmoji = (tier) => (TIERS[tier] || TIERS.bronze).emoji;
export const fmt = (n) => Number(n).toLocaleString('en-US');

const MAX_GUESS = 1e15;
/** A guess as sent by a browser, checked: a whole number (single-number game, any day), or { lo, hi } on a range day.
 *  Range ends may be numbers or digit strings. Returns the clean guess ({ lo, hi } as numbers), or null if invalid. */
export function parseGuess(g, day) {
  if (Number.isSafeInteger(g) && g >= 0 && g <= MAX_GUESS) return g;
  if (!isRangeDay(day) || !g || typeof g !== 'object' || Array.isArray(g)) return null;
  const lo = typeof g.lo === 'number' || typeof g.lo === 'string' ? String(g.lo) : '';
  const hi = typeof g.hi === 'number' || typeof g.hi === 'string' ? String(g.hi) : '';
  if (!validRangeBound(lo) || !validRangeBound(hi) || Number(lo) > Number(hi)) return null;
  return { lo: Number(lo), hi: Number(hi) };
}
export const isRangeGuess = (g) => !!g && typeof g === 'object';
/** Score one parsed guess: { tier, points, over (missed: over the answer, or outside the range), exact, version }. */
export function scoreGuess(g, answer, day) {
  if (isRangeGuess(g)) {
    const { tier, points } = scoreRange(g.lo, g.hi, answer);
    return { tier, points, over: tier === 'bust', exact: g.lo === g.hi && g.lo === answer, version: 4 };
  }
  const version = Math.min(scoringVersionForDay(day), 3);
  return { tier: tierFor(g, answer), points: pointsFor(g, answer, version), over: g > answer, exact: g === answer, version };
}
/** Scoring version stored with a finished day: 4 when any answer is a range. */
export const versionForGuesses = (gs, day) => gs.some(isRangeGuess) ? 4 : Math.min(scoringVersionForDay(day), 3);

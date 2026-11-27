// Shared game logic (browser + Worker).
export const EPOCH = { y: 2026, m: 11, d: 11 }; // Kytheros #1 = 11 Nov 2026
export const TZ = 'America/Los_Angeles';
// 4 PM Pacific on 12 Nov 2026 (PST = UTC−8): one extra puzzle that afternoon,
// then a new puzzle every midnight PT thereafter.
export const EXTRA_PUZZLE_AT = Date.parse('2026-11-13T00:00:00.000Z');
export const QUESTIONS_PER_DAY = 6;
export const MAX_POINTS = 150;
export const MAX_TOTAL = QUESTIONS_PER_DAY * MAX_POINTS;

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

/** Closest without going over: guess÷answer×100, 150 if exact, 0 if over. */
export function pointsFor(guess, answer) {
  if (!Number.isFinite(guess) || guess < 0 || guess > answer) return 0;
  if (guess === answer) return 150;
  return Math.round((100 * guess) / answer);
}
export function bar(points, over) {
  if (over) return '💥';
  if (points >= 150) return '⭐⭐⭐⭐⭐';
  const n = Math.max(0, Math.min(5, Math.round(points / 20)));
  return '🟨'.repeat(n) + '⬛'.repeat(5 - n);
}
export const fmt = (n) => Number(n).toLocaleString('en-US');

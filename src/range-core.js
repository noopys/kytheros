// Range mode only (kytheros.app/preview). Shared by the browser (live points while you pick) and the Worker (the real score).
// Every answer is a whole number from 1 to 10,000. Points depend only on how tight the range is, so the player sees them
// before locking in: hi / lo is the range's ratio, and points fall along a curve as it widens.
//   exact (one number)      Diamond  100
//   hi up to 1.25 x lo      Platinum 80 to 90   (two numbers in a row, like 7 to 8, also count)
//   hi up to 2 x lo         Gold     70 to 79
//   hi up to 5 x lo         Silver   50 to 69
//   anything wider          Bronze   1 to 49    (49 at just over 5x, 30 at 10x, 1 for the whole 1 to 10,000)
//   answer outside range    Bust     0
export const RANGE_MIN = 1, RANGE_MAX = 10000;

/** A bound as sent to the Worker: a plain decimal string from 1 to 10,000. */
export function validRangeBound(s) {
  return typeof s === 'string' && /^[1-9][0-9]{0,4}$/.test(s) && Number(s) <= RANGE_MAX;
}

/** The tier a range earns if it catches the answer. */
export function rangeTier(lo, hi) {
  lo = Number(lo); hi = Number(hi);
  if (lo === hi) return 'diamond';
  const d = hi - lo;
  if (5 * d <= hi || d === 1) return 'platinum';
  if (2 * lo >= hi) return 'gold';
  if (5 * lo >= hi) return 'silver';
  return 'bronze';
}

// Points fall in straight lines between these ratios, then along a log curve past 10x.
const BREAKS = [[1, 90], [1.25, 80], [2, 70], [5, 50], [10, 30]];
const TOP = { platinum: 90, gold: 79, silver: 69, bronze: 49 }; // each tier stays below the one above it
/** For the help list. */
export const RANGE_POINTS = { diamond: '100', platinum: '80–90', gold: '70–79', silver: '50–69', bronze: '1–49', bust: '0' };

/** Points a range earns if it catches the answer. */
export function rangePoints(lo, hi) {
  lo = Number(lo); hi = Number(hi);
  if (lo === hi) return 100;
  const R = hi - lo === 1 ? Math.min(hi / lo, 1.25) : hi / lo;
  let p = 30;
  if (R > 10) p = Math.max(1, Math.min(29, Math.round(1 + 29 * (1 - Math.log(R / 10) / Math.log(1000)))));
  else for (let k = 1; k < BREAKS.length; k++) {
    const [r0, p0] = BREAKS[k - 1], [r1, p1] = BREAKS[k];
    if (R <= r1) { p = Math.round(p0 + (p1 - p0) * (R - r0) / (r1 - r0)); break; }
  }
  return Math.min(p, TOP[rangeTier(lo, hi)]);
}

/** Both ends count. A miss is a bust. */
export function scoreRange(lo, hi, answer) {
  const l = Number(lo), h = Number(hi), a = Number(answer);
  if (!(Number.isInteger(l) && Number.isInteger(h) && l >= RANGE_MIN && h <= RANGE_MAX && l <= h)) throw new RangeError('Min must be at most Max, both from 1 to 10,000.');
  if (a < l || a > h) return { tier: 'bust', points: 0 };
  return { tier: rangeTier(l, h), points: rangePoints(l, h) };
}

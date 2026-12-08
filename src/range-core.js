// Range mode only. Decimal strings preserve large integers across JSON and SQLite.
import { tierPoints } from './core.js';

export const MAX_BOUND_DIGITS = 1024; // request-size guard, not a question-dependent guessing limit
export function validRangeBound(s) {
  return typeof s === 'string' && s.length <= MAX_BOUND_DIGITS + (s[0] === '-' ? 1 : 0)
    && /^(?:0|-?[1-9][0-9]*)$/.test(s);
}

/** Both ends count. Reward the interval's full width, not its midpoint or nearer end. */
export function scoreRange(lo, hi, answer) {
  const a = BigInt(answer), l = BigInt(lo), h = BigInt(hi);
  if (h < l) throw new RangeError('From must not exceed To.');
  const width = h - l, size = a < 0n ? -a : a;
  const tier = a < l || a > h ? 'bust' : width === 0n ? 'diamond'
    : width === 1n || width * 5n <= size ? 'platinum'
    : width * 2n <= size ? 'gold'
    : width * 5n <= size * 4n ? 'silver' : 'bronze';
  return { tier, points: tierPoints(tier, 3) };
}

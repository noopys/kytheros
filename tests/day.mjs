import {
  puzzleNumber, validDays, nextRollover, dateForPuzzle, puzzleNumbersForIso,
  EXTRA_PUZZLE_AT, zonedDateToMs,
} from '../src/core.js';

const assert = (cond, msg) => { if (!cond) { console.error('FAIL', msg); process.exitCode = 1; } else console.log('OK', msg); };
const eq = (a, b, msg) => assert(JSON.stringify(a) === JSON.stringify(b), `${msg}: got ${JSON.stringify(a)}, want ${JSON.stringify(b)}`);

const EXTRA = Date.parse('2026-11-13T00:00:00.000Z');
eq(EXTRA_PUZZLE_AT, EXTRA, 'EXTRA_PUZZLE_AT is 4 PM PT Nov 12');

eq(puzzleNumber(new Date('2026-11-12T16:18:00.000Z')), 2, '8:18 AM PT Nov 12 → #2');
eq(puzzleNumber(new Date('2026-11-12T23:59:59.000Z')), 2, '3:59:59 PM PT Nov 12 → #2');
eq(puzzleNumber(new Date('2026-11-13T00:00:00.000Z')), 3, '4:00:00 PM PT Nov 12 → #3 extra');
eq(puzzleNumber(new Date('2026-11-13T07:59:59.000Z')), 3, '11:59:59 PM PT Nov 12 → #3');
eq(puzzleNumber(new Date('2026-11-13T08:00:00.000Z')), 4, 'midnight PT Nov 13 → #4');
eq(puzzleNumber(new Date('2026-11-14T08:00:00.000Z')), 5, 'midnight PT Nov 14 → #5');
eq(puzzleNumber(new Date('2026-11-11T17:00:00.000Z')), 1, '9 AM PT Nov 11 → #1');
eq(puzzleNumber(new Date('2026-11-11T08:00:00.000Z')), 1, 'midnight PT Nov 11 → #1');

eq(validDays(Date.parse('2026-11-12T16:18:00.000Z')), [2, 2], 'validDays morning Nov 12');
eq(validDays(Date.parse('2026-11-13T00:00:00.000Z')), [3, 3], 'validDays 4 PM Nov 12');
eq(validDays(Date.parse('2026-11-13T08:00:00.000Z')), [4, 4], 'validDays midnight Nov 13');

eq(nextRollover(Date.parse('2026-11-12T16:18:00.000Z')), EXTRA, 'next rollover this morning is 4 PM');
eq(nextRollover(Date.parse('2026-11-13T00:00:00.000Z')), Date.parse('2026-11-13T08:00:00.000Z'), 'at 4 PM, next is midnight PT');
eq(nextRollover(Date.parse('2026-11-13T08:00:00.000Z')), Date.parse('2026-11-14T08:00:00.000Z'), 'at midnight, next is following midnight');

eq(dateForPuzzle(1), '2026-11-11', 'date #1');
eq(dateForPuzzle(2), '2026-11-12', 'date #2 morning');
eq(dateForPuzzle(3), '2026-11-12', 'date #3 extra shares Nov 12');
eq(dateForPuzzle(4), '2026-11-13', 'date #4 Friday');
eq(dateForPuzzle(5), '2026-11-14', 'date #5');

eq(puzzleNumbersForIso('2026-11-11'), [1], 'iso Nov 11');
eq(puzzleNumbersForIso('2026-11-12'), [2, 3], 'iso Nov 12 has two');
eq(puzzleNumbersForIso('2026-11-13'), [4], 'iso Nov 13');
eq(puzzleNumbersForIso('2026-11-10'), [], 'before epoch');

eq(zonedDateToMs(2026, 11, 12, 16, 0, 0), EXTRA, 'zonedDateToMs 4 PM Nov 12');

// custom gloats: scene format, composer (injection + fuzz), escaping, cap constants
await import('./gloat-unit.mjs');

// Scoring (ranked tiers v2/v3): boundaries, tiny answers, SQL re-score parity
await import('./tiers.mjs');

// Tier breakdown (question_tiers): percent rounding, record/dedupe/cache/threshold/failure handling, client block
await import('./tierdist.mjs');

// Calendar subscription feed and subscribe-link shapes
await import('./calendar.mjs');

// Range answers (from #33): range scoring, guess parsing, bank answers fit 1 to 10,000
await import('./range-core.mjs');
await import('./range-day.mjs');

if (process.exitCode) console.error('\nSome Kytheros day tests failed');
else console.log('\nAll Kytheros day tests passed');

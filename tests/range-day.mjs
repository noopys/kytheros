// Range days (from #33): guess parsing, mixed old/new guesses on the switch day, and every range-day bank answer fits 1 to 10,000.
// Run: node tests/range-day.mjs (also run by tests/day.mjs).
import assert from 'node:assert/strict';
import { parseGuess, scoreGuess, versionForGuesses, isRangeDay, RANGE_START_DAY } from '../src/core.js';
import fs from 'node:fs';
const DAYS = JSON.parse(fs.readFileSync(new URL('../worker/questions.json', import.meta.url), 'utf8'));

assert.equal(RANGE_START_DAY, 33);
assert.ok(!isRangeDay(32) && isRangeDay(33) && isRangeDay(400));
assert.deepEqual(parseGuess({ lo: '10', hi: 12 }, 33), { lo: 10, hi: 12 });
assert.equal(parseGuess({ lo: 10, hi: 12 }, 32), null, 'no ranges before #33');
assert.equal(parseGuess(40, 33), 40, 'a plain number still works on a range day');
for (const g of [{ lo: 0, hi: 5 }, { lo: 9, hi: 5 }, { lo: 1, hi: 10001 }, { lo: 1.5, hi: 3 }, { lo: '01', hi: 3 }, { lo: true, hi: 3 }, { lo: 1 }, [1, 2], null, '5', -1, 1.5])
  assert.equal(parseGuess(g, 33), null, JSON.stringify(g));
assert.deepEqual(scoreGuess({ lo: 10, hi: 12 }, 11, 33), { tier: 'platinum', points: 82, over: false, exact: false, version: 4 });
assert.deepEqual(scoreGuess({ lo: 7, hi: 7 }, 7, 33), { tier: 'diamond', points: 100, over: false, exact: true, version: 4 });
assert.deepEqual(scoreGuess({ lo: 20, hi: 30 }, 31, 33), { tier: 'bust', points: 0, over: true, exact: false, version: 4 });
assert.deepEqual(scoreGuess(40, 48, 33), { tier: 'platinum', points: 80, over: false, exact: false, version: 3 }, 'old-format guess on the switch day');
assert.equal(scoreGuess(40, 48, 30).points, 80);
assert.equal(versionForGuesses([1, 2, 3, 4, 5, 6], 33), 3);
assert.equal(versionForGuesses([1, 2, 3, { lo: 1, hi: 2 }, 5, 6], 33), 4);
DAYS.forEach((d, i) => { if (isRangeDay(i + 1)) d.forEach((q, j) => assert.ok(Number.isInteger(q.a) && q.a >= 1 && q.a <= 10000, `Day ${i + 1} Q${j + 1}: answer ${q.a} must be 1 to 10,000`)); });
console.log('Range days: parsing, mixed guesses on the switch day, bank answers 1 to 10,000 PASS');

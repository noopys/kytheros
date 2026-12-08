import assert from 'node:assert/strict';
import { scoreRange, validRangeBound } from '../src/range-core.js';
import { tierPoints } from '../src/core.js';

for (const [lo, hi, a, tier] of [
  [100,100,100,'diamond'], [99,99,100,'bust'], [101,101,100,'bust'],
  [100,120,100,'platinum'], [80,100,100,'platinum'], [90,110,100,'platinum'],
  [79,100,100,'gold'], [50,100,100,'gold'], [49,100,100,'silver'],
  [20,100,100,'silver'], [19,100,100,'bronze'], [0,1000000,100,'bronze'],
  [2,3,2,'platinum'], [0,0,0,'diamond'], [-110,-90,-100,'platinum'],
  ['9007199254740991','9007199254740991','9007199254740992','bust'],
  ['0','9'.repeat(1024),5,'bronze'],
]) assert.deepEqual(scoreRange(lo,hi,a), {tier, points:tierPoints(tier,3)});
assert.throws(() => scoreRange('1','0',1), RangeError);
for (const s of ['0','-1','9'.repeat(1024),'-'+'9'.repeat(1024)]) assert.ok(validRangeBound(s));
for (const s of [0, null, '','01','-0','9'.repeat(1025),'        12','5.4','1e2',' Infinity','3\n']) assert.ok(!validRangeBound(s));
console.log('Range scoring: inclusive endpoints, tiers, signs, safe parsing and integer precision PASS');

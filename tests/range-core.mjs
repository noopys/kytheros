import assert from 'node:assert/strict';
import { scoreRange, validRangeBound, rangeTier, rangePoints, RANGE_POINTS } from '../src/range-core.js';

// [lo, hi, answer, tier, points]
for (const [lo, hi, a, tier, points] of [
  [250,250,250,'diamond',100], [249,249,250,'bust',0], [251,251,250,'bust',0],
  [240,250,250,'platinum',88], [240,250,240,'platinum',88], [239,250,251,'bust',0],
  [100,125,110,'platinum',80], [7,8,8,'platinum',84], [1,2,1,'platinum',80],
  [100,126,110,'gold',79], [200,300,250,'gold',77], [100,200,150,'gold',70],
  [100,201,150,'silver',69], [100,400,150,'silver',57], [100,500,150,'silver',50],
  [100,501,150,'bronze',49], [60,600,150,'bronze',30], [40,800,150,'bronze',27],
  [10,1000,150,'bronze',20], [5,2000,150,'bronze',15], [1,10000,150,'bronze',1],
  ['1','10000','10000','bronze',1], ['10000','10000',10000,'diamond',100],
]) assert.deepEqual(scoreRange(lo,hi,a), {tier, points}, `${lo}-${hi} on ${a}`);
for (const bad of [['2','1',1], ['0','5',3], ['1','10001',3], ['1.5','3',2]]) assert.throws(() => scoreRange(...bad), RangeError);
// every range scores inside its tier's band, and points never rise as the range widens
for (let lo = 1; lo <= 1200; lo += lo < 60 ? 1 : 7) {
  let last = 101;
  for (let hi = lo; hi <= 10000; hi += hi < 200 ? 1 : 13) {
    const t = rangeTier(lo, hi), p = rangePoints(lo, hi), [a, b = a] = RANGE_POINTS[t].split('–').map(Number);
    assert.ok(p >= a && p <= b, `${lo}-${hi} ${t} ${p}`);
    assert.ok(p <= last, `${lo}-${hi} rose`); last = p;
  }
}
for (const s of ['1','9','10','250','9999','10000']) assert.ok(validRangeBound(s), s);
for (const s of [0, 1, null, '', '0', '01', '-1', '10001', '99999', '100000', '1,000', ' 12', '5.4', '1e2', '3\n']) assert.ok(!validRangeBound(s), String(s));
console.log('Range scoring: 1 to 10,000, inclusive ends, tier bands, falling points, safe parsing PASS');

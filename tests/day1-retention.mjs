// Unit tests for the /players day-1 return metric. No network, no D1.
// Usage: node tests/day1-retention.mjs
import { day1Retention, COHORT_START } from '../worker/players.js';

let fails = 0;
const check = (c, m) => { console.log((c ? '  ok  ' : '  FAIL') + ' ' + m); if (!c) fails++; };
const ms = (d, t = '20:00:00Z') => Date.parse(d + 'T' + t);

console.log('== three pairs ending today, most recent first ==');
check(COHORT_START === '2026-11-21', 'cohort starts 2026-11-21');
const empty = day1Retention([], '2026-11-23');
check(empty.length === 3, 'always 3 pairs');
check(empty[0].from === '2026-11-22' && empty[0].to === '2026-11-23' && empty[0].label === 'Nov 22 → 23', 'today pair: ' + JSON.stringify(empty[0]));
check(empty[1].from === '2026-11-21' && empty[1].to === '2026-11-22' && empty[1].label === 'Nov 21 → 22', 'yesterday pair');
check(empty[2].from === '2026-11-20' && empty[2].to === '2026-11-21' && empty[2].label === 'Nov 20 → 21', 'day-before pair');
check(empty[0].first === 0 && empty[0].returned === 0 && empty[0].pct == null && empty[0].noData === false, 'no first-timers: 0/0 and no percent — ' + JSON.stringify(empty[0]));
check(empty[1].first === 0 && empty[1].pct == null && empty[1].noData === false, 'yesterday also 0/0');
check(empty[2].noData === true && empty[2].first == null && empty[2].returned == null && empty[2].pct == null, 'first-timers on Nov 20 are no data — ' + JSON.stringify(empty[2]));

console.log('== first-timers who come back the next day ==');
const rows = [
  { uid: 'A', created_at: ms('2026-11-21') },
  { uid: 'B', created_at: ms('2026-11-21') },
  { uid: 'C', created_at: ms('2026-11-21') },
  { uid: 'A', created_at: ms('2026-11-22') }, // A returns day-1
  { uid: 'D', created_at: ms('2026-11-22') }, // D first on 22
  { uid: 'E', created_at: ms('2026-11-22') },
  { uid: 'E', created_at: ms('2026-11-23') }, // E returns day-1
  { uid: 'A', created_at: ms('2026-11-23') }, // A skipped no days but first was 21, not a day-1 for 22→23
  { uid: 'F', created_at: ms('2026-11-23') },
  { uid: null, created_at: ms('2026-11-22') },
  { uid: '', created_at: ms('2026-11-22') },
];
const out = day1Retention(rows, '2026-11-23');
check(out[0].first === 2 && out[0].returned === 1 && out[0].pct === 50, 'Nov 22 first-timers D,E; only E returns: 1/2 50% — ' + JSON.stringify(out[0]));
check(out[1].first === 3 && out[1].returned === 1 && out[1].pct === 33, 'Nov 21 first-timers A,B,C; only A returns on 22: 1/3 33% — ' + JSON.stringify(out[1]));
check(out[2].noData === true, 'Nov 20 → 21 stays no data even with later rows');

console.log('== same uid twice on the first day counts once ==');
const twice = day1Retention([
  { uid: 'U', created_at: ms('2026-11-22') },
  { uid: 'U', created_at: ms('2026-11-22') },
  { uid: 'U', created_at: ms('2026-11-23') },
], '2026-11-23');
check(twice[0].first === 1 && twice[0].returned === 1 && twice[0].pct === 100, 'one first-timer who returned: 1/1 100%');

console.log('== skip a day is not day-1 ==');
const skip = day1Retention([
  { uid: 'S', created_at: ms('2026-11-21') },
  { uid: 'S', created_at: ms('2026-11-23') },
], '2026-11-23');
check(skip[0].first === 0 && skip[0].returned === 0, 'no first-timers on Nov 22');
check(skip[1].first === 1 && skip[1].returned === 0 && skip[1].pct === 0, 'S first on 21 did not finish on 22: 0/1 0%');

console.log('== rounding and month wrap label ==');
const round = day1Retention([
  { uid: '1', created_at: ms('2026-11-22') },
  { uid: '2', created_at: ms('2026-11-22') },
  { uid: '3', created_at: ms('2026-11-22') },
  { uid: '1', created_at: ms('2026-11-23') },
], '2026-11-23');
check(round[0].first === 3 && round[0].returned === 1 && round[0].pct === 33, '1/3 rounds to 33%');
const wrap = day1Retention([], '2026-12-01');
check(wrap[0].label === 'Nov 30 → Dec 1' && wrap[0].from === '2026-11-30' && wrap[0].to === '2026-12-01', 'month wrap label: ' + wrap[0].label);
const year = day1Retention([], '2027-01-01');
check(year[0].label === 'Dec 31 → Jan 1', 'year wrap label: ' + year[0].label);
// By Jan 1 2027 all three pairs are after the cohort start, so they are 0/0 not no-data
check(year.every((r) => r.noData === false && r.first === 0), 'later dates have data (0/0), not no data');

console.log('== early rollover timestamps land on the Pacific day ==');
// Early rollover is only configured for 2026-11-22: 2026-11-22T07:30Z = 11:30 PM PT Nov 21, effective Nov 22.
const early = day1Retention([
  { uid: 'Z', created_at: Date.parse('2026-11-21T20:00:00Z') }, // 12:00 PM PT Nov 21
  { uid: 'Z', created_at: Date.parse('2026-11-22T07:30:00Z') },
], '2026-11-22');
check(early[0].from === '2026-11-21' && early[0].to === '2026-11-22' && early[0].first === 1 && early[0].returned === 1, '11:30 PM PT Nov 21 (effective Nov 22) counts as a return on Nov 22 — ' + JSON.stringify(early[0]));

console.log(fails ? `\n${fails} FAILED` : '\nall ok');
process.exit(fails ? 1 : 0);

// Unit tests for the /players "Referrals, last 7 days" table. No network, no D1.
// Usage: node tests/week-sources.mjs
import { last7Start, weekSources } from '../worker/players.js';

let fails = 0;
const check = (c, m) => { console.log((c ? '  ok  ' : '  FAIL') + ' ' + m); if (!c) fails++; };
const ms = (d, t = '20:00:00Z') => Date.parse(d + 'T' + t);

console.log('== last 7 days is a rolling window (today + previous 6) ==');
check(last7Start('2026-11-22') === '2026-11-16', 'Sun Nov 22 window starts Nov 16');
check(last7Start('2026-11-16') === '2026-11-10', 'Mon Nov 16 window starts Nov 10, not itself');
check(last7Start('2026-11-23') === '2026-11-17', 'Mon Nov 23 window starts Nov 17, does not reset');
check(last7Start('2026-11-15') === '2026-11-09', 'Sun Nov 15 window starts Nov 9');
check(last7Start('2026-12-01') === '2026-11-25', 'Tue Dec 1 window starts Nov 25');

console.log('== distinct players by source ==');
const ky = [
  { player_id: 'A', created_at: ms('2026-11-16'), source: 'listdle' },
  { player_id: 'A', created_at: ms('2026-11-18'), source: 'listdle' }, // same player, same source, later day
  { player_id: 'B', created_at: ms('2026-11-17'), source: 'listdle' },
  { player_id: 'C', created_at: ms('2026-11-19'), source: null },
  { player_id: 'D', created_at: ms('2026-11-19'), source: '' },
  { player_id: 'E', created_at: ms('2026-11-20'), source: 'share' },
  { player_id: 'F', created_at: ms('2026-11-15'), source: 'listdle' }, // 8th day back, outside the window
  { player_id: 'G', created_at: ms('2026-11-23'), source: 'google' }, // after today
  { player_id: 'K1', created_at: ms('2026-11-18'), source: 'kytheros' }, // self-referral, shown as n/a
  { player_id: 'X', created_at: ms('2026-11-18'), source: 'paxle' },
];
const mo = [
  { player_id: 'M1', created_at: ms('2026-11-16'), source: 'listdle' },
  { player_id: 'M2', created_at: ms('2026-11-21'), source: 'instagram' },
  { player_id: 'M3', created_at: ms('2026-11-22'), source: null },
  { player_id: 'M4', created_at: ms('2026-11-20'), source: 'kytheros' },
  { player_id: 'M5', created_at: ms('2026-11-20'), source: 'paxle' }, // self-referral, shown as n/a
];
const out = weekSources(ky, mo, '2026-11-22');
check(out.start === '2026-11-16' && out.end === '2026-11-22', 'range is last 7 days: ' + out.start + '–' + out.end);
const by = Object.fromEntries(out.rows.map((r) => [r.source, r]));
check(by.listdle && by.listdle.kytheros === 2 && by.listdle.paxle === 1 && by.listdle.total === 3, 'listdle distinct: 2 ky + 1 mo = 3 — ' + JSON.stringify(by.listdle));
check(by.untagged && by.untagged.kytheros === 2 && by.untagged.paxle === 1 && by.untagged.total === 3, 'null and empty stay untagged: ' + JSON.stringify(by.untagged));
check(by.share && by.share.kytheros === 1 && by.share.paxle === 0, 'share is its own row');
check(by.instagram && by.instagram.kytheros === 0 && by.instagram.paxle === 1, 'instagram only on Paxle');
check(!by.google, 'finish after today is excluded');
check(out.rows.every((r, i) => i === 0 || r.total < out.rows[i - 1].total || (r.total === out.rows[i - 1].total && r.source >= out.rows[i - 1].source)), 'sorted by total desc, then source');
check(out.rows[0].total === 3 && out.rows[1].total === 3 && out.rows[0].source === 'listdle' && out.rows[1].source === 'untagged', 'tied totals: listdle before untagged');

console.log('== a game cannot refer itself ==');
check(by.kytheros && by.kytheros.kytheros === null && by.kytheros.paxle === 1 && by.kytheros.total === 1, 'kytheros row: Kytheros n/a, Paxle 1 — ' + JSON.stringify(by.kytheros));
check(by.paxle && by.paxle.kytheros === 1 && by.paxle.paxle === null && by.paxle.total === 1, 'paxle row: Kytheros 1, Paxle n/a — ' + JSON.stringify(by.paxle));

console.log('== window rolls every day, not on Monday ==');
const mon = weekSources([
  { player_id: 'OLD', created_at: ms('2026-11-16'), source: 'listdle' },
  { player_id: 'NEW', created_at: ms('2026-11-17'), source: 'listdle' },
], [], '2026-11-23');
check(mon.start === '2026-11-17' && mon.end === '2026-11-23', 'Mon Nov 23 window is Nov 17–23');
check(mon.rows.length === 1 && mon.rows[0].kytheros === 1, 'Nov 16 drops out on Nov 23; Nov 17 still counts');

console.log('== early rollover counts in the right window ==');
// 2026-11-22T07:30Z = 11:30 PM PT Nov 21, after midnight MT -> effective Nov 22
const early = weekSources([{ player_id: 'Z', created_at: Date.parse('2026-11-22T07:30:00Z'), source: 'listdle' }], [], '2026-11-22');
check(early.rows.length === 1 && early.rows[0].kytheros === 1, '11:30 PM PT Nov 21 (after early rollover) counts in the last 7 days');
const beforeEarly = weekSources([{ player_id: 'Z', created_at: Date.parse('2026-11-22T06:30:00Z'), source: 'listdle' }], [], '2026-11-22');
check(beforeEarly.rows.length === 1 && beforeEarly.rows[0].kytheros === 1, '10:30 PM PT Nov 21 is still Nov 21, also in the window');

console.log('== empty ==');
const empty = weekSources([], [], '2026-11-22');
check(empty.start === '2026-11-16' && empty.rows.length === 0, 'no rows in the last 7 days');

console.log(fails ? `\n${fails} FAILED` : '\nall ok');
process.exit(fails ? 1 : 0);

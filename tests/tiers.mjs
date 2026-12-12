// Scoring unit checks: every tier boundary, the tiny-answer rule, guess 0, big numbers, v2 vs v3 points, the share emoji,
// and that the Worker's SQL re-score (worker/rescore.js) matches v2 exactly and never rewrites v2+ rows.
// Run: node tests/tiers.mjs (also run by tests/day.mjs).
import { tierFor, pointsFor, scoreOf, tierEmoji, tierPoints, TIERS, TIER_ORDER, MAX_POINTS, MAX_TOTAL, SCORING_VERSION, V3_START_DAY, scoringVersionForDay } from '../src/core.js';
import { rescoreSql } from '../worker/rescore.js';

const assert = (cond, msg) => { if (!cond) { console.error('FAIL', msg); process.exitCode = 1; } else console.log('OK', msg); };
const t = (g, a, want, note = '', version = SCORING_VERSION) => {
  const pts = pointsFor(g, a, version);
  const wantPts = (want === 'bronze' && (!(Number.isFinite(g) && g > 0))) ? 0 : tierPoints(want, version);
  assert(tierFor(g, a) === want && pts === wantPts, `${g} vs ${a} -> ${want} ${wantPts}${note ? ' (' + note + ')' : ''}: got ${tierFor(g, a)} ${pts}`);
};

assert(MAX_POINTS === 100 && MAX_TOTAL === 600, 'points out of 100, day out of 600');
assert(SCORING_VERSION === 4, 'scoring_version 4 (ranges)');
assert(V3_START_DAY === 27, 'v3 starts at puzzle #27 (6 Dec 2026)');
assert(scoringVersionForDay(26) === 2 && scoringVersionForDay(27) === 3 && scoringVersionForDay(32) === 3 && scoringVersionForDay(33) === 4, 'day 26 v2; 27-32 v3; 33+ ranges (v4)');
assert(TIER_ORDER.map((k) => tierPoints(k, 4)).join() === '100,80,70,50,30,0', 'a single number on a range day scores as v3');
assert(TIER_ORDER.join() === 'diamond,platinum,gold,silver,bronze,bust', 'tier order');
assert(TIER_ORDER.map((k) => TIERS[k].pts).join() === '100,80,70,50,30,0', 'current points 100/80/70/50/30/0');
assert(TIER_ORDER.map((k) => tierPoints(k, 2)).join() === '100,80,50,20,0,0', 'v2 points 100/80/50/20/0/0');
assert(TIER_ORDER.map((k) => tierPoints(k, 3)).join() === '100,80,70,50,30,0', 'v3 points 100/80/70/50/30/0');

// boundaries on 100 (inclusive at 20 / 50 / 80 % under)
t(100, 100, 'diamond', 'exact');
t(99, 100, 'platinum'); t(80, 100, 'platinum', 'exactly 20% under'); t(79, 100, 'gold', 'just past 20%');
t(50, 100, 'gold', 'exactly 50% under'); t(49, 100, 'silver', 'just past 50%');
t(20, 100, 'silver', 'exactly 80% under'); t(19, 100, 'bronze', 'just past 80%');
t(1, 100, 'bronze'); t(0, 100, 'bronze', 'guess 0');
t(101, 100, 'bust', 'one over'); t(1e15, 100, 'bust');
// non-round answers: integer math, no float edge errors
t(437, 546, 'platinum', '5×109=545 ≤ 546'); t(436, 546, 'gold', '5×110=550 > 546');
t(273, 546, 'gold', '2×273 = 546'); t(272, 546, 'silver');
t(110, 546, 'silver', '5×110=550 ≥ 546'); t(109, 546, 'bronze', '5×109=545 < 546');
t(7, 7, 'diamond'); t(6, 7, 'platinum', '1 under, 14%'); t(5, 7, 'gold', '29% under'); t(4, 7, 'gold', '2×4 ≥ 7'); t(3, 7, 'silver'); t(1, 7, 'bronze', '5×1 < 7'); t(2, 7, 'silver', '5×2 ≥ 7');
// tiny answers: 1 under counts as Platinum when 20% of the answer is under 1 (answers 2–4)
t(1, 2, 'platinum', 'tiny rule'); t(2, 3, 'platinum', 'tiny rule'); t(3, 4, 'platinum', 'tiny rule');
t(1, 3, 'silver', '2 under on 3 is not Platinum'); t(2, 4, 'gold', '2 under on 4'); t(1, 4, 'silver'); t(4, 5, 'platinum', '20% exactly'); t(3, 5, 'gold');
// a guess of 0 never scores, even when it is "1 under"
t(0, 1, 'bronze', 'guess 0 on answer 1'); t(0, 2, 'bronze'); t(1, 1, 'diamond'); t(2, 1, 'bust');
// big numbers: scale-free, safe integer math
t(3106, 3106, 'diamond'); t(2485, 3106, 'platinum', '5×621=3105 ≤ 3106'); t(2484, 3106, 'gold');
t(800000000000000, 1000000000000000, 'platinum', '1e15 scale'); t(799999999999999, 1000000000000000, 'gold');
t(999999999999999, 1000000000000000, 'platinum');
// junk input never throws
assert(tierFor(NaN, 10) === 'bronze' && tierFor(-1, 10) === 'bronze' && pointsFor(Infinity, 10) === 0, 'non-finite / negative guesses score 0');
assert(pointsFor(0, 100) === 0 && pointsFor(0, 1) === 0, 'a guess of 0 never scores, even on v3');
assert(pointsFor(19, 100) === 30 && pointsFor(19, 100, 2) === 0, 'bronze is 30 on v3 and 0 on v2');
assert(pointsFor(49, 100) === 50 && pointsFor(49, 100, 2) === 20, 'silver is 50 on v3 and 20 on v2');
assert(pointsFor(79, 100) === 70 && pointsFor(79, 100, 2) === 50, 'gold is 70 on v3 and 50 on v2');
assert(scoreOf(19, 100).pts === 30 && scoreOf(19, 100, 2).pts === 0, 'scoreOf follows the version');

// scoreOf + share emoji
const s = scoreOf(42, 52);
assert(s.tier === 'platinum' && s.pts === 80 && s.off === '10 under' && s.name === 'Platinum', `scoreOf(42, 52): ${JSON.stringify(s)}`);
assert(scoreOf(1234, 1234).off === 'Exact' && scoreOf(1300, 1234).off === '66 over' && scoreOf(1000, 12345).off === '11,345 under', 'distance line: Exact / N over / N under (with commas)');
assert(TIER_ORDER.map(tierEmoji).join('') === '💎💠🥇🥈🥉💥', 'share emoji 💎💠🥇🥈🥉💥');

// Worker SQL re-score == core.js (needs node:sqlite, Node 22.5+; skipped elsewhere)
let sqlite = null; try { sqlite = await import('node:sqlite'); } catch {}
if (!sqlite) console.log('SKIP SQL re-score check (no node:sqlite)');
else {
  const db = new sqlite.DatabaseSync(':memory:');
  db.exec("CREATE TABLE scores (day INTEGER, player_id TEXT, score INTEGER, points TEXT, guesses TEXT, scoring_version INTEGER NOT NULL DEFAULT 1); CREATE TABLE archive_plays (day INTEGER, uid TEXT, score INTEGER, points TEXT, guesses TEXT, scoring_version INTEGER NOT NULL DEFAULT 1);");
  const answers = [2, 4, 7, 78, 540, 1000000000000000];
  let seed = 9; const r = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
  const rows = []; for (let p = 0; p < 3000; p++) rows.push(answers.map((a) => { const x = r(); return x < .1 ? a : x < .2 ? a - 1 : x < .3 ? a + 1 : x < .34 ? 0 : Math.floor(r() * a * 1.3); }));
  const ins = db.prepare("INSERT INTO scores (day, player_id, score, points, guesses) VALUES (26, ?, 999, '[]', ?)");
  rows.forEach((g, i) => ins.run(String(i), JSON.stringify(g)));
  db.prepare("INSERT INTO scores (day, player_id, score, points, guesses) VALUES (25, 'otherday', 777, '[]', ?)").run(JSON.stringify(rows[0]));
  db.prepare("INSERT INTO scores (day, player_id, score, points, guesses, scoring_version) VALUES (26, 'already', 123, '[1]', ?, 2)").run(JSON.stringify(rows[0]));
  for (const sql of rescoreSql(26, answers)) db.exec(sql);
  let bad = 0;
  for (const row of db.prepare("SELECT player_id, score, points, scoring_version FROM scores WHERE day = 26 AND player_id NOT IN ('already')").all()) {
    const want = rows[+row.player_id].map((g, i) => pointsFor(g, answers[i], 2));
    if (row.points !== JSON.stringify(want) || row.score !== want.reduce((a, b) => a + b, 0) || row.scoring_version !== 2) bad++;
  }
  assert(bad === 0, `SQL re-score matches core.js on ${rows.length} rows`);
  assert(db.prepare("SELECT score FROM scores WHERE player_id = 'otherday'").get().score === 777, 'SQL re-score only touches that day');
  assert(db.prepare("SELECT score FROM scores WHERE player_id = 'already'").get().score === 123, 'SQL re-score skips rows already on v2');
}

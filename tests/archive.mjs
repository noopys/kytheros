// End-to-end check of share-to-unlock against a LOCAL worker (wrangler dev --local --persist-to STATE).
// Usage: BASE=http://127.0.0.1:8793 STATE=/tmp/ky-arc-state node tests/archive.mjs
// Uses fake uids/players (archtest-*) and seeds old-day scores straight into the local D1.
import { execFileSync } from 'node:child_process';
import { puzzleNumber, dateForPuzzle, EPOCH } from '../src/core.js';
const BASE = process.env.BASE || 'http://127.0.0.1:8793', STATE = process.env.STATE || '/tmp/ky-arc-state';
const T = puzzleNumber(new Date());
let fails = 0; const check = (c, m) => { console.log((c ? '  ok  ' : '  FAIL') + ' ' + m); if (!c) fails++; };
const uuid = (n) => `aaaaaaaa-0000-4000-8000-${String(n).padStart(12, '0')}`;
const sql = (q) => execFileSync('npx', ['-y', 'wrangler@4', 'd1', 'execute', 'kytheros', '--local', '--persist-to', STATE, '--json', '--command', q], { cwd: new URL('..', import.meta.url).pathname, encoding: 'utf8' });
const rows = (q) => JSON.parse(sql(q))[0].results;
const who = (n, ua) => ({ uid: uuid(n), ua, pid: `archtest-player-${n}-0000000`, cookie: `uid=${uuid(n)}` });
async function call(w, method, path, body, extra = {}) {
  const r = await fetch(BASE + path, { method, redirect: 'manual', headers: { cookie: w.cookie + (extra.cookie ? '; ' + extra.cookie : ''), 'user-agent': w.ua, 'content-type': 'application/json' }, body: body ? JSON.stringify(body) : undefined });
  let j = null; try { j = await r.clone().json(); } catch {}
  return { r, j, status: r.status };
}
const G = [1, 1, 1, 1, 1, 1];
const A = who(1, 'ua-A'), B = who(2, 'ua-A') /* same UA/IP as A */, C = who(3, 'ua-C'), D = who(4, 'ua-D'), E = who(5, 'ua-E');

console.log(`today = #${T}`);
// --- A plays and shares
check((await call(A, 'POST', '/api/score', { day: T, playerId: A.pid, guesses: G })).status === 200, 'A finishes today');
const sh = await call(A, 'POST', '/api/share', { day: T, playerId: A.pid, score: 6 });
const code = (sh.j.url || '').split('/s/')[1];
check(!!code, `A gets a share link (${code})`);
const own = rows(`SELECT uid, creator_hash FROM shares WHERE code='${code}'`)[0];
check(own.uid === A.uid && !!own.creator_hash, 'share row stores the sharer uid + creator hash');
let st = (await call(A, 'GET', '/api/archive/status')).j;
check(st.unlocked === false && st.pending === false, 'A: locked, not pending before pressing Share');
check((await call(A, 'GET', '/api/archive/days')).status === 403, 'locked player gets 403 on the archive list');
check((await call(A, 'POST', '/api/archive/guess', { day: 1, i: 0, guess: 5 })).status === 403, 'locked player cannot read archive answers');
await call(A, 'POST', '/api/share/press', { day: T, code, outcome: 'copied' });
st = (await call(A, 'GET', '/api/archive/status')).j;
check(st.unlocked === false && st.pending === true, 'A: pending after Share is pressed');

// --- exclusions
await call(A, 'GET', `/s/${code}`);
await call(A, 'POST', '/api/score', { day: T, playerId: A.pid, guesses: G });
let n = (await call(A, 'POST', '/api/score', { day: T, playerId: 'archtest-other-0000000000', guesses: G, clickShareCode: code })).status;
check((await call(A, 'GET', '/api/archive/status')).j.unlocked === false, 'self-click + own replays do not unlock (same uid)');
await call(B, 'GET', `/s/${code}`);
await call(B, 'POST', '/api/score', { day: T, playerId: B.pid, guesses: G, clickShareCode: code });
check((await call(A, 'GET', '/api/archive/status')).j.unlocked === false, 'different uid but same visitor hash as the sharer does not unlock');
await call(D, 'POST', '/api/score', { day: T, playerId: D.pid, guesses: G, clickShareCode: code }); // finishes WITHOUT opening the link
check((await call(A, 'GET', '/api/archive/status')).j.unlocked === false, 'finishing with a forged code but no real click does not unlock');
await call(C, 'GET', `/s/${code}`); // click only
check((await call(A, 'GET', '/api/archive/status')).j.unlocked === false, 'a click alone does not unlock');

// --- real friend
const beforeToday = (await call(C, 'GET', `/api/today?day=${T}`)).j;
const fin = await call(C, 'POST', '/api/score', { day: T, playerId: C.pid, guesses: G, clickShareCode: code });
check(fin.status === 200 && fin.j.total === beforeToday.total + 1, 'C finishes normally (daily response unchanged in shape)');
st = (await call(A, 'GET', '/api/archive/status')).j;
check(st.unlocked === true && st.toast === true && st.pending === false, 'A unlocked after C (opened link + finished); toast pending');
check((await call(C, 'GET', '/api/archive/status')).j.unlocked === false, 'C (the friend) is not unlocked');
check((await call(A, 'POST', '/api/archive/seen', {})).status === 200 && (await call(A, 'GET', '/api/archive/status')).j.toast === false, 'toast shows once');
check(rows(`SELECT COUNT(*) n FROM archive_unlocks WHERE uid='${A.uid}'`)[0].n === 1, 'unlock stored server-side, keyed by uid');

// --- archive play
const list = (await call(A, 'GET', '/api/archive/days')).j;
check(list.days.length === T - 1 && list.days[0].day === T - 1 && list.days.at(-1).day === 1 && list.days.every(d => d.score === null), `archive lists every past day (1-${T - 1}), none played`);
check((await call(A, 'GET', `/api/archive/puzzle?day=${T}`)).status === 400, "today isn't in the archive");
check((await call(A, 'GET', `/api/archive/puzzle?day=0`)).status === 400, 'day 0 rejected');
const pz = (await call(A, 'GET', `/api/archive/puzzle?day=5`)).j;
check(pz.questions.length === 6 && !('a' in pz.questions[0]) && pz.date === dateForPuzzle(5), 'archive puzzle has no answers');
const gu = (await call(A, 'POST', '/api/archive/guess', { day: 5, i: 0, guess: 1 })).j;
check(gu.answer > 0 && gu.fact && gu.src, 'archive guess returns answer, fact, source');
// Seed day 5: 6 finishers before the day ended, 3 after (late rows must be excluded from the frozen stats).
let ins = []; [100, 200, 300, 400, 500, 600].forEach((s, k) => ins.push(`INSERT INTO scores (day, player_id, score, points, guesses, created_at) VALUES (5, 'archtest-seed-${k}-000000000', ${s}, '[]', '[]', 1794000000000)`));
console.log('  (seeding scores for day 5)');
let lo5 = Date.UTC(EPOCH.y, EPOCH.m - 1, EPOCH.d), hi5 = Date.now(); while (hi5 - lo5 > 1000) { const mid = Math.floor((lo5 + hi5) / 2); if (puzzleNumber(new Date(mid)) > 5) hi5 = mid; else lo5 = mid; }
const end5 = hi5; // first instant of day 6
ins = ins.map(q => q.replace('1794000000000', String(end5 - 3600000)));
[700, 800, 900].forEach((s, k) => ins.push(`INSERT INTO scores (day, player_id, score, points, guesses, created_at) VALUES (5, 'archtest-late-${k}-0000000000', ${s}, '[]', '[]', ${end5 + 3600000})`));
sql(ins.join('; '));
const live5 = rows(`SELECT COUNT(*) n, SUM(score) s FROM scores WHERE day=5`)[0];
const sharesBefore = rows(`SELECT (SELECT COUNT(*) FROM scores) sc, (SELECT COUNT(*) FROM shares) sh, (SELECT COUNT(*) FROM share_clicks) cl, (SELECT COUNT(*) FROM clicks) c2, (SELECT COUNT(*) FROM visitor_players) vp`)[0];
const todayBefore = (await call(E, 'GET', `/api/today?day=${T}`)).j;
const arch = await call(A, 'POST', '/api/archive/score', { day: 5, playerId: A.pid, guesses: [1, 1, 1, 1, 1, 1] });
check(arch.status === 200 && arch.j.total === 6 && arch.j.frozen === true, `frozen stats count only players finished before day 5 ended (total ${arch.j.total})`);
const myScore = arch.j.score;
check(arch.j.lower === 0 || myScore > 0, `archive score ${myScore}`);
const arch2 = await call(A, 'POST', '/api/archive/score', { day: 5, playerId: A.pid, guesses: [999999, 1, 1, 1, 1, 1] });
check(arch2.j.score === myScore, 'second submission for the same day keeps the first score');
// A strong play: percentile vs frozen
const hi = await call(A, 'POST', '/api/archive/score', { day: 6, playerId: A.pid, guesses: [1, 1, 1, 1, 1, 1] });
check(hi.status === 200 && hi.j.place >= 1 && typeof hi.j.betterThan === 'number', 'percentile fields present on archive results');
const stats5 = (await call(A, 'GET', '/api/archive/stats?day=5')).j;
check(stats5.score === myScore && stats5.total === 6 && stats5.average === 350, 'archive stats are frozen (late rows ignored, own play not included)');
const live5b = rows(`SELECT COUNT(*) n, SUM(score) s FROM scores WHERE day=5`)[0];
check(live5b.n === live5.n && live5b.s === live5.s, 'archive play added nothing to scores for that day');
const after = rows(`SELECT (SELECT COUNT(*) FROM scores) sc, (SELECT COUNT(*) FROM shares) sh, (SELECT COUNT(*) FROM share_clicks) cl, (SELECT COUNT(*) FROM clicks) c2, (SELECT COUNT(*) FROM visitor_players) vp`)[0];
check(JSON.stringify(after) === JSON.stringify(sharesBefore), 'scores / shares / share_clicks / clicks / visitor_players untouched by archive plays');
const todayAfter = (await call(E, 'GET', `/api/today?day=${T}`)).j;
check(todayAfter.total === todayBefore.total, "today's player count unchanged");
const l2 = (await call(A, 'GET', '/api/archive/days')).j;
check(l2.days.find(d => d.day === 5).score === myScore && l2.days.find(d => d.day === 7).score === null, 'list shows the score for played days and null for unplayed');
check(rows(`SELECT COUNT(*) n FROM archive_plays WHERE uid='${A.uid}'`)[0].n === 2, 'archive plays stored in archive_plays');
const src = (await call(E, 'GET', `/api/sources?key=${process.env.SOURCES_KEY || JSON.parse((await import('node:fs')).readFileSync(new URL('../.deploy/secrets.json', import.meta.url))).SOURCES_KEY}`)).j;
check(src && src.shares, 'private /api/sources still works');
// non-unlocked uid cannot use archive
check((await call(E, 'GET', '/api/archive/days')).status === 403, 'another locked uid still gets 403');
check((await call(C, 'GET', '/api/archive/stats?day=5')).status === 403, 'the friend (not unlocked) gets 403');
// old links keep working
const rd = await call(E, 'GET', `/s/${code}`);
check(rd.status === 302 && /ref=share&s=/.test(rd.r.headers.get('location') || ''), 'existing share link still 302s to /?ref=share&s=');
console.log(fails ? `\n${fails} FAILED` : '\nALL PASSED'); process.exit(fails ? 1 : 0);

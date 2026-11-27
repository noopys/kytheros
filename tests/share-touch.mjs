// API checks for "count every share-link play" + share-press logging. Does not print the sources key.
// Usage: BASE=http://127.0.0.1:8787 KEY=... DAY=<n> node tests/share-touch.mjs
// Writes rows with player_id prefix sharetest-; prints CLEAN_* lines (stderr) for cleanup.
const BASE = (process.env.BASE || 'http://127.0.0.1:8787').replace(/\/$/, '');
const KEY = process.env.KEY || '';
let fails = 0;
const check = (c, m) => { console.log((c ? '  ok  ' : '  FAIL') + ' ' + m); if (!c) fails++; };
const puzzleNumber = () => { const n = new Date(); return Math.floor((Date.UTC(n.getFullYear(), n.getMonth(), n.getDate()) - Date.UTC(2026, 10, 11)) / 864e5) + 2; };
const day = Number(process.env.DAY) || puzzleNumber();
const H = { 'content-type': 'application/json', 'user-agent': 'Mozilla/5.0 KytherosShareTouchTest' };
const json = async (path, opts = {}) => { const r = await fetch(BASE + path, { ...opts, headers: { ...H, ...(opts.headers || {}) } }); return { status: r.status, ok: r.ok, body: await r.json().catch(() => ({})), headers: r.headers }; };
const id = () => 'sharetest-' + crypto.randomUUID();
const sharer = id(), returning = id(), cookieOnly = id(), plain = id();
const uidR = crypto.randomUUID();
console.log(`\n== share-touch @ ${BASE} day ${day} ==`);

const sh = await json('/api/share', { method: 'POST', body: JSON.stringify({ day, playerId: sharer, score: 300 }) });
const code = (sh.body.url || '').match(/\/s\/([2-9A-HJ-NP-Z]{5,6})$/)?.[1] || '';
check(!!code, 'share link created: ' + (sh.body.url || sh.body.error));

const hit = await fetch(BASE + '/s/' + code, { redirect: 'manual', headers: { 'user-agent': H['user-agent'], cookie: 'uid=' + uidR } });
const setc = hit.headers.getSetCookie ? hit.headers.getSetCookie() : [hit.headers.get('set-cookie') || ''];
const ks = setc.find((c) => c.startsWith('ks=')) || '';
check(hit.status === 302 && (hit.headers.get('location') || '').includes('s=' + code), '/s/<code> 302 to ?ref=share&s=code');
check(ks.startsWith('ks=' + code + ';') && /Max-Age=86400/.test(ks) && /HttpOnly/i.test(ks), 'sets ks cookie (24h, HttpOnly): ' + ks.replace(/;.*/, ''));
const head = await fetch(BASE + '/s/' + code, { method: 'HEAD', redirect: 'manual' });
check(!(head.headers.getSetCookie ? head.headers.getSetCookie() : []).some((c) => c.startsWith('ks=')), 'HEAD (not counted) sets no ks cookie');

const answers = [];
for (let i = 0; i < 6; i++) answers.push((await json('/api/guess', { method: 'POST', body: JSON.stringify({ day, i, guess: 0 }) })).body.answer);
const guesses = answers.map((a) => Math.max(0, Math.floor(a * 0.8)));
const score = (pid, extra = {}, headers = {}) => json('/api/score', { method: 'POST', headers, body: JSON.stringify({ day, playerId: pid, guesses, ...extra }) });

const r1 = await score(returning, { source: 'listdle', clickShareCode: code });
check(r1.ok && Number.isInteger(r1.body.score), 'returning player (source listdle) with clickShareCode scores');
const r2 = await score(cookieOnly, { source: '' }, { cookie: 'ks=' + code });
check(r2.ok, 'cookie-only (ks) player scores');
const r3 = await score(sharer, { source: 'madeof', clickShareCode: code });
check(r3.ok, 'sharer with own code scores');
const r4 = await score(plain, { source: 'listdle', clickShareCode: 'ZZZZZZ' });
check(r4.ok, 'unknown code still scores (code ignored)');

const p1 = await fetch(BASE + '/api/share/press', { method: 'POST', headers: H, body: JSON.stringify({ day, code, outcome: 'copied' }) });
const p2 = await fetch(BASE + '/api/share/press', { method: 'POST', headers: H, body: JSON.stringify({ day, code, outcome: 'hacked' }) });
check(p1.status === 204 && p2.status === 204, '/api/share/press always 204');

if (KEY) {
  const src = await json('/api/sources?key=' + encodeURIComponent(KEY));
  const s = src.body.shares || {};
  const top = (s.top_codes || []).find((r) => r.code === code);
  check(!!top && top.players === 2 && top.clicks >= 1, `top_codes ${code}: players=${top?.players} (returning + cookie-only; sharer self-click ignored), clicks=${top?.clicks}`);
  check(s.presses && s.presses.total >= 1, 'sources.shares.presses.total = ' + s.presses?.total);
  check(s.first_touch && Number.isInteger(s.first_touch.players), 'sources.shares.first_touch present');
} else console.log('  skip /api/sources (no KEY)');

console.error(`CLEAN_PLAYERS=${[sharer, returning, cookieOnly, plain].join(',')}`);
console.error(`CLEAN_CODE=${code}`);
console.error(`CLEAN_UID=${uidR}`);
console.log(fails ? `\n${fails} FAILED` : '\nALL PASSED');
process.exit(fails ? 1 : 0);

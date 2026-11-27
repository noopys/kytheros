// API checks for short result links. Does not print the sources key.
// Usage: BASE=https://kytheros.madeofgame.workers.dev KEY=... node tests/share.mjs
// Writes rows with player_id prefix sharetest-; delete them after (lines printed to stderr).
const BASE = (process.env.BASE || 'http://127.0.0.1:8787').replace(/\/$/, '');
const KEY = process.env.KEY || '';
let fails = 0;
const check = (c, m) => { console.log((c ? '  ok  ' : '  FAIL') + ' ' + m); if (!c) fails++; };
const puzzleNumber = () => {
  const n = new Date();
  return Math.floor((Date.UTC(n.getFullYear(), n.getMonth(), n.getDate()) - Date.UTC(2026, 10, 11)) / 864e5) + 1;
};
const json = async (path, opts) => {
  const r = await fetch(BASE + path, opts);
  const body = await r.json().catch(() => ({}));
  return { status: r.status, ok: r.ok, body, headers: r.headers };
};
const day = Number(process.env.DAY) || puzzleNumber();
const sharerId = 'sharetest-' + crypto.randomUUID();
const playerId = 'sharetest-' + crypto.randomUUID();
const CODE_RE = /\/s\/([2-9A-HJ-NP-Z]{5,6})$/;

console.log(`\n== kytheros share API @ ${BASE} day ${day} ==`);

const first = await json('/api/share', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ day, playerId: sharerId, score: 410 }) });
check(first.ok && CODE_RE.test(first.body.url || ''), `POST /api/share returns short url: ${first.body.url || first.body.error}`);
const code = (first.body.url || '').match(CODE_RE)?.[1] || '';

const again = await json('/api/share', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ day, playerId: sharerId, score: 410 }) });
check(again.ok && again.body.url === first.body.url, 'same player+day reuses the same code');

const hit = await fetch(BASE + '/s/' + code, { redirect: 'manual' });
const loc = hit.headers.get('location') || '';
check(hit.status === 302 && loc.includes('ref=share') && loc.includes('s=' + code), `GET /s/${code} 302s with ref=share&s=code`);

const unknown = await fetch(BASE + '/s/ZZZZZZ', { redirect: 'manual' });
check(unknown.status === 302 && !/ref=/.test(unknown.headers.get('location') || ''), 'unknown code 302s home without ref');

const rChan = await fetch(BASE + '/r/e2etest', { method: 'HEAD', redirect: 'manual' });
check(rChan.status === 302 && (rChan.headers.get('location') || '').includes('ref=e2etest'), '/r/<channel> still redirects (HEAD, not counted)');

const answers = [];
for (let i = 0; i < 6; i++) {
  const g = await json('/api/guess', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ day, i, guess: 0 }) });
  answers.push(g.body.answer);
}
const guesses = answers.map((a, i) => (i === 4 ? a : Math.max(0, Math.floor(a * 0.8))));
const scored = await json('/api/score', {
  method: 'POST', headers: { 'content-type': 'application/json' },
  body: JSON.stringify({ day, playerId, guesses, source: 'share', shareCode: code }),
});
check(scored.ok && Number.isInteger(scored.body.score), `POST /api/score from short link succeeds (score ${scored.body.score})`);

if (!KEY) {
  console.log('  skip /api/sources (no KEY)');
} else {
  const src = await json('/api/sources?key=' + encodeURIComponent(KEY));
  const shares = src.body.shares || {};
  const top = (shares.top_codes || []).find(r => r.code === code);
  const by = (src.body.by_source || []).find(r => r.source === 'share');
  check(shares.created && shares.created.total >= 1, `sources.shares.created.total = ${shares.created?.total}`);
  check(shares.clicks && shares.clicks.total >= 1, `sources.shares.clicks.total = ${shares.clicks?.total}`);
  check(shares.players >= 1 && shares.completions >= 1, `sources.shares players=${shares.players} completions=${shares.completions}`);
  check(!!top && top.clicks >= 1 && top.players >= 1, `top_codes includes ${code} with click + player`);
  check(!!by && by.clicks >= 1 && by.players >= 1, 'by_source has share with click + player');
}

console.error(`CLEAN_SHARER=${sharerId}`);
console.error(`CLEAN_PLAYER=${playerId}`);
console.error(`CLEAN_CODE=${code}`);
console.log(fails ? `\n${fails} FAILED` : '\nshare API checks passed');
console.log(`CODE=${code}`);
console.log(`URL=${first.body.url || ''}`);
process.exit(fails ? 1 : 0);

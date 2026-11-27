// Live uid cookie + score storage test. Writes rows with player_id uid-test-* and source e2etest;
// print those ids and DELETE them after. Usage: BASE=https://kytheros.app node tests/uid-live.mjs
import { puzzleNumber } from '../src/core.js';
import fs from 'node:fs';
const BASE = process.env.BASE || 'https://kytheros.app';
const UA = { 'user-agent': 'Mozilla/5.0 KytherosUidTest', 'accept': 'application/json' };
let fails = 0; const check = (c, m) => { console.log((c ? '  ok  ' : '  FAIL') + ' ' + m); if (!c) fails++; };

function parseSetCookie(headers) {
  const raw = typeof headers.getSetCookie === 'function' ? headers.getSetCookie() : [headers.get('set-cookie')].filter(Boolean);
  const line = raw.find((h) => /^uid=/i.test(h)) || '';
  const id = (line.match(/^uid=([^;]+)/) || [])[1] || '';
  return { line, id, parts: line };
}

const health = await fetch(BASE + '/api/health', { headers: UA });
const first = parseSetCookie(health.headers);
check(health.ok, '/api/health ' + health.status);
check(/^[0-9a-f-]{36}$/i.test(first.id), 'issued a UUID uid');
check(/Max-Age=31536000/i.test(first.line) && /HttpOnly/i.test(first.line) && /Secure/i.test(first.line) && /SameSite=Lax/i.test(first.line) && /Path=\//i.test(first.line) && /Domain=kytheros.app/i.test(first.line), 'cookie flags: Max-Age, HttpOnly, Secure, SameSite=Lax, Path=/, Domain=kytheros.app');
const body = await health.json();
check(!('uid' in body), '/api/health body has no uid');

const again = await fetch(BASE + '/api/health', { headers: { ...UA, cookie: 'uid=' + first.id } });
const second = parseSetCookie(again.headers);
check(again.ok && (!second.id || second.id === first.id), 'same uid is echoed, never replaced with a different one');
check(!('uid' in await again.json()), 'second health body has no uid');

const privacy = await fetch(BASE + '/privacy', { headers: { 'user-agent': UA['user-agent'], accept: 'text/html' } });
const pt = await privacy.text();
check(/We set a first-party cookie with a random ID to count returning players\./.test(pt), 'privacy page has the cookie sentence');

const DAY = puzzleNumber(new Date());
const bank = JSON.parse(fs.readFileSync(new URL('../worker/questions.json', import.meta.url), 'utf8'));
const qs = bank[(DAY - 1) % bank.length];
const guesses = qs.map((q) => q.a);
const suffix = Date.now().toString(36) + Math.random().toString(36).slice(2, 8);
const p1 = ('uid-test-a' + suffix).slice(0, 32);
const p2 = ('uid-test-b' + suffix).slice(0, 32);
// length 16-64
const postScore = async (playerId) => {
  const r = await fetch(BASE + '/api/score', {
    method: 'POST',
    headers: { ...UA, 'content-type': 'application/json', cookie: 'uid=' + first.id },
    body: JSON.stringify({ day: DAY, playerId, guesses, source: 'e2etest' }),
  });
  const j = await r.json();
  return { r, j };
};
const s1 = await postScore(p1);
check(s1.r.ok && s1.j.points, 'first score accepted');
check(!('uid' in s1.j) && !JSON.stringify(s1.j).includes(first.id), 'score response has no uid');
const s2 = await postScore(p2);
check(s2.r.ok && s2.j.points, 'second score (new playerId, same uid) accepted');
check(!('uid' in s2.j) && !JSON.stringify(s2.j).includes(first.id), 'second score response has no uid');

const share = await fetch(BASE + '/api/share', {
  method: 'POST',
  headers: { ...UA, 'content-type': 'application/json', cookie: 'uid=' + first.id },
  body: JSON.stringify({ day: DAY, playerId: p1, score: 100 }),
});
const sj = await share.json();
check(share.ok && sj.url, 'share created');
check(!('uid' in sj) && !JSON.stringify(sj).includes(first.id), 'share response has no uid');

console.log('CLEAN player_id', p1, p2);
console.log('CLEAN uid', first.id);
console.log('CLEAN day', DAY);
console.log(fails ? `\n${fails} FAILED` : '\nall ok');
process.exit(fails ? 1 : 0);

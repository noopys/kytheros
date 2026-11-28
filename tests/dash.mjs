// Daily Dash API test (local wrangler dev by default). Never prints the admin key.
// BASE=http://localhost:8787 node tests/dash.mjs     (full flow incl. release + race; LOCAL ONLY)
// Uses fake 555-01xx numbers; clean up afterwards (see scripts/deploy-notes.md "Daily Dash").
import { readFileSync } from 'node:fs';
const BASE = process.env.BASE || 'http://localhost:8787';
const KEY = process.env.DASH_KEY || readFileSync(new URL('../wrangler.jsonc', import.meta.url), 'utf8').match(/"SOURCES_KEY"\s*:\s*"([^"]+)"/)[1];
let fails = 0;
const ok = (c, m) => { console.log(c ? 'OK  ' : 'FAIL', m); if (!c) fails++; };
const TOKS = {}; const p10 = (p) => String(p || '').replace(/\D/g, '').slice(-10);
const viaTok = (path, body) => (path === '/api/dash/answer' && body && body.phone && TOKS[p10(body.phone)] && !body.raw) ? (({ phone, ...rest }) => ({ ...rest, token: TOKS[p10(phone)] }))(body) : body;
const keepTok = (path, body, j) => { if (j && j.token && body && body.phone) TOKS[p10(body.phone)] = j.token; };
const req = async (path, body0, admin) => {
  const body = viaTok(path, body0);
  const r = await fetch(BASE + path, { method: body ? 'POST' : 'GET', headers: { 'content-type': 'application/json', ...(admin ? { 'x-dash-key': KEY } : {}) }, body: body ? JSON.stringify(body) : undefined });
  const out = { status: r.status, j: await r.json().catch(() => ({})) }; keepTok(path, body0, out.j); return out;
};
const A = '(202) 555-0100', B = '202-555-0101', C = '+1 202 555 0102', NOPE = '2025550199';
const dev = (n) => `dashtest-device-${n}-000000`;

ok((await req('/api/dash/admin')).status === 404, 'admin API hidden without key');
ok((await fetch(BASE + '/dash/admin')).status === 404, 'admin page hidden without key');
ok((await fetch(BASE + '/dash/admin?key=' + encodeURIComponent(KEY))).status === 200, 'admin page with key');
let s = await req('/api/dash/admin', null, true); ok(s.status === 200 && Array.isArray(s.j.drafts), 'admin state');
const seed = s.j.drafts.find(d => d.answer === 389);
ok(!!seed, 'seeded question is queued');
ok(!s.j.dash, 'nothing set for today yet');

ok((await req('/api/dash/enroll', { phone: '555-1234', name: 'x', consent: true })).status === 400, 'bad phone rejected');
ok((await req('/api/dash/enroll', { phone: A, name: 'www.spam.com', consent: true })).status === 400, 'link name rejected');
ok((await req('/api/dash/enroll', { phone: A, name: 'Ann', consent: false })).status === 400, 'consent required');
for (const [p, n] of [[A, 'Racer A'], [B, 'Racer B'], [C, 'Racer C']]) { const r = await req('/api/dash/enroll', { phone: p, name: n, consent: true }); ok(r.status === 200 && r.j.ok, `enroll ${n}`); }
s = await req('/api/dash/admin', null, true);
ok(s.j.enrollments.some(e => e.phone === '+12025550100') && s.j.enrollments.some(e => e.phone === '+12025550102'), 'stored as E.164');

ok((await req('/api/dash')).j.state === 'none', 'no dash yet');
ok((await req('/api/dash/answer', { phone: A, answer: 389, deviceId: dev('a') })).status === 409, 'answer before release refused');
s = await req('/api/dash/admin/use', { id: seed.id }, true); ok(s.status === 200 && s.j.dash && s.j.dash.id === seed.id && !s.j.dash.live, 'use seed for today (not released)');
ok(s.j.sms === `Kytheros daily dash. Drop everything if you want a chance at Kytheros gold.\n\n${seed.question}\n\nhttps://kytheros.app/dash\n\nWant to include your friends? Just respond with their number.`, 'sms text exact');
ok((await req('/api/dash')).j.state === 'none', 'still hidden before release');
s = await req('/api/dash/admin/release', {}, true); ok(s.j.dash && s.j.dash.live, 'released');
const pub = (await req('/api/dash')).j; ok(pub.state === 'open' && pub.question === seed.question && pub.answer === undefined, 'public open, no answer leaked');
ok((await req('/api/dash/answer', { phone: NOPE, answer: 389, deviceId: dev('x') })).status === 400, 'new phone without a name refused');
let u = await req('/api/dash/answer', { phone: A, raw: 1, name: 'Imposter', consent: true, answer: 389, deviceId: dev('imp') });
ok(u.status === 409 && u.j.result === 'use_link' && !u.j.token, 'enrolled phone typed on plain /dash -> use your personal link (no token leaked)');
u = await req('/api/dash/enroll', { phone: A, name: 'Imposter', consent: true }); ok(u.status === 409 && u.j.result === 'use_link' && !u.j.token, 're-enrolling an active phone refused, no token leaked');
ok((await req('/api/dash/answer', { token: 'x'.repeat(24), answer: 389, deviceId: dev('bt') })).j.result === 'bad_link', 'bogus personal-link token refused');
ok((await req('/api/dash/me?t=' + TOKS[p10(A)])).j.name === 'Racer A', 'personal link resolves to the player (/api/dash/me)');
u = await req('/api/dash/answer', { phone: '2025550177', name: 'Newbie', consent: true, answer: 1, deviceId: dev('new') });
ok(u.status === 200 && u.j.result === 'wrong' && u.j.token && u.j.name === 'Newbie', 'new visitor: phone + name signs up and plays in one step, gets a personal token');
let w = await req('/api/dash/answer', { phone: C, answer: 388, deviceId: dev('c') }); ok(w.j.result === 'wrong' && w.j.answer === 389, 'wrong answer still returns the answer and reveal after the one shot is used');
w = await req('/api/dash/answer', { phone: C, answer: 389, deviceId: dev('c2') }); ok(w.j.result === 'already', 'second attempt by same phone refused');
w = await req('/api/dash/answer', { phone: NOPE.replace('99', '98'), answer: 389, deviceId: dev('c') }); ok(w.status === 400 || w.status === 403 || w.j.result === 'already', 'device reuse blocked/unenrolled');
// Race: A, B and 6 more enrolled racers all send the correct answer at the same moment.
const extra = [];
for (let i = 3; i <= 8; i++) { const p = `202555010${i}`; extra.push(p); await fetch(BASE + '/api/dash/enroll', { method: 'POST', headers: { 'content-type': 'application/json', 'user-agent': 'dashtest-ua-' + i }, body: JSON.stringify({ phone: p, name: 'Racer ' + i, consent: true }) }).then(r => r.json()).then(j => { if (j.token) TOKS[p] = j.token; }); }
const racers = [A, B, ...extra];
const race = await Promise.all(racers.map((p, i) => req('/api/dash/answer', { phone: p, answer: 389, deviceId: dev('r' + i) })));
const res = race.map(r => r.j.result);
ok(res.filter(r => r === 'won').length === 1 && res.every(r => ['won', 'taken', 'closed', 'late'].includes(r)), `race: ${racers.length} simultaneous correct answers -> exactly one winner (${res.join(', ')})`);
const after = (await req('/api/dash')).j;
ok(after.state === 'open' && after.answer === undefined && after.winner === undefined, 'public GET after a win: still looks open, no answer/winner (no spoilers)');
const late = race.find(r => r.j.result === 'late' || r.j.result === 'taken'); ok(late && late.j.winner && /^Racer [AB3-8]$/.test(late.j.winner.name) && late.j.answer === 389, `late answerer learns winner from their own answer: ${late && late.j.winner && late.j.winner.name}`);
s = await req('/api/dash/admin', null, true); ok(s.j.dash.winner && s.j.dash.attempts >= 2, `admin sees winner + ${s.j.dash.attempts} attempts`);
ok(s.j.enrollments.length && s.j.enrollments.every(e => /^https:\/\/kytheros\.app\/d\/[A-Za-z0-9_-]{20,}$/.test(e.link) && e.sms.includes(e.link + '\n\nWant to include your friends?')), 'admin lists a personal link + personalised SMS per enrollment');
ok((await req('/api/dash/admin/unrelease', {}, true)).status === 409, 'cannot pull back after a win');
ok((await req('/api/dash/admin/optout', { phone: C }, true)).j.enrollments.every(e => e.phone !== '+12025550102'), 'admin opt-out hides number');
ok((await req('/api/dash/twilio-send')).status === 404 && (await req('/api/dash/admin/twilio-send', {}, true)).status === 501, 'twilio send inert without secrets');
ok((await req('/api/dash/twilio', {})).status === 503, 'twilio webhook inert without secrets');
console.log(fails ? `${fails} FAILED` : 'ALL OK');
process.exitCode = fails ? 1 : 0;

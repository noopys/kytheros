// Daily Dash late answers + friend invites, against an in-memory SQLite D1 shim (no network, no production data).
// Twilio is faked: env has dummy TWILIO_* values and globalThis.fetch captures outgoing SMS instead of sending.
//   node tests/dash-invite.mjs
import { DatabaseSync } from 'node:sqlite';
import { readFileSync } from 'node:fs';
import { handleDash, flushInvites, inviteText } from '../worker/dash.js';
import { zonedDateToMs } from '../src/core.js';

const db = new DatabaseSync(':memory:');
for (const f of ['0003_dash.sql', '0004_dash_events.sql', '0006_dash_invites.sql', '0007_dash_range.sql', '0008_dash_tokens.sql', '0009_dash_link_opens.sql']) db.exec(readFileSync(new URL('../migrations/' + f, import.meta.url), 'utf8'));
const stmt = (sql, args = []) => ({
  bind: (...a) => stmt(sql, a),
  async first() { return db.prepare(sql).get(...args) ?? null; },
  async all() { return { results: db.prepare(sql).all(...args) }; },
  async run() { const r = db.prepare(sql).run(...args); return { meta: { changes: Number(r.changes) } }; },
});
const DB = { prepare: (sql) => stmt(sql), async batch(list) { for (const s of list) await s.run(); return []; } };
const TOKEN = 'test-auth-token';
const envNoTw = { SOURCES_KEY: 'k'.repeat(32), DB };
const envTw = { ...envNoTw, TWILIO_ACCOUNT_SID: 'ACtest', TWILIO_AUTH_TOKEN: TOKEN, TWILIO_FROM: '+18885550100' };
const sent = []; const realFetch = globalThis.fetch;
globalThis.fetch = async (url, init) => { if (String(url).startsWith('https://api.twilio.com/')) { const f = new URLSearchParams(init.body); sent.push({ to: f.get('To'), body: f.get('Body') }); return new Response('{}', { status: 201 }); } return realFetch(url, init); };
let pending = [];
const ctx = { waitUntil(p) { pending.push(p); } };
const settle = async () => { await Promise.all(pending); pending = []; };
const TOKS = {}; const p10 = (p) => String(p || '').replace(/\D/g, '').slice(-10);
const viaTok = (path, body) => (path === '/api/dash/answer' && body && body.phone && TOKS[p10(body.phone)] && !body.raw) ? (({ phone, ...rest }) => ({ ...rest, token: TOKS[p10(phone)] }))(body) : body;
const keepTok = (path, body, j) => { if (j && j.token && body && body.phone) TOKS[p10(body.phone)] = j.token; };
const call = async (env, path, body0, { admin, ip = '1.1.1.1' } = {}) => {
  const body = viaTok(path, body0);
  const url = new URL('https://kytheros.app' + path);
  const req = new Request(url, { method: body ? 'POST' : 'GET', headers: { 'content-type': 'application/json', 'cf-connecting-ip': ip, ...(admin ? { 'x-dash-key': env.SOURCES_KEY } : {}) }, body: body ? JSON.stringify(body) : undefined });
  const r = await handleDash(req, env, ctx, url); await settle(); const out = { status: r.status, j: await r.json() }; keepTok(path, body0, out.j); return out;
};
async function sms(from, text, env = envTw) {
  const url = 'https://kytheros.app/api/dash/twilio', params = new URLSearchParams({ From: from, Body: text, To: '+18885550100' });
  const data = url + [...params.keys()].sort().map(k => k + params.get(k)).join('');
  const key = await crypto.subtle.importKey('raw', new TextEncoder().encode(TOKEN), { name: 'HMAC', hash: 'SHA-1' }, false, ['sign']);
  const sig = btoa(String.fromCharCode(...new Uint8Array(await crypto.subtle.sign('HMAC', key, new TextEncoder().encode(data)))));
  const u = new URL(url); const r = await handleDash(new Request(u, { method: 'POST', headers: { 'content-type': 'application/x-www-form-urlencoded', 'x-twilio-signature': sig }, body: params.toString() }), env, ctx, u);
  await settle(); return r.text();
}
let fails = 0; const ok = (c, m) => { console.log(c ? 'OK  ' : 'FAIL', m); if (!c) fails++; };
const status = (p) => db.prepare('SELECT status FROM dash_enrollments WHERE phone = ?').get(p)?.status ?? null;
const inv = (p) => db.prepare('SELECT * FROM dash_invites WHERE phone = ?').get(p) ?? null;

// ---- late answers ----
const [A, B, C, D] = ['2025550120', '2025550121', '2025550122', '2025550123'];
for (const [p, n] of [[A, 'Ann'], [B, 'Bob'], [C, 'Cy'], [D, 'Di']]) await call(envNoTw, '/api/dash/enroll', { phone: p, name: n, consent: true });
const seed = (await call(envNoTw, '/api/dash/admin', null, { admin: true })).j.drafts[0];
await call(envNoTw, '/api/dash/admin/use', { id: seed.id }, { admin: true });
await call(envNoTw, '/api/dash/admin/release', {}, { admin: true });
let r = await call(envNoTw, '/api/dash/answer', { phone: A, answer: 389, deviceId: 'dev-a-0000000000000' });
ok(r.j.result === 'won' && r.j.name === 'Ann', 'first correct answer wins (unchanged)');
r = await call(envNoTw, '/api/dash/answer', { phone: B, answer: 389, deviceId: 'dev-b-0000000000000' });
ok(r.status === 200 && r.j.result === 'late' && r.j.correct === true && r.j.answer === 389 && r.j.winner.name === 'Ann', 'late correct answer: checked, right, beaten by Ann');
r = await call(envNoTw, '/api/dash/answer', { phone: C, answer: 12, deviceId: 'dev-c-0000000000000' });
ok(r.j.result === 'late' && r.j.correct === false && r.j.winner.name === 'Ann', 'late wrong answer: checked, wrong, beaten by Ann');
r = await call(envNoTw, '/api/dash/answer', { phone: C, answer: 389, deviceId: 'dev-c2-000000000000' });
ok(r.status === 409 && r.j.result === 'already' && r.j.late === true, 'second late attempt by same phone refused');
ok(db.prepare('SELECT COUNT(*) n FROM dash_winners').get().n === 1 && db.prepare('SELECT phone FROM dash_winners').get().phone === '+1' + A, 'still exactly one winner (Ann)');
ok(db.prepare('SELECT COUNT(*) n FROM dash_attempts').get().n === 3, 'late attempts recorded (3 attempts)');
r = await call(envNoTw, '/api/dash/answer', { phone: '2025550129', answer: 389, deviceId: 'dev-x-0000000000000' });
ok(r.status === 400 && r.j.field === 'name', 'unknown phone without name/consent refused after a win');
r = await call(envNoTw, '/api/dash/answer', { phone: B, raw: 1, name: 'Fake Bob', consent: true, answer: 389, deviceId: 'dev-fb-000000000000' });
ok(r.status === 409 && r.j.result === 'use_link', 'enrolled phone typed in (no personal link) -> use_link');

// ---- invites without Twilio sending (inbound webhook only): by SMS reply, no web endpoint ----
const envIn = { ...envNoTw, TWILIO_AUTH_TOKEN: TOKEN };   // signature check works, but no SID/FROM -> nothing is ever sent
const F1 = '2025550131', F2 = '2025550132';
ok((await call(envNoTw, '/api/dash/invite', { phone: F1, by: D })).status === 404, 'web invite endpoint removed (404)');
let tw0 = await sms('+12025550199', F1, envIn); ok(!inv('+1' + F1) && !/Message/.test(tw0), 'numbers texted by a non-enrolled phone are ignored');
tw0 = await sms('+1' + D, 'call 555 maybe', envIn); ok(!/Message/.test(tw0) && db.prepare('SELECT COUNT(*) n FROM dash_invites').get().n === 0, 'no valid number -> nothing stored, no reply');
tw0 = await sms('+1' + D, F1, envIn); ok(/Thanks! We'll text your friend one invite/.test(tw0), 'SMS reply with a number -> confirmation: ' + tw0.replace(/<[^>]+>/g, ''));
ok(inv('+1' + F1)?.status === 'invited' && inv('+1' + F1).inviter === '+1' + D && status('+1' + F1) === null, 'stored as invited, NOT an enrollment');
ok(sent.length === 0, 'no text sent while Twilio is not configured');
await sms('+1' + D, B, envIn); ok(!inv('+1' + B), 'inviting an enrolled number stores nothing');
ok(db.prepare("SELECT COUNT(*) n FROM dash_enrollments WHERE status = 'active' AND phone = ?").get('+1' + F1).n === 0, 'invited number excluded from Dash texts');
await sms('+1' + D, [40, 41, 42, 43].map(i => `20255501${i}`).join(', '), envIn);
tw0 = await sms('+1' + D, '2025550150', envIn);
ok(!inv('+12025550150') && /5 invites today/.test(tw0), `6th invite from the same player in a day refused: ${tw0.replace(/<[^>]+>/g, '')}`);
await sms('+1' + A, '2025550150', envIn); ok(inv('+12025550150')?.inviter === '+1' + A, 'another player can still invite');

// ---- Twilio configured: one text each, only 9 AM-9 PM PT, never twice ----
const night = zonedDateToMs(2026, 11, 21, 23, 0), noon = zonedDateToMs(2026, 11, 21, 12, 0);
db.prepare('UPDATE dash_invites SET invited_at = ?').run(noon - 3600000);
ok(await flushInvites(envTw, night) === 0 && sent.length === 0, 'no invite texts at 11 PM PT');
const n1 = await flushInvites(envTw, noon);
const pendingCount = db.prepare("SELECT COUNT(*) n FROM dash_invites WHERE status = 'invited'").get().n;
ok(n1 === pendingCount && sent.length === pendingCount, `flush at noon PT sends ${n1} invite texts (one per invited number)`);
ok(sent.find(s => s.to === '+1' + F1)?.body === inviteText('Di') && /Reply YES to join the Daily Dash, STOP to opt out\.$/.test(sent[0].body), 'invite text names the inviter and ends with "Reply YES to join the Daily Dash, STOP to opt out."');
ok(await flushInvites(envTw, noon + 60000) === 0 && sent.length === n1, 'never a second invite text');
await sms('+1' + A, F1);
ok(sent.length === n1, 're-inviting the same number sends nothing');
db.prepare("INSERT INTO dash_invites (phone, status, invited_at, updated_at) VALUES ('+12025550160', 'invited', ?, ?)").run(noon - 8 * 86400000, noon);
ok(await flushInvites(envTw, noon) === 0, 'invites older than 7 days are never sent');

// ---- replies ----
let tw = await sms('+1' + F1, 'Yes');
ok(status('+1' + F1) === 'active' && inv('+1' + F1).status === 'joined' && /You're in the Kytheros Daily Dash/.test(tw), 'invited friend replying YES becomes active');
const f1tok = db.prepare('SELECT token FROM dash_enrollments WHERE phone = ?').get('+1' + F1).token; ok(f1tok && tw.includes('https://kytheros.app/d/' + f1tok), 'joined friend gets their personal link in the YES reply');
const nm = db.prepare('SELECT name, consent_text FROM dash_enrollments WHERE phone = ?').get('+1' + F1);
ok(/^Dasher \d{3}$/.test(nm.name) && nm.consent_text.includes('Reply YES to join'), `joined as "${nm.name}", consent text recorded`);
tw = await sms('+12025550140', 'STOP');
ok(inv('+12025550140').status === 'stopped' && status('+12025550140') === null, 'invited friend replying STOP: invite stopped, not enrolled');
await sms('+1' + A, '2025550140');
ok(inv('+12025550140').status === 'stopped' && (await flushInvites(envTw, noon)) === 0, 'stopped number is never invited again');
tw = await sms('+12025550199', 'YES');
ok(status('+12025550199') === null, 'YES from an unknown number does nothing');
tw = await sms('+1' + C, 'STOP'); ok(status('+1' + C) === 'stopped', 'STOP still opts an enrolled player out');
tw = await sms('+1' + C, 'YES'); ok(status('+1' + C) === 'active', 'YES/START re-activates an enrolled player (unchanged)');
const adm = (await call(envNoTw, '/api/dash/admin', null, { admin: true })).j;
ok(adm.invites && adm.invites.joined === 1 && adm.invites.stopped === 1 && adm.invites.texted >= 1, `admin invite stats ${JSON.stringify(adm.invites)}`);
ok(!adm.enrollments.some(e => e.phone === '+12025550131') || status('+12025550131') === 'active', 'admin enrollments = active only');
// ---- invites by SMS reply (Twilio configured) ----
const before = sent.length;
const { smsText, SMS_INVITE_LINE } = await import('../worker/dash.js');
ok(smsText('Q?', 'https://kytheros.app/d/x').endsWith('https://kytheros.app/d/x\n\nWant to include your friends? Just respond with their number.') && SMS_INVITE_LINE.length > 0, 'Dash SMS ends with the invite line (after the personal link)');
tw = await sms('+1' + B, 'my friends: (303) 555-0181 and 303.555.0182, also +1 303 555 0181');
ok(inv('+13035550181')?.status === 'invited' && inv('+13035550182')?.inviter === '+1' + B && /Thanks! We'll text those 2 friends one invite/.test(tw), 'SMS reply with 2 numbers from an enrolled phone -> 2 invites + confirmation: ' + tw.replace(/<[^>]+>/g, ''));
ok(sent.filter((x, i) => i >= before).every(x => /Reply YES to join/.test(x.body)), 'their invite texts follow the same one-text rules');
tw = await sms('+13035550199', 'invite 3035550183');
ok(!inv('+13035550183') && !/Message/.test(tw), 'numbers from a non-enrolled phone are ignored');
tw = await sms('+1' + B, '3035550184 3035550185 3035550186 3035550187');
const bCount = db.prepare("SELECT COUNT(*) n FROM dash_invites WHERE inviter = ?").get('+1' + B).n;
ok(bCount === 5 && /stopped there/.test(tw), `SMS invites share the 5/day limit (${bCount} stored): ` + tw.replace(/<[^>]+>/g, ''));
tw = await sms('+1' + B, '3035550188');
ok(!inv('+13035550188') && /5 invites today/.test(tw), 'over the limit -> polite refusal');
tw = await sms('+1' + B, 'STOP'); ok(status('+1' + B) === 'stopped', 'plain STOP still works');
tw = await sms('+1' + B, 'YES'); ok(status('+1' + B) === 'active', 'plain YES still works');
tw = await sms('+1' + B, 'HELP'); ok(/Daily Dash/.test(tw), 'HELP still works');

// ---- accepted range ----
db.exec('DELETE FROM dash_attempts; DELETE FROM dash_winners; DELETE FROM dash_questions;');
const Q = { question: 'On each of the 7 continents, find the tallest mountain whose name contains the letter A. Add up their heights in meters.', answer: '39,619', answer_min: '39500', answer_max: '39,750', unit: 'meters', reveal: 'Kangchenjunga 8,586 + ...' };
r = await call(envNoTw, '/api/dash/admin/save', { ...Q, answer_min: '39500', answer_max: '' }, { admin: true }); ok(r.status === 400, 'half a range rejected');
r = await call(envNoTw, '/api/dash/admin/save', { ...Q, answer_min: '39700' }, { admin: true }); ok(r.status === 400, 'range not containing the answer rejected');
r = await call(envNoTw, '/api/dash/admin/save', Q, { admin: true }); ok(r.status === 200 && r.j.dash.answer === 39619 && r.j.dash.answer_min === 39500 && r.j.dash.answer_max === 39750, 'saved with range 39,500-39,750');
await call(envNoTw, '/api/dash/admin/release', {}, { admin: true });
ok((await call(envNoTw, '/api/dash')).j.range === undefined, 'open dash leaks no answer/range');
r = await call(envNoTw, '/api/dash/answer', { phone: A, answer: 39499, deviceId: 'dev-ra-000000000000' }); ok(r.j.result === 'wrong', '39,499 is wrong');
r = await call(envNoTw, '/api/dash/answer', { phone: B, answer: '39,750 m', deviceId: 'dev-rb-000000000000' }); ok(r.j.result === 'won' && r.j.range.max === 39750 && r.j.reveal.startsWith('Kang'), '"39,750 m" accepted and wins (range + reveal returned)');
r = await call(envNoTw, '/api/dash/answer', { phone: D, answer: 39500, deviceId: 'dev-rd-000000000000' }); ok(r.j.result === 'late' && r.j.correct === true && r.j.winner.name === 'Bob', 'late 39,500: right, beaten by Bob');
r = await call(envNoTw, '/api/dash/answer', { phone: C, answer: 39751, deviceId: 'dev-rc-000000000000' }); ok(r.j.result === 'late' && r.j.correct === false, 'late 39,751: wrong');
console.log(fails ? `${fails} FAILED` : 'ALL OK');
process.exitCode = fails ? 1 : 0;

// Unit tests for the first-party uid cookie helpers and the new-vs-returning split.
// No network, no D1. Usage: node tests/uid.mjs
import { readUid, issueUid, cookieString, isUidSurface, shouldSetCookie, attachUid, UID_RE } from '../worker/uid.js';
import { newVsReturning } from '../worker/players.js';

let fails = 0;
const check = (c, m) => { console.log((c ? '  ok  ' : '  FAIL') + ' ' + m); if (!c) fails++; };

const url = (href) => new URL(href);
const req = (cookie) => ({ headers: { get: (n) => (n.toLowerCase() === 'cookie' ? cookie : null) } });
const res = (status, ct = 'text/html') => new Response('ok', { status, headers: { 'content-type': ct } });

console.log('== cookie parse / issue ==');
const id = issueUid();
check(UID_RE.test(id), 'issueUid is a UUID');
check(readUid(req(`uid=${id}`)) === id, 'reads uid cookie');
check(readUid(req(`foo=1; uid=${id}; bar=2`)) === id, 'reads uid among others');
check(readUid(req('uid=not-a-uid')) === null, 'rejects a non-UUID');
check(readUid(req(`uid=bad; uid=${id}`)) === id, 'skips an invalid uid= and takes the first valid one');
check(readUid(req(`uid=%E0%A4%A; uid=${id}`)) === id, 'skips an undecodable uid= and takes the first valid one');
check(readUid(req(`uid=${id}; uid=${issueUid()}`)) === id, 'two valid uid= cookies: the first wins');
check(readUid(req(`uid=${id.toUpperCase()}`)) === id, 'upper-case uuid is read back lower-cased');
check(readUid(req('')) === null, 'missing cookie is null');
check(readUid(req(`UID=${id}`)) === null, 'name is case-sensitive');

console.log('== Set-Cookie flags ==');
const c = cookieString(id, url('https://kytheros.app/'));
check(/Max-Age=31536000/.test(c), 'Max-Age is one year');
check(/Path=\//.test(c), 'Path=/');
check(/HttpOnly/.test(c), 'HttpOnly');
check(/Secure/.test(c), 'Secure on https');
check(/SameSite=Lax/.test(c), 'SameSite=Lax');
check(/Domain=kytheros.app/.test(c), 'Domain=kytheros.app on the apex');
check(/Domain=kytheros.app/.test(cookieString(id, url('https://madeof.kytheros.app/'))), 'Domain=kytheros.app on a subdomain host');
check(!/Domain=/.test(cookieString(id, url('https://kytheros.madeofgame.workers.dev/'))), 'no Domain on workers.dev');
check(!/Secure/.test(cookieString(id, url('http://127.0.0.1:8787/'))), 'no Secure on http');

console.log('== when to attach ==');
const html = res(200, 'text/html');
const json = res(200, 'application/json');
const css = res(200, 'text/css');
const redir = res(302, 'text/plain');
const notModified = new Response(null, { status: 304 });
const api = url('https://kytheros.app/api/health');
const home = url('https://kytheros.app/');
const asset = url('https://kytheros.app/assets/index.js');
check(isUidSurface(home, html) && isUidSurface(api, json) && isUidSurface(home, redir), 'HTML, API, redirects are uid surfaces');
check(!isUidSurface(asset, css), 'CSS is not a uid surface');
check(!isUidSurface(asset, notModified), '304 for a shared asset is not a visit or redirect');
check(!shouldSetCookie(true, asset, notModified) && !shouldSetCookie(false, asset, notModified), 'shared asset cache revalidation neither creates nor refreshes UID');
check(shouldSetCookie(false, home, redir), 'real redirects still refresh UID');
check(shouldSetCookie(true, home, html), 'first visit: set cookie on HTML');
check(!shouldSetCookie(false, home, html), 'return visit: do not set cookie on cacheable HTML');
check(shouldSetCookie(false, api, json), 'return visit: refresh cookie on API');
check(!shouldSetCookie(false, asset, css), 'never set cookie on CSS');

const stamped = attachUid(new Response('x', { headers: { 'content-type': 'text/html', 'cache-control': 'public, max-age=3600' } }), home, id);
check(/private/i.test(stamped.headers.get('cache-control')), 'Set-Cookie responses are not publicly cacheable');
check((stamped.headers.getSetCookie?.() || [stamped.headers.get('set-cookie')]).some((h) => h && h.startsWith('uid=') && !/uid=.*;.*uid=/.test(h)), 'one uid Set-Cookie');

console.log('== new vs returning (uid cookie only) ==');
const days = ['2026-11-21', '2026-11-22', '2026-11-23'];
const ms = (d) => Date.parse(d + 'T20:00:00Z'); // still that Pacific date
// 21: U finishes (player A). 22: U again as player B (new localStorage) -> returning; V new. 23: V returns; rows without a uid never count.
const rows = [
  { player_id: 'A', created_at: ms('2026-11-21'), uid: 'U' },
  { player_id: 'X', created_at: ms('2026-11-21'), uid: null },
  { player_id: 'B', created_at: ms('2026-11-22'), uid: 'U' },
  { player_id: 'C', created_at: ms('2026-11-22'), uid: 'V' },
  { player_id: 'C', created_at: ms('2026-11-23'), uid: 'V' },
  { player_id: 'A', created_at: ms('2026-11-23'), uid: null },
  { player_id: 'Y', created_at: ms('2026-11-23'), uid: '' },
];
const out = newVsReturning(rows, days);
check(JSON.stringify(out.new) === JSON.stringify([1, 1, 0]), 'new: U on 11/21, V on 11/22, none on 11/23 — ' + JSON.stringify(out.new));
check(JSON.stringify(out.returning) === JSON.stringify([0, 1, 1]), 'returning: U on 11/22, V on 11/23 — ' + JSON.stringify(out.returning));
const sameDay = newVsReturning([{ player_id: 'A', created_at: ms('2026-11-21'), uid: 'U' }, { player_id: 'B', created_at: ms('2026-11-21'), uid: 'U' }], ['2026-11-21']);
check(JSON.stringify(sameDay) === JSON.stringify({ new: [1], returning: [0] }), 'same uid twice in one day counts once');
const noUid = newVsReturning([{ player_id: 'A', created_at: ms('2026-11-21'), uid: null }], ['2026-11-21']);
check(JSON.stringify(noUid) === JSON.stringify({ new: [0], returning: [0] }), 'rows without a uid are not counted');

console.log(fails ? `\n${fails} FAILED` : '\nall ok');
process.exit(fails ? 1 : 0);

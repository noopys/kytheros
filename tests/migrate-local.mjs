// Local test of the old-origin -> kytheros.app progress migration. Needs `wrangler dev --port 8787` (or BACKEND=...).
// Both real hostnames are routed to the backend with the right Host header, so origins/localStorage behave like production.
import { chromium } from 'playwright-core';
import { puzzleNumber } from '../src/core.js';
const BACKEND = process.env.BACKEND || 'http://localhost:8787';
const OLD = 'https://kytheros.madeofgame.workers.dev', NEW = 'https://kytheros.app';
const LIVE = !!process.env.LIVE; // LIVE=1: talk to the real hosts, no routing
const DAY = puzzleNumber(new Date());
const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome' });
let fails = 0; const ok = (c, m) => { console.log((c ? 'PASS ' : 'FAIL ') + m); if (!c) fails++; };
async function ctx() {
  const c = await b.newContext();
  if (!LIVE) await c.route(/^https:\/\/(kytheros\.madeofgame\.workers\.dev|kytheros\.app|www\.kytheros\.app)\//, async (route) => {
    const u = new URL(route.request().url());
    if (route.request().headers()['x-seed']) return route.continue();
    const r = await route.fetch({ url: BACKEND + u.pathname + u.search, headers: { ...route.request().headers(), host: u.host }, maxRedirects: 0 });
    const h = r.headers();
    // Playwright doesn't route browser-followed redirects, so replay 3xx navigations as a JS hop (keeps every hop on the local backend).
    if (h.location && route.request().isNavigationRequest()) {
      const loc = new URL(h.location.replace(/^http:\/\//, 'https://'), u).href;
      console.log(`  ${r.status()} ${u.pathname}${u.search} -> ${loc}`);
      return route.fulfill({ status: 200, contentType: 'text/html', body: `<script>location.replace(${JSON.stringify(loc)})</script>` });
    }
    await route.fulfill({ response: r, headers: h });
  });
  return c;
}
async function seed(c, origin, value) {
  const p = await c.newPage();
  await p.route(origin + '/__seed', r => r.fulfill({ status: 200, contentType: 'text/html', body: '<html><body>seed</body></html>' }));
  await p.goto(origin + '/__seed');
  await p.evaluate(v => v === null ? localStorage.removeItem('kytheros:v1') : localStorage.setItem('kytheros:v1', v), value);
  await p.close();
}
const read = (p) => p.evaluate(() => JSON.parse(localStorage.getItem('kytheros:v1') || 'null'));
const six = (pts) => Array.from({ length: 6 }, (_, i) => ({ guess: 10 + i, answer: 20, points: pts, over: false }));

// 1. Returning player with progress on the old origin, arriving through an /r/ link
{
  const c = await ctx();
  const old = { playerId: 'oldplayer-0123456789abcdef', seenHelp: true, attribution: { source: 'alldle', referrer: 'https://alldle.com/', shareCode: '', at: 1 },
    days: { [DAY - 2]: { results: six(50), done: true, total: 300 }, [DAY - 1]: { results: six(40), done: true, total: 240 } } };
  await seed(c, OLD, JSON.stringify(old));
  const p = await c.newPage();
  await p.goto(OLD + '/r/e2emig'); await p.waitForURL(u => u.host === 'kytheros.app'); await p.waitForLoadState('networkidle');
  const s = await read(p);
  ok(p.url() === NEW + '/', `returning: lands on ${p.url()} (fragment + ref stripped)`);
  ok(s && s.playerId === old.playerId, `returning: playerId kept (${s && s.playerId})`);
  ok(s && s.days[DAY - 2]?.total === 300 && s.days[DAY - 1]?.total === 240, 'returning: past days imported');
  ok(s && s.attribution?.source === 'alldle', `returning: first-touch attribution kept (${s && s.attribution?.source})`);
  ok(s && s.migratedAt > 0, 'returning: migratedAt set');
  // reload must not re-import or break
  await p.reload(); await p.waitForLoadState('networkidle'); ok((await read(p)).playerId === old.playerId, 'returning: reload ok');
  await c.close();
}
// 2. Brand-new visitor via /r/ on old host: no data; ref must survive the hop, referrer must not be the old host
{
  const c = await ctx(); const p = await c.newPage();
  await p.goto(OLD + '/r/e2efresh'); await p.waitForURL(u => u.host === 'kytheros.app'); await p.waitForLoadState('networkidle');
  const s = await read(p);
  ok(p.url() === NEW + '/', `fresh: lands on ${p.url()}`);
  ok(s && s.attribution?.source === 'e2efresh', `fresh: ref attributed (${s && s.attribution?.source})`);
  ok(s && !String(s.attribution?.referrer || '').includes('workers.dev'), `fresh: referrer not old host ("${s && s.attribution?.referrer}")`);
  ok(s && !s.migratedAt, 'fresh: nothing imported');
  await c.close();
}
// 3. Player already has progress on the new origin: never overwritten, missing days merged
{
  const c = await ctx();
  const cur = { playerId: 'newplayer-0123456789abcdef', days: { [DAY]: { results: six(70), done: true, total: 420 } }, attribution: { source: 'hn', referrer: '', shareCode: '', at: 2 } };
  const old = { playerId: 'oldplayer-0123456789abcdef', days: { [DAY]: { results: six(10).slice(0, 2), done: false }, [DAY - 3]: { results: six(30), done: true, total: 180 } } };
  await seed(c, NEW, JSON.stringify(cur)); await seed(c, OLD, JSON.stringify(old));
  const p = await c.newPage();
  await p.goto(OLD + '/about'); await p.waitForURL(u => u.host === 'kytheros.app'); await p.waitForLoadState('networkidle');
  const s = await read(p);
  ok(p.url() === NEW + '/about', `merge: path kept (${p.url()})`);
  ok(s.playerId === cur.playerId && s.days[DAY].total === 420, 'merge: existing new-origin progress untouched');
  ok(s.days[DAY - 3]?.total === 180, 'merge: missing old day added');
  await c.close();
}
// 4. Deep link with query on old host keeps path + query
{
  const c = await ctx(); const p = await c.newPage();
  await p.goto(OLD + '/?utm_source=e2eutm'); await p.waitForURL(u => u.host === 'kytheros.app'); await p.waitForLoadState('networkidle');
  const s = await read(p); ok(s.attribution?.source === 'e2eutm', `utm: query preserved through hop (${s.attribution?.source})`);
  await c.close();
}
await b.close();
console.log(fails ? `${fails} FAILED` : 'ALL PASS'); process.exit(fails ? 1 : 0);

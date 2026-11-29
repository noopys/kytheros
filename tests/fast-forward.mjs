import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { build } from 'esbuild';

const { outputFiles: [bundle] } = await build({
  entryPoints: ['worker/index.js'],
  bundle: true,
  platform: 'node',
  format: 'esm',
  write: false,
});
const { default: worker } = await import('data:text/javascript;base64,' + Buffer.from(bundle.contents).toString('base64'));

const html = await readFile('./dist/index.html', 'utf8');
const initial = Date.now;
let dbReads = 0;
const env = {
  PREVIEW_TOKEN: 'local-test-token-for-preview',
  ASSETS: { fetch: async (request) => { assert.equal(new URL(request.url).pathname, '/'); return new Response(html); } },
  get DB() { dbReads++; return null; },
};
const ctx = { waitUntil() {} };
const hit = (path, init) => worker.fetch(new Request('https://kytheros.app' + path, init), env, ctx);
const post = (path, body, headers = {}) => hit(path, { method: 'POST', headers: { 'content-type': 'application/json', ...headers }, body: JSON.stringify(body) });
try {
  Date.now = () => Date.parse('2026-11-29T07:59:59Z');
  for (const path of ['/fast-forward', '/fast-forward/?day=99']) {
    const page = await hit(path);
    assert.equal(page.status, 200);
    assert.equal(page.headers.get('cache-control'), 'no-store');
    assert.equal(page.headers.get('set-cookie'), null);
    assert.match(await page.text(), /__KY_PREVIEW={"day":20,"fastForward":true}/);
  }
  const head = await hit('/fast-forward', { method: 'HEAD' });
  assert.equal(await head.text(), '');
  const puzzle = await hit('/api/fast-forward/puzzle?day=20');
  assert.equal(puzzle.headers.get('set-cookie'), null);
  const { day, date, questions } = await puzzle.json();
  assert.equal(day, 20);
  assert.equal(date, '2026-11-29');
  assert.equal(questions.length, 6);
  for (const q of questions) assert.deepEqual(Object.keys(q).sort(), ['icon', 'q', 'unit']);
  for (const [i, guess] of [0, 1, 999999999, 100, 10, 3000].entries()) {
    const res = await post('/api/fast-forward/guess', { day, i, guess });
    assert.equal(res.status, 200);
    assert.equal(res.headers.get('set-cookie'), null);
    const scored = await res.json();
    assert.equal(scored.guess, guess);
    assert.equal(scored.points, guess > scored.answer ? 0 : guess === scored.answer ? 150 : Math.round(100 * guess / scored.answer));
  }
  assert.equal(dbReads, 0, 'fast-forward never accesses the leaderboard database');
  assert.equal((await hit('/api/puzzle?day=20')).status, 400);
  assert.equal((await post('/api/guess', { day, i: 0, guess: 0 })).status, 400);
  assert.equal((await hit('/api/fast-forward/puzzle?day=21')).status, 400);
  assert.equal((await post('/api/fast-forward/score', { day })).status, 404);
  assert.equal((await post('/api/fast-forward/guess', { day, i: 6, guess: -1 })).status, 400);
  assert.equal((await hit('/preview/' + env.PREVIEW_TOKEN)).status, 200);
  assert.equal((await post('/api/guess', { day, i: 0, guess: 0 }, { 'x-preview-token': env.PREVIEW_TOKEN })).status, 200);
  Date.now = () => Date.parse('2026-11-29T08:00:00Z');
  assert.match(await (await hit('/fast-forward')).text(), /__KY_PREVIEW={"day":21,"fastForward":true}/);
  assert.equal((await post('/api/fast-forward/guess', { day, i: 0, guess: 0 })).status, 200);
  console.log('Fast-forward Worker integration checks passed');
} finally { Date.now = initial; }

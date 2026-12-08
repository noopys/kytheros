// Run against a local Wrangler Worker with assets built and migration 0016 applied.
import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import fs from 'node:fs';
const base = new URL(process.env.BASE || 'http://127.0.0.1:8799');
assert.ok(['127.0.0.1','localhost','[::1]'].includes(base.hostname), 'Use local Worker only');
const get = (path, opts) => fetch(new URL(path,base), opts);
const runId = randomUUID();
const submit = (round, lo, hi, id=runId) => get('/api/range-preview/guess', { method:'POST',
  headers:{'Content-Type':'application/json'}, body:JSON.stringify({runId:id, round, lo, hi}) });
const questions = JSON.parse(fs.readFileSync(new URL('../daily-sets/2026-12-09.json', import.meta.url)));
const result = async (res) => { assert.equal(res.status,200); assert.equal(res.headers.get('set-cookie'),null); return res.json(); };

for (const path of ['/preview','/preview/']) {
  const page = await get(path); assert.equal(page.status,200);
  assert.equal(page.headers.get('x-robots-tag'),'noindex, nofollow');
  assert.equal(page.headers.get('cache-control'),'no-store');
  assert.equal(page.headers.get('set-cookie'),null);
  const html = await page.text();
  assert.match(html, /window\.__KY_PREVIEW=\{"day":30,"range":true\}/);
  assert.match(html, /<h1>Kytheros<\/h1>/);
  const head = await get(path,{method:'HEAD'}); assert.equal(head.status,200); assert.equal(await head.text(),'');
}
for (const path of ['/range-preview','/range-preview.html']) {
  const alias = await get(path,{redirect:'manual'}); assert.equal(alias.status,302);
  assert.equal(new URL(alias.headers.get('location')).pathname,'/preview');
  assert.equal(alias.headers.get('set-cookie'),null);
}
const puzzle = await result(await get('/api/range-preview/puzzle?day=1'));
assert.equal(puzzle.day,30); assert.equal(puzzle.date,'2026-12-09');
assert.deepEqual(puzzle.questions,questions.map(({q,unit,icon})=>({q,unit,icon})));
assert.equal((await submit(1,'1','2')).status,409);
for (const [lo,hi] of [['',''],['2','1'],[5,7],['5.0','100'],['1','9'.repeat(1025)]])
  assert.equal((await submit(0,lo,hi)).status,400);
assert.equal((await submit(0,'0','9'.repeat(10000))).status,413);
assert.equal((await submit(0,'0','1','bad id')).status,400);

for (let i=0; i<questions.length; i++) {
  const {a} = questions[i];
  const [lo,hi,tier,points] = [
    ['-1','9'.repeat(160),'bronze',30], [String(a),String(a),'diamond',100],
    [String(a+1),String(a+1),'bust',0], [String(a-2),String(a-1),'bust',0],
    [String(a),String(a+1),'platinum',80], [String(a-2),String(a),'gold',70],
  ][i];
  const r = await result(await submit(i,lo,hi));
  assert.deepEqual([r.round,r.lo,r.hi,r.answer,r.tier,r.points],[i,lo,hi,a,tier,points]);
  assert.equal(r.src,questions[i].src); assert.equal(r.unit,questions[i].unit);
  assert.ok(r.dist.n>=1); assert.equal(Object.values(r.dist.pct).reduce((a,b)=>a+b),100);
  const repeat = await result(await submit(i,lo,hi)); assert.deepEqual(repeat,r);
  assert.equal((await submit(i,'0','2')).status,409);
}
const stats = await result(await get('/api/range-preview/stats?run=' + runId));
assert.ok(stats.total >= 1 && stats.counts.some(row => row.score === 280));
assert.equal((await get('/api/range-preview/stats?run=' + randomUUID())).status,404);
// Two submissions raced for the same fresh run. Only one interval can be locked.
const concurrent = randomUUID(), race = await Promise.all([submit(0,'0','1',concurrent),submit(0,'2','3',concurrent)]);
assert.deepEqual(race.map(r=>r.status).sort(),[200,409]);
// Those private-mode and old prototype routes must still take their original paths.
const old = await get('/preview/paired'); assert.match(await old.text(), /__KY_PREVIEW=\{"day":22,"paired":true\}/);
assert.equal((await get('/preview/notAValidToken0123456789')).status,404);
console.log('Range Worker: asset routing, spoiler-free puzzle, isolated score/real distribution, six reveals, retries, races, old routes PASS');

// Run against a local Worker with D1 migrations applied.
import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import { PAIR_PREVIEW_ROUNDS } from '../worker/pair-preview-data.js';

const base = new URL(process.env.BASE || 'http://127.0.0.1:8799');
assert.ok(['127.0.0.1', 'localhost', '[::1]'].includes(base.hostname), 'Use a local Worker');
const api = new URL('/api/pair-preview/', base);
const get = (path) => fetch(new URL(path, api));
const submit = (runId, round, guess) => fetch(new URL('guess', api), {
  method: 'POST',
  headers: { 'content-type': 'application/json' },
  body: JSON.stringify({ runId, round, guess }),
});
const standings = (run, page = 1) => get('standings?' + new URLSearchParams({ run, page }));
const answers = PAIR_PREVIEW_ROUNDS.map(({ answer }) => answer);

for (const url of ['/preview/paired', '/preview/paired/']) {
  const page = await fetch(new URL(url, base));
  assert.equal(page.status, 200);
  assert.equal(page.headers.get('x-robots-tag'), 'noindex, nofollow');
  assert.equal(page.headers.get('set-cookie'), null);
  assert.match(await page.text(), /__KY_PREVIEW=\{"day":22,"paired":true\}/);
}

const puzzle = await get('puzzle');
assert.equal(puzzle.status, 200);
assert.equal(puzzle.headers.get('set-cookie'), null);
const { maxScore, rounds } = await puzzle.json();
assert.equal(maxScore, 600);
assert.equal(rounds.length, answers.length);
for (const round of rounds) {
  assert.deepEqual(Object.keys(round), ['clues']);
  assert.equal(round.clues.length, 2);
  for (const clue of round.clues) assert.deepEqual(Object.keys(clue), ['question', 'unit']);
}

const lower = randomUUID(), higher = randomUUID(), exact = randomUUID(), incomplete = randomUUID();
assert.equal((await submit(incomplete, 1, answers[1])).status, 409);
assert.equal((await submit(incomplete, 0, 999999999999999)).status, 200);
assert.equal((await standings(incomplete)).status, 404);
assert.equal((await submit(exact, 0, -1)).status, 400);

async function complete(run, firstGuess) {
  const first = await submit(run, 0, firstGuess);
  assert.equal(first.status, 200);
  const firstResult = await first.json();
  assert.deepEqual(await (await submit(run, 0, firstGuess)).json(), firstResult);
  assert.equal((await submit(run, 0, firstGuess + 1)).status, 409);
  for (let round = 1; round < answers.length; round++) {
    const response = await submit(run, round, answers[round]);
    assert.equal(response.status, 200);
    assert.equal((await response.json()).points, 100);
  }
  const finalRound = answers.length - 1;
  assert.equal((await (await submit(run, finalRound, answers[finalRound])).json()).points, 100);
  return firstResult;
}

const distance = Math.round(answers[0] / 10);
const [under, over, perfect] = await Promise.all([
  complete(lower, answers[0] - distance),
  complete(higher, answers[0] + distance),
  complete(exact, answers[0]),
]);
assert.equal(under.points, 90);
assert.deepEqual(over, under);
assert.equal(perfect.points, 100);
assert.equal((await (await submit(incomplete, 0, 999999999999999)).json()).points, 0);

const [lowRank, highRank, exactRank] = await Promise.all([lower, higher, exact].map(async (run) => {
  const response = await standings(run);
  assert.equal(response.status, 200);
  return response.json();
}));
assert.equal(lowRank.mine.score, 590);
assert.equal(highRank.mine.score, 590);
assert.equal(lowRank.mine.place, highRank.mine.place);
assert.equal(exactRank.mine.score, 600);
assert.equal(exactRank.mine.place, 1);
assert.ok(lowRank.total >= 3);
assert.equal(lowRank.total, highRank.total);
assert.equal(lowRank.total, exactRank.total);
for (const { mine, rows } of [lowRank, highRank, exactRank]) {
  const ownPage = rows.find(({ id }) => id === mine.id);
  if (mine.page === 1) assert.deepEqual(ownPage, { id: mine.id, score: mine.score, place: mine.place });
  assert.ok(rows.every(({ id }) => Number.isSafeInteger(id)));
  assert.ok(rows.every(({ score }, i) => i === 0 || score <= rows[i - 1].score));
}

const extra = Array.from({ length: 12 }, () => randomUUID());
await Promise.all(extra.map(async (run) => {
  for (let round = 0; round < answers.length; round++) assert.equal((await submit(run, round, 0)).status, 200);
}));
const lastRun = await (await standings(extra.at(-1))).json();
assert.equal(lastRun.total, lowRank.total + extra.length);
assert.ok(lastRun.pages > 1);
const jump = await (await standings(extra.at(-1), lastRun.mine.page)).json();
assert.ok(jump.rows.some(({ id }) => id === lastRun.mine.id));

console.log('Paired preview routes, symmetric scoring, locked retries, ties, and standings pagination passed');

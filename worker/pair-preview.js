import { PAIR_PREVIEW_ROUNDS } from './pair-preview-data.js';

export const PAIR_PREVIEW = { day: 22, paired: true };
const PUZZLE = '2026-12-01-paired';
const API = '/api/pair-preview';
const MAX_GUESS = 999999999999999;
const ROUND_POINTS = 100;
const ROUND_COUNT = PAIR_PREVIEW_ROUNDS.length;
const PAGE_SIZE = 12;
const RUN_ID = /^[a-f0-9]{8}-[a-f0-9]{4}-4[a-f0-9]{3}-[89ab][a-f0-9]{3}-[a-f0-9]{12}$/i;

const json = (value, status = 200) => Response.json(value, {
  status,
  headers: { 'cache-control': 'no-store', 'x-robots-tag': 'noindex, nofollow' },
});
const error = (message, status = 400) => json({ error: message }, status);

export const isPairPreview = (path) => /^\/preview\/paired\/?$/.test(path);
export const isPairPreviewApi = (path) => path.startsWith(API + '/');

function scoreFor(guess, answer) {
  const closeness = Math.max(0, answer - Math.abs(guess - answer));
  return Math.round(ROUND_POINTS * closeness / answer);
}

function getPuzzle() {
  return json({
    rounds: PAIR_PREVIEW_ROUNDS.map(({ clues }) => ({
      clues: clues.map(({ question, unit }) => ({ question, unit })),
    })),
    maxScore: ROUND_COUNT * ROUND_POINTS,
  });
}

async function postGuess(request, db) {
  let body;
  try { body = await request.json(); } catch { return error('Invalid JSON.'); }
  const { runId, round, guess } = body || {};
  if (typeof runId !== 'string' || !RUN_ID.test(runId)) return error('Invalid run.');
  if (!Number.isInteger(round) || round < 0 || round >= ROUND_COUNT) return error('Invalid round.');
  if (!Number.isSafeInteger(guess) || guess < 0 || guess > MAX_GUESS) return error('Enter a whole number.');
  const { answer, clues } = PAIR_PREVIEW_ROUNDS[round];
  const points = scoreFor(guess, answer);
  const saved = round === 0
    ? await db.prepare(`
        INSERT INTO pair_preview_runs (puzzle, run_id, guesses, rounds, score)
        VALUES (?, ?, json_array(?), 1, ?)
        ON CONFLICT (puzzle, run_id) DO NOTHING
        RETURNING id
      `).bind(PUZZLE, runId, guess, points).first()
    : await db.prepare(`
        UPDATE pair_preview_runs
        SET guesses = json_insert(guesses, '$[#]', ?), rounds = rounds + 1,
            score = score + ?, finished_at = ?
        WHERE puzzle = ? AND run_id = ? AND rounds = ?
        RETURNING id
      `).bind(guess, points, round === ROUND_COUNT - 1 ? Date.now() : null, PUZZLE, runId, round).first();

  if (!saved) {
    const existing = await db.prepare('SELECT guesses FROM pair_preview_runs WHERE puzzle = ? AND run_id = ?')
      .bind(PUZZLE, runId).first();
    if (!existing || JSON.parse(existing.guesses)[round] !== guess) {
      return error('This guess is locked or the round is out of order.', 409);
    }
  }
  return json({ answer, points, distance: Math.abs(guess - answer), clues });
}

async function getStandings(url, db) {
  const runId = url.searchParams.get('run');
  const page = Number(url.searchParams.get('page') ?? 1);
  const offset = (page - 1) * PAGE_SIZE;
  if (typeof runId !== 'string' || !RUN_ID.test(runId)) return error('Invalid run.');
  if (offset < 0 || !Number.isSafeInteger(page) || !Number.isSafeInteger(offset)) return error('Invalid page.');
  const ranked = `WITH finishers AS (
    SELECT id, run_id, score, RANK() OVER (ORDER BY score DESC) AS place,
           ROW_NUMBER() OVER (ORDER BY score DESC, finished_at, id) AS position,
           COUNT(*) OVER () AS total
    FROM pair_preview_runs WHERE puzzle = ? AND finished_at IS NOT NULL
  )`;
  const [{ results: [mine] }, { results: rows }] = await db.batch([
    db.prepare(`${ranked} SELECT id, score, place, position, total FROM finishers WHERE run_id = ?`).bind(PUZZLE, runId),
    db.prepare(`${ranked} SELECT id, score, place FROM finishers ORDER BY position LIMIT ? OFFSET ?`).bind(PUZZLE, PAGE_SIZE, offset),
  ]);
  if (!mine) return error('Finish the preview to see the standings.', 404);
  return json({
    mine: { id: mine.id, score: mine.score, place: mine.place, page: Math.ceil(mine.position / PAGE_SIZE) },
    total: mine.total,
    pages: Math.ceil(mine.total / PAGE_SIZE),
    page,
    rows,
  });
}

export async function handlePairPreviewApi(request, env, url) {
  try {
    if (url.pathname === API + '/puzzle' && request.method === 'GET') return getPuzzle();
    if (url.pathname === API + '/guess' && request.method === 'POST') return await postGuess(request, env.DB);
    if (url.pathname === API + '/standings' && request.method === 'GET') return await getStandings(url, env.DB);
    return error('Not found.', 404);
  } catch (cause) {
    console.error('Paired preview request failed', cause);
    return error('The preview service is temporarily unavailable.', 503);
  }
}

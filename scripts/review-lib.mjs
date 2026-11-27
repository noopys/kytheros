// Shared helpers for scripts/reflow-bank.mjs and scripts/rejection-stats.mjs.
// Reads review votes from the live /api/review (key from env SOURCES_KEY or wrangler.jsonc; never printed) or from a JSON file,
// and records each review batch in review-batches/<YYYY-MM-DD>.json + taste-log.md (one raw log line per rejection / rating / comment).
import { readFile, writeFile, mkdir, readdir } from 'node:fs/promises';
import { existsSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

export const root = join(dirname(fileURLToPath(import.meta.url)), '..');
export const BATCH_DIR = join(root, 'review-batches');
export const TASTE = join(root, 'taste-log.md'); // raw log; the short distilled rules live in taste-rules.md
export const LOG_MARK = '<!-- REJECTION-LOG-APPEND-BELOW -->';

export async function loadKey() {
  if (process.env.SOURCES_KEY) return process.env.SOURCES_KEY;
  const t = await readFile(join(root, 'wrangler.jsonc'), 'utf8');
  const m = t.match(/"SOURCES_KEY"\s*:\s*"([^"]+)"/);
  if (!m) throw new Error('SOURCES_KEY not found (set env SOURCES_KEY or keep it in wrangler.jsonc)');
  return m[1];
}

/** {items:[...]} from --votes <file> or the live API. Errors never include the key. */
export async function loadReview({ votesFile, base = 'https://kytheros.app' } = {}) {
  if (votesFile) return JSON.parse(await readFile(votesFile, 'utf8'));
  const key = await loadKey();
  const r = await fetch(base.replace(/\/$/, '') + '/api/review', { headers: { 'x-dash-key': key } });
  if (!r.ok) throw new Error(`GET /api/review failed: HTTP ${r.status}`);
  return r.json();
}

/** America/Denver date (YYYY-MM-DD) for a ms timestamp; the batch day. */
export const mtDate = (ms) => new Intl.DateTimeFormat('en-CA', { timeZone: 'America/Denver', year: 'numeric', month: '2-digit', day: '2-digit' }).format(new Date(ms));

const clean = (s) => String(s ?? '').replace(/\s+/g, ' ').trim();

/** Log type for a vote: REJECT, LOVE (4-5 stars), OK (3), LOW (1-2), APPROVED (unrated). Only items worth logging return a type. */
export function logType(r) {
  if (r.vote === 'no') return 'REJECT';
  if (r.vote === 'unvoted') return 'UNVOTED';
  if (r.vote !== 'yes') return null;
  if (r.stars >= 4) return 'LOVE ' + r.stars + '★';
  if (r.stars === 3) return r.reason ? 'OK 3★' : null;
  if (r.stars >= 1) return 'LOW ' + r.stars + '★';
  return r.reason ? 'APPROVED' : null;
}

/** Record voted items: one JSON file per vote date, merged by qid+question; add new log lines to taste-log.md
 *  (rejections, 4-5 star "liked" patterns, 1-2 star softer signals, and any comment). */
export async function recordBatch(items, { quiet = false, unvoted = [] } = {}) {
  await mkdir(BATCH_DIR, { recursive: true });
  const voted = items.filter(i => i.vote && i.day != null);
  const when = Date.now(); // unvoted items are recorded under today's batch (the day the batch was closed)
  const byDate = new Map();
  for (const i of voted) {
    const d = mtDate(i.updated_at || Date.now());
    if (!byDate.has(d)) byDate.set(d, []);
    byDate.get(d).push({ qid: i.qid, day: i.day, n: i.n, question: i.question, answer: i.answer, unit: i.unit, vote: i.vote, stars: i.stars || null, reason: i.reason || '', updated_at: i.updated_at || null });
  }
  for (const i of unvoted) {
    const d = mtDate(when);
    if (!byDate.has(d)) byDate.set(d, []);
    byDate.get(d).push({ qid: i.qid, day: i.day, n: i.n, question: i.question, answer: i.answer, unit: i.unit, vote: 'unvoted', stars: null, reason: '', updated_at: when });
  }
  let added = 0, touched = false;
  let taste = existsSync(TASTE) ? await readFile(TASTE, 'utf8') : '';
  if (!taste.includes(LOG_MARK)) taste += `\n${LOG_MARK}\n`;
  const lines = [];
  for (const [d, rows] of [...byDate].sort()) {
    const f = join(BATCH_DIR, `${d}.json`);
    const old = existsSync(f) ? JSON.parse(await readFile(f, 'utf8')) : [];
    const key = (r) => r.qid + '|' + r.question;
    const m = new Map(old.map(r => [key(r), r]));
    for (const r of rows) m.set(key(r), r);
    await writeFile(f, JSON.stringify([...m.values()], null, 2) + '\n');
    for (const r of rows) {
      const type = logType(r); if (!type) continue;
      const line = `- ${d} | ${type} | ${clean(r.question)} (${r.answer}${r.unit ? ' ' + r.unit : ''}) | ${r.vote === 'unvoted' ? '(unvoted: rejected by default, not a taste signal)' : clean(r.reason) || '(no comment)'}`;
      const tl = taste.split('\n');
      const at = tl.findIndex(l => l.includes(`| ${clean(r.question)} (`) && l.split(' | ')[1]?.startsWith(type.split(' ')[0]));
      if (at >= 0) { if (tl[at].split(' | ')[0].slice(2) === d && tl[at] !== line) { tl[at] = line; taste = tl.join('\n'); touched = true; } continue; }
      lines.push(line); added++;
    }
  }
  if (lines.length) taste = taste.replace(LOG_MARK, LOG_MARK + '\n' + lines.join('\n'));
  if (lines.length || touched) await writeFile(TASTE, taste);
  if (!quiet) console.log(`Recorded ${voted.length} votes in review-batches/ (${byDate.size} batch day(s)); ${added} new line(s) added to taste-log.md`);
  return { votes: voted.length, added };
}

/** All recorded + live votes, deduped by qid+question, grouped by vote date. */
export async function allVotes(live) {
  const m = new Map();
  if (existsSync(BATCH_DIR)) {
    for (const f of (await readdir(BATCH_DIR)).filter(x => /^\d{4}-\d{2}-\d{2}\.json$/.test(x)).sort()) {
      for (const r of JSON.parse(await readFile(join(BATCH_DIR, f), 'utf8'))) m.set(r.qid + '|' + r.question, { ...r, batch: f.slice(0, 10) });
    }
  }
  for (const i of live?.items || []) {
    if (!i.vote || i.day == null) continue;
    m.set(i.qid + '|' + i.question, { qid: i.qid, day: i.day, question: i.question, vote: i.vote, stars: i.stars || null, reason: i.reason || '', updated_at: i.updated_at, batch: mtDate(i.updated_at || Date.now()) });
  }
  return [...m.values()];
}

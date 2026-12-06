// Backfills question_tiers from finished plays (scores.guesses) for puzzles >= V3_START_DAY, using tierFor (same tiers on v2 and v3).
// Idempotent (INSERT OR IGNORE on the (day, q, player) key, so live /api/guess rows are never overwritten).
//   node scripts/backfill-question-tiers.mjs [--remote|--local] [--dry]        (default: --local; needs migration 0020 applied)
// Reads scores through wrangler d1; never prints player ids.
import fs from 'node:fs';
import { execFileSync } from 'node:child_process';
import { tierFor, puzzleNumber, V3_START_DAY, QUESTIONS_PER_DAY } from '../src/core.js';

const PLAYER_RE = /^[A-Za-z0-9-]{16,64}$/;
/** INSERT statements (strings) for one day's finished plays. Skips rows with a malformed player id or guesses. */
export function backfillSql(day, answers, rows) {
  const out = [];
  for (const r of rows) {
    if (!PLAYER_RE.test(String(r.player_id))) continue;
    let g; try { g = JSON.parse(r.guesses); } catch { continue; }
    if (!Array.isArray(g) || g.length !== QUESTIONS_PER_DAY || !g.every((x) => Number.isSafeInteger(x) && x >= 0)) continue;
    g.forEach((guess, q) => out.push(`INSERT OR IGNORE INTO question_tiers (day, q, player_id, tier, created_at) VALUES (${day}, ${q}, '${r.player_id}', '${tierFor(guess, answers[q])}', ${Number(r.created_at) || 0})`));
  }
  return out;
}

if (import.meta.url === `file://${process.argv[1]}`) {
  const WR = process.env.WR || '/tmp/wr/node_modules/.bin/wrangler';
  const where = process.argv.includes('--remote') ? '--remote' : '--local', dry = process.argv.includes('--dry');
  const DAYS = JSON.parse(fs.readFileSync(new URL('../worker/questions.json', import.meta.url), 'utf8'));
  const last = puzzleNumber(new Date());
  const d1 = (args) => JSON.parse(execFileSync(WR, ['d1', 'execute', 'kytheros', where, '--json', ...args], { encoding: 'utf8', maxBuffer: 1 << 28 }));
  for (let day = V3_START_DAY; day <= last; day++) {
    const answers = DAYS[(day - 1) % DAYS.length].map((q) => q.a);
    const rows = d1(['--command', `SELECT player_id, guesses, created_at FROM scores WHERE day = ${day}`])[0].results || [];
    const sql = backfillSql(day, answers, rows);
    if (!dry && sql.length) { const f = `/tmp/qt-backfill-${day}.sql`; fs.writeFileSync(f, sql.join(';\n') + ';\n'); execFileSync(WR, ['d1', 'execute', 'kytheros', where, '--file', f], { encoding: 'utf8', maxBuffer: 1 << 28 }); fs.unlinkSync(f); }   // --file prints progress, not JSON
    const per = d1(['--command', `SELECT q, COUNT(*) AS n FROM question_tiers WHERE day = ${day} GROUP BY q ORDER BY q`])[0].results || [];
    console.log(`day ${day}: ${rows.length} finished plays -> ${sql.length} rows${dry ? ' (dry run, not written)' : ''}; question_tiers now n per q: ${per.map((r) => `Q${r.q + 1}=${r.n}`).join(' ') || 'none'}`);
  }
}

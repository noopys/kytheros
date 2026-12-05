// Prints SQL that re-scores every saved daily score and archive play under scoring v2 (ranked tiers), from the stored
// guesses. Idempotent (only rows with scoring_version < 2). Needs migrations/0019_scoring_v2.sql applied first.
//   npm run build (writes worker/questions.json) && node scripts/rescore-v2.mjs > /tmp/rescore-v2.sql
//   npx wrangler d1 execute kytheros --remote --file /tmp/rescore-v2.sql
// The Worker also does this lazily per day (worker/rescore.js), so this is only to backfill old days in one go.
import fs from 'node:fs';
import { rescoreSql } from '../worker/rescore.js';
import { puzzleNumber } from '../src/core.js';
const DAYS = JSON.parse(fs.readFileSync(new URL('../worker/questions.json', import.meta.url), 'utf8'));
const last = puzzleNumber(new Date());
for (let day = 1; day <= last; day++) for (const sql of rescoreSql(day, DAYS[(day - 1) % DAYS.length].map((q) => q.a))) console.log(sql + ';');

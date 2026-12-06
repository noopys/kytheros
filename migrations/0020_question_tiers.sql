-- Per-question tier of each player's first daily guess (added 2026-12-06): feeds "HOW PLAYERS DID" on the answer card.
-- One row per (puzzle, question, player); INSERT OR IGNORE keeps the first guess. player_id is the same anonymous id as scores.player_id.
-- Purely additive. Backfilled for #27+ from scores.guesses by scripts/backfill-question-tiers.mjs.
CREATE TABLE IF NOT EXISTS question_tiers (
  day        INTEGER NOT NULL,   -- puzzle number
  q          INTEGER NOT NULL,   -- question index 0-5
  player_id  TEXT    NOT NULL,
  tier       TEXT    NOT NULL,   -- diamond | platinum | gold | silver | bronze | bust (src/core.js tierFor)
  created_at INTEGER NOT NULL,
  PRIMARY KEY (day, q, player_id)
) WITHOUT ROWID;

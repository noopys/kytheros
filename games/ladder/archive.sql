-- Add-only migration for existing Ladder databases. Apply before uploading worker.mjs.
CREATE TABLE IF NOT EXISTS archive_unlocks (
  player TEXT PRIMARY KEY NOT NULL,
  unlocked_at INTEGER NOT NULL
) WITHOUT ROWID;
CREATE TABLE IF NOT EXISTS archive_runs (
  player TEXT NOT NULL,
  day INTEGER NOT NULL,
  version INTEGER NOT NULL DEFAULT 0,
  status TEXT NOT NULL CHECK (status IN ('playing','bust','complete','stopped')),
  steps TEXT NOT NULL DEFAULT '[]',
  failure TEXT,
  score INTEGER NOT NULL DEFAULT 0,
  finished_at INTEGER,
  PRIMARY KEY (player,day)
) WITHOUT ROWID;

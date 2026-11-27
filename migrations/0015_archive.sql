-- Share-to-unlock archive (added 2026-11-26). Purely additive: no existing table is dropped or rebuilt.
-- shares.uid / creator_hash: the sharer's first-party uid cookie and visitor hash at link creation (for self-click exclusion and unlock lookup).
-- archive_unlocks: one row per uid that unlocked the archive (permanent). toast_seen_at = when the "Archive unlocked" toast was shown.
-- archive_plays: archive games, kept OUT of scores so they never reach rankings, player counts, /players or share stats.
ALTER TABLE shares ADD COLUMN uid TEXT;
ALTER TABLE shares ADD COLUMN creator_hash TEXT;
CREATE INDEX IF NOT EXISTS idx_shares_uid ON shares (uid);
CREATE TABLE IF NOT EXISTS archive_unlocks (
  uid          TEXT PRIMARY KEY,
  unlocked_at  INTEGER NOT NULL,
  by_code      TEXT,
  by_uid       TEXT,
  by_player_id TEXT,
  toast_seen_at INTEGER
);
CREATE TABLE IF NOT EXISTS archive_plays (
  id         INTEGER PRIMARY KEY AUTOINCREMENT,
  day        INTEGER NOT NULL,
  uid        TEXT    NOT NULL,
  player_id  TEXT,
  score      INTEGER NOT NULL,
  points     TEXT,
  guesses    TEXT,
  created_at INTEGER NOT NULL,
  UNIQUE (day, uid)
);
CREATE INDEX IF NOT EXISTS idx_archive_plays_uid ON archive_plays (uid);

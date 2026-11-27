-- Short unique result links. Codes are 6 characters from
-- 23456789ABCDEFGHJKMNPQRSTUVWXYZ (no 0, O, 1, I, or L).
-- Click and player counts are only for the private /api/sources report;
-- they must never appear in the game UI.

CREATE TABLE IF NOT EXISTS shares (
  code       TEXT    PRIMARY KEY,
  created_at INTEGER NOT NULL,
  player_id  TEXT    NOT NULL,
  day        INTEGER NOT NULL,
  score      INTEGER
);
CREATE UNIQUE INDEX IF NOT EXISTS idx_shares_player_day ON shares (player_id, day);
CREATE INDEX IF NOT EXISTS idx_shares_day ON shares (day);

CREATE TABLE IF NOT EXISTS share_clicks (
  id           INTEGER PRIMARY KEY AUTOINCREMENT,
  code         TEXT    NOT NULL,
  ts           INTEGER NOT NULL,
  day          INTEGER,
  referrer     TEXT,
  visitor_hash TEXT
);
CREATE INDEX IF NOT EXISTS idx_share_clicks_code_day ON share_clicks (code, day);

ALTER TABLE scores ADD COLUMN share_code TEXT;
CREATE INDEX IF NOT EXISTS idx_scores_share_code ON scores (share_code);

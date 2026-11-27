-- Kytheros leaderboard: one row per player per daily puzzle.
CREATE TABLE IF NOT EXISTS scores (
  day        INTEGER NOT NULL,          -- puzzle number (Kytheros #N)
  player_id  TEXT    NOT NULL,          -- random anonymous id from localStorage
  score      INTEGER NOT NULL,          -- total points, 0-600 (higher is better)
  points     TEXT    NOT NULL,          -- JSON array of per-question points
  guesses    TEXT    NOT NULL,          -- JSON array of guesses
  source     TEXT,                      -- first-touch ?ref= / utm_source
  referrer   TEXT,                      -- document.referrer origin+path
  created_at INTEGER NOT NULL,
  PRIMARY KEY (day, player_id)
);
CREATE INDEX IF NOT EXISTS idx_scores_day_score ON scores (day, score);
CREATE INDEX IF NOT EXISTS idx_scores_source_day ON scores (source, day);
-- /r/<channel> click log. visitor_hash = SHA-256(secret|ip|ua); raw IPs are never stored.
CREATE TABLE IF NOT EXISTS clicks (
  id           INTEGER PRIMARY KEY AUTOINCREMENT,
  channel      TEXT    NOT NULL,
  ts           INTEGER NOT NULL,
  day          INTEGER,
  referrer     TEXT,
  visitor_hash TEXT
);
CREATE INDEX IF NOT EXISTS idx_clicks_channel_day ON clicks (channel, day);

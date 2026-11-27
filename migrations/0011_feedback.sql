-- Player feedback (added 2026-11-22): messages from the in-game Leave feedback form.
-- emailed_at is set by a private admin endpoint once a routine has forwarded the row.
CREATE TABLE IF NOT EXISTS feedback (
  id           INTEGER PRIMARY KEY AUTOINCREMENT,
  created_at   INTEGER NOT NULL,
  message      TEXT    NOT NULL,
  email        TEXT,
  page         TEXT,
  visitor_hash TEXT,
  player_id    TEXT,
  emailed_at   INTEGER
);
CREATE INDEX IF NOT EXISTS idx_feedback_emailed ON feedback (emailed_at, id);
CREATE INDEX IF NOT EXISTS idx_feedback_visitor ON feedback (visitor_hash, created_at);

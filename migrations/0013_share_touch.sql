-- Count every share-link play (added 2026-11-24). Additive only; no backfill.
-- scores.click_share_code: the share code this player last clicked (/s/<code>) within ~24h before finishing, even if their
--   first-touch `source` is something else (returning players). First-touch source/share_code are unchanged. Own codes are ignored.
-- share_clicks.uid: the first-party uid cookie of the clicker (no IP), so clicks can be joined to finishes (scores.uid).
-- share_presses: one row per Share tap with its outcome (copied / shared / manual / failed). No player id, no IP.
ALTER TABLE scores ADD COLUMN click_share_code TEXT;
CREATE INDEX IF NOT EXISTS idx_scores_click_share_code ON scores (click_share_code);
ALTER TABLE share_clicks ADD COLUMN uid TEXT;
CREATE INDEX IF NOT EXISTS idx_share_clicks_uid ON share_clicks (uid);
CREATE TABLE IF NOT EXISTS share_presses (
  id      INTEGER PRIMARY KEY AUTOINCREMENT,
  ts      INTEGER NOT NULL,
  day     INTEGER NOT NULL,
  code    TEXT,
  outcome TEXT    NOT NULL
);
CREATE INDEX IF NOT EXISTS idx_share_presses_day ON share_presses (day);

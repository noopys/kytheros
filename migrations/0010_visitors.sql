-- First-party uid cookie (added 2026-11-21): a stable random label so a browser can be
-- recognized across days if localStorage is cleared. No PII.
-- visitors: one row per cookie. last_seen is updated at most once per Pacific day.
-- visitor_players: every localStorage player_id seen with that cookie (so old score
-- rows without uid can still be joined). scores.uid is nullable and set on new finishes.

CREATE TABLE IF NOT EXISTS visitors (
  uid        TEXT    PRIMARY KEY,
  first_seen INTEGER NOT NULL,
  last_seen  INTEGER NOT NULL,
  first_day  TEXT    NOT NULL
);
CREATE INDEX IF NOT EXISTS idx_visitors_last_seen ON visitors (last_seen);

CREATE TABLE IF NOT EXISTS visitor_players (
  uid        TEXT    NOT NULL,
  player_id  TEXT    NOT NULL,
  first_seen INTEGER NOT NULL,
  PRIMARY KEY (uid, player_id)
);
CREATE INDEX IF NOT EXISTS idx_visitor_players_player ON visitor_players (player_id);

ALTER TABLE scores ADD COLUMN uid TEXT;
CREATE INDEX IF NOT EXISTS idx_scores_uid ON scores (uid);

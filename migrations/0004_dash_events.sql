-- Daily Dash funnel (added 2026-11-20): sign impressions, sign clicks, enroll dialog opens, submits, successful enrollments.
-- One row per event; capped per player per Pacific day per event by the Worker. Private stats only (admin page, /api/sources).
CREATE TABLE IF NOT EXISTS dash_events (
  id         INTEGER PRIMARY KEY AUTOINCREMENT,
  ts         INTEGER NOT NULL,
  date       TEXT    NOT NULL,
  player_id  TEXT    NOT NULL,
  event      TEXT    NOT NULL,
  src        TEXT
);
CREATE INDEX IF NOT EXISTS idx_dash_events_date_event ON dash_events (date, event);
CREATE INDEX IF NOT EXISTS idx_dash_events_player ON dash_events (player_id, date, event);

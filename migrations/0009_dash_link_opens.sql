-- Daily Dash personal-link click-through (added 2026-11-21). One row per enrollment per PT day: first open time + total opens.
-- Logged by GET /api/dash/me (the /d/<token> page calls it on load; link-preview bots don't run JS, so they don't count).
CREATE TABLE IF NOT EXISTS dash_link_opens (
  date      TEXT    NOT NULL,   -- PT date (YYYY-MM-DD), matches dash_questions.date
  phone     TEXT    NOT NULL,   -- enrollment phone (E.164)
  first_at  INTEGER NOT NULL,
  last_at   INTEGER NOT NULL,
  opens     INTEGER NOT NULL DEFAULT 1,
  PRIMARY KEY (date, phone)
);

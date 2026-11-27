-- Daily Dash (added 2026-11-20). Opt-in SMS race: one hard question a day, first correct enrolled phone wins.
-- Phones are stored E.164 (+1XXXXXXXXXX). They are never shown publicly or shared; only the admin page lists them.
CREATE TABLE IF NOT EXISTS dash_enrollments (
  phone        TEXT    PRIMARY KEY,          -- E.164 US, e.g. +12025550100
  name         TEXT    NOT NULL,             -- display name, shown publicly only if they win
  status       TEXT    NOT NULL DEFAULT 'active', -- active | stopped
  opted_in_at  INTEGER NOT NULL,             -- ms, latest opt-in
  consent_text TEXT    NOT NULL,             -- exact disclosure shown at opt-in
  stopped_at   INTEGER,
  updated_at   INTEGER NOT NULL,
  visitor_hash TEXT                          -- SHA-256(secret|ip|ua), for abuse limits; no raw IP
);
CREATE INDEX IF NOT EXISTS idx_dash_enr_status ON dash_enrollments (status);
CREATE INDEX IF NOT EXISTS idx_dash_enr_visitor ON dash_enrollments (visitor_hash, opted_in_at);

-- One row per question. date = the Pacific calendar day it runs (YYYY-MM-DD); NULL = queued draft.
CREATE TABLE IF NOT EXISTS dash_questions (
  id          INTEGER PRIMARY KEY AUTOINCREMENT,
  date        TEXT    UNIQUE,
  question    TEXT    NOT NULL,
  unit        TEXT    NOT NULL DEFAULT '',
  answer      INTEGER NOT NULL,
  source      TEXT    NOT NULL DEFAULT '',
  note        TEXT    NOT NULL DEFAULT '',
  created_at  INTEGER NOT NULL,
  updated_at  INTEGER NOT NULL,
  release_at  INTEGER,                       -- planned auto-send time (cron, Twilio only)
  released_at INTEGER,                       -- question visible on /dash from this moment
  sent_at     INTEGER,                       -- Twilio blast finished (NULL while texts are manual)
  sent_count  INTEGER
);

-- One attempt per phone and per device per dash.
CREATE TABLE IF NOT EXISTS dash_attempts (
  id          INTEGER PRIMARY KEY AUTOINCREMENT,
  dash_id     INTEGER NOT NULL,
  phone       TEXT    NOT NULL,
  device_id   TEXT    NOT NULL,
  answer      INTEGER NOT NULL,
  correct     INTEGER NOT NULL,
  ts          INTEGER NOT NULL,
  UNIQUE (dash_id, phone),
  UNIQUE (dash_id, device_id)
);

-- The PRIMARY KEY on dash_id makes "first correct answer wins" race-safe: only one INSERT can succeed.
CREATE TABLE IF NOT EXISTS dash_winners (
  dash_id    INTEGER PRIMARY KEY,
  phone      TEXT    NOT NULL,
  name       TEXT    NOT NULL,
  answer     INTEGER NOT NULL,
  won_at     INTEGER NOT NULL,
  elapsed_ms INTEGER NOT NULL
);

-- Seed: first Dash question, queued (not released, no date). Verified 2026-11-20; valid Nov 20 2026 - Jun 13 2027.
INSERT INTO dash_questions (question, unit, answer, source, note, created_at, updated_at)
SELECT 'The living-presidents club is down to five, and it''s not getting any younger. Add up their ages today, in years. What''s the total?',
  'years', 389, 'https://www.doadb.com/presidents.htm',
  'Trump 80 (b. Jun 14 1946), Clinton 80 (b. Aug 19 1946), G.W. Bush 80 (b. Jul 6 1946), Obama 65 (b. Aug 4 1961), Biden 84 (b. Nov 20 1942; turned 84 Nov 20 2026). 80+80+80+65+84 = 389. Also USA Today 2026-08-19 living-presidents list. Valid until Trump turns 81 on Jun 14 2027.',
  1795201200000, 1795201200000
WHERE NOT EXISTS (SELECT 1 FROM dash_questions WHERE answer = 389 AND unit = 'years');

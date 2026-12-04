-- Custom gloat animations (added 2026-12-03). Additive only.
-- One row per player who attached a gloat to their share link. Global cap of 20 rows (enforced in worker/gloat.js with an
-- atomic INSERT ... WHERE (SELECT COUNT(*) FROM gloats) < 20). text is the player's words (untrusted DATA, max 200 chars);
-- scene is the validated JSON scene the box-side builder made (src/gloat/scene.js), served only to a friend who lost.
CREATE TABLE IF NOT EXISTS gloats (
  id         TEXT    PRIMARY KEY,
  code       TEXT    NOT NULL UNIQUE,
  player_id  TEXT    NOT NULL UNIQUE,
  uid        TEXT,
  day        INTEGER NOT NULL,
  score      INTEGER NOT NULL,
  text       TEXT    NOT NULL,
  status     TEXT    NOT NULL DEFAULT 'queued',
  scene      TEXT,
  attempts   INTEGER NOT NULL DEFAULT 0,
  error      TEXT,
  shown      INTEGER NOT NULL DEFAULT 0,
  created_at INTEGER NOT NULL,
  updated_at INTEGER
);
CREATE UNIQUE INDEX IF NOT EXISTS idx_gloats_uid ON gloats (uid) WHERE uid IS NOT NULL;
CREATE INDEX IF NOT EXISTS idx_gloats_status ON gloats (status);
-- Kill switch: key 'enabled' = '0' hides the pop-up and refuses new gloats (no deploy needed). Missing row = on.
CREATE TABLE IF NOT EXISTS gloat_settings (
  k TEXT PRIMARY KEY,
  v TEXT NOT NULL
);

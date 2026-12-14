-- Apply before deploying share attribution. Additive, idempotent, no backfill.
-- Pending visits contain no recipient identity. Timestamps are Unix ms.
CREATE TABLE IF NOT EXISTS share_attribution (
  visit_hash TEXT PRIMARY KEY NOT NULL,
  share_code TEXT NOT NULL,
  opened_at INTEGER NOT NULL,
  recipient_player TEXT,
  recipient_day INTEGER,
  converted_at INTEGER,
  UNIQUE (recipient_player, recipient_day),
  CHECK (
    (converted_at IS NULL AND recipient_player IS NULL AND recipient_day IS NULL)
    OR (converted_at IS NOT NULL AND recipient_player IS NOT NULL AND recipient_day IS NOT NULL
        AND converted_at >= opened_at AND converted_at < opened_at + 86400000)
  )
) WITHOUT ROWID;
CREATE INDEX IF NOT EXISTS share_pending_expiry ON share_attribution(opened_at)
  WHERE converted_at IS NULL;
CREATE INDEX IF NOT EXISTS share_converted_expiry ON share_attribution(converted_at)
  WHERE converted_at IS NOT NULL;

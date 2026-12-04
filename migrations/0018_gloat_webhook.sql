-- Track whether the create-time webhook was delivered, so the 30-minute fallback sweep
-- only retries gloats whose push did not land. Additive; default 0 for existing rows.
ALTER TABLE gloats ADD COLUMN webhook_sent INTEGER NOT NULL DEFAULT 0;

-- Daily Dash friend invites (added 2026-11-21). An invited number is NOT enrolled: it never gets Dash texts.
-- It gets at most ONE invite text (sent_at is claimed before sending, never retried), only once Twilio is configured,
-- and becomes an active enrollment only when the friend replies YES. STOP marks it stopped (never texted again).
CREATE TABLE IF NOT EXISTS dash_invites (
  phone        TEXT    PRIMARY KEY,               -- E.164 US
  status       TEXT    NOT NULL DEFAULT 'invited', -- invited | joined | stopped
  inviter      TEXT,                              -- inviter's E.164 (an active enrollment)
  inviter_name TEXT,                              -- inviter's display name at invite time (used in the invite text)
  visitor_hash TEXT,                              -- SHA-256(secret|ip|ua) of the inviting visitor, for the 5/day limit
  invited_at   INTEGER NOT NULL,
  sent_at      INTEGER,                           -- the one invite text was attempted at this time
  joined_at    INTEGER,
  updated_at   INTEGER NOT NULL
);
CREATE INDEX IF NOT EXISTS idx_dash_inv_visitor ON dash_invites (visitor_hash, invited_at);
CREATE INDEX IF NOT EXISTS idx_dash_inv_pending ON dash_invites (status, sent_at, invited_at);

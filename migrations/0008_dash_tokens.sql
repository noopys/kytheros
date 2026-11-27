-- Daily Dash personal links (added 2026-11-21): each enrollment gets an unguessable token; kytheros.app/d/<token>
-- identifies the player on /dash (no phone typing). Tokens are minted on enroll and backfilled lazily by the admin page.
ALTER TABLE dash_enrollments ADD COLUMN token TEXT;
CREATE UNIQUE INDEX IF NOT EXISTS idx_dash_enr_token ON dash_enrollments (token);

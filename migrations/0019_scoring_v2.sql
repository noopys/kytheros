-- Scoring v2 (Dec 2026): ranked tiers, 100/80/50/20/0 per question, day out of 600 (src/core.js tierFor).
-- Existing rows keep scoring_version 1 (guess÷answer×100, 150 exact, /900) until worker/rescore.js re-scores them from
-- their stored guesses (lazily per day, or all at once with scripts/rescore-v2.mjs). Purely additive.
ALTER TABLE scores ADD COLUMN scoring_version INTEGER NOT NULL DEFAULT 1;
ALTER TABLE archive_plays ADD COLUMN scoring_version INTEGER NOT NULL DEFAULT 1;

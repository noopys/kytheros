-- Review v3 (2026-11-25): 1-5 star rating per question. Stars count as approval (vote 'yes'); `reason` doubles as the optional comment
-- on a rating or a rejection. Existing 'yes' rows keep stars NULL = approved but unrated.
ALTER TABLE question_reviews ADD COLUMN stars INTEGER;

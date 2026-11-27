-- Daily Dash accepted range + public explanation (added 2026-11-21). A guess is correct when
-- answer_min <= guess <= answer_max (both set), otherwise only when guess = answer. reveal is shown after answering.
ALTER TABLE dash_questions ADD COLUMN answer_min INTEGER;
ALTER TABLE dash_questions ADD COLUMN answer_max INTEGER;
ALTER TABLE dash_questions ADD COLUMN reveal TEXT NOT NULL DEFAULT '';

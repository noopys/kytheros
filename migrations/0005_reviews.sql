-- Question review (added 2026-11-20): private Yes/No marks on upcoming bank questions and queued Dash drafts.
-- qid: '<day>.<n>' (e.g. '12.3' = day 12 question 3, 1-based) or 'dash:<id>' (dash_questions draft id).
-- question/answer are snapshots taken when the vote was saved, so a later swap shows up as a changed question.
CREATE TABLE IF NOT EXISTS question_reviews (
  qid        TEXT PRIMARY KEY,
  question   TEXT,
  answer     TEXT,
  vote       TEXT,
  reason     TEXT,
  updated_at INTEGER
);

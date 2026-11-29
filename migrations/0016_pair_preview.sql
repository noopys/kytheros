CREATE TABLE pair_preview_runs (
    id INTEGER PRIMARY KEY,
    puzzle TEXT NOT NULL,
    run_id TEXT NOT NULL,
    guesses TEXT NOT NULL CHECK (json_valid(guesses)),
    rounds INTEGER NOT NULL CHECK (rounds > 0),
    score INTEGER NOT NULL CHECK (score >= 0),
    finished_at INTEGER,
    UNIQUE (puzzle, run_id)
);

CREATE INDEX pair_preview_standings
    ON pair_preview_runs (puzzle, score DESC, finished_at, id)
    WHERE finished_at IS NOT NULL;

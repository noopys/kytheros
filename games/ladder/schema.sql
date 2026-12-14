CREATE TABLE IF NOT EXISTS runs (
  player TEXT NOT NULL,
  day INTEGER NOT NULL,
  version INTEGER NOT NULL DEFAULT 0,
  status TEXT NOT NULL CHECK(status IN ('playing','bust','complete','stopped')),
  steps TEXT NOT NULL DEFAULT '[]',
  failure TEXT,
  score INTEGER NOT NULL DEFAULT 0,
  country TEXT,
  locality TEXT,
  locality_label TEXT,
  finished_at INTEGER,
  share_code TEXT UNIQUE,
  PRIMARY KEY (player, day)
) WITHOUT ROWID;
CREATE INDEX IF NOT EXISTS ladder_global_rank ON runs(day, score DESC, finished_at) WHERE finished_at IS NOT NULL;
CREATE INDEX IF NOT EXISTS ladder_local_rank ON runs(day, country, locality, score DESC) WHERE finished_at IS NOT NULL;

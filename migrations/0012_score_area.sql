-- Results-screen local rank (added 2026-11-24). scores.area is a short derived label such as 'LA area', 'Wyoming' or 'the UK',
-- computed from Cloudflare request.cf at /api/score time (see worker/area.js). No IPs or coordinates are stored. Nullable; no backfill.
ALTER TABLE scores ADD COLUMN area TEXT;
CREATE INDEX IF NOT EXISTS idx_scores_day_area_score ON scores (day, area, score);

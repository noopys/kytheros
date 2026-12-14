# Ladder

A daily descending-order game at https://ladder.kytheros.app/. One category opens at midnight Pacific. Each accepted answer is one rung. You may skip lower, but you cannot climb back up. An out-of-order or repeated valid answer ends the run; an unrecognized spelling does not. Use “end run” to bank a sequence when you are stuck.

## Source and operation

- `worker.mjs` is the Cloudflare Worker entry; `page.mjs` renders the game and share pages. `puzzles.mjs` is server-side and is never served as a static asset.
- D1 binding: `DB`. Apply `schema.sql` to the Ladder database before the first deploy. Use `START_DATE=2026-12-13` and `PUBLIC_ORIGIN=https://ladder.kytheros.app` for production. Do not change the start date or reorder published entries: previously played days and share links use these day numbers.
- Append future puzzle objects to the bank and deploy the Ladder Worker, not just the Kytheros Worker. Rollover does not silently repeat old questions. Check `GET /api/health` for today's day and total available days.
- Deploy the three ES modules together with Workers compatibility date 2026-12-13. You can also bundle `worker.mjs` with esbuild for a single ES module upload. Keep the D1 binding through every upload. The custom hostname belongs to the Ladder Worker.
- `node --test test-backend.mjs` runs routing, clocks, strict order, session, scores, city and global ranks, and share-link checks with actual SQLite behind a D1 adapter.
- For mobile Chromium integration, install `playwright-core` and point `CHROMIUM_BIN` at Chromium (or install `@sparticuz/chromium`), then run `node test-ui.mjs`. The test uses the real page and Worker, and writes only to an in-memory database.
- Results include aggregate run length and competition ranking for finished runs. City rank needs five eligible finishes. An anonymous browser cookie resumes a run; raw IP and GPS coordinates are not stored by the game.

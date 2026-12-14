# Ladder

A daily order game at https://ladder.kytheros.app/. One category opens at midnight Pacific. Each accepted answer is one rung. You can skip ahead in the day’s direction, but you cannot go back. An out-of-order or repeated valid answer ends the run; an unrecognized spelling does not. Use “end run” to bank a sequence when you are stuck.

## Source and operation

- `worker.mjs` is the Cloudflare Worker entry; `page.mjs` renders the game and share pages. `puzzles.mjs` is server-side and is never served as a static asset.
- D1 binding: `DB`. Apply `schema.sql` then `archive.sql` to the Ladder database before the first deploy; apply the add-only `archive.sql` before updating an older database. Use `START_DATE=2026-12-13` and `PUBLIC_ORIGIN=https://ladder.kytheros.app` for production. Do not change the start date or reorder published entries: previously played days and share links use these day numbers.
- Append future puzzle objects to the bank and deploy the Ladder Worker, not just the Kytheros Worker. Rollover does not silently repeat old questions. Check `GET /api/health` for today's day and total available days.
- Deploy the bundled Worker (or upload all of its source modules together) with Workers compatibility date 2026-12-13. You can also bundle `worker.mjs` with esbuild for a single ES module upload. Keep the D1 binding through every upload. The custom hostname belongs to the Ladder Worker.
- `node --test test-backend.mjs` runs routing, clocks, strict order, session, scores, city and global ranks, and share-link checks with actual SQLite behind a D1 adapter.
- For mobile Chromium integration, install `playwright-core` and point `CHROMIUM_BIN` at Chromium (or install `@sparticuz/chromium`), then run `node test-ui.mjs`. The test uses the real page and Worker, and writes only to an in-memory database. Run `node test-scenes.mjs` with the same setup for all 11 category directions and motion checks.
- Results include aggregate run length and competition ranking for finished runs. City rank needs five eligible finishes. Percentile is the share of finishers with a strictly lower score; it requires five finishers and unlocking through result copy or native share. Archive unlock is scoped to the game’s anonymous browser session. Past practice records are stored separately and never affect daily results. Raw IP and GPS coordinates are not stored by the game.

## Motion design

The art modules define original paper scenes, with an opening tableau and separate accepted-answer stops. Camera, foreground and contact cues move in layers, while focus and controls stay put. The server-confirmed run length drives the scene; on refresh, a played run restores its settled tableau rather than replaying it. Reduced motion uses the same tableaux and order with no camera travel. Add a matching motion entry (or an explicit fallback) when adding a new scene category.

Design references: [Kytheros contact and follow-through review](../../.agents/skills/kytheros-review-voxel-animation/SKILL.md), [Disney multiplane guide](https://www.waltdisney.org/sites/default/files/MultiplaneGuideCurriculumPacket_Final.pdf#page=4), [Pixar in a Box: animation and timing](https://www.khanacademy.org/pixar/animate), and [Apple motion guidance](https://developer.apple.com/design/human-interface-guidelines/motion). These inform staging and interactions only; Ladder does not use Kytheros’s voxel render style.

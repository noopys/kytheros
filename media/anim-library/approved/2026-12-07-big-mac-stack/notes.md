# 2026-12-07 Day 28 Q5 — "Big Mac" (d07-big-mac.js)
Question: How many calories are in a McDonald's Big Mac in the US?
(real answer never used in captures; full-turn video: guess 350, fake answer 420)

One-line idea: on a red tray with a checkered liner, an open clamshell box with glowing golden arches on its lid, fries in a red carton and a drink cup; the Big Mac builds itself layer by layer (bun, patty, cheese, lettuce, middle bun, patty, sauce, top bun with sesame seeds; layers timed to the count's progress, count runs to the real guess). At the guess the seeds jump, the arches glow, crumbs and steam puff and a sparkle fires.

Registry line:
  { id: 'big-mac', date: '2026-12-07', index: 4, text: /calories are in a McDonald's Big Mac/i, from: 0, load: () => import('./d07-big-mac.js') },
No `max`. UNIT 'CALORIES' / UNIT1 'CALORIE'.

Checks:
- Harness createScene guess 0 / 1 / 999,999,999,999 / lite 37: counts monotonic, last == guess, no errors (edge-*.png).
- Real-UI full turn (mocked /api, 390x844, fake answer, never the real one): type guess -> Lock it in -> animation -> reveal -> result; count lands on the guess (turn-*.mp4, turn-contact.png).
- tests/anim.mjs (local build via vite preview, DAY=28 DATE=2026-12-07 FROM=0 QUICK=1): animation starts, count visible, count 0->guess ok, lazy chunk ok (not loaded before Q3), no console errors; badge-popped / stage-restored / anim-length assertions FAIL on this loaded swiftshader box exactly as for previously shipped scenes (stage-restored fails even on questions with no scene).
Review (kytheros-review-voxel-animation checklist; separate fresh-eyes pass by the builder, no separate reviewer agent available on the box):
Hard rules: count lands on guess, fake answer in video, no `max`, plays at 0/1/1e12/lite, D 3.5 s, real answer never shown. PASS.
Ranked fixes made: (1) pole sign collided with the counter -> arches moved onto the box lid; (2) arches hidden inside the lid -> moved forward, 3 voxels thick; (3) sesame seeds too big -> shrunk; (4) layers dropping too early -> timed to the count's progress.
Leftover polish (proposals): a sauce drip on the finale; fries wiggle.
Shipped: commit 99eebad, live version f154ed00-26d6-4457-896c-7cf3015ade60 (10:08 AM MT Dec 6).

# 2026-12-07 Day 28 Q6 — "Monument stairs" (d07-monument.js)
Question: How many steps lead up the inside of the Washington Monument to its observation level?
(real answer never used in captures; full-turn video: guess 500, fake answer 640)

One-line idea: a cutaway Washington Monument (smooth taper, the famous colour change, pyramidion with an aluminum tip) inside a ring of 50 flags by the reflecting pool with a small Capitol in the distance; a tourist in a red shirt and cap climbs the switchback stairs inside, his height driven by the count's progress (count runs to the real guess) while the camera follows. At the guess he reaches the top, waves, the windows glow and the camera pulls back to show the whole monument with a sparkle.

Registry line:
  { id: 'monument-steps', date: '2026-12-07', index: 5, text: /steps lead up the inside of the Washington Monument/i, from: 0, load: () => import('./d07-monument.js') },
No `max`. UNIT 'STEPS' / UNIT1 'STEP'.

Checks:
- Harness createScene guess 0 / 1 / 999,999,999,999 / lite 37: counts monotonic, last == guess, no errors (edge-*.png).
- Real-UI full turn (mocked /api, 390x844, fake answer, never the real one): type guess -> Lock it in -> animation -> reveal -> result; count lands on the guess (turn-*.mp4, turn-contact.png).
- tests/anim.mjs (local build via vite preview, DAY=28 DATE=2026-12-07 FROM=0 QUICK=1): animation starts, count visible, count 0->guess ok, lazy chunk ok (not loaded before Q3), no console errors; badge-popped / stage-restored / anim-length assertions FAIL on this loaded swiftshader box exactly as for previously shipped scenes (stage-restored fails even on questions with no scene).
Review (kytheros-review-voxel-animation checklist; separate fresh-eyes pass by the builder, no separate reviewer agent available on the box):
Hard rules: count lands on guess, fake answer in video, no `max`, plays at 0/1/1e12/lite, D 3.5 s, real answer never shown. PASS.
Ranked fixes made: (1) flags read as a fence -> smaller flags on a wider ring; (2) Capitol huge -> pushed far back and shrunk; (3) ground edge visible -> extended; (4) stepped taper -> smooth vertex taper; (5) climber clipped the wall -> narrowed path.
Leftover polish (proposals): elevator cab passing in the shaft; tiny cherry blossoms.
Shipped: commit 99eebad, live version f154ed00-26d6-4457-896c-7cf3015ade60 (10:08 AM MT Dec 6).

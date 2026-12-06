# 2026-12-07 Day 28 Q4 — "Rubik's solve" (d07-rubiks.js)
Question: What is the fewest moves guaranteed to solve any scrambled Rubik's Cube, counting a half-turn as one move?
(real answer never used in captures; full-turn video: guess 12, fake answer 14)

One-line idea: a real 3x3 Rubik's Cube (black body, flush six-colour stickers) on a blue mat on a wooden desk beside a speedcube timer and a pencil cup; one real layer turn snaps per count step (capped at 20, count runs to the real guess), replayed from a scramble built as the inverse of those turns so the last turn always lands on a solved cube. At the guess the solved cube hops, spins a full turn, flashes and a sparkle fires.

Registry line:
  { id: 'rubiks', date: '2026-12-07', index: 3, text: /scrambled Rubik's Cube/i, from: 0, load: () => import('./d07-rubiks.js') },
No `max`. UNIT 'MOVES' / UNIT1 'MOVE'.

Checks:
- Harness createScene guess 0 / 1 / 999,999,999,999 / lite 37: counts monotonic, last == guess, no errors (edge-*.png).
- Real-UI full turn (mocked /api, 390x844, fake answer, never the real one): type guess -> Lock it in -> animation -> reveal -> result; count lands on the guess (turn-*.mp4, turn-contact.png).
- tests/anim.mjs (local build via vite preview, DAY=28 DATE=2026-12-07 FROM=0 QUICK=1): animation starts, count visible, count 0->guess ok, lazy chunk ok (not loaded before Q3), no console errors; badge-popped / stage-restored / anim-length assertions FAIL on this loaded swiftshader box exactly as for previously shipped scenes (stage-restored fails even on questions with no scene).
Review (kytheros-review-voxel-animation checklist; separate fresh-eyes pass by the builder, no separate reviewer agent available on the box):
Hard rules: count lands on guess, fake answer in video, no `max`, plays at 0/1/1e12/lite, D 3.5 s, real answer never shown. PASS.
Ranked fixes made: (1) stickers small with odd highlights -> 9-voxel cubies, flush stickers; (2) desk lamp read as a face -> replaced with a speedcube timer; (3) finale flash blew out colours -> emissive 0.1; (4) cube too small at phone size -> reframed.
Leftover polish (proposals): timer digits ticking; a faint shadow pulse on each snap.
Shipped: commit 99eebad, live version f154ed00-26d6-4457-896c-7cf3015ade60 (10:08 AM MT Dec 6).

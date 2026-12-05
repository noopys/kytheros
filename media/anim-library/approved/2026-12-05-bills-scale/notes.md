# 2026-12-05 Day 26 Q6 — "$1M in $100 bills" (d05-bills-scale.js)
Question: How many pounds does one million dollars weigh when it is all in $100 bills? (real answer 22 not used in any capture; video: guess 16, fake answer 28)

One-line idea: a cream dial scale (brass rim, tick-only dial, red needle) takes nine fixed bricks of $100 bills (pale green, Ben Franklin oval, mustard strap, paper layers on the edges) dropped in a pyramid one per ninth of the count; each landing kicks the pan, the needle sweeps with count/guess (full swing at the guess), loose Franklin bills flutter down the sides, then needle wobble, stack hop and green/gold sparkle burst.

Registry line (src/anim/index.js):
  { id: 'bills-scale', date: '2026-12-05', index: 5, text: /pounds does one million dollars weigh/i, from: 0, load: () => import('./d05-bills-scale.js') },
No `max`. D 3.5 s (count 0.3-2.35, finale 2.35-3.0, fade 3.22-3.5). UNIT 'LB', FORMAT k/M/B/T. Brick count is fixed at 9 (guess-independent); counter runs to the real guess. Nothing printed on the dial, so no number hints.

Checks:
- Edge harness createScene full+lite, guess 0,1,2,3,7,640,20310,1e6,1e9,1e15: last count == guess, monotonic, no NaN, D=3.5, no errors (all ok).
- Real-UI full turn video (mocked /api, 390x844): animation starts, count runs to the guess, result, next; 0 page errors.
- tests/anim.mjs (DAY=26 DATE=2026-12-05 QI=5 CHUNK=d05-bills-scale QUICK=1): animation starts, count visible, count 0->guess, chunk lazy, 0 console errors; badge/stage-restored/length assertions FAIL under this box's load (46+) exactly as documented for earlier scenes (swiftshader timing), the recorded video shows the normal result.
- Recognition (question hidden, phone size): stacks of green bundled cash with strap and portrait on a dial scale: PASS.

Review (fresh-eyes against kytheros-review-voxel-animation criteria; no separate reviewer available on the box, builder self-review on still/sheet/video):
1. Dial too busy (30 ticks, dollar glyph under hub) -> 19 ticks, glyph removed, longer needle. 2. Brick faces illegible (10x5) -> 14x6 with oval, hair, strap. 3. White square flash on the dial -> radial glow sprite. 4. Bills crossing the counter -> shorter flutter start. 5. Scene off-centre -> camera target. Hard rules: no breaks found.
Known polish: Franklin portrait is 5x4 voxels (reads as a face in an oval, not a likeness); loose bills occasionally graze the counter.

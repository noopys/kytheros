# 2026-12-08 (Day 29) Q4 — "President's yearly salary" (d08-president-salary.js)
Question: To the nearest thousand dollars, what is the US president's yearly salary? (real answer 400 never used in captures; full-turn video: guess 480, FAKE answer 520)

One-line idea: the Oval Office at night (gold curtains over moonlit windows, US flag + navy presidential flag, seal rug, Resolute desk); a silver-haired president in a navy suit signs his paycheck while bundles of cash thump down onto the desk in two piles; at the guess the last bundle lands, windows flare, he throws both arms up and confetti bursts. Fixed 12-bundle pile, so nothing hints at 400; counter runs to the real guess (k/M/B/T formatting for huge guesses).

Registry line (src/anim/index.js), no `max`:
  { id: 'president-salary', date: '2026-12-08', index: 3, text: /US president's yearly salary/i, from: 0, load: () => import('./d08-president-salary.js') },

Scene: D 3.5 s (count 0.3-2.5 s, finale 2.5-3.0, fade 3.22-3.5), UNIT 'THOUSAND $'. Bounded geometry independent of the guess. Imports only three, three/examples/jsm, ./voxel.js. No debug hooks. Chunk 15.1 kB.

Checks:
- Harness createScene at guess 0, 3, 480, 1e12 (counter 1T), lite: monotonic, last == guess, no errors (edge-cases.png).
- Real-UI full turn (mocked /api, 390x844, fake answer 520): empty card -> type 480 -> Stack It -> animation (125 frames at 30 fps incl. badge hold = 4.17 s) -> PLATINUM badge -> result -> next; counter lands on 480; 0 errors (turn-president-salary.mp4, turn-contact.png).
- tests/anim.mjs (BASE=local preview build, DAY=29 DATE=2026-12-08 QI=3 CHUNK=d08-president-salary): animation starts, count visible, count 0->guess monotonic, no console errors pass; badge-popped / stage-restored / anim-length assertions FAIL on the loaded swiftshader box exactly like the already-shipped d07-monument scene on the same box (baseline run), the recorded video shows the badge and restored stage.

Review (self-applied kytheros-review-voxel-animation criteria on rendered stills + video; no separate reviewer available): hard rules PASS (subject = Oval Office/president/cash read at phone size; no max; plays for 0/3/1e12/lite; real answer absent; fake answer in video). Fixed during review: scene too small -> zoom 1.15->1.38 and desk-centred camera; gold counter lost over cream wall -> navy top band + camera lowered; hair looked like a white cap and chair read as brown hair -> swept silver hair, dark navy chair; clown-like mouth/cheeks -> softened; ghostly green lamp halo -> reduced.
Known polish (proposals): flags could wave; guess-0 case is static by design.

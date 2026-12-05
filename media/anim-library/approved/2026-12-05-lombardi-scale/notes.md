# 2026-12-05 Day 26 Q2 — "Lombardi on the scale" (d05-lombardi.js)
Question: How many pounds does the Vince Lombardi Trophy, given to the Super Bowl winner, weigh? (real answer 7 not used; full-turn fake answer 12, guess 9)

One-line idea: a chrome-silver Vince Lombardi Trophy (tilted pointed football with raised laces, collar, tapering three-lobed pedestal) drops onto an old dial scale; the gold count climbs, the needle sweeps from zero in step (needle = count/guess, same end position for any guess so it hints nothing), platter sinks; at the guess the needle overshoots and wobbles, a glint runs along the ball and Super Bowl confetti rains in.

Registry line (src/anim/index.js):
  { id: 'lombardi-scale', date: '2026-12-05', index: 1, text: /Vince Lombardi Trophy/i, from: 0, load: () => import('./d05-lombardi.js') },
No `max`. D 3.5 s (count 0.3-2.35 s, finale 2.35-3.0, fade 3.22-3.5). UNIT 'LB', FORMAT in k/M/B/T. Confetti capped 80 (44 lite); counter runs to the real guess.

Checks:
- Recognition (question hidden, phone size): silver football on a flared pedestal = Lombardi Trophy; dial scale gives "pounds". PASS.
- Harness createScene at guess 0, 3, 9, 1e12 (counter 1T), lite: counts monotonic, last == guess, no errors (edge-cases.png).
- Real-UI full turn (mocked /api, 390x844, fake answer 12): empty card -> type 9 -> Stack It -> animation -> result -> next; 0 errors, count lands on 9 (turn-lombardi-scale.mp4, turn-contact.png).
- tests/anim.mjs (QUICK=1, DAY=26 DATE=2026-12-05 QI=1 CHUNK=d05-lombardi): animation starts, count visible, count 0->guess, chunk lazy, 0 console errors. Badge-popped / stage-restored / anim-length assertions FAIL on this loaded swiftshader box (anim length 0.00 s, badge none), as for previously shipped scenes; the recorded video shows the badge (75/100) and restored stage.

Review (fresh-eyes pass vs kytheros-review-voxel-animation criteria by the builder agent; no separate reviewer agent available on the box):
Hard rules: guess lands on count, fake answer 12 in video, no max, plays at 0/3/1e12, ~3.5 s. PASS.
Fixed during review: ball read as a grey egg (no laces, rounded ends) -> pointed profile, 0.5 rad tilt, dark seam + raised lace bars; trophy was too dull -> brighter chrome palette + env reflections; scene too small -> zoom 1.33; needle too chunky -> 1 voxel wide.
Known polish: dial ticks are jagged at voxel resolution; pedestal plaque is a plain dark band.

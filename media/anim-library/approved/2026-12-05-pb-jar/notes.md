# 2026-12-05 Day 26 Q3 — "Peanuts in a jar" (d05-pb-jar.js)
Question: How many peanuts does it take to make a 12-ounce jar of peanut butter? (real answer 540 not used in captures; full-turn fake answer 900, guess 380)

Idea: a glass jar with a red PEANUT BUTTER label under a steel grinder hopper; shelled and in-shell voxel peanuts fly in from the left and drop into the hopper (one per count step, capped at 34), a thick ribbon of peanut butter pours into the jar and the creamy level rises with count/guess (full exactly at the guess, nothing hints at the real number). At the guess the hopper swings away, the red lid spins down with a squash, jar hops, golden sparkle burst. Peanut pile + buttered toast on a wooden counter.

Registry line: { id: 'pb-jar', date: '2026-12-05', index: 2, text: /12-ounce jar of peanut butter/i, from: 0, load: () => import('./d05-pb-jar.js') },
No `max`. D 3.5 s (count 0.3-2.2, lid 2.4-2.7, fade 3.22-3.5). UNIT 'PEANUTS', FORMAT k/M/B/T.

Checks: edge harness (full + lite) guess 0,1,640,1e9,1e15: last count == guess, monotonic, no NaN, D 3.5, degrade+dispose OK. tests/anim.mjs QUICK: animation starts, count visible, chunk lazy, no console errors; timing/badge/stage assertions fail on this loaded (load avg ~26) swiftshader box the same as for other shipped scenes (measured anim length 0.00 s), video shows badge + restored stage. Real-UI full turn recorded (mocked /api, 390x844@3x), 0 errors.
Review (self, against kytheros-review-voxel-animation): recognition at phone size without text: jar + red label + peanuts + toast = PB. Fixes made: butter was pale/cream -> darkened to rich brown; label text garbled by arc mapping -> flat x mapping; peanuts too large/clipped -> scale 1.0, camera pulled back; removed stray knife stub. No hard-rule breaks.

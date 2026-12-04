# 2026-12-05 Day 26 Q4 — "Earths across the Sun" (d05-sun-earths.js)
Question: How many Earths could line up side by side across the width of the Sun? (real answer 109 not used in any capture; full-turn fake answer 140, guess 64, fact text replaced in the mock)

One-line idea: a big grinning voxel Sun in sunglasses (corona spikes, rosy cheeks, measuring bracket under it); little spinning blue/green voxel Earths drop onto a dotted diameter line one per count step, left to right, sized so the GUESS exactly spans the Sun (more Earths = tinier Earths, nothing hints at the real number). A tracking camera follows the frontier close-up so tiny Earths read, then pulls back at the guess to show the whole line; Sun pulses, Earths do a hop wave, sparkles pop.

Registry line (src/anim/index.js):
  { id: 'sun-earths', date: '2026-12-05', index: 3, text: /Earths could line up side by side across the width of the Sun/i, from: 0, load: () => import('./d05-sun-earths.js') },
No `max`. D 3.5 s (count 0.4-2.4 s, pull-back 2.35-3.2, fade 3.22-3.5). UNIT 'EARTHS', FORMAT in k/M/B/T. Chunk 8.9 kB (4.4 kB gz). Earth instances capped at 150 (90 lite); the counter runs to the real guess.

Checks:
- Recognition (phone size, question hidden): grinning sun with shades and corona, thin blue beaded line across it, bracket below. PASS.
- Harness createScene (full + lite) guesses 0,1,2,3,7,140,788,20310,1e6,1e9,1e15: last count == guess, monotonic, no NaN, D=3.5, no errors.
- Real-UI full turn (mocked /api, 390x844): type 64 -> Stack It -> animation -> result -> next, 0 console errors, stage restored (video recorded under heavy swiftshader load so it looks choppy; deterministic seek sheets are smooth).
- tests/anim.mjs (QUICK=1, DAY=26 QI=3): animation starts, count visible, count 0->72 monotone, chunk lazy, no console errors; timing/badge/stage-restored assertions FAIL on this loaded swiftshader box (anim length 0.00 s, badge none) identically to already-shipped scenes; video shows badge + restored stage.

Review (fresh-eyes pass on still, scene sheet, contact sheet; builder-run, no separate reviewer available on the box). Hard rules: guess lands on count, no max, no real-answer leak, recognisable, plays any guess: PASS.
1. First version zoomed so far the sun became a wall of giant blocks -> sun rebuilt on half-size voxel grid (finer grain), zoom peak cut 4.5 -> 3.0.
2. Earth looked like a noisy disco ball -> fewer cloud specks, bolder continents. 3. At large guesses the Earth line was too thin -> Earths drawn 1.5x pitch (beaded necklace) when < 3 units.
Known polish: at guesses >~100 the final pulled-back line is thin by design (that is the point: Earths are tiny).

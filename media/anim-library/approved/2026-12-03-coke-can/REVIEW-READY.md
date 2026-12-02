# Day 24 (2026-12-03) Q6 coke-can — REVIEW READY (builder: Game bot executor, not yet independently reviewed)
Question (index 5): "How many calories are in a 12-ounce can of Coca-Cola?" unit calories (real answer NOT used anywhere in the scene).
Idea: a red Coca-Cola can (white ribbon, COCA/COLA wordmark, silver top + pull tab) tips over a tall glass of ice on a red-and-white diner counter and pours; the cola level IS the count (fills to full exactly at the guess), embers rise off the drink, the can swings upright to its spot and a calorie flame pops over the glass.
Paths (all under /workspace/kytheros-anim-library/work/d03-coke-can-gb/media/anim-library/approved/2026-12-03-coke-can/):
- scene: d03-coke-can.js  (also at work/.../src/anim/d03-coke-can.js; imports three, three/examples/jsm/*, ./voxel.js only)
- still (phone, DPR3, real UI stage): still.png ; full UI still still-ui.png ; pour-moment frame still-pour.png
- full-turn video (real UI 390x844, empty card -> typing 120 -> Lock it in -> animation -> result -> next Q): turn-coke-can.mp4 (+ turn-contact.png)
- edges: edge-cases.png (guess 0, 3, ~1e12 -> '1000B'); anim-sheet.png (frames 0.1/0.5/1.4/2.4/3.0 at guess 137)
Registry line to add in src/anim/index.js (NO max):
  { id: 'coke-can', date: '2026-12-03', index: 5, text: /calories.*12-ounce can of Coca-Cola|12-ounce can of Coca-Cola.*calories/i, from: 0, load: () => import('./d03-coke-can.js') },
Scene: D 3.5, count 0.35-2.4 s, can returns 2.4-2.9, fade 3.22-3.5. Chunk 11.7 kB (5.5 kB gz). Exports UNIT='CALORIES', FORMAT (k/M/B/T).
Hard-rule self-check:
- Recognition (question hidden, phone size): red can + white ribbon + COCA/COLA + silver tab top, checkered diner counter, glass of cola. PASS (see still.png).
- Count: counts 0 -> guess, lands exactly on the guess (full-turn: FAKE answer 190, guess 120; real answer 140 never used). Liquid level = fraction of guess, so nothing leaks.
- Plays for ANY guess: no registry max; harness createScene checked for guess 0,1,2,3,7,140,788,20310,1e6,1e9,1e15 in full and lite: last count == guess, monotonic, no NaN, D=3.5, no errors.
- Reduced motion: scene skipped, normal result appears, 0 console errors. Real UI turn: 0 console errors, stage restored for next question (next question loads).
- Not touched: main repo, index.js on main, commits/push/deploy. Registry line was only added in the worktree to run the real-UI test (worktree index.js has it, uncommitted).
Tests run: custom harness (.review/h) edge/lite check; vite build (out/dist-d03, my own dir) + real-UI Playwright turn (mocked /api, out/rec.mjs); reduced-motion turn (out/rm.mjs). NOTE: tests/anim.mjs timing/badge assertions (anim length, badge popped, stage restored) fail identically for the already-shipped d02-disneyrail on this box because load average is ~25 (swiftshader), so they are not meaningful right now; the reviewer should re-run `node tests/anim.mjs` style checks if the box is quiet.
Known polish (optional): foam head is a little busy; glass is faint; ember glow near the stream; FORMAT shows 1000B for 999,999,999,999 (same as denali).

## Independent review (Dec 2): fixes applied
1. Cola read grey/washed (dark liquid under glass) -> warmer cola brown (#5e2006/#7a3210). 2. Glass too faint -> opacity 0.07 -> 0.10 (0.2 washed the cola grey). 3. Foam head less busy (fewer protrusions/highlights). Hard rules: no breaks found.

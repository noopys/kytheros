# 2026-12-04 Day 25 Q6 — "Songs into the iPod" (n25-ipod-songs.js)
Question: How many songs did Apple say the first iPod could hold when it launched in 2001? (real answer not used in any capture; full-turn fake answer 2,500, guess 640)

One-line idea: the original white 1G iPod (grey LCD with list rows + storage bar, click wheel with four button glyphs, chrome back lip, headphone jack, white earbud cord) floats at 3/4 view while colourful voxel music notes stream in from the left and are swallowed by the screen, one per count step; each landing hops the list highlight, moves the thumb on the wheel and fills the storage bar (fraction of the guess, so nothing hints at the real number); at the guess the screen flashes, the iPod hops and a note-coloured sparkle burst fires.

Registry line (src/anim/index.js):
  { id: 'ipod-songs', date: '2026-12-04', index: 5, text: /first iPod could hold/i, from: 0, load: () => import('./n25-ipod-songs.js') },
No `max`. D 3.5 s (count 0.3-2.35 s, hop/flash 2.35-3.0, fade 3.22-3.5). UNIT 'SONGS', FORMAT in k/M/B/T. Chunk 11.5 kB (5.4 kB gz). Note meshes capped at 30; the counter runs to the real guess.

Checks:
- Recognition (question hidden, phone size): white slab, grey LCD list, click wheel with glyphs, earbuds. PASS.
- Harness createScene (full + lite) for guess 0,1,2,3,7,640,20310,1e6,1e9,1e15: last count == guess, monotonic, no NaN, D=3.5, no errors, degrade()+dispose() fine.
- Real-UI full turn (mocked /api, 390x844): empty card -> type 640 -> Stack It -> animation -> result -> next; 0 console errors; stage restored.
- tests/anim.mjs (QUICK=1): Q6 animation starts, count visible, chunk lazy, 0 console errors; timing/badge/stage-restored assertions FAIL on this loaded swiftshader box identically for the already-shipped d03-coke-can control (anim length 0.00 s, badge none), so not meaningful; the recorded video shows the badge and restored stage.
- Review pass (see below).

Review (fresh-eyes pass against kytheros-review-voxel-animation criteria on still, contact sheet and full-turn video; done by the builder agent, no separate reviewer was available on the box):
1. Wheel glyphs low contrast -> darkened (#8b8d93 -> #6a6d75). 2. Landing moment felt flat -> screen flash + bigger hop (hop 5.5 -> 7.5). 3. Opening clump of notes at the left edge -> arrivals mixed linear/ease so they spread; notes pre-roll in flight from t=0. Hard rules: no breaks found.
Known polish (optional): thumb dot on wheel is a small square; earbud cord is thin at 1 voxel + 1.

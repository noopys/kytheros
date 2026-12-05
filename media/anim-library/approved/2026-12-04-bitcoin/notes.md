# 2026-12-04 (Kytheros Day 25) Q1 (index 0): "AI labs told the NSA they found cracks in some encryption. Crypto panicked. To the nearest thousand dollars, how low did Bitcoin sink Thursday?" (unit thousand $)
Idea: "Bitcoin crash staircase." A gold padlock top right cracks (cyan fracture) and falls apart while a big orange voxel Bitcoin coin (embossed white B-with-bars) rolls and drops down a staircase of red candlesticks, gaining a crack on each landing, and lands on the bottom candle with a spark burst, dust and a red shock ring.
Count UP from 0 to the guess (ease-out over 0.3-2.5 s). The staircase and the coin's path are fixed, so nothing depends on or hints at the real answer. Plays for any guess (0,1,2,3,7,51,788,20310,1e6,1e9,~1e15 checked, full and lite: last count == guess, monotonic, no NaN, D 3.5). FORMAT ticks k/M/B/T. Real answer (51) is not used anywhere; the full-turn capture uses FAKE answer 63 with guess 48.
Registry: { id: 'bitcoin-crash', date: '2026-12-04', index: 0, text: /Bitcoin sink/i, from: 0, load: () => import('./n25-bitcoin.js') } (no max)
Scene: src/anim/n25-bitcoin.js. D 3.5, count 0.3-2.5, fade 3.22-3.5. Chunk 10.2 kB (4.9 kB gz).
Tests: real UI 390x844 (/api mocked, FAKE 63, guess 48): count lands on 48, result card, next question loads, 0 console errors (turn-bitcoin.mp4, turn-contact.png, still*.png at DPR3). Edge harness: out/cc.mjs (above). tests/anim.mjs on this box (load avg ~30): timing/badge/stage-restored assertions fail identically for the already-shipped d03-coke-can (baseline run), so they are not meaningful while the box is this busy; scene chunk loads, no console errors, reduced-motion turn clean.
Self-review fix: padlock halves first read as wings (shackle split in two) -> shackle kept whole on one half.
Independent review: see REVIEW below.

## REVIEW (independent, 2026-12-03)
Hard rules: PASS. Coin with B reads at phone size without the question; no registry max (plays for 0..1e15, FORMAT ticks k/M/B/T); count 0->guess lands (tests/anim.mjs: count 0 -> 34 ok, chunk loads, 0 console errors); scene is guess/answer independent, real answer 51 never used (capture used FAKE 63); D 3.5 s; counter top and result badge bottom stay clear of the coin.
Ranked findings:
1. (2.45-3.5 s hold, FIXED) Cracks cut straight through the B glyph, muddying the one recognizable mark. Rerouted all four crack lines to the coin rim (x>=5 or |y|>=6); B now reads clean in the held frame.
2. (proposal) Held frame loses the padlock story; add a few cyan lock shards lingering at lower right candle. Not done (risk to timing/clutter).
3. (proposal) Worn/glowing spot: tiny dent decal on the bottom candle top where the coin lands (contact detail).
4. (proposal) 2-frame hitstop (~0.05 s) at the final landing plus 1-2 px camera shake for emphasis; existing ring+sparks already read.
5. (proposal) Dim background candles on the left are very dark; lift their value slightly for depth.
Not verifiable: live video at real GPU framerate (swiftshader capture only). tests/anim.mjs timing/badge/stage-restored assertions fail under box load avg ~28 identically to baseline (d03-coke-can); not meaningful.

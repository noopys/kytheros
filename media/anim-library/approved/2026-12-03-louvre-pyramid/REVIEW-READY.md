# Q5 Louvre Pyramid answer animation (2026-12-03, index 4) — REVIEW-READY
Question: "How many glass panes make up the Louvre Pyramid in Paris?" (real answer 673 — never used in scene; preview used FAKE 590, guess 450)
Idea: dusk in the Cour Napoléon. Skeletal steel pyramid (Pei's rhombus lattice, 4 faces) with 3 mini pyramids in the pool; glass panes fly in and click into the frame bottom row up, each with a flash, as the counter (PANES) counts up; on the guess the whole pyramid fills + warm glow, apex sparkle, tourists' phones flash. Backdrop: lit-window Louvre palace (mansard slate roofs, dormers, pavilions), Eiffel Tower in the haze. Pane fill is a fraction of a fixed lattice (always completes at the guess), so it doesn't hint at the answer.
Paths (work dir /workspace/kytheros-anim-library/work/d03-louvre-pyramid-gb):
- Scene (source of truth): /workspace/kytheros-anim-library/work/d03-louvre-pyramid-gb/src/anim/d03-louvre-pyramid.js  (copy: /workspace/kytheros-anim-library/work/d03-louvre-pyramid-gb/media/anim-library/approved/2026-12-03-louvre-pyramid/d03-louvre-pyramid.js)
- Still (phone 390x844 real UI, DPR2): /workspace/kytheros-anim-library/work/d03-louvre-pyramid-gb/media/anim-library/approved/2026-12-03-louvre-pyramid/still.png ; mid-run: still-mid.png ; scene-sheet.png (5 frames)
- Full-turn video (real UI, FAKE answer 590, guess 450): /workspace/kytheros-anim-library/work/d03-louvre-pyramid-gb/media/anim-library/approved/2026-12-03-louvre-pyramid/turn-louvre-pyramid.mp4 — NOTE ~24 s long because the box was at load avg ~25 (swiftshader ~2 s/frame); the real scene D = 3.5 s. Re-record on a quiet box if a faster clip is wanted: harness/turn.mjs.
- Harness: media/anim-library/approved/2026-12-03-louvre-pyramid/harness (dev page, edge checks, turn recorder)
Registry line (add to SCENES in src/anim/index.js, no max):
  { id: 'louvre-pyramid', date: '2026-12-03', index: 4, text: /Louvre Pyramid/i, from: 0, load: () => import('./d03-louvre-pyramid.js') },
Scene exports createScene, UNIT='PANES', FORMAT (k/M/B/T), TL (D 3.5, count 0.3-2.6, fade 3.22-3.5). Imports only three, three/examples/jsm, ./voxel.js. Chunk d03-louvre-pyramid ~ small, built OK (npm run build).
Hard-rule self-check:
- Recognition (question hidden, phone size): pyramid + Louvre palace + Eiffel read as Paris/Louvre. PASS (no named person; no caricature needed).
- Plays for any guess, no max: edge seeks to=0,3,673(lite),1,1e12 end exactly on the guess, backwards seek OK, dispose OK, no errors. PASS
- Never leaks answer: no 673/603/70 anywhere; pane lattice is fixed (not tied to the answer). PASS
- Real UI 390x844: animation starts, count 0 -> guess lands (450; also 444, 942, 673 via tests/anim.mjs), result card, next question, 0 console errors. PASS
Tests: node tests/anim.mjs (DAY=24 DATE=2026-12-03 QI=4 FROM=0 CHUNK=d03-louvre-pyramid QUICK=1 BADGES=1): animation starts, count lands, normal result, chunk lazy-loaded, no console errors = ok; but 'badge popped / stage restored / anim length' FAIL because the box was saturated (load avg 25-28, scenes render ~2 s/frame so the hard-stop fires; the approved Denali scene renders at the same speed here). Please re-run the tests when the box is quiet.
Reviewer notes: palace is lit by tinted material; ground is dusk grey; aura glow at the end is deliberately modest. Optional polish: more tourist motion, reflection on pool.

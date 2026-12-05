# REVIEW-READY: 2026-12-03 Q4 scrabble-board (index 3)
Built by Game bot executor (gb). Needs independent review + ship. Nothing committed, registered on main, pushed or deployed.

- Scene file: /workspace/kytheros-anim-library/work/d03-scrabble-board-gb/media/anim-library/approved/2026-12-03-scrabble-board/d03-scrabble-board.js (identical copy at src/anim/d03-scrabble-board.js in that worktree, which also has the registry line added locally in src/anim/index.js, uncommitted, for testing)
- Still (390x844 @3x, real UI, count landed, word on board): /workspace/kytheros-anim-library/work/d03-scrabble-board-gb/media/anim-library/approved/2026-12-03-scrabble-board/still.png ; mid-count: still-mid.png ; sheet: anim-sheet.png
- Full-turn video (390x844, 30 fps, fake answer 190, guess 150): /workspace/kytheros-anim-library/work/d03-scrabble-board-gb/media/anim-library/approved/2026-12-03-scrabble-board/turn-scrabble-board.mp4 ; contact sheet turn-contact.png
- Edge cases (guess 0, 3, 7, 3000 full; 3000 and 1e12 lite): edge-cases.png
- Notes: media/anim-library/approved/2026-12-03-scrabble-board/notes.md ; harness: media/anim-library/approved/2026-12-03-scrabble-board/harness/

Registry line to add to src/anim/index.js on main (no max):
  { id: 'scrabble-board', date: '2026-12-03', index: 3, text: /squares are on a Scrabble board/i, from: 0, load: () => import('./d03-scrabble-board.js') },

Hard-rule self-check:
- Subject recognisable: Scrabble board with real premium-square colours/layout, wooden frame, centre star, letter tile rack, SCRABBLE tiles. Recognition check at phone size with question hidden: PASS (still-mid.png / still.png).
- Count: plays for any guess, no registry max; counter counts to the real guess (FORMAT ticks k/M/B/T); board cells capped at 24x24 only.
- No leak: grid shape derives from the guess only; real 15x15 appears only if the player guesses 225. Full-turn used fake answer 190.
- Quality over clock: no known issues. Reviewer might look at: tile letter size at phone size (small but legible), fixed ~3.5 s length.

Tests run: npm run build (chunk 9.5 kB); seek renders at t=0.5..3.4 for guess 0,1,3,7,150,180,225,3000,1e12 (full+lite), no console errors; frame-stepped full-turn (harness/h-any.mjs) 0 errors; tests/anim.mjs partial (see notes.md).

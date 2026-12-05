# REVIEW-READY: 2026-12-03 Q3 (index 2) rocky-steps
Builder: Game bot executor (worktree /workspace/kytheros-anim-library/work/d03-rocky-steps-gb, nothing committed/registered on main).
- Scene file: /workspace/kytheros-anim-library/work/d03-rocky-steps-gb/media/anim-library/approved/2026-12-03-rocky-steps/d03-rocky-steps.js  (same file at work/d03-rocky-steps-gb/src/anim/d03-rocky-steps.js; ship to src/anim/d03-rocky-steps.js)
- Still (390x844 @3x, count landed on 55, cheer pose): /workspace/kytheros-anim-library/work/d03-rocky-steps-gb/media/anim-library/approved/2026-12-03-rocky-steps/still.png ; mid-run: /workspace/kytheros-anim-library/work/d03-rocky-steps-gb/media/anim-library/approved/2026-12-03-rocky-steps/still-mid.png
- Full-turn video (390x844 UI @2x, typing, Stack It, anim, result, next question; FAKE answer 90, guess 55; 7.2 s total): /workspace/kytheros-anim-library/work/d03-rocky-steps-gb/media/anim-library/approved/2026-12-03-rocky-steps/turn-rocky-steps.mp4 ; contact sheet: /workspace/kytheros-anim-library/work/d03-rocky-steps-gb/media/anim-library/approved/2026-12-03-rocky-steps/turn-contact.png
- Edge cases (guess 0, 3, 1e12, lite): /workspace/kytheros-anim-library/work/d03-rocky-steps-gb/media/anim-library/approved/2026-12-03-rocky-steps/edge-cases.png
- Notes: /workspace/kytheros-anim-library/work/d03-rocky-steps-gb/media/anim-library/approved/2026-12-03-rocky-steps/notes.md ; harness: /workspace/kytheros-anim-library/work/d03-rocky-steps-gb/media/anim-library/approved/2026-12-03-rocky-steps/harness/ (h-run.mjs real UI, shots.mjs stage-only; vite on :5913 with vite.local.config.mjs allowing /workspace)
- Registry line to add to src/anim/index.js (no max):
  { id: 'rocky-steps', date: '2026-12-03', index: 2, text: /stone steps climb to the entrance of the Philadelphia Museum of Art/i, from: 0, load: () => import('./d03-rocky-steps.js') },
- Tests run: real-UI turn (0 console errors, count lands on guess 55, result + next question OK); edge guesses 0/3/1e12/lite no errors; npm run build OK, chunk 14.0 kB. Anim length ~3.3-3.5 s.
Hard-rule self-check: named subjects (Rocky Balboa, Philadelphia Museum of Art + its steps) recognizable and affectionate; recognition check at phone size done; plays for any guess, no max; counter counts to the real guess; no real-answer leak (fixed 12-tread flight, not 72; fake 90 used).
Known polish (optional): Rocky grey blends a bit with pale columns at the finish; bobble on the cap reads slightly like a top hat.

Independent review (Game bot, Dec 2 09:08 PT): hard rules PASS. Leftover polish: hold camera looks into the museum and crops Rocky/kids; stronger sunrise rim; flatter knit cap.

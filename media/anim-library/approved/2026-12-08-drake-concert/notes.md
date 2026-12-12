# 2026-12-08 (Day 29) Q1: "Drake's in-game concert" (d08-drake-concert.js)
Question: Fortnite's masked villain was Drake, who played a record-setting in-game concert. To the nearest million, how many players were in at once?
(The real answer is never used in captures. Full-turn video: guess 24, FAKE answer 30.)

One-line idea: a giant floating concert stage in the night sky (a neon-rimmed saucer deck, a magenta-to-gold neon ring, speaker stacks, sweeping spotlight cones). On it stands a giant, affectionate voxel Drake caricature who first wears a pirate captain's tricorn and an iron villain mask with red eye slits. As the count starts, the hat and mask fly off to reveal Drake: a short black lined-up haircut, a full trimmed black beard, thick brows, a grin, a black puffer jacket over a white tee and a gold chain. He sings into a mic and points at the crowd while tiny voxel player avatars beam down from the sky one after another and fill a floating crowd plaza as the counter climbs. At the guess he throws both arms up, the ring flares, two fireworks burst and the whole crowd jumps.
The crowd always has the same 174 slots and the beams follow count progress, so nothing in the scene hints at the answer. The counter runs to the real guess.
All the art is original voxel work: no game characters, vehicles, map, logo, UI or lyrics.

Registry line (src/anim/index.js), with no `index` (the question may shift slots if the day is reordered) and no `max`:
  { id: 'drake-concert', date: '2026-12-08', text: /masked villain was Drake/i, from: 0, load: () => import('./d08-drake-concert.js') },

Scene: D 3.5 s. Count runs 0.3-2.5 s (easeOutQuad; 0.3-1.6 s for guesses of 3 or less). He stays masked (tricorn + iron mask, red eye-slit glow) until 0.85 s, the mask shakes and the slits flare at 0.71-0.85 s, and the hat and mask fly off at 0.85-1.35 s while avatars are already beaming in. The finale runs 2.5-3.3 s and the fade 3.22-3.5 s.
UNIT 'MILLION PLAYERS'. FORMAT: plain numbers below 10,000, then compact k/M/B/T (e.g. 999999999999 -> '1T').
Geometry is bounded and independent of the guess: 6 InstancedMeshes of avatars (174 total) and one instanced beam mesh. Lite mode uses a 1024 shadow map, no GTAO/MSAA, no avatar shadows and fewer particles.
Imports are only three, three/examples/jsm and ./voxel.js. No debug hooks. The chunk is 19.3 kB minified (v1 was 18.5 kB). The main index-*.js grows only by the registry line.

Checks:
- Harness createScene at guess 0, 1, 37, 999,999,999,999 and lite (19,000), stepped 0..3.5 s plus an out-of-order seek. All are monotonic, all land on the guess, there are no NaN values or console errors, and dispose() is clean (edge-cases.txt, edge-cases.png).
  Guess 0 is a deliberate design choice: the reveal still plays, but nobody beams in.
- Real-UI full turn (local `vite preview` build, /api mocked in the browser, 390x844, fake answer 30). The flow is: empty card -> type 24 -> Lock it in -> animation -> PLATINUM badge -> result -> Next -> Q2. The count goes 0 -> 24 monotonically, the stage is restored and there are 0 console errors (turn-drake-concert.mp4, turn-contact.png, still-ui-hold.png; re-recorded after the review fixes, 7 count steps painted on the loaded box).
  On this loaded swiftshader box (load ~6-7 on 4 CPUs) the scene only paints about 10 frames, so the video's animation part is choppy and long. The per-frame cost matches the shipped d08-president-salary scene in the same harness: full ~1.1 s vs 1.07 s per frame, lite 0.25 s vs 0.32 s.
- npm run build passes. Neither the question text nor the answer is in index-*.js, apart from the registry regex fragment that every scene has.

Review: done by a separate fresh agent (kytheros-review-voxel-animation): SHIP AFTER FIXES, all hard rules pass. v1 (f88d24c) went live; these fixes went in as a follow-up commit:
1. The masked beat was only ~0.2 s: the reveal moved to 0.85-1.35 s with a bigger 0.14 s anticipation shake and a red eye-slit glint. The 0.5 and 0.75 s frames now clearly show the mask and tricorn (still-masked.png), and the hat is gone by 1.35 s.
2. Likeness: the beard is now short and groomed along the jaw and stops at y22 (the chin row is gone). A skin neck strip and a white crew-neck tee separate the beard from the puffer collar. The brows are thinner, flat and not protruding (no scowl). The skin is deeper and cooler (#9a6646). The open grin became a closed, off-centre smirk. The hairline gets a small front point and recessed temple notches.
3. Composition: the crowd plaza is raised (y -7 -> -5), pushed forward (z 13 -> 14) and tilted toward the camera, and the camera target dropped (y 20->19 became 17.2->16.4). In the real-UI hold (still-ui-hold.png) most of the crowd shows above the PLATINUM bar, Drake is uncropped, and the mic and hands clear the counter.
4. Lighting: the finale flash, cone and ring-halo opacity now peak at the guess and settle to 60% of the count-phase value by 3.0 s, so the hold stays a saturated dark violet. A low cyan back rim light separates the shoulders and arms. A soft dark contact-shadow disc sits under the sneakers.
5. (cheap part only) The speaker stacks pulse on the beat. I skipped the distant depth element to keep the chunk size reasonable.

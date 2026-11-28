# Daily #13 (2026-11-22) Q5: "How many arms does a typical starfish (sea star) have?" (unit: arms)
Idea: "Arm by arm". A cut-away block of sunlit sea floats in the night sky; on its sandy floor a voxel sea star starts as a
bare round body (no arms, so no pre-shaped star) and sprouts one arm per count: each slot buds, the arm pops out with an
overshoot + jelly wobble, curls its tip and kicks up a sand puff / bubbles. Slots are spaced evenly for the PLAYER'S guess
(360/guess) and fill clockwise from upper right, so the shape only completes on the player's own number (e.g. at count 5
of a guess of 6 there is still an open slot). Last arm: body squash, a gold sparkle ring and a tip "wave" round the star.
Life: pixel-snapped Voronoi caustics drift over the sand/star/reef, kelp sways (jointed), 4 blue tangs cruise L->R,
bubbles rise from the reef. Real sea-star details: cream tubercle rows, madreporite plate, red eyespot at each arm tip.
No text, logos or other sea stars in the scene.

Anim: D = 3.6 s incl. fade (fade-in 0.22 s, count 0.16 -> c1, fade-out 3.32-3.6). c1 = min(2.75, 0.62 + 0.5*guess), so
1 arm lands at 1.12 s, 2 at 1.62, 3 at 2.12, 4 at 2.62, 5+ at 2.75 (tiny guesses don't sit on 0 for 2.6 s).
Count ease: power 1.35 for <= 12 (near-even ticks), 2.0 for <= 40, 3.0 above. Count always lands exactly on the guess.
Large guesses: up to 40 visible arms (thinner arms, bigger disc -> reads as a sunflower star); above 40 each visible arm
stands for several (arm k appears at count ceil(k*guess/40)). Guess 0: bare body breathing, count stays 0.

Files
- q5-starfish.js: scene. Exports createScene (= createStarfishScene) + TL. Imports only three, three/examples/jsm
  (EffectComposer, RenderPass, GTAOPass, OutputPass), ./voxel.js, ./models-n22q5.js.
- models-n22q5.js: starDisc, starArm, rock, branchCoral, seaFan, brainCoral, kelpSeg, urchin, scallop, fish, pebble + palette C.
  Imports only ./voxel.js. Copy BOTH files into src/anim/.
- Registry line (index.js):
  { id: 'starfish', date: '2026-11-22', index: 4, text: /starfish|sea star/i, from: 0, max: 200, load: () => import('./q5-starfish.js') },
- Contract: lite = no MSAA, no GTAO, 1024 shadow map, fewer bubbles; degrade() drops GTAO. GTAO's normal pass skips the
  water/shafts/particles (userData.noAO). Renderer alpha + transparent clear, NeutralToneMapping, no window/location hooks,
  no preserveDrawingBuffer. Caustic texture (128^2 Voronoi edges) is baked once per page on the CPU (~ms), 2 texture reads/pixel.
- Built chunk: q5-starfish-*.js 18.3 kB (8.2 kB gz), similar to q1-nap (18.7 kB). index-*.js unchanged (89.67 kB).
- Perf (swiftshader, 780x838 lite): createScene ~200-320 ms (q6-amendments: 320-670), frame ~224 ms (q6: ~190 ms).

Checks (temp copy /tmp/ky-n22q5, local build + preview, /api mocked in-browser; real answer only used by tests/anim.mjs locally):
- tests/anim.mjs DAY=13 QI=4 CHUNK=q5-starfish MAX=200: all scenario checks pass (scoring/over/exact/close/tiny/abovemax/
  tapskip/reduced; counts land on the guess, badges check/x/star/none, lengths 3.96-4.06 s headless, chunk loaded only at Q5,
  no console errors) except one flaky "count visible while playing (top NaN)" in the 'close' run: the 3x screenshot under
  swiftshader took longer than the anim. Same check passed in the other runs.
- Full-turn recording: guess 6, FAKE answer 7 (mock fact text), 30 fps, real UI, non-lite. Count 0,1,2,3,4,5,6; anim 3.83 s
  incl. badge hold; no console errors. Stills: guesses 0, 1, 2, 25, 200 + lite (edge-cases.png).
- Not tested on a real phone GPU.

Library files: style-frame-q5-starfish.png (guess 6, t=2.95, check badge), style-frame-q5-starfish-mid.png (t=1.9, 4 of 6
arms, open slots), turn-q5-starfish.mp4 + turn-q5-contact.png, edge-cases.png, harness/ (still/record/timing scripts; they
expect a temp copy of the repo with the scene registered and a freeze hook in its inline.js: `window.__kyiFreeze`).

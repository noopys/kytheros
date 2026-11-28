# 2026-11-26 (Kytheros Day 17) Q3: heaviest blue whale ever recorded, 1947 (unit "t", UNIT label 'TONNES')
Idea: "Grow the whale". Underwater side view, the kelp-and-sand seabed scrolls past under god rays as a mottled voxel blue whale (pleated pale belly, flippers, flukes, tail undulation) glides left to right. The whale GROWS with the count (length ~ cube root of the displayed tonnes), from calf-sized to giant, and stops on the guess; a fixed-size scuba diver swims beside it as the yardstick. At the stop a bubble burst pops by the head. Count UP from 0. Real answer (190) is never used or shown anywhere in the scene.
Registry line (src/anim/index.js):
  { id: 'bluewhale', date: '2026-11-26', index: 2, text: /heaviest blue whale/i, from: 0, max: 1000, load: () => import('./n26-bluewhale.js') },
Scene file: src/anim/n26-bluewhale.js (self-contained; imports three, three/examples/jsm, ./voxel.js only). Already copied to /workspace/kytheros/src/anim/n26-bluewhale.js (no other shared files touched). D = 3.6 s.
Tests (own copy /tmp/kyth-n26-bluewhale, vite :5537, real UI 390x844@3x, /api mocked, FAKE answer 150, guess 120):
- Full turn (turn-bluewhale.mp4): 0 -> 120 monotonic, lands exactly on 120, green check, anim measured 3.83 s incl. result-badge hold (D=3.6), result card + next question OK, 0 page/console errors (fonts served OK).
- Scene-level guesses 1, 3, 1000 land exactly (edge-cases.png: rows guess 1/3/1000, cols t=0,1.2,2.6,3.5); lite mode (190) renders fine (edge-lite-190.png).
- Over-guess: guess above the max (1000) skips the animation by registry. Stack block for the whale icon already exists in the game UI.
- Build: scene chunk 14.3 KB (6.7 KB gz), index chunk unchanged in size class.
Rough spots: swiftshader only; whale flukes are seen nearly edge-on; at tiny guesses (<=3) the calf is very small next to the diver (intended gag, size floor 0.2); harness UI shell shows 'Daily #16 Nov 25' header (harness artifact).

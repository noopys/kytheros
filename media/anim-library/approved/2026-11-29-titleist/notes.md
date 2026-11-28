# 2026-11-29 (Kytheros Day 20) Q2 (index 1): "Every golf ball is covered in dimples. How many are on a Titleist Pro V1?" (unit dimples, label DIMPLES / DIMPLE at 1)
Idea: "Dimpling the Pro V1". A night tee box cut away like a diorama under the starry sky (mown stripes, wooden tee, navy/white tee markers, far green with a
yellow pin flag, a clubhouse with warm windows, pine line). A big voxel Titleist Pro V1 (black "Titleist" script + "Pro V1" print) sits on the tee and turns
left to right; one dimple presses into it per count at its front-left limb (each flashes gold and spits white chips), so the dimpled skin rolls round into view.
Spin follows the count, so it eases to a stop as the count lands; then the last dimple pops with a gold sparkle, a soft gleam crosses the ball and it settles on the tee.
Count UP from 0. Real answer never used.
Dimples: 440 fixed slots (Fibonacci sphere, spherical cups carved in a voxel shell, R=38), one per unit up to 440; past that the ball dimples over the whole count and
the counter runs on to the real guess. Tiny guesses (<=24) press the slots nearest the front-left equator so each dimple is in plain view (longer flash, more chips).
Print letters are never carved (crisp text). Plugs (smooth skin over each dimple) are sorted in press order: one setDrawRange per frame.
Registry: { id: 'titleist', date: '2026-11-29', index: 1, text: /dimples.*Titleist Pro V1|Titleist Pro V1.*dimples/i, from: 0, load: () => import('./n29-titleist.js') } (no max)
Scene: src/anim/n29-titleist.js (three, three/examples/jsm postprocessing + RoomEnvironment, ./voxel.js, ./models.js pine). Chunk 15.4 KB. D 3.45 (count 0.3-2.55 ease-out; <=3: 1.7; fade 3.15-3.45).
Tests (own clone /workspace/kytheros-anim-library/work/n29-q2, vite :5713, real UI 390x844, /api mocked, FAKE answer 420, guess 300):
- Full turn (turn-titleist.mp4, 2x): empty card -> type 300 -> Lock It In -> 0..300 monotonic, lands on 300, result 71/100 card, next question; 0 console errors.
- still.png (3x, t=3.0), still-mid.png (t=1.3). edge-cases.png: 0, 1, 3, 999,999,999,999,999, lite 50. edge-small.png: 3 and 300.
- Count check via update() for 0,1,2,3,7,24,25,100,299,388,439,440,441,1000,12345,1e6,1e15 x full/lite: last = guess, monotonic, 0 errors; build 340-1140 ms under load avg ~30.
- tests/anim.mjs (DAY=20 QI=1 QUICK BADGES, local preview): starts, count 0 -> guess, lazy chunk, no console errors OK; badge / stage restored / anim length fail (known stale checks since 98e17df).
Rough spots: swiftshader only; build time on the heavy side under load (speculative pre-build while typing hides it); "Titleist" script is a pixel rendition (Yellowtail font, rasterized offline).

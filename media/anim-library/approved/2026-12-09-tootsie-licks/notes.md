# 2026-12-09 (Day 30) Q4 (likely Q5 once tomorrow's Q1 is inserted) — "Tootsie Pop licks" (d09-tootsie-licks.js)
Question: Purdue students built a licking machine. How many licks did it take to reach the center of a Tootsie Pop?
(real answer never used in saved media; full-turn video: guess 250, FAKE answer 420; harness stills use guess 250)

One-line idea: a goofy college-lab licking machine (black housing with gold trim, meshing gold/steel gears, googly eyes, antenna light)
slides a spinning wheel of four pink rubber tongues along a rail and licks a cherry Tootsie Pop held upright in a lab clamp stand by its
white paper stick. The candy shell shrinks layer by layer (8 fixed layers, stepped by the animation's progress, never by the guess) and
red candy flakes drop onto the black lab bench. At the guess the last layer cracks open: red shards fly, the chewy chocolate centre pops
out with a warm glow and a gold sparkle fires. Set: cream tiled lab wall with a black/gold band, a chalkboard sketch of a pop cross-section
with a "?", a beaker of pink "artificial saliva", a spare wrapped pop and the open wrapper (original print, no logo), and an original owl
in lab goggles on a bookshelf that blinks, then hops and flaps at the reveal (a nod to the classic ad, not its character).

Registry line (src/anim/index.js), no `index` (slot may shift), no `max`:
  { id: 'tootsie-licks', date: '2026-12-09', text: /licks did it take to reach the center of a Tootsie Pop/i, from: 0, load: () => import('./d09-tootsie-licks.js') },

Scene: D 3.5 s (fade-in 0-0.2, count 0.3-2.35 ease-out, crack/pop 2.35-2.8, owl flap 2.45-3.1, burst 2.4-3.1, fade 3.22-3.5).
UNIT 'LICKS', UNIT1 'LICK', FORMAT k/M/B/T (999,999,999,999 -> "1T"). Bounded geometry independent of the guess (8 shell meshes,
4 tongues, 16 shards, 21 flakes; lite 10/14). Imports only three, three/examples/jsm, ./voxel.js. No debug hooks.
Chunk d09-tootsie-licks 18.8 kB (8.2 kB gz), in line with other shipped scenes (17-19 kB); index-*.js +141 B (the registry line only);
neither "Purdue" nor the answer is in index-*.js.

Checks:
- Edge harness (createScene directly, 30 fps sweep, full + lite): guesses 0 / 1 / 2 / 57 / 5000 / 999,999,999,999 / lite 44:
  first 0, last == guess, monotonic, no NaN, D 3.5, degrade + dispose OK, 0 console errors (edge-cases.txt, edge-cases.png).
  Guess 0 stays on the full, unlicked pop by design.
- Deterministic scene frames, guess 250: scene-sheet.png (0.15 / 0.7 / 1.3 / 2.0 / 2.5 / 3.05 s), still.png (held reveal 3.05 s),
  still-mid.png (1.3 s).
- Real-UI full turn (local vite build + preview, /api mocked in the browser with fake answers for every question, 390x844):
  Q4 card -> type 250 -> Lock it in -> animation -> GOLD badge -> result (answer 420 = fake) with the cracked-pop reveal held;
  count 0 -> 250 monotonic, 0 console errors (turn-tootsie-licks.mp4, turn-contact.png). This box is loaded (swiftshader,
  4 shared CPUs), so the screencast drops frames during WebGL, as with earlier approved turns.
- tests/anim.mjs not run: its /api mock uses the bank's real answer, which would put the real answer in its logs/screenshots.

Review: pending (separate reviewer agent with kytheros-review-voxel-animation).

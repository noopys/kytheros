# 2026-12-09 (Day 30) Q4 (likely Q5 once tomorrow's Q1 is inserted) — "Tootsie Pop licks" (d09-tootsie-licks.js)
Question: Purdue students built a licking machine. How many licks did it take to reach the center of a Tootsie Pop?
(real answer never used in saved media; full-turn video: guess 250, FAKE answer 420; harness stills use guess 250)

One-line idea: a goofy college-lab licking machine (black housing with gold trim, meshing gold/steel gears, googly eyes, antenna light)
slides a spinning wheel of three red rubber tongues (wet, taste-bud specks, tips curl back and bend on each lick) along a rail and licks a cherry Tootsie Pop held upright in a lab clamp stand by its
thick white paper stick (clamped low so ~10 units of stick show). The slightly squashed, glossy candy shell shrinks layer by layer (8 fixed layers, stepped by the animation's progress, never by the guess) and
red candy flakes drop onto the black lab bench. At the guess the last layer cracks open (front third breaks into red shards), the glossy chewy chocolate centre pops
~3 units out with a squash-stretch and a gold sparkle fires above it. Set: cream tiled lab wall with a black/gold band, a chalkboard sketch of a pop cross-section
with a "?", a beaker of pink "artificial saliva", a spare wrapped pop standing upright in a wooden block, and the open wrapper (original print, no logo), and an original owl
in lab goggles on a bookshelf that blinks, then hops and flaps at the reveal (a nod to the classic ad, not its character).

Registry line (src/anim/index.js), no `index` (slot may shift), no `max`:
  { id: 'tootsie-licks', date: '2026-12-09', text: /licks did it take to reach the center of a Tootsie Pop/i, from: 0, load: () => import('./d09-tootsie-licks.js') },

Scene: D 3.5 s (fade-in 0-0.2, count 0.3-2.35 ease-out shown with floor, so the guess first appears on the crack frame at 2.35;
crack/pop 2.35-2.8, owl flap 2.45-3.1, burst 2.4-3.1, fade 3.22-3.5). Tongue wheel spin is its own motor curve, <= 2.3 rev/s
(<= 28 deg per 30 fps frame).
UNIT 'LICKS', UNIT1 'LICK', FORMAT k/M/B/T (999,999,999,999 -> "1T"). Bounded geometry independent of the guess (8 shell meshes,
3 tongues, 22 shards, 21 flakes, 3 bubbles; lite 12/14). Imports only three, three/examples/jsm, ./voxel.js. No debug hooks.
Chunk d09-tootsie-licks 20.3 kB (8.8 kB gz), a bit above other shipped scenes (17-19.5 kB); index-*.js +141 B (the registry line only);
neither "Purdue" nor the answer is in index-*.js.

Checks:
- Edge harness (createScene directly, 30 fps sweep, full + lite): guesses 0 / 1 / 2 / 57 / 5000 / 999,999,999,999 / lite 44:
  first 0, last == guess, monotonic, no NaN, D 3.5, degrade + dispose OK, 0 console errors (edge-cases.txt, edge-cases.png).
  Guess 0 stays on the full, unlicked pop by design.
- Deterministic scene frames, guess 250: scene-sheet.png (0.15 / 0.7 / 1.3 / 2.0 / 2.45 / 3.05 s), still.png (held reveal 3.05 s),
  still-mid.png (1.3 s).
- Real-UI full turn (local vite build + preview, /api mocked in the browser with fake answers for every question, 390x844):
  Q4 card -> type 250 -> Lock it in -> animation -> GOLD badge -> result (answer 420 = fake) with the cracked-pop reveal held;
  count 0 -> 250 monotonic, 0 console errors (turn-tootsie-licks.mp4, turn-contact.png). This box is loaded (swiftshader,
  4 shared CPUs), so the screencast drops frames during WebGL, as with earlier approved turns.
- tests/anim.mjs not run: its /api mock uses the bank's real answer, which would put the real answer in its logs/screenshots.

Review (separate fresh reviewer agent, kytheros-review-voxel-animation): SHIP AFTER FIXES, hard rules all pass. Fixes applied:
(1) reveal washed out / centre stayed inside -> halos capped (0.25 / 0.3) and amber, burst gold-only and moved up-left off the face,
    crack widened (front third breaks away), centre pushes ~3 units out with squash-stretch (1.25 -> 1.0), glossier chocolate with a
    light top highlight, smaller centre so a red shell rim frames it;
(2) count landed 0.26 s before the payoff -> count displayed with floor, guess first shows exactly on the crack frame;
(3) tongue wheel read as a pinwheel and strobed -> 3 longer/wider tongue-red wet tongues with groove, taste-bud specks, curled tips
    that bend back on contact; spin decoupled from the count and capped at 2.3 rev/s; wheel moved in front of the machine so it clears it;
(4) weak lollipop silhouette -> stick 1.5 units thick, clamp lowered to ~y 8, shell squashed to 0.92 with a bigger glossy highlight,
    spare wrapped pop stands upright in a wooden block;
(5, cheap bits) blinking antenna light, 3 rising beaker bubbles, softer key shadow (intensity 0.72), contact shadows under the spare and stand.
Leftover: chunk not trimmed (20.3 kB).

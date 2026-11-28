# Kytheros answer animations: LOCAL PROTOTYPE (never deploy)

Magellan question: Daily #12 (Nov 21, 2026), Q3. "Magellan's fleet set out in 1519 with about 270 men to sail around
the world. How many of them made it home on the Victoria in 1522?" Answer: **18 men**.

Run: `cd app && npx vite --port 5288`, then open `http://127.0.0.1:5288/?anim=A` (or B, C). The game API must be
mocked or served locally (record.mjs mocks it). `anim-test.html?anim=A&g=12` plays the animation alone.

## Files (all new, except two lines in main.js)
- `app/src/main.js`: +1 import, +1 line in `submitGuess()`: `await playAnswerAnim(question, result, { index })`, called
  after the result is saved and before the block drops. It does nothing unless the question has an animation AND `?anim=` is set.
- `app/src/anim/index.js`: registry (question matcher → variants) + lazy loader. This is the only file main.js imports.
- `app/src/anim/engine.js` + `anim.css`: full-screen overlay, Kytheros HUD (counter, guess pin meter, captions,
  SAFE/OVER/EXACT stamp), clock, tap-to-skip, reduced-motion, and a manual clock (`?animclock=manual`) for frame-exact recording.
- `app/src/anim/stage3d.js`: three.js renderer, soft shadows, bloom and tilt-shift. `stage2d.js`: chunky low-res canvas.
- `app/src/anim/voxel.js`: voxel mesher with baked per-vertex AO. `models.js`: voxel sprite kit (carrack, sailors,
  chickens, pines, orange trees, palms, houses, Giralda, bunting, lanterns, gulls, GPU-wave ocean, clouds).
- `app/src/anim/voyage.js`: shared route plus crew-count timeline (270 down to 18) with captions. `worldmask.js`: 1° land mask (Natural Earth).
- `app/src/anim/magellan-a.js`: Option A, 3D voxel isometric "Homecoming".
- `app/src/anim/magellan-b.js`: Option B, chunky 2D pixel art "The Long Way Round".
- `app/src/anim/magellan-c.js`: Option C, low-poly toy tabletop "The Captain's Chart".
- `magellan-x-globe.js` and `magellan-x-overboard.js`: two extra voxel takes (`?anim=X1`, `?anim=X2`), not among the three picks.

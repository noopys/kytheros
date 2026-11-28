# 2026-11-23 Q6: trumpet valves
Question: "How many valves does a standard modern trumpet have?" (unit valves). Real answer 3, never shown.
Idea: a gleaming voxel brass trumpet floats under a gold spotlight on a night rooftop jazz stage; it starts as a bare natural horn (no way to change tube length) and one valve (piston + pearl button, flash, ding, note out of the bell) pops on per count, a ta-da wave on the guess. The horn is always built to the PLAYER'S number.
Count UP from 0, stops on the guess. Timing: 3.6 s (count 0.12 -> 2.75 s ease-out; tiny counts use a slower drum-roll); real-UI frame-stepped recording measured 3.83 s (incl. badge 0.25 s hold), same as siblings.
Registry line (index.js):
  { id: 'trumpet', date: '2026-11-23', index: 5, text: /valves.*trumpet/i, from: 0, max: 50, load: () => import('./q6-trumpet.js') },
Checks: real local UI (/tmp/kyt-n23q6-b, vite :5867, /api mocked, fake answer 7), guess 5: 0->5 monotonic, holds on 5, green check, 0 real errors (only a shared Canvas2D willReadFrequently warning). Guess 1 in UI lands on 1; scene-level 0,1,3,7,12 (lite),20,50 all land exactly. Valves at 20-50 read as a comb (acceptable). Guesses > 50 skip the animation via max.
Rough spots: swiftshader only, not real phone GPU; the Daily Dash sign (UI) overlaps top-left of the stage.
Files: q6-trumpet.js, models-n23q6.js. harness/run.mjs (still|rec), prev.mjs.

- Live 2026-11-22 10:32 PM MT: worker version f4cb2ca7 (commit e400a6e). Live still: live-still.png.

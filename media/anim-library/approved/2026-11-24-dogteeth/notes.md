# 2026-11-24 (Kytheros Day 15) Q5: dog teeth
Question: "How many teeth does an adult dog have?" (unit teeth, icon paw). Real answer 42, never shown; the scene is built to the PLAYER'S guess.
Idea: a golden retriever howls at the moon with a gummy, toothless mouth; a voxel tooth pops into the gum line (sparkle + head nudge) on every count, in real dental order (canines, incisors, premolars, molars), then a CHOMP and shine on the guess. Guesses past 42 grow extra taller rows like a shark.
Count UP from 0, stops on the guess. Timing: D 3.6 s (count 0.12 -> 2.75 s ease-out, chomp 2.75-3.15); real-UI frame-stepped recording measured 3.83 s (incl. 0.25 s badge hold), same as siblings.
Registry line (index.js):
  { id: 'dogteeth', date: '2026-11-24', index: 4, text: /teeth.*adult dog|adult dog.*teeth/i, from: 0, max: 126, load: () => import('./n24-dogteeth.js') },
  (index is a guard only; Q5 today, drop or adjust if a current-events question shifts it.)
Checks: real local UI (/tmp/ky-n24-dogteeth, vite :5874, /api mocked, fake answer 38), guess 30: 0->30 monotonic, holds on 30, green check, 0 console errors. Scene-level 0,1,4,12 (lite),42,60,70,126 all land exactly (edge-cases.png). Tiny guesses show only canines etc. so nothing implies 42.
Rough spots: swiftshader only, not real phone GPU; moon is partly cropped by the right edge and the Daily Dash sign overlaps the top-left sky (by design, no important content there).
Files: n24-dogteeth.js, models-n24-dogteeth.js. harness/h-run.mjs (still|rec), prev.mjs/prev.html.

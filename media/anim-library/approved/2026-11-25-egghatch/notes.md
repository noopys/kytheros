# 2026-11-25 (Kytheros Day 16) Q3: egg hatch
Question: "How many days does it take a fertile chicken egg to hatch?" (unit days). Real answer 21 never shown; scene is built to the PLAYER'S guess.
Idea: a brown egg in a straw nest under a heat lamp in a night coop, hen watching. A tear-off calendar flips one page per counted day (pages flutter into a pile); the egg wobbles and cracks in proportion to count/guess (never an absolute day), and the count stops with the shell cap popping off, a chick bursting out, egg tooth glinting.
Count UP from 0, stops on the guess. D = 3.6 s (count 0.12 -> 2.7 s ease-out, hatch at count end +0.03 s); real-UI frame-stepped recording measured 3.83 s (incl. badge hold), same as siblings.
Registry line (index.js):
  { id: 'egghatch', date: '2026-11-25', index: 2, text: /fertile chicken egg.*hatch|egg.*hatch/i, from: 0, max: 400, load: () => import('./n25-egghatch.js') },
Checks: real local UI (/tmp/kyth-n25-egghatch, vite :5537, /api mocked, fake answer 17), guess 14: 0->14 monotonic, lands on 14, green check, hatch on the last count. Scene-level guesses 0,1,3,12 (lite),100,400 land exactly (edge-cases.png); tiny guesses hatch early, big ones show max 60 pages. No scene errors (only the harness canvas2D readback warning; dev-server font 403s fixed by fs.strict=false in the temp copy only).
Rough spots: swiftshader only, not a real phone GPU. Hen is a simple white voxel hen; cap lands off the left edge during fade-out. Dash sign overlaps top-left wall (nothing important there).
Files: n25-egghatch.js (self-contained models), harness/.

# 2026-11-23 Q5: Hundred Years' War ("The Duel That Wouldn't End")
Question: "How many years did the Hundred Years' War actually last?" (unit years). Real answer 116, never shown (harness faked 87, guess 84).
Idea: an English knight (red surcoat, gold lions, red plume) and a French knight (blue, gold fleurs-de-lis, blue plume) trade sword blows under their royal banners
before a night castle while the years tick by: the oaks/ground go summer -> autumn -> snow -> blossom with drifting leaves/snow, and both knights' beards grow longer and whiter
(beard/age = the player's count only, so nothing hints at 116; no end year anywhere). On the guess the blades lock in a last gold-spark clash and everything holds.
Count runs UP from 0, ease-out 0.12 -> 2.75 s (power 1.5/1.8/2.1 by size); 3.6 s with fade in/out; real-UI frame-stepped recording measured 3.83 s (incl. badge hold).
Files: q5-hundredyears.js (createScene, TL, UNIT='YEARS'), models-n23q5.js (knights, helms, beards, swords, shields, banner slices, poles, castle, oak, turf, crescent).
Imports: three, three/examples postprocessing + RoomEnvironment, ./voxel.js, ./models-n23q5.js. No window/location hooks, no preserveDrawingBuffer. Lite: no GTAO/MSAA, 1024 shadow map, fewer flakes.
Registry line for src/anim/index.js:
  { id: 'hundredyears', date: '2026-11-23', index: 4, text: /Hundred Years/i, from: 0, max: 1000, load: () => import('./q5-hundredyears.js') },
Checks (temp copy /tmp/kyt-n23q5-b, vite :5857, real UI 390x844@3x, /api mocked): guess 84 -> count 0..84 monotonic, held at 84, 0 console errors, 3.83 s.
Edge cases (edge-cases png): guesses 0,1,3,12,400,1000 all land exactly on the guess (tiny guess = young brown-bearded knights); lite path rendered OK.
Rough spots: England lion on the shield is a small blob at this voxel size (banners read better); sword blades cross the count text briefly in wind-up; swiftshader only (no real phone GPU).

- Live 2026-11-22 10:32 PM MT: worker version f4cb2ca7 (commit e400a6e). Live still: live-still.png.

# 2026-11-23 Q4: Robert Wadlow ("The Gentle Giant of Alton")
Question: "How tall was Robert Wadlow, the tallest person ever recorded, in inches (rounded down)?" (unit in). Real answer 107, never shown.
Idea: night street in 1930s Alton outside a glowing SHOES shop. An ordinary dad (camel overcoat, fedora) stands by a gold height gauge while
Robert Wadlow (round glasses, slicked hair, pin-striped suit, huge shoes) grows up beside him, one inch per tick of the count. The gauge
arm rides on his head, the camera pulls back, the dad's head tips back and his hat pops off as Robert passes him (66 in). On the guess the
arm locks, gold sparks pop and Robert waves shyly. His head always sits at the player's number, so the scene never hints at the answer.
Count runs UP from 0 and stops on the guess (1 voxel of the template = guess/73 inches; the dad is a fixed 72 in with hat).
Timing: 3.6 s including fade in/out; count 0.12 -> 2.75 s (ease-out, power 1.5 / 1.9 / 2.3 by size), fade-out at 3.32 s. Real-UI frame-stepped
recording measured 3.83 s (includes the badge's 0.25 s hold), same as Sherman.
Files: q4-wadlow.js (exports createScene, TL, UNIT = 'IN'), models-n23q4.js (Wadlow head/body/arms, dad, hat, storefront, street slab, lamp, skyline, crescent).
Imports: three, three/examples postprocessing + RoomEnvironment, ./voxel.js, ./models-n23q4.js. No window/location hooks, no preserveDrawingBuffer.
Lite: no GTAO/MSAA, 1024 shadow map, fewer snow flakes. degrade() turns GTAO off. Built chunk: q4-wadlow-*.js 18.5 kB (7.9 kB gzip), index chunk unchanged.
Registry line for src/anim/index.js:
  { id: 'wadlow', date: '2026-11-23', index: 3, text: /Robert Wadlow/i, from: 0, max: 300, load: () => import('./q4-wadlow.js') },
Checks: full turn in the real local UI (vite :5347, temp copy /tmp/kyt-n23q4, /api mocked in-browser, Playwright fake clock), guess 84 with a FAKE answer of 98:
  count went 0 -> 84 monotonic and held at 84, green check, reveal, NEXT; 0 console errors; 3.83 s measured.
  Edge cases (edge-cases.png): guesses 3, 0, 300 (camera pulls way back) and 1 all land exactly on the guess; lite path rendered OK (still only).
Rough spots: guesses under ~10 show a speck-sized Robert next to the gauge (honest scale, dad looks down); the wave arm overlaps the SHOES sign;
the SHOES sign is partly behind the dad's head and Robert at big guesses. Not tested on a real phone GPU (swiftshader only); recording was non-lite.
Harness: harness/run.mjs (`node h/run.mjs still <prefix> <guess> t1,t2` | `rec <dir> <guess>`), prev.mjs/prev.html = fast scene-only renderer.

- Live 2026-11-22 10:32 PM MT: worker version f4cb2ca7 (commit e400a6e). Live still: live-still.png.

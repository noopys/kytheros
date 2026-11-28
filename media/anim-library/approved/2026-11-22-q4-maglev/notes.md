Question: Daily #13 (Nov 22, 2026) Q4 "What speed did Japan's L0 Series maglev reach in 2015 to set the rail speed record, in km/h?" (unit: km/h). Count goes UP from 0.
Idea: the count works as the L0's speedometer. A voxel JR Central L0 lead car (white body, long 15 m-style nose with the blue chevron
flow lines, small black cockpit window, two blue lines above the windows, plus a trailing intermediate car on wide screens) races left to right
along the Yamanashi U-shaped guideway on viaduct piers, over rice paddies, farmhouses and pines, with Mt. Fuji (snowcap, gullies) behind.
The world scroll speed follows the count (pre-integrated so it's smooth and frame-rate independent). It saturates (1 - e^(-kmh/380)), so a
wild guess still reads well and nothing hints at the answer. The train eases forward and lifts off its wheels (maglev) once moving.
Speed lines appear and stretch as the speed builds. At the guess it holds and cruises at that speed. No text and no logos.
Anim: 3.6 s including fade (count 0.12 to 2.75 s with ease-out p=2.6, fade from 3.32 s). The measured full turn was 3.87 s including the badge HOLD.

Files
- q4-maglev.js: the scene. It exports createScene (an alias of createMaglevScene) and TL.
  Imports only three, three/examples/jsm (EffectComposer, RenderPass, GTAOPass, OutputPass), ./voxel.js, ./models.js, ./models-n22q4.js.
  lite: no GTAO, no MSAA, 1024 shadow map, fewer speed lines. degrade() turns GTAO off. No window hooks, no URL reads, no preserveDrawingBuffer.
- models-n22q4.js: l0Lead, l0Mid, guideway (periodic), ground (periodic paddies + farmhouse + pine), foothills, fuji.
  Imports only ./voxel.js and ./models.js. COPY IT NEXT TO q4-maglev.js.
- Built chunk: q4-maglev-*.js is 8.4 kB (4.3 kB gzip). index-*.js did not grow.

Registry line for /workspace/kytheros/src/anim/index.js:
  { id: 'maglev', date: '2026-11-22', index: 3, text: /L0 Series maglev/i, from: 0, max: 1500, load: () => import('./q4-maglev.js') },

Checks (temp copy /tmp/ky-n22q4, built + vite preview, tests/anim.mjs with DAY=13 DATE=2026-11-22 QI=3 FROM=0 CHUNK=q4-maglev MAX=1500):
the full run passed: scoring/check, over 844/x, exact/star, close/star, tiny 0, above max 1530 (skipped), tap-skip, reduced motion,
the chunk is not prefetched early, and there were no console errors. A later rerun while the box load average was about 40 failed only the length check
(4.7-5.6 s, with few frames rendered). The approved hotdogs scene failed the same way at the same time, so that was machine load, not the scene.
Edge stills: guess 1, max guess 1500, an over guess of 844 with the X badge, and a desktop-wide stage (472x300).
Recording: guess 450, FAKE answer 520 (fact text mocked), 30 fps, 9.67 s full turn, 1170x2532.

Note: the fixed DAILY DASH sign (top-left of the stage) overlaps the left edge of the count during every answer animation
(it covers part of the first digit on 3-4 digit counts). That is production UI, not this scene.
Harness (local only): harness/n22q4.html (scene alone, ?t=&to=&w=&h=&lite=1, served by vite dev from the temp copy), shot.mjs, seq.mjs,
rec.mjs (real built UI with fake clock: full-turn frames, or `rec.mjs <dir> <guess> <fake> <t>` for a still at anim time t).

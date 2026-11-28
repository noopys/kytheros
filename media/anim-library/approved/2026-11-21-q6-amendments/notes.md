Question: Kytheros Daily #12 (Nov 21 2026) Q6 "How many amendments have been made to the US Constitution?" (unit: amendments)
Idea: side-view writing desk; a parchment scroll unrolls L->R out of its roll while a big voxel quill scribbles each
amendment (abstract ink lines, no letters/numerals) and a red wax seal with a gold star plops onto each one. Count climbs
0 -> guess; the quill crawls through the last amendment, the bigger final seal thunks down exactly on the guess (gold
burst), the quill lifts and swings clear. Background: muted Capitol + Washington Monument silhouettes, desk flag, candle,
inkwell, books, clouds, voxel stars.
Anim: 3.6 s incl. fade in/out (count 0.12-2.75 s, ease-out cubic, final seal lands at 2.75 s, fade 3.32-3.6 s).
Recording: guess 19, mock answer 23 (fake; mock fact text), 30 fps, 9.2 s full turn, 1170x2532.
Contract: export createScene({ canvas, W, H, from=0, to, lite }) -> { D, update, render, degrade, dispose }; imports only
three(+examples/jsm), ./voxel.js, ./models.js, ./models-q6.js (which imports only voxel.js/models.js). lite = no GTAO/MSAA,
1024 shadow map. No window/location hooks, no preserveDrawingBuffer. Registry line suggestion:
  { id: 'amendments', date: '2026-11-21', index: 5, text: /amendments.*Constitution/i, from: 0, load: () => import('./q6-amendments.js') },
Seals are grouped above 30 (one seal per ceil(guess/30)); huge guesses work (tested 1, 3, 19, 120, 5000).
Rough spots: guess 1 shows 0 for ~2.6 s then 1 (one long column, honest but slow); clouds scroll and can pass near the
count; first ~0.3 s is very fast (several seals per frame at 30 fps); not tested on a real phone GPU.
Code: /workspace/magellan-anim/app/src/anim/q6-amendments.js + models-q6.js (isolated copy with own node_modules:
/workspace/anim-q6/app, vite.q6.config.js on :5306). Capture: /workspace/anim-q6/q6-shot.mjs, q6-still.mjs, q6-record.mjs.

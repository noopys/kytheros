# Daily #12 Q5: Beatles No. 1s ("Hit Parade")
Question: "How many number-one singles did the Beatles score on the US Billboard Hot 100, still the all-time record?" (unit "No. 1s").
Idea: the Beatles (1964 voxel caricatures: big mop-top heads, grey collarless suits, Paul left-handed on a violin bass,
George on an orange hollow-body, John on a black/white small-body, Ringo behind a black-pearl kit with no logo) play on the
open top deck of a pink tour bus cruising L->R through a night city (two parallax skyline layers, street + lamps scroll).
Each No. 1 is a gold record that flies in from ahead and lands on the trophy stack at the back of the bus (sparkle burst + squash).
Count ticks up 0 -> guess; the bus brakes (nose dip, damped settle) exactly on the guess and the band jumps. 3.6 s incl. fade.
No logos or text in the scene.

Files
- q5-records.js (exports createScene / createRecordsScene, TL, UNIT) + models-q5.js (imports only ./voxel.js + ./models.js).
- q5-records.single.js: same scene with the models inlined; imports only three, three/examples (postprocessing + RoomEnvironment),
  ./voxel.js, ./models.js. Conforms to src/anim/README.md: lite honoured, degrade(), no window/location/URL flags, no preserveDrawingBuffer.
- style-frame-q5.png (still in the real UI, guess 9, t=1.45 s), turn-q5.mp4 (full turn), turn-q5-contact.png.

Details
- Stack cap 22 discs (bigger guesses spread disc thresholds); count formats with commas. Tested guesses 1, 9, 30, 1000: count lands exactly on the guess.
- Techniques: glow voxels in an HDR (>1) MeshBasic bucket so only windows/neon/notes/sparks bloom (UnrealBloom threshold 1.0,
  HalfFloat composer, bloom before OutputPass); bloom blend writes no alpha so the canvas stays transparent over the site sky;
  gold records = metal + RoomEnvironment PMREM env map; GTAO + baked voxel AO; fine-res (0.5) voxels for wheels/records so they
  spin round; cool hemisphere vs warm windows night palette; big-head caricature proportions so faces read on a phone.
- lite: no GTAO/MSAA, 1024 shadow map, quarter-res bloom. degrade(): 1st call drops GTAO, 2nd drops bloom.
- Count label: export UNIT = 'NO.1 HITS' (production inline.js currently shows q.unit uppercased = "NO. 1S").
- Recording uses a fake Q5 answer of 12; the real answer is never shown.
Worker harness (local only): /workspace/magellan-anim/app vite.q5.config.js (port 5305, cacheDir /workspace/anim-q5/.vite-cache),
src/anim/index-q5.js, inline-q5.js; capture: /workspace/anim-q5/still.mjs, record-turn.mjs, finish-turn.sh.

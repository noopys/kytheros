Question: Daily (Nov 22, 2026) Q3, index 2: "Jeanne Calment of France is the oldest person ever whose age has been verified.
How many full years did she live?" (unit: years). Count runs UP from 0 and stops on the guess. The real answer is never shown or hinted.

Idea: "The birthday to end all birthdays." It's night on a Van Gogh café terrace in Arles: blue cobbles, the yellow-striped Café Terrace
awning with a gas lamp, a tricolore on the facade, the Roman arena's two tiers of arches and its medieval tower behind, and a vase of
Van Gogh sunflowers. Jeanne Calment is an affectionate voxel caricature: a big head on a tiny frame, a puffy white curly bouffant, BIG
dark square glasses with tinted lenses and glints (her late-photo look), pearl earrings, pale wrinkled skin, rosy cheeks, a red smile,
a navy coat with a lace collar and a gold brooch, and a little glass of port in her hand. She sits on Van Gogh's yellow rush-seat
chair next to a three-tier lavender-and-pink birthday cake on a Provençal yellow tablecloth. Candles light in a wave from left to right
and tier by tier as YEARS tick up, and the warm glow grows on her face. When the count lands on the guess, the last candle catches,
a gold burst pops over the cake, she turns to the camera with a grin, and she raises her port glass in a toast with a little clink sparkle.
Anim: D = 3.6 s including fades (count 0.12 to 2.75 s with ease-out; power 1.35 for guesses of 12 or less, 1.8 for 40 or less, otherwise 2.4).
Toast at 2.75 s, fade from 3.32 to 3.6 s. On screen it runs 3.87 s, including the shared badge HOLD.
Candles: 40 slots (rings of 20, 13, and 6, plus a centre candle). Each guess of 40 or less gets one candle per year. Above 40, each candle
stands for a few years, and the count runs on its own. Guesses of 7 or less put their candles on the top tier, and the last candle lands
exactly with the count.

Files: q3-calment.js (the scene; exports createScene and UNIT = 'YEARS'), models-n22q3.js (imports only ./voxel.js and ./models.js).
Imports: three, three/examples/jsm (EffectComposer, RenderPass, GTAOPass, OutputPass, RoomEnvironment), ./voxel.js, ./models-n22q3.js.
No window or location reads, no DOM, no preserveDrawingBuffer. The glow dots are THREE.Points made from a DataTexture, so GTAO skips them.
lite: no GTAO and no MSAA, plus a 1024 shadow map. degrade() turns GTAO off. dispose() frees the geometries, materials, and textures.
Built chunk (temp copy): q3-calment-*.js is 17.3 kB (7.7 kB gzip).

Registry line for src/anim/index.js:
  { id: 'calment', date: '2026-11-22', index: 2, text: /Jeanne Calment/i, from: 0, max: 200, load: () => import('./q3-calment.js') },
Copy models-n22q3.js next to q3-calment.js.

Recording: turn-q3-calment.mp4 (1170x2532, 30 fps, 9.4 s): empty card, typing 96, STACK IT, the animation, the green check, the reveal
with a FAKE answer of 109 (mock fact), NEXT. I used the real local UI in the /tmp/ky-n22q3 temp copy (vite on :5323), with /api mocked
in-browser and a Playwright fake clock. The count log ends exactly on 96, and there were 0 console errors.
Stills: style-frame-q3.png (t of about 2.5 s, 95 YEARS), style-frame-q3-toast.png (the toast and badge).
Edge cases (lite / phone path): edge-cases-lite.png shows guesses 5, 1, and 200 (over, red X) and 96 at the toast. Guess 0 shows 0 straight away.
Harness: harness/run.mjs (`node h/run.mjs still <prefix> <guess> t1,t2 [lite]` | `rec <dir> <guess>`). It mocks /api with fake answers.
Rough spots: the café facade on the far left is partly under the Daily Dash sign. With 96+ candles the flames get dense at phone size.
I haven't tested it on a real phone GPU. The swiftshader recording was non-lite, and the lite path was checked with stills only.

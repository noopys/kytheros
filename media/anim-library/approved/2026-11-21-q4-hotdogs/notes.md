Question: Daily #12 (Nov 21, 2026) Q4, Nathan's Hot Dog Eating Contest record (unit: hot dogs). Count runs UP from 0.
Idea: voxel hot dogs ride a conveyor left->right and get tossed into the mouth of a voxel Joey "Jaws" Chestnut caricature
(short dark buzz cut, dark brows, dark goatee + stubble shadow, big wide jaw and toothy grin, white tee with green collar/cuffs and
yellow side stripes, the yellow Mustard Belt slung across his chest with a big gold plate) at a Nathan's-style yellow/green table
on a Coney-style boardwalk at night (Ferris wheel behind). No logos or text. Count ticks 0 -> guess, last bite lands exactly on
the guess, head pops + gold sparkles. Rev 2 (Nov 21, 12:30 MT): generic eater replaced by Chestnut per the real-person rule.
Anim: 3.6 s incl. fade (D = 3.6). Recorded full turn with guess 48 and a FAKE answer of 58 (real answer never shown).

Files
- q4-hotdogs.js: scene. Exports createScene({ canvas, W, H, from, to, lite }) (alias of createHotdogScene) + TL + meta {from:0}.
  Imports only three, three/examples/jsm (EffectComposer, RenderPass, GTAOPass, OutputPass, RoomEnvironment), ./voxel.js, ./models.js, ./models-q4.js.
  lite: no GTAO, no MSAA, 1024 shadow map; degrade() disables GTAO. No window hooks, URL reads or preserveDrawingBuffer.
- models-q4.js: hotdog, eater (Chestnut caricature; head/jaw/body/arm parts), conveyor, table, ferrisWheel, gondola, boardwalk, stringLights.
  Imports only ./voxel.js and ./models.js.
- harness/: local test only (vite.q4.config.js swaps main.js's ./anim/index.js for q4-index.js on port 5304; q4-inline.js = inline.js copy
  that counts up from meta.from, ?t= freeze, ?lite=1; still/seek/record scripts; q4-finish.sh -> mp4 + contact sheet).

Registry line for /workspace/kytheros/src/anim/index.js:
  { id: 'hotdogs', date: '2026-11-21', index: 3, text: /Nathan's Hot Dog/i, from: 0, load: () => import('./q4-hotdogs.js') },
Copy models-q4.js next to it as well.

Checked: guesses 0, 2, 48, 900 (count lands exactly; only up to 10 dogs are visibly eaten, the count runs independently);
lite render; no console errors in the recording.
Integration note: on Q4+ the player is usually scrolled down to the card, so the stage's top (where the count sits) is
off-screen during the animation. The harness scrolls to top before playing; production inline.js should do the same.

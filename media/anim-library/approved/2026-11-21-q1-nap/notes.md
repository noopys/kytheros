Question: Daily #12 (Nov 21, 2026) Q1: Trump-Xi-Putin summit nap, "for roughly how many seconds were his eyes closed?" (unit: seconds)
Idea: "Summit snooze". Generic voxel delegate nods off at a long summit table while a generic speaker drones at a lectern;
Z's drift up-right, a snore bubble breathes, the big hourglass (the game's hourglass icon) drains while the count ticks up
in SECONDS from 0. When the count hits the player's guess he jolts awake ("!", wide eyes), the Z's and bubble pop, sand stops,
and the speaker side-eyes him. Slow camera dolly left->right. No flags, logos or likeness of real people.
Anim: 3.6 s incl. fade (count 0.12-2.75 s, wake at 2.75, fade 3.32-3.6). Tap skips (inline.js).
Count ease: cubic ease-out, softened (power 1.6) for guesses <= 30 and 2.2 for <= 300 so small second counts tick visibly.
Files: q1-nap.js (scene; exports createScene + createNapScene + TL), models-q1.js (imports only ./voxel.js, ./models.js).
  Live dev copies: /workspace/magellan-anim/app/src/anim/q1-nap.js, models-q1.js. Contract: createScene({canvas,W,H,from,to,lite}),
  lite = no GTAO/MSAA + 1024 shadow map, degrade() disables GTAO, no window/location/preserveDrawingBuffer.
  Registry line suggestion: { id: 'nap', date: '2026-11-21', index: 0, text: /nodding off/i, from: 0, load: () => import('./q1-nap.js') }
Recordings (fake answer 7, mock fact; real answer never shown): turn-q1-g6.mp4 (guess 6, scores +86, 8.9 s),
  turn-q1-g12-over.mp4 (guess 12, crumble). Stills: style-frame-q1.png (asleep, t=2.4), style-frame-q1-wake.png (t=3.05).
Test harness (local only): app/q1.html + src/q1-main.gen.js + src/anim/q1-hook.js + q1-inline.js, vite.q1.config.js (:5301),
  /workspace/anim-q1/still-q1.mjs, record-q1.mjs, finish-q1.sh.
Rough spots: stack piece not made (separate worker); not tested on a real phone / lite path only code-reviewed; for small
  guesses the count reaches its value ~0.3-0.5 s before the wake beat; Z's can slightly overlap at their spawn point.

Update (Nov 21, after Logan's review): the sleeping delegate is now an affectionate voxel Trump caricature (trumpHead() in
models-q1.js): swept blond hair with a front swoop, orange-tan skin with paler skin round the eyes, squint and pursed mouth
asleep, wide eyes on the wake beat, navy suit, white shirt, long wide red tie. The speaker stays generic. Timing, contract,
lite mode and count behaviour are unchanged. style-frame-q1.png, style-frame-q1-wake.png, turn-q1-g6.mp4 and contact-g6.png
were re-rendered (fake answer 7, guess 6). turn-q1-g12-over.mp4 / contact-g12.png still show the earlier generic delegate.

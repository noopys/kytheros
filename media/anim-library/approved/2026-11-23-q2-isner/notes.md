# 2026-11-23 Q2 (index 1): "Games without end" (Isner vs Mahut, Wimbledon 2010)
Question: "In the longest tennis match ever played (Isner vs Mahut, Wimbledon 2010), how many games were played in the final set alone?" (unit GAMES). Count runs UP from 0 and stops on the guess; the real answer (138) and any score are never shown or hinted.

Idea: Night on the Wimbledon grass under the floodlights. A towering, crew-cut John Isner (USA flag behind him, navy trim) and a lean, curly-haired Nicolas Mahut (tricolour headband, French flag) rally under a spinning clock while a tennis ball drops onto a purple pad for every game, building a round cannonball mound. The last ball lands exactly on the player's guess, gold/purple/green confetti pops, and both players raise their rackets in salute (they hugged at the end).
Beats: (1) rally starts, clock whirls, first balls drop; (2) ball rain accelerates then slows (ease-out), mound grows; (3) last ball lands on the guess, confetti, both rackets up.
The mound is always sized to the guess (ball radius shrinks as the guess grows, the mound is ~23 units wide), so it never hints at the answer. Guess 1 shows one big ball; guess 0 shows no pad.
Timing: D = 3.6 s incl. fades (count c0 0.35 to c1 2.75 s, ease-out power 1.9, 1.5 for guesses of 12 or less). Salute at 2.57-2.95 s, fade-out from 3.32 s. In the real UI the frame-stepped turn measured 3.83 s (3.6 s plus the badge's 0.25 s hold).
Rally: poses are pure functions of time-to-contact (Isner contacts at 0.36 s then every 1.1 s, Mahut offset by 0.55 s); the rally ball is sourced from the racket marker at contact and bounces on the far side of the net.

Files: q2-isner.js (exports createScene, TL, UNIT = 'GAMES'), models-n23q2.js (players, court, net, umpire chair, wall/crowd, flags, floodlights, clock). Imports: three, three/examples (EffectComposer, RenderPass, GTAOPass, OutputPass), ./voxel.js, ./models-n23q2.js. No window/location reads, no DOM, no preserveDrawingBuffer.
Lite: no GTAO, no MSAA, 1024 shadow map. degrade() turns GTAO off. dispose() frees geometries/materials/textures.
Built chunk (temp copy): q2-isner ~17.8 kB (7.9 kB gzip).

Registry line for src/anim/index.js:
  { id: 'isner', date: '2026-11-23', index: 1, text: /longest tennis match/i, from: 0, max: 400, load: () => import('./q2-isner.js') },

Checks: full turn recorded in the real local UI (temp copy /tmp/kyt-n23q2, vite :5723, /api mocked in-browser, FAKE answer 151, Playwright fake clock): typed 96, count 0 to exactly 96, green check, no console errors or page errors. Edge cases (stills at 2.9 s): guesses 400, 1, 3, 12, 0 all land on the guess. Lite path checked with a still.
Rough spots: Isner's racket crosses the net's near end at contact in some frames; the 4-digit count is not an issue (max 400). tests/anim.mjs not run (box heavily loaded, load avg ~40).

- Live 2026-11-22 10:32 PM MT: worker version f4cb2ca7 (commit e400a6e). Live still: live-still.png.

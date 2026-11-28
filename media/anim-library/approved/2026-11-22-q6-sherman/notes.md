# 2026-11-22 Q6: General Sherman ("Measuring General Sherman")
Question: "How tall is General Sherman, the largest known living single-stem tree, in feet?" (unit ft)
Idea: General Sherman in its fenced grove at night (ranger in a campaign hat + tourists at the rail for scale). A gold
surveyor's ruler climbs from the roots and the camera rises with it while pulling back. Feet tick up from 0; the dashed gold
level line lands exactly on the treetop at the guess, sparks burst, and the crown shivers. The tree is always built so its
tip sits at the player's number, so the scene never hints at the answer. At the end the whole sequoia is in frame:
massive fibrous cinnamon-red trunk with a root flare and fire scar, bare lower 40%, crooked limbs, dense blue-green
foliage, silver dead snags at the top, and navy-fogged grove sequoias and firs behind it.
Timing: 3.6 s including fade in/out. The count runs 0.12 to 2.75 s with an ease-out (power 2.6), then holds; fade-out
starts at 3.32 s. In the real UI the frame-stepped recording measured 3.83 s, including the badge's 0.25 s hold.
Scale: 1 world unit = 1 ft, and the 180-voxel template is scaled by guess/180. People stay life-size (6 ft), so small
guesses show a tiny sapling between the ranger and the tourists. Guesses under 30 ft get no fence. A guess of 0 shows a
sequoia cone on the ground.
Files: q6-sherman.js (exports createScene / createShermanScene, TL), models-n22q6.js (sequoia template, ranger, tourist,
fence ring, cone). Imports: three, three/examples postprocessing, ./voxel.js, ./models.js, ./models-n22q6.js.
Lite mode drops GTAO and MSAA and uses a 1024 shadow map. degrade() turns off GTAO. No window/location hooks and no
preserveDrawingBuffer.
Registry line:
  { id: 'sherman', date: '2026-11-22', index: 5, text: /General Sherman/i, from: 0, max: 1500, load: () => import('./q6-sherman.js') },
Checks: full turn in the real local UI with guess 230 and a FAKE answer of 320. The count went 0 to 230, the green check
badge appeared, and there were no page errors. Stills cover guesses 0, 1, 3, 12, 24, 230 and 1500 (edge-cases.png) plus
lite mode. The built chunk is q6-sherman ~12.4 KB (includes models-n22q6). tests/anim.mjs was not run because the box was
heavily loaded.
Known: a 4-digit count like "1,500 FT" is partly covered by the site's Daily Dash sign (site UI, not this scene).
Harness (temp only): /tmp/ky-n22q6 (copy with registry line + still/record hooks in its own inline.js), cap/still.mjs, cap/record.mjs.

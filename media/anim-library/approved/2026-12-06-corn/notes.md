# 2026-12-06 Day 27 Q5 "Corn kernels" (d06-corn.js), progress index 5 / question index 4
Question: How many kernels are on an average ear of corn? (real answer 800 not used in captures; full-turn video: guess 700, fake answer 1,040)

Idea: a big voxel ear of corn (green husk peeled down, silk tuft on top) floats over a wooden table and turns slowly. It starts as a bare pale cob; gold kernels (16 rows x 22 rings, instanced) pop on base-to-tip with a squash-and-glint, and the ear is exactly full at the guess (fill is relative to the guess, so nothing hints at the real number). At the guess a butter pat drops on, the ear hops, steam and a golden burst fire. Butter dish + salt shaker on the table.

Registry line: { id: 'corn-kernels', date: '2026-12-06', index: 4, text: /kernels are on an average ear of corn/i, from: 0, load: () => import('./d06-corn.js') },
No `max`. D 3.5 s (count 0.3-2.2, butter 2.2-2.4, fade 3.22-3.5). UNIT 'KERNELS', FORMAT k/M/B/T.

Checks: edge harness full+lite, guess 0,1,700,1e9,1e15: last == guess, monotonic, no NaN, D 3.5, errors none (edge.log). tests/anim.mjs QUICK+BADGES (DAY=27 QI=4 CHUNK=d06-corn): animation starts, count visible, chunk lazy (10.7 kB), no console errors; stage-restored/badge/length assertions fail on this loaded (load avg 20-40) swiftshader box exactly as for other shipped scenes (measured length 0.00 s); the recorded real-UI turn shows full count 0->700, game badge, fake answer 1,040 and restored stage, 0 errors.

Self-review (builder = reviewer; no separate reviewer executor was available in this run, so this was a checklist pass on rendered frames at 390x844@3x against the d03 feedback lessons): recognition at phone size without text: yellow kernelled ear + green husk + silk + butter = corn on the cob. 25% vs 75% frames clearly different (bare pale cob vs gold kernels; fill visibly bottom-up). Unfilled kernels are clearly empty (pale cob), not hinted by the real answer. Hard rules: plays for any guess (no max), counter lands on guess, no real-answer leak, no UI hooks. Fixes made after first render: kernels fused into stripes -> narrowed/shortened so individual kernels show; ear/husk dipped through the table -> raised; props cropped -> moved in; butter pale/white -> made butter yellow.
Leftover polish (not blockers): husk leaves read slightly blobby; salt shaker is plain.

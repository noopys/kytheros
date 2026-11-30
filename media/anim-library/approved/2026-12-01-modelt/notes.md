# 2026-12-01 (Kytheros Day 22) Q4 (index 3): "How many Ford Model Ts were built, to the nearest million?" (unit million cars)
Idea: Highland Park assembly line: one black Model T body drops from the hoist onto a chassis per count and the conveyor advances; honk puff + bounce on the guess. Visual cap 40 cars; count runs to any guess.
Registry: { id: 'modelt', date: '2026-12-01', index: 3, text: /Ford Model Ts were built/i, from: 0, load: () => import('./d01-modelt.js') } (no max)
Scene: src/anim/d01-modelt.js (+ shared ./n27-rig.js, ./d01-pixfont.js). D 3.45. Shipped in 0ceb3f4.
Tests: edge checker h/cc2 (guesses 0,1,2,3,7,30,400,9999,1e6,1e9,1e15, full + lite): last count == guess, monotonic, no NaN, seek-safe, 0 errors. Real-UI full turn (local, /api mocked, fake answer 19, guess 12): lands on 12, result card, 0 console errors -> turn-modelt.mp4 / turn-contact.png / still.png.
Review: self-review against kytheros-review-voxel-animation criteria on stills + full-turn video (no separate reviewer agent available). Recognition checked at phone size; clear of counter and Daily Dash sign; plays for any guess.

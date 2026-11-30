# 2026-12-01 (Kytheros Day 22) Q3 (index 2): "How many points does the maple leaf on Canada's flag have?" (unit points)
Idea: Parliament Hill at dusk (Peace Tower, Centre Block): the big Canadian flag's leaf grows one point per count (laid out for min(guess,48) points); a Mountie in red serge snaps a salute on the guess; red/white burst.
Registry: { id: 'mapleleaf', date: '2026-12-01', index: 2, text: /maple leaf on Canada.s flag/i, from: 0, load: () => import('./d01-mapleleaf.js') } (no max)
Scene: src/anim/d01-mapleleaf.js (+ shared ./n27-rig.js, ./d01-pixfont.js). D 3.45. Shipped in 87b7c29.
Tests: edge checker h/cc2 (guesses 0,1,2,3,7,30,400,9999,1e6,1e9,1e15, full + lite): last count == guess, monotonic, no NaN, seek-safe, 0 errors. Real-UI full turn (local, /api mocked, fake answer 9, guess 7): lands on 7, result card, 0 console errors -> turn-mapleleaf.mp4 / turn-contact.png / still.png.
Review: self-review against kytheros-review-voxel-animation criteria on stills + full-turn video (no separate reviewer agent available). Recognition checked at phone size; clear of counter and Daily Dash sign; plays for any guess.

# 2026-12-01 (Kytheros Day 22) Q2 (index 1): "How many countries are in the European Union?" (unit countries)
Idea: Brussels at dusk in front of the Berlaymont: one EU flag runs up a flagpole per count tick along a scrolling row of poles; gold finial glint per arrival, star burst on the guess. Visuals capped at 40 poles / 22 parallax; the count still runs to any guess.
Registry: { id: 'euflags', date: '2026-12-01', index: 1, text: /countries are in the European Union/i, from: 0, load: () => import('./d01-euflags.js') } (no max)
Scene: src/anim/d01-euflags.js (+ shared ./n27-rig.js, ./d01-pixfont.js). D 3.45. Shipped in e1ca6ea.
Tests: edge checker h/cc2 (guesses 0,1,2,3,7,30,400,9999,1e6,1e9,1e15, full + lite): last count == guess, monotonic, no NaN, seek-safe, 0 errors. Real-UI full turn (local, /api mocked, fake answer 31, guess 23): lands on 23, result card, 0 console errors -> turn-euflags.mp4 / turn-contact.png / still.png.
Review: self-review against kytheros-review-voxel-animation criteria on stills + full-turn video (no separate reviewer agent available). Recognition checked at phone size; clear of counter and Daily Dash sign; plays for any guess.

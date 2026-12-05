# 2026-12-03 Q1 (index 0) Spotify Audio Twin - REVIEW READY
Question: "Spotify Wrapped says you have a secret \"Audio Twin\" abroad ... how many monthly users must you search?" (unit million users). Real answer 788 is never used.
Idea: a purple-hoodie listener with glowing green headphones ("You") and an identical-outfit twin (dim silhouette + gold "?" since Wrapped never says who) stand on an equalizer slab either side of a spinning voxel Earth topped by the voxel Spotify logo. Count = users searched: green pins pop on the continents in proportion to count/guess (relative, no leak). On landing the twin lights up, headphone cord lights between them, both hop with music notes.
Files (work copy /workspace/kytheros-anim-library/work/d03-spotify-audio-twin-gb):
- Scene: /workspace/kytheros-anim-library/work/d03-spotify-audio-twin-gb/media/anim-library/approved/2026-12-03-spotify-audio-twin/d03-spotify-audio-twin.js (= src/anim/d03-spotify-audio-twin.js in the work copy; imports three, three/examples, ./voxel.js only)
- Still (390x844 UI, DPR2, count landed on fake guess 650): /workspace/kytheros-anim-library/work/d03-spotify-audio-twin-gb/media/anim-library/approved/2026-12-03-spotify-audio-twin/still.png ; mid-count: still-mid.png
- Full-turn video (19 s, typing, Stack It, anim, result, next question): /workspace/kytheros-anim-library/work/d03-spotify-audio-twin-gb/media/anim-library/approved/2026-12-03-spotify-audio-twin/turn-spotify-audio-twin.mp4 ; contact sheet turn-contact.png
- Edge cases (0, 3, 1e12, lite phone mode): /workspace/kytheros-anim-library/work/d03-spotify-audio-twin-gb/media/anim-library/approved/2026-12-03-spotify-audio-twin/edge-cases.png ; harness: harness-run.mjs
Registry line (add to SCENES in src/anim/index.js, no max):
  { id: 'spotify-audio-twin', date: '2026-12-03', index: 0, text: /Audio Twin/i, from: 0, load: () => import('./d03-spotify-audio-twin.js') },
Exports UNIT = 'MILLION USERS', FORMAT (k/M/B/T ticks). D 3.5 s, count 0.3-2.6, fade 3.22-3.5.
Tests run: real local UI via vite (/api mocked in browser only, FAKE answer 1200 and guess 650; never the real 788): count 0 -> 650 lands exactly on the guess, result card, next question, 0 console errors (full turn). Guess 0, 3 and 1,000,000,000,000 (counter shows 648B -> 1T) and lite (touch/mobile) all end on the guess with 0 errors. vite build ok. Not run: tests/anim.mjs (uses worker/questions.json bank, not daily sets), reduced-motion (handled by existing index.js skip).
Self-check hard rules: Spotify logo + headphones + Earth + "?" twin recognizable at phone size (no named real person); plays for any guess, no max; counter lands on guess; no answer leak; ~3.5 s; room for badge (counter top, logo below it).
Optional polish for reviewer: pins read small on the dark side of the globe; cable behind globe is subtle.

Independent review (Game bot, Dec 2 09:08 PT): hard rules PASS. Leftover polish: flatter logo lifted off the globe; optional Wrapped card; dark-side pins still faint.

2026-12-02 10:10 MT: question retitled to "To the nearest million, how many monthly users does Spotify have?" Registry match updated. Scene: both listeners lit, gold "?" hidden so it reads as Spotify monthly users (no Audio Twin / Wrapped).

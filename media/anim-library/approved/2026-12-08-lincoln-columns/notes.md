# 2026-12-08 Day 29 Q5 — "Lincoln Memorial columns" (d08-lincoln-columns.js)
Question: How many Doric columns ring the outside of the Lincoln Memorial?
(real answer 36 never used in captures; full-turn video: guess 480, fake answer 50)

One-line idea: night at the Lincoln Memorial: a tall stovepipe-hatted, bearded voxel Lincoln jogs along the colonnade (stylobate steps, Doric columns, triglyph frieze, attic) while the temple scrolls past; every column he passes lights gold, one per count tick, the giant seated Lincoln statue slides away behind him, and at the guess he stops between the last lit and next dark column, spins to face us and waves his stovepipe hat as the lit colonnade flares. The colonnade is an endless periodic row, so nothing hints at the real number.

Registry line:
  { id: 'lincoln-columns', date: '2026-12-08', index: 4, text: /Doric columns ring the outside of the Lincoln Memorial/i, from: 0, load: () => import('./d08-lincoln-columns.js') },
No `max`. UNIT 'COLUMNS'. Columns that visibly pass are capped at 24 (bounded cost, no strobing); counter always runs to the real guess (k/M/B/T formatting).

Checks:
- Harness createScene guess 0 / 3 / 1e12 / lite 37: counts monotonic, last == guess, no errors (edge-*.png).
- Real-UI full turn (mocked /api, 390x844, fake answer 50): type 480 -> Lock it in -> animation (125 frames @30 fps incl. badge hold = 4.17 s) -> OVER -> result -> next; count lands on 480; 0 errors (turn-lincoln-columns.mp4, turn-contact.png).
- tests/anim.mjs (local build, DAY=29 DATE=2026-12-08 QI=4 FROM=0 CHUNK=d08-lincoln-columns QUICK=1): normal result ok, count 0 -> guess ok, chunk lazy + fetched ok, no console errors; stage-restored / anim-length / badge assertions FAIL on the heavily loaded swiftshader box (load avg ~35) exactly as in prior days' notes; the recorded video shows badge and restored stage. Chunk 13.2 kB (6.2 kB gz).

Review (self-applied kytheros-review-voxel-animation criteria; no separate reviewer agent available): Hard rules PASS (Lincoln + Lincoln Memorial both shown recognizably: stovepipe hat, chin beard, bow tie, seated marble statue, Doric colonnade; no max; plays 0/3/1e12/lite; real answer absent).
Fixed during review: blown-out white marble -> lowered key/hemi/env + darker night palette so lit gold vs dim blue reads; hat too tall -> shorter crown; hat-wave pose covered the face -> brows/hair trimmed so eyes+nose+beard read; statue washed out -> darker marble tones; Lincoln small -> 1.25x and 3/4 turn; opening held 0.6 s so the statue is seen.
Known polish (proposals): fluting is subtle at phone size; statue head still small.

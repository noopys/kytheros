# 2026-12-08 Day 29 Q6 — "Shuttlecock feathers" (d08-shuttlecock.js)
Question: How many feathers are on a feather badminton shuttlecock?
(real answer never used in saved media; full-turn capture uses guess 11, fake answer 22)

One-line idea: a giant feather shuttlecock (white kidskin cork dome, navy/red tape band, tan cork top) stands on a green badminton court in front of the net, a racket leaning by the net and a blue shuttle tube on the floor; one white goose feather tumbles in from the left and plugs into the cork per count step (evenly spaced ring shaped only by the guess, golden-ratio arrival order, capped at 24 drawn; counter runs to the real guess in k/M/B/T), each with a puff of down and a small squash. At the guess the two binding threads wrap the skirt, the shuttle pops up and does a cork-first flip like a real shot, lands upright with a court-dust puff, feathers glow warm and a gold sparkle burst fires.

Registry line:
  { id: 'shuttlecock', date: '2026-12-08', index: 5, text: /feathers are on a feather badminton shuttlecock/i, from: 0, load: () => import('./d08-shuttlecock.js') },
No `max`. D 3.5 s (count 0.3-2.2 ease-out, threads 2.15-2.4, hop/flip 2.32-2.92, glow 2.75+, burst 2.82-3.45, fade 3.22-3.5). UNIT 'FEATHERS', UNIT1 'FEATHER', FORMAT k/M/B/T. Chunk 12.7 kB (6.0 kB gz).

Checks:
- Edge harness (full + lite) guess 0 / 1 / 700 / 1e9 / 1e15: last count == guess, monotonic, no NaN, D 3.5, degrade+dispose OK, 0 errors (edge-cases.png: 0, 1 mid/end, 1e9 mid "854M"/end "1B", lite 11).
- Deterministic 30 fps scene capture, guess 11: scene-30fps-guess11.mp4, scene-sheet.png (frames 0.2-3.4 s).
- Real-UI full turn (local vite build, /api mocked in the browser, fake answers, 390x844): type 11 -> Lock it in -> animation -> GOLD tier badge -> result -> next; 0 console errors. still-ui.png / still-ui-mid.png at 390x844@3x, turn-contact.png (mid / badge / result), turn-shuttlecock.mp4 (flow proof; playwright screencast on this loaded swiftshader box shows scaled frames during WebGL, same as earlier approved turns).
- tests/anim.mjs (DAY=29 DATE=2026-12-08 QI=5 FROM=0 CHUNK=d08-shuttlecock QUICK=1, local preview): animation starts, count visible, count 0 -> guess, chunk lazy (not before Q3), anim chunk fetched, no console errors; badge-popped / stage-restored / anim-length / result-badge asserts fail on this box at load ~33 under swiftshader (measured length 0.00 s), same as previously shipped scenes. Log: anim-test.log.

Review (kytheros-review-voxel-animation checklist; fresh-eyes pass by the builder on the stills, sheet and video — no separate reviewer agent available on the box):
Hard rules: plays for any guess (no max), counter lands on the guess, fake answer in video, real answer not hinted (ring size depends only on the guess), recognizable at phone size with the question hidden (cork + feather skirt + net + racket reads "badminton shuttlecock"). PASS.
Ranked fixes made: (1) shuttle too small / racket cropped off the right edge -> shuttle scaled 1.3x as the hero, racket scaled and moved inside frame leaning by the net; (2) flip pushed the feather tips through the court -> flip pivot raised to the skirt's centre and hop timed so the inverted shuttle clears the floor; (3) white feathers lost contrast against the warm halo -> halo dimmed and warmed so the skirt pops; (4) empty navy band under the court -> court extended forward with a second line; (5) landing had no contact cue -> court dust puff on touchdown and a small squash.
Leftover polish (proposals): racket rests in front of the net tape rather than visibly touching it; feather vanes could overlap more like a real skirt at high guesses.

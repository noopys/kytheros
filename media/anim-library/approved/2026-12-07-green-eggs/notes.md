# 2026-12-07 Day 28 Q2 — "Green Eggs and Ham" (d07-green-eggs.js)
Question: Dr. Seuss wrote Green Eggs and Ham on a bet, using only how many different words?
(real answer never used in captures; full-turn video: guess 30, fake answer 70)

One-line idea: on a striped Seuss hill under curly truffula-style trees, Sam-I-Am (orange fur, tall red hat) holds out a platter of frilly green eggs and a green ham with a bone; an open book in front of him flips and one word tile flies out per count step (capped at 16, count runs to the real guess) stacking into a curly Seussian tower. At the guess the tower wobbles, Sam hops and offers the platter, paper puffs and a sparkle burst fire.

Registry line:
  { id: 'green-eggs', date: '2026-12-07', index: 1, text: /Green Eggs and Ham on a bet/i, from: 0, load: () => import('./d07-green-eggs.js') },
No `max`. UNIT 'WORDS' / UNIT1 'WORD'.

Checks:
- Harness createScene guess 0 / 1 / 999,999,999,999 / lite 37: counts monotonic, last == guess, no errors (edge-*.png).
- Real-UI full turn (mocked /api, 390x844, fake answer, never the real one): type guess -> Lock it in -> animation -> reveal -> result; count lands on the guess (turn-*.mp4, turn-contact.png).
- tests/anim.mjs (local build via vite preview, DAY=28 DATE=2026-12-07 FROM=0 QUICK=1): animation starts, count visible, count 0->guess ok, lazy chunk ok (not loaded before Q3), no console errors; badge-popped / stage-restored / anim-length assertions FAIL on this loaded swiftshader box exactly as for previously shipped scenes (stage-restored fails even on questions with no scene).
Review (kytheros-review-voxel-animation checklist; separate fresh-eyes pass by the builder, no separate reviewer agent available on the box):
Hard rules: count lands on guess, fake answer in video, no `max`, plays at 0/1/1e12/lite, D 3.5 s, real answer never shown. PASS.
Ranked fixes made: (1) hat covered Sam's eyes -> raised hat; (2) platter clipped his head -> moved to the left arm toward the camera; (3) eggs unreadable -> frilly pale-green whites, deep-green yolks on a blue-grey plate; (4) tower too tall/stiff -> CAP 16, curl; (5) tiles and paper puffs fired before the count started -> gated on the count start; ground holes from the hill fixed.
Leftover polish (proposals): Sam's eyes tracking the tower; a tiny "I AM SAM" sign.
Shipped: commit 99eebad, live version f154ed00-26d6-4457-896c-7cf3015ade60 (10:08 AM MT Dec 6).

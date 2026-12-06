# 2026-12-07 Day 28 Q3 — "Sap to syrup" (d07-maple-sap.js)
Question: On average, how many gallons of maple sap must be boiled down to make one gallon of syrup?
(real answer never used in captures; full-turn video: guess 18, fake answer 25)

One-line idea: a snowy sugarbush at dusk: a tapped maple with a lidded bucket, a brick-arch evaporator with a steaming pan and glowing firebox, and a white syrup jug with a red cap and a maple-leaf label on a stump. One sap pail hops in and pours into the pan per count step (capped at 14, count runs to the real guess), then lands on a growing pyramid of empties while the jug's amber window fills with the count's progress. At the guess the jug hops and glows, steam billows and a gold sparkle fires.

Registry line:
  { id: 'maple-sap', date: '2026-12-07', index: 2, text: /gallons of maple sap/i, from: 0, load: () => import('./d07-maple-sap.js') },
No `max`. UNIT 'GALLONS' / UNIT1 'GALLON'.

Checks:
- Harness createScene guess 0 / 1 / 999,999,999,999 / lite 37: counts monotonic, last == guess, no errors (edge-*.png).
- Real-UI full turn (mocked /api, 390x844, fake answer, never the real one): type guess -> Lock it in -> animation -> reveal -> result; count lands on the guess (turn-*.mp4, turn-contact.png).
- tests/anim.mjs (local build via vite preview, DAY=28 DATE=2026-12-07 FROM=0 QUICK=1): animation starts, count visible, count 0->guess ok, lazy chunk ok (not loaded before Q3), no console errors; badge-popped / stage-restored / anim-length assertions FAIL on this loaded swiftshader box exactly as for previously shipped scenes (stage-restored fails even on questions with no scene).
Review (kytheros-review-voxel-animation checklist; separate fresh-eyes pass by the builder, no separate reviewer agent available on the box):
Hard rules: count lands on guess, fake answer in video, no `max`, plays at 0/1/1e12/lite, D 3.5 s, real answer never shown. PASS.
Ranked fixes made: (1) steam read as snowfall dots -> three soft layered puff sizes that grow as they rise; (2) empty pails nested into a pillar -> pyramid; (3) label hid the fill -> taller jug with fill window above the label; (4) maple leaf unclear -> redrawn; (5) finale spin hid the label -> hop + wiggle; noisy bail handles removed; first pail's hop window clamped so it never inverts.
Leftover polish (proposals): sap drip from the tap; a few falling snowflakes.
Shipped: commit 99eebad, live version f154ed00-26d6-4457-896c-7cf3015ade60 (10:08 AM MT Dec 6).

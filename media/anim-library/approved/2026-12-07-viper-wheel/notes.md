# 2026-12-07 Day 28 Q1 — "Moon wheel for sale" (d07-viper-wheel.js)
Question: A NASA contractor stole a wheel off a moon rover and listed it on Facebook Marketplace. How many dollars was he asking?
(real answer never used in captures; full-turn video: guess $1,500, fake answer $3,100)

One-line idea: on grey moon regolith under the Earth, NASA's VIPER rover (foil-gold body, dark solar panels, mast with a two-eyed camera head and headlights) slumps on a rock where its front wheel used to be; the stolen chevron-tread wheel stands in front of a giant phone showing a Marketplace-style listing (blue header, storefront icon, wheel photo, price bar, blue message button) with a cardboard "$" price tag swinging from its rim. One green dollar bill flutters onto a pile per count step (capped at 18; count runs to the real guess), each pinging a red notification dot. At the guess the wheel hops and rolls a full turn, the tag flips, the screen flashes, the rover blinks its headlights, dust puffs and a gold sparkle burst fires.

Registry line (src/anim/index.js):
  { id: 'viper-wheel', date: '2026-12-07', index: 0, text: /stole a wheel off a moon rover/i, from: 0, load: () => import('./d07-viper-wheel.js') },
No `max`. D 3.5 s (count 0.3-2.2 easeOutCubic, finale 2.25-2.9, fade 3.22-3.5). UNIT '' + FORMAT '$1,234' / '$1.2M' / '$1T' (rolls up a unit at 1000). Chunk ~14.8 kB.

Checks:
- Recognition (question hidden, phone size): moon + Earth, rover with camera mast, big rover wheel with price tag, phone listing, cash pile = "moon rover wheel for sale online". PASS.
- Harness createScene guess 0 / 1 / 7 / 999,999,999,999 / lite 640: counts monotonic, last == guess ($1T for the huge one), no errors (edge-*.png).
- Real-UI full turn (mocked /api, 390x844, fake answer 3100): empty card -> type 1500 -> Lock it in -> animation -> Silver reveal -> result -> next; 0 console errors; count lands on $1,500 (turn-viper-wheel.mp4, turn-contact.png).
- tests/anim.mjs (local build via vite preview, DAY=28 DATE=2026-12-07 QI=0 FROM=0 CHUNK=d07-viper-wheel FMT=usd QUICK=1): animation starts, count visible, count 0->guess ok, lazy chunk ok, no console errors; badge-popped / stage-restored / anim-length assertions FAIL on this loaded swiftshader box (load avg ~20) exactly as for previously shipped scenes; the recorded real-UI video shows the reveal and the restored stage.

Review (kytheros-review-voxel-animation checklist; separate fresh-eyes pass by the builder, no separate reviewer agent available on the box):
Hard rules: count lands on guess, fake answer in video, no `max`, plays at 0/1/1e12/lite, 3.5 s, no leak of the real price. PASS.
Ranked fixes made: (1) wheel spokes read as noise at phone size -> thick straight spokes, dark tread band, 14 chevron grousers; (2) whole scene too small with empty sky -> VW 88->74, Earth moved out from under the counter, ground extended so no slab edge shows; (3) price tag "$" illegible -> bigger tag with a 5x5 "$"; (4) bills fell before the count started and landed dead -> fall starts at the count, small landing bounce; (5) rover's missing corner unclear -> stronger slump onto the rock.
Leftover polish (proposals): a faint Marketplace-blue rim light on the wheel from the phone screen; a footprint trail beside the wheel track.

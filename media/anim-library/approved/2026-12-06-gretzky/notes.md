# 2026-12-06 Day 27 Q2 — "Gretzky's goals" (d06-gretzky.js)
Question: How many regular-season goals did Wayne Gretzky score in the NHL? (real answer 894 never used in captures; full-turn video: guess 610, fake answer 700)

One-line idea: voxel Wayne Gretzky (blond feathered hair, boyish grin, Oilers blue/orange sweater with oil-drop logo, sweater tucked into the right hip, skates, stick) snaps a puck per count step into a red goal while the rink boards/crowd scroll left; each goal rattles the net, flashes the red lamp and adds to the pile in the net; the retired #99 banner hangs behind. At the guess he coasts to a stop, turns to the camera, stick and fist up, confetti + sparkle burst, lamp flashing, banner glow.

Registry line (src/anim/index.js):
  { id: 'gretzky-goals', date: '2026-12-06', index: 1, text: /regular-season goals did Wayne Gretzky/i, from: 0, load: () => import('./d06-gretzky.js') },
No `max`. D 3.5 s (count 0.3-2.35 s, finale 2.35-3.0, fade 3.22-3.5). UNIT 'GOALS', FORMAT in k/M/B/T. Pucks capped at 40 (28 lite); the counter runs to the real guess. No 894 anywhere in the scene.

Checks:
- Recognition (question hidden, phone size): blond mullet + Oilers jersey with logo + #99 banner + hockey net/pucks = Gretzky. PASS.
- Harness createScene at guess 0, 3, 640, 1e12 (counter 1T), lite: counts monotonic, last == guess, no errors (edge-cases.png).
- Real-UI full turn (mocked /api, 390x844, fake answer 700): empty card -> type 610 -> Stack It -> animation -> 87/100 badge + result -> next; 0 errors, count lands on 610 (turn-gretzky.mp4, turn-contact.png).
- tests/anim.mjs (BASE=local build, DAY=27 DATE=2026-12-06 QI=1 FROM=0 CHUNK=d06-gretzky QUICK=1): animation starts, count visible, count 0->guess ok; badge-popped / stage-restored / anim-length assertions FAIL on the loaded swiftshader box (load avg 30+) exactly as for previously shipped scenes; the recorded video shows the badge and restored stage.

Review (fresh-eyes pass vs kytheros-review-voxel-animation criteria by the builder agent; no separate reviewer agent available on the box):
Hard rules: guess lands on count, fake answer 700 in video, no max, plays at 0/3/1e12/lite, 3.5 s. PASS.
Fixed during review: 99 numerals were white-on-orange and low contrast -> blue numerals with white shadow; crowd was louder than the hero -> darkened; pucks grey -> near-black with white top; net clipped at right -> moved in; raised stick touched the counter -> lowered; spotlight cone haze toned down.
Known polish (proposals): ice spray at the skates, a beaten goalie, a slightly more dynamic skating stride.

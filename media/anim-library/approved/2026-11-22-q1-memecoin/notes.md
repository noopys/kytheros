Question: Kytheros Nov 22 2026 (Daily #13) Q1 (index 0): Trump's memecoin dinner, "How many wallets even bothered to compete
for those 185 seats?" (unit: wallets). Count UP from 0 (never hints the answer).
Idea: "The most exclusive dinner". Trump plays host on the red carpet of a white-columned golf clubhouse. He's an affectionate voxel
caricature: big swept blond wave, orange tan with pale goggle eyes, pout, navy suit, long red tie, flag pin. Leather crypto wallets,
each with a banknote and a gold memecoin sticking out, hop left to right along the carpet past the velvet rope, up the steps and in
through the glowing door. Trump talks, follows each guest with his head and ushers them in. When the count lands on the guess, the
last wallet hops inside, the doors swing shut, and Trump gives a double thumbs-up with a grin, a hair bounce and a gold sparkle ring.
The pediment carries a gold coin medallion. Also: putting green with a waving flag, palms, a golf ball, clouds and voxel stars.
Anim: 3.6 s incl. fade (count 0.12-2.75 s ease-out, PC 1.5/2.0/2.6 by size; the queue eases at <=1.5 so it stays busy; the
doors shut 2.81-3.07 s, then fade 3.32-3.6 s). With the shared badge hold, it measured 3.87 s in the real UI.
Recording: guess 140, FAKE answer 160 (real answer never shown), 30 fps, 9.67 s full turn, 1170x2532, green check badge.
Contract: createScene({ canvas, W, H, from=0, to, lite }) -> { D, update, render, degrade, dispose }. Imports only three (+examples/jsm),
./voxel.js, ./models.js, ./models-n22q1.js (which imports only voxel.js/models.js). lite = no GTAO/MSAA, 1024 shadow map.
No window/location hooks, no preserveDrawingBuffer.
Registry line for src/anim/index.js:
  { id: 'memecoin', date: '2026-11-22', index: 0, text: /memecoin/i, from: 0, load: () => import('./q1-memecoin.js') },
(no max: any guess works. Up to 16 wallets hop visibly and the count runs on its own past that. Tested 0, 1, 140, 5000.)
Built chunk: q1-memecoin-*.js 17.0 KB (7.5 KB gz).
tests/anim.mjs (temp copy, DAY=13 DATE=2026-11-22 QI=0 FROM=0 CHUNK=q1-memecoin): count 0 -> guess exact, check/x/star badges,
stage restored, chunk fetched once, reduced motion skips, tap-skip leaves no badge, no console errors. The anim-length / tap-skip
timing checks failed only because the box was at load ~40 (5 parallel agents). The approved hotdogs scene failed the same way.
The real-UI recording measured 3.87 s.
UI note (not scene code): the fixed Daily Dash sign (top-left of the stage) overlaps the left digits of the centred count during
EVERY answer animation (e.g. "140" reads as "_40"). See the stills.
Harness (local only): harness/ (rec.mjs = real-UI still + full-turn recorder with mocked /api and fake answers; needs a temp copy
whose inline.js exposes window.__kyiRender/__kyiStarted and deletes __kyiRender on dispose; n22q1-test.html + shot.mjs + sheet.sh =
fast isolated frames; head-test.html = caricature close-up). The temp copy was /tmp/ky-n22q1 (vite dev :5331).

# 2026-12-05 Day 26 Q1 — Elvis / Huang / Sen. Kennedy (d05-elvis-candles.js)
Question: A senator asked Jensen Huang if he thinks Elvis is alive. How many years did Elvis live? (real 42 never used in captures; video: guess 31, fake answer 66)
Idea: Elvis in a white jumpsuit on a Vegas stage (ELVIS marquee, red curtains) atop a huge birthday cake; one candle lights per year (up to 30, counter runs on to the guess), Kennedy (white hair, glasses, "?") on the left, Jensen Huang (leather jacket, GPU) on the right; at the guess flame pop, hearts, "!" bubble.
Registry line: { id: 'elvis-candles', date: '2026-12-05', index: 0, text: /Elvis is alive/i, from: 0, load: () => import('./d05-elvis-candles.js') },  (no max)
Tests: tests/anim.mjs (DAY=26 DATE=2026-12-05 QI=0 FROM=0 CHUNK=d05-elvis-candles QUICK=1): animation starts, count visible, count 0->guess, chunk lazy; timing/badge/stage asserts fail on the loaded swiftshader box as for other shipped scenes.
Review (self, phone-size frames from turn-contact.png/still.png): recognizable; no leak; counter lands on guess; no hard-rule breaks.

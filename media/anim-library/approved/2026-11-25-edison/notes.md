# 2026-11-25 (Day 16, index 4) Edison patent year (no unit, plain year e.g. 1850, no comma)
Idea: "Lights On at Menlo Park": dim moonlit workshop; sun and moon chase across the window (days flying by) while a rack of test bulbs flickers orange and fizzles out with smoke. Voxel Edison (swept white hair, dark suit, bow tie) lifts his bulb. The instant the count lands on the guess the filament catches, the lab warms, a string of bulbs lights outward from his hand, sparks + ring + badge.
No hint: nothing lights before the landing; no year elsewhere; scene depends on the guess only via the count (days passing fixed).
Count: from 1700 (registry from) to the guess, ease-out 0.25->2.65 s; guess <= 1700 counts up from max(0, guess-120). D = 3.6 s (real-UI turn measured 3.83 s incl. badge hold). UNIT='', FORMAT/WIDEST plain String.
Registry line:
  { id: 'edison', date: '2026-11-25', index: 4, text: /Edison.*(patent|light bulb)/i, from: 1700, max: 2100, load: () => import('./n25-edison.js') },
Tests (temp copy /tmp/kyth-n25-edison, vite :5461, real UI 390x844@3x, /api mocked, fake answer 1901, guess 1850): count 1700->1850 monotonic, held, no page errors (only unrelated 403s). Edge: guesses 1, 1699, 1701, 2100 land exactly on guess; lite rendered OK. Test used mock index 1; real index is 4.
Rough spots: glass bulbs are semi-transparent blobs at this size; hair a chunky white cap; confetti can touch right edge; swiftshader only.

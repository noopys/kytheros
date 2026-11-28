# 2026-11-26 (Day 17) Q6: Everest height in metres (UNIT 'METRES')
Idea: "Summit push" - red-suited climber with oxygen and ice axe climbs Everest's SE ridge along prayer flags (rock pyramid, Yellow Band, jet-stream summit plume, Lhotse behind); camera rises with them; at the guess they top out and Nepal's flag is planted. Altitude relative to the guess.
Registry: { id: 'everest', date: '2026-11-26', index: 5, text: /Mount Everest/i, from: 0, max: 30000, load: () => import('./n26-everest.js') }
Tests: local + live anim length ok (4.13 / 4.20 s); the count check reports FAIL only because the UI formats 5840 as "5,840" (tests/anim.mjs compares to String(n)); final count = guess exactly. Guesses 1 and 29000 (lite) land exactly. Commit 7870d9a, live 0902a351.

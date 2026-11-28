# 2026-11-26 (Day 17) Q4: Siege of Leningrad, days (UNIT 'DAYS')
Idea: "Road of Life" - GAZ-AA lorries with flour sacks (red star doors) cross frozen Lake Ladoga on the flagged ice road; Leningrad skyline behind (St Isaac's gold dome, Admiralty needle, Peter and Paul spire, barrage balloons). Each counted day is a turn of the sky (night with searchlights/stars -> pale day), 3.5 turns slowing with the count; ends at sunrise.
Registry: { id: 'leningrad', date: '2026-11-26', index: 3, text: /Siege of Leningrad/i, from: 0, max: 5000, load: () => import('./n26-leningrad.js') }
Tests: local all ok (4.19 s), live all ok (4.28 s); guesses 1 and 4900 (lite) land exactly. Commit 7870d9a + 98339ea (dome centred), live 0663e54f.

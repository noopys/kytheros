Question (Daily 2026-11-23, index 2 / Q3): "How many dollars did the United States pay Russia for Alaska in 1867?" Unit $. Answer 7,200,000 (never hinted; count stops on the player's guess).
Idea: "Seward's Folly". William Seward (hawk nose, wild white hair, black frock coat) pours a bag of gold from his hand while Baron Stoeckl (huge moustache, fur hat, green uniform) welcomes it; coins arc across the room and heap up in front of a big standing relief map of Alaska (real outline baked from Natural Earth, snowy ranges, rivers, framed on an easel) under an aurora. At the end the pin at Sitka swaps Russian flag -> US flag, both men cheer, gold sparkles.
Mapping: count ticks up from $0 in k/M (3 sig figs while running, exact on the guess) via scene exports FORMAT / WIDEST, UNIT ''. Each coin = a slice of the count (coins land as the count passes them); the pile is log-scaled to the GUESS (0 -> no coins, $1 -> one coin, $1B+ -> full heap), never the answer.
Timeline 3.6 s incl. fade (count 0.12-2.75 ease-out, fade-out 3.32); measured 3.87 s in the real UI incl. the badge's 0.25 s hold.
Recording: guess 6,500,000, FAKE answer 8,300,000 (green check). Stills for guesses 0, 1, 950, 123,456, 7.2M, 1B, 1T. No page errors.
Registry: { id: 'alaska', date: '2026-11-23', index: 2, text: /pay Russia for Alaska/i, from: 0, max: 1000000000000, load: () => import('./q3-alaska.js') },
Files: q3-alaska.js, models-n23q3.js (includes the baked 98x65 Alaska height grid). Imports only three, three/examples postprocessing, ./voxel.js, ./models.js. Lite drops GTAO + MSAA + 1024 shadow map; degrade() turns off GTAO.
Harness (temp only): /tmp/kyt-n23q3 (copy with registry line + still/record hooks in its own inline.js, port 5633), harness/ has the capture scripts and the grid bake script.

- Live 2026-11-22 10:32 PM MT: worker version f4cb2ca7 (commit e400a6e). Live still: live-still.png.

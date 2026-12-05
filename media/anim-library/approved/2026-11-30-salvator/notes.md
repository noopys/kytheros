# 2026-11-30 (Kytheros Day 21) Q2 (index 1, 0-based): "To the nearest million dollars, what did Leonardo da Vinci's Salvator Mundi sell for at auction in 2017?" (unit million $)
Idea: Christie's night-sale room. A framed voxel Salvator Mundi (Christ, raised hand, crystal orb) hangs on red damask; a bearded, red-capped Leonardo caricature holds up his Vitruvian Man sketch beside it; paddles (decoy numbers only) bob in the crowd, the auctioneer's gavel rises. Count climbs 0 -> guess (million $); at the end the gavel falls, SOLD tag and gold sparks.
Never hints: all visuals run on animation progress, no constant equals the real answer; paddle numbers are decoys (none 450).
Plays for any guess (0, 1, 3, 380, 999999999999 checked in edges-contact.png), no registry max.
Registry: { id: 'salvator', date: '2026-11-30', index: 1, text: /Salvator Mundi/i, from: 0, load: () => import('./n30-salvator.js') } (no max)
Full-turn (real UI 390x844, /api mocked, FAKE answer 900, guess 380): turn-salvator.mp4, 4.33 s anim, 0 console errors, counter lands on 380.
tests/anim.mjs (DAY=21 QI=1): the "animation starts" check fails identically for the already-approved n30-menorah on this build (stale test vs keep-on-screen UI / loaded box), so the harness full-turn is the evidence.
Review: self-review from stills (no independent review subagent available); hard rules OK (painting + Leonardo recognizable at phone size, no leak, no max, ~3.5 s).

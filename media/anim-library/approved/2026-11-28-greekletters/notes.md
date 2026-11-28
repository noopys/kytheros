# 2026-11-28 (Day 19) Q5 (index 4): How many letters are in the Greek alphabet? (unit letters)
Slug: greekletters. Files: src/anim/n28-greekletters.js + models-n28-greekletters.js (rig copied from n27-rig). Commit 0adadc2; live cc9241c9-851a-4258-b0b2-3eb2b6049dfb (rollback ef51f302-1efe-493f-9f81-6eb1312659ef).
Idea: night on the Acropolis. Floodlit Parthenon on its rock; one gilded marble Greek capital per count drops onto a Greek-key stylobate (Α, Β, Γ, Δ ...) with dust + gold flash, camera trucks right; on the guess the camera pulls back and the whole inscription glows.
Never hints: at most 20 letters built (ends at Υ), counter runs to the real guess. Guesses <= 20: count ticks exactly as each letter lands.
Registry: { id: 'greekletters', date: '2026-11-28', index: 4, text: /letters.*Greek alphabet/i, from: 0 } (no max).
Timeline D 3.45 (c1 2.45, pull-back 2.3-2.95, fade 3.15-3.45); real-UI full turn 3.70 s incl. badge hold. Tested guesses 0,1,2,3,4,7,18,40 (lite),999999999999999; fake answer 31 in the turn video.

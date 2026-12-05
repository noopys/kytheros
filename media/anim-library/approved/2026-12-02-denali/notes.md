# 2026-12-02 (Kytheros Day 23) Q5 (index 4): "How tall is Denali, North America's highest peak, in feet?" (unit ft, label FEET)
Idea: "Denali rope team." Night on the West Buttress: three climbers in big parkas (orange, teal, red) haul toward the summit under green aurora and the Big Dipper. The count is altitude in feet; when it lands on the guess the leader plants the Alaska flag (Big Dipper and North Star on blue) and the team raises ice axes. Altitude is relative to the guess (the top is always the guess), so nothing hints at the real height.
Count UP from 0; plays for any guess (0, 3, 11000, 1e12 checked, full and lite). FORMAT ticks k/M/B/T. Never uses the answer (full-turn used FAKE answer 14,000, guess 11,000).
Registry: { id: 'denali', date: '2026-12-02', index: 4, text: /Denali.*North America.s highest peak/i, from: 0, load: () => import('./d02-denali.js') } (no max)
Scene: src/anim/d02-denali.js (three, ./voxel.js). D 3.5, count 0.3-2.6, fade 3.22-3.5. Chunk ~12.0 kB (5.8 kB gz).
History: built by the routine worker (work/d02-denali), idle uncommitted. Taken over in work/d02-tree-gb. Fixes: softened the mountain's checkerboard snow into larger shaded faces (lit white near the crest, cooler lower down) with thinner rock ribs; added FORMAT.
Tests: real UI 390x844 (/api mocked, FAKE 14,000, guess 11,000): count 0->11,000 lands on 11,000 (comma format), result card, next question, 0 console errors (turn-denali.mp4, turn-contact.png, still.png / still-mid.png at DPR3). Edges: 0, 3, 1e12, lite 3 — end on the guess, no errors.
Review: kytheros-review-voxel-animation, fresh pass at phone size by a Game bot executor who did not originally build the scene. Stands in for a separate reviewer agent.
 1 Recognition: PASS — snow peak, aurora, Alaska flag (Dipper + North Star) at the summit; three rope-team climbers in parkas. Reads as Denali / Alaska with the question hidden.
 2 Motion: the team climbs the ridge in step with the count and plants the flag on the guess. Optional: a clearer step cycle and a bit more spacing so they don't read as a clump.
 3 Composition: counter on the sky, room for the badge. The summit cone is in the upper third against the aurora. OK.
 4 Lighting: moonlit snow + aurora; climbers are a little flat — optional warm headlamp key and contact shadows on the snow.
 5 Contact: flag plant is the ending beat. Optional: a small snow puff when the pole goes in.
Hard rules PASS. Ship.

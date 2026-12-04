# 2026-12-02 (Kytheros Day 23) Q4 (index 3): "How far, in feet, did the Wright Flyer travel on the first powered flight in 1903?" (unit ft, label FEET)
Idea: Kill Devil Hills, Dec 17 1903. The Flyer (cream muslin biplane, front elevator, twin rudders, two chain-driven pusher props, Orville prone on the lower wing) rolls down its wooden rail with Wilbur trotting at the wing tip, lifts off and flutters just above the sand, then skids in. Orange survey stakes every 10 ft slide past. Lift-off is placed at ~30% of the player's own distance so every guess gets a visible flight. On-screen distance is 1:1 up to 300 ft, then log-compressed; the count always runs to the guess.
Count UP from 0; plays for any guess (0, 1, 3, 30, 63, 5e6 checked). FORMAT ticks k/M/B/T. Never uses the answer (full-turn used FAKE answer 90, guess 63).
Registry: { id: 'wrightflyer', date: '2026-12-02', index: 3, text: /Wright Flyer travel on the first powered flight/i, from: 0, load: () => import('./d02-wright.js') } (no max)
Scene: src/anim/d02-wright.js (three via ./n27-rig.js, ./voxel.js). D 3.45, count 0.25-2.65, fade 3.12-3.45. Chunk ~9.3 kB (4.3 kB gz).
History: built by the routine worker (work/d02-wright), idle uncommitted. Taken over in work/d02-tree-gb. Fixes: lift-off timed relative to the guess (was a fixed 44-66 ft, so short guesses never left the rail); FORMAT for huge guesses.
Tests: real UI 390x844 (/api mocked, FAKE 90, guess 63): stills at 1.40 s (41 ft, airborne) and 2.40 s (62 ft, settling); earlier full turn landed on 63, 0 console errors. Scene-harness sheet (wr63b / scene-sheet.png) 0/21/42/57/63: rail, lift, flight, land. Edges: 0, 1, 3, 5e6, lite 3 — end on the guess, no errors.
Review: kytheros-review-voxel-animation, fresh pass at phone size by a Game bot executor who did not originally build the scene. Stands in for a separate reviewer agent.
 1 Recognition: PASS — muslin canard biplane, Orville prone, Wilbur in cap, sand, survey stakes, Kill Devil Hill. Reads as the 1903 Flyer with the question hidden.
 2 Motion: after the lift-off fix, a 30 ft and a 63 ft guess both show a clear takeoff, short hop, and skid. Wilbur runs then waves. Stakes scroll so distance is readable even with a tracking camera.
 3 Composition: counter sits on the navy sky (the dune no longer swallows the unit in the UI framing). Room for the badge. Optional: give Kill Devil Hill a lit sandy crest so the purple shadow mass reads more as a dune.
 4 Lighting: warm sand key, navy sky. OK.
 5 Contact: landing dust is in the code; optional stronger puff + skid bounce.
Hard rules PASS. Ship.

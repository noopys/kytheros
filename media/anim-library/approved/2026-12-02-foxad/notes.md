# 2026-12-02 (Kytheros Day 23) Q2 (index 1): "To the nearest million dollars, what did Fox charge for a 30-second Super Bowl LIX ad in 2025?" (unit million $)
Idea: Super Bowl night on the field. A voxel TV plays the FOX broadcast (blocky FOX logo, "SUPER BOWL LIX" lower third, a 30-second ad clock). Every count tick = $1M: a green cash bundle with a gold strap flies off the TV and lands on a pallet, stacking a pyramid (cap 15 bundles; the count still runs to any guess). On the guess the Lombardi trophy on a lit riser pops with a flash and confetti. LIX glows on the stadium ribbon board.
Count UP from 0; plays for any guess (0, 1, 3, 6, 1e12 checked). FORMAT ticks k/M/B/T for huge guesses. Never uses the answer (full-turn used FAKE answer 27, guess 6).
Registry: { id: 'foxad', date: '2026-12-02', index: 1, text: /Fox charge for a 30-second Super Bowl LIX ad/i, from: 0, load: () => import('./d02-foxad.js') } (no max)
Scene: src/anim/d02-foxad.js (three via ./n27-rig.js, ./voxel.js). D 3.45, count 0.3-2.6, fade 3.12-3.45. Chunk ~10.1 kB (4.5 kB gz).
History: built by the routine worker (work/d02-fox2), which went idle with the scene uncommitted. Taken over in work/d02-tree-gb; added FORMAT for huge guesses.
Tests: real UI 390x844 (/api mocked, FAKE answer 27, guess 6): count 0->6 lands on 6, result card, next question, 0 console errors (turn-foxad.mp4, turn-contact.png, still.png / still-mid.png at DPR3). Edge (scene harness): to=0,1,3,999999999999 full + lite 3: end on the guess, monotonic, no errors.
Review: kytheros-review-voxel-animation, fresh pass at phone size by a Game bot executor who did not originally build the scene (the routine pipeline did). Stands in for a separate reviewer agent.
 1 Recognition: PASS at phone size with the question hidden — FOX logo, SUPER BOWL LIX lower third, Lombardi trophy, cash, stadium confetti.
 2 Motion: bundles fly TV -> pallet in step with the count; trophy flare + confetti at the landing. OK.
 3 Composition: counter at top, room on the right of the count for the badge (LIX board sits mid-right, not over the number). Optional polish: the 6-bundle stack is a short row more than a pyramid; a taller stepped pile would read the money better.
 4 Lighting: stadium key + trophy glow at the end. The "MILLION $" unit is a little low-contrast on the dark stands — optional bump.
 5 Contact: bundle land + trophy pop. Optional: a small squash on each bundle landing.
Hard rules PASS. Ship.

# 2026-12-09 (Day 30) Q5 — "Real von Trapp children" (d09-von-trapp.js)
Question: The Sound of Music shows seven von Trapp children. How many children did the real Captain Georg von Trapp have?
(real answer never used in saved media; stills and sheet use guess 24 with frame times where the counter never shows the real number; full-turn video: guess 600, FAKE answer 750)

One-line idea: an alpine meadow on a hilltop (snowy Alps, blue sky fading into the site's night sky, rolling green hills with pines, a tiny Maria twirling with her arms out on the crest). The Captain stands at the left in a navy naval uniform (gold buttons, shoulder boards, ribbon bar, white peaked cap) with a silver bosun's whistle in his mouth. Next to him the seven film children in matching navy sailor suits line up stair-step by height. The count starts at the question's 7. Each count step he toots the whistle (gold music notes pop out) and another child in a sailor suit runs in from the right to join the line. The line wraps onto two hillside steps behind it and the camera eases back. Guesses below 7 send the youngest children running off to the right instead. At the guess everyone jumps with arms up, his cap pops off with a big blast, Maria spins faster and meadow petals burst. Children drawn = the guess, capped at 30 on screen (7 film children + up to 23 extras); the gold number still runs to the real guess. Row sizes (12 / 9 / 9) and the whole set depend only on the guess, never on the answer.

Registry line (src/anim/index.js), no `index`, no `max`:
  { id: 'von-trapp', date: '2026-12-09', text: /real Captain Georg von Trapp/i, from: 7, load: () => import('./d09-von-trapp.js') },

Scene: D 3.5 s (count 0.3-2.3 s ease-out, 1.5 s for changes of 3 or less; jump + blast at c1+0.06; fade 3.22-3.5). UNIT 'CHILDREN', UNIT1 'CHILD', FORMAT k/M/B/T (rolls 999,999,999,999 up to "1T"). Counts down for guesses < 7. The frustum is at least 88 wide x 100 tall in design units, so short (wide) stages keep the whole picture. Backdrop is pinned to the screen while the camera eases back. Imports only three, three/examples/jsm, ./voxel.js. No debug hooks. Chunk 19.8 kB (8.9 kB gz), which is a bit above the usual ~15 kB: 13 voxel character variants plus the Captain, Maria and the Alps.

Checks:
- Edge harness (createScene directly, full + lite), guesses 0 / 1 / 7 / 24 / 999999999999 / 1e15-1 / lite 24 / lite 0: first 7, last == guess, monotonic (down for < 7), no NaN, D 3.5, degrade + dispose OK, 0 console errors (edge-cases.txt). Build 180-600 ms on swiftshader.
- edge-cases.png: guess 0 mid (children leaving) / 0 end (Captain alone jumps) / 1 end (Liesl stays, "1 CHILD") / 1e12 mid / 1e12 end ("1T", 30 children) / lite 12 end.
- Wide stage (724x484) check: whole set visible, runners start offscreen.
- Real-UI full turn (vite build + preview, /api mocked in the browser with fake answers, 390x844@2x): Q5 card -> type 600 -> Lock it in -> animation (count log 7,327,...,594,600: monotonic, lands on 600, never shows small numbers) -> PLATINUM badge -> held frame + result (answer 750) -> next question; scene chunk not loaded before the Q4 card, fetched once; 0 console errors. turn-von-trapp.mp4 (Q5 segment), turn-contact.png, still-ui.png, still-ui-mid.png. The swiftshader box renders only a few fps, so the video is choppy (same as earlier approved turns).
- tests/anim.mjs not run for captures: its mock uses the real answer.

Review: pending (separate reviewer agent).

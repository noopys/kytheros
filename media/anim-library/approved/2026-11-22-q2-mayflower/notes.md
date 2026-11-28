# Nov 22 2026 (Daily #13) Q2: "How many passengers sailed on the Mayflower in 1620?" (unit: passengers)
Idea: "All aboard the Mayflower". Night at the Plymouth quay. Pilgrims (black capotain hats with buckles, wide white falling-band
collars; women in white coifs and aprons; two children) walk left->right along the quay and up a gangplank onto the Mayflower.
Each one stepping over the rail ticks the count up from 0. The queue rushes at first, then slows, and the last Pilgrim boards
exactly on the guess. Then the spritsail drops, the topsails fill, the flags snap, and the deck cheers: hops plus hats tossed in the air.
The deck always ends full for any guess (max 12 visible Pilgrims; the count runs on its own), so it never hints at the answer.
The Mayflower is built to look different from the Magellan carrack: a dark oiled hull with ochre bands and red/green painted
friezes, a tall square stern castle with lit gallery windows, a mayflower blossom on the transom and a big stern lantern, a
beakhead, a spritsail, tan sails with no crosses, the 1606 Union flag at the main, and St George crosses at the fore and the stern.
Background: muted Tudor waterfront and church tower, a crescent moon, gulls, lantern halos and their shimmer on the water.

- Anim: D = 3.6 s (count 0.12-2.75 s, ease-out power 2.6, fade from 3.32 s). The recording measured 3.90 s including the badge HOLD.
- Files: q2-mayflower.js (exports createScene = createMayflowerScene, TL) + models-n22q2.js. Imports are only three,
  three/examples/jsm postprocessing, ./voxel.js, ./models.js and ./models-n22q2.js. No window/location hooks, no preserveDrawingBuffer.
  Scene chunk is about 21 KB minified (9 KB gzipped), excluding three and voxkit.
- lite: no GTAO, no MSAA, 1024 shadow map. degrade() turns GTAO off. Two unshadowed point lights are created up front, so the light count never changes.
- Registry line (production src/anim/index.js), copy BOTH files into src/anim/:
  { id: 'mayflower', date: '2026-11-22', index: 1, text: /passengers.*Mayflower/i, from: 0, max: 1000, load: () => import('./q2-mayflower.js') },
- Recording: guess 64 with a FAKE answer of 140 (green check, +46). 30 fps, 9.43 s full turn, 1170x2532. The answer is never shown.
- Edge stills: guess 1 (a single Pilgrim walks the whole plank), 0 (nobody boards, the count stays 0, the sails still drop), 500 (lite).
- Test harness: harness/ (temp copy /tmp/ky-n22q2 on :5322; index.js line plus inline.js ?t= freeze/?hq hooks, TEST COPY ONLY).
- Known site-level issue (not in the scene): the fixed Daily Dash sign sits top-left of the stage and overlaps the left of the
  count. With a long unit like PASSENGERS, the result badge goes to the left and lands on the sign.

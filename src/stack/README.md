# Voxel tower (src/stack)

The stacked pieces (stone plinth, purple ? block, every answer block, and the block that crumbles on an over-guess)
are drawn as three.js voxels in the answer-animation style. `voxstack.js` loads right after first paint
(`main.js`: one dynamic import), with `three` and `voxkit` as shared lazy chunks. If WebGL is missing it changes nothing,
and the pixel-art tower stays.

How it works: the DOM tower still does everything (layout, drop/squash, wobble/crumble, labels, Dash sign, tower
scale). For each piece, `voxstack.js` reads its pixel-art canvas, extrudes it into voxels (puffy depth from the
silhouette, full-depth slab, outline pixels → darkened body colour), and renders it ONCE with one shared offscreen
WebGLRenderer (cabinet projection, baked AO, soft shadow from the upper left, no tone mapping, so the site palette stays exact)
into a sprite canvas inside the same element. The pixel canvas stays hidden underneath, so the crumble shards still
sample its colours. Nothing renders while idle, and the ? block bob is still the CSS animation. DPR is capped at 2,
and touch/low-end devices get no MSAA and a 512 shadow map. Pieces already on screen are converted one per frame; a
new block is converted as soon as it is added, so it drops in as voxels.

## Custom piece for a question (or an icon)
Add an entry to `PIECES` in `src/stack/pieces.js`:
```js
{ id: 'hotdogs', text: /Nathan's Hot Dog/i, build: hotdogs },   // question-text match wins over icon match
{ id: 'ship', icon: 'ship', build: victoria },                   // every block with this icon
```
`build({ q, icon, pix: { W, H, px }, crumble })` returns `{ vox, depth }`:
- `W × H` is the block's pixel-art grid (1 voxel = 3 css px). Use x in 0..W-1 and y in 0..H-1 (0 = bottom row). Stay
  inside it, because the next block sits on the top edge.
- The front face is at z = 0, and depth goes back to z = -(depth-1). Usual depth is 10.
- Helpers: `slabOnly(pix)` gives the block's own slab; `fit(model, sx, sy, sz, cx, y0, cz, into)` scales a kit model
  (from `../anim/models.js` or your scene's models file) into place; `extrude(pix)` gives the default piece.
Check it: `node_modules/.bin/vite --host 127.0.0.1 --port 5299`, then
`node tests/vox-gallery.mjs "http://127.0.0.1:5299/tests/vox-gallery.html?icons=<icon>&pts=60" /tmp/p.png` (try pts 10/60/150),
then `node tests/stack.mjs` against `vite preview` (full mocked day, mobile + desktop + no-WebGL; stills go to
`/workspace/kytheros-anim-library/stack/`).

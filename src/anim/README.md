# Answer animations (src/anim)

A 3-4 s three.js voxel scene that plays in the tower stage after **Stack It** on a question that has one, counts to the
player's guess (never the answer), then the normal turn continues (block drops, reveal). Everything here is lazy:
`main.js` imports only `index.js` (~2 KB); three.js, the voxel kit and each scene are separate chunks fetched when
a question with a scene is shown (prefetch) and played after the guess.

## Files
- `index.js`: registry `SCENES` + loader. Skips silently on reduced motion, no WebGL, load > 1.5 s, bad guess, or any error.
- `inline.js` / `inline.css`: plays a scene in `#stage` (transparent canvas over the starry sky, gold pixel count + unit),
  tap/any key skips, DPR capped at 2, `lite` on touch/low-end devices, drops AO after 3 slow frames, always restores the stage.
- `voxel.js` (mesher with baked AO) + `models.js` (kit: carrack, person, chicken, pine, orangeTree, palm, house, tower,
  lanternPost, bunting, barrel, gull, penguin, ocean, cloud, palette `P`). Bundled together as the `voxkit` chunk.
- `style-ship.js`: Daily #12 Q3 Magellan ship (approved 2026-11-21). Use it as the template.
- `vite.config.js` puts three.js in a shared `three` chunk and voxel/models in `voxkit`, so a new scene chunk is only a few KB.

## Scene contract
A scene file exports `createScene({ canvas, W, H, from, to, lite })` returning
`{ D, update(t) -> { count, settle, fadeIn, fadeOut }, render(), dispose(), degrade?() }`:
- `D` total seconds (<= 3.6, including fade in/out). `t` is seconds since start.
- `count` integer to show; must equal `to` (the guess) at the end. `from` is the registry's start number.
- `fadeIn`/`fadeOut` 0..1 (stage grows / shrinks back), `settle` optional bounce for the count when it stops.
- Optional `export const UNIT = 'MIN'`: the label next to the count (default: the question's unit, upper-cased).
- `lite` true on phones/low-end: skip GTAO/MSAA, smaller shadow map. `degrade()` optional: turn off the expensive pass mid-run.
- Imports: `three`, `three/examples/jsm/...`, `./voxel.js`, `./models.js` only. No `window.__*` debug hooks, no `location` reads, no URL flags.
  Renderer must use `alpha: true` and clear to transparent; don't use `preserveDrawingBuffer`.

## Add the next question (2 steps)
1. Copy the worker's scene to `src/anim/q<N>-<slug>.js` (e.g. `q4-hotdogs.js`); fix imports to `./voxel.js` / `./models.js`;
   make sure it exports `createScene` (an alias line like `export const createScene = createHotdogScene;` is fine).
2. Add ONE line to `SCENES` in `index.js`:
   ```js
   { id: 'hotdogs', date: '2026-11-21', index: 3, text: /Nathan's Hot Dog/i, from: 0, load: () => import('./q4-hotdogs.js') },
   ```
   `text` is required (regex on the question text); `date` (`YYYY-MM-DD`) and `index` (0-based) are extra guards.
   `max` (optional) skips the animation for guesses above it.
Note: `three` + `voxkit` now load on page load (voxel tower), so a scene only adds its own small chunk.
Then: `npm run build` (check the new chunk is a few KB and `index-*.js` didn't grow), `node tests/anim.mjs`
(edit the Q index/guesses at the bottom for the new question), deploy per `scripts/deploy-notes.md`, and verify live with
`BASE=https://kytheros.app QUICK=1 node tests/anim.mjs` (mocks /api in the browser, writes nothing to production).

## Result badge (automatic, every scene) — `badge.js`
After the count settles on the guess, `inline.js` pops a chunky voxel badge next to the count (squash/stretch + a small
voxel particle burst), then holds `HOLD` (0.25 s) extra and fades out with the scene. Scenes need **zero** code for it.
- `outcome(res)` from the `/api/guess` result: `over` -> red **X**; points >= `STAR_MIN` (90, i.e. within ~10%) or exact (150) -> gold **star**;
  any other points > 0 -> green **check**; 0 points and not over -> no badge. Scoring is unchanged.
- Sprites are baked once (same voxkit extrude + AO as the stack, site palette) and cached; `warmBadges()` pre-bakes them in idle time.
- Placement: right of the count if a full-size (54 px) badge fits, else the roomier side (min 36 px), else below it.
- Lite mode: shown. Reduced motion / tap-to-skip: the whole scene is skipped, so no badge.
- Test: `QI=<i> FROM=<from> CHUNK=<scene chunk> QUICK=1 BADGES=1 STILLS=1 node tests/anim.mjs` (check / x / star; stills in
  `/workspace/kytheros-anim-library/badge/<chunk>-<run>-<kind>.png`). Run scenes one at a time: parallel swiftshader runs stretch the measured length.

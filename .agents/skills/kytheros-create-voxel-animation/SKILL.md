---
name: kytheros-create-voxel-animation
description: Build a Three.js voxel answer animation for a Kytheros trivia round and wire it into the requested game or local preview.
---

# Create a Kytheros voxel animation

This is a high-effort task.

Daily questions come from `daily-sets/YYYY-MM-DD.json`. Before building, open 3–4 recent entries in `media/anim-library/approved/` (still, full-turn mp4, notes) and match or beat that bar. If the scene needs a technique you don't already have a good pattern for (lighting, AO, water, particles, easing, phone performance), look up how professional three.js or voxel work handles it and apply a small concrete improvement.

## Hard rules

- **Show the actual subject, recognizably.** If the question names a real person, place, object, or event, depict that subject so a player gets it instantly: a famous person is a clear, affectionate voxel caricature (signature hair, face shape, outfit, colors); a famous place or object has its signature silhouette. Never swap a named subject for a generic stand-in, and don't invent a "no real likenesses" restriction.
- **Recognition check.** Hide the question text, look at the still at phone size, and ask whether a player would know who or what this is. If not, iterate on the subject before anything else.
- **Play for any guess.** Do not set a registry `max` that skips the animation. The counter must count to the real guess, including huge ones (tick in k/M/B as needed). Only per-unit object builds may use a safe cap on how many meshes are created; the number on screen still runs to the guess.
- **One scene, one idea.** Keep it to about 3–4 seconds including fade in/out (the documented limit is about 3.6 s). The only overlay is the site's gold pixel count plus the unit. Default composition: side view, motion left to right, world scrolling behind the hero, site palette over the starry navy sky.

## Steps

1. **Pick one visual beat.** Start from the requested question or pair and the user's brief. For paired clues, make both recognizable in one setting and let them interact. List every real subject the question names; each must appear recognizably. Then pick the one visual that *is* the number. Count down from an anchor stated in the question, otherwise up from 0. Sketch the opening silhouette, the main action, and the frame that stays up during the reveal.
2. **Reuse the voxel kit.** Read `src/anim/README.md` for the scene contract. Use `Vox`, `toObject`, and `MAT` from `src/anim/voxel.js`. Look in `src/anim/models.js` and nearby `models-*.js` for reusable geometry. `models-q1.js` has seated delegates, a summit table, chairs, microphones, and glasses. `style-ship.js` (Magellan) is the original reference scene. `src/anim/index.js` shows which scenes are wired into the game. Scene notes and example renders live in `media/anim-library/approved/`.
3. **Build the scene.** Export `createScene({ canvas, W, H, from, to, lite })` with `D`, `update(t)`, `render`, and `dispose`. Use the transparent stage, keep the scene about three seconds and within the documented 3.6-second limit, and make `update(t)` safe to seek directly to any frame. Ease the count out over about 0.1–2.75 s, settle and hold, and fade by about 3.6 s; tie scene events to the count. The counter lands on the player's guess. Keep geometry and effects bounded even for very large guesses. Use lighter rendering in `lite` and release geometries, materials, render targets, and the renderer you create.
4. **Light for phone-size readability.** Separate the main subject from the set with a warm key, cooler fill or rim, and grounded contact shadows where useful. Start with one shadow map at a lower resolution in `lite`. Use the setup, the main action, and the held frame to judge contrast and clipping before adding more effects.
5. **Wire only the requested round.** For the paired `/preview`, lazy-load the scene through `src/pair-preview.js` and use `playInline` with `keep: true`. Let the answer appear after playback and release the held frame before the next round. Keep the reveal reachable with reduced motion, failed WebGL, or a failed scene load. Keep the preview free of a visible skip button and over-guess effects. A regular daily scene uses the date, index, and question-text match in `src/anim/index.js` (no `max` skip). Then build and test per `src/anim/README.md`; deploy notes are in `scripts/deploy-notes.md`.
6. **Play a full turn locally.** Check the opening, action, and held reveal at phone and desktop widths. Look for collisions, cropped subjects, counter overlap, and a readable ending. Check a small guess and a large guess, reduced motion, and stage cleanup on the next round. Check frames at the start, 25%, 50%, count end, hold, and result: 4 s or less, lands exactly on the guess, no clipping, no black background, no console errors. Use the actual page flow as the test surface. Some older assertions in `tests/anim.mjs` expect a fade back and result badge, which differ from the held preview.

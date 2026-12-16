---
name: ladder-animate
description: Build, capture and independently review a mechanical Three.js miniature for a Ladder day, including small-screen staging, believable moving parts, lighting, contact, score progression and restore.
---

# Build a working tabletop miniature

Use this from `games/ladder`. The player should recognize the category from the model at phone size and be able to tell **what moved what** after an answer. Use the craft and review method of Kytheros’s [creator](../../../../../.agents/skills/kytheros-create-voxel-animation/SKILL.md) and [reviewer](../../../../../.agents/skills/kytheros-review-voxel-animation/SKILL.md). Ladder’s materials are painted wood, enamel, glass, brass, fabric or other materials specific to the subject. Keep smooth silhouettes and real volume.

## Creator

1. Read the actual round. Identify the subject, two details that distinguish it from a generic prop, and one action a person could cause by turning a crank or pressing a lever. Look at the working object in reference photos or a mechanism diagram. Sketch one sentence each for **rest → drive → contact → reaction → new rest**. If your plan only describes a camera move, a bounce or extra particles, pick a mechanism first.
2. Use [Nintendo systems, Day 4](../../../miniatures/arcade.js) as the quality benchmark for every later day. Play it locally at /?preview=4. Compare the physical input, the connection and the visible response on the screen. Name the equivalent three parts in your own scene. Hide the text. Judge the silhouette, contact shadows and the motion of the smallest part at 320 px. Match that level of finish. Use the whole base to frame the story. Avoid reusing a landscape under unrelated objects.
3. Block out the base, moving assembly and one fixed reference. Build close pivots at actual axles and hinges, leaving clearance for the entire travel. Show the supports, a joint, a change in material where parts meet, and one incidental detail someone might notice on a second play. Give each visible part a purpose. If a lever looks glued on, add the pin and the link it drives. Use a larger silhouette or stronger contrast before adding tiny geometry.
4. Animate the mechanism from one progress value. Try a little preload during the first 5–10%, drive to contact around 45–65%, let a lighter part follow and damp the response, then hold. Time impacts by contact, never by a convenient timer. A wheel travels distance divided by radius in radians. Meshed gears turn opposite ways with inverse tooth counts. A latch clears before the door moves. Stop at a detent with a slight recoil. Keep the effect subtle enough that a player typing the next name can still concentrate.
5. Use warm highlights, cooler shadow faces and a grounded base. Check the darkest side against the page. Use the shared lights, add a practical lamp only when the object motivates it. Edge highlights need a bevel. Give metal a reflection and give painted parts roughness. Check the silhouette again with the shadows visible. A hard shadow ending at the canvas boundary, an unsupported shaft, flashing windows in sync and a prop floating above a desk are all defects.

### Working examples to adapt

- **Orrery, day 3** in `miniatures/space.js`. A pawl takes up slack, gears turn by tooth count, nested arms lag slightly, then one inset jewel lights. The mechanical detail is the difference in when these parts start and finish. Inspect the outer moon at every stop, including the eighth.
- **Vault, day 12** in `miniatures/workshop.js`. On opening, turn the handle, retract the bolts, then swing around the left hinge. Reverse the sequence on closing. Freeze at 21%, 33% and 86% and inspect the latch line. If the door cuts through a prop, move the prop or change the pivot.
- **Game room, day 4** in `miniatures/arcade.js`. A button depresses, a controller moves and the little car responds on the glass. Keep the wire attached through the motion. The screen is a working part inside a modeled object.
- **Train and court, days 5 and 8** in `miniatures/outdoors.js`. Couple wheel rotation to rail travel. For a shot, follow the ball down through the rim before stretching the net. Delay the crowd response until the shot lands. Use small asynchronous motions away from the main action.

## Integration contract

Register a builder by scene key in `miniatures/registry.js`. Use `kit.js` for shared materials and shapes, and Three.js for custom geometry. The renderer supplies a transparent stage, orthographic camera at (5, 4.5, 10) aimed at (0, 1.3, 0), environment reflections and shadows. The frame is 5.8 units high at normal sizes. Start near x = ±4 and z = ±2, then inspect actual front and rear clearance.

```js
export function example({root,kit}) {
  const hub=kit.group(root,0,1,0);
  kit.ring(hub,0xcb8a39,.72,.06,0,0,0);
  kit.box(hub,0x243846,.1,1.43,.09,0,0,0);
  return (score,seconds,beat)=>{
    const u=beat*beat*(3-2*beat);
    const position=score-(score?1-u:0);
    hub.rotation.z=-position*Math.PI/4;
  };
}
```

`beat` runs from 0 to 1 over 1.65 s on a server-confirmed point. Initial load, restore and reduced motion arrive at 1. Drive the lasting pose from score. Reserve seconds for quiet ambient movement. Zero and large scores must work. Reuse meshes and avoid per-frame allocations. Don't flash the entire set, reset the camera, gate input, encode list order or expose upcoming answers. Include a descriptive label in `page.mjs`, score nouns in `score-words.mjs` and a coherent lightweight fallback for devices without WebGL. Exercise retries, rapid submits, finishing, a later cycle and restoring a saved run.

## Produce evidence

Start `node --experimental-sqlite dev.mjs` if a local server is not already running. From another terminal in this directory run the following. Replace 3 with your day and 2 with enough moves to cover the mechanism. The script plays in fresh browser contexts. Keep the captures private because the full turn contains answers.

```sh
export CHROMIUM_BIN="/Applications/Google Chrome.app/Contents/MacOS/Google Chrome"
export CAPTURE_DIR="$(mktemp -d)"
node .agents/skills/ladder-animate/scripts/capture.mjs 3 2
node --experimental-sqlite test-scenes.mjs
```

Use the browser executable available on the machine. For Playwright-managed Chromium omit CHROMIUM_BIN. With no Playwright video encoder, set NO_VIDEO=1 and watch the live turn locally. The capture script checks the actual modeled canvas, saves a normal phone turn, samples multiple times per move and takes reduced-motion and restored views at 320 and 980 px. Inspect the files. Passing assertions alone cannot establish visual quality.

## Independent review and correction

Submit two valid answers about 600 ms apart. Both actions must reach contact and settle in order, without a snap or blocked input. Compare the result to the restored pose.

Hand a fresh reviewer the capture folder and localhost URL. Use this brief before supplying any creator explanation.

> Inspect the cropped opening frame first. What is it? Watch the turn at normal speed. Trace the drive, contact and response frame by frame. Check the phone crop, highlights, shadows, mounting points, timing, the next acceptance and the restored pose. Give 3–5 ranked observations where warranted. For each, name the day, timestamp, visible defect, one concrete change and the visible pass condition. Include one detail that would make the object feel hand-built. Separate blockers from polish. State what you could not verify.

The creator fixes defects, records the same moves again and sends the before/after frames to the reviewer. Record remaining issues and evidence in the handoff. If independent review is unavailable, report that gap explicitly. Never claim a self-check is independent.

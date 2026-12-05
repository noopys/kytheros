---
name: voxel-question-reel-assets
description: Design and build detailed procedural voxel heroes, lit diorama settings, animated people, and interacting props for offline Kytheros question reels.
---

# Build assets for a voxel question reel

## Design for the shot

- Study representative views of a recognizable subject before building it. For a complex recreation, gather roughly ten useful references across silhouette, close material detail, and target framing. Compare a contact sheet and record relative widths and heights, repeated shapes, colors, edge trim, and how the subject sits in the environment. For people, record garment silhouette, hems, color blocks, and footwear where visible. Check the hero in the actual composition and from front and three-quarter views.
- Design three readable depth layers. Use foreground props or spectators to establish scale and fill the lower frame. Stage the main interaction in the midground. Build a background with changing height, depth, and lighting so it reads as a place. In a street scene, vary window rhythm, setbacks, parapets, trim, awnings, street furniture, and practical lamps. In a landscape, shape the terrain and place vegetation where it would grow, then use haze to separate distant ridges. Use decorative density to frame the action and leave clear edges around the hero and readout.
- Use motion and detail that belong to the place. Link flags, loose particles, ropes, and actors to the same force where appropriate. Use staggered timings and varied silhouettes for crowds. A few gestures with clear targets, such as looking up, bracing, turning, grabbing, and reacting on contact, do more than a synchronized idle loop. A shadow or reflection can reinforce contact and scale.

## Budget a complete scene

These ranges are a starting inventory for one main set, counting authored families before instancing. Stop when the storyboard is supported and the subject reads at phone size.

| Group | Starting inventory | What to design |
| --- | --- | --- |
| Hero | 1 centerpiece with 3–6 visible forms or material regions | Main silhouette, signature detail, and the part that moves or changes for the payoff. |
| Reveal props | 2–4 families | A carrier, support, scale cue, or readout, plus the pieces that produce the count or change. Repeat pieces to match the answer math. |
| Setting | 3–5 modular families | Ground or floor, near architecture or terrain, a middle-distance layer, and a distant silhouette or sky. Add size and spacing variants to repeated structures. |
| Scene dressing | 5–8 families across depth layers | A mix of edge detail, practical light fixtures, foreground framing, and place-specific items. Place several by hand in the hero shot. Instance variations elsewhere. |
| Actors | 1 reusable rig with 2–4 roles or visible variants where the scene calls for people | Give primary actors a task and contact points. A public setting can use dozens of instances, with changes in clothes, spacing, eyeline, pose, and timing. A solitary scene can give those beats to machinery or environment instead. |
| Effects | 2–4 systems as needed | Slow ambience, a force or trajectory cue, and contact or fallout. Each visible system should provide a depth cue or show something that changed. |

On the closest composition, ask what a viewer can name about the hero, near props, and location after a second. Give the hero a recognizable outline and visibly distinct materials. Give close props readable joints, borders, or bevel-like voxel steps. Use facade geometry or terrain contours behind them, then silhouettes and atmosphere in the distance. Check detail after scaling to a phone viewport. Add detail that survives the resize and supports the scene's depth, use, or action.

## Build the geometry

- Begin with the recognizable silhouette in a few big volumes. For a curved voxel hero, sample ellipsoids or other implicit shapes on an integer lattice, write them into a shared occupancy map, and add signature features as small shaped regions or hand-placed blocks. Sample radial patterns in angle and distance where a form repeats around a center. Cull a solid voxel when all six neighbors are occupied, unless the model will expose its interior later. Apply small seeded color variation inside each material region. Use a localized finer grid for facial features, trims, and hero surfaces that fill the frame.
- For architecture, make the repeat count, elevation steps, taper, and major color divisions explicit. Construct seams, stripes, and edge trim as continuous paths or surfaces so the pattern holds along a slope. Use smooth large terrain forms as supporting geometry if that gives grass, rocks, or vegetation a believable ground surface. Reserve localized point lights and emissive materials for plausible sources and visible accent details.
- Group repeated shapes in `InstancedMesh` batches. Keep static transforms in batches written once. Group moving opaque, bright unlit or emissive, and transparent geometry according to material, shadow, and depth behavior. When updating transforms or colors, set the relevant buffer's `needsUpdate`, set the active instance count, and handle dynamic bounds. Reuse matrices and vectors in tight loops. Track capacity and surface overflow during development.
- Animate blocks with joints and groups. Derive transforms from time, with planted feet or stable contact anchors where visible. For paths, precompute waypoint phases and use time to select the current phase. Use staggered starts, distinct gait phases, and different roles in the frame. Transform rope endpoints from local points on the actor and prop into world space each frame. Use a sagging midpoint under low tension and straighten it under load. Make squash, recoil, and settle happen on the same event as the count or threshold.
- Choose the modeling route by silhouette and camera distance. Procedural construction works for graphic silhouettes, modular scenery, and dimensioned structures. For intricate geometry that is available as a suitable mesh, inspect the source model, voxelize it, verify its silhouette and materials from several views, and split moving parts so the resulting model can be posed. Keep reel-specific data, proportions, and assets in the reel project. Extract a builder when its dimensions, colors, timing, or materials can be supplied as parameters to a second scene.

## Verify the assets in context

Render a readable front or three-quarter still and check the intended camera at phone size. Check material grouping by looking at a softly lit frame, contact by scrubbing the motion, and layer clarity by looking at the full composition. Compare the raw 3D frame with the composited version for occlusion by cards, labels, and platform overlays. Make the biggest visible changes first.

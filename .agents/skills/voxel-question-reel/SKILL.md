---
name: voxel-question-reel
description: Build an offline vertical Kytheros promo around one number-trivia question, a five-second countdown, and a detailed Three.js voxel scene that physically reveals the answer. Covers staging, timing, raster and optional path-traced rendering, sound, and delivery.
---

# Build a Kytheros voxel question reel

A reel uses one published question and ends with a branded invitation to play. This is a high-effort task: put extreme attention into the details, including multiple characters, background objects, and good lighting.
You absolutely should look at the [Thanksgiving turkey reel](../../../media/reels/kytheros_reel_day17_v3_sfx.mp4) and the [Hunger Games reel](../../../media/reels/kytheros_reel_day16_v3_sfx.mp4) for examples of a job well done.

## Plan the number and action

- Capture the actual question number, wording, answer, units, rounding, and source. Use the supplied or archived puzzle for an older question. Build a short fact from the source if it fits the card. Calculate the physical count or threshold before choosing the visual. Define what the viewer sees start moving, what increases, what changes at the exact answer, and what closes the shot.
- **Threshold reveal.** Use one time-to-value function for the gauge, environmental force, and trigger. Show a visible cause and stronger signs of strain as the value rises. If the readout rounds to whole units, keep it one display step below the answer until the trigger so the number and change land together. At the answer, change the hero's physical state and let nearby characters or props react. Use visible contact, compression, and follow-through to sell the change.
- **Quantity reveal.** Compute the displayed total from the completed layers, with an explicit remainder rule if needed. Put the scale cue beside the action from a stable camera angle. Make a piece change state on contact so viewers can follow the accumulation at playback speed. Use a comparison object when it makes the answer easier to read.
- Make the setting and motion explain the question as well as the end result. Open with recognizable activity already in motion. In an appropriate scene, a start cue can launch a staggered group action during the countdown. Give the reveal a cause, acceleration, impact, and reaction. Plan the entry framing, reveal framing, and a stable closing composition. Use camera cuts or a continuous move according to what best preserves spatial understanding.

## Shared timeline and mobile layout

| Default time | Beat |
| --- | --- |
| 0–2.2 s | Type the question from the opening frames over a moving scene. |
| 2.5 s | Pop a yellow `PAUSE FOR MORE TIME` banner and pause icon below the question card. Pulse it through the countdown. |
| 2.8–7.8 s | Show five disappearing countdown blocks at one-second intervals. |
| 7.8 s | Clear the countdown. Break or open the question prop when the scene uses one. |
| ~8.2 s | Start the measurable action and introduce its readout. |
| ~10.6 s | Hit the exact answer. Synchronize the card, hero payoff, and impact sound. |
| 13.6–16.8 s | Hold the play card and use a short tower-stack or equivalent branded scene payoff. |

The banner asks the viewer to pause in their video player if they need longer to read or guess. The video clock continues and the prompt clears when the timer ends. Keep a full five-second countdown, leave time to read the question, and give the answer and CTA their own holds. Share named beat times across the 3D pose, UI, frame capture, and audio. Start with five visible blocks, remove one per elapsed second, and hide them on expiry. Keep the answer area blank until the measurable action begins. The first displayed number must describe the scene at that time. Show the exact answer on the card when the visual payoff lands.

| Element | Starting layout at 1080×1920 |
| --- | --- |
| Wordmark | Gold **KYTHEROS** centered at x=540, with the glyphs beginning around y=290. Use Press Start 2P and a dark outline. Keep the wordmark across question, answer, and end. |
| Card | Navy panel at x=56, y=380, w=968, h=520. Top row carries the question index, puzzle size, and date. Left-align the question in VT323. Reserve a full row below the wrapped copy for the countdown blocks. |
| Pause banner | Centered at x=160, y=922, w≈760, h≈86. Gold fill, dark text, pause glyph at left. Start with a short pop, then alternate the whole banner between 100% and 82% opacity every 0.45 s until the countdown ends. Keep the words readable in both states. |
| Scene | 3D fills the whole canvas. Keep the primary action and readout visible below the card and banner, roughly y=1010–1570, and to the left of the lower right rail near x=960. Use the lower edge for decorative foreground. |
| Answer | Same card, with a small **ANSWER** tag, large gold number, smaller unit, then a short fact and source when present. Fit the number and unit as a pair. |
| End | Same brand and card. Show the puzzle invitation, **KYTHEROS.APP**, and a green **PLAY FREE** button. For a six-question daily, use **5 more today** when applicable. Keep the final composition steady enough to read. |

Use the actual game data and local fonts. Measure text after fonts load, test the longest line and largest number, and protect the timer row and factual text from wrapping into each other. Use Silkscreen for short labels. Composite the UI over the finished 3D frame at native resolution. Verify the layout at phone size and against the intended platform overlay.

## Preproduction deliverables

- **Answer model.** One line of math or a threshold condition. Note the starting state, visible intermediate state, and exact final state, plus where each state is read on screen.
- **Beat sheet.** For each timed beat, name the primary moving subject, its target or contact point, how the world reacts, the framing and screen position, what the card shows, and the sound cue if used. Give the viewer a stable wide view or a deliberate close view depending on what must be understood.
- **Asset list.** Identify the hero, interaction props, all actors with a job, the foreground and background kits, the materials and practical lights they need, and effects that clarify motion. Use the planning ranges in [the assets skill](../voxel-question-reel-assets/SKILL.md). Check the shot with blocks in place before committing to the full asset list.

## Build, iterate, export

1. Use [the assets skill](../voxel-question-reel-assets/SKILL.md) to design the hero, stage foreground/midground/background, and build the interacting props. Block out the scene and check silhouettes under the target camera before spending time on fine voxels.
2. Implement independent question data, a shared beat timeline, a deterministic 3D pose function, a transparent 2D compositor, and offline frame capture. Use the diorama raster preset and the implementation contract in [the rendering reference](references/rendering.md). For the animation, use time-based easing and explicit contact beats, with seeded variation and absolute-time poses so a frame has the same staging when rendered out of order.
3. Put one or two useful secondary actions into each beat. Work through raw 3D stills and composited stills at the opening, countdown, midway through the reveal, exact payoff, aftermath, and end card. Iterate on the largest composition, proportion, lighting, or clarity gaps. Render a short motion draft around the payoff before a full-quality pass.
4. Mix scene ambience and selected cues from the same beat times. Align the pause pop, ticks, reveal cue, contact or threshold impact, reaction, and end-stack sounds where used. Check that motion motivates the sound and the whole reel reads on mute. Keep the sound-effects cut and the silent cut on the same video frames.
5. Give the draft, brief, answer math, and reference views to the [review skill](../voxel-question-reel-review/SKILL.md). Repeat checks on the revised encode. Deliver `media/reels/kytheros_reel_dayNN[_vK]_sfx.mp4` and its `_silent.mp4` companion at 1080×1920, 30 fps. For reels outside the daily set, use a descriptive project name.

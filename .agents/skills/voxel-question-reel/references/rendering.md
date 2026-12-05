# Offline Three.js diorama rendering

Use the raster preset for the normal workflow, from blockout through final export. Compare a few matched frames with a path tracer if bounced light, broad emissive surfaces, or material reflections would make the action clearer or more tactile.

## Frame interface

- Keep the question, label, answer, units, sourced fact, and CTA in a data module. Keep the timeline in a separate module consumed by scene, cards, and sound generation. Keep all geometry specific to the question in the scene module.
- Expose `renderScene(time)` for raw 3D and `renderFrame(time)` for the final composite. Render frame `n` at `n / 30`. Derive character poses, camera, particles, lights, and totals from that time and seeded variation. Render the same interesting frame after two different seek orders and compare.
- Start with a perspective camera around 40–50° vertical FOV. Frame the main action with the card and phone overlay visible from blockout onward. A downward shift on screen can be achieved with `camera.setViewOffset(W, H, 0, -150, W, H)` at 1080×1920. Change this for the shot. Scale the offset with the internal buffer size for supersampled rendering. Use the same shifted camera to project anchors into the 1080×1920 UI coordinate space.
- Write camera position, look target, and FOV at each planned shot or movement boundary. Ease both position and target through slow moves. At the payoff, animate a brief decaying impulse only when impact calls for it. Keep an angle where the contact, movement direction, and amount can be read. Give the camera a rest on the CTA.
- Wait for geometries, textures, and fonts before setting browser readiness. Render the 3D layer first. Clear the previous composite and lay the transparent card and labels over it at 1080×1920 after all scene-only effects. Use the mid-shutter camera and time for projected anchors and keep UI crisp.

## Diorama raster preset

| Component | Starting value |
| --- | --- |
| Renderer | Three.js WebGL, pixel ratio 1, 1080×1920, ACES Filmic exposure 1.0. Use sRGB on color maps and authored color textures. Use linear data for normals and roughness. Preserve the drawing buffer if using immediate canvas capture and verify readback. |
| Key | Warm directional light near the camera side and above the hero. Start around intensity 2.2 under the historical Three.js r170 stack. Frame the shadow camera tightly around the action. Start with 4096² PCF soft shadows for an offline render. Check bias at the feet, thin details, and contact. |
| Fill and separation | Cool sky hemisphere with a warmer ground bounce, around 0.9 in the historical preset. Cool rear/side rim around 0.9. Adjust for enough shadow detail and a distinct silhouette. Place small warm practical lights near visible sources. |
| Materials | Use roughness and color separation on the opaque geometry. Put above-threshold brightness on actual highlights or a small set of emissive or unlit details. Keep the hero body readable with ambient and key light. Give background surfaces variation in value, roughness, and depth. |
| Passes | Half-float target, 4× MSAA where supported. `RenderPass → GTAOPass → UnrealBloomPass → OutputPass`. GTAO starting point: radius 6, distance exponent 1.5, thickness 2, scale 1.2, blend 0.9. Bloom starting point: strength 0.55, radius 0.55, threshold 0.92. Retune AO radius to scene units and bloom to exposure. Set the output color transform once. |
| Depth | Grade the sky and use fog or haze to separate distance layers. For transparent mist, use a separate depth-tested render pass after AO. Check readability and highlights on the actual export. |

For bright outdoor scenes, an HDRI environment can supply diffuse and specular fill. Retain a directional shadow key. A proven higher-quality raster option is N8AO followed by mist and restrained bloom, then subtle horizontal/vertical tilt-shift centered on the hero. Render the scene at 2160×3840 and accumulate five evenly spaced subframes over a half-frame shutter for 30 fps. Use offsets `((k + 0.5) / 5 - 0.5) * 0.5 / 30` seconds for `k = 0..4`. Clamp at the start and end and avoid blending across hard cuts. Downsample before compositing the card. For quick iteration, disable motion blur and use single-frame stills first.

## Browser capture and encode

Use a local HTTP server for modules and relative assets. Pin a compatible set of Three.js and add-on versions. Launch a GPU-capable Chrome session, listen for page errors, and wait for a readiness signal after warm-up. Capture full-size frames through Puppeteer or Playwright and inspect a few decoded images before batch rendering. For a 16.8 s cut, expect 504 frames indexed 0–503. Write numbered frames for resumable jobs or stream frames in order and check the encoder's exit status.

```sh
ffmpeg -framerate 30 -start_number 0 -i frames/f%04d.jpg \
  -c:v libx264 -pix_fmt yuv420p -crf 17 -preset slow \
  -movflags +faststart reel_silent.mp4

ffmpeg -i reel_silent.mp4 -i sfx.wav -map 0:v -map 1:a \
  -c:v copy -c:a aac -b:a 192k -movflags +faststart reel_sfx.mp4
```

Render or pad the audio bed to the exact video duration. Check dimensions, frame rate, frame count, duration, and the expected audio streams with ffprobe. Review the final encode at full speed and on a phone-sized display.

## Optional path-traced finish

Compare the same camera, exposure, and moment in both renderers. Test opening, action, and hero frames and a short moving span before a full batch. On this repo's GTX 1080 farm, see `reels/renderfarm/HELP.md` for the path-tracer page contract, job lifecycle, and issues. The client accepts a project under `reels/<dir>` and the default page is `ptvideo.html`. Designate a fresh job name or output directory to distinguish rerenders from existing frames.

Pose once per frame and build or update the traceable world from it. For the farm's WebGL pipeline, bake instance transforms and colors into merged geometry as needed, use supported environment textures, and convert bright practicals to emissive materials where they should light surrounding surfaces. Keep effects such as thin particles and UI in appropriate raster layers. Use a raster depth pass for shared depth-aware compositing. On the historical hybrid path, synchronize GPU output before readback, sanitize invalid values before denoising, and check every chunk's first frames and seams for lighting dropout. If large-canvas capture gives black frames or stale UI, read the final render target into pixels and fully overwrite the output before drawing the overlay. Visually inspect flagged frames and retry affected ranges, then verify the assembled MP4.

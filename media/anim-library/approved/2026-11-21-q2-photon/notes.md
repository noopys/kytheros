# Daily #12 (2026-11-21) Q2: light from the Sun (unit: min)
Idea: "Sunlight's commute". A photon leaves the Sun and races left to right while the solar system scrolls past
(stars streak, Mercury then Venus slide by at 39% / 72% of the trip). The minutes count ticks up from 0, the photon
pulses on each new minute, then decelerates and lands on Earth with a flash just as the count hits the guess.
Earth always arrives at the guess, so it never hints at the real answer.

- Anim: 3.6 s (measured 3.63 s in the recording), count 0.12-2.75 s, fade from 3.32 s. Shared TL like style-ship.
- Files: q2-photon.js (scene, exports createScene + createPhotonScene + TL), models-q2.js (sun, prominence,
  rocky planets, Earth with flush clouds, additive glow sprites). Imports only three, three/examples, ./voxel.js, ./models-q2.js.
- Registry line (production): { id: 'photon', date: '2026-11-21', index: 1, text: /light from the Sun/i, from: 0, load: () => import('./q2-photon.js') }
  Copy BOTH q2-photon.js and models-q2.js into src/anim/.
- lite: no MSAA, no GTAO (GTAO is off by default anyway), no shadows at all (space). degrade() is a no-op unless ao.
- Tech notes: NeutralToneMapping (ACES washed out the golds); glows are sprites with CustomBlending that also add
  alpha, so they composite as valid premultiplied colour over the page sky; a final edge-mask ShaderPass fades the
  canvas edges so glows never show the canvas rectangle; Earth's day/night terminator is baked into vertex colours per frame.
- Recording: fake answer 11, guess 6 (scores 55); the reveal fact text was replaced in the mock because the real fact
  contains the answer. Edge stills: guesses 1, 14, 500 (edge-cases.png). Note: a count above 8 passes through 8 mid-flight
  (like any count), but never stops there.
- Test harness (local only, port 5302): test-harness/ (vite.q2.config.js redirects main.js's registry to q2-index.js).

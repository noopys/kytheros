# 2026-11-24 (Kytheros Day 15) Q1: Nvidia market value added the day Jensen Huang was rehired (unit "billion $")
Idea: voxel Jensen Huang (black leather jacket, grey-templed side part, grin) on the keynote stage in front of the NVIDIA screen holds an RTX card overhead while a giant green stock candle grows beside him; count +$0B -> +$<guess>B (T for trillions via FORMAT), confetti + up-arrow at the end.
Registry: { id: 'nvidia', date: '2026-11-24', index: 0, text: /Jensen Huang.*market value/i, from: 0, max: 100000 }
Finish pass (Nov 23 PM, stuck-build recovery): spotlight cone opacity 0.2 -> 0.1 (washed out Jensen), ortho half-height 37.5 -> 40.5 (less clipping of the raised arm).
Checks: real local UI (/tmp/ky-n24-all, vite :5931, /api mocked, FAKE answer 500), guess 420: count 0 -> exactly +$420B, monotonic, green check, anim 3.87 s incl. badge hold, no page errors (only 403s for external images + Canvas2D readback warnings).
Rough spots: the WELCOME BACK pixel text and heart/band-aid are mostly hidden behind Jensen/card at phone size; caricature relies on jacket + hair. Swiftshader only.
Files: n24-nvidia.js, models-n24-nvidia.js, style-frame-nvidia(-mid).png, turn-nvidia.mp4, turn-contact.png, harness/run.mjs.

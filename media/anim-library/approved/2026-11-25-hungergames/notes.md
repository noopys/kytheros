# 2026-11-25 (Kytheros Day 16) Q1: Hunger Games overseas opening (unit "million $")
Idea: "Sunrise on the Reaping". A voxel Katniss-style tribute (braid, quiver, bow) looses arrows at a golden Cornucopia; each count tick a gold coin spills out onto a growing heap while the sun rises behind the pines and a glowing Mockingjay pin hangs in the sky; at the end she raises the bow in celebration. Count UP from 0.
Registry: { id: 'hungergames', date: '2026-11-25', index: 0, text: /Hunger Games.*overseas/i, from: 0, max: 2000, load: () => import('./n25-hungergames.js') },
UNIT = 'MILLION $'. D = 3.6 s scene (measured 3.83 s in harness incl. result badge hold).
Checks (local UI, FAKE answer 140, guess 90): 0 -> 90 monotonic, green check, no page errors. Over-guess 1999 lands on 1,999 with red X (edge-over-1999.png); guess 105 and 5 fine; guess 1 lands on 1 (only one tiny coin, hard to see). Lite mode tested (touch) for stills.
Files: n25-hungergames.js (self-contained, imports three + ./voxel.js only), style-frame, turn mp4, contact sheet, harness/run.mjs.

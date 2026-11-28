# 2026-11-25 (Kytheros Day 16) Q4: players per team in rugby union (unit "players")
Idea: night match under floodlights; red-and-white HOOPED voxel players sprint on one per count and scatter (Halton scatter, so no number looks like a full team; no scrum). On the guess the first player kicks, the oval ball sails through the H posts with a sparkle burst, and everyone throws their arms up. Count UP from 0, stops on the guess. Real answer never shown.
Registry line:
  { id: 'rugby', date: '2026-11-25', index: 3, text: /players per team.*rugby union|rugby union.*players per team/i, from: 0, max: 60, load: () => import('./n25-rugby.js') },
Tests (local UI /tmp/kyth-n25-rugby, vite :5612, /api mocked, FAKE answer 13, guess 9): 0->9, lands on 9, green check, anim 3.87 s measured incl. badge hold (D=3.6). Scene-level guesses 0,1,2,4,12(lite),15,30,60 land exactly (edge-cases.png). Only console errors: font 403s from the dev harness, none from the scene.
Rough spots: swiftshader only; at 60 the pitch is a dense crowd (posts partly hidden); eyes read a bit like shades; daily-set date in harness is 11-24 UI shell. Guess above 60 skips the animation (max 60).

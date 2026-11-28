# 2026-11-26 (Day 17) Q1: Macy's parade balloon wind limit (unit mph, UNIT 'MPH')
Idea: "Hold the balloon" - a giant Tom Turkey balloon (pilgrim hat) on handler ropes along a Manhattan parade route past the MACY*S storefront; wind (the count) builds, balloon is shoved back/down, flags stream, leaves/confetti race, final gust knocks a cap off. Wind relative to the guess.
Registry: { id: 'parade', date: '2026-11-26', index: 0, text: /Macy's parade.*balloons/i, from: 0, max: 500, load: () => import('./n26-parade.js') }
Tests: tests/anim.mjs QUICK local all ok (4.49 s, swiftshader), live all ok (4.27 s). Edge guesses 0 and 480 (lite) render. Commit 849ddc0, live 6ca2b332.
Still: still-ui.png (real UI 390x844@3x, fake answer 31, guess 24). No full-turn mp4 (urgent ship).

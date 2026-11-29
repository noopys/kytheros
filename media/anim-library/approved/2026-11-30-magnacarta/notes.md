# 2026-11-30 (Kytheros Day 21) Q4 (index 3): "In what year was Magna Carta first sealed?" (no unit; year shown as 1215-style, no comma)
Idea: "Sealed at Runnymede". A lantern-lit meadow by the Thames, striped pavilion behind. Voxel King John (auburn pageboy, short beard, gold crown, red tabard with gold lions,
ermine-trimmed purple mantle) at a sloping desk while a tonsured clerk scratches the MAGNA CARTA charter line by line, count running as he writes; two chain-mailed barons with banners glare.
When the count lands on the guess the king brings the great seal into the red wax: splat, gleam, barons nod. Count UP from 0. Scene timing depends only on the count timeline, never the real answer.
Registry: { id: 'magnacarta', date: '2026-11-30', index: 3, text: /Magna Carta.*sealed|sealed.*Magna Carta/i, from: 0, load: () => import('./n30-magnacarta.js') } (no max)
Scene: src/anim/n30-magnacarta.js, D 3.45 (count 0.3-2.55, fade 3.12-3.45).
Tests (own worktree work/magna, vite :5812, real UI 390x844, /api mocked, FAKE answer 1303, guess 1066): full turn mp4 (2x): empty card -> type -> Lock It In -> count to 1066 -> result -> next; 0 console errors.
Edge stills: guess 1 and 999,999,999,999 both play and land on the guess. tests/anim.mjs (DAY=21 QI=3 DATE=2026-11-30 QUICK): animation starts, count visible, count 0 -> guess, no console errors; badge / stage restored / anim length / chunk-capture are the known stale checks (same as Titleist).
Review: self-review against the review skill criteria (no separate reviewer agent was available): recognizable at phone size (crown/king, MAGNA CARTA charter, red wax seal, mail barons); rough spots: barons' faces hidden by coifs, seal handle reads a bit like a bowl.

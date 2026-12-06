# KYTHEROS
Live at https://kytheros.app (old https://kytheros.madeofgame.workers.dev redirects there; see scripts/deploy-notes.md "Custom domain").
Daily number trivia: six questions a day, every answer a whole number. Closest without going over. Each answer earns a
ranked tier (`src/core.js` `tierFor`). From puzzle #27 (6 Dec 2026, scoring v3): 💎 Diamond exact = 100, 💠 Platinum within 20% under = 80,
🥇 Gold within 50% under = 70, 🥈 Silver within 80% under = 50, 🥉 Bronze further under = 30, 💥 Bust (over) = 0. Earlier days stay on
v2 (100/80/50/20/0/0); stored v2 rows are not rewritten. On answers 2–4, 1 under is Platinum; a guess of 0 never scores. Max 600 a day.
Tier emblems are prerendered voxel sprites (`scripts/tiers/`, `src/tiers/`); leftover v1 rows are re-scored onto v2 from their guesses
(`worker/rescore.js`, migration 0019).
Sister game of Made Of (https://madeof.kytheros.app); each footer cross-promotes the other.

- `src/` front end (Vite, no framework): `main.js` game + UI, `pixel.js` canvas pixel-art blocks, `core.js` shared scoring/day logic.
- `worker/` Cloudflare Worker: puzzle/guess/score/today/sources API (D1), `/r/<channel>` attribution, SEO pages.
- `scripts/questions.src.mjs` the question bank; `scripts/verify-questions.mjs` the source checker.
- `tests/e2e.mjs` Playwright end-to-end test (mobile + desktop); screenshots land in `marketing/`.
- Deploy: see `scripts/deploy-notes.md`.

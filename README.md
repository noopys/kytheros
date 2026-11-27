# KYTHEROS
Live at https://kytheros.app (old https://kytheros.madeofgame.workers.dev redirects there; see scripts/deploy-notes.md "Custom domain").
Daily number trivia: six questions a day, every answer a whole number. Closest without going over. Each question scores
round(100 × guess ÷ answer), or 0 if over (that block crumbles; the rest of the tower stands). Max 600.
Sister game of Made Of (https://madeof.kytheros.app); each footer cross-promotes the other.

- `src/` front end (Vite, no framework): `main.js` game + UI, `pixel.js` canvas pixel-art blocks, `core.js` shared scoring/day logic.
- `worker/` Cloudflare Worker: puzzle/guess/score/today/sources API (D1), `/r/<channel>` attribution, SEO pages.
- `scripts/questions.src.mjs` the question bank; `scripts/verify-questions.mjs` the source checker.
- `tests/e2e.mjs` Playwright end-to-end test (mobile + desktop); screenshots land in `marketing/`.
- Deploy: see `scripts/deploy-notes.md`.

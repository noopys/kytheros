# KYTHEROS
Live at https://kytheros.app (old https://kytheros.madeofgame.workers.dev redirects there; see scripts/deploy-notes.md "Custom domain").
Daily number trivia: six questions a day, every answer a whole number from 1 to 10,000. From puzzle #33 (12 Dec 2026) players pick
a range; the tighter it is, the more points (`src/range-core.js`): 💎 exact 100, 💠 80–90, 🥇 70–79, 🥈 50–69, 🥉 1–49, 💥 outside 0.
Max 600 a day. Days before #33, and their archive, keep the single-number guess (closest without going over, `tierFor` in `src/core.js`).
Stored rows are never re-scored; each keeps its `scoring_version`.
Sister game of Made Of (https://madeof.kytheros.app); each footer cross-promotes the other.

- `src/` front end (Vite, no framework): `main.js` game + UI, `pixel.js` canvas pixel-art blocks, `core.js` shared scoring/day logic.
- `worker/` Cloudflare Worker: puzzle/guess/score/today/sources API (D1), `/r/<channel>` attribution, SEO pages.
- `scripts/questions.src.mjs` the question bank; `scripts/verify-questions.mjs` the source checker.
- `tests/e2e.mjs` Playwright end-to-end test (mobile + desktop); screenshots land in `marketing/`.
- Deploy: see `scripts/deploy-notes.md`.

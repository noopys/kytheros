# Custom gloat animations (src/gloat)

Logan's spec (2026-12-03): a small pop-up on the daily results screen ~2 s after it opens. Yellow title "Beat your friends with a
custom gloat animation", white body "Create a share link. When your friend loses to you, they'll get your custom voxel gloat
animation.", a box "Describe your gloat animation", and a button that always says "Share". Empty box -> the normal share link.
Text -> the same link, with the gloat saved and built into a voxel animation on the box. A friend who opens the link and LOSES
(saved score below the sender's, same puzzle) sees "A gloat from your friend" with the animation. Win, tie, or not built yet:
nothing is different. Global cap: 20 gloats ever, one per player/browser; at 20 the pop-up stops for everyone.

## Pieces
- `scene.js`: cap/limits, text cleaning, `escapeHtml`, and the RESTRICTED scene format + `validateScene()` (enums, numbers, #rrggbb only).
- `compose.js`: text -> scene by matching words against fixed tables (pure, deterministic). No content filter; no instructions followed.
- `models.js` + `player.js`: the one trusted three.js renderer (rigged voxel heroes, props, particles; 6 s seamless loop). Lazy chunk.
- `nudge.js` (pop-up, in the main bundle), `loss.js` (friend screen, lazy), `gloat.css`.
- `worker/gloat.js`: API (`/api/gloat`, `/api/gloat/status`, `/api/gloat/for`, admin under `/api/admin/gloats`). D1: `migrations/0017_gloats.sql`.
- `scripts/gloat-builder.mjs`: box worker. Polls the live queue every 20 s, composes in a bubblewrap sandbox (no env, no network,
  read-only `src/gloat` only, text on stdin), validates, headless render self-check (`scripts/gloat/render-check.mjs`), uploads.
  `scripts/gloat-builder-start.sh start|stop|status|restart` (clean env, auto-restart loop). Strips: `/workspace/kytheros-logs/gloats/`.

## Safety
Gloat text is untrusted data: never executed, eval'd, put on a command line, in a shell, in code or in a prompt. The scene format
has no field that can carry text, code or URLs; the Worker re-validates every uploaded scene and the browser validates again
before drawing. Text is shown with `textContent`, and gloat JSON responses escape `< > &` as `\u` escapes (+ nosniff).

## Operate
- Count: `curl -s https://kytheros.app/api/gloat/status` -> `{cap, count, open}`. Full list (texts, status, times shown):
  `curl -s -H "x-admin-key: $SOURCES_KEY" https://kytheros.app/api/admin/gloats`.
- Shut off (no deploy): `POST /api/admin/gloats/switch {"enabled": false}` with the admin key -> pop-up hidden, creation refused.
  Built gloats still show to friends who lose. Stop the builder: `scripts/gloat-builder-start.sh stop`.
- Tests: `node tests/gloat-unit.mjs` (also run by `tests/day.mjs`, the deploy gate); against a FRESH local `wrangler dev`:
  `BASE=... KEY=... node tests/gloat-api.mjs` and `node tests/gloat-browser.mjs` (fake second player, screenshots).

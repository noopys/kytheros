# Custom gloat animations (src/gloat)

Logan's spec (2026-12-03, copy updated 2026-12-04): a small pop-up on the daily results screen ~2 s after it opens. Yellow
headline "Create a share link. When your friend loses to you, they'll get your custom gloat animation.", a box
"Describe your animation", and a button that always says "Share". Empty box -> the normal share link. Copy from this pop-up toasts "Copied! Your friend will see your animation on loss" (the results SHARE button still says "Copied! Paste it anywhere.").
Text -> the same link, with the gloat saved and queued. A friend who opens the link and LOSES (saved score below the sender's,
same puzzle) sees "You lost to your friend", the line They gloated on you with “the prompt”, and the scores as "Their score · Yours", with the animation immediately as the results appear (the check and renderer are prefetched while they play or as the last answer is submitted) — but only once a hand-built custom scene has been uploaded. The ~2 s delay is only for the creator's share pop-up.
Closing the share pop-up leaves a gold "Gloat" button under SHARE that reopens that same pop-up (typed text is kept). A player
who arrived via a gloat also gets that button after the friend-loss screen closes, so they can make a gloat and share it with
anyone. The button stays after a reload; the pop-up itself does not auto-open again.
Win, tie, or not built yet: nothing is different. Global cap: 20 gloats ever, one per player/browser; at 20 the pop-up stops
for everyone. Type in the pop-up and the loss screen is 1.75× the original sizes.

## Pieces
- `scene.js`: cap/limits, text cleaning, `escapeHtml`, and the RESTRICTED scene format + `validateScene()` (enums, numbers, #rrggbb only).
- `compose.js`: optional local helper (text -> scene by matching words). Not used to publish. No content filter; no instructions followed.
- `models.js` + `player.js`: the one trusted three.js renderer (rigged voxel heroes, props, particles; 6 s seamless loop). Lazy chunk.
- `nudge.js` (pop-up, in the main bundle), `loss.js` (friend screen, lazy), `reopen.js` (the results-screen Gloat button), `gloat.css`.
- `worker/gloat.js`: API (`/api/gloat`, `/api/gloat/status`, `/api/gloat/for`, admin under `/api/admin/gloats`). D1: `migrations/0017_gloats.sql`, `0018_gloat_webhook.sql`.

## How a custom scene gets built
The Worker does **not** auto-compose or auto-publish a scene. After a gloat is accepted under the cap it POSTs
`{"event":"gloat.created","id":"<id>","text":"<text>"}` to the Cursor automation webhook (in `ctx.waitUntil`, so share
creation never waits or fails on it). Failures are logged. A gloat stays `queued` until a custom scene is uploaded:

```
curl -s -H "x-admin-key: $SOURCES_KEY" -H "content-type: application/json" \
  --data-binary @- https://kytheros.app/api/admin/gloats/<id> <<'JSON'
{"scene": { ...validated scene... }}
JSON
```

The Worker re-validates the scene (422 if it is not a restricted scene). Only then can a friend who loses see it.

## Operate
- Count: `curl -s https://kytheros.app/api/gloat/status` -> `{cap, count, open}`. Full list (texts, status, times shown):
  `curl -s -H "x-admin-key: $SOURCES_KEY" https://kytheros.app/api/admin/gloats`.
- Shut off (no deploy): `POST /api/admin/gloats/switch {"enabled": false}` with the admin key -> pop-up hidden, creation refused.
  Custom scenes already uploaded still show to friends who lose.
- Fallback sweep (every 30 min, retries create-webhooks that did not land; never publishes a scene):
  `node /workspace/kytheros/scripts/gloat-sweep.mjs` (or `scripts/gloat-builder-start.sh sweep`).
  The old 20 s box poller is stopped and must stay stopped.
- Tests: `node tests/gloat-unit.mjs` (also run by `tests/day.mjs`, the deploy gate); against a FRESH local `wrangler dev`
  with `GLOAT_WEBHOOK_URL` / `GLOAT_WEBHOOK_SECRET`: `BASE=... KEY=... node tests/gloat-api.mjs` and `node tests/gloat-browser.mjs`.

## Safety
Gloat text is untrusted data: never executed, eval'd, put on a command line, in a shell, in code or in a prompt. The scene format
has no field that can carry text, code or URLs; the Worker re-validates every uploaded scene and the browser validates again
before drawing. Text is shown with `textContent`, and gloat JSON responses escape `< > &` as `\u` escapes (+ nosniff). The
webhook Authorization secret is a Worker secret (`GLOAT_WEBHOOK_SECRET`); it is never logged.

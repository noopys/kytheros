## Ladder deploys whenever its live build isn't main (2026-12-18)
- `scripts/deploy.sh` now reads `build` from https://ladder.kytheros.app/api/health and deploys Ladder whenever it isn't this commit's `games/ladder` tree (`git rev-parse HEAD:games/ladder`), passing it as `--var LADDER_BUILD:<tree>`. The sync file is still written but no longer decides. A hand deploy sets no build, so the next run of deploy.sh replaces it with main.
- Pushes to GitHub main deploy only the kytheros Worker, through Cloudflare Workers Builds (the "Workers Builds: kytheros" check on each commit). No Workers Build exists for Ladder, so Ladder goes live only when deploy.sh runs on the box or someone deploys it by hand. That is why the 15-second turn clock (3ce8081, Dec 16) was on main but not live through Dec 18. Check what's live with `curl https://ladder.kytheros.app/api/health` (`build` should equal `git rev-parse origin/main:games/ladder`).

## Ladder deploys with Kytheros (2026-12-14)
- `scripts/deploy.sh` now also deploys the Ladder Worker (`wrangler deploy -c games/ladder/wrangler.jsonc`) when `games/ladder` changed since its last deploy (`/home/box/claude-inbox/ladder-sync-state.json`) and `games/ladder/test-backend.mjs` passes. Separate step: prints `ladder: deployed`, `ladder: unchanged, not deployed` or a WARN, and never fails or rolls back Kytheros. Its "Current Version ID" line is printed as "Ladder version ID" so the auto-deployer's health check keeps reading the Kytheros version.
- Before this, nothing in the repo deployed Ladder; it was uploaded by hand.

## Standard replaces Nudge (2026-12-13)
- Standard, the daily averages game, lives in this repo and Worker: https://standard.kytheros.app. `worker/index.js` hands every request whose Host is standard.kytheros.app (or standard.localhost in dev) to `worker/standard.js`; `kytheros.app/standard` 301s there.
- Front end: plain files in `public/standard/` (no Vite step), served from ASSETS under `/standard/`. `public/standard/game-carousel.js` is written by `scripts/build-data.mjs` from `src/game-carousel.js`.
- Questions: `worker/standard-questions.js`, 70 sourced averages = 14 days of 5. Day 1 = 2026-12-13 (#1), rollover midnight Pacific; after day 14 (Dec 26) the bank repeats from day 1 until more are added.
- D1 (DB, binding `kytheros`): tables `standard_guesses`, `standard_scores`, `standard_shares` are created lazily (CREATE IF NOT EXISTS), like the other lazy tables. Player ids starting `e2etest` are never stored.
- Hosting: after the main deploy, `scripts/deploy.sh` runs `wrangler triggers deploy` with a throwaway config listing the custom domains (kytheros.app, www.kytheros.app, standard.kytheros.app). That step can't fail the deploy; it prints `custom domains: ok` or a WARN. wrangler replaces the script's custom domains with that list, so add any new host there. (First try, 2026-12-13, passed `--domain` to `wrangler deploy`: the code went live but standard.kytheros.app was not attached, so the step was split out.) `"workers_dev": true` in wrangler.jsonc keeps the workers.dev host on. No routes in wrangler.jsonc on purpose: `wrangler dev` would rewrite request URLs to the first route and change the e2e gate.
- Nudge: removed from the games row, "also try" links, how-to-play and tests in Kytheros, Paxle and Speedometer. nudge.kytheros.app, its repo and NUDGE_DB are untouched and still up; the /players dashboard still reads NUDGE_DB.

## Range answers go live (2026-12-12, puzzle #33)

- From #33 the daily game and its archive use the range picker (`src/range-picker.js`, scoring in `src/range-core.js`, scoring_version 4). Days before #33 and their archive keep the single number.
- `/api/guess` and `/api/score` take a whole number or `{ lo, hi }`. A plain number still scores as v3, so players who had already answered #33 before the switch keep their scores, and a page loaded before the switch still works.
- Every answer from #33 on must be 1 to 10,000 (`tests/range-day.mjs`, `scripts/check-candidates.mjs`). If the bank runs out it wraps to Day 1, which has bigger answers, so add days before then.

## Daily Dash retired (2026-12-05)

- Removed the Daily Dash feature from the game, worker, tests, and docs. The gold "DAILY DASH / click me" sign, `/dash` page, `/d/<token>` personal links, enroll/SMS/Twilio sending, and the scheduled auto-send hook are gone. Old `/dash` and `/d/<token>` URLs 301 to `/`. `/api/dash*` returns 404.
- D1 tables (`dash_enrollments`, `dash_questions`, `dash_attempts`, `dash_winners`, `dash_events`, `dash_invites`, `dash_link_opens`, and related columns/indexes from migrations 0003–0009) are left in place. No data was dropped.
- PostHog: `dash_sign_seen`, `dash_clicked`, `dash_enroll_opened`, `dash_enroll_submitted`, and `dash_enrolled` are no longer captured. Raw historical events stay in PostHog (it cannot delete them). The "Daily Dash sign-ups (cumulative)" insight was soft-deleted and removed from the Games overview dashboard.

# Deploying Kytheros (production)

> **Question work:** read `taste-rules.md` first (Logan's taste rules plus the log of rejected questions and reasons). Generate, swap and reflow questions against it.

## Candidate gate (mandatory before any new question is accepted)

Every candidate question (new question, swap, fill or replacement) must pass this written gate **before** it is added to `scripts/questions.src.mjs`:

1. Read `taste-rules.md` (the whole file, not just the headings).
2. Run `node scripts/check-candidates.mjs <candidates.json>`: it flags length (27 words / 146 characters for the question and the fact), unscaled big answers, vague wording, year-guess questions, duplicate answers, near-duplicate wording or sources against the bank, and prints the rules list.
3. For **each** candidate, write down (in your notes, and in the report to the user) the rules it might violate (typically: fun/hook, too easy or known, estimable, niche, wording, repeat/variety) and a one-line PASS or FAIL. Reject or rewrite every candidate that fails, then re-run the check.
4. Only then verify the number with two real sources and `node scripts/verify-questions.mjs N`, and add it. Log the gate result in the fill report. How to add or replace a question: `question-howto.md`.

- Live URL: https://kytheros.app (since 2026-11-18 9:45 PM PT). The old https://kytheros.madeofgame.workers.dev redirects; see "Custom domain kytheros.app" below.
- Cloudflare account `882875428d3f2df9664429c66f548e3d`, workers.dev subdomain `madeofgame`
- Worker script: `kytheros` (compat date 2026-11-01, observability on). Separate from `made-of`; never touch that one from here.
- D1 database: `kytheros`, id `010a629d-c6f7-404a-baa3-84d088884dd7` (binding `DB`); `0001_init.sql` applied and recorded in `d1_migrations`
- Assets: `dist/` (binding `ASSETS`, SPA fallback, run_worker_first: /api/*, /r/*, /s/*, /about, /how-to-play, /robots.txt, /sitemap.xml)
- `SOURCES_KEY`: Worker **secret** since 2026-11-27 (was a plain_text var in wrangler.jsonc). Value in `.deploy/secrets.json` (gitignored); never paste it into docs, commits or chat.

## GitHub + `main` (since 2026-11-27) — read first
- Repo: **https://github.com/noopys/kytheros** (private), remote `origin`, default branch **`main`**. Logan's rule: **commit to `main` first, deploy only from `main`**, then push.
  The local branch `master` was renamed to `main` (a local symbolic ref `master -> main` is kept for old scripts; never push `master`).
- GitHub history starts at a fresh squashed commit (the old local history had SOURCES_KEY in wrangler.jsonc/notes/tests, so it was not pushed).
  The old history is kept locally as branch `master-history` (do not push it). To move an old-history branch onto main: `git rebase --onto main master-history <branch>`.
- **Deploy:** `scripts/deploy.sh` = `.deploy-lock` + merge `origin/main` + clean worktree of main HEAD + `npm run build` + `wrangler deploy` + push main to GitHub
  (prints live version and rollback id; flock lock shared with the auto-deployer). It never applies D1 migrations (warns if any are pending). Still verify per the steps below and log the deploy here.
- Auth for git: `scripts/git-origin.sh` (GIT_ASKPASS reading env `GITHUB_TOKEN_KYTHEROS`, falling back to `GITHUB_TOKEN_PAXLE`; never print it or put it in a URL).
- Secrets: `SOURCES_KEY` and `PREVIEW_TOKEN` are Worker secrets (not in wrangler.jsonc); values in `.deploy/secrets.json` (gitignored).
- **Everything is in the repo (since 2026-11-27).** Binaries are Git LFS objects (see `.gitattributes`: png jpg gif webp mp4 webm mov glb wav mp3 ogg zip woff2 pdf under `media/`, `marketing/`, `shots/` only;
  `public/` and `src/` assets stay plain git because the deploy build reads them). Layout:
  `media/anim-library/` (was `/workspace/kytheros-anim-library`: approved scenes, builds, dash, stack, ui-fixes), `media/reels/` (the marketing reels and contact sheets from `/workspace/kytheros-reel-*.mp4` etc.),
  `media/work/<name>/` (the old working dirs `/workspace/kytheros-anim`, `anim-q1..q6`, `magellan-anim`, `share-anim`, `kytheros-shots`, `kytheros-ui`, `kytheros-boss-preview`, ...), `marketing/`, `shots/`, `dash-research/`.
  The routines still write to the old box dirs (`/workspace/kytheros-anim-library` etc.); **before committing run `scripts/sync-media.sh`** (copies new/changed media into `media/`, never deletes, refuses if a secret value is present), then `git add media` + commit; LFS picks binaries up by extension.
  New media made directly in the repo: just `git add` it. **Never commit** `.deploy/`, `.env*`, `.dev.vars`, secrets/tokens, D1 dumps or player data (phone numbers, signups) even in screenshots; scan first (`rg` for keys/phones).
  Left out on purpose: raw frame sequences (`rec/`, `rec-*/`, ~2.9 GB of PNG frames; regenerable from the scripts), `node_modules`, `.vite-cache`, `dist`, stale full copies of this repo (`app/`, `voxel-app/`, `/workspace/kytheros-boss|fb|over-mockups`; the last two live on as branches `feedback-ui` and `over-nudge-mockups`) because they embed old secrets/history, `.preview-keys`, `.review/` scratch.
  **LFS budget (GitHub free = 10 GB storage + 10 GB bandwidth/month): the repo uses about 1.3 GB.** A full clone with LFS downloads all of it, so clone with `GIT_LFS_SKIP_SMUDGE=1` (pointers only) and `git lfs pull --include="media/reels/x.mp4"` for single files. The deploy script and the auto-deployer already skip LFS downloads. Keep new media small (no raw frame dumps, no screen recordings you will not use).
- **Auto-deploy (since 2026-11-27): anything pushed to GitHub `main` goes live by itself.** `scripts/autodeploy-watch.sh` (ported from Paxle) polls `origin/main` every 120 s and, when it has commits that are not in local main AND live:
  merges them in a temp worktree (fast-forward, else a merge commit, so local work is merged, never reset over) -> `npm run build` -> local `wrangler dev --local` -> gate: `tests/day.mjs` (unit), `tests/e2e.mjs` (full mobile + desktop playthrough, share text, SEO routes), `tests/live-health.mjs` (smoke) ->
  fast-forwards local `main` -> `scripts/deploy.sh` (build, wrangler deploy, pushes main) -> `tests/live-health.mjs` against https://kytheros.app (API, today's puzzle has 6 questions and no answers, homepage, real browser load with no page/console errors, and the 100% version is the one just deployed).
  If the live check fails it runs `wrangler rollback <previous version>` itself and marks that origin SHA failed (not retried until origin/main moves). A failing build/test never deploys. A whole cycle is about 2 min of testing + the deploy.
  - Start/stop/status: `scripts/autodeploy-start.sh [start|stop|status]` (idempotent, `setsid nohup`; safe to call from any routine). Log `/workspace/kytheros-logs/autodeploy.log`; test logs `autodeploy-*.log` beside it;
    status `/home/box/claude-inbox/kytheros-autodeploy-status.json` (states: idle, testing, deploying, deployed, test_failed, rolled_back, waiting_lock, waiting_merge, conflict...); pidfile `/workspace/kytheros-logs/autodeploy.pid`.
  - **Lock:** `.deploy-lock` is now a real `flock` (the file always exists; the lock is the flock). `scripts/deploy.sh` (daily build / animation routines) and the watcher take the same lock, so they never race; a busy lock just means "retry next poll". Never `rm .deploy-lock`.
  - "What is live" is `/home/box/claude-inbox/kytheros-sync-state.json` (`kytheros_commit`), written by every `scripts/deploy.sh` run (routine or watcher), so the watcher never redeploys a commit that is already live.
  - **Routines still work as before:** commit on `main`, run `scripts/deploy.sh` (it merges `origin/main`, deploys, pushes). Local commits that are never deployed get pushed by the watcher after 15 minutes; commits waiting for a push ride along into the next tested deploy. Uncommitted edits to tracked files that block a merge only delay it (state `waiting_merge`).
  - Contributor commits are treated as untrusted *code* but are deployed (Logan's call): builds/tests run with the GitHub tokens scrubbed from the environment, but the box's wrangler login is reachable by any code that runs on it, so review risky PRs by eye. D1 migrations are NEVER applied automatically (deploy.sh warns); apply deliberately.
  - Stop it while doing risky multi-step work on main: `scripts/autodeploy-start.sh stop` (and start again after). One-off dry run: `TARGET_REF=main ONCE=1 scripts/autodeploy-watch.sh` (tests only, deploys nothing).
  - Manual rollback: `wrangler rollback <version id>`; the previous version is in the watcher status (`rollback_version`) and in the log.
- The MCP/`gen-deploy-code.mjs` path below is legacy; use wrangler via `scripts/deploy.sh`.

## Redeploy (legacy connector path; prefer scripts/deploy.sh above)
```bash
cd /workspace/kytheros
npm run build                       # validates questions -> worker/questions.json, then Vite -> dist/
node scripts/gen-deploy-code.mjs    # writes .deploy/{1-session.js,3-put-template.js,assets.json}
```
1. `user-Cloudflare.execute` with `code: "$file:/workspace/kytheros/.deploy/1-session.js"`, `truncate: false`, `write_to_file: true`;
   save the `{jwt, buckets}` JSON to `.deploy/session.json`.
2. `node scripts/upload-assets.mjs .deploy/session.json` (box-side upload; writes `.deploy/3-put.js`).
3. `execute` with `code: "$file:/workspace/kytheros/.deploy/3-put.js"`.
4. Verify: `curl https://kytheros.app/api/health`, then `DAY=<today's puzzle number> BASE=https://kytheros.app node tests/e2e.mjs` (its own day math is off by one since the Nov 12 bonus puzzle, so pass DAY), and `LIVE=1 node tests/migrate-local.mjs` (old-host redirect + progress import; it writes `e2emig`/`e2efresh` clicks, delete them too).
   The e2e writes rows with source `e2etest`; `tests/share.mjs` uses player ids `sharetest-*`.
   Delete them after:
   `DELETE FROM scores WHERE source='e2etest' OR player_id LIKE 'sharetest-%';`
   `DELETE FROM clicks WHERE channel='e2etest';`
   plus share-test rows (by the `CLEAN_CODE` / player ids the test prints) from `shares` and `share_clicks`,
   and matching `clicks` where `channel='share'` for that test code's visitor_hash.
   via `POST /accounts/{id}/d1/database/010a629d-c6f7-404a-baa3-84d088884dd7/query`.
5. Delete `.deploy/session.json` and `.deploy/3-put.js`.

## Questions
- Source of truth: `scripts/questions.src.mjs` (one array of 6 per day; day 1 = 2026-11-11). Answers ship only inside the Worker bundle;
  the browser gets questions without answers from `/api/puzzle` and each answer from `/api/guess` after guessing.
- Check them: `npm run verify` fetches every source and confirms the number (or the `ev` evidence phrase) appears there; report in `scripts/verify-report.txt`.
  `manual` entries were confirmed by web search (sources that are PDFs or block fetchers).
- 30 days are written. After the extra 12 Nov 2026 4 PM PT puzzle, the bank lasts through 9 Dec 2026 (midnight PT); add days before Dec 10. After that it repeats from day 1.

## Attribution
`/r/<channel>` logs a click (hashed visitor, no raw IP) and 302s to `/?ref=<channel>`. The page stores first-touch `ref`/`utm_source` and
`document.referrer` and sends them with `/api/score`, then `history.replaceState` strips `ref`, `utm_source`, and `s` from the address bar
so tracking stays invisible. Funnel: `GET /api/sources?key=<SOURCES_KEY>` (by_source, by_day, untagged_referrers, shares).

## Short result links (added 2026-11-11)
When a player taps Share, `POST /api/share` creates a unique 6-character code (alphabet `23456789ABCDEFGHJKMNPQRSTUVWXYZ`, no 0/O/1/I/L)
and returns `{ url }` like `https://kytheros.app/s/RXIYZT` (always kytheros.app, even when called on the old host). The client puts that URL in the share text. Codes are reused
for the same player+day (D1 + localStorage). If the API fails, the share text falls back to `/r/share` so sharing never breaks.

- Migration: `migrations/0002_shares.sql` (`shares`, `share_clicks`, `scores.share_code`). Apply on remote D1 before or with the Worker deploy. Do not drop or rebuild `scores`.
- `GET /s/<code>` logs a hashed click (and a `clicks` row with channel `share`) and 302s to `/?ref=share&s=<code>`. Unknown codes 302 to `/`. Social previews follow the 302 and use the homepage OG card. Keep `/s/*` in `run_worker_first`.
- First-touch visitors send `source=share` and `shareCode` with `/api/score`. The game UI never shows share counts, referral stats, or labels the URL as a tracking link. That data is only in `GET /api/sources?key=<SOURCES_KEY>` under `shares` (created, clicks, players, completions, top_codes).
- Share text stays exactly: `KYTHEROS #<day>` / six `<emoji> <points>` joined by ` · ` / `Total <t>/900` / the short URL.
- Existing `/r/<channel>` links are unchanged.


## Regenerate the social card
Run a server (e.g. `/workspace/made-of/node_modules/.bin/wrangler dev --port 8787 --inspector-port 9230`; never use 9229, the box browser needs it),
then `node scripts/gen-og.mjs` → `public/og.png`, then rebuild + redeploy.

## Results curve + percentile (deployed 2026-11-11 09:12 PST)
- `/api/today?day=N&score=S` returns total, average, counts, place (#higher+1), lower, betterThan = floor(100*lower/total) (ties don't count).
- Fewer than 5 finishers -> "You're one of the first players today"; betterThan 0 -> shows average + place, never "Better than 0%".
- The percentile line is on the results screen only, not in the share text.

## Font options (not deployed)
- Edit `src/fonts.js`: `export const FONT_OPTION = 'current'` -> `'a'` or `'b'`, then `npm run build` + deploy.
- A: VT323 reading text, Silkscreen buttons/word labels, Press Start 2P numbers/pills + wordmark.
- B: Space Grotesk reading text + buttons, Press Start 2P labels/numbers + wordmark.
- Preview locally: `npx vite build --mode preview` then `?font=a|b`; production builds ignore `?font`.

## Production versions (current-events swap, 2026-11-12 7:39 PM PT)
- Live: `22b27a5a-0e77-4a9c-9d26-5e7cd7a5f8d2` (deployed 7:46 PM PT Nov 12). Day 4 Q1 is the Jensen Huang / 240,000 chips question; the previous five Day 4 questions were shifted down.
- Rollback: `b3ab2b97-15eb-44a2-933c-ac092547059b` (version 12, Huang still in Day 4 Q2). The pre-Huang bank is `a8dfe65d-f76f-423d-a7ad-93555778b992` (version 11).

## Stage fits the tower (deployed 2026-11-12 9:07 PM PT)
- Live: `368676cc-2658-494a-97b8-ef427ab51950`. Rollback: `22b27a5a-0e77-4a9c-9d26-5e7cd7a5f8d2`.
- `.stage` is now only as tall as base + blocks + headroom (JS `updateScale` sets the height, with a 0.6s height transition) and is capped by the old
  `clamp(...)` as `max-height`, so there is no empty sky on first load and the card moves down as blocks stack. Check: `tests/gapfix-shots.mjs`.
- Note: `tests/e2e.mjs` computes the wrong day (it guessed day 2 on Nov 12, and /api/guess returned 400). Fix the day math before relying on it.

## Share button animation (deployed 2026-11-13 8:48 AM PT)
- Live: `b5b02149-9aef-466f-b456-6cdfae31d6db` (v16). Rollback: `3ebb43f7-5080-4a0a-95a6-5c9a68fd6c93` (v15, the 8:15 AM current-events deploy; same question bank incl. Day 5 Microsoft Q1).
- `src/share-fx.js` + `src/share-fx.css` (separate file; `style.css` untouched): press scale, spring release, pixel checkmark + "COPIED!" (reverts after 1.8 s), pixel confetti/stars, `navigator.vibrate(12)`, aria-live "Result copied to clipboard"; reduced-motion = label swap only. Share text, `/api/share`, toast unchanged. Notes: `/workspace/made-of/share-animation-notes.md`.
- Routine deploys now include this client code (src/main.js imports share-fx), which is intended. A full asset deploy is safe again.
- Test: `NOSTATS=1 GAME=kytheros BASE=https://kytheros.madeofgame.workers.dev node /workspace/share-anim/test.mjs` (no stat rows written).
- Preview worker `kytheros-preview` (own D1 `fb39ca86-…`) still exists.


## Custom domain kytheros.app (deployed 2026-11-18 9:45 PM PT)
- Registered on Cloudflare Registrar (account above), zone `kytheros.app` id `73c9613336fb9460b9c9792b09d6b034`, NS nelly/patryk.ns.cloudflare.com.
  Renews at $14.20/yr (auto-renew on). Workers Custom Domains: `kytheros.app` and `www.kytheros.app` -> script `kytheros` (attached via `PUT /accounts/{id}/workers/domains`; certs auto).
- Routing lives in `worker/domain.js` (runs first in `fetch`; `run_worker_first` is now `true` so the Worker sees every request, including assets):
  - `www.kytheros.app/*` -> 301 `https://kytheros.app` + same path + query.
  - Old host `kytheros.madeofgame.workers.dev`:
    - `/api/*` is still served there (stale open tabs, POSTs can't be redirected safely). `/api/share` always returns kytheros.app links.
    - `/r/<channel>` and `/s/<code>` are still handled there (click counted on the old host), then 302 to old `/?ref=...`, which hops on below. So old ref links keep attribution.
    - `/google005493f7c8060400.html` is still served (keeps the old Search Console property verified for Change of Address).
    - Browser page loads (GET, HTML Accept, navigate, non-bot UA) get a tiny noindex page that reads localStorage `kytheros:v1`, then
      `location.replace('https://kytheros.app' + path + query + '#kmig=<base64url {v, r: original referrer, s: saved game}>')`. The data stays in the fragment, so it's never sent to a server.
    - Requests from Google's network (ASN 15169, 396982, 19527, 36040, 43515) always get a plain 301, even with a browser-like UA/Accept, so Search Console's Change of Address validator is not served the 200 migration page. Googlebot UAs already 301 via the bot regex.
    - Everything else (bots/crawlers, curl, HEAD, assets, og.png, robots.txt, sitemap.xml) -> plain 301 to the same path + query on kytheros.app.
  - New host: `public/kmig.js` (classic script in `<head>` of index.html and the /about page, runs before the game module) reads `#kmig=`, strips it with `replaceState`,
    overrides `document.referrer` with the original referrer (so first-touch referrer isn't the old host), and imports the save: if kytheros.app has no progress, it takes the
    old save as-is (same playerId, history, attribution, seenHelp); if it has progress, it keeps it and only adds days where the old save has more answers. Sets `migratedAt`.
  - Test: `node tests/migrate-local.mjs` (against `wrangler dev`, routes both hostnames locally) or `LIVE=1 node tests/migrate-local.mjs` (real hosts).
- SEO: canonical/og:url/og:image/twitter:image/JSON-LD/robots Sitemap/sitemap.xml all use https://kytheros.app (`worker/seo.js` imports `CANONICAL` from `domain.js`).
  og.png's printed URL now says kytheros.app (same card otherwise).
- Icons (from `public/favicon.svg`, regenerate with `node scripts/gen-icons.mjs`): favicon.ico (16/32/48), favicon.svg, favicon-48x48.png, favicon-96x96.png,
  icon-192.png (+ legacy favicon.png 192), icon-512.png, icon-maskable-512.png, apple-touch-icon.png (180), site.webmanifest. All linked in `<head>`, none blocked by robots.
- IndexNow: key file `/<key>.txt` (key in `.deploy/indexnow-key.txt`, public by design). Ping: `POST https://api.indexnow.org/indexnow {host, key, keyLocation, urlList}`.
- Versions:
  - v24 `c9feb8e9-2de1-452e-a917-2a7f8406350b` (domain routing, icons, SEO), v25 `7a81389c-4bef-4a11-a224-ea02921f2cd8` (IndexNow key file, old-host Google verification file exempt from redirect).
  - v26 `a1885406-a2db-438b-8e2a-625ffee9bd24` (9:59 PM PT): Google ASN 301 for Change of Address; real browsers still get the 200 migration page. Rollback at that point was v25.
  - v27 `a63a8a74-0588-4474-a4a1-f9a1ab94cdda` (10:04 PM PT): Day 10 Q5 briefly swapped to a 52-card-deck question; superseded immediately (too easy).
  - v28 `36a7d73d-6dbb-4b9e-ad7e-95366963c2e4` (10:07 PM PT): Day 10 Q5 was the Eiffel Tower iron-pieces question (18,038); Logan asked for something more fun, so it was replaced.
  - v29 `ee47a7d5-acae-4da7-aad6-6c824b4fbd8e` (10:19 PM PT): Day 10 Q5 is "How many US presidents have gotten divorced?" (answer 2: Reagan and Trump). Also includes the v26 Google ASN 301.
  - Rollback of the latest Q5 swap (keeps the ASN fix): v28 `36a7d73d-6dbb-4b9e-ad7e-95366963c2e4`. Pre-domain rollback remains `b141bb49-7646-4868-887c-4e4b63a42459` (v23); that would make both hosts serve the game again with old-host canonicals. Custom domains can stay attached.
- Pre-domain source backup: `.deploy/backup-pre-domain/`.

## Made Of cross-link -> madeof.kytheros.app (deployed 2026-11-19 7:01 AM PT)
- Footer promo (`src/main.js`) and `worker/seo.js` about-page card now point to `https://madeof.kytheros.app/r/kytheros` (same `/r/kytheros` tag; link target only). No CSS, scoring, or results changes.
- Live: `c267ae6d-6540-47e5-b5a3-a45d67fb4201` (v30). Rollback: `ee47a7d5-acae-4da7-aad6-6c824b4fbd8e` (v29, Day 10 divorced-presidents Q5). Backup of the edited files: `.deploy/backup-pre-madeof-subdomain/`.

## Daily Dash (deployed 2026-11-20 11:15 AM PT)
- Live: `a7a2547f-3af8-4437-814e-a85590d3a7ae`. Rollback: `8326b081-c314-4bdc-90ce-10b260a578c1` (the 8:34 AM PT Nov 20 current-events deploy, pre-Dash). Pre-Dash source backup: `.deploy/backup-pre-dash/`.
  Rolling back the Worker leaves the `dash_*` tables in D1 (harmless, unused).
- Approved by Logan (Nov 20) as Dash-only UI: gold "DAILY DASH / click me" sign beside the ? block (hidden once the tower is complete), enroll dialog, "Daily Dash" footer link, `/dash` page.
  Scoring, results screen and `style.css` untouched; Dash styles live in `src/dash.css`, client code in `src/dash.js` (hooks in `src/main.js`: `DASH` mode + `placeDashSign`).
- Server: `worker/dash.js` (API + Twilio stubs + cron hook), `worker/dash-admin.js` (admin page), `worker/legal.js` (`/privacy`, `/terms`; both in sitemap).
- D1: `migrations/0003_dash.sql` applied remotely via `.deploy/migrate-0003.js` (tables `dash_enrollments`, `dash_questions`, `dash_attempts`, `dash_winners`; one queued seed question id 1).
- API: `GET /api/dash` (state none|open|won; answer only after it's won), `POST /api/dash/enroll {phone,name,consent:true}`, `POST /api/dash/answer {phone,answer,deviceId}`.
  First-correct-wins is race-safe via `dash_winners.dash_id` PRIMARY KEY + INSERT OR IGNORE (`node tests/dash-race.mjs` proves it with interleaved requests). One attempt per phone and per device per dash (UNIQUE).
- Admin: `https://kytheros.app/dash/admin?key=<SOURCES_KEY>` (404 without the key; API uses header `x-dash-key`). Set/queue today's question, Release now, Pull back, copy SMS text, per-number `sms:` links (never group-text: it would expose numbers), Opt out (manual STOP).
- Days are Pacific calendar dates; an unreleased or unwon dash simply expires at midnight PT.
- Twilio (not set up): add secrets `TWILIO_ACCOUNT_SID`, `TWILIO_AUTH_TOKEN`, `TWILIO_FROM` (or `TWILIO_MESSAGING_SERVICE_SID`) as `secret_text` bindings in `gen-deploy-code.mjs`, then the admin page shows "Send texts via Twilio".
  Auto-send: also set `DASH_AUTO_SEND=1` and add a cron trigger (`PUT /accounts/{id}/workers/scripts/kytheros/schedules` `[{"cron":"*/5 * * * *"}]`); the cron picks a random 9:00–20:45 PT time per day and releases + texts.
  STOP/START/HELP webhook: point the number's incoming-message webhook at `https://kytheros.app/api/dash/twilio` (signature-checked; 503 until the auth token exists).
- Tests: `node tests/dash.mjs` (LOCAL wrangler dev only; full flow incl. release and an 8-way race; uses fake 202-555-01xx numbers), `node tests/dash-race.mjs` (no server).
  Local reset: `DELETE FROM dash_attempts; DELETE FROM dash_winners; DELETE FROM dash_enrollments WHERE phone LIKE '+120255501%'; UPDATE dash_questions SET date=NULL, released_at=NULL, release_at=NULL WHERE answer=389;`
- Seed question (queued, NOT released): living presidents' combined age = 389 (Trump 80, Clinton 80, Bush 80, Obama 65, Biden 84). Source doadb.com/presidents.htm + USA Today 2026-08-19. Valid until Jun 13, 2027.
- 2026-11-20 11:40 AM PT: queued Dash draft id 1 replaced in D1 (presidents-ages 389 → Logan's Friends question): "What is the cumulative runtime of all 236 Friends episodes, rounded to the nearest minute?" answer 5192 (Warner Complete Series runtime = 236 × 22). Alternatives: TMDB sum 5452, IMDb 5280/5272. Not released.
- 2026-11-20 12:02 PM PT: Dash draft id 1 replaced again (Friends 5192 → NBA Finals MVP jersey sum 2016–2025, answer 206; Logan picked it). Still queued: date NULL, not released.

## Daily Dash funnel tracking (2026-11-20 4:22 PM PT)
- Live version `d67d0d71-8f0a-47b5-962d-0a377d6e0302`; rollback to `ee368347-86e4-4f86-aca6-4ce35c191b3e` (backup in `.deploy/backup-pre-dash-funnel/`).
- Migration `0004_dash_events.sql` (table `dash_events`) applied remotely via `.deploy/migrate-0004.js` (inline `--` comments stripped before splitting).
- `POST /api/dash/event` {event, playerId, src: sign|dashpage}, always 204. Events + per-player/day caps: impression 1, click 20, open 20, submit 10, enrolled 5.
  Client: `track()` in src/dash.js (keepalive fetch, no UI change). impression = sign shown (once per page load, capped 1/day server-side).
- Report: `/api/sources` -> `dash_funnel.by_day[]` ({events, players} per event) and admin state `funnel`. Excludes player ids `test-%`, `sharetest-%`, `dashtest-%`.
- Prod check used `dashtest-funnel-*` (no phone); clean up with `DELETE FROM dash_events WHERE player_id LIKE 'dashtest-%'`.
- tests/e2e.mjs `.reveal` timeout against local happens on the pre-change code too (pre-existing, unrelated).

## Question review page (2026-11-20 8:39 PM PT)
- Live version `aff1948a-7a92-478c-972f-ab01451e885f`; rollback to `d67d0d71-8f0a-47b5-962d-0a377d6e0302` (backup in `.deploy/backup-pre-review/`). Public assets unchanged (same hashes).
- Private page `GET /review?key=<SOURCES_KEY>` (worker/review.js, inline styles only; routed before the Dash handler in worker/index.js; `run_worker_first: true` already covers it).
  Lists queued Dash drafts (`dash_questions` with `date IS NULL`) first, then every bank question from tomorrow's puzzle (`puzzleNumber()+1`) through the end of `questions.json`, grouped by day/date.
  Each item: ID, question, answer + unit, source domain, fact, Yes/No buttons (tap active button again to clear), reason textarea when No (saved on blur + 1.2 s debounce). Counter + filter All / Unreviewed / No.
- Table `question_reviews` (migrations/0005_reviews.sql, applied remotely via `.deploy/migrate-0005.js`): `qid` PK (`'<day>.<n>'`, n 1-based, or `'dash:<id>'`), `question`, `answer` (snapshots at vote time), `vote` ('yes'|'no'|NULL), `reason`, `updated_at` (ms).
- API, header `x-dash-key: <SOURCES_KEY>` (same `keyOk` as /dash/admin; everything else 404):
  `GET /api/review` -> `{today, first_day, last_day, total, reviewed, items[{qid, group, date, day, n, question, answer, unit, source, domain, fact, vote, reason, updated_at, changed, prev_vote}]}`.
  `POST /api/review` `{qid, vote: 'yes'|'no'|null, reason}` upserts; qid must be a currently listed item (404 otherwise).
- A vote only counts while the stored question+answer snapshot matches the current text. After a swap the item shows as unreviewed with `changed: true` / `prev_vote`, so swapped-in questions get re-reviewed.
- Reading marks for taste rules: `GET /api/review`, or D1 `SELECT * FROM question_reviews WHERE vote IS NOT NULL ORDER BY updated_at`.
- Prod check: POST a test vote, confirm via GET, then `DELETE FROM question_reviews WHERE qid = '<test qid>'`.

## Review-page No swaps (2026-11-20 8:53 PM PT)
- Live version `172fa58b-4034-4dfb-b575-ecf83f7fac11` (deployment `c4b44ba5-2cbe-484f-be01-519bce5f2a2d`); rollback to `aff1948a-7a92-478c-972f-ab01451e885f` (review-page version). Pre-swap bank: `.deploy/questions.src.before-review-swap.mjs`. Client assets unchanged (`index-B0xH9Qnp.js`, `index-BazaVx4L.css`); no Q1 touched.
- Replaced Logan's 17 No votes: 12.3 Magellan survivors 18, 12.4 Chestnut hot dogs 76, 12.5 Beatles No. 1s 20, 13.3 Calment 122, 14.1 Isner–Mahut final set 138 games, 14.2 Alaska $7,200,000, 14.4 Wadlow 107 in, 15.4 Alcatraz escapees 36, 16.5 Disney Oscars 22, 16.6 Randy Gardner 264 h, 17.6 Jordan points 32,292, 19.4 Mandela prison 27 yr, 19.6 White House rooms 132, 20.1 Serena majors 23, 20.2 Hollywood Sign letters 45 ft, 21.2 Declaration signers 56, 21.3 Osborne hiccups 68 yr (all Wikipedia; `verify-questions.mjs` days 12–17, 19–21 all OK).
- `/api/review` shows all 17 as unreviewed with `changed: true`, `prev_vote: 'no'`; the other 40 votes are intact.

## Next-day set for answer animations (2026-11-21)
- Each morning, Question Bot writes the *next* puzzle day (the one that goes live at the following midnight PT) to `daily-sets/YYYY-MM-DD.json` (ISO date from `dateForPuzzle`). Game bot reads that file around 10 AM PT to build the six voxel answer animations.
- Format: a JSON array of 6 objects with the same fields as `worker/questions.json` (`q`, `a`, `unit`, `icon`, `src`, `fact`). All six questions are copied from the bank as-is; do not invent or replace them.
- Writer: `node scripts/write-daily-set.mjs` (optional `YYYY-MM-DD` argument; default is the next rollover). Rebuild `worker/questions.json` from `scripts/questions.src.mjs` first (`npm run build` or `node scripts/build-data.mjs`) so the set matches the bank.
- All six slots are evergreen bank questions; there is no separate current-events first question any more (Logan, 2026-12-11).
- Deadline: file ready by 9:30 AM PT. Routine `kytheros-daily-set` runs around 9:00–9:15 AM PT, seven days a week.

## Answer animations: Daily #12 Q3 Magellan ship (deployed 2026-11-21 10:34 AM PT)
- Live version `306cfe3f-be58-4b0e-8d0d-3b791fd85d61` (deployment `3b2a7b88-79fa-4b5e-b72b-9cc7e373169b`). Rollback: `904aa01b-ef90-479e-9b77-8afd6018fdea` (8:16 AM PT Nov 21; same Worker code, old client `index-B0xH9Qnp.js`).
- Worker code byte-identical to the previous version; only client assets changed. Client: `src/anim/` (see `src/anim/README.md`), 2 hook lines in `src/main.js`, `vite.config.js` manualChunks (`three`, `voxkit`).
- Chunks: `index-*.js` 77.8 -> 80.2 KB (gzip 30.5 KB); lazy: `three` 511 KB (gzip 128 KB), `voxkit` 8 KB, `style-ship` 7 KB, `inline` 2.4 KB + 0.5 KB CSS.
- Check: `node tests/anim.mjs` against `npx vite preview --host 127.0.0.1 --port 4173`; live: `LIVE=1 BASE=https://kytheros.app node tests/anim.mjs` (real /api/puzzle, every other /api call mocked in the browser, so no prod rows).

## Voxel tower (deployed 2026-11-21 11:03 AM PT)
- Live version `a2cab82a-f0cb-419c-b81e-6bc557040ad0` (deployment `b6ed0a3a-ca7a-4a62-b285-309812081cf3`). Rollback: `306cfe3f-be58-4b0e-8d0d-3b791fd85d61` (answer anim only, pixel tower); before that `904aa01b-ef90-479e-9b77-8afd6018fdea`. Worker code unchanged (sha256 matches live).
- Verified live: `LIVE=1 BASE=https://kytheros.app node tests/stack.mjs` + `QUICK=1 ... tests/anim.mjs` all ok (in-browser mocks, no prod rows).
- Every stacked piece is now a three.js voxel sprite (`src/stack/`, see `src/stack/README.md`). Main bundle +0.3 KB; `voxstack` 7 KB lazy, after first paint.
- Answer animation now scrolls the stage into view before playing (count visible on Q4+).
- Checks: `node tests/stack.mjs` (mocked full day, mobile/desktop/no-WebGL, stills), `node tests/anim.mjs`, `DAY=12 node tests/e2e.mjs` (local `npx -y wrangler@4 dev --port 8787 --inspector-port 9230`).

## Daily #12 answer animations, one deploy per scene (2026-11-21)
Each is client-only (Worker sha256 unchanged, `node scripts/worker-hash.mjs`), deployed with `.deploy/1-session-guarded.js`
(`node scripts/guarded-session.mjs <expected live version>`: aborts if prod changed) + `python3 scripts/session-to-file.py <result file>`.
Verify: `LIVE=1 BASE=https://kytheros.app QUICK=1 QI=<0-based> FROM=<from> CHUNK=<scene file> node tests/anim.mjs` and `LIVE=1 ... QUICK=1 node tests/stack.mjs`.
- Q2 photon (`q2-photon.js` + `models-q2.js`, UNIT 'MIN'): live `f99b4293-e9d5-43de-956e-40cb15e8e979` (deployment `6f74715f-3c0b-4796-a7d1-8ece7b451661`, 11:12 AM PT). Rollback `a2cab82a-f0cb-419c-b81e-6bc557040ad0`.
- Q6 amendments (`q6-amendments.js` + `models-q6.js`): live `888424df-7f2a-40a2-8efd-9a325673eb12` (deployment `e59365ac-ca8a-4b7b-b31e-986836e2d5d6`, 11:16 AM PT). Rollback `f99b4293-e9d5-43de-956e-40cb15e8e979`.
- Q1 nap (`q1-nap.js` + `models-q1.js`): live `0cd367fa-2318-4da9-99a9-432284967dc0` (deployment `9866430f-671d-450d-832e-782894778663`, 11:21 AM PT). Rollback `888424df-7f2a-40a2-8efd-9a325673eb12`.
- Note: the connector cached a `$file:` path once (stale guarded session aborted safely); helpers now write unique file names. Delete `.deploy/session.json` and `.deploy/3-put-*.js` after each deploy.
- Q4 hotdogs (`q4-hotdogs.js` + `models-q4.js`): live `b526c321-ff59-4b42-a1ef-9ce767992ba6` (deployment `86c5a724-c067-4af0-b6c1-095788e9ce47`, 11:25 AM PT). Rollback `0cd367fa-2318-4da9-99a9-432284967dc0`.
- Q5 records (`q5-records.js`, per-scene `export const UNIT = 'NO.1 HITS'` overrides the question unit in the count label; adds UnrealBloomPass + RoomEnvironment, three chunk 522 -> 531 KB): live `1e531dad-45f0-4a15-907b-d4a62bb1c661` (deployment `0a99004a-d47f-4565-a7bf-38175d4fac01`, 11:31 AM PT). Rollback `b526c321-ff59-4b42-a1ef-9ce767992ba6`.
- Full rollback of all of today's animation/stack work: `904aa01b-ef90-479e-9b77-8afd6018fdea`.

## Daily Dash: late answers, accepted range, friend invites (2026-11-21)
- D1 migrations applied in prod via the connector: `0006_dash_invites.sql` (new `dash_invites` table) and `0007_dash_range.sql`
  (`dash_questions.answer_min/answer_max/reveal`). Both additive. Scripts: `.deploy/migrate-0006.js`, `.deploy/migrate-0007.js`.
- Worker + client live `866525df-ab81-4291-9256-099ec0b16446` (deployment `44a1989f-58ba-400f-84c1-1d9df3e2cc67`, 12:14 PM PT), rollback `1e531dad-45f0-4a15-907b-d4a62bb1c661`.
  Then button text fix live `ae1d6a85-14c0-4eee-8128-427cc2381e9e` (deployment `c2052275-c40e-42bb-a5f8-3cc83f802c88`, 12:18 PM PT), rollback `866525df-…`.
  (Rolling back below 866525df is safe: the new columns/table are just ignored by older code.)
- Tests: `node tests/dash-invite.mjs` + `node tests/dash-race.mjs` (in-memory D1 shim, fake Twilio), `node tests/dash.mjs` and
  `node tests/dash-ui.mjs` against local `wrangler dev --persist-to <fresh dir>` (after `wrangler d1 migrations apply kytheros --local --persist-to <dir>`),
  `LIVE=1 BASE=https://kytheros.app node tests/dash-ui.mjs` (all /api/dash* mocked in the browser, writes nothing).
- Today's Dash (id 2) loaded + released via the admin API at 12:14 PM PT: answer 39,619, accepts 39,500-39,750, public explanation set. No SMS (Twilio not configured).

## Daily Dash: win screen, personal links, plain-/dash sign-up (2026-11-21, 2:05 PM PT)
- D1 `0008_dash_tokens.sql` (additive: `dash_enrollments.token` + unique index) applied in prod via `.deploy/migrate-0008.js`.
- Live `3ee38c86-92ef-44c2-9ce9-95f0ea61a9fd` (deployment `52a87645-811f-4fdb-8dbc-8bb19c6a0f68`), rollback `ae1d6a85-14c0-4eee-8128-427cc2381e9e`
  (safe: older code ignores `token`; but players on /d/<token> links would then fall back to the phone form).
- Model: enrolled players use `kytheros.app/d/<token>` (GET `/api/dash/me?t=` identifies; URL tidied to /dash; token kept in localStorage).
  Plain `/dash` = new visitors type phone + name (+ consent line) with their answer: that enrolls and plays in one step.
  An ACTIVE phone typed on plain /dash (answer or enroll) gets 409 `use_link` and no token, so nobody can play as someone else.
  Tokens are minted on enroll; older enrollments are backfilled when the admin page loads. Admin lists each link, "Copy names + personal links",
  and each row's Text button carries a personalised SMS. Twilio blast (when configured) sends each person their own link.
- Win screen: big "YOU WON KYTHEROS GOLD", answer vs exact, one Share button, details behind a toggle; `src/dash-win.js` (lazy, three.js)
  drops a gold voxel trophy + confetti + flash/shake (~2.5 s). No web invite UI (invites are SMS-only, still WIP).
- Demo (local): `node tests/dash-demo.mjs` (BASE=local wrangler with today's question released) -> kytheros-anim-library/dash-demo/.

## Daily Dash: no spoilers + link click tracking (2026-11-21, 2:18 PM MT)
- Live `5131cb2e-0a1d-4442-ad98-1394a68fae65` (deployment `0cff8634-2f51-4ea2-b7f6-5eebf116ab1d`); prior `02861bae-a534-4145-9221-b3a4de47cf8a`
  (same change, click "texted" counted only pre-release enrollees); rollback `3ee38c86-92ef-44c2-9ce9-95f0ea61a9fd` (re-exposes winner before answering).
- GET /api/dash never says a dash was won (no winner/answer/reveal): pre-answer screen is identical to an unwon dash (GO FOR GOLD).
  Winner + answer arrive only in the player's own /api/dash/answer response (stored in localStorage tries for reloads).
- D1 `0009_dash_link_opens.sql` (additive). GET /api/dash/me (called when a /d/<token> link opens) upserts (date, phone) first_at/opens.
  /api/dash/admin `clicks`: texted (= all active), clickers, click_pct, answered, answered_pct, total_opens, per-person clicked/first click/answered.
- Prod data fix 2:15 PM MT: Matt's phone <old number> -> <new number> (numbers redacted for GitHub; see D1) in dash_enrollments, dash_attempts, dash_winners (token kept). `.deploy/fix-matt-phone.js`.

## Result badge + SMS invites (2026-11-21)
- Badge (client only) live `4c25a788-d705-4c0f-aff3-41ddf7618824` (deployment `9627a425-dbcf-45ab-bb58-b2dc35c51c36`, 2:27 PM MT), rollback `5131cb2e-0a1d-4442-ad98-1394a68fae65`.
- SMS invites live `78febfff-55fc-409e-a55c-fbe3740f4f0c` (deployment `ea9a76a7-25d2-409d-992a-b750ed6ccd97`, 2:30 PM MT), rollback `4c25a788-…`.
  Dash text ends "Want to include your friends? Just respond with their number." (after the personal link). Inbound SMS from an ACTIVE
  enrollment containing US numbers -> dash_invites (5/day per inviter), confirmation reply; invited friend's YES -> enrollment with a
  personal-link token sent in the reply. POST /api/dash/invite removed (404). Inert until Twilio secrets exist.
- 2:40 PM MT: Jordan's dash #2 check: no attempt row existed (Logan's answer on Jordan's link never recorded); deleted Jordan's 2026-11-21 dash_link_opens row (Logan's opens). `.deploy/reset-jordan.js`. Matt's win untouched.

## UI fixes + bold Dash SMS question (deployed 2026-11-21 4:27 PM MT)
- Commit `ad4828e`. Live `a0cdec8e-7f6b-4d3a-bd2b-92e4e5f9fbe0` (deployment `f2dadef3-e346-45a2-b613-8ce875c459d5`); rollback `78febfff-55fc-409e-a55c-fbe3740f4f0c` (SMS invites version). No D1 changes.
- Client: Daily Dash sign stands on the plinth ledge left of the tower at >= 600px wide (phones unchanged); footer (Made Of card) hidden while an answer field in the card is focused on touch devices (game + /dash); TOWER COMPLETE per-question recap removed. Client `index-Bm2hPIlf.js` / `index-C5XZzYw5.css`.
- Worker: `smsText()` renders the question in Unicode sans-serif bold (`smsBold`, A-Z/a-z/0-9 only); header, link and invite line plain. Stored question and web page unchanged.
- Verified live: /api/health ok; `BASE=https://kytheros.app SUFFIX=-live node tests/ui-fixes.mjs` 24/24 (all /api mocked in the browser, no prod rows written, nothing to clean up); admin API `sms` + all per-player `sms` have the bold question with plain links. `node tests/sms-bold.mjs` unit check.

## Mobile scroll-back after submit (deployed 2026-11-21 4:50 PM MT)
- Commit `c316a3d`. Live `46f19d1a-a894-406b-b112-3c5ccda9c42f` (deployment `909f2e2d-2d49-4337-a3d5-b83c7f756b3a`); rollback `a0cdec8e-7f6b-4d3a-bd2b-92e4e5f9fbe0` (UI fixes + bold SMS). Client only (`index-DEQM6O40.js`); no D1 changes.
- STACK IT / GO FOR GOLD blur the input and scroll to the top; re-asserted on visualViewport resize (late iOS keyboard close) for 3 s, skipped while the keyboard is still up; keyboard dismissed without submitting also returns to the top.
- Verified live: /api/health ok; `BASE=https://kytheros.app SUFFIX=-live node tests/scroll-back.mjs` 12/12 and `tests/ui-fixes.mjs` 24/24 (all /api mocked in the browser, no prod rows). Shots in kytheros-anim-library/ui-fixes/scroll-back/*-live.png.

## Reveal: collapsed question (deployed 2026-11-21 5:00 PM MT)
- Commit `c85803f`. Live `6c1ed198-d235-4d3a-bc8b-58d5fa7f9b9e` (deployment `6d9fb664-925f-4692-b97a-175e47a6f691`); rollback `46f19d1a-a894-406b-b112-3c5ccda9c42f` (scroll-back). Client only (`index-DcZPZt8C.js` / `index-CKoZUM31.css`); no D1 changes.
- Game reveal + Dash wrong/already screen: question text hidden by default; ▸ button on the existing Q# of 6 / DASH label toggles it (▾, aria-expanded, "Show/Hide question"). `src/qtoggle.js`.
- Verified live: /api/health ok; `BASE=https://kytheros.app SUFFIX=-live` tests/reveal-collapse.mjs 22/22, tests/scroll-back.mjs 12/12, tests/ui-fixes.mjs 24/24 (all /api mocked in the browser, no prod rows). Shots in kytheros-anim-library/ui-fixes/reveal-collapse/*-live.png.

## Dash sign-up with the keyboard up (deployed 2026-11-21 5:21 PM MT)
- Commit `42ad493`. Live `4654467e-4b58-4694-a619-6a9fa60cabe8` (deployment `7fa6bf4c-d386-46fd-9897-1a988d37267e`); rollback `6c1ed198-d235-4d3a-bc8b-58d5fa7f9b9e` (reveal collapse). Client only (`index-DZWgYGiF.js` / `index-u9zoCfME.css`); no D1 changes.
- Enroll dialog (gold sign, results sign-up, /dash enroll) pinned to visualViewport while the keyboard is up (`.kbfit`/`.kbtight`, main.js `fitDialogs`), scrolls inside, sticky ENROLL, title + instructions start kept visible; phones open the dialog on its title (no auto-focused phone field). Answer forms get `--kbpad` scroll room so GO FOR GOLD / STACK IT clear the keyboard.
- Verified live: /api/health ok; `BASE=https://kytheros.app SUFFIX=-live` tests/dash-signup-keyboard.mjs 41/41, reveal-collapse 22/22, scroll-back 12/12, ui-fixes 25/25 (all /api mocked in the browser, no prod rows). Shots in kytheros-anim-library/ui-fixes/dash-signup-keyboard/*-live.png.

## Dash sign-up: full description with the keyboard up (deployed 2026-11-21 5:28 PM MT)
- Commit `017e6ae`. Live `cdbec8aa-8b2c-47b8-a083-35548579ee6f` (deployment `e57e5238-7bbc-4232-a1d3-99c4983a838e`); rollback `4654467e-4b58-4694-a619-6a9fa60cabe8` (clamped description). Client only (`index-KbL38y4z.js` / `index-vwoM6W41.css`); no D1 changes.
- Keyboard up (`#dashdlg.kbfit`): full description, never clamped; tighter spacing, phone + name side by side, hours line + helper hints hidden (errors still show). `.kbtight` removed.
- Verified live: /api/health ok; `BASE=https://kytheros.app SUFFIX=-live` tests/dash-signup-keyboard.mjs 59/59 (390x844 + 375x667, gold sign / results sign-up / /dash enroll), reveal-collapse 22/22, scroll-back 12/12, ui-fixes 25/25 (all /api mocked in the browser, no prod rows).

## Daily Dash sign: one fixed spot (deployed 2026-11-21 5:39 PM MT)
- Commit `c291f13`. Live `12097db3-c2a3-4971-bc1a-6afafb2a6a23` (deployment `6a636198-255a-483d-964f-fd4c9a5d573a`); rollback `cdbec8aa-8b2c-47b8-a083-35548579ee6f`. Client only (`index-Z7TGXp6Q.js` / `index-D4Dz3Zvb.css`); no D1 changes.
- `.dashsign` now lives in `#stage` (not the scaled `#tower`), top-left corner, z-index under blocks + answer animation; `dashSign(ctx, stage, qb)` only syncs hidden with the ? block. Desktop ledge placement removed. Header `.badge` min-width 88px so the header/stage never shift as the score grows.
- Verified live: /api/health ok; `BASE=https://kytheros.app SUFFIX=-live` tests/dash-sign-fixed.mjs 18/18 (390x844, 375x667, desktop; /dash has no sign), dash-signup-keyboard 59/59, reveal-collapse 22/22, scroll-back 12/12, ui-fixes 23/23 (all /api mocked in the browser, no prod rows).

## /players page, footer, stacked enroll form (deployed 2026-11-21 5:51 PM MT)
- Commit `8ca97d4` (plus a small test UA fix in the follow-up). Live `6e5abce6-da24-4e34-94ab-9b46b1b49c2d` (deployment `027e9d76-add3-4676-841e-d45779fef1e4`); rollback `12097db3-c2a3-4971-bc1a-6afafb2a6a23` (fixed Dash sign).
- Hidden page https://kytheros.app/players: visible Made Of / Kytheros totals, plus 3 live line charts (Players per day, Share-link plays, Dash sign-ups). noindex + X-Robots-Tag, Disallow in robots.txt, not in the sitemap, no footer/nav link. `/api/players` returns aggregate daily counts only (no PII). Read-only queries; added a read-only `MADEOF_DB` binding so Made Of counts come from the made-of D1.
- Footer on the daily game and /dash: removed the Daily Dash link (and there is no Players link). Now About · How to play · New tower every day at midnight PT.
- Dash enroll dialog: fields stay stacked and every helper line stays visible when the keyboard is up (hours + both hints). Full description is never clamped. Tight spacing + dialog scroll if needed; ENROLL stays sticky. /dash answer-form phone + name also stack on phones. Sign placement unchanged.
- Client `index-BnPsNH1W.js` / `index-BxMMw5cX.css`; worker includes `worker/players.js`. No D1 writes or migrations.
- Verified live: /api/health ok; /players 200 + totals + 3 charts; `BASE=https://kytheros.app SUFFIX=-live` tests/players.mjs all ok, tests/dash-signup-keyboard.mjs all ok, tests/ui-fixes.mjs 23/23, tests/dash-sign-fixed.mjs 18/18 (game/dash /api mocked in the browser, no prod rows).

## First-party uid cookie + new vs returning chart (deployed 2026-11-21 6:41 PM MT)
- Commit `663d92c`. Live `dfd55546-2d44-4a8b-8798-d0eef311f25e` (deployment `f68ed48b-4eb9-4ed2-8e61-e509a2e6b235`); rollback `6e5abce6-da24-4e34-94ab-9b46b1b49c2d` (/players page). Scoring unchanged. Client assets unchanged (`index-BnPsNH1W.js` / `index-BxMMw5cX.css`); worker-only.
- Migration `0010_visitors.sql` applied to production D1 before the Worker deploy (additive: `visitors`, `visitor_players`, nullable `scores.uid` + indexes). Recorded in `d1_migrations`. No old rows rewritten.
- On HTML/API responses with no `uid` cookie, the Worker sets `Set-Cookie: uid=<uuid>; Max-Age=31536000; Path=/; HttpOnly; Secure; SameSite=Lax; Domain=kytheros.app`. API responses refresh Max-Age (about once a day for active players). `visitors.last_seen` is upserted at most once per Pacific day. /api/score and /api/share (and dash events) store the cookie on `scores.uid` and in `visitor_players`. The uid is never returned in any API body. Made Of is a separate worker and was not changed; the Domain flag means a Kytheros cookie is sent to madeof.kytheros.app, but that worker does not read it.
- /players keeps the original 3 charts and adds a fourth, Kytheros only: "Kytheros new vs returning" (finishers joined by uid when present, else player_id). Privacy policy has one new sentence: we set a first-party cookie with a random ID to count returning players.
- Verified live: /api/health sets the cookie with the flags above and no uid in the body; tests/uid.mjs all ok; tests/uid-live.mjs all ok (score/share responses have no uid); tests/players.mjs all ok (4 charts). Live uid-test-* score, share, visitors, and visitor_players rows were written and then deleted (0 left).

## Day 22 review-round swap (deployed 2026-11-21 8:01 PM MT)
- Live `5278f350-8926-4426-9ea4-81721499fe96` (deployment `6bfd0668-7d6a-42e9-b08f-57c71b1b5dfc`); rollback `dfd55546-2d44-4a8b-8798-d0eef311f25e` (uid cookie version). Pre-swap bank: `.deploy/questions.src.before-day22-review.mjs`. Bank only: 0 asset buckets, client unchanged (`index-BnPsNH1W.js` / `index-BxMMw5cX.css`); no Q1 touched.
- Built and deployed from a clean worktree of HEAD (`/tmp/ky-clean`, guarded session on dfd55546) because the main tree had other agents' uncommitted src/anim + worker/players.js edits; those were NOT deployed.
- Swapped (proactive, no No votes): 22.2 Parmigiano aging 12 mo -> Nike swoosh logo fee $35 (W:Swoosh); 22.4 Enigma rotors 3 -> hummingbird max heart rate 1260 bpm (W:Ruby-throated_hummingbird); 22.5 SR-71s built 32 -> Mona Lisa 1962 insurance valuation $100,000,000 (W:Mona_Lisa). `verify-questions.mjs 22` 6/6 OK.
- /api/review lists the three new texts as unreviewed (`changed:false`, since the old texts had no votes); the other 36 votes intact. /api/puzzle?day=22 still closed (open: 12).

## Nov 22 answer animations + count clear of the Dash sign + uid-only new vs returning (deployed 2026-11-21 8:08 PM MT)
- Commit `bd9bf14`. Live `43f19e21-ab7b-4ffb-a3d1-b80390a1d2e6` (deployment `64996e70-528a-4b00-8226-261ad248cb84`); rollback `5278f350-8926-4426-9ea4-81721499fe96` (Day 22 review swap, which already sat on top of the uid version `dfd55546`). Client `index-BoYM2SXu.js`. No D1 changes. Bundle includes the Day 22 swap (built from HEAD).
- Six Nov 22 (Daily #13) scenes registered in `src/anim/index.js`: memecoin (Q1), mayflower (Q2, max 1000), calment (Q3, max 200), maglev (Q4, max 1500), starfish (Q5, max 200), sherman (Q6, max 1500). Each `text` regex matches only its own question in the 30-day bank.
- Dash sign overlap fix (`inline.js` `clearSign`, `badge.js` safeL, `inline.css` z-order): while a scene plays and the sign is visible, the count is centred in the space right of the sign with room reserved for the badge, and the digits shrink only if the widest number + unit won't fit (x1.1 for the settle bounce). Layers: scene canvas (3) < sign (4) < count/fx (6) < badge (7); sign is not clickable during a scene. The sign itself never moves. No sign -> old layout.
- Checks: `tests/n22-overlap.mjs` (count/unit/badge vs sign, 1/3/4 digits + long units, phone + desktop), `tests/n22-preview.mjs` (full-day preview with fake answers), `DAY=13 DATE=2026-11-22 QI=<i> CHUNK=<file> node tests/anim.mjs` for all six, stack.mjs (Nov 21 + Nov 22), dash-sign-fixed.mjs. Live: anim (Nov 21 LIVE + Nov 22 starfish), overlap, players, stack all ok.
- /players "Kytheros new vs returning": uid cookie only (`scores.uid IS NOT NULL`; no visitor_players / player_id fallback), days from 2026-11-21 (`COHORT_START`); payload `cohort.days` is its own x-axis.

## Early rollover Nov 22 (deployed 2026-11-22 00:08 MT / 07:08Z)
- Live: `877c1089-1650-475f-9be9-d75ec7192328`. Rollback: `43f19e21-ab7b-4ffb-a3d1-b80390a1d2e6`.
- One-off: Day 13 (Nov 22) went live at midnight Mountain (07:00Z) instead of midnight PT. `EARLY_ROLLOVER` in `src/core.js` +
  `effectiveMs()` / `ptYmd()` shift day math (puzzleNumber, nextRollover, dash/uid/players ptDate) inside 07:00Z–08:00Z only.
  Nov 23+ roll at midnight PT as usual. Safe to leave in place; the map entry is inert after 2026-11-22.

## Day 13 Q1 live swap: memecoin wallets -> peak market cap (deployed 2026-11-22 12:49 AM MT / 07:49Z)
- Commit `b972534`. Live `91d4f3c8-7bf7-4c59-bd57-c0d852521c40` (deployment `fa1633df-0c40-424e-9d61-5dbb442a1a7f`); rollback `877c1089-1650-475f-9be9-d75ec7192328` (early rollover). Guarded session on 877c1089; 3 asset buckets.
- Q1 now asks the $TRUMP Jan 2025 peak market cap in dollars (answer 14,500,000,000, unit $). Scoring unchanged.
- `inline.js` optional scene hooks: `FORMAT(n)` (count label, e.g. `$14.5B`) and `WIDEST(to)` (longest label, for the Dash-sign fit); `.kyi-count` nowrap. Scenes without them are unchanged.
- `tests/anim.mjs` takes `FMT=usd` for the compact-dollar count. Verified live: /api/puzzle?day=13 shows the new Q1; `BASE=https://kytheros.app LIVE=1 DAY=13 DATE=2026-11-22 QI=0 FROM=0 CHUNK=q1-memecoin FMT=usd QUICK=1 node tests/anim.mjs` all ok; `DAY=13 BASE=https://kytheros.app node tests/e2e.mjs` ALL PASSED, and its e2etest rows (2 scores, 2 shares, 2 visitors + links, 1 click) were deleted.

## /players referrals-this-week table (deployed 2026-11-22 10:21 AM MT)
- Commit `5c59dad`. Live `b16f34ed-1d7a-4643-ad5e-9f2738c96265` (deployment `a81fcd9c-6010-406a-a209-6c908a005da0`); rollback `04a64cc0-6fd1-411e-9ab1-c04ed077f168` (Day 14 Q1 GTA VI). Worker-only; client unchanged (`index-BRrwWMSY.js` / `index-BxMMw5cX.css`); 0 asset buckets. Scoring unchanged. Guarded session on 04a64cc0.
- Hidden /players page (and `/api/players` as `weekSources`) adds a simple table at the bottom: "Referrals this week". One row per `scores.source`, columns Kytheros, Made Of, Total. Value = distinct `player_id` finishers in the current Mon–Sun Pacific week (same `ptDate`/`effectiveMs` day logic as the existing charts). Null/empty source is labeled "untagged" (no referrer inference). `share` stays its own row. Same SCORE_SQL test-row exclusions. Rows sorted by total desc, then source name.
- Week rolls over each Monday. Verified live 2026-11-22 (week 2026-11-16–2026-11-22): listdle 75/64/139, untagged 36/20/56, kytheros 0/9/9, alldle 6/0/6, share 2/4/6, madeof 2/0/2, ig 1/0/1, threads 1/0/1. `tests/week-sources.mjs` and `BASE=https://kytheros.app node tests/players.mjs` all ok.

## /players referrals last 7 days + self-referral n/a (deployed 2026-11-22 10:27 AM MT)
- Commit `fe80058`. Live `d48f52cc-d210-42bb-aed7-a7be3319e9c6` (deployment `8a6735ed-953a-4ac5-a93f-3773a25cb31e`); rollback `b16f34ed-1d7a-4643-ad5e-9f2738c96265` (Mon–Sun referrals table). Worker-only; client unchanged (`index-BRrwWMSY.js` / `index-BxMMw5cX.css`); 0 asset buckets. Scoring unchanged. Guarded session on b16f34ed.
- Table retitled "Referrals, last 7 days". Window is a rolling 7 Pacific days: today + the previous 6 (`last7Start`, same `ptDate`/`effectiveMs` logic). `/api/players` `weekSources.start`/`end` follow that window; it no longer resets on Monday.
- Self-referrals: on the `kytheros` source row the Kytheros cell is `n/a` (API `null`); on the `madeof` row the Made Of cell is `n/a`. Totals exclude the self cell. Cross-game counts still show (Made Of from `/r/kytheros`, Kytheros from `/r/madeof`).
- Verified live 2026-11-22 (range 2026-11-16–2026-11-22, same dates today because it is Sunday): listdle 75/64/139, untagged 36/20/56, kytheros n/a/9/9, alldle 6/0/6, share 2/4/6, madeof 2/n/a/2, ig 1/0/1, threads 1/0/1. `tests/week-sources.mjs` and `BASE=https://kytheros.app node tests/players.mjs` all ok.

## Daily Dash 2026-11-22 set in D1 (2026-11-22 2:51 PM MT) — NOT released, no texts
- dash_questions id 3, date 2026-11-22: "How many current heads of state or government of UN member countries were born between 1970 and 1975 (inclusive)?" unit leaders, answer 37, accept 35–39. release_at/released_at/sent_at NULL.
- Research: dash-research/2026-11-22-leaders-1970-75.csv (37 people) + dash-research/2026-11-22-leaders-1970-75-notes.md (method, borderline cases). Source: Wikipedia list rev 2026-11-22T16:00Z + Wikidata/enwiki birth dates.

## Daily Dash https links in SMS (deployed 2026-11-22 3:02 PM MT)
- Commit `4f05b5b`. Live `4bbb4bd5-7617-4745-980a-e98e1cefe707` (deployment `2a6e037d-65bd-4efa-99cb-4e430ed1a078`); rollback `d48f52cc-d210-42bb-aed7-a7be3319e9c6` (last-7-days referrals + n/a). Worker-only; client unchanged (`index-BRrwWMSY.js` / `index-BxMMw5cX.css`); 0 asset buckets. Scoring unchanged. Guarded session on d48f52cc.
- `personalLink` and `DASH_LINK` are now `https://kytheros.app/d/<token>` and `https://kytheros.app/dash`, so SMS, admin copy, and Twilio YES replies have tappable links. Admin copy buttons use `absLink()` and no longer prepend `https://` (would have become `https://https://`).
- Tests: `node tests/sms-bold.mjs`, `node tests/dash-invite.mjs`, `node tests/dash-race.mjs` all ok.
- Verified live: /api/health ok; admin API personal links + per-player SMS + generic SMS all use `https://kytheros.app/...` with no doubled scheme; `/d/<token>` and `/dash` still serve the game. No texts sent.

## Listdle verification meta tag (deployed 2026-11-22 6:27 PM MT)
- Commit `b5228e7`. Live `18563244-c0f5-47fd-bafb-d7e8d0e88c17` (deployment `3b1934c4-7955-4dbd-bb63-88069dc38cda`); rollback `4bbb4bd5-7617-4745-980a-e98e1cefe707` (Daily Dash https links). Homepage HTML only (`index.html`); client JS/CSS unchanged (`index-BRrwWMSY.js` / `index-BxMMw5cX.css`); 1 asset bucket. Scoring unchanged. Guarded session on 4bbb4bd5. Built from a clean worktree of HEAD so uncommitted Nov 23 animation work was not included.
- Added `<meta name="listdle-verification" content="da0c8b3e-40d9-4b9a-bf38-10c81a5cf6f8">` to the `<head>` of the Vite HTML shell (`index.html`), served at https://kytheros.app/.
- Verified live: /api/health ok; `curl -s https://kytheros.app/ | grep listdle-verification` and the same with a Chrome user agent both return the tag.


## Leave feedback + How to play merged (deployed 2026-11-22 6:34 PM MT)
- Commits `24c7b9c` (form + How to play) and `e01e36e` (email at submit time). Live `8029bf74-b2d3-435d-97f2-942060c531de` (deployment `3908b517-4b76-413c-a2d1-93cdd17e2b73`); rollback `58e3fcc5-47e0-49d9-a5c5-fdc26c9025d8` (form live, polling email design, no send_email binding). Further rollback to `18563244-c0f5-47fd-bafb-d7e8d0e88c17` removes the form. Client `index-DUOpXg1g.js` / `index-CMT390fa.css`. Scoring unchanged. Built from a clean worktree of HEAD so uncommitted Nov 23 animation work was not included. Guarded session on 58e3fcc5 for this deploy (earlier form-only deploy was guarded on 18563244).
- Migration `0011_feedback.sql` applied to prod D1 (`feedback`: id, created_at, message, email, page, visitor_hash, player_id, emailed_at). Additive only.
- Footer is now "How to play · Leave feedback · New tower every day at midnight PT". The ? / How to play dialog includes a short Annapurna Games line. `/about` and `/how-to-play` both serve the How to play page (canonical `/how-to-play`). Privacy policy mentions optional feedback.
- `POST /api/feedback` stores the row (rate limit 5/hour per visitor or player id; honeypot field `website` returns ok without storing). Then the worker tries `env.EMAIL.send()` from `feedback@kytheros.app` to `loganschottland@gmail.com`, with optional Reply-To, context, and timestamp, and sets `emailed_at` only on success. The player always gets a thank-you even if sending is not ready yet.
- Binding: `send_email` name `EMAIL`, `destination_address` loganschottland@gmail.com, `allowed_sender_addresses` feedback@kytheros.app.
- Optional admin read (same SOURCES_KEY as other admin endpoints, query `key` or header `x-dash-key`):
  `curl -sS "https://kytheros.app/api/admin/feedback?since_id=0&key=$SOURCES_KEY"`
  (read `$SOURCES_KEY` from `wrangler.jsonc` `vars.SOURCES_KEY`; never print it). Optional `limit` (1–100, default 50) and `include_emailed=1`.
  Response: `{ "feedback": [{ "id", "created_at", "message", "email", "page", "visitor_hash", "player_id", "emailed_at" }], "max_id": N }`. Default list is only rows with `emailed_at` null. Missing/wrong key is 404.
- Email Sending is not onboarded on kytheros.app yet (no cf-bounce DNS). The Cloudflare connector also lacks Email Sending / Email Routing Addresses / Zone Settings scopes, so a destination-verification email could not be triggered from here. A real submit of "TEST feedback from deploy, ignore" stored a row with `emailed_at` null; that test row was deleted so it will never be emailed. After onboarding + verifying the Gmail destination, new submits will send; then run a fresh test.
- Verified live: /api/health ok; tests/feedback.mjs all passed (API + mobile/desktop UI). Shots in `/workspace/kytheros-shots/feedback/` (`mobile-howto.png`, `mobile-feedback.png`, `desktop-howto.png`, `desktop-feedback.png`).

## Over-guess OVER! flash + no auto-open How to play (deployed 2026-11-22 9:28 PM MT)
- Commits `4499732` (feature) and `2756fcc` (missing-brace fix). Live `2ecc3ccd-c749-47fc-8d32-3084b9b0470e` (deployment `5360a816-52d0-40d7-9414-4548381999a4`); rollback `8029bf74-b2d3-435d-97f2-942060c531de` (Leave feedback + How to play merged). Client `index-CiUAdCa1.js` / `index-CMT390fa.css` plus `over-flash-BRFP_7jl.js` / `over-flash-lZUJ8nX4.css`; inline chunk also updated. Scoring unchanged. No D1 changes. Guarded session on 8029bf74. Built and deployed from a clean worktree of HEAD (`/tmp/ky-over-final`) so uncommitted Nov 23 animation work was not included.
- After the answer animation, an over guess holds the last visible 3D frame and shows a single red flash with a banner: big "OVER!" and "You get no points for going over in Kytheros" underneath, then fades out. Under guesses are unchanged. If a question has no scene, the same banner plays over the tower stage.
- How to play no longer auto-opens for new players; they land on the game. The footer link and the ? button still open the dialog.
- Tests: `BASE=http://127.0.0.1:4175 node tests/over-flash.mjs` against `vite preview` of the clean build (mobile + desktop): first visit has no modal and lands on the guess screen; footer and ? still open How to play; an over guess shows the flash once and it goes away; an under guess shows no flash. e2e first-visit assertion updated to match.
- Verified live: /api/health ok; homepage serves `index-CiUAdCa1.js`; over-flash assets 200; first visit on https://kytheros.app has no How to play modal and shows the guess field. Over-flash still (API mocked, no prod writes): `/workspace/kytheros-shots/over-mockups/live-final.png`.


## Day 14 Q1 shortened to the 27-word soft max (deployed 2026-11-22 10:18 PM MT)
- Commit `829cdb0` (question + fact only). Live `9861d133-61a1-4fdf-aa1c-e07b76a002e4` (deployment `ba95eb57-145b-4069-b5fc-3002eda49aaf`, 05:18:40Z = 10:18 PM MT / 9:18 PM PT); rollback `2ecc3ccd-c749-47fc-8d32-3084b9b0470e` (OVER! flash + no auto-open How to play). Client unchanged (`index-CiUAdCa1.js` / `index-CMT390fa.css` plus `over-flash-BRFP_7jl.js` / `over-flash-lZUJ8nX4.css`). Scoring unchanged. No D1 changes. Guarded session on 2ecc3ccd, 0 asset buckets. Built and deployed from a clean worktree of HEAD (`/tmp/ky-d14-shorten`) so uncommitted Nov 23 animation work was not included.
- Day 14 Q1 prompt is now: "GTA VI's first-day sales beat the entire $2.5 billion theatrical run of 2026's biggest movie. How many dollars did it make on day one?" (24 words, 134 characters). Fact: "Per Take-Two, day-one retail sales hit $3.79 billion, a record across any medium. Spider-Man: Brand New Day made $2.5 billion in theaters (BBC)." (23 words, 144 characters). Answer remains 3790000000.
- Verified live: /api/health ok; homepage still serves `index-CiUAdCa1.js`; over-flash assets 200; homepage and live JS contain no new prompt or answer. Today's Day 13 unchanged (memecoin Q1). `/api/puzzle?day=14` returns "day 14 is not open (open: 13-13)". `/api/review` and deployed Worker content have the shortened prompt and fact, not the old 36-word prompt. Session/put files deleted.

## Day 14 (Nov 23) answer animations (deployed 2026-11-22 10:32 PM MT)
- Commit `e400a6e` (6 scenes + models + n23 tests; `inline.js` count fit). Live `f4cb2ca7-076f-43ec-89db-525943e72ec5` (deployment `d31e2e73-ccf7-46ed-bd81-562df9e727ac`, 05:32:20Z = 10:32 PM MT); rollback `9861d133-61a1-4fdf-aa1c-e07b76a002e4` (Day 14 Q1 shortened). Guarded session on 9861d133, 3 asset buckets. Built and deployed from a clean worktree of HEAD (`/tmp/ky-d14-anim`). Scoring unchanged. No D1 changes.
- Client `index-C1kQuDpZ.js` / `index-CMT390fa.css`, `inline-yfnq_1yY.js`; scenes `q1-gta6-D5Djz8lJ.js`, `q2-isner-GjWNQ9i8.js`, `q3-alaska-C61afiOv.js`, `q4-wadlow-nOJ49LZO.js`, `q5-hundredyears-BOKJoUU7.js`, `q6-trumpet-LuZIgCtN.js`. Registry lines dated 2026-11-23, index 0-5, regexes match the Day 14 bank (Q1 matches the shortened prompt) and none match Day 13.
- `inline.js`: count shrink floor 0.55 -> 0.3 and also applied when the Dash sign is hidden, so long exact dollar labels (e.g. `$3.791234567B`, `$999.999999999B`) stay inside a 390 px phone. Typical labels unchanged.
- Tests: `tests/n23-overlap.mjs` (local + live, normal and edge guesses 1 / max) all ok; `tests/n23-preview.mjs` full day, no console errors; Day 13 `tests/anim.mjs` memecoin (local + live) and sherman (local) all ok.
- Verified live: /api/health ok; homepage serves `index-C1kQuDpZ.js`; all six Day 14 chunks, Day 13 chunks and over-flash 200. Session/put files deleted.


## Pixel Listdle rating badge + smaller Made Of footer link (deployed 2026-11-23 8:04 AM MT)
- Commit `c15d4a0` (footer HTML + CSS only). Live `28b39823-b999-4a2b-a154-a1526d466b73` (deployment `d06174ad-57f8-41fa-9277-6183d5d1d275`, 15:04:12Z = 8:04 AM MT / 7:04 AM PT); rollback `f4cb2ca7-076f-43ec-89db-525943e72ec5` (Day 14 answer animations). Client `index-CJSCniE6.js` / `index-K0Ig_0MC.css`; over-flash and Day 14 animation chunks unchanged. Scoring unchanged. No D1 changes. Guarded session on f4cb2ca7. Built and deployed from a clean worktree of HEAD (`/tmp/ky-listdle-badge`) so uncommitted marketing/shot files were not included. 3 asset buckets.
- The footer Made Of card is now a compact "Also try / Made Of" chip, sharing one row with a pixel-styled "Rate on Listdle" ★★★★★ chip (navy/gold, Press Start 2P name, app borders and chunk shadow). The Listdle chip is CSS-only (no official SVG, no hotlink) and links to `https://listdle.com/games/kytheros/` with `target="_blank"` `rel="noopener"` and `aria-label="Rate on Listdle"`. They sit in `.foot` under the question card, not in the game board; the row is 54px tall and fits a 390px phone without wrapping (8px gap). The `listdle-verification` meta tag is unchanged.
- Verified live: /api/health ok; homepage serves `index-CJSCniE6.js` / `index-K0Ig_0MC.css`; over-flash and inline chunks 200; meta tag present; Playwright against the live site (API mocked, no prod writes) confirmed the row, hrefs, and no overflow on 390px mobile and 1280px desktop. Shots in `/workspace/kytheros-shots/listdle-badge/` (`mobile-foot.png`, `mobile-full.png`, `mobile-promos.png`, `desktop-foot.png`, `desktop-full.png`, `desktop-promos.png`). Session/put files deleted.


## Slightly larger Listdle stars and Made Of footer text (deployed 2026-11-23 8:11 AM MT)
- Commit `a083d0b` (CSS sizes only). Live `cfc19c90-6924-406d-9464-2dfebdef30f8` (deployment `a627807e-cd0e-4ed7-b25f-2dc954fc4632`, 15:11:34Z = 8:11 AM MT / 7:11 AM PT); rollback `28b39823-b999-4a2b-a154-a1526d466b73` (pixel Listdle badge + smaller Made Of). Client `index-CEBPl4dm.js` / `index-Doa7qIe1.css`; over-flash unchanged. Scoring unchanged. No D1 changes. Guarded session on 28b39823. Built and deployed from a clean worktree of HEAD (`/tmp/ky-listdle-v2`) so uncommitted marketing/shot files were not included. 2 asset buckets.
- Stars 10px → 12px. Made Of 15px → 17px. Also try 13px → 15px on the live font-a sizes (base kicker 11px → 13px). Still one line in each chip at 390px and on desktop, no overflow. Links, aria-label, and the listdle-verification meta tag are unchanged.
- Verified live: /api/health ok; homepage serves the new JS/CSS; over-flash 200; Playwright against the live site (API mocked, no prod writes) confirmed the sizes, one-line row, and no overflow on 390px mobile and 1280px desktop. Shots: `/workspace/kytheros-shots/listdle-badge/mobile-promos-v2.png`, `desktop-foot-v2.png`. Session/put files deleted.


## Footer chips filled: bigger type, less padding (deployed 2026-11-23 8:15 AM MT)
- Commit `846a533` (CSS only). Live `c08ddef4-5a9b-4b94-bd3f-a638cd892f5e` (deployment `2380f525-083b-46a4-b8a3-94d623be3aac`, 15:15:34Z = 8:15 AM MT / 7:15 AM PT); rollback `cfc19c90-6924-406d-9464-2dfebdef30f8` (slightly larger stars and Made Of text). Client `index-DCzgpbVB.js` / `index-Bi_BR1Sh.css`; over-flash unchanged. Scoring unchanged. No D1 changes. Guarded session on cfc19c90. Built and deployed from a clean worktree of HEAD (`/tmp/ky-listdle-v3`) so uncommitted marketing/shot files were not included. 2 asset buckets.
- Live font-a sizes: "Rate on" 15px → 18px, "Listdle" 8px → 10px Press Start 2P, stars 12px → 16px, Also try 15px → 17px, Made Of 17px → 21px, globe 20px → 26px. Chip padding 8px/10px → 4px/8px (Listdle 4px 6px 3px). Content stays centered. Chip height is slightly tighter (~54px). Links, aria-label, and the listdle-verification meta tag are unchanged.
- Iterated locally against screenshots before deploy (tried centering the Made Of cluster; kept arrow-at-end because it uses desktop width better). Verified live: /api/health ok; new JS/CSS 200; Playwright against the live site (API mocked, no prod writes) confirmed one row, no overflow or clipping at 360px, 390px, and 1280px desktop. Shots: `/workspace/kytheros-shots/listdle-badge/mobile-promos-v3.png`, `desktop-foot-v3.png` (also `w360-promos-v3.png`). Session/put files deleted.


## Scaled units for large answers (deployed 2026-11-23 8:24 AM MT)
- Live `027a3c8a-3c62-4ba0-8c33-a979bd05d7bb` (deployment `91988d33-040e-4f4d-9d98-8f6092344c22`, 15:24:18Z = 8:24 AM MT / 7:24 AM PT); rollback `c08ddef4-5a9b-4b94-bd3f-a638cd892f5e` (filled footer chips). Worker bank only; client unchanged (`index-DCzgpbVB.js` / `index-Bi_BR1Sh.css`). Scoring, CSS, and the results screen unchanged. No D1 changes. Guarded session on c08ddef4. 0 asset buckets. Session/put files deleted. Backup: `.deploy/questions.src.before-scaled-units.mjs`.
- Rule (also in `question-howto.md` under Format of one question): for big numbers, use a scaled unit (thousand/million/billion) so the typed answer is a whole number of about 1–4 digits, and word the question “to the nearest million” (or thousand/billion). No “about”/“roughly.” Keep `a` an integer; use `ev` for the source’s original-form number. Soft max ~27 words / 146 characters for question and fact. Did not change Day 14 or earlier, any Q1, or Day 2.6 (speed of light).
- Swaps (upcoming only):
  - 15.6 Empire State bricks: 10,000,000 `bricks` → 10 `million bricks`. “To the nearest million, how many bricks are in the Empire State Building, according to its official fact sheets?”
  - 22.3 LEGO six 2×4 bricks: 915,103,765 `ways` → 915 `million ways`. “To the nearest million, in how many ways can you combine six 2×4 LEGO bricks of the same color?”
  - 22.5 Mona Lisa insurance: $100,000,000 `$` → 100 `million $`. “To the nearest million dollars, what was the Mona Lisa valued at for insurance in 1962?”
  - 26.2 Carolina Reaper: 1,641,183 `SHU` → 1641 `thousand SHU`. “To the nearest thousand, what average heat did the Carolina Reaper record in testing for its Guinness record?”
  - 27.2 Amazon rainforest: 5,500,000 `km²` → 5500 `thousand km²`. “To the nearest thousand square kilometres, how large is the Amazon rainforest?” Wikipedia infobox is still `{{convert|5500000|km2}}`; the lead cites Britannica that the rainforest covers 6 million km² (basin 7 million). Kept the infobox figure.
  - 27.4 Model T: 15,000,000 `cars` → 15 `million cars`. “How many Ford Model Ts were built, to the nearest million?” Dropped “Roughly” / “in round millions.”
  - 29.4 Greenland: 2,166,086 `km²` → 2166 `thousand km²`. “To the nearest thousand square kilometres, what is the area of Greenland, the world's largest island?”
- `node scripts/verify-questions.mjs` for days 15, 22, 26, 27, 29: all 30 OK (0 need review). `npm run build` and `node tests/day.mjs` passed. No future answers or new question text in `dist` client JS. Live: `/api/health` `{ok:true,days:30}`; `/api/puzzle?day=14` unchanged (no answers); days 15 and 22 closed. Worker content has the new prompts and not the old full-number answers. Wrote `/workspace/kytheros/daily-sets/2026-11-24.json` (Day 15, including scaled 15.6) for Game bot’s 10 AM PT animation build.


## Day 15 (Nov 24) final Q1 answer + answer animations (deployed 2026-11-23 2:23 PM MT)
- Commit `6ca2a2b` (Day 15 Q1 final 952 `billion $`, source Guardian post-close live blog; the scaled-unit swaps already live in 027a3c8a; n24 tests) on top of `11ff7f3` (six n24 scenes registered for 2026-11-24 only). Live `81af629a-db22-4e3d-b8d2-c0e6d4fb7e4d` (deployment `11d71acf-cef3-4ff9-b619-620c3878a980`, 21:23:28Z = 2:23 PM MT / 1:23 PM PT); rollback `027a3c8a-3c62-4ba0-8c33-a979bd05d7bb` (scaled units). Guarded session on 027a3c8a, 3 asset buckets. Built and deployed from a clean worktree of HEAD (`/tmp/ky-d15`) so uncommitted marketing/shot files were not included. Scoring unchanged. No D1 changes.
- Client `index-B75RmFfC.js` / `index-Bi_BR1Sh.css`; scenes `n24-nvidia-C6v-tJbo.js`, `n24-kfc-zCTJEE6A.js`, `n24-gold-gGWgz-ON.js`, `n24-alcatraz-CeV0kYr-.js`, `n24-dogteeth-iWMLk2VC.js`, `n24-esbbricks-mma0uIdd.js`. Footer chips, OVER! flash, feedback and Day 14 chunks kept.
- Tests: `tests/n24-overlap.mjs` local (all six + Q1 edges 1/888/1500/100000) and live (952, 30, 8) all ok; `tests/n24-preview.mjs` full day, no console errors; Day 14 `tests/n23-overlap.mjs` live ok. Known: guesses above a scene's `max` (e.g. Q1 > 100000) fall back to the default stack; a guess of 0 shows no count element (same as Day 14). Alcatraz is the heaviest scene (~4 fps vs ~20 fps for the others under SwiftShader; ~1.9 s first frame), still lands on the guess with the badge.
- Verified live: /api/health ok; `/api/puzzle?day=15` closed ("open: 14-14"); Day 14 puzzle unchanged; all six n24 chunks, Day 14 chunks, inline and over-flash 200; no answers in client JS. Session/put files deleted.

## Day-1 return metric on /players (deployed 2026-11-23 4:15 PM MT)
- Commit `f0c8dbb`. Live `868c4662-28af-4148-b7f9-347c6cbdcce5` (deployment `699acd17-2333-4184-94d7-93ef2fa8d5fd`, 23:15:11Z = 4:15 PM MT / 3:15 PM PT); rollback `81af629a-db22-4e3d-b8d2-c0e6d4fb7e4d` (Day 15 final answer + n24 animations). Built and deployed from a clean worktree of HEAD (`/tmp/ky-d1`) so uncommitted marketing/shot files were not included. Scoring unchanged. No D1 changes. Client JS/CSS unchanged (`index-B75RmFfC.js` / `index-Bi_BR1Sh.css`); worker-only change to the hidden /players page. 0 new asset buckets (hashes already on the account).
- `/players` now has a "Day-1 return" section at the very bottom, after the referrals table. For each of the last 3 Pacific day pairs ending today it shows how many first-time Kytheros finishers (uid cookie only, same identity rules as the new-vs-returning chart, `COHORT_START` 2026-11-21) also finished the next day, as `x/y` and a percent, plus a muted "Target 10%" note. First-timers on a day before the uid cohort are shown as "no data" (not a fake 0). A day with no first-timers is `0/0` and a dash. Test ids are excluded the same way as the other score queries. `/api/players` adds `day1Retention` (aggregates only; no uids or raw rows).
- Tests: `node tests/day1-retention.mjs`, `node tests/uid.mjs`, and `node tests/week-sources.mjs` all ok; live `BASE=https://kytheros.app node tests/players.mjs` all ok.
- Verified live at deploy time: `/api/health` ok; `/players` and `/api/players` show Nov 22 → 23: 6/57 (11%); Nov 21 → 22: 0/8 (0%); Nov 20 → 21: no data. Screenshots in `/workspace/kytheros-shots/retention/`.

## Daily Dash 2026-11-23 set in D1 (2026-11-23 8:19 PM MT) — released 8:21 PM MT, no texts sent from here
- dash_questions id 1, date 2026-11-23: "From 2016 through 2025, add up the jersey number each NBA Finals MVP wore in the Finals they won." unit empty, answer 206, accept exactly 206 (answer_min = answer_max = 206). release_at/released_at/sent_at NULL. Logan will hit Release from the admin page; no texts sent.
- Re-verified 2026-11-23 from Basketball-Reference season rosters (CLE 2016, GSW 2017/2018, TOR 2019, LAL 2020, MIL 2021, GSW 2022, DEN 2023, BOS 2024, OKC 2025), plus [finals MVP winners](https://www.basketball-reference.com/awards/finals_mvp.html) and [NBA.com history](https://www.nba.com/news/history-finals-mvp-winners): 2016 LeBron 23, 2017 Durant 35, 2018 Durant 35, 2019 Kawhi 2, 2020 LeBron 23, 2021 Giannis 34, 2022 Curry 30, 2023 Jokić 15, 2024 Jaylen Brown 7, 2025 Shai Gilgeous-Alexander 2. 23+35+35+2+23+34+30+15+7+2 = 206. (2026 Finals MVP Jalen Brunson is outside the range.)
- Public reveal: "2016 LeBron 23, 2017 Durant 35, 2018 Durant 35, 2019 Kawhi 2, 2020 LeBron 23, 2021 Giannis 34, 2022 Curry 30, 2023 Jokić 15, 2024 Jaylen Brown 7, 2025 Shai Gilgeous-Alexander 2. Total 206."
- Verified: admin API shows it as today's unreleased question (`live: false`). Public `GET https://kytheros.app/api/dash` returns `{state:"none",date:"2026-11-23"}` with no question, answer, or reveal. 3 players enrolled. Twilio still not configured.
- Released 2026-11-23 8:21 PM MT via admin `/release` (dash id 1, `released_at` 1795490510310). `sent_at` still NULL; no texts sent from here. Public `GET /api/dash` is `{state:"open",id:1,date:"2026-11-23",question,unit:"",released_at}` with no answer/reveal/winner. 3 active enrollees; Logan sending the per-person admin SMS texts by hand.

## Day 16 (Nov 25) answer animations (deployed 2026-11-24 10:39 AM MT)
- Commit `b9b6a50` (six n25 scenes registered for 2026-11-25 only, index 0-5; `tests/n25-overlap.mjs`, `tests/n25-preview.mjs`). Live `261c80ec-ff1e-43fb-a7e2-fa9c8fcd24c3` (deployment `a2a178dd-ff04-4efa-9ff3-97f74256ac42`, 17:39:37Z = 10:39 AM MT / 9:39 AM PT); rollback `f3ba4cab-a021-4be8-b343-42087d020134` (Day 16 Q1 Hunger Games). Guarded session on f3ba4cab, 3 asset buckets. Built and deployed from a clean worktree of HEAD (`/tmp/ky-d16`) so uncommitted marketing/shot files were not included. Worker/bank unchanged, scoring unchanged, no D1 changes. Finished by hand: the daily-build routine was stuck on a stale `builds/2026-11-25.started` (scenes approved + registered in the dirty tree, never committed).
- Client `index-B2KZjREx.js` / `index-Bi_BR1Sh.css`; scenes `n25-hungergames-BR4TE2Dd.js` (Q1, from 0 max 2000, MILLION $), `n25-shuttle-CSrWVouI.js` (max 600), `n25-egghatch-BcABo2Wl.js` (max 400), `n25-rugby-DRkZcfwN.js` (max 60), `n25-edison-Dz1gyQiN.js` (from 1700, max 2100, plain year), `n25-disneyoscars-DoXvhed0.js` (max 100). Regexes match the Day 16 bank (Q1 matches the Hunger Games prompt). n24 chunks, inline and over-flash kept.
- Leak fix before ship: four scenes had a `createScene` default `to` equal to the real answer (edison 1879, egghatch 21, rugby 15, disneyoscars 22), which minified into the public chunks. Defaults changed to neutral values (1850/10/9/10); the caller always passes `to`, so behaviour is unchanged. Approved-folder copies updated. Lesson: grep dist chunks for the real answers, not only question/fact text.
- Tests: `tests/n25-overlap.mjs` local, 18 cases (each scene at a normal guess, 1, and max, incl. Q1 1/1999) + 5 more (21, 15, 1879, 22, 1699) all ok; live (90, 1850, 17) all ok. `tests/n25-preview.mjs` full day, no console errors (stills + webm in `/workspace/kytheros-anim-library/builds/2026-11-25/`). Day 15 `tests/n24-overlap.mjs` live ok. Known: guesses above a scene's `max` (Q1 > 2000, rugby > 60, etc.) fall back to the default stack; a guess of 0 shows no count element. Scene notes: Q1 guess 1 shows a single tiny coin; shuttle patches past ~25 scroll out of frame and SRB separation is brief; rugby at 60 is a dense crowd; Edison bulbs are soft blobs at phone size; all checked under SwiftShader only (no real-phone GPU run).
- Verified live: /api/health ok; `/api/puzzle?day=16` closed ("open: 15-15"); Day 15 puzzle unchanged; homepage serves `index-B2KZjREx.js`; all six n25 chunks, n24 chunks, inline and over-flash 200 and byte-identical to the build; no Day 15+ question/fact text and no 1879 in client JS. No e2e/share tests run (no test rows). Session/put files deleted.

## Results screen: area rank + chart blurb (2026-11-24, 11:04 AM MT)
- Logan's asks: rank line is now just `#16 of 51 today` (no `· average`); a second line in the same `<small>` style, `#x of y in <Area> today`; the `🏆 Better than x% of players today` line is gone and the chart's top label at your score reads `You're better than x%` (14.5px vs 13px for other chart labels in font A). Fewer than 5 finishers or betterThan 0 -> the chart label is just `You`; under 5 finishers the `🏁 You're one of the first players today` headline stays above the lines.
- Areas (`worker/area.js`, `areaFor(request.cf)`), first match wins: US big-metro DMA (`cf.metroCode`) -> `NYC area`, `LA area`, `SF Bay Area`, `Chicago area`, `DFW area`, `Houston area`, `DC area`, `Miami area`, `Atlanta area`, `Boston area`, `Philly area`, `Phoenix area`, `Seattle area`, `Denver area`, `San Diego area`, `Twin Cities`, `Portland area`, `Austin area`, `Las Vegas area`, `Salt Lake area`, `Detroit area` (lat/long radius only if metroCode is missing); non-US metros by radius: Toronto/Vancouver/Montreal/Calgary/Edmonton, London/Manchester, Delhi/Mumbai/Bengaluru, Sydney/Melbourne; else US state (`cf.region`), Canadian province; else country (`the UK`, `Poland`, Intl.DisplayNames); `XX`/`T1`/no cf -> null (line hidden).
- Geo seen before the change (Workers Logs, sampled, last 7 days of POST /api/score): US ~1/3 (LA DMA 803 biggest, then Denver 751, NYC 501, Boston, Chicago), then Canada (Edmonton, Toronto, Winnipeg), UK, Poland, India (Delhi), PT, ZA, NL, LV, IT, BE, AR. Zone analytics GraphQL is not permitted for the connector token.
- D1 `0012_score_area.sql` (nullable `scores.area` + index `(day, area, score)`) applied to prod via `.deploy/migrate-0012.js` BEFORE the Worker deploy; recorded in `d1_migrations`. Only the label is stored. No bulk backfill; a pre-change row gets its own label the first time that player reloads the results screen (`/api/today?...&playerId=`).
- Area rank = 1 + same-day finishers with the same area and a higher score; total = finishers in that area (same rows as the global count, no test filter, matching todayStats). `/api/score` and `/api/today?playerId=` add `area`, `areaPlace`, `areaTotal`; `/api/today` without playerId keeps the old shape. Client passes playerId on reload so the line survives localStorage reloads.
- Test hook: `x-test-cf` header fakes request.cf ONLY when var `AREA_TEST_HOOK=1` (local `wrangler dev --var AREA_TEST_HOOK:1`); it is not in the production bindings and the unit test proves it is ignored without it.
- Tests: `node tests/area-rank.mjs` (mapping + rank via fake D1, all ok); `BASE=http://127.0.0.1:<port> node tests/area-rank-shots.mjs` against local dev (screens in `/workspace/kytheros-shots/local-rank/`, all ok incl. reload with no geo); `tests/e2e.mjs` wait regex updated for the new text (local ALL PASSED); `tests/share.mjs` local ok (pass DAY); uid, day1-retention, dash-race ok.
- Built from clean worktree `/tmp/ky-arearank` (guarded session on 261c80ec). Live `09895e80-da8f-4b97-a4b7-d32a9827be94`; rollback `261c80ec-ff1e-43fb-a7e2-fa9c8fcd24c3` (rolling back leaves the extra nullable column, harmless). Client `index-Cmq-fAVc.js` / `index-Bbb-yFfH.css`.
- Verified live: /api/health ok, Day 15 puzzle unchanged, `/api/today` old shape unchanged, one live test score (`arearank-livetest-0001`, came back `NYC area #1 of 1`) and the visitor rows from my checks deleted. Session/put files deleted.

## Area labels -> plain city names (2026-11-24, 11:09 AM MT)
- Logan: "#4 of 10 in Los Angeles", not "in LA area". Metro labels in `worker/area.js` are now Los Angeles, San Francisco (Bay Area/Oakland), New York, Chicago, Dallas, Houston, Washington DC, Miami, Atlanta, Boston, Philadelphia, Phoenix, Seattle, Denver, San Diego, Minneapolis, Portland, Austin, Las Vegas, Salt Lake City, Detroit; Toronto, Vancouver, Montreal, Calgary, Edmonton, London, Manchester, Delhi, Mumbai, Bengaluru, Sydney, Melbourne. States/provinces/countries unchanged, except the non-NYC part of New York state is `New York State` so it doesn't merge with the NYC label (Washington state stays `Washington`, distinct from `Washington DC`).
- Prod D1 relabel after the deploy (`.deploy/relabel-areas.js`, one CASE UPDATE old->new): 1 row (`LA area` -> `Los Angeles`).
- Commit `aa4f375`. Worker-only change (assets identical, 0 upload buckets). Live `8883d809-90b2-4532-9468-64b3dc71ef8b`; rollback `09895e80-da8f-4b97-a4b7-d32a9827be94` (would bring back old labels; re-run the relabel in reverse if so).
- Verified live: /api/health ok, Day 15 puzzle unchanged, `/api/today` shape unchanged, test score `arearank-livetest-0002` returned `New York #1 of 1`; it and its 4 visitor rows deleted. `tests/area-rank.mjs` + local `tests/area-rank-shots.mjs` all ok.

## Share fixes: iPhone-safe Share button + count every share-link play (2026-11-24, 11:47 AM MT; one-line chart 11:49 AM MT)
- Logan approved two fixes from the share audit. The bot-click filter and the SOURCES_KEY move were NOT approved and are not done.
- **Share button** (`src/main.js`): the short `/s/` link is created when the results screen opens (`resolveShareUrl()`, one in-flight request, retried on the next tap if it failed). So `shares.created` now counts results views, not taps. The tap handler has no `await` before the copy, so iOS Safari keeps the user gesture. Copy order: ClipboardItem with a pending blob, then `clipboard.writeText`, then hidden-textarea `execCommand('copy')`, then `navigator.share`. If all of those fail, a selectable `#sharebox` textarea appears under the button with a toast saying "Couldn't copy. Press and hold…". Share text is unchanged.
- **Press logging:** `POST /api/share/press {day, code, outcome}` stores `share_presses(ts, day, code, outcome)` with outcome copied/shared/manual/failed. No player id or IP. Capped at 20 per code+day (2000/day without a code). Always returns 204. Shown in `/api/sources` as `shares.presses`.
- **Every share-link play counts.** First-touch `source`/`share_code` are unchanged. The client always saves `?s=` as `store.lastShare = {code, at}`. `/api/score` sends `clickShareCode` if it is under 24h old. Backup: the `/s/<code>` GET sets `ks=<code>` (host-only, HttpOnly, Lax, Secure, Max-Age 86400); HEAD doesn't set it. The Worker stores `scores.click_share_code` only if the code exists and isn't the finisher's own code. `share_clicks.uid` now records the uid cookie (no IP).
- `/players` "Share-link plays" chart: one Kytheros line (plus Made Of), same chart as before. Metric = completions where `source='share'` OR `share_code` OR `click_share_code` is set. Per Logan, there is no separate "new via share" line. `/api/sources` `shares.players/completions` use the same definition; `shares.first_touch` keeps the old one; `top_codes` count by `COALESCE(click_share_code, share_code)`.
- D1 `0013_share_touch.sql` was applied to prod BEFORE the Worker deploy via `.deploy/migrate-0013.js` (recorded in `d1_migrations`). Additive only, no backfill.
- Commits `591f937`, `e759242`, `dcec834`. Built from clean worktree `/tmp/ky-sharefix` (guarded sessions).
  - `3fffa824-073f-448a-a004-6c558986ea4d`: share fixes with a two-line chart, superseded.
  - Live `03d1ec08-a6e3-407d-a2ed-a60483db0e9b` (one-line chart, Worker-only).
  - Rollback `8883d809-90b2-4532-9468-64b3dc71ef8b` (pre-share-fix). Rolling back leaves the extra columns and table, which is harmless.
  - Client `index-CjAlKTWs.js` / `index-D_Jq6wc6.css`.
- Tests:
  - `node tests/share-touch-unit.mjs`
  - `BASE=… KEY=… DAY=… node tests/share-touch.mjs`: ks cookie, returning clicker, cookie-only, self-click ignored, presses.
  - `BASE=… DAY=… [ENGINE=webkit] node tests/share-flow-browser.mjs`: 390px; prefetch, exact clipboard text, press logged, manual box on forced copy failure. Writes rows: LOCAL, or clean up after.
  - Plus `tests/share.mjs`, e2e, area-rank, uid, day1-retention, week-sources and players: all ok.
  - WebKit for Playwright was installed on the box (apt libs + `playwright-core install webkit`).
- Live verified with the share-touch and Chromium share-flow tests. Cleaned up all `sharetest-*` scores/shares, their share_clicks/clicks/presses, and visitor rows from the tests and curls.
- Caveat: about 20 visitor rows from the post-deploy checks (11:48–11:52 AM MT) were left in place. They have no player link and were mixed in with real visitors' rows, so I couldn't safely tell them apart. `visitors` isn't used by /players stats.

## SEO crawl/index fixes (2026-11-24, 3:42 PM MT)
- Logan approved the SEO audit fixes: crawlable cross-links, HTTP→HTTPS, a crawlable homepage intro, legal meta, and the how-to-play H1. No answer/archive pages. Directory nudges still on hold.
- **Cross-links:** public hrefs now go to `https://madeof.kytheros.app/?utm_source=kytheros` and `https://kytheros.app/?utm_source=madeof` (not `/r/...`, which robots.txt Disallows). First-touch attribution is unchanged (`utm_source` was already captured the same as `?ref=` and then stripped from the address bar). Existing `/r/<channel>` links still work. Placement of the cross-promo is unchanged.
- **Always Use HTTPS** on the kytheros.app zone (id `73c9613336fb9460b9c9792b09d6b034`) was off; turned on at 3:36 PM MT via the Cloudflare zone setting. That covers the apex, www, and madeof.kytheros.app. The earlier HTTP 500s I saw from the box were not a production bug: the box egress proxy (Pingora) returns 500 for all plaintext HTTP, including example.com, so I could not confirm the 301 from here. workers.dev HTTP is not in this zone and was not changed.
- **Homepage:** `index.html` now has a visible `.pre-js` block inside `#app` (H1 "Kytheros", one sentence, link to `/how-to-play`), styled to match the dark theme. `src/main.js` still replaces `#app` on mount, so the play UI is unchanged after JS. No hidden text.
- **Legal / how-to:** `worker/legal.js` meta descriptions are now "Privacy policy for Kytheros…" and "Terms of service for Kytheros…" (no more "Privacy Policy · Kytheros for Kytheros"). `/how-to-play` H1 is "How to play Kytheros".
- Commit `3c7be94`. Built from clean worktree `/tmp/ky-seo` (HEAD). Live `19169976-6eae-4f61-8184-2cfff0f49f4d`. Rollback `03d1ec08-a6e3-407d-a2ed-a60483db0e9b`. Client `index-BnbBKEXt.js` / `index-D_Jq6wc6.css`.
- Tests (local wrangler `:8787`, DAY=15): `tests/e2e.mjs` ALL PASSED (including new H1 / how-to / privacy / utm href checks), `tests/ui-fixes.mjs`, `tests/share.mjs`, `tests/area-rank.mjs`, `tests/share-touch-unit.mjs`, `tests/uid.mjs`, `tests/day.mjs`, `tests/week-sources.mjs` all ok. No production score/share rows were written.
- Live verified: `/api/health` ok; Day 15 puzzle unchanged; raw homepage HTML has the H1 and `/how-to-play` link; `/how-to-play` H1 and Made Of utm href; legal descriptions; 390px homepage screenshot after JS (pre-js gone, UI unchanged). IndexNow pinged for `/`, `/how-to-play`, `/privacy`, `/terms` (api.indexnow.org 200, bing.com/indexnow 200).
- Visitor rows from `/api/health` curls may exist and were left in place (same caveat as the share-fix deploy: no player link, mixed with real visitors; `visitors` is not used by /players).

## Made Of cross-links (same change, 3:44 PM MT)
- `/workspace/made-of` has no git repo, so this was not committed. Edited `index.html`, `src/main.js`, and `worker/seo.js`. Live `36f463f3-dc40-4e09-9468-0a5fd90f3c90`. Rollback `3d2c6f49-3b65-40c8-90f6-846b84f90891`. Client `index-DSRup3xu.js`.
- Verified live: homepage, `/about`, `/archive`, and the JS bundle all link to `https://kytheros.app/?utm_source=madeof` (no `/r/madeof`). IndexNow pinged for `/`, `/about`, `/archive` (both endpoints 200).

## Breaking-news OG card (2026-11-25, 9:12 AM MT) [replaced 2026-12-03 by Link previews v2 below]
- Logan approved the breaking-news social preview: red BREAKING banner, headline "Kytheros passes Krillion in US", cache-busted image `/og-breaking-1.png` (1200×630). Visible page `<title>`, SEO H1, and JSON-LD were left unchanged. Other SEO routes (`/how-to-play`, legal) still use `/og.png`.
- Homepage `og:` / `twitter:` title: `BREAKING: Kytheros passes Krillion in US`. Description: `Can you beat today’s 6 number questions?`. Image: `https://kytheros.app/og-breaking-1.png` (width/height 1200×630). The previous `/og.png` file is still served.
- Share links: `/s/<code>` is a 302 to `/?ref=share&s=<code>` (unknown codes 302 to `/`). `?s=` is the homepage, so crawlers get these same tags after the redirect. No worker change to `redirectShare`.
- Commit `99b0a35` (`index.html` + `public/og-breaking-1.png` only). Built and deployed from a clean worktree of HEAD (`/tmp/ky-og-breaking`) so uncommitted marketing/*.png, shots/anim/*.png, and uncommitted Day 23 bank edits were not included. Guarded session on `f51f158e`. Client JS/CSS unchanged (`index-BnbBKEXt.js` / `index-D_Jq6wc6.css`). Worker bank unchanged from already-live `02b952b`. Scoring unchanged. No D1 changes. 2 asset buckets.
- Live `fe335e76-d018-4ed7-a739-e0d69668e33e` (deployment `9af0572d-944f-4135-af1e-234275cfed7d`, 16:12:22Z = 9:12 AM MT / 8:12 AM PT). Rollback `f51f158e-14eb-4fac-8c9f-d5336a7dffbf` (Day 17 Q1 turkey-pardon).
- Tests (local wrangler `:8787`, DAY=16, fresh local D1): `tests/e2e.mjs` ALL PASSED, `tests/share.mjs` share API checks passed. No production score/share rows were written.
- Live verified: `/api/health` ok; homepage and `/s/ZZZZZZ` (302 then homepage; unknown code, so no share_clicks row) and `/?s=ZZZZZZ` with `facebookexternalhit` and `Twitterbot` UAs all show the new og/twitter tags; `/og-breaking-1.png` 200 `image/png` (bytes match the shipped file); page `<title>` and pre-js H1 unchanged; Day 16 `/api/puzzle` public question fields match the committed bank (already live); Day 17 is not served by `/api/puzzle` until midnight PT, but `worker/questions.json` in the build matches already-live `02b952b`. IndexNow pinged for `/` (api.indexnow.org 200, bing.com/indexnow 200).
- Visitor rows from `/api/health` curls may exist and were left in place (same caveat as earlier deploys: no player link, mixed with real visitors; `visitors` is not used by /players).

## Review page v2 + reflow (committed f3a15dd/4957e07; deployed 2026-11-25 4:12 PM MT via wrangler)
- (Superseded 2026-12-12: `reflow-bank.mjs` now treats all six slots the same; no slot is pinned. The Q1 wording below is history.)
- `/review?key=<SOURCES_KEY>` (key is in `wrangler.jsonc` `vars`; never print it) now lists Days `today+2` through the end of the bank in day order (tomorrow excluded: its answer animations may exist), then queued Dash drafts. Approve/Reject buttons (API values still `yes`/`no`), typed/dictated reason textarea on Reject, filters All / Unreviewed / Approved / Rejected, per-day reject counts. A vote follows its exact question+answer text, so an approved question moved by the reflow keeps its Approve.
- `scripts/reflow-bank.mjs` (dry run by default; `--apply` backs up to `.deploy/questions.src.before-reflow-<ts>.mjs`, rewrites the source, rebuilds, records votes): removes Rejected from Days >= max(18, today+2), shifts the rest up in order, Q1 slots stay fixed, blanks at the back (`--fill file.json` fills them; `--allow-gaps` writes blanks, and `build-data.mjs` then refuses to build). Never touches earlier days (checked in code).
- `scripts/rejection-stats.mjs` = reject rate per review batch (votes of one MT day); `taste-rules.md` = distilled rules + rejection log; `review-batches/` = saved votes. Worker change is `worker/review.js` only; assets unchanged.
- Deploy from a clean worktree of HEAD (main tree has an uncommitted Day 23 bank edit that is not live).
- **Deployed:** live `3ad3cc6d-f652-4c1e-b457-2dfeedfbc89e` (via `wrangler deploy` from clean worktree `/tmp/ky-review` of `4957e07`); rollback `fe335e76-d018-4ed7-a739-e0d69668e33e` (Day 17 Q1 turkey-pardon / OG card, the version live before). No D1 migration needed (`question_reviews` already exists). Bank unchanged from HEAD (uncommitted Day 23 edit excluded). Live checks: `/api/health` ok (30 days); `/review` 404 without or with a wrong key, 200 with the key; `/api/review` 404 without the key, lists Days 18-30 (78 questions, no Day 17), 14 existing votes kept; a test vote on 19.4 saved and read back, then removed with D1 `DELETE FROM question_reviews WHERE qid='19.4'`; today's `/api/puzzle?day=16` serves 6 questions with no answers; Day 17 still closed; homepage client unchanged (`index-BnbBKEXt.js`); www 301 and old host 301 intact.

## Review round 2: unvoted = rejected, 38 fills (2026-11-25 evening)
- (Superseded 2026-12-12: Q1 is no longer pinned or overwritten; all six slots reflow the same. The Q1 wording below is history.)
- Logan closed the batch: anything on the page with no vote counts as a reject. `node scripts/reflow-bank.mjs --unvoted-reject [--fill f.json] [--apply]` implements it: unvoted non-Q1 questions are cut like rejects and logged as `UNVOTED` in `taste-log.md` (counted in `rejection-stats.mjs` as "rate incl. unvoted", NOT used as taste signals); unvoted Q1 stand-ins are flagged and stay pinned (Game bot overwrites Q1). Result: 37 voted rejects + 26 unvoted cut, 29 approved kept, 38 fills (36 pool + 2 Q1 slots, Days 23-30). `review-batches/fill-2026-11-25b.json` holds the fills, `.mkfill-2026-11-25b.py.txt` the generator.
- Fills passed `scripts/check-candidates.mjs` and the written gate against `taste-rules.md` (rewritten: scaled units must read naturally, no jargon, explain unfamiliar names). `verify-questions.mjs` ran on Days 23-30; sources that block scripts use `manual:` notes with what was read.
- **Deployed:** live `e4e89697-0a5c-49b6-80a2-908baba2aace` (`wrangler deploy` from clean worktree of `0bc7e1c`); rollback `6fcd50a6-b745-49d7-bd47-9a25acf31ff8` (review v3 + first reflow, c030aa8). No migration. Live checks: `/api/health` ok (30 days); `/review` 200 with key, 404 without/wrong key; `/api/review` 404 without key, 78 questions Days 18-30 (6 per day, no Day 17), 33 votes carried over; `/api/puzzle?day=16` 6 questions, no answers; Day 17/18 closed; daily-sets/2026-11-26.json byte-identical after regeneration; `tests/e2e.mjs` DAY=16 ALL PASSED.
- Review page: year answers (no unit, 1000-2100) no longer print a thousands comma. The game's own `fmt` (src/core.js) still does; that is a results-screen change left for Game bot / Logan.

## Review round 3: quality push, too-easy fills replaced (2026-11-25 evening)
- Logan: quality must go up; fills were too easy ("US flag stars: so easy"), ideal is the Chuck Taylor laces question. New rule 3 in `taste-rules.md`: "Too easy = most adults know it or can count it instantly; reject."
- Cut 16 easy/niche fills and 3 weak Q1 stand-ins (Connect 4, penalty spot, Golden Gate span); replaced with 19 estimable, picturable questions (`review-batches/fill-2026-11-25c.json`, generator notes in `.mkfill-2026-11-25c.mjs.txt`). Seuss (Q1 on Day 28) kept. All pass `check-candidates.mjs` (2 warnings: Disney/Eiffel names appear in current-events-log.md from older stories), each has two sources, `verify-questions.mjs` Days 23-30 OK or `manual:` notes.
- Stars (QB-4) were already live from review v3 (c030aa8): Reject or 1-5 stars + optional comment, D1 `question_reviews.stars` (migration 0014), stars = vote 'yes'. None cast yet.

## Review round 4: harp strings cut, Tootsie Pop fill (2026-11-25, 8:15 PM MT)
- New feedback: REJECT 26.6 pedal harp strings (no reason; niche instrument); 5 stars for peanuts per jar, shower gallons, Seuss 50-word bet. Batch 2026-11-25 reject rate 40.9% (38/93 voted). `taste-rules.md` rewritten (754 words): niche instruments/specialist gear out; everyday-object quantities and quirky-story hooks are the 5-star patterns.
- `reflow-bank.mjs --votes /tmp/kyth-review.json --fill review-batches/fill-2026-11-25d.json --apply`: 26.6 cut, Q2-Q6 of Days 26-30 shifted (20 moved), Q1s pinned, Days 1-17 byte-identical (checked). Fill 30.6: Purdue licking machine, Tootsie Pop, 364 licks (tootsie.com/scientific-studies + clickorlando 2023). Gate: candidates in `review-batches/fill-2026-11-25d-candidates.json` (Slinky 80 ft wire = borderline arbitrary feet, not used; Hershey's Kisses 70 million/day = FAIL, source says "more than"). `verify-questions.mjs 30`: 6 OK/manual.
- **Deployed** via wrangler fallback (connector signed out) from clean worktree of `d50cfde`: live `5777fc19-8054-45ff-b9df-593a12335762`; rollback `4c3eae52-0c55-4ca9-a94c-5debcb0be959`. Assets unchanged. `/api/health` ok (30 days); day 16 6 questions, no answers; day 17 closed; `/review` 404 without key; `/api/review` has Tootsie, no harp; `tests/e2e.mjs` DAY=16 ALL PASSED; `migrate-local` LIVE ALL PASS; test rows deleted (2 scores, 3 clicks). No daily-sets exist for Days 26-30, none rewritten.

## Fallback: deploy with wrangler OAuth when the Cloudflare connector is signed out
- The box has wrangler logged in via OAuth (`wrangler whoami`). Install somewhere writable (`mkdir /tmp/wr && cd /tmp/wr && npm i wrangler`), make a clean worktree of the commit (`git worktree add --detach /tmp/ky-x <sha>`), `npm ci && npm run build` in it, `mkdir -p node_modules/.cache` (wrangler needs a writable cache dir), then run `/tmp/wr/node_modules/.bin/wrangler deploy` from the worktree. `wrangler.jsonc` already carries the same name, assets, D1 bindings, send_email and `SOURCES_KEY` var as production (custom domains and secrets are untouched); compare with `wrangler versions view <live-id> --name kytheros` first.
- Rollback: `wrangler rollback <version-id> --name kytheros`. List versions with `wrangler deployments list --name kytheros`. D1: `wrangler d1 execute kytheros --remote --command "..."` and `wrangler d1 migrations apply kytheros --remote`.
- Steps 1-3 of "Redeploy" (guarded session, upload-assets, put) are replaced by the single `wrangler deploy`; steps 4-5 (verify, cleanup) still apply. Never print the output of anything that shows `SOURCES_KEY`.

## Mid-day swap: Macy's parade Q1 moved to Day 17 (2026-11-26, 9:11 AM MT)
- Logan asked to switch this morning's Day 18 current-events Q1 into today's first question.
- Commit `d707e6e` (`scripts/questions.src.mjs`, `worker/questions.json`, `daily-sets/2026-11-26.json`, `daily-sets/2026-11-27.json` only). Built and deployed from a clean worktree of HEAD (`/tmp/ky-d17parade`) so uncommitted marketing/*.png, shots/anim/*.png, and uncommitted n26/n27 animation files were not included. Wrangler OAuth fallback (Cloudflare connector signed out). Live version checked first: `15aed6c3` was still current.
- **Deployed:** live `37cd59a3-2114-4f5d-97f9-77260ba422e6` (`wrangler deploy` from `/tmp/ky-d17parade` of `d707e6e`, 16:11:08Z = 9:11 AM MT / 8:11 AM PT); rollback `15aed6c3-caab-4848-a9a6-b6e19d85e05f` (Day 18 parade Q1). Client unchanged (`index-BnbBKEXt.js` / `index-D_Jq6wc6.css`). No new asset buckets. Scoring unchanged. No D1 changes.
- Day 17 Q1 is now the parade wind-limit question (23 mph). Day 18 restored to Breaking Bad Q1 + Supreme Court Q2 (placeholder; Question Bot should swap Day 18 Q1 tonight).
- Live checks: `/api/health` ok (30 days); `/api/puzzle?day=17` parade Q1, no answers; day 18 closed; www 301 and old host 301 intact; `tests/e2e.mjs` DAY=17 ALL PASSED; `migrate-local` LIVE ALL PASS; test rows deleted (2 scores, 3 clicks, 2 shares).

## Day 17 answer animations, emergency build (2026-11-26, 9:20-10:15 AM MT)
- Cause of the gap: the Nov 25 9:11 AM build run launched six workers for Day 17, but only `n26-bluewhale.js` and `n26-fahrenheit.js` were produced (both uncommitted, never registered). The box was restored/replaced around 11:24 AM Nov 25 (all builds/ and approved/ files carry 11:24-11:27 mtimes; node_modules was missing in /workspace/kytheros this morning), the workers died, and the integrate/deploy step never ran. `builds/2026-11-26.started` survived, so the daily build routine kept skipping Day 17.
- Deploys (wrangler OAuth, clean worktrees): `04302647` (6e763c9: bluewhale + fahrenheit) -> `6ca2b332` (849ddc0: parade) -> another agent's `489932c6` (9948be9: tarotspread) -> `0902a351-1466-4d58-b40b-34aa2c220bf6` (7870d9a: leningrad + everest). Rollback for the last: `489932c6-1cd7-4e36-81cc-cc46ba6fc18d`.
- Live checks: /api/health ok; LIVE anim.mjs QUICK for Q1-Q6 all ok (Everest's count check only trips on the "5,840" thousands separator).
- Follow-up: `98339ea` (Leningrad: St Isaac's moved clear of the Daily Dash sign, barrage balloon off the dome) deployed as **live `0663e54f-8380-49da-a7be-2c8cecdc2b25`**, rollback `0902a351-1466-4d58-b40b-34aa2c220bf6`. LIVE anim.mjs Q1 + Q4 all ok after it.

## Day 18 answer animations integrated (2026-11-26, ~10:25 AM MT)
- Commit `0e48255` registers breakingbad(0) supremecourt(1) germany(2) mandela(3) whitehouse(4) hollywood(5) for date 2026-11-27 (scene files + registry only). Deployed from clean worktree `/tmp/ky-d18` with a `.deploy-lock` (removed after). **Live `26af0b9e-b0f4-4d42-9890-589ce2fbc799`**, rollback `0663e54f-8380-49da-a7be-2c8cecdc2b25`.
- Verified: local tests/anim.mjs QUICK for all six (all ok; supremecourt/germany flaked on first run under load, ok on rerun), live bundle `index-GEKf2wXF.js` contains all six registry lines and the six chunks return 200; Day 18 still closed (`/api/puzzle?day=18` not open). Day 17 live check after deploy ok. `builds/2026-11-27.started` left in place.
- Caveat: Day 18 Q1 (Breaking Bad) is a placeholder; if Question Bot replaces it, Q1 needs a new scene (registry matches on question text, so a swapped question simply gets the default stack).

## 2026-11-26 Day 18 Q1 Mario + Q2 baseball anims
- Commit `85df97d`: new `n27-mario.js` (index 0, /Super Mario Bros/i, max 5000) and `n27-baseball.js` (index 1, /red stitches.*baseball/i, max 1000); removed the stale breakingbad/supremecourt registry lines. Scene files + registry only.
- Deployed from clean worktree `/tmp/ky-n27b` with `.deploy-lock` (removed after). **Live `9937a9fc-802d-4928-9750-9a6f8eb3c31f`**, rollback `c9b28f9e-f09f-4d2a-bee0-044bbfb96fb9`.
- Verified: local tests/anim.mjs QUICK Q1 (4.27 s) and Q2 (4.09 s) all ok; live `/api/health` ok; live bundle `index-BnOzIb_F.js` has all six n27 chunks (200 each), no breakingbad/supremecourt. Registry regexes match all six questions in worker/questions.json[17] and daily-sets/2026-11-27.json. Live anim.mjs can't exercise Day 18 until it opens (`/api/puzzle?day=18` closed), so it only reports "chunks fetched: none".

## 2026-11-26 Day 18 Q1 Avengers: Doomsday anim
- Commit `8e496cb`: new `n27-avengers.js` (index 0, /Avengers: Doomsday trailer/i, max 5000) replacing the n27-mario registration (scene file + registry only; n27-mario.js left in the tree, unregistered so it doesn't ship).
- Deployed from clean worktree `/tmp/ky-n27c` with `.deploy-lock` (removed after). **Live `10b973d2-9c83-4d2b-9558-e7d6b9fb861d`**, rollback `86cead88-ab5f-4556-9418-352cc1f5f3ed`.
- Verified: local tests/anim.mjs QUICK Q1 all ok (4.17 s); live `/api/health` ok; live bundle `index-CjLiI5_h.js` has n27-avengers + the five other n27 chunks (200 each), no n27-mario. Registry patterns match all six Day 18 questions in worker/questions.json[17] and daily-sets/2026-11-27.json. Day 18 still closed live.

## Review round 5: Shakespeare sonnets + Wright-to-Moon years cut (2026-11-26, 8:03 PM MT)
- New feedback (batch 2026-11-26: 2 rejects / 11 voted = 18.2%, down from 40.4%): REJECT 22.3 sonnets in Shakespeare's 1609 collection (niche collection/edition), REJECT 24.4 Wright flight -> Moon landing years ("too many how many years between"); stars: Eras Tour 4, Benz->Gagarin years 2, Salvator Mundi 3, maple leaf 3, Super Bowl ad 4, Disneyland->WDW years 3 ("don't make a bunch of these"), heart blood 4, strawberry seeds 3, Rocky steps 5, shower gallons 5. `taste-rules.md` rewritten (892 words): no new years-between questions, no niche-edition scoping, movie-tie-in-to-real-thing / everyday estimates / mainstream-event hard numbers are the sweet spots.
- `reflow-bank.mjs --fill review-batches/fill-2026-11-26.json --apply`: Days 22-30 Q2-Q6 shifted (42 moved), Q1s pinned, Days 1-21 unchanged. Fills: 30.5 von Trapp children 10 (Wikipedia Georg_von_Trapp + archives.gov Prologue 2005), 30.6 trash per American per day to the nearest pound 5 (EPA Facts & Figures 2018: 4.9 lb; Environment America 2021). Gate: check-candidates 0 fails (1 WARN: "Sound/Music/Georg" words in current-events-log, unrelated stories); `verify-questions.mjs 30` 6 OK/manual.
- Flagged, not cut (unvoted): remaining years-between questions 26.1 (Q1 stand-in Eiffel->Golden Gate), 27.6 (Declaration->Statue of Liberty), 29.1 (Q1 stand-in Apple->iPhone), 30.3 (Titanic->Hindenburg); plus approved 20.1 and 23.5. Also unvoted year-guess 21.3 Magna Carta 1215 (breaks the no-year-guess rule).
- **Deployed** via wrangler fallback (connector not available) from clean worktree of `930693f` with `.deploy-lock`: live `ace7b19e-b71d-40a6-b6ad-3fcf7498017e`; rollback `761b4fc8-bb6c-4dde-b762-4913d6f3d83f`. `/api/health` ok (30 days); `/api/review` has 30.5/30.6, no sonnets/Wright-to-Moon; day 17 6 questions, no answers; day 18 closed. Not included: another agent's Day 18 Q3/Q5 text commits `1a8ae8c`/`9b39b2e` (made after 930693f). No daily-sets exist for Days 22-30; none rewritten.

## Day 18 REDO: Logan's six questions + six new answer animations (2026-11-26, ~6 PM-9:30 PM MT)
- Questions (scripts/questions.src.mjs Day 18 -> worker/questions.json + daily-sets/2026-11-27.json; `verify-questions.mjs 18` 6 verified):
  1 AI data centers >= $10B: 8 states (Epoch AI tracker) | 2 Chicago murders 2025: 416 (CPD) | 3 avg Black Friday spend: $338 (NRF, $337.86 Thanksgiving-Cyber Monday 2025) | 4 Connor Wood DWTS finale judges' total: 82/90 (Variety) | 5 JFK nonstop international destinations: 116 (Groundside, Jul 2025-Jun 2026) | 6 Holmes restitution: $452M (2022 sentencing).
  Wording per Logan: Q1 no "per Epoch AI" in the question (source in fact/src), Q3/Q5 exact simplified texts, Q4/Q6 simplified; every fact names its source, <= ~146 chars.
- Scenes (src/anim/n27-{datacenter,chicago,blackfriday,dwts,jfk,holmes}.js + n27-rig.js/n27-font.js/n27-dancer.js), registry dated 2026-11-27 indices 0-5 (regexes: /AI data center.*\$10 billion/, /murders.*Chicago in 2025/, /average American spend on Black Friday/, /Connor Wood.*Dancing with the Stars/, /international destinations.*JFK/, /Elizabeth Holmes/). Old n27 scenes (avengers, baseball, ...) unregistered.
- Adversarial review loop (builds/2026-11-27.review-feedback.md): all fixes applied; final fix round 8:40-9:20 PM MT (holmes FRAUD stamp/gavel/hold, datacenter real state signs + traffic + sparks, jfk tower/takeoffs/board, dwts separation + umbrella, blackfriday planted feet/moving shoppers/burst, chicago light column + layered skyline). Review videos now end on a 0.75 s hold of the final frame (the in-game fade hands off to the stack; the reviewer read the fade as "falling into the void").
- Deploys (box wrangler OAuth, clean /tmp worktrees, .deploy-lock; ship helper /workspace/d18redo/ship.sh): ... -> 02050fc2 (cde57d5 Q3/Q5/facts text) -> 981aaea5 (665c33f jfk rebuild) -> ca273492 (73517d1) -> d722a776 (fe441c8 holmes) -> 87d6bdff (10837e1 datacenter) -> 2de118cb (a0e741d jfk) -> 051d4b55 (85e7638 dwts) -> a6ea63e0 (285b3f3 blackfriday) -> 70ed5c74 (1dec926 chicago) -> d67ef498 (03db2ce holmes review-2 fixes: 3D stamper + FRAUD decal, cash clear of the Edison, wordmark) -> **live d903fdc5-e3b4-4a5c-911e-debfd7cfb803** (697e450 dwts review-2 fixes: umbrella off his head + unfurl, Catmull-Rom motion, hip sway), rollback d67ef498-60fc-432c-8194-b83e7043a006. Live bundle carries all six latest n27 chunks (dwts-DdTMgK4C, holmes-DfTop4xm, datacenter-DUTbJtDO, chicago-CFz-j70R, blackfriday-DHmDm7qg, jfk-C2CE-Dbh).
- WARNING for other deployers: /tmp/ky-lag (lag-fix worker) sits on cde57d5 with uncommitted edits; deploying from it would roll back every Day 18 scene fix after cde57d5. Rebase onto master (>= 697e450) before deploying.
- Checks: local tests/anim.mjs per ship all ok except load-flaky "anim length" (4.7-5.8 s under box load avg 6-9) and "count visible" (NaN) which ALLOWLEN ignores; live tests/anim.mjs QI 0-5: animation starts on all six, no console errors. Preview (token URL in /workspace/kytheros-preview-url.txt): no-store, noindex, same bundle; public /api/puzzle?day=18 still 400 (closed).
- Stills + review mp4s: /workspace/kytheros-anim-library/approved/2026-11-27-<slug>/{still.png,anim.mp4}.

### Day 18 redo, late fixes (2026-11-26 evening MT)
- 2e0e8bf Q1 datacenter (Logan's exception for this scene only): every guess shows one data center (cars, generators, smoke) held on one view while the counter runs to the guess. Also singular unit support (a scene can export UNIT1, so the counter reads '1 STATE'), a coarse ground (create ~550 ms) and D 3.4. Deployed as 15705fa3-e8d7-4a5a-a775-902034f5828a (rollback d903fdc5).
- 38d1e06 dwts D 3.55 -> 3.45. Deployed as 7f30a829-22b3-46cf-8529-de5211677016 (rollback 15705fa3).
- The archive worker then deployed master 8b98ca6 (includes both) as eb029720-4234-4f21-840d-30f884273040, bundle index-TmNrhkpk.js.
- Length: each scene's timeline is D + 0.25 s hold = 3.6–3.7 s. With the lag-fix pre-build, setup time in play is ~0. The extra time seen on the box (4.1–5.1 s) is swiftshader frame latency under load 10–13, ~0.7–1.5 s per frame. The Q6 test time also includes the game-over flash.

## Early rollover Nov 27: Day 18 opened at 9:40 PM MT Nov 26 (04:40Z) (deployed 2026-11-26 9:40 PM MT)
- Commit `d27bdce`. Live `6db231aa-f15d-4a63-987e-254747c1345d`; rollback `eb029720-4234-4f21-840d-30f884273040` (archive copy line, 8b98ca6). Built from clean worktree /tmp/ky-early18.
- `EARLY_ROLLOVER['2026-11-27'] = 04:40Z`: puzzleNumber/ptYmd/nextRollover/uid+players ptDate treat 04:40Z-08:00Z as Nov 27 (#18). Nov 28 (#19) rolls at midnight PT (08:00Z Nov 28) as usual; entry inert afterwards. Day 17 frozen at 04:40Z (all 486 day-17 scores were before it).
- Client header date now comes from dateForPuzzle(DAY) (UTC formatting), not the device date (it showed "Nov 26" in MT during the window).
- Verified live: /api/puzzle?day=18 ok, day=17 400; e2e DAY=18 ALL PASSED (rows deleted); anim QI=0 datacenter starts, 4.07 s, no console errors; archive days list starts at 17; /players has 2026-11-27; preview now shows #19.

## Day 18 anims never skip (2026-11-26 ~11:30 PM MT)
- Commit `b789417` (src/anim index.js, inline.js, n27-{blackfriday,chicago,datacenter,dwts,holmes,jfk}.js only). Built from clean worktree `/tmp/ky-nolimit` with `.deploy-lock` (removed after). **Live `560424db-d9bf-4968-ae7a-3eeee01413e9`**, rollback `5af6c5fb-b551-41c5-b901-d30fb86d4fe4` (archive pending line, 6ac69c9). Includes d27bdce (early open) and the archive.
- The six Day 18 scenes have no `max` in the registry: they play for ANY guess 0..999,999,999,999,999 (the input allows 15 digits). The scenes no longer clamp `to` (MAXN removed), the counter counts to the real guess; their object counts were already capped inside each scene (min(to, N)). Blackfriday's register screen text now shrinks to fit.
- `inline.js` supports an optional per-scene `cap` (build `min(guess, cap)`, counter mapped onto the real guess); unused so far. OLD scenes (Days 12-17) keep their `max` skip unchanged: several build one object per unit and freeze above their max (isner, gold, kfc, dogteeth, egghatch, rugby, trumpet, tarotspread, sherman, shuttle, disneyoscars, wadlow). Giving them a `cap` was tested (passes) but not shipped.
- Tested (mobile + desktop, swiftshader): guesses 0, 1, answer, 10x, old max+1, 999,999,999, 999,999,999,999,999: all six play, last count = the real guess, no console errors, counter fits (font shrinks to the 0.3 floor on a phone for 15 digits).

## Finish screen: drop Daily Dash card; unlock line 1.75x (deployed 2026-11-26 11:39 PM MT)
- Commit `11d041c` (`src/main.js`, `src/archive.css`, `src/archive-ui.js`, plus the three tests that expected the finish-screen card). Built from a clean worktree of HEAD (`/tmp/ky-nodash`) with `.deploy-lock` so uncommitted marketing/shot files were not included. **Live `5f66720c-b53f-4030-9aa5-90ea819a0dac`** (deployment created 06:39:52Z = 11:39 PM MT); rollback `560424db-d9bf-4968-ae7a-3eeee01413e9` (Day 18 anims never skip, b789417). Client `index-BVlshX7F.js` / `index-CngAJu1y.css`. Scoring unchanged. No D1 schema changes. Guarded by waiting for the any-guess lock, then wrangler deploy from the clean worktree. 3 asset buckets (`index.html` + JS + CSS).
- The yellow DAILY DASH / SIGN ME UP card under "Next tower in" is gone from the end-of-game finish screen (no leftover gap). Dash backend, /d/ links, SMS, the gold stage sign, the enroll dialog, and the compact promo on /dash results are unchanged.
- Unlock line and pending copy are 1.75x (15px → 26.25px, live font-a 18px → 31.5px) with `text-wrap: balance`. The pending ellipsis stays with the last word (`.unlockdots`). Verified wrap: 390px phone locked 2 lines / pending 3 lines; desktop both 2 lines; no overflow.
- Verified live: `/api/health` ok (30 days); `/api/puzzle?day=18` 200, day=17 400; homepage serves the new JS/CSS; typography + no-card checks on 390px and desktop; `DAY=18 BASE=https://kytheros.app` e2e ALL PASSED (mobile + desktop: scoring, ranking, curve, share, countdown, unlock line, no page errors). Test rows deleted (2 e2etest scores, 2 shares TSVS24/2MQ7GN, 2 share_presses, 1 e2etest click, matching visitors/visitor_players).

## Day 19 Q1: Nike swoosh ($35) replaces Musk SpaceX shares (deployed 2026-11-27 9:40 AM MT)
- Commit `59b79af` (questions + daily-sets/2026-11-28.json + taste-rules/taste-log + current-events-log). Follow-up notes commit after this deploy. Built and deployed from a clean worktree of `59b79af` (`/tmp/ky-d19-nike`) with `.deploy-lock` so uncommitted marketing/shot files and Game bot's in-progress `src/anim/index.js` Day 19 registry lines (`n28-muskshares`, `n28-achertz`) were not included. **Live `5654979c-6048-42ee-ac76-f4b35f5ceeb2`** (deployment `58b857e2-9781-45d7-afa5-e738ec9cd6ed`, created 16:40:20Z = 9:40 AM MT); rollback `11db5534-648d-4e36-9d42-fcb9d0c82005` (Musk SpaceX shares Q1). Client unchanged (`index-BVlshX7F.js` / `index-CngAJu1y.css`); 0 new asset files. Scoring/CSS/results screen unchanged. No D1 changes. Includes all already-committed Day 18 animation work and Logan's Day 18 question edits.
- Day 19 lineup: Q1 Nike swoosh $35; Q2 Eras Tour 149 shows; Q3 US AC 60 Hz; Q4 Declaration 56 signers; Q5 Greek alphabet 24 letters; Q6 hummingbird 1260 bpm. Musk SpaceX-shares question removed entirely. Q2–Q6 unchanged.
- Verified live: `/api/health` ok (30 days); `/api/puzzle?day=18` identical to pre-deploy snapshot; day=19 not open (open: 18-18); homepage serves the same JS/CSS.

## Day 19 Q6 hummingbird anim (deployed 2026-11-27 ~10:05 AM MT)
- Commits `82221d7` (scene + registry: id hummingbird, date 2026-11-28, index 5, /hummingbird.s heart/i, no max) + `7399081` (final pass: framing per stage aspect, fanned tail, ECG tuning). Built from clean worktree `/tmp/ky-n28hb` with `.deploy-lock` (removed after), wrangler OAuth. **Live `dab015ce-6b1b-4474-b995-a4b032228601`**, rollback `c7e483b6-81f1-400e-8695-e6ca6402e782`.
- Scene: ruby-throated hummingbird flies L->R through a night garden; its glowing chest heart draws an ECG trace (spikes evenly spaced; beat count from the guess only, max 16/12 lite), hovers and sips a scarlet trumpet flower as the count lands. Unit BPM. D 3.45.
- Verified: local tests/anim.mjs QUICK+BADGES (only the known load flakes: count-visible NaN, anim length 4.9-5.5 s at load avg ~65, thousands-comma count parse; one check-badge sample miss this run, passed in the earlier run); live /api/health ok, bundle index-D_ZiVoJg.js has n28-hummingbird-B_A1w87f.js (200), day 19 still closed (400).

## Day 19 Q2 Eras Tour anim (2026-11-27 ~10:12 AM MT)
- Commit `1457c42` (`src/anim/n28-erastour.js`, `src/anim/models-n28-erastour.js`, one SCENES line: index 1, /shows were in Taylor Swift.s Eras Tour/i, no max). Built from clean worktree `/tmp/ky-n28-eras-ship` with `.deploy-lock` (removed after), box wrangler OAuth. **Live `ef51f302-1efe-493f-9f81-6eb1312659ef`**, rollback `bf23cbb4-ff16-4114-afaa-ff88822ee092`. Bundle `index-C11anRBS.js` carries all four n28 chunks so far (achertz, erastour, greekletters, hummingbird), 200 each.
- Checks: local tests/anim.mjs (full + QUICK on the clean build): starts, count 0 -> guess, check/x/star/none badges right, stage restored, no console errors; only the load-flaky "anim length"/"count visible" checks failed (box load avg 30-60). Deterministic full-turn recording: 3.70 s. Live: /api/health ok, day=18 200, day=19 still 400 (closed).
- Library: /workspace/kytheros-anim-library/approved/2026-11-28-erastour/.

## Day 19 Q5 Greek alphabet anim (2026-11-27, 10:13 AM MT)
- Commit `0adadc2`: `n28-greekletters.js` + `models-n28-greekletters.js` + one registry line (date 2026-11-28, index 4, /letters.*Greek alphabet/i, no max). Floodlit Parthenon; one gilded Greek capital per count lands on a Greek-key stylobate; pull-back reveal; build cap 20 letters (never reaches the end of the alphabet), counter runs to the real guess.
- Deployed master `1457c42` from clean worktree `/tmp/ky-n28gl-ship` with `.deploy-lock`: **live `cc9241c9-851a-4258-b0b2-3eb2b6049dfb`**, rollback `ef51f302-1efe-493f-9f81-6eb1312659ef` (erastour). Bundle `index-C11anRBS.js`, chunk `n28-greekletters-DrXwModR.js` 200. `/api/health` ok; day 19 still closed (400). Local preview tests/anim.mjs QI=4: all ok (4.44 s under load).

## Day 19 Q3 Europe 50 Hz + Q4 shower from Day 27 (deployed 2026-11-27 10:20 AM MT)
- Commit `69c0bb0` (questions, daily-sets/2026-11-28.json, taste-log one-off line, current-events-log). Follow-up notes commit after this deploy. Built and deployed from a clean worktree of `69c0bb0` (`/tmp/ky-d19-euq4`) with `.deploy-lock` so uncommitted marketing/shot files were not included. **Live `dce03891-cc54-45c6-866f-b7b792865b6d`** (deployment `1ca638d7-b4aa-4691-93ac-af3ba248676e`, created 17:20:25Z = 10:20 AM MT); rollback `cc9241c9-851a-4258-b0b2-3eb2b6049dfb` (Day 19 Q5 Greek letters). Client unchanged (`index-C11anRBS.js` / `index-CngAJu1y.css`); 0 new asset files. Scoring/CSS/results screen unchanged. No D1 changes. Includes committed Day 19 anims (achertz, erastour, greekletters, hummingbird) and Day 18 work.
- Day 19 Q3 is now Europe 50 Hz (phrase "frequency of household AC electricity" kept for n28-achertz). Q4 is the 5★ shower question (17 gallons) moved from Day 27 Q2; Declaration signers removed as a one-off (no new taste rule). Day 27 Q2 backfilled with Hercules' 12 labors. Day 18 and Day 19 Q1/Q2/Q5/Q6 unchanged.
- Verified live: `/api/health` ok (30 days); `/api/puzzle?day=18` identical to pre-deploy snapshot; day=19 not open (open: 18-18); homepage serves the same JS/CSS.

## Day 19 Q1 Nike swoosh anim (deployed 2026-11-27 10:30 AM MT)
- Commit `4c542d3` (`src/anim/n28-nikeswoosh.js` + one SCENES line: id nikeswoosh, date 2026-11-28, index 0, /Nike pay for its swoosh/i, from 0, no max). The stale uncommitted `n28-muskshares` registry line (Musk SpaceX-shares Q1, never committed or shipped, no scene file) was removed from the main tree.
- Built from clean worktree `/tmp/ky-n28nike-ship` of master `c335ff3` (includes the achertz Europe commits already on master) with `.deploy-lock` (removed after), box wrangler OAuth. **Live `3365fa57-2f0a-4816-8aa4-cfe7a97e760d`**, rollback `a5e3541f-bc18-4eff-bbbf-5ef107ecbae7`. Bundle `index-B19ofazm.js` has all six n28 chunks (nikeswoosh `n28-nikeswoosh-DfuaG4D3.js`, 16 KB), 200 each; no muskshares.
- Scene: 1971 drafting table; a marker inks the swoosh over its pencil outline as the price climbs; one dollar bill per tick swooshes onto the cash pile (strapped bundles above $60, build capped 40/28 lite, flights 18/12); white trainer with red swoosh. Count shows `$<guess>` (FORMAT, UNIT ''). D 3.4.
- Checks: local preview tests/anim.mjs QI=0 QUICK BADGES FMT=usd: starts, $0 -> guess, check/x/star badges right, stage restored, no console errors; one load-flaky "anim length" (5.45 s at load avg ~10-65). Deterministic full-turn recording 3.67 s. Live: /api/health ok, day=18 200, day=19 still 400 (closed).
- Library: /workspace/kytheros-anim-library/approved/2026-11-28-nikeswoosh/.

## Day 19 Q4 shower water anim (deployed 2026-11-27 ~10:58 AM MT)
- Commit `37ef463` (`src/anim/n28-showerwater.js`, `src/anim/models-n28-showerwater.js`, one SCENES line: id showerwater, date 2026-11-28, index 3, /water does an average shower use/i, no max). Built from clean worktree `/tmp/ky-n28shower-ship` of master with `.deploy-lock` (removed after), box wrangler OAuth. **Live `b04ae790-f422-43bb-8ea8-7046a2775571`**, rollback `3365fa57-2f0a-4816-8aa4-cfe7a97e760d` (Nike Q1 anim). Bundle `index-DMFxm75p.js` carries all six n28 chunks (achertz, erastour, greekletters, hummingbird, nikeswoosh, showerwater), 200 each.
- Scene: tiled night shower; a chrome rain head rides the rod L->R filling a row of "1 GAL" jugs, cap pops on each as the count ticks; build cap 12 jugs, past that the last jug overflows and the floor floods (log of guess); counter runs to the real guess. No Declaration-signers scene existed on master or in the main tree, so nothing to remove; index 3 maps only to showerwater.
- Verified: /api/health ok, day=18 200, day=19 still 400 (closed). Library: /workspace/kytheros-anim-library/approved/2026-11-28-showerwater/.

## Day 19 Q1 Nike swoosh anim v2 (deployed 2026-11-27 10:59 AM MT)
- Commit `ed63112` (`src/anim/n28-nikeswoosh.js` only): cleaner redo after Logan's "swoosh looks bad and ai". Own smooth vector check-mark path, extruded, flat solid ink, crisp left-to-right reveal; same path for the trainer's red swoosh; removed pencil outline, gleam, lamp model, pencil cup, 1971 text, wood noise.
- Built from clean worktree `/tmp/ky-n28nike-ship` of master `ed63112` with `.deploy-lock` (removed after), box wrangler OAuth. **Live `622eab74-6f4f-45d4-887f-6eb1209e3e2e`**, rollback `b04ae790-f422-43bb-8ea8-7046a2775571`. Bundle `index-DTjh19qh.js` has all six n28 chunks (achertz, erastour, greekletters, hummingbird, nikeswoosh, showerwater), 200 each; no muskshares. /api/health ok; day 18 200, day 19 400 (closed).
- Library: /workspace/kytheros-anim-library/approved/2026-11-28-nikeswoosh/ (v1 in v1/).

## Cross-promo Made Of -> Paxle (deployed 2026-11-27 ~12:00 PM MT)
- Logan: Made Of is no longer maintained; madeof.kytheros.app now serves Paxle (separate `paxle` worker, repo /workspace/paxle). Kytheros links now point to `https://paxle.kytheros.app/?utm_source=kytheros` with Logan's copy "Also try Paxle" / "Region guessing game": footer promo card (`src/main.js`, same `promo-madeof` classes, no CSS change), About dialog sentence, and the /about page card (`worker/seo.js`). `worker/players.js` still reads the made-of D1 for the /players page (unchanged).
- Commit `54511d7` (src/main.js + worker/seo.js only). Built from clean worktree `/tmp/ky-paxle-xlink` with `.deploy-lock` (removed after). **Live `bd211be5-6a9a-412b-b4b8-3ea21bf890f9`**, rollback `622eab74-6f4f-45d4-887f-6eb1209e3e2e` (Day 19 Q1 Nike v2). Bundle `index-Db8wJw2D.js`.
- Note: with the longer copy the footer card wraps to 4 lines at 390 px (5 at 360 px); a small font/nowrap tweak would tighten it if Logan wants.

## /players: Paxle replaces Made Of (deployed 2026-11-27 ~12:20 PM MT)
- Commit `4e1050d` (`worker/players.js`, `wrangler.jsonc`, `tests/players.mjs`, `tests/week-sources.mjs`). `wrangler.jsonc`: `MADEOF_DB` binding replaced by **`PAXLE_DB` -> D1 `paxle` (263321db-74aa-4736-9cab-a7a453d0c609)**, read-only use (SELECTs only; no keys involved). Made Of D1 is no longer read anywhere by Kytheros.
- Page: Paxle total card, Paxle series on "Players per day" and "Share-link plays", Referrals table column Kytheros|Paxle|Total (paxle row n/a for Paxle), then a Paxle section after Day-1 return: visitors new vs returning (new = `visitors.first_day`; returning = `visit_days` (from 2026-11-27 ~12:10 PM MT) or uids seen today), finishers new vs returning by uid, a Today/All time table (visitors, new visitors, finishers, share links made, unique share-link clicks, share-link plays, archive unlocks, uids that also finished Kytheros), finishers by area today. `/api/players` gains a `paxle` object (aggregates only).
- Paxle side (repo /workspace/paxle, commit f60cafd1, version `261268e6`): `visit_days` table + Kytheros-identical first-touch attribution; uid cookie is the same `uid` with `Domain=kytheros.app`.
- Built from clean worktree `/tmp/ky-paxle-stats` with `.deploy-lock` (removed after), box wrangler OAuth. **Live `f9bd7daf-8d48-4157-8040-30d09b386fb0`**, rollback `bd211be5-6a9a-412b-b4b8-3ea21bf890f9` (Paxle cross-promo; rolling back restores the old MADEOF_DB page). `tests/players.mjs` live: all ok. Client JS unchanged.

## GitHub + master -> main + SOURCES_KEY secret (2026-11-27 ~1:40 PM MT)
- Pushed to https://github.com/noopys/kytheros `main` as one fresh squashed commit `36fc4f4` (old local history = branch `master-history`, not pushed:
  it contained SOURCES_KEY). Untracked from git (files stay on disk, now gitignored): `marketing/`, `shots/`, 4 old `.deploy/*.js` data-fix scripts (phone numbers).
- SOURCES_KEY moved from a wrangler.jsonc plain_text var to a Worker secret (same value, so dash/sources links and hashes are unchanged), zero-gap:
  `versions upload` (main, no var) `34900fc9` -> `versions secret put SOURCES_KEY` -> **live `1f60d2b7-9d92-44fb-8426-5eb571b786f4`**; rollback `f9bd7daf-8d48-4157-8040-30d09b386fb0`
  (rolling back is safe: it still has the old plain_text var). Same Worker code as f9bd7daf; /api/health ok, /api/sources 200 with key / 401 without, /players 200.
- From now on: commit to `main`, `scripts/deploy.sh`, it pushes main to GitHub.
- 2026-11-27 19:23 PT: auto-deploy test push (no-op docs commit from a separate clone) flowed GitHub main -> tests -> live.

## Link previews v2 (2026-12-03, Logan: drop the BREAKING card, nice previews for all three games)
- Homepage, `/how-to-play`, `/about`, `/privacy`, `/terms` all use `https://kytheros.app/og-v2.png` (1200×630 PNG, ~115 KB, palette PNG via sharp). `public/og.png` holds the same image so old links stay consistent; `public/og-breaking-1.png` is deleted.
- Card: Kytheros wordmark, "Closest without going over ◆ kytheros.app", three voxel tiles rendered straight from the answer-scene modules (n25-shuttle, n25-russia-timezones, n26-bluewhale) with in-game style counters at guess values (120 / 9 / 140, deliberately not the answers, so archive days are not spoiled). Layout keeps the bottom-left corner free of text (X draws its domain badge there) and the wordmark inside the centre square (WhatsApp crop).
- Tags: og:title `Kytheros: daily number trivia`, description `Six number questions a day. Get as close as you can without going over.`, og:image:width/height/type/alt, twitter:title/description/image/alt.
- Routes: `/r/<channel>` and `/s/<code>` are 302s to `/`, `/d/<token>` and `/archive` are SPA fallbacks of index.html, so every shared Kytheros link gets the same card.
- Cache busting: bump the filename (`og-v3.png`) when the card changes; X, iMessage, Slack and Discord cache by image URL.
- Design source + renders: box `/workspace/og-previews/design` (ky-v4.html; scene render harness `ogwork/` style, `node ogwork/shoot.mjs <scene> W H <to> <t> out.png 2`). Sister cards: Paxle `site/og-v2.png`, Nudge `web/og-v2.png`, same layout system.


## Custom gloat animations (2026-12-03, Logan approved)
- D1 `0017_gloats.sql` (additive: `gloats`, `gloat_settings`) applied to prod with `wrangler d1 migrations apply kytheros --remote` BEFORE the Worker deploy.
- Pop-up on the results screen + "A gloat from your friend" loss screen + `/api/gloat*` (see `src/gloat/README.md`). Cap 20 total.
- Builder: `scripts/gloat-builder-start.sh start` (box; clean env; restarts itself). Status: `scripts/gloat-builder-start.sh status`
  (also `/home/box/claude-inbox/kytheros-gloat-builder-status.json`). Log `/workspace/kytheros-logs/gloat-builder.log`.
- Kill switch: `POST /api/admin/gloats/switch {"enabled":false}` (x-admin-key = SOURCES_KEY). No deploy needed.


## Custom gloat typography + push webhook (2026-12-03)
- Pop-up and friend-loss text is 1.75× (title, body, field, Share / Back labels, quote, score). Tightened padding to fit 390px phones.
- Auto keyword-composer no longer publishes. Gloats stay queued until a custom scene is POSTed to `/api/admin/gloats/<id>`.
- Create-time push: Worker `ctx.waitUntil` POSTs `{event:"gloat.created",id,text}` to the Cursor automation webhook. Secret is Worker secret `GLOAT_WEBHOOK_SECRET` (from `.deploy/gloat-webhook-secret`, never committed). Optional `GLOAT_WEBHOOK_URL` overrides the URL for local tests only.
- D1 `0018_gloat_webhook.sql` adds `webhook_sent`. Fallback sweep: `POST /api/admin/gloats/sweep` / `scripts/gloat-sweep.mjs` (every 30 min). The 20 s box poller is stopped.

## Answer card: "How players did" (2026-12-06)
- The per-question answer card no longer shows the fun-fact line. It shows the share of players per tier on that question (columns, own tier boxed) plus the Source link. Source: `src/tier-dist.js` + `.css`.
- Data: D1 `question_tiers` (migration `0020_question_tiers.sql`, additive): one row per (day, q, player_id), first daily guess wins. `/api/guess` (daily only; never previews, fast-forward or archive) records the tier with `INSERT OR IGNORE`,
  then returns `dist: { n, pct }` (whole percents summing to 100) or `dist: null`. Logic in `worker/tierdist.js`: counts cached per (day, q) at the edge for 60 s once n >= DIST_MIN (20, `src/core.js`); small samples are never cached;
  the player's own tier is added to a cached copy; 1.5 s budget; any failure -> `dist: null` (card just has no block, never an error). The client sends `playerId` (the same anonymous id as scores) with the guess.
- `tierFor` is the same on v2 and v3, so the breakdown does not depend on scoring_version. Old saved results (no `dist`) and archive plays show no block.
- Backfill from finished plays (`scores.guesses`), idempotent: `node scripts/backfill-question-tiers.mjs --remote` (needs 0020 applied; `--dry` to preview). Apply the migration BEFORE the deploy: `wrangler d1 migrations apply kytheros --remote`.
- Tests: `tests/tierdist.mjs` (unit, in tests/day.mjs); `BASE=<local wrangler dev> node tests/tier-dist-api.mjs` (local only; refuses non-local BASE).

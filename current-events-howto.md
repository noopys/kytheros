# How to put a current-events question into a future Kytheros day

Reusable daily procedure. Do not change CSS, scoring, or the results screen. Do not print `SOURCES_KEY`, upload-session JWTs, or other secrets.

> **Read `taste-rules.md` first** (repo root): Logan's distilled taste rules and the log of every rejected question with his reason. Check each candidate question against it, and `node scripts/rejection-stats.mjs` shows the reject rate per review batch.

## Candidate gate (mandatory before any new question is accepted)

Every candidate question (new Q1, swap, fill or replacement) must pass this written gate **before** it is added to `scripts/questions.src.mjs`:

1. Read `taste-rules.md` (the whole file, not just the headings).
2. Run `node scripts/check-candidates.mjs <candidates.json>`: it flags length (27 words / 146 characters for the question and the fact), unscaled big answers, vague wording, year-guess questions, duplicate answers, near-duplicate wording or sources against the bank and `current-events-log.md`, and prints the rules list.
3. For **each** candidate, write down (in your notes, and in the report to the user) the rules it might violate (typically: fun/hook, too easy or known, estimable, niche, wording, repeat/variety) and a one-line PASS or FAIL. Reject or rewrite every candidate that fails, then re-run the check.
4. Only then verify the number with two real sources and `node scripts/verify-questions.mjs N`, and add it. Log the gate result with the entry (current-events-log.md or the fill report).

## Where questions live

They are **not** in D1. The source of truth is `scripts/questions.src.mjs` (`export const DAYS`: one array of 6 questions per puzzle day).

`npm run build` runs `scripts/build-data.mjs`, which writes `worker/questions.json` (question, answer, unit, icon, src, fact only). That JSON is bundled into the Worker. The browser never ships the bank: it gets today's prompts, without answers, from `GET /api/puzzle?day=N`, and each answer from `POST /api/guess` after a guess. `checkDay` only allows the currently open puzzle, so a future day cannot be fetched from the public API.

Day numbering is in `src/core.js` (`puzzleNumber`, `dateForPuzzle`):

- Day 1 = midnight PT, Wed 11 Nov 2026
- Day 2 = midnight PT through 4:00 PM PT, Thu 12 Nov 2026
- Day 3 = the extra puzzle, 4:00 PM PT through midnight PT, Thu 12 Nov 2026
- Day 4+ = every midnight PT after that (Day 4 = Fri 13 Nov 2026, Day 30 = Wed 9 Dec 2026)

After Day 30 the Worker wraps with `(n - 1) % DAYS.length`. Add more days in the source file before Dec 10.

## Format of one question

```js
{
  q: 'How many …?',          // punchy question text shown in the game
  a: 240000,                 // whole number, Number.isSafeInteger, >= 1
  unit: 'chips',             // shown after the input; '' is allowed
  icon: 'computer',          // must be in the ICONS set in scripts/build-data.mjs
  src: 'https://…',          // https URL of a source that states the number
  kw: 'chips',               // regex; must appear near the number in the source (scripts/verify-questions.mjs)
  // ev: 'optional evidence regex'  // use when the number is spelled or formatted oddly
  // manual: 'short note'           // skip fetch; only if the source is a PDF or blocks fetchers, and you already checked it
  fact: 'One-line fact shown after the reveal.'
}
```

`build-data.mjs` drops `kw`, `ev`, and `manual` from the Worker bundle. Scoring is closest-without-going-over (`pointsFor` in `src/core.js`): exact = 150, under = round(100 * guess / answer), over or invalid = 0. Answers must fit `Number.isSafeInteger` and be ≤ `1e15` (Worker's `MAX_GUESS`).

For large answers, scale the unit (thousand, million, or billion) so the number a player types is a whole number of about 1–4 digits. Word the question “to the nearest million” (or thousand/billion). Keep `a` an integer; do not use “about” or “roughly.” Example: 915,103,765 ways becomes `a: 915`, unit `million ways`, “to the nearest million.” Use `ev` for the source’s original-form number so `verify-questions.mjs` still matches. Aim for a soft max of about 27 words, or around 146 characters, for both the question and the fact.

## Pick the slot

The current-events question is **always question 1** of that day (index 0 in the day's array). Keep six questions and diverse categories.

- If the day already has a current-events question in another slot, move it to Q1 and shift the earlier questions down, keeping all six.
- If you are inserting a new current-events question into a day of six ordinary questions, put it in Q1, shift the previous Q1–Q5 down to Q2–Q6, and drop one question so the day still has six. By default drop the old Q6, unless another prompt is weaker or overlaps more.
- If Q1 is already a current-events question and you are swapping in a new one, replace Q1 only and leave Q2–Q6 alone.

Record the old prompt and the before/after order in `current-events-log.md` so a dropped or moved question can be restored.

## Insert / replace

1. Confirm the target day number and PT date with:

   `node --input-type=module -e "import { dateForPuzzle, puzzleNumber } from './src/core.js'; console.log('open now', puzzleNumber(), 'day N date', dateForPuzzle(N))"`

   Do not edit a day that is already live unless you intend to change today's puzzle.

2. Edit that day's array in `scripts/questions.src.mjs`. Put the current-events question in slot 1, shifting or replacing as described above. Do not add a seventh question.

3. Verify the source: `node scripts/verify-questions.mjs N` (N = day number). All six should print `OK` (or `MAN` for an approved `manual` entry).

4. `npm run build` then `node tests/day.mjs`. Confirm `worker/questions.json` has the new question on that day and that today's day is unchanged.

5. Confirm the **client** build did not get the bank. Search `dist/` (especially `dist/assets/index-*.js`) for the new question text and answer; there should be no hits. Future answers must not appear in client code.

6. Record the current production version **before** deploy. Via `user-Cloudflare.execute`:

   `GET /accounts/${accountId}/workers/scripts/kytheros/deployments`

   The live version is `deployments[0].versions[0].version_id`. Write it down as the rollback id.

7. Deploy with the existing flow in `scripts/deploy-notes.md`:

   ```bash
   cd /workspace/kytheros
   npm run build
   node scripts/gen-deploy-code.mjs
   ```

   Then: `user-Cloudflare.execute` with `code: "$file:/workspace/kytheros/.deploy/1-session.js"`, `truncate: false`, `write_to_file: true`. Copy the `{jwt, buckets}` JSON (not the chat wrapper) to `.deploy/session.json` without printing the JWT. Run `node scripts/upload-assets.mjs .deploy/session.json`. Then `execute` with `code: "$file:/workspace/kytheros/.deploy/3-put.js"`. After a successful deploy, delete `.deploy/session.json` and `.deploy/3-put.js`.

8. Add a line to `current-events-log.md` (date, day, slot replaced, new question, answer, source, new version id, rollback id).

## Verify (without leaking a future puzzle)

After deploy, against https://kytheros.app:

- `GET /api/health` → `{ ok: true, days: <bank length> }`
- `GET /api/puzzle?day=<today>` → the same six prompts as before, fields `q`, `unit`, `icon` only (no answers)
- `GET /api/puzzle?day=<future>` → `day N is not open (open: X-X)`
- `POST /api/guess` on a question from **today** still returns the right answer, points, and over/under
- `GET /api/today?day=<today>` still returns stats
- Homepage and the live `index-*.js` asset still do not contain the future question text or answer

To confirm the new day is actually in the deployed Worker, `GET /accounts/${accountId}/workers/scripts/kytheros/content/v2` and search the script for the new prompt (and for the absence of the replaced prompt). Do not hit a public URL that would return future answers.

Optional, if you need a full path test: `BASE=https://kytheros.app node tests/e2e.mjs`, then delete the `e2etest` / `sharetest-*` rows as described in `scripts/deploy-notes.md`.

## Roll back

Two steps, because a Worker rollback does not revert the repo file:

1. Point production back at the previous version (100%):

   `POST /accounts/${accountId}/workers/scripts/kytheros/deployments`  
   body: `{ "strategy": "percentage", "versions": [{ "version_id": "<rollback id>", "percentage": 100 }] }`

   Do this with `user-Cloudflare.execute`. D1 data is not rolled back, and questions are not stored in D1, so this alone restores the old bank in production.

2. Revert the replaced object in `scripts/questions.src.mjs` (see the log) so the next deploy does not re-ship the new question.

After rollback, repeat the live checks: today's puzzle unchanged, future day still closed.

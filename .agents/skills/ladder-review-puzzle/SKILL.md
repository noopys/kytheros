---
name: ladder-review-puzzle
description: Independently audit Ladder days, upcoming banks and gameplay changes in games/ladder for coverage, direction, scoring, truthful UI, diorama motion, mobile layout and release safety.
---

# Review Ladder puzzles

Follow [Ladder’s local instructions](../../../games/ladder/AGENTS.md). For coverage use [ladder-compile-list](../../../games/ladder/.agents/skills/ladder-compile-list/SKILL.md). For the Three.js miniature and independent motion review use [ladder-animate](../../../games/ladder/.agents/skills/ladder-animate/SKILL.md).


Use the actual bank, frozen sources, Worker responses and rendered game as evidence. For fixes see [Create a Ladder day](../ladder-create-puzzle/SKILL.md). Keep test plays local.

## Inventory every day

From `games/ladder/`, use a Node version with `node:sqlite`. Identify live and locked days using the Pacific calendar, not the machine’s local date.

```sh
node --input-type=module <<'JS'
import puzzles from './puzzles.mjs';
import {getDay} from './worker.mjs';
const {day, startMs} = getDay();
console.table(puzzles.map(({title, scene, rounds}, i) => {
  const {entries, direction} = rounds[0];
  return {day: i+1, date: new Date(startMs+i*86400000).toISOString().slice(0,10),
    locked: i+1 <= day, title, scene, direction, rounds: rounds.length,
    names: entries.length, max: new Set(entries.map(e => e.value)).size};
}));
JS
```

For **each** upcoming day, independently reconcile membership and values with the primary source, including later pages, excluded rows and tied boundaries. Check a familiar answer beyond tenth place, the last eligible item and a plausible exclusion. Flag arbitrary caps even when disclosed; accept small natural sets. Match the visible title, scope, source date, metric and unit to the data. Diff published slots against the deployed bank: no silent regrading or mixed rule versions.

## Exercise the rules

From the same directory run:

```sh
node --test test-backend.mjs
node test-ui.mjs
export CAPTURE_DIR="$(mktemp -d)"
echo "$CAPTURE_DIR"
node test-scenes.mjs
```

Browser checks require `playwright-core` with `CHROMIUM_BIN` set to Chromium or `@sparticuz/chromium` installed. Inspect the captures. A passing smoke test does not cover every transition. Extend local fixtures for gaps:

- Check one round per day, finite values in nonincreasing storage order, explicit direction, no normalized cross-item alias collisions. Play an ascending and a descending day. Test ordinary nicknames and abbreviated names on actual form submission.
- Check skips, an unknown name, a different item tied with the last value, a repeated alias and a wrong-way step. Unknowns and ties retry without penalty, state mutation or a new scene beat. Repeating the same item or reversing ends play with a specific explanation. A skip reduces options. Maximum and remaining progress count **distinct reachable values**, not rows. With descending values 9, 7, 7, 3, starting at 7 leaves one step. Starting at 3 finishes with one point, not a perfect ladder.
- Check **Submit** without “Climb ↑”, hints, keyboard submission, retry feedback, accurate units and decimals, ungrouped years, singular/plural scores and endpoint wording in play, archive and results. Check refresh, stale submissions and Pacific rollover. Inspect initial HTML, client code, network payloads and share previews for leaked answers, values, rankings that reveal sequences, or links to the sorted source.
- Verify score → comparison → one Share action → numbered answers → best sequence inline. No ranking popup or share gate on stats. Show only real eligible finishes. Native share cancellation must not unlock the archive. Keep practice out of daily totals. A share-to-play conversion needs a different player to finish with at least one accepted answer. Verify that opening a link or stopping at zero answers does not count.

## Watch the game, not just the tests

Hide the title: can you identify the theme from the **whole** miniature? Reject a generic landscape with a swapped prop. Watch normal-speed playback through first answer, successive answers, a phase wrap, retry, finish and restore. Check physical contact, follow-through, clipping, jitter and stale layers. Reduced motion must show the correct final state without camera travel. At 320 px, a typical phone width and desktop, check long names, large stats, text enlargement and overflow. With the keyboard open, keep the scene, field and Submit visible together.

Report defects by day, reproducer, expected vs actual behavior and release impact. Distinguish emulation from device checks. After an authorized release, verify the Ladder Worker itself via `https://ladder.kytheros.app/api/health`, `/api/puzzle` and served page markup against the candidate. Do not seed production runs, shares, ranks or analytics to prove a fix.

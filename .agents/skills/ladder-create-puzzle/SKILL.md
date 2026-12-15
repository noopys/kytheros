---
name: ladder-create-puzzle
description: Create or revise a Ladder daily puzzle in games/ladder, including the answer pool, clues, ordering rules, category wording and animated paper diorama. For an independent audit use ladder-review-puzzle.
---

# Create a Ladder day

Work in `games/ladder/`. Read `README.md`, `puzzles-sources.md`, and a neighboring day in `puzzles.mjs`. One Pacific date gets one category and one round.

## Protect existing players

Check the live day and the intended release date. Append days; never change `START_DATE` or reorder published slots. Once a day opens, freeze eligibility, canonical identities, ordering, values, scoring and maximum for everyone, including resumed games, archive play and shared results. Correct misleading copy and visuals without changing who can score. Put a broader edition on a new day. If a live change is explicitly required, version the rules and isolate runs, rankings and links before changing the pool. A stale-write counter alone is not a rules version.

## Make the title a promise the bank can keep

- Choose a recognizable, complete set. Five Great Lakes is complete. Ten names from a billionaire ranking is not. Never use an arbitrary top N to limit the work. Check beyond the first table or API page. If full coverage is unavailable, find a complete source, narrow by a meaningful criterion players can understand, or change topics. Don't disguise a sample with a broad title.
- Freeze a primary source, not a real-time feed. In `puzzles-sources.md` record the URL, edition and cutoff, geographic or release scope, inclusion and exclusion rules, metric, unit, precision, filters, source count and accepted count. Reconcile differences. Keep source URLs and sorted data server-side. State the relevant scope, date and unit concisely before play, without revealing the order. Distinguish land from total area, regular season totals from averages, and commercial opening from premiere.
- Store entries by decreasing numeric value, including genuine ties. Use explicit `direction`, `ruleLabel`, `startHint` and `nextHint` for play, even when ascending. Never invent decimals to break ties. Preserve source precision in every value display, including failure explanations. Format years as years and sales in millions without losing hundredths.
- Give each item a canonical name and common input forms: nicknames, local spellings, abbreviations, airport codes, model names for grouped hardware. Check them all with the Worker's `normalize`; reject collisions across items, including ambiguous surnames or cities. Do not silently pick the first match. An alias is not an extra point.

## Match the controls and scene to the question

Use **Submit** for either direction, without a directional arrow. Put the comparison in the rule and hint. For unknown input say “No match on this list. Try another answer.” Do not blame spelling. Keep strict-order and tie handling in the Worker. Use `score-words.mjs` for singular/plural category names across gameplay, results and shares.

Build a distinct miniature in the `motion-*.mjs` modules. Wire the scene key and accessible phase labels into the page. Design the setting **and** the action: for wealth use an indoor vault with a turning wheel, retracting bolts and a door that opens only after the bolts clear. No grassy island, trees or stock outdoor backdrop under a money prop. Keep Ladder’s layered paper style, not voxel art. Show no answer names, values or sorted clues in the scene.

Give the first and every later accepted answer a readable change. Vary the action beyond the opening beats. Stage anticipation, contact, response and settling at phone size. Preserve the new pose on reload and under reduced motion without forcing a replay. Keep layout changes local; do not redesign neighboring screens.

Run [the independent review](../ladder-review-puzzle/SKILL.md) against the candidate and the full upcoming bank before shipping.

---
name: ladder-compile-list
description: Find, extract, reconcile and playtest an entire dated ranking for a Ladder category. Use when proposing a day, importing a table or API, expanding a short list, or reviewing missing answers, aliases, ties or ordering.
---

# Build a complete Ladder list

Run from `games/ladder`. Work on the server bank. A player should be able to name a favorite they remember from the middle of the field. Their next decision should be how far to jump.

## 1. Write the promise before looking at the first page

Write one sentence a player would understand. For example, “Name anyone who scored in the 2024–25 NBA regular season, from fewest total points to most.” Pin the population, edition or cutoff, measured field, unit, precision, direction and what counts as one item. Decide tricky cases now (trades, territories, variants, ties). Pick three likely guesses from memory, including an ordinary one well outside the leaders. Keep them as probes.

Get the expected population independently. Find the publisher's methodology, press release, official roster, table footer or total in the response. Record the URL and the number **before** counting the extract. Small natural sets are fine. A ten-name article cannot define “world’s billionaires.” Preserve a requested category while hunting a deeper source.

## 2. Get past the highlights

Try these in order, recording the first working, reproducible source.

1. Search for publisher + exact edition + `methodology`, `all`, `download`, `CSV`, `XLSX`, `filetype:pdf` or `statistics`. Start from the publisher's data or reports section. A news item is useful for totals, definitions and dates. Follow its links to the actual data.
2. Prefer the full export. In an interactive table, clear default filters, check “all” vs “qualified”, season, units, per-game vs totals, time window and whether “download” exports only the visible page. For a public paged feed, save each response. Keep query parameters identical across pages except the cursor or offset. Stop at the declared total or terminal cursor, then check the boundary. Compare the last IDs on one page with the first on the next. Repeated first pages, missing IDs, or a silent 100/200 row limit require investigation. Never deduplicate away a paging error.
3. For a PDF, check continued columns, page headers, footnotes, split names and decimal separators against rendered pages. For multiple tables, join on stable IDs and print the unmatched rows in both directions. A traded player with a total row and two team rows earns one identity. Use the total once.
4. If the public primary export falls short, search for the exact edition, expected count, two uncommon column names and a tail name together with `archive`, `csv`, `site:github.com` or the publisher's local-language name. Check snapshot dates, licensing/access, rounding and whether a mirror copies another mirror. Keep one edition throughout. Compare publisher rows near the front, middle, terminal group and any disputed values. Record which checks were samples.
5. Still missing rows? Report the exact gap and the endpoints tried. Prefer a different complete source for that same promise. If necessary, propose a meaningful different set, e.g. all Best Picture nominees in a decade. Keep an unresolved sample out of the release bank. Never pad it with guessed data or redefine completeness as a convenient top N.

## 3. Preserve evidence separately from gameplay

Save raw input outside the served tree. Record URL including filters, date, SHA-256, row count, unique IDs, exclusions by reason, distinct values, ties, min/max and a checksum such as total points in `puzzles-sources.md`. Use the source's native precision. Never rank by printed row numbers, rounded labels or a fabricated tiebreak. Check that **eligible IDs + explained exclusions = source IDs**. Reconcile every difference with an independent roster where available.

Make a separate JSON roster from the extract before authoring aliases. Keep one row per raw ID. Give eligible rows `{"id":"A1","name":"Example","value":7}`, excluded rows `{"id":"A2","exclude":"zero points"}`. Map names to canonical display form with explicit corrections. Don't generate the verification roster from the game bank. Use a different parser or independent roster for review.

Store a large bank in `data/` with a reproducible importer. Keep only name, numeric value and aliases in descending value order. Preserve duplicate printed names with identifying qualifiers, e.g. Jim Davis (New Balance) and Jim Davis (Staffing). Bare homonyms must retry. Accept common local names, spellings, nicknames and codes. Test every alias with the Worker's normalization. No guessing at ambiguous surnames. Distinct values determine achievable points. A tie offers alternatives at one step.

## 4. Prove the result in the actual game

- Append a new day to `puzzles.mjs`. Preserve released pools, dates and share codes. Use the existing round schema. Supply a lowercase `ruleLabel` with one spaced arrow (e.g. `fewest → most`), an actual `metric`, `unit`, short `scope`, `startHint` and `nextHint`. Read “Rank from [rule] by [metric]” aloud. Ensure the prompt and values agree. Give the scene singular and plural nouns in `score-words.mjs`.
- Add a row to `scripts/coverage.json` inside this skill using independent counts. Fields are scene, eligible rows, distinct values, direction and the displayed rule label. Run the offline audit below. A mismatch means investigate the data before changing expectations.

```sh
skill=.agents/skills/ladder-compile-list
node "$skill/scripts/check.mjs"
# Replace day, roster path and published raw count for your new puzzle.
node "$skill/scripts/check.mjs" 12 /tmp/forbes-roster.json 3028
node --experimental-sqlite --test test-bank.mjs
```

- Play the three memory probes, first and last eligible rows, an excluded answer, an alias, an ambiguous short form and a tie on localhost. Try a skip and a reversal. Check the value and the next prompt after each. The checker catches missing/repeated IDs, ineligible additions, incorrect values, broken aliases, truncated pools, direction changes and tie scoring. It cannot tell whether a source is the right edition or a prompt makes sense.
- Hand a different reviewer the one-sentence promise, source links, extract, exclusions and day number. Have them independently find the population and try familiar omissions before looking at your probes. Resolve differences and repeat the checks. Send the approved brief to [the animation skill](../ladder-animate/SKILL.md).

## Worked example — day 12

The [publisher announcement](https://www.forbes.com/sites/forbespr/2025/04/01/elon-musk-tops-forbes-39th-annual-billionaires-list/) gives 3,028 people on March 7, 2025. The top-200 article contains only a fraction. An [annual CSV](https://github.com/johnrdoran/Forbes-Billionaire-Data) provides every row. Rebuild into a temporary directory to compare without overwriting a published pool.

```sh
work=$(mktemp -d)
curl --fail --location 'https://raw.githubusercontent.com/johnrdoran/Forbes-Billionaire-Data/main/Forbes%20Billionaire%20List%202025.csv' -o "$work/list.csv"
python3 .agents/skills/ladder-compile-list/scripts/forbes-2025.py "$work/list.csv" > "$work/import.mjs" && diff -u data/forbes-2025.mjs "$work/import.mjs"
```

The importer rejects another snapshot. See [the source record](../../../puzzles-sources.md) for the digest and checks. The CSV's ranks are serial positions. It has 247 distinct dollar amounts. Try “Phil Anschutz”, “Taylor Swift”, “Vijay Agarwal” and both Jim Davises. The ten-person day 2 is a historical exception, never an authoring template.

# 2026-11-28 (Day 19) Q3: household AC frequency in Europe (Hz), scene n28-achertz

Idea: a European living-room wall at night. A white double Schuko socket (square covers, round recessed wells with two round pin holes and earthing clips) has a black round-pin plug in the lower socket. The plug's cord turns into a gold sine wave that always shows exactly <count> full cycles, one per Hz, up to the guess. Other details: a square rocker switch, a panel radiator and a tilt-and-turn window handle. Out the window: a perforated concrete mast carrying a 4-wire line, a transformer kiosk with a yellow warning sign, and tiled-roof houses with shuttered windows. 0 Hz = a flat line; huge guesses blur into a band. All the density adjustments are continuous, so nothing changes at 50 or 60.

- Registry: { id 'achertz', date 2026-11-28, index 2, text /household (AC )?(electricity|power|current)|frequency.*\b(AC|Europe|mains)\b|Europe.*\b(frequency|hertz)/i, from 0 }, no max. Matches only Q3 of Day 19.
- Commits 40dea46, b484c18, c335ff3 on top of 4c542d3 (Nike Q1). Deployed from clean worktree /tmp/ky-n28eu-ship of master c335ff3 with .deploy-lock (removed afterwards).
- Live a5e3541f-bc18-4eff-bbbf-5ef107ecbae7, rollback dce03891-cc54-45c6-866f-b7b792865b6d. Bundle index-B19ofazm.js; all five n28 scene files (achertz, nikeswoosh, erastour, greekletters, hummingbird) return 200.
- Full turn (anim.mp4): real UI with the Europe question, Q3 answer faked as 42, guess 37. Anim 3.73 s, counts 0..37, green check, no console errors. tests/anim.mjs local QUICK: all ok (4.32 s, count 0 -> 33, check badge).
- Previous US version saved in us-v1/.

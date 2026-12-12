# Kytheros taste rules (read this first)

Read before writing, swapping, filling or reflowing any question; run `node scripts/check-candidates.mjs` and write a per-rule PASS/FAIL per candidate (gate in `scripts/deploy-notes.md`). **Rewritten, not appended to**, whenever feedback arrives; under 2 pages. Raw feedback: `taste-log.md`; stats: `node scripts/rejection-stats.mjs`.
Last rewrite: 2026-12-12 (Logan: recognizable things people can estimate, not facts turned into questions; no counting from the question). Batch 2026-11-26 reject rate 18.2% (2 of 11 voted), down from 40.4% on 2026-11-25. Target: lower every round; Logan wants quality up.

## What a good question is

1. **Fun to guess, not just to know.** A player should think "ooh, I can reason toward that". It needs a hook: an object people can picture, a quirky story, a movie or pop-culture link, or a surprise. Merely true facts (compass points, bee eyes, camel humps) are "just not that fun".
2. **Everyone has a shot, but it is hard.** Aim: a third have no idea, a third land close, about 5% exact. The best ones work for a fan *and* a non-fan ("everyone would feel like they could know this whether they know Swift or not"). Shrug-counts ("sea turtle species, oh idk") fail.
3. **Too easy = a typical adult knows it cold or can count it on their fingers; reject.** US flag stars ("so easy"), pH 7, ROYGBIV, 18 golf holes, baby teeth, a ream.
4. **Estimable beats arbitrary.** Logan, 2026-12-12: the fun ones are things people recognize and feel they could estimate (a Twister mat, a Starbucks Venti, Monopoly money); the unfun ones are "weird arbitrary numbers" where a fact got turned into a question. Give a handle to reason from. Bare "how many feet / million years" with nothing to anchor on fails (Statue of Liberty height, saguaro, Venus's orbit).
5. **The sweet spots (4-5 star patterns, repeat them):**
   - **Movie or pop-culture tie-in to a real thing:** the Rocky steps at the Philadelphia Museum of Art (72, "movie reference real thing. Awesome"), Taylor Swift's Eras Tour shows (149).
   - **Everyday-life estimates people can picture:** gallons per average shower (17), peanuts in a 12-oz jar of peanut butter (540), gallons of blood the heart pumps a day (2,000), Chuck Taylor lace crossings (the ideal).
   - **Mainstream events everyone knows, with a hard number:** what Fox charged for a 30-second Super Bowl ad (8 million $: "everyone knows Super Bowl but still hard").
   - **Quirky stories with a number:** Dr. Seuss writing Green Eggs and Ham on a bet with 50 different words; the Nike swoosh's $35 price; the Tootsie Pop licking machine.
   - Landmarks or icons with a fun-fact payoff (White House rooms, Burj Khalifa floors).
6. **Mainstream only, and not scoped to a niche edition.** Famous people, brands, food, movies, animals, money, geography, space, history. Niche subjects, instruments and specialist gear are out: harp strings, Stradivari, guitar models ("I don't even know what that is"), Go, Catan, Scoville heat, cricket, 8,000 m peaks. **Don't ask about one specific collection, edition or release** that only buffs know (sonnets in Shakespeare's 1609 collection: rejected). Even "sonnets in his lifetime" is borderline.
7. **Sports:** generic career stats are out (Ruth, Serena); only one truly iconic record with a hook at a time (Gretzky).
8. **Deal prices, founding years, auction prices and sale prices are weak** (Disney-Lucasfilm, Nike's founding, a Mario cartridge; Salvator Mundi only 3★) unless a famous story or event carries them (the swoosh's $35, the Super Bowl ad). Logan rejected the Mario auction Q1.

## Years and dates

9. **"How many years between X and Y" is a rare novelty, not a format.** Logan: "don't make a bunch of these"; Wright-flight-to-Moon rejected ("too many how many years between"); Benz-to-Gagarin 2★; Disneyland-to-Disney World 3★. Write **no new** ones; at most one in the bank window, never two within a week. Approved ones stay; unvoted ones are flagged for Logan, not cut.
10. **No year guesses either** (Montgolfier 1783, War of the Worlds 1938, pizza Margherita 1889). Find a different number in the same story instead (people, objects, money, distance). Years print without a thousands comma.

## Wording and units

11. **Short and plain:** one sentence (or a one-line setup plus question); question and fact each at most ~27 words / 146 characters. Everyday words ("types of clouds", not "genera").
12. **Explain or avoid anything unfamiliar** ("Sputnik 1, the first satellite"). "Skywalker saga" and "Stratocaster" failed. No confusing official-body wording (UN members in Africa, IAU constellations).
13. **Units must read naturally.** Huge answers: scale so the answer fits 1 to 10,000, with "to the nearest thousand/million/billion" and a small natural number ("8 million $"). Never "1641 thousand": change the question instead. No unit-conversion trivia or odd units.
14. **Nothing to count in the question itself.** If the answer can be counted from the question's own words (letters in supercalifragilisticexpialidocious), reject it.
15. **One definite answer:** never "about", "roughly", "more than" on the number. Don't give the answer away in the setup.

## Variety

16. **Spread categories:** food, money, brands, movies and TV, music, animals with a story, space, geography, inventions, everyday life, pop culture. Don't over-index on body parts, countries, sports or dates.
17. **No near-repeats:** never two of a kind within a day or nearby days (squid after starfish, two "countries bordering X", two "steps up a landmark"), and no repeat of a story, number or topic already in `scripts/questions.src.mjs` or `taste-log.md`.
18. **No current-events questions, and vary famous people:** Never write or include current-events questions (Logan, 2026-12-11: "Never do a current events questions again"); all 6 slots (Q1–Q6) are evergreen. Don't let the same famous person or brand show up often or on back-to-back days (Musk was cut for showing up too much).

## Star ratings

Reject, or 1-5 stars (= approval) with optional comment. 4-5★ patterns go into rule 5; 1-2★ are soft "avoid" signals (Benz-to-Gagarin 2★); 3★ neutral (Salvator Mundi, maple leaf points, strawberry seeds). Unvoted = reject for stats only, not a taste signal.

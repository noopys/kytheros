# Kytheros current-events log

One entry per time a current-events question is inserted or replaced.

## 2026-11-12, 7:39 PM PT (America/Los_Angeles)

- **Target:** Day 4, goes live at midnight PT Friday Nov 13, 2026 (`dateForPuzzle(4)` = 2026-11-13)
- **Slot:** Day 4 Q2 (index 1)
- **Replaced:** "How many frames per second became the standard for sound film?" (answer 24, unit fps, icon camera). Replaced because it overlapped Friends (also film/media) and was the weakest prompt of the six.
- **New question:** How many restricted Nvidia chips was the woman Jensen Huang admitted cheating with — who US intelligence allegedly thinks is a Chinese spy — reported to have helped move into China?
- **Answer:** 240000 chips
- **Source:** https://www.reuters.com/5f374b32b07b/world/china/nvidia-ceos-affair-aided-75-billion-chip-shipments-china-information-reports-2026-11-10/ (Reuters citing The Information; Reuters could not independently verify). Confirmed on the page near "helping move about 240,000 H100, H200 and some A100 chips into China."
- **Icon / fact:** computer / "The figure comes from The Information; Reuters could not independently verify it. Huang resigned as Nvidia CEO the same week."
- **Deployed version:** `b3ab2b97-15eb-44a2-933c-ac092547059b` (version 12), live at 7:39 PM PT Nov 12
- **Rollback version:** `a8dfe65d-f76f-423d-a7ad-93555778b992` (version 11, previously live since 10:22 AM PT Nov 12)
- **Notes:** Questions are in the Worker bundle, not D1. Today's Day 3 puzzle was left unchanged. Client JS (`index-CDP8wGUb.js`) does not contain the new question or answer. Public `/api/puzzle?day=4` still returns "not open" until midnight PT.

## 2026-11-12, 7:46 PM PT (America/Los_Angeles)

- **Target:** Day 4, still goes live at midnight PT Friday Nov 13, 2026
- **Change:** Moved the Huang chips question from Day 4 Q2 to Day 4 Q1. Shifted the other five down one slot. Kept all six; the FPS question was not restored.
- **New Day 4 order:** Q1 Huang 240000 chips; Q2 Australia flag 6 stars; Q3 Monopoly 40; Q4 Leeuwenhoek 275; Q5 Friends 236; Q6 Rings of Power 9
- **Answer / source (unchanged):** 240000 chips; https://www.reuters.com/5f374b32b07b/world/china/nvidia-ceos-affair-aided-75-billion-chip-shipments-china-information-reports-2026-11-10/
- **Deployed version:** `22b27a5a-0e77-4a9c-9d26-5e7cd7a5f8d2` (new production deploy, created 7:46 PM PT Nov 12)
- **Rollback version:** `b3ab2b97-15eb-44a2-933c-ac092547059b` (previous production, version 12, Huang still in Q2). The pre-Huang bank remains `a8dfe65d-f76f-423d-a7ad-93555778b992` (version 11).
- **Notes:** Today's Day 3 puzzle was left unchanged. `/api/puzzle?day=4` still returns "day 4 is not open (open: 3-3)". Client JS (`index-CDP8wGUb.js`, unchanged hash) does not contain the bank. Deployed Worker content has the Huang prompt as the first of the six Day 4 questions. Questions are in the Worker bundle, not D1.

## 2026-11-13, 8:16 AM PT (America/Los_Angeles)

- **Target:** Day 5, goes live at midnight PT Saturday Nov 14, 2026 (`dateForPuzzle(5)` = 2026-11-14)
- **Slot:** Day 5 Q1 (index 0). New question inserted at Q1; Beethoven moved Q1 to Q2.
- **Dropped:** "The tune of "Happy Birthday to You" comes from "Good Morning to All". What year is that song traditionally dated to?" (answer 1893, unit '', icon cake, src W('Happy_Birthday_to_You'), kw 'Good Morning'). Dropped instead of the old Q6 (Great Pyramid) because it was the third music question of the day alongside Beethoven and Thriller.
- **Before:** Q1 Beethoven 9; Q2 Happy Birthday 1893; Q3 darts 50; Q4 Thriller 8; Q5 insect legs 6; Q6 Great Pyramid 481
- **After:** Q1 Microsoft outage 74; Q2 Beethoven 9; Q3 darts 50; Q4 Thriller 8; Q5 insect legs 6; Q6 Great Pyramid 481
- **New question:** Microsoft 365 briefly became Microsoft 364, and office workers worldwide celebrated an "adult snow day" while pretending to be upset about it. Within about an hour, Downdetector logged outage reports from how many countries and territories?
- **Answer:** 74 countries
- **Source:** https://www.aljazeera.com/news/2026/11/13/microsoft-hit-by-global-outages-what-happened-and-why ("Within about an hour, the outage tracker Downdetector had logged reports from 74 countries and territories."). Also stated by AP, AFP, France 24.
- **Icon / fact:** mailbox / "Outlook reports alone peaked at more than 2,000 times their normal level, and Burger King told the engineers fixing it to take their time and go get a Whopper." (AP)
- **Deployed version:** `3ebb43f7-5080-4a0a-95a6-5c9a68fd6c93` (deployment `900c286c-…`, 8:15 AM PT Nov 13)
- **Rollback version:** `368676cc-2658-494a-97b8-ef427ab51950` (previous production since 9:07 PM PT Nov 12)
- **Notes:** Worker-only deploy with `keep_assets: true`, because src/main.js, src/share-fx.js and src/share-fx.css had uncommitted edits from another session (modified 8:09 AM Nov 13) that are not live; the full asset flow would have shipped them. Confirmed the new bundle differed from the live Worker only in Day 5 questions. Live client assets unchanged (`index-DiL58CUu.js`, `index-FU7tjOy8.css`). Today's Day 4 unchanged; `/api/puzzle?day=5` and `/api/guess` day 5 both return "day 5 is not open (open: 4-4)". Deployed content has the new prompt and no Happy Birthday prompt. Note the local `dist/` was rebuilt and now includes those in-progress client edits; whoever owns them should rebuild before their own deploy.

## 2026-11-14, 8:20 AM PT (America/Los_Angeles)

- **Target:** Day 6, goes live at midnight PT Sunday Nov 15, 2026 (`dateForPuzzle(6)` = 2026-11-15)
- **Slot:** Day 6 Q1 (index 0). New question inserted at Q1; the old Q1–Q3 shifted down one slot.
- **Dropped:** "What altitude did a Lama helicopter reach in 1972 to set the helicopter altitude record, in metres?" (answer 12442, unit m, icon helicopter, src W('A%C3%A9rospatiale_SA_315B_Lama'), kw 'altitude record', fact "The engine flamed out at the peak, so the pilot set another record: the longest autorotation, ending in a safe landing."). Dropped instead of Q6 (Apollo) because it overlapped the new aviation question. Pre-edit copy: `.deploy/questions.src.before-day6.mjs`.
- **Before:** Q1 basketball rim 120; Q2 quarter reeds 119; Q3 middle-ear bones 3; Q4 Lama helicopter 12442; Q5 cow stomach 4; Q6 Apollo 6
- **After:** Q1 FAA ground stop 670; Q2 basketball rim 120; Q3 quarter reeds 119; Q4 middle-ear bones 3; Q5 cow stomach 4; Q6 Apollo 6
- **New question:** The FAA grounded every flight in America because its air traffic control routers got "overloaded with data," turning hundreds of trips into very expensive sightseeing loops. How many flights turned around and landed back at the airport they had just taken off from?
- **Answer:** 670 flights
- **Source:** https://spectrumlocalnews.com/us/snplus/transportation/2026/11/13/faa-nationwide-ground-stop ("As of 7:05 p.m. EST, 670 flights were sent back to the airport from where they originally took off, while 157 were redirected to a different airport, according to Cirium"). Router quote and $50B ask: Reuters https://www.reuters.com/3fec1b0a85a0/world/us/faa-issues-national-ground-stop-due-extraordinary-circumstance-reasons-safety-2026-11-13/
- **Icon / fact:** plane / "That was by Friday evening, per Cirium. Another 157 flights got dumped at a different airport, and Transportation Secretary Sean Duffy used the moment to ask Congress for $50 billion for a new system."
- **Why this story:** Huang (used Day 4) and Microsoft 364 (used Day 5) still lead memes; the Nov 13 nationwide ground stop was the biggest fresh story (top of AP/Reuters/Guardian, thousands of delays and cancellations).
- **Deployed version:** `aaf88327-9aaf-4a55-8021-dd0941b92468` (deployment `42c9559a-…`, 8:19 AM PT Nov 14)
- **Rollback version:** `4d32e300-88a4-4414-a1cb-7ce1e1cd90a8` (previous production since 11:21 PM PT Nov 13)
- **Notes:** Full asset flow, 0 buckets uploaded; live client assets unchanged (`index-C6fCeH98.js`, `index-DG7Z2-eO.css`) and contain no future question text. Today's Day 5 unchanged; `/api/puzzle?day=6` and `/api/guess` day 6 return "day 6 is not open (open: 5-5)". Deployed content has the new prompt and no Lama prompt.

## 2026-11-15, 8:09 AM PT (America/Los_Angeles)

- **Target:** Day 7, goes live at midnight PT Monday Nov 16, 2026 (`dateForPuzzle(7)` = 2026-11-16)
- **Slot:** Day 7 Q1 (index 0). New question inserted at Q1; old Q1–Q5 shifted down one slot.
- **Dropped:** "In what year AD did Mount Vesuvius erupt and bury Pompeii?" (answer 79, unit AD, icon volcano, src W('Eruption_of_Mount_Vesuvius_in_79_AD'), kw 'Vesuvius', fact "Pliny the Younger watched it from Misenum, and his two letters are a detailed firsthand account."). Default old Q6. Pre-edit copy: `.deploy/questions.src.before-day7.mjs`.
- **Before:** Q1 decathlon 10; Q2 Van Gogh 860; Q3 Titanic lifeboats 20; Q4 Akashi span 1991; Q5 Pokémon 151; Q6 Vesuvius 79
- **After:** Q1 Huang petition employees 5965; Q2 decathlon 10; Q3 Van Gogh 860; Q4 Titanic lifeboats 20; Q5 Akashi span 1991; Q6 Pokémon 151
- **New question:** Elon Musk, longtime champion of due process, signed a petition demanding Nvidia bring back Jensen Huang, who resigned after admitting an affair with a woman US intelligence allegedly suspects is a Chinese spy. How many current Nvidia employees also signed the "due process, not mob justice" petition?
- **Answer:** 5965 employees
- **Source:** https://techcrunch.com/2026/11/14/elon-musk-other-tech-execs-sign-petition-calling-on-nvidia-to-reinstate-jensen-huang/ ("The petition website said the signers include 5,965 current Nvidia employees, 1,108 former employees, and 63,063 shareholders.")
- **Icon / fact:** computer / "Per the petition site (via TechCrunch), it passed 115,000 signatures by Saturday, including 63,063 shareholders, plus Tim Sweeney and Garry Tan."
- **Why this story:** Huang scandal still the week's dominant meme story (Reuters/The Star meme-storm coverage); Musk joining the reinstate petition was the freshest absurd twist on Nov 14. Other candidates: FAA ground stop (used Day 6), Starship catch, Trump DC golf course TRO.
- **Deployed version:** `6d1f8b50-aeca-478c-a170-67b9b5af50ec` (deployment `f9a98c72-…`, 8:08 AM PT Nov 15)
- **Rollback version:** `aaf88327-9aaf-4a55-8021-dd0941b92468` (previous production since 8:19 AM PT Nov 14)
- **Notes:** Full asset flow, 0 buckets; client assets unchanged (`index-C6fCeH98.js`) and contain no future question text. Today's Day 6 unchanged (guess on Q1 still returns 670); `/api/puzzle?day=7` returns "day 7 is not open (open: 6-6)". Deployed content has the new prompt and no Vesuvius prompt.


## 2026-11-16, 8:28 AM PT (America/Los_Angeles)

- **Target:** Day 8, goes live at midnight PT Tuesday Nov 17, 2026 (`dateForPuzzle(8)` = 2026-11-17)
- **Slot:** Day 8 Q1 (index 0). New question inserted at Q1; old Q1–Q5 shifted down one slot.
- **Dropped:** "Up to how many miles do eastern monarch butterflies migrate to their winter roosts in Mexico?" (answer 3000, unit miles, icon butterfly, src W('Monarch_butterfly_migration'), kw 'Mexico'). Default old Q6. Pre-edit copy: `.deploy/questions.src.before-day8.mjs`. Ready source used: `.deploy/questions.src.day8-pending.mjs`.
- **Before:** Q1 jōyō kanji 2136; Q2 Phantom 13981; Q3 Ashoka Chakra 24; Q4 Goliath birdeater 30; Q5 Mars moons 2; Q6 monarch migration 3000
- **After:** Q1 HBO Harry Potter 201; Q2 jōyō kanji 2136; Q3 Phantom 13981; Q4 Ashoka Chakra 24; Q5 Goliath birdeater 30; Q6 Mars moons 2
- **New question:** HBO dropped the first clip of its Harry Potter reboot and the internet instantly crowned it "Temu Harry Potter," with fans insisting the 25-year-old movie's CGI looked better. Up to how many million dollars has HBO reportedly already spent on the thing?
- **Answer:** 201 (million $)
- **Source:** https://deadline.com/2026/10/harry-potter-accounts-clue-about-budget-hbo-series-1237170454/ ("as much as £150M ($201M) could have been spent embarking on the Harry Potter television project"). Backlash: https://www.euronews.com/2026/11/16/temu-harry-potter-new-clip-of-hbos-series-gets-panned-online
- **Icon / fact:** film / "Per Deadline's read of the production company's UK filings, that works out to roughly $25M an episode, Game of Thrones territory. It premieres on HBO Max on Christmas Day."
- **Why this story:** HBO's Great Hall clip (Nov 15–16) was panned everywhere (Euronews, Independent, TheWrap, indy100). Other candidates: Trump flying the Qatari jet to Asia "not maxed out", Hegseth standing memes, Starship catch, Arch Manning clip; FAA and Huang already used.
- **Deployed version:** `d9199347-07ec-4e90-a14a-a0ba3395f1e5` (deployment `c909c3c5-…`, 8:28 AM PT Nov 16)
- **Rollback version:** `6d1f8b50-aeca-478c-a170-67b9b5af50ec` (previous production since 8:08 AM PT Nov 15)
- **Notes:** Full asset flow, 0 buckets; client assets unchanged (`index-C6fCeH98.js`) and contain no future question text. Today's Day 7 unchanged (guess on Q1 still returns 5965); `/api/puzzle?day=8` and `/api/guess` day 8 return "day 8 is not open (open: 7-7)". Deployed content has the new prompt and no monarch prompt.

## 2026-11-17, 8:08 AM PT (America/Los_Angeles)

- **Target:** Day 9, goes live at midnight PT Wednesday Nov 18, 2026 (`dateForPuzzle(9)` = 2026-11-18)
- **Slot:** Day 9 Q1 (index 0). New question inserted at Q1; old Q1–Q4 shifted down one slot.
- **Dropped:** "How many tiles are in a standard double-six domino set?" (answer 28, unit tiles, icon dice, src W('Dominoes'), kw 'tiles|pieces', fact "A double-nine set has 55 tiles."). Dropped instead of Q6 (Stradivarius) because it overlapped the new gaming question and duplicated the Berlin Wall answer (28). Pre-edit copy: `.deploy/questions.src.before-day9.mjs`.
- **Before:** Q1 tennis court 78; Q2 ENIAC 18000; Q3 Berlin Wall 28; Q4 Sun 5772; Q5 dominoes 28; Q6 Stradivarius 650
- **After:** Q1 GTA 6 days off 83000; Q2 tennis court 78; Q3 ENIAC 18000; Q4 Berlin Wall 28; Q5 Sun 5772; Q6 Stradivarius 650
- **New question:** Grand Theft Auto VI drops after a 13-year wait, and grown adults are now telling their Xboxes they live in New Zealand to play it a few hours early. How many days off has one HR firm estimated UK workers alone have booked for it?
- **Answer:** 83000 days
- **Source:** https://www.bbc.com/news/articles/cm4gn9xnn1ppo ("Throughout November and December, it said an estimated 83,000 days had been booked off for the game." — BrightHR, per BBC, Nov 17)
- **Icon / fact:** game / "Per BrightHR via the BBC, GTA came up in 4.6% of UK time-off requests. One fan wrote it on her leave form and got approved by a boss who "doesn't know what GTA 6 is.""
- **Why this story:** GTA 6 launches at midnight Nov 19 local (NZ first, ~3 AM PT Nov 18), the biggest game launch in a decade; the "New Zealand trick" / "Kiwi hack" is everywhere (BBC, RNZ, IGN, Polygon, GamesRadar; UK Google searches up 5,000%+). Day 9 goes live the morning NZ unlocks. Runners-up: JD Vance blaming the FAA ground stop on Democrats' "obsession with men in women's sports" (FAA already used Day 6), Aidan Hutchinson tearing his ACL celebrating a sack, Pope Leo hit in the eye by a thrown rosary, Musk rating SNL's CEO cold open "5/10 for me", Trump's "fake Dan Sullivan", Robert Pattinson cast as Bond, SKIMS $148 advent calendar.
- **Deployed version:** `167f2950-3277-4338-9014-6ceab5a6150c` (deployment `693578f7-…`, 8:07 AM PT Nov 17)
- **Rollback version:** `d9199347-07ec-4e90-a14a-a0ba3395f1e5` (previous production since 8:28 AM PT Nov 16; confirmed live with Day 8 HBO Q1)
- **Notes:** Full asset flow, 0 buckets; client assets unchanged (`index-C6fCeH98.js`) and homepage/JS contain no future question text. Today's Day 8 unchanged (guess on Q1 still returns 201); `/api/puzzle?day=9` and `/api/guess` day 9 return "day 9 is not open (open: 8-8)". Deployed content has the new prompt and no dominoes prompt.


## 2026-11-18, 7:57 AM PT (America/Los_Angeles)

- **Why:** Logan flagged today's Day 9 Q6 (Stradivarius surviving instruments, answer 650) as too niche, and asked to replace similarly obscure future-bank questions with mainstream, verified alternatives. No CSS, scoring, or results-screen changes.
- **Schedule notes:** Today is puzzle Day 9 (`dateForPuzzle(9)` = 2026-11-18). The GTA 6 current-events question is already live as Day 9 Q1 (not tomorrow). It was left untouched. Day 10 (Nov 19, including the periodic table / Phelps / Henry VIII set) is unchanged and still returns "day 10 is not open (open: 9-9)". Days 1–8 were not edited. Pre-edit copy: `.deploy/questions.src.before-niche-pass.mjs`.
- **Today (Day 9) Q6 replaced:** "Antonio Stradivari made over 1,100 instruments. About how many survive today?" (answer 650, unit instruments, icon violin, src W('Stradivarius')) → "How many strings does a standard violin have?" (answer 4, unit strings, icon violin, src W('Violin'), kw 'strings'). Fact: "They are usually tuned in fifths to G, D, A and E. Some folk and jazz players add a fifth string." Verified on the Violin page: "commonly have four strings (sometimes five)".
- **After Day 9 order:** Q1 GTA 6 days off 83000 (unchanged); Q2 tennis court 78; Q3 ENIAC 18000; Q4 Berlin Wall 28; Q5 Sun 5772; Q6 violin strings 4.
- **Players already finished:** At swap time, 2 Kytheros players had finished today. localStorage is keyed by puzzle number (`store.days[9]`), and the results recap shows guess / answer / points, not the prompt text. The violin icon was kept so already-finished towers and share emoji stay the same. Server scores use INSERT OR IGNORE, so existing Day 9 rows are not recalculated. Mid-game players who have not reached Q6 get the new question. No client logic changes were needed.
- **Future bank (Days 12–30):** 17 similarly niche questions replaced, same icons so the 100+ category set and adjacency rules stay intact. Day 10 was already mainstream and was not changed. All replacements verified against their Wikipedia sources (`npm`/scripts/verify-questions.mjs, 0 need review).
  - Day 12: exact AU in metres 149,597,870,700 → about 8 minutes for sunlight to reach Earth (W('Sun'), "about 8 light-minutes")
  - Day 13: Boléro snare hits 169 → Woodstock year 1969; General Sherman trunk volume 1,487 m³ → height 275 ft (same tree, more intuitive unit)
  - Day 14: An-225 engines 6 → Boeing 747s built 1,574
  - Day 16: Centennial Light 1901 → Edison carbon-filament patent filed 1879
  - Day 19: nautilus tentacles 90 → squid arms + tentacles 10
  - Day 20: bearskin height 11 in → mortarboard sides 4; IPv4 address count 4,294,967,296 → US household AC frequency 60 Hz
  - Day 21: Nebuchadnezzar champagne bottles 20 → fluid ounces in a US cup 8
  - Day 23: Mawsynram rainfall 11,872 mm → Genesis flood rain 40 days; orchid species 28,000 → petals on most rose species 5
  - Day 24: Magna Carta clauses 63 → year first sealed 1215; gauss in a tesla 10,000 → magnet poles 2
  - Day 28: concert pedal harp strings 47 → semitones in an octave 12
  - Day 29: described fungus species 148,000 → Fleming discovered penicillin in 1928
  - Day 30: Messier catalogue 110 → stars on the US flag 50; leatherback dive 1,280 m → sea turtle species 7
- **Left in place (not swapped):** Day 9 Q3 ENIAC vacuum tubes (also fairly specialist) was left alone so mid-day players already on or past Q3 would not see a prompt change. Mention to Logan if he wants that one swapped too.
- **Deployed version:** `48bc3c05-b43d-4059-a1e8-ea48ec87486d` (deployment `6683cb33-…`, 7:57 AM PT Nov 18)
- **Rollback version:** `167f2950-3277-4338-9014-6ceab5a6150c` (previous production since 8:07 AM PT Nov 17; Day 9 Q1 GTA / Q6 Stradivarius)
- **Notes:** Full asset flow, 0 buckets; client assets unchanged (`index-C6fCeH98.js`) and homepage/JS contain no question text or answers. Live `/api/puzzle?day=9` serves the new Q6; `/api/guess` day 9 i=5 returns 4; guess on Q1 still returns 83000; `/api/puzzle?day=10` and `/api/guess` day 10 return "day 10 is not open (open: 9-9)".

## 2026-11-18, ~8:20 AM PT (America/Los_Angeles) — NOT DEPLOYED

- **Target:** Day 10, goes live at midnight PT Thursday Nov 19, 2026 (`dateForPuzzle(10)` = 2026-11-19)
- **Planned:** Q1 new current-events question; old Q1–Q4 shift down; drop Q5 poker hands 2,598,960 (most niche). Ready source: `.deploy/questions.src.day10-pending.mjs` (verify-questions 10: 6 OK; build + day tests passed; no leak in dist/).
- **Question:** Health Secretary RFK Jr. celebrated Robert Pattinson becoming James Bond by posting an AI image of himself aiming a carrot like a gun ("Food. Real Food.") the same week the US officially lost its measles elimination status. How many measles cases had the CDC confirmed this year as of Nov. 12?
- **Answer:** 5412 cases. Source: https://www.cdc.gov/measles/data-research/index.html ("As of November 12, 2026, 5,412 confirmed* measles cases"). Story: https://www.thedailybeast.com/rfk-jrs-cringe-james-bond-post-backfires-spectacularly
- **Outcome:** Asset upload session ran (0 buckets), but the Worker PUT approval card expired unanswered, so nothing was deployed. Production still `48bc3c05-b43d-4059-a1e8-ea48ec87486d`. `scripts/questions.src.mjs` reverted to `.deploy/questions.src.before-day10.mjs` and rebuilt; session.json / 3-put.js deleted.

## 2026-11-18, 8:29 AM PT (America/Los_Angeles)

- **Target:** Day 10, goes live at midnight PT Thursday Nov 19, 2026 (`dateForPuzzle(10)` = 2026-11-19)
- **Slot:** Day 10 Q1 (index 0). New question inserted at Q1; old Q1–Q4 shifted down one slot.
- **Dropped:** "How many different 5-card poker hands can be dealt from a 52-card deck?" (answer 2598960, unit hands, icon card, src W('Poker_probability'), kw 'hands|combinations'). Dropped as the most niche of the six. Pre-edit copy: `.deploy/questions.src.before-day10.mjs`. Ready source used: `.deploy/questions.src.day10-pending.mjs` (already contained the earlier Day 9 violin Q6 swap and the 17 future-bank niche replacements).
- **Before:** Q1 periodic table 118; Q2 Twelve Days of Christmas 364; Q3 Phelps 23; Q4 sliced bread 1928; Q5 poker hands 2598960; Q6 Henry VIII 6
- **After:** Q1 RFK Jr. / measles 5412; Q2 periodic table 118; Q3 Twelve Days 364; Q4 Phelps 23; Q5 sliced bread 1928; Q6 Henry VIII 6
- **New question:** Health Secretary RFK Jr. celebrated Robert Pattinson becoming James Bond by posting an AI image of himself aiming a carrot like a gun ("Food. Real Food.") the same week the US officially lost its measles elimination status. How many measles cases had the CDC confirmed this year as of Nov. 12?
- **Answer:** 5412 cases
- **Source:** https://www.cdc.gov/measles/data-research/index.html ("As of November 12, 2026, 5,412 confirmed* measles cases"). Story: https://www.thedailybeast.com/rfk-jrs-cringe-james-bond-post-backfires-spectacularly
- **Icon / fact:** thermometer / "Per the CDC, that is more than double all of 2025 (2,289). Top reply under the carrot post: \"Measles. Real Measles.\""
- **Deployed version:** `b141bb49-7646-4868-887c-4e4b63a42459` (deployment `874ab0e9-…`, 8:29 AM PT Nov 18)
- **Rollback version:** `48bc3c05-b43d-4059-a1e8-ea48ec87486d` (previous production since 7:57 AM PT Nov 18; Day 9 violin Q6 and future-bank niche pass, no Day 10 RFK question)
- **Notes:** Full asset flow, 0 buckets; client assets unchanged (`index-C6fCeH98.js`) and homepage/JS contain no future question text or 5412. Today's Day 9 unchanged (Q6 still violin strings, guess returns 4; Q1 still GTA, guess returns 83000). `/api/puzzle?day=10` and `/api/guess` day 10 return "day 10 is not open (open: 9-9)". Deployed Worker content has the measles prompt and 5412, the violin prompt, and GTA, and no poker-hands prompt or Stradivarius prompt. An earlier PUT at ~8:20 AM PT expired unanswered and was not shipped.

## 2026-11-18 9:45 PM PT: infra, custom domain kytheros.app (no question changes)
- **Change:** kytheros.app + www attached as Workers Custom Domains. Old workers.dev host redirects (browser progress migration via fragment). Canonical/SEO now on kytheros.app, plus a full favicon set and manifest. Question bank unchanged (same as Day 10 measles deploy). CSS hash unchanged (`index-DG7Z2-eO.css`).
- **Deployed versions:** `c9feb8e9-2de1-452e-a917-2a7f8406350b` (v24, 9:44 PM PT), then `7a81389c-4bef-4a11-a224-ea02921f2cd8` (v25, 9:48 PM PT, live)
- **Rollback version:** `b141bb49-7646-4868-887c-4e4b63a42459`
- **Daily routine:** verify against https://kytheros.app from now on (current-events-howto.md updated). The deploy method is unchanged.
## 2026-11-18, 10:07 PM PT (America/Los_Angeles)

- **Target:** Day 10, goes live at midnight PT Thursday Nov 19, 2026 (`dateForPuzzle(10)` = 2026-11-19)
- **Slot:** Day 10 Q5 only (index 4). Q1–Q4 and Q6 unchanged.
- **Replaced:** "In what year was pre-sliced bread first sold?" (answer 1928, unit '', icon bread, src W('Sliced_bread')). Logan called it bad/dull; also not a year-guess going forward for this slot.
- **Attempt not kept:** A 52-card-deck question (answer 52) shipped briefly as v27 at 10:04 PM PT; Logan said it was too easy, so it was replaced the same night and is not in the live Worker.
- **After:** Q1 RFK Jr. / measles 5412; Q2 periodic table 118; Q3 Twelve Days 364; Q4 Phelps 23; Q5 Eiffel Tower iron pieces 18038; Q6 Henry VIII 6
- **New question:** How many iron pieces were joined to build the Eiffel Tower?
- **Answer:** 18038 pieces
- **Source:** https://en.wikipedia.org/wiki/Eiffel_Tower ("In all, 18,038 pieces were joined using 2.5 million rivets."; also "18,038 different parts needed"). Page loaded; `verify-questions.mjs 10` all 6 OK.
- **Icon / fact:** building / "They were held together with 2.5 million rivets, and no drilling was done on site: if a piece did not fit, it went back to the factory."
- **Deployed version:** `36a7d73d-6dbb-4b9e-ad7e-95366963c2e4` (v28, deployment `169672da-…`, 10:07 PM PT Nov 18)
- **Rollback version:** `a1885406-a2db-438b-8e2a-625ffee9bd24` (v26, 9:59 PM PT; Google ASN 301 fix, Day 10 Q5 still sliced bread)
- **Also this evening:** v26 added the Google ASN 301 so Search Console's Change of Address validator is not served the 200 migration page. Same Worker family as v28.
- **Notes:** Full asset flow, 0 buckets; CSS/client unchanged (`index-DG7Z2-eO.css`, `index-DiQJQGOP.js`). Homepage and live JS contain no future prompt or 18038. Today's Day 9 unchanged (guess Q6 returns 4, Q1 returns 83000). `/api/puzzle?day=10` returns "day 10 is not open (open: 9-9)". Deployed Worker content has the Eiffel prompt and 18038, the measles prompt, Google ASN routing, and neither the sliced-bread nor the 52-card prompt.
## 2026-11-18, 10:19 PM PT (America/Los_Angeles)

- **Target:** Day 10, goes live at midnight PT Thursday Nov 19, 2026 (`dateForPuzzle(10)` = 2026-11-19)
- **Slot:** Day 10 Q5 only (index 4). Q1–Q4 and Q6 unchanged.
- **Replaced:** "How many iron pieces were joined to build the Eiffel Tower?" (answer 18038). Logan wanted something more fun and picked divorced US presidents.
- **After:** Q1 RFK Jr. / measles 5412; Q2 periodic table 118; Q3 Twelve Days 364; Q4 Phelps 23; Q5 divorced US presidents 2; Q6 Henry VIII 6
- **New question:** How many US presidents have gotten divorced?
- **Answer:** 2 presidents (Ronald Reagan and Donald Trump). Count matches Logan's expectation.
- **Source:** https://legalclarity.org/can-the-president-get-a-divorce-while-in-office/ ("Only two presidents have been divorced at any point in their lives. Ronald Reagan divorced his first wife, actress Jane Wyman... Donald Trump was divorced twice..."). Page loaded; `verify-questions.mjs 10` all 6 OK (evidence regex pinned to that sentence so a JSON-LD "position: 2" could not false-pass).
- **Corroboration:** UVA Miller Center (https://millercenter.org/president/trump/family-life) says Reagan was the first US president to have been divorced and remarried, and that Trump is the only president divorced twice. CBS News likewise names Reagan as the first divorced president and Trump as having been divorced more than once. Wikipedia bios confirm Reagan–Wyman (finalized July 1949) and Trump–Ivana (1990) and Trump–Maples (1999). Widowers who remarried (Tyler, Wilson, Biden) are not divorces. Britannica and History.com pages did not load (403/404).
- **Icon / fact:** flag / "Just Ronald Reagan (from Jane Wyman) and Donald Trump (twice, before Melania). Reagan was the first."
- **Deployed version:** `ee47a7d5-acae-4da7-aad6-6c824b4fbd8e` (v29, deployment `2eb26089-…`, 10:19 PM PT Nov 18)
- **Rollback version:** `36a7d73d-6dbb-4b9e-ad7e-95366963c2e4` (v28, Eiffel Q5 + Google ASN 301)
- **Notes:** Full asset flow, 0 buckets; CSS/client unchanged (`index-DG7Z2-eO.css`, `index-DiQJQGOP.js`). Homepage and live JS contain no future prompt or Jane Wyman. Today's Day 9 unchanged (guess Q6 returns 4, Q1 returns 83000). `/api/puzzle?day=10` returns "day 10 is not open (open: 9-9)". Deployed Worker content has the divorced-presidents prompt and Wyman fact, the measles prompt, and Google ASN routing, and does not have the Eiffel, sliced-bread, or 52-card prompts.

## 2026-11-19, ~8:15 AM PT (America/Los_Angeles)

- **Target:** Day 11, goes live at midnight PT Friday Nov 20, 2026 (`dateForPuzzle(11)` = 2026-11-20)
- **Slot:** Day 11 Q1 (index 0). New question inserted at Q1; old Q1–Q5 shifted down one slot; old Q6 dropped.
- **Dropped:** "How many tiles are in a standard English-language Scrabble set?" (answer 100, unit 'tiles', icon letter, src W('Scrabble_letter_distributions'), kw 'tiles'). Restore from /tmp/questions.src.bak.* if needed.
- **Before:** Q1 Mount Rushmore 4; Q2 car battery 12; Q3 US pint 16; Q4 fathom 6; Q5 Harry Potter books 7; Q6 Scrabble tiles 100
- **After:** Q1 Musk midterm spending 446; Q2 Mount Rushmore 4; Q3 car battery 12; Q4 US pint 16; Q5 fathom 6; Q6 Harry Potter books 7
- **Story pick:** Musk saying he feels "pretty foolish" about his record midterm spending after sweeping GOP losses (Nov 18; BBC, ABC, Politico, WaPo "7 things", TheWrap). Considered: Trump's darker hair in Manila, Trump asking Marcos for MacArthur's gold baton/field marshal rank, Anthropic $107B IPO, Mullin LSU plane trip.
- **New question:** Elon Musk says he feels "pretty foolish" after bankrolling Republicans in a midterm where they then got wiped out. How many million dollars did he spend for the privilege of feeling foolish?
- **Answer:** 446 (unit 'million $')
- **Source:** https://www.bbc.com/news/articles/cm9q8j2z3gg8o ("Elon Musk says record $446m spending on US midterms was 'pretty foolish'"; "the election's top individual donor, giving $446m"). Page loaded; `verify-questions.mjs 11` all 6 OK. ABC/TheWrap say "nearly $500 million".
- **Icon / fact:** coin / "Per the BBC, a record that made him the top individual donor of the election. His takeaway: if he could rewind time, he would have spent less."
- **Deployed version:** `11b3f44c-0874-4263-a466-8ce117bfea10` (deployment `757313fd-…`, 8:05 AM PT Nov 19)
- **Rollback version:** `c267ae6d-6540-47e5-b5a3-a45d67fb4201` (previous production, deployed 7:01 AM PT Nov 19)
- **Notes:** Full asset flow, 0 buckets; client unchanged (`index-DcchST2S.js`, `index-DG7Z2-eO.css`, same as live before deploy). Homepage and live JS contain no "foolish"/446. Today's Day 10 unchanged (Q1 measles, guess returns 5412). `/api/puzzle?day=11` returns "day 11 is not open (open: 10-10)". Deployed Worker content has the Musk prompt and 446 and measles, and no Scrabble prompt.


## 2026-11-19, ~1:20 PM PT (America/Los_Angeles)

- **Target:** Day 11, goes live at midnight PT Friday Nov 20, 2026
- **Slot:** Day 11 Q1 only (replace). Q2–Q6 and Day 10 untouched.
- **Replaced:** Musk "pretty foolish" $446M question (Logan did not want it reused). Backup: /tmp/questions.src.bak.anthropic
- **After:** Q1 Anthropic IPO day-one high 115; Q2 Mount Rushmore 4; Q3 car battery 12; Q4 US pint 16; Q5 fathom 6; Q6 Harry Potter books 7
- **New question:** Anthropic priced its record IPO at $83 a share while warning that AI could end humanity. Wall Street answered by bidding it up to what high, in dollars, on day one?
- **Answer:** 115 (official intraday high $115.10, rounded to the whole dollar; unit '$', icon coin)
- **Sources:** https://www.tradingkey.com/analysis/stocks/us-stocks/262313794-anthropic-ipo-stock-pares-debut-gain-to-12-percent-tradingkey (verify-questions OK); Benzinga (403 to fetchers, read via web tool) also says it peaked at $115.10 just before noon ET. Opened $111.50, closed $97.17.
- **Deployed version:** e2e16723-085e-47b6-ba6e-cabb766e0955 (deployment 29bd883d-177b-4d4a-8281-916cedc50a9b, ~1:19 PM PT Nov 19)
- **Rollback version:** 11b3f44c-0874-4263-a466-8ce117bfea10 (Musk Q1)
- **Notes:** Client JS unchanged (index-DcchST2S.js), no new prompt or 115.10 in it. Deployed Worker has new prompt, not "pretty foolish". /api/puzzle?day=11 closed; Day 10 puzzle unchanged. .deploy session/put files deleted.

## 2026-11-20, 8:34 AM PT (America/Los_Angeles)

- **Target:** Day 12, goes live at midnight PT Saturday Nov 21, 2026 (`dateForPuzzle(12)` = 2026-11-21)
- **Slot:** Day 12 Q1 (index 0). New question inserted at Q1; old Q1–Q5 shifted down one slot; old Q6 dropped.
- **Dropped:** "In what year did Watson and Crick work out the double-helix structure of DNA?" (answer 1953, unit '', icon dna, src W('DNA'), kw 'Watson'). Pre-edit copy: `.deploy/questions.src.before-day12.mjs`. Ready source used: `.deploy/questions.src.day12-pending.mjs`.
- **Before:** Q1 light from Sun 8; Q2 king cobra 19; Q3 football field 100; Q4 Arctic tern 70900; Q5 amendments 27; Q6 Watson & Crick 1953
- **After:** Q1 Trump nap 10; Q2 light from Sun 8; Q3 king cobra 19; Q4 football field 100; Q5 Arctic tern 70900; Q6 amendments 27
- **Story pick:** Trump accused of nodding off during Xi's APEC speech at the first-ever Trump–Xi–Putin summit in Shenzhen (Guardian, HuffPost, Mirror, X trending), whose "peace declaration" mentioned neither Ukraine nor Iran. Considered: JD Vance's GTA VI "Golden Age" meme ratio (GTA already used Day 9), YMCA banquet (performers were children), $TRUMP memecoin dinner, declaration word count (221–226, ambiguous).
- **New question:** The first-ever Trump–Xi–Putin summit produced a "peace declaration" that forgot to mention either war, and Trump was accused of nodding off during Xi's speech (the White House insists he was awake). For roughly how many seconds were his eyes closed?
- **Answer:** 10 seconds (icon hourglass)
- **Source:** https://www.theguardian.com/us-news/2026/nov/19/trump-apec-asleep-china ("appeared to close his eyes for roughly 10 seconds"); `verify-questions.mjs 12` all 6 OK.
- **Icon / fact:** hourglass / "Per the Guardian, his head tilted down with hands clasped for about 10 seconds. Newsom's press office and George Conway called it a nap; the White House denied it."
- **Deployed version:** `8326b081-c314-4bdc-90ce-10b260a578c1` (v33, deployment `38a1f26b-1b42-4f0c-a07d-993a4d02a3c1`, 8:34 AM PT Nov 20)
- **Rollback version:** `e2e16723-085e-47b6-ba6e-cabb766e0955` (v32, Day 11 Anthropic IPO Q1)
- **Notes:** Logan approved the deploy in chat at 8:32 AM PT Nov 20 after the earlier 8:10 AM attempt expired. Full asset flow, 0 buckets; client unchanged (`index-DcchST2S.js`, `index-DG7Z2-eO.css`). Homepage and live JS contain no future prompt. Today's Day 11 unchanged (Anthropic IPO Q1). `/api/puzzle?day=12` returns "day 12 is not open (open: 11-11)". Deployed Worker content has the Trump summit prompt, the 10-second fact, and the Guardian source, plus the Anthropic prompt, and does not have Watson & Crick or the Musk "pretty foolish" prompt. `.deploy/session.json` and `.deploy/3-put.js` deleted.

## 2026-11-21, 8:17 AM PT (America/Los_Angeles)

- **Target:** Day 13, goes live at midnight PT Sunday Nov 22, 2026 (`dateForPuzzle(13)` = 2026-11-22)
- **Slot:** Day 13 Q1 (index 0). New question inserted at Q1; old Q1 (Mayflower) moved to Q2; Woodstock year-guess dropped (weaker: dull year-guess); Calment, maglev, starfish, General Sherman unchanged in Q3–Q6.
- **Dropped:** "In what year was the Woodstock music festival held?" (answer 1969, unit '', icon drum, src W('Woodstock'), kw '1969'). Pre-edit copy: `.deploy/questions.src.before-day13.mjs`.
- **Before:** Q1 Mayflower 102; Q2 Woodstock 1969; Q3 Calment 122; Q4 maglev 603; Q5 starfish 5; Q6 General Sherman 275
- **After:** Q1 Trump memecoin dinner 130; Q2 Mayflower 102; Q3 Calment 122; Q4 maglev 603; Q5 starfish 5; Q6 General Sherman 275
- **Story pick:** Trump's third $TRUMP memecoin dinner (Nov 22, the puzzle day itself) drew only 130 leaderboard wallets for 185 seats as the coin sank (Fortune, Reuters, Quartz, Forbes ME). Considered: GTA VI review-bombing on Metacritic (no clean number; GTA used Day 9), White House Trump–Putin–Xi "peace through strength" video (same summit as Day 12), Musk "not MAGA" (too close to Day 11's original Musk $446M story).
- **New question:** Trump's "most EXCLUSIVE invitation in the world" is back: a golf-club dinner tonight for the top 185 holders of his memecoin, which is down about 80%. How many wallets even bothered to compete for those 185 seats?
- **Answer:** 130 wallets (icon coin)
- **Source:** https://fortune.com/2026/11/17/trump-memecoin-dinner-flop-130-wallets-185-spots/ ; `verify-questions.mjs 13` all 6 OK.
- **Deployed version:** `904aa01b-ef90-479e-9b77-8afd6018fdea` (deployment `3143a49f-8d1c-4fac-82da-9453aa305073`, 8:16 AM PT Nov 21)
- **Rollback version:** `172fa58b-4034-4dfb-b575-ecf83f7fac11` (previous production, deployed 8:53 PM PT Nov 20)
- **Notes:** Full asset flow, 0 buckets; client build identical to live (`index-B0xH9Qnp.js`, `index-BazaVx4L.css`). Homepage and live JS contain no future prompt. Today's Day 12 unchanged (Trump nap Q1, guess returns 10). `/api/puzzle?day=13` returns "day 13 is not open (open: 12-12)". Deployed Worker content has the memecoin prompt and Mayflower, no Woodstock. `.deploy/session.json` and `.deploy/3-put.js` deleted.

## 2026-11-22, 12:49 AM MT / 11:49 PM PT Nov 21 (live-day swap, Logan: "Trump wallet questions should be switched to total market cap")

- **Target:** Day 13 (Nov 22, 2026), already live since the one-off midnight-MT rollover. Slot Q1 (index 0) replaced in place; Q2–Q6 unchanged.
- **Dropped:** the memecoin dinner wallets question (130 wallets for 185 seats, Fortune). Pre-edit copy: `.deploy/questions.src.before-day13-mcap.mjs`.
- **New question:** Trump hosts his memecoin's top holders at his golf club tonight, but the coin's market cap is down about 98% from its peak, to around $250 million. What was its market cap at that January 2025 peak, in dollars?
- **Answer:** 14,500,000,000 ($, icon coin). Circulating market cap (200M coins at ~$73–75), Jan 19, 2025. Not the fully diluted ~$27B+ figure (Wikipedia/CoinMarketCap/Daily Beast quote that one).
- **Sources:** Reuters, Feb 3, 2025 ("a peak of over $14.5 billion in overall market value by Jan. 19"); Fast Company, Feb 4, 2025 ("all-time high of $75.35 per token and a market cap of $14.5 billion"); CoinTab (CoinGecko data) and House Judiciary Democrats letter (May 28, 2025) repeat $14.5B. Clue: current market cap $246.2M (CoinGecko via Crypto Times, Nov 21, 2026) / $245.3M (CoinMarketCap); 1 − 0.246/14.5 = 98.3% down.
- **Repeat guard:** do not ask $TRUMP peak market cap / price / % down / dinner wallet counts again.
- **Animation:** memecoin scene reworked (coin towers + medallion, compact $ count). Registry regex `/memecoin.*market cap/i`.
- **Deployed version:** `91d4f3c8-7bf7-4c59-bd57-c0d852521c40` (deployment `fa1633df-0c40-424e-9d61-5dbb442a1a7f`, 07:49:35Z = 12:49 AM MT). Rollback `877c1089-1650-475f-9be9-d75ec7192328`.
- **Existing scores:** 1 real Day 13 score at swap time (12:35 AM MT, Q1 guess 150 wallets, which was over 130 → 0 pts, total 396). Stored row unchanged. Anyone mid-game who had answered the old Q1 keeps the client-side result, but /api/score recomputes from their guesses against the new answer, so their saved old-Q1 points become ~0.

## 2026-11-22, 9:07 AM PT (America/Los_Angeles)

- **Target:** Day 14, goes live at midnight PT Monday Nov 23, 2026 (`dateForPuzzle(14)` = 2026-11-23)
- **Slot:** Day 14 Q1 (index 0). New question inserted at Q1; old Q1 (Isner–Mahut) moved to Q2; Pac-Man ghosts dropped (same video-game category as the new Q1, and too easy); Alaska, Wadlow, Hundred Years' War, trumpet valves keep their order in Q3–Q6.
- **Dropped:** "How many ghosts chase Pac-Man in the original arcade game?" (answer 4, unit 'ghosts', icon game, src W('Pac-Man'), kw 'ghosts', ev 'four colored ghosts'). Pre-edit copy: `.deploy/questions.src.before-day14.mjs`.
- **Before:** Q1 Isner final set 138; Q2 Alaska $7.2M; Q3 Pac-Man ghosts 4; Q4 Wadlow 107; Q5 Hundred Years' War 116; Q6 trumpet valves 3
- **After:** Q1 GTA VI day-one sales $3.79B; Q2 Isner 138; Q3 Alaska 7200000; Q4 Wadlow 107; Q5 Hundred Years' War 116; Q6 trumpet valves 3
- **Story pick:** GTA VI launch week is the internet's #1 topic ("gta 6 reviews" #1 on Google Trends Nov 21–22; USA Today/Vice/memes everywhere). Take-Two said on Nov 20 that day-one retail sales hit $3.79B, the biggest entertainment launch ever (BBC, CNBC, AP). Different story and number from Day 9 (pre-launch UK days off, 83,000). Considered: Fiona the hippo's death (a death, so no), Pattinson as Bond (already used as setup in Day 10), Pope Leo hit by a rosary (no good number, Nov 16), Trump contractor EO (not absurd enough).
- **New question:** GTA VI, a game about committing crimes in Florida, made more in one day than this year's biggest movie grossed in its entire $2.5 billion theatrical run. How many dollars did it make on day one?
- **Answer:** 3,790,000,000 ($, icon game). Clue: Spider-Man: Brand New Day's $2.5B whole cinema run (BBC).
- **Source:** https://www.take2games.com/ir/news/grand-theft-auto-vi-shatters-entertainment-box-office-records ("day one retail sales* reached $3.79 billion", *company estimates through end of day Nov 19). BBC: https://www.bbc.com/news/articles/c9zr5nyv5dj2o ($3.8bn; Spider-Man $2.5bn). `verify-questions.mjs 14` all 6 OK.
- **Repeat guard:** do not ask GTA VI day-one sales / $3.79B / pre-sold units again.
- **Deployed version:** `04a64cc0-6fd1-411e-9ab1-c04ed077f168` (deployment `ca44100e-f90d-4415-9838-c7bc3a431669`, 16:07:23Z = 9:07 AM PT Nov 22)
- **Rollback version:** `91d4f3c8-7bf7-4c59-bd57-c0d852521c40` (Day 13 market-cap swap)
- **Notes:** Guarded session on 91d4f3c8, 0 asset buckets; client unchanged (`index-BRrwWMSY.js`). dist/, homepage and live JS contain no new prompt or answer. Today's Day 13 unchanged (memecoin Q1; Q2 guess returns 102). `/api/puzzle?day=14` returns "day 14 is not open (open: 13-13)". Deployed Worker content has the GTA prompt and no Pac-Man prompt. Session/put files deleted. The Day 14 answer animation for Q1 still needs to be built by the daily build.


## 2026-11-22, 10:18 PM MT / 9:18 PM PT (length trim; Logan approved the shorter Q1)

- **Target:** Day 14, still goes live at midnight PT Monday Nov 23, 2026 (`dateForPuzzle(14)` = 2026-11-23). Slot Q1 only.
- **After:** Q1 GTA VI day-one sales $3.79B (shortened prompt + fact); Q2 Isner 138; Q3 Alaska 7200000; Q4 Wadlow 107; Q5 Hundred Years' War 116; Q6 trumpet valves 3. Scoring and the answer are unchanged.
- **New question:** GTA VI's first-day sales beat the entire $2.5 billion theatrical run of 2026's biggest movie. How many dollars did it make on day one? (24 words, 134 characters; was 36 words, 194 characters.)
- **Fact:** Per Take-Two, day-one retail sales hit $3.79 billion, a record across any medium. Spider-Man: Brand New Day made $2.5 billion in theaters (BBC). (23 words, 144 characters; was 28 words, 174 characters.) Same facts as before, tightened to the 27-word / ~146-character soft max.
- **Answer:** 3,790,000,000 ($, icon game). Source unchanged (Take-Two day-one retail sales $3.79 billion; BBC for Spider-Man $2.5B).
- **Deployed version:** `9861d133-61a1-4fdf-aa1c-e07b76a002e4` (deployment `ba95eb57-145b-4069-b5fc-3002eda49aaf`, 05:18:40Z = 10:18 PM MT / 9:18 PM PT Nov 22)
- **Rollback version:** `2ecc3ccd-c749-47fc-8d32-3084b9b0470e` (OVER! flash + no auto-open How to play)
- **Notes:** Guarded session on 2ecc3ccd, 0 asset buckets; client unchanged (`index-CiUAdCa1.js` / `index-CMT390fa.css`, over-flash assets still 200). Built and deployed from a clean worktree of `829cdb0` (`/tmp/ky-d14-shorten`) so uncommitted Nov 23 animation work was not included. Today's Day 13 unchanged (memecoin Q1). `/api/puzzle?day=14` returns "day 14 is not open (open: 13-13)". `/api/review` and deployed Worker content have the shortened prompt and fact, and not the old 36-word prompt. Session/put files deleted. `daily-sets/2026-11-23.json` updated on disk (directory still untracked).

## 2026-11-23, 9:02 AM MT / 8:02 AM PT — Day 15 Q1 written, answer PROVISIONAL until market close (not yet deployed)

- **Target:** Day 15, goes live at midnight PT Tuesday Nov 24, 2026 (`dateForPuzzle(15)` = 2026-11-24). Slot Q1.
- **New question:** Nvidia forgave Jensen Huang's affair with an alleged Chinese spy and rehired him. To the nearest billion, how much market value did it add that day?
- **Answer:** provisional 888 (`billion $`, intraday Benzinga 10:30 AM ET). Will be replaced with the Nov 23 closing figure after 4 PM ET (2 PM MT), then deployed. Game bot: the Q1 text is final; the number may change by a few percent.
- **Dropped:** Tour de France stages (21). Kept Q2–Q6 = KFC, gold, Alcatraz, dog teeth, Empire State bricks (so the n24 gold/Alcatraz/bricks animations stay valid). Pre-edit copy: `.deploy/questions.src.before-day15.mjs`.
- **Status 9:47 AM MT:** run wrapped up early at the parent's request. NOT deployed; production Day 15 unchanged. Repo main tree (`scripts/questions.src.mjs`, `worker/questions.json`, `daily-sets/2026-11-24.json`) has the provisional Q1 (888). Still needed: the closing figure after 2 PM MT, a source that `verify-questions.mjs 15` can fetch, then build + deploy + verify.

## 2026-11-23, 2:35 PM MT / 1:35 PM PT — Day 15 Q1 final answer (closing figure)

- **Answer:** 952 (`billion $`), replacing the provisional 888 (Benzinga intraday). Nvidia closed Nov 23 at $165.05, up 31.48% from $125.53; The Guardian's post-close live blog (16:10 ET): "boosted the company's stock market valuation by $952bn today – lifting it from $3.03tn on Friday night to $3.977tn." Cross-check: ~24.15–24.19B shares × $39.52 = $954–956B; MarketWatch "nearly $950 billion".
- **Source:** https://www.theguardian.com/business/live/2026/nov/23/tech-sell-off-ai-stock-market-support-measures-deployed-south-korea-taiwan-china-ftse-nasdaq-latest-news-updates (`kw: valuation`, `ev: \$952bn`). `node scripts/verify-questions.mjs 15`: 6 verified, 0 need review.
- **Fact:** "The biggest one-day gain ever, more than double Microsoft's old $450 billion record. Trump called Huang a "Great Patriot and National Treasure."" (22 words, 144 characters). Question text unchanged (final).
- **Deployed version:** `81af629a-db22-4e3d-b8d2-c0e6d4fb7e4d` (deployment `11d71acf-cef3-4ff9-b619-620c3878a980`, 21:23:28Z = 2:23 PM MT / 1:23 PM PT Nov 23), from a clean worktree of `6ca2a2b`.
- **Rollback version:** `027a3c8a-3c62-4ba0-8c33-a979bd05d7bb` (scaled units; Day 15 Q1 there is still the old Tour de France question).
- **Notes:** Day 15 closed until midnight PT (`open: 14-14`); Day 14 unchanged; n24 animation chunks live.

## 2026-11-24, 9:07 AM MT / 8:07 AM PT — Day 16 Q1 (Lutnick library donation) — REPLACED 9:11 AM MT (see next entry)

- **Target:** Day 16, goes live at midnight PT Wednesday Nov 25, 2026 (`dateForPuzzle(16)` = 2026-11-25). Slot Q1 (index 0).
- **Slot:** New question inserted at Q1; old Q1–Q5 (Space Shuttle 135, chicken egg 21, rugby union 15, Edison 1879, Walt Disney Oscars 22) shifted to Q2–Q6.
- **Dropped:** old Q6 `{ q: "In 1964, 17-year-old Randy Gardner set a famous record for staying awake. How many full hours did he go without sleep?", a: 264, unit: "hours", icon: "clock", src: "https://en.wikipedia.org/wiki/Randy_Gardner_(record_holder)", kw: "hours|awake", fact: "That is 11 days and 25 minutes. Guinness stopped accepting stay-awake attempts in 1997 because they are dangerous." }`. Pre-edit copy: `.deploy/questions.src.before-day16.mjs`.
- **New question:** Trump reportedly nearly fired Howard Lutnick over his Epstein island visit, until an eight-figure library gift. How many million dollars saved his job? (23 words, 151 characters)
- **Answer:** 25 (`million $`, icon coin). Clue: "eight-figure" bounds it to 10–99.
- **Fact:** Trump reportedly told meetings the only reason he tolerated Lutnick's "bulls---" was that Lutnick "gave me" $25 million. (20 words, 122 characters)
- **Source:** https://www.ms.now/rachel-maddow-show/maddowblog/lutnick-trump-presidential-library-huang-nvidia-epstein (quotes WSJ: "made a $25 million donation to Trump's presidential library, and Trump stopped talking about replacing Lutnick"; `kw: library`, `ev` on that phrase). Backup: Mediaite on Maggie Haberman confirming the WSJ report (Nov 22). `verify-questions.mjs 16`: 6 verified, 0 need review.
- **Why this story:** Biggest non-Huang story of Nov 22–24 (Huang reinstatement already used for Day 15). X post counts for "Lutnick": ~15k Nov 22, ~24.5k Nov 23, ~9.6k by 9 AM MT Nov 24; WSJ scoop confirmed by NYT's Haberman, covered by MS NOW, Mediaite, IBTimes. Runner-up: Giuliani Medal of Freedom (ceremony Nov 24, ~6k posts).
- **Repeat guard:** do not ask Lutnick's $25M library donation / Epstein island visit again.
- **Deployed version:** `ffc446c7-0b3d-4e7a-ba09-684fa3171765` (deployment `e5d0b24b-378f-46f8-9dee-4699cd0e2413`, 16:07:07Z = 9:07 AM MT / 8:07 AM PT Nov 24)
- **Rollback version:** `868c4662-28af-4148-b7f9-347c6cbdcce5` (/players day-1 return metric)
- **Notes:** Full asset flow, 0 buckets; client unchanged (`index-B75RmFfC.js` / `index-Bi_BR1Sh.css`), dist/, homepage and live JS contain no "Lutnick". `/api/health` ok, 30 days. Today's Day 15 unchanged (Huang Q1; Q3 gold guess returns 79). `/api/puzzle?day=16` and `/api/guess` day 16 return "day 16 is not open (open: 15-15)". Deployed Worker content has the Lutnick prompt and no Randy Gardner prompt. Session/put files deleted. No daily-sets/2026-11-25.json existed; any Day 16 answer animation for Q1 still needs to be built by the daily build.

## 2026-11-24, 9:11 AM MT / 8:11 AM PT — Day 16 Q1 swapped: Lutnick → Hunger Games overseas opening

- **Why:** Logan (via Game bot): Trump and Jensen Huang questions are fine, just not every day. Day 15 Q1 is already Nvidia/Huang, so Day 16 needed a different subject.
- **Target:** Day 16, live at midnight PT Wed Nov 25, 2026. Slot Q1 only; Q2–Q6 unchanged (Space Shuttle 135, chicken egg 21, rugby union 15, Edison 1879, Walt Disney Oscars 22). Randy Gardner stays dropped. Pre-edit copy: `.deploy/questions.src.before-day16-swap.mjs`.
- **Replaced:** the Lutnick $25M library-donation Q1 (full text in the entry above). Repeat guard on Lutnick still stands.
- **New question:** The new Hunger Games film opened to $120 million in North America. To the nearest million, how many dollars did it make overseas that weekend? (25 words, 142 characters)
- **Answer:** 105 (`million $`, icon film). Clue: $120M domestic; franchise openings run roughly 45–55% overseas.
- **Fact:** That made $225 million worldwide, Lionsgate's biggest opening of 2026, from 84 overseas markets, despite GTA VI launching the same week. (21 words, 136 characters)
- **Sources:** https://deadline.com/2026/11/box-office-global-hunger-games-sunrise-on-the-reaping-1237230714/ ("minted $225M around the globe, $105M from 40,000 screens in 84 territories"; `kw: territories`, `ev` on that phrase). Cross-checks: Screen Daily Nov 23 (3-day world $225m, int'l $105m, 84 territories; Lionsgate's biggest 2026 opening), Variety ($120 million domestic debut), EW/TheWrap ($225M global). `verify-questions.mjs 16`: 6 verified, 0 need review.
- **Repeat check:** no Hunger Games / Lionsgate / box-office-opening question in the bank or log; answer 105 unused elsewhere (225 would have repeated Venus Day 18, 120 the basketball rim and Wright Flyer). GTA VI is only mentioned in the fact.
- **Deployed version:** `f3ba4cab-a021-4be8-b343-42087d020134` (deployment `47221eda-c9e2-44e8-a869-a2e03f887bd6`, 16:11:54Z = 9:11 AM MT / 8:11 AM PT Nov 24)
- **Rollback version:** `ffc446c7-0b3d-4e7a-ba09-684fa3171765` (Lutnick Q1)
- **Notes:** Full asset flow, 0 buckets; client unchanged (`index-B75RmFfC.js`); dist/, homepage and live JS contain no "Hunger Games". `/api/health` ok, 30 days. Today's Day 15 unchanged. `/api/puzzle?day=16` returns "day 16 is not open (open: 15-15)". Deployed Worker content has the new prompt and neither "Lutnick" nor "Randy Gardner". Session/put files deleted. `daily-sets/2026-11-25.json` regenerated: 6 entries, Q1 = the Hunger Games question.

## 2026-11-25, 9:05 AM MT / 8:05 AM PT — Day 17 Q1 (Trump turkey pardon: "what the hell happened" in the midterms)

- **Target:** Day 17, goes live at midnight PT Thursday Nov 26, 2026 (Thanksgiving; `dateForPuzzle(17)` = 2026-11-26). Slot Q1 (index 0).
- **Slot:** New question inserted at Q1; old Q1–Q5 (tarot 78, blue whale 190, Leningrad 872, Fahrenheit 451, Everest 8849) shifted to Q2–Q6.
- **Dropped:** old Q6 `{ q: "How many regular-season points did Michael Jordan score in his NBA career?", a: 32292, unit: "points", icon: "ball", src: "https://en.wikipedia.org/wiki/Michael_Jordan", kw: "regular season|points", fact: "He won ten NBA scoring titles, a league record." }`. Pre-edit copy: `.deploy/questions.src.before-day17.mjs`.
- **New question:** Pardoning a turkey, Trump asked what "the hell happened" in the midterms. Somebody explain: how many Senate seats did Democrats flip? (21 words, 134 characters)
- **Answer:** 9 (`seats`, icon flag). Clue: they needed a net four to take the Senate, and it was a landslide.
- **Fact:** The most in nearly 70 years, giving Democrats a 56–44 Senate majority. The pardoned turkeys, Freedom and Feathers, retire to Texas A&M. (23 words, 136 characters)
- **Sources:** number: https://www.yahoo.com/news/politics/article/final-2026-midterm-election-results-democrats-reach-258-house-seats-their-most-since-1992-as-foxx-concedes-in-north-carolina-what-they-can-and-cant-do-next-182515399.html ("Mary Peltola's victory in Alaska gave Democrats their ninth flipped seat of the 2026 midterm elections, the most in nearly 70 years"; "56 seats to the GOP's 44"; `kw: flipped`, `ev: ninth flipped seat`). Cross-check: AP "Democrats flipped 9 US Senate seats — the most in almost 70 years" (apnews.com/article/senate-democrat-flip-alaska-aa623c1c32cb493c21633a1a6a140578; blocks fetchers). Quote: HuffPost Nov 25 (https://www.huffpost.com/entry/donald-trump-last-election-question_n_6b0686dee4b03d228360fba3, "I don't know what the hell happened with this last election, can somebody please explain it to me?"); AP turkey-pardon story (Freedom and Feathers retire to Texas A&M). `verify-questions.mjs 17`: 6 verified, 0 need review.
- **Why this story:** The most-mocked moment of Nov 24–25: HuffPost, The Poke, TAG24 "internet blows up", Guardian, AP, Roll Call; X news cluster "Trump Questions Midterm Losses at Turkey Pardon Ceremony"; lands on Thanksgiving. Recent Q1s: D14 GTA VI, D15 Huang, D16 Hunger Games, so Trump is fine today. Skipped: Huang-return memes / Nvidia $25M ballroom donation (Huang used D15), Smithsonian plan seen on a Metro laptop (less buzz), Trump Jr.-linked $15B Hadrian loan (figure disputed by Pentagon), Iowa lead-dust detonation (health risk, not a punchline).
- **Repeat check:** no turkey-pardon / Senate-flip question in the bank, daily-sets, or log. Nearest: D11 Musk's $446M midterm spending (different story and number). Answer 9 has no current-events precedent (appears only in evergreen Qs: Beethoven symphonies, Rings of Power, justices, etc.).
- **Repeat guard:** do not ask about the Senate flips (9) / 56–44 majority or Trump's turkey-pardon "what the hell happened" remark again.
- **Deployed version:** `f51f158e-14eb-4fac-8c9f-d5336a7dffbf` (deployment `910ff2b8-3901-4100-a9b2-45aa0986f41d`, 16:04:02Z = 9:04 AM MT / 8:04 AM PT Nov 25)
- **Rollback version:** `19169976-6eae-4f61-8184-2cfff0f49f4d` (SEO crawl fixes; Day 17 Q1 there = tarot, Jordan still Q6)
- **Notes:** Built and deployed from a clean worktree of `c8f0230` plus only this Day 17 edit (live Worker module sha256 matched the HEAD build exactly before deploy), because the main tree has an uncommitted, undeployed Day 23 change (Genesis/Sudoku/DynaTAC/Saturn V → Molasses/Mike the chicken/bitcoin pizza/Roy Sullivan); that change is still NOT in production and still uncommitted. Committed as `02b952b` on master (Day 17 only). Guarded session on 19169976, 0 asset buckets; client unchanged (`index-BnbBKEXt.js`); dist/, homepage and live JS contain no new prompt. `/api/health` ok, 30 days. Today's Day 16 unchanged (Hunger Games Q1; Q2 guess returns 135). `/api/puzzle?day=17` and `/api/guess` day 17 return "day 17 is not open (open: 16-16)". Deployed Worker content has the new prompt and no Jordan prompt. Session/put files deleted. `daily-sets/2026-11-26.json` written: 6 entries, Q1 = this question. Day 17 Q1 answer animation still needs to be built by Game bot.


## 2026-11-26, 9:20 AM MT / 8:20 AM PT — Day 18 Q1 (Macy's 100th parade postponed by wind)

- **Target:** Day 18, goes live at midnight PT Friday Nov 27, 2026 (`dateForPuzzle(18)` = 2026-11-27). Slot Q1 (index 0).
- **Slot:** New question inserted at Q1; Breaking Bad (62) → Q2, Germany borders (9) → Q3, Mandela (27) → Q4, White House rooms (132) → Q5, Hollywood Sign (45) → Q6.
- **Dropped:** old Q2 `{ q: 'How many justices sit on the US Supreme Court?', a: 9, unit: 'justices', icon: 'scroll', src: W('Supreme_Court_of_the_United_States'), kw: 'justices', fact: 'The number has been nine since 1869. It once was as low as six.' }` (too easy per taste rule 3, and duplicated the Germany answer 9). Pre-edit copy: `.deploy/questions.src.before-day18.mjs`.
- **New question:** In 102 years, the Macy's parade was never postponed. Then came wind. NYC rules ground its balloons once sustained winds top how many mph?
- **Answer:** 23 (`mph`, icon balloon). Clue: players know rough wind speeds; forecast was 30–40 mph sustained.
- **Fact:** Gusts up to 65 mph were forecast. Its only cancellations were 1942–44, when WWII needed the balloon materials.
- **Sources:** https://www.nbcnews.com/news/us-news/macys-thanksgiving-day-parade-weather-delay-rcna611355 ("City regulations mandate balloons can't fly if sustained winds exceed 23 mph"; `kw: sustained winds`, `ev: exceed 23 mph`). Cross-check: FOX 5 NY (https://www.fox5ny.com/news/macys-thanksgiving-day-parade-balloons-grounded-nyc-high-winds: "cannot fly if sustained winds exceed 23 mph or wind gusts surpass 34 mph"); AP "Bad weather postpones Macy's Thanksgiving Day Parade for first time ever". `verify-questions.mjs 18`: 6 verified.
- **Gate:** check-candidates PASS (0 failures, 0 warnings). Taste rules: hook/picturable balloons PASS; estimable (wind speeds) PASS; not too easy PASS; mainstream PASS; wording short, one definite answer PASS; repeat/variety PASS (no parade/balloon/wind question in bank or log; not Trump/Huang after D17 Trump).
- **Why this story:** Biggest buzz of Nov 25–26: X posts for "Macy's parade" ~28k Nov 25, ~38k by 9 AM MT Nov 26 (vs Palmer Luckey seastead ~3.8k, Miley Cyrus wedding fading); AP/NBC/NPR/Axios/AccuWeather lead stories; NBC airing last year's parade on Thanksgiving. Skipped: Trump's 14-country tariffs (less absurd), Trump's 35-post Putin/Xi photo spree (same summit as D12 Q1), Palmer Luckey SLAB seastead (Nov 18, low buzz), Musk "adopted Loki" (likely fabricated), Iowa lead detonation (health risk).
- **Repeat guard:** do not ask about the 2026 Macy's parade postponement / 23 mph balloon wind limit again.
- **Deployed version:** `15aed6c3-caab-4848-a9a6-b6e19d85e05f` (via wrangler OAuth fallback from clean worktree of `50b23d2`; Cloudflare connector signed out)
- **Rollback version:** `5777fc19-8054-45ff-b9df-593a12335762` (review round 4)
- **Notes:** Client unchanged (`index-BnbBKEXt.js`); dist/ and homepage contain no new prompt. `/api/health` ok, 30 days. Today's Day 17 unchanged (turkey-pardon Q1; Q2 guess returns 78). `/api/puzzle?day=18` and `/api/guess` day 18 return "day 18 is not open (open: 17-17)". www 301 intact. `daily-sets/2026-11-27.json` regenerated: 6 entries, Q1 = this question. Day 18 Q1 answer animation needs to be built by Game bot.

## 2026-11-26, 9:11 AM MT / 8:11 AM PT — move Macy's parade Q1 from Day 18 to Day 17 (today)

- **Target:** Day 17, already live (Thu Nov 26, 2026). Slot Q1 (index 0). Logan: "Switch that in for today’s first question" / "So perfect for today".
- **Day 17:** parade wind-limit question (23 mph, icon balloon, NBC News + FOX 5 NY) replaces the turkey-pardon Senate-flips Q1 (9 seats). Q2–Q6 unchanged (tarot 78, blue whale 190, Leningrad 872, Fahrenheit 451, Everest 8849).
- **Day 18 Q1 placeholder:** today's Senate-flips Q1 and the dropped Supreme Court justices question both answer 9, which would duplicate Day 18's Germany borders (9), so neither was used as Day 18 Q1. Restored the pre-50b23d2 Day 18 lineup instead: Breaking Bad (62) as Q1, Supreme Court justices (9) back as Q2 (its old slot; still too easy and still duplicates Germany's 9), then Germany, Mandela, White House, Hollywood. **Question Bot should replace Day 18 Q1 tonight** with a new current-events question; if it inserts a Q1, drop Supreme Court again for the same reasons as this morning.
- **Repeat guard:** still do not ask about the 2026 Macy's parade postponement / 23 mph balloon wind limit again (now used as Day 17 Q1). The Senate-flips / turkey-pardon question is no longer in the bank; its earlier repeat guard still stands.
- **Animations:** no parade (or turkey-pardon) scene is registered in `src/anim/index.js` (SCENES ends at 2026-11-25). The default voxel stack animation plays for today's Q1. A Day 17 Q1 parade animation still needs to be built by Game bot. Uncommitted n26/n27 scene files were not shipped.
- **Player impact:** results are stored locally by question index; `/api/score` is INSERT OR IGNORE and rescores all six guesses against the current bank if the player has not finished yet. 37 players had already finished Day 17 before the swap (first 1:38 AM MST, last 8:52 AM MST); their official scores stay locked on the Senate Q1 (answer 9). If they reload, the results/reveal can show the new parade prompt and `mph` unit next to their stored Senate answer/fact. Mid-progress players who already answered Q1 and then finish would have that guess rescored against 23. Players who had not yet answered Q1, or who refresh before guessing, get the parade question.
- **Deployed version:** `37cd59a3-2114-4f5d-97f9-77260ba422e6` (via wrangler OAuth fallback from clean worktree `/tmp/ky-d17parade` of `d707e6e`; Cloudflare connector signed out). 16:11:08Z = 9:11 AM MT / 8:11 AM PT.
- **Rollback version:** `15aed6c3-caab-4848-a9a6-b6e19d85e05f` (Day 18 parade Q1; today's Q1 was still Senate-flips).
- **Notes:** Client unchanged (`index-BnbBKEXt.js` / `index-D_Jq6wc6.css`); 0 new asset buckets. Scoring logic unchanged. No D1 schema changes. `/api/health` ok, 30 days. `/api/puzzle?day=17` serves the parade question (unit mph, icon balloon, no answers); Q2 guess still 78. `/api/puzzle?day=18` returns "day 18 is not open (open: 17-17)". www and old host 301 intact. `daily-sets/2026-11-26.json` and `2026-11-27.json` regenerated and committed. `tests/e2e.mjs` DAY=17 BASE=https://kytheros.app ALL PASSED (answers 23, 78, 190, 872, 451, 8849); `LIVE=1 tests/migrate-local.mjs` ALL PASS; test rows deleted (2 scores, 3 clicks, 2 shares).

## 2026-11-26, ~10:50 AM MT / 9:50 AM PT — Day 18 Q1 rewritten (Super Mario Bros. auction record) + Supreme Court replaced

- **Target:** Day 18, live midnight PT Fri Nov 27, 2026. Q1 = new current-events question; Q2 = replacement for the Supreme Court question.
- **Before (placeholder):** Q1 Breaking Bad 62; Q2 Supreme Court 9; Q3 Germany 9; Q4 Mandela 27; Q5 White House 132; Q6 Hollywood 45. Pre-edit copy: `.deploy/questions.src.before-day18-mario.mjs`.
- **After:** Q1 Super Mario Bros. auction 97; Q2 baseball stitches 108; Q3 Germany 9; Q4 Mandela 27; Q5 White House 132; Q6 Hollywood 45. Q3–Q6 stay at their indexes. Dropped Breaking Bad (62) only to keep six questions (Supreme Court was replaced in place, so a seventh would have appeared).
- **New Q1:** A used, opened 1985 Super Mario Bros. with its box and manual just set an auction record. To the nearest thousand dollars, what did it sell for?
- **Answer:** 97 (`thousand $`, icon game): $96,875 at Heritage Auctions' Nov 20–21 Video Games Signature Auction, reported Nov 25.
- **Fact:** It is the most ever paid for a complete-in-box video game. A sealed copy at the same auction went for $131,250.
- **Sources:** https://www.upi.com/Odd_News/2026/11/25/super-mario-bros-heritage-auctions/8461795632257/ (UPI, Nov 25); https://boingboing.net/2026/11/25/super-mario-bros-complete-in-box-record.html (Boing Boing, Nov 25); also pro-gamer.gg (fetch-checked, "$96,875"). UPI and Boing Boing block scripted fetch, so the entry uses `manual`.
- **New Q2:** How many red stitches hold the cover on a regulation baseball, counting each double stitch as one? Answer 108 (`stitches`, icon ball). Fact: Count both threads and it is 216. Major League Baseball standardized the design in 1934.
- **Q2 sources:** Wikipedia "Baseball (ball)" ("There are 108 stitches on a regulation baseball", verify-questions OK); Children's Museum of Indianapolis (https://www.childrensmuseum.org/stories/why-baseball-red-stitching: "1934 ... 108 double-stitches of waxed red thread").
- **Gate:** check-candidates 0 failures, 0 warnings. Taste rules: Q1 hook/fun (a played copy of Mario worth a car) PASS; estimable (players know old games sell for thousands) PASS; not too easy (nobody knows the price) PASS; mainstream (Mario) PASS; units scaled naturally ("97 thousand $"), question 26 words / 143 chars PASS; repeat/variety PASS (no Mario auction in bank or log; only an unrelated Mario-levels bank question; not Trump/Huang). Q2: visualizable everyday object, picturable and surprising PASS; not too easy PASS; no near repeat (Wiffle ball Day 27 and soccer ball Day 29 are ball facts but far away; no baseball in bank) PASS; one definite answer (double stitch counting stated) PASS.
- **Repeat guard:** do not ask about the Nov 2026 Super Mario Bros. auction record / $96,875 again, or baseball stitch count.
- **Animations:** Game bot's registry needs new scenes for Q1 (Mario auction) and Q2 (baseball stitches). Q3–Q6 unchanged in position.
- **Deployed version:** `c9b28f9e-f09f-4d2a-bee0-044bbfb96fb9` (wrangler OAuth from clean worktree of `47d49f5`, 17:18:51Z = 10:18 AM MT / 9:18 AM PT Nov 26; Cloudflare connector signed out). **Rollback version:** `26af0b9e-b0f4-4d42-9890-589ce2fbc799` (placeholder Day 18 lineup). `/api/health` ok (30 days); `/api/puzzle?day=17` serves today's parade Q1 unchanged; day 18 returns "not open (open: 17-17)"; homepage and live client JS contain no Mario/baseball text; www 301 intact. No D1 changes; no e2e rows written. `daily-sets/2026-11-27.json` regenerated (6 entries, Q1 Mario, Q2 baseball).

## 2026-11-26, ~11:40 AM MT / 10:40 AM PT — Day 18 Q1 swapped: Mario auction → Avengers: Doomsday trailer views

- **Why:** Logan (via Game bot) did not like the Super Mario Bros. auction Q1 (97 thousand $). No reason was given. He then approved the Avengers: Doomsday trailer-views replacement before it shipped.
- **Target:** Day 18, live midnight PT Fri Nov 27, 2026. Slot Q1 only; Q2–Q6 unchanged (baseball stitches 108, Germany 9, Mandela 27, White House 132, Hollywood 45). Pre-edit copy: `.deploy/questions.src.before-day18-avengers.mjs`.
- **Replaced:** "A used, opened 1985 Super Mario Bros. with its box and manual just set an auction record. To the nearest thousand dollars, what did it sell for?" (97 thousand $). Repeat guard on the Mario auction still stands.
- **Taste:** Logged in taste-log.md as "Mario auction $97K Q1 rejected (via Game bot, no reason given)". Tightened taste-rules.md rule 8 to cover collectible auction prices and one-off sale-price guesses (file still ~1 page, 773 words).
- **New question:** The final Avengers: Doomsday trailer just set a Disney record. To the nearest million, how many views did it get in its first 24 hours? (25 words, 133 characters)
- **Answer:** 563 (`million views`, icon film). Clue: a final Marvel trailer in the hundreds of millions; it also beat the film's own teaser (503 million).
- **Fact:** It's the most-viewed Disney trailer ever, and second all-time behind Spider-Man: Brand New Day's 718 million. (16 words, 109 characters)
- **Sources:** https://www.cbc.ca/news/entertainment/avengers-doomsday-trailer-9.7436106 (CBC, Nov 25: "generated 563 million views in the first 24 hours"; `kw: views`, `ev: 563 million`). Cross-check: Deadline, Nov 24 (https://deadline.com/2026/11/avengers-doomsday-final-trailer-viewership-record-1237232943/), WaveMetrix data.
- **Gate:** check-candidates PASS (0 failures, 0 warnings). Taste rules: hook/surprise PASS; estimable PASS; not too easy PASS; mainstream (Avengers) PASS; wording/length PASS; not a dollar-price or auction guess PASS; repeat/variety PASS (no trailer-view or Doomsday question in bank or log; unvoted Endgame runtime is a different question; Day 16 Hunger Games is box-office dollars, with the Day 17 parade in between; 563 unused; not Trump/Huang).
- **Repeat guard:** do not ask about the Nov 2026 Avengers: Doomsday trailer view count / 563 million again.
- **Animations:** Game bot needs a new Q1 scene (Avengers trailer). Q2–Q6 stay in place; baseball and the existing Q3–Q6 scenes should still match. Built from HEAD `962b049` so the registered Day 18 animation files are not dropped.
- **Deployed version:** `86cead88-ab5f-4556-9418-352cc1f5f3ed` (wrangler OAuth from a clean worktree of `364c0b9`, which is on top of `962b049` / live `9937a9fc`, so Game bot's Day 18 animation files stayed in the build; 18:36:55Z = 11:36 AM MT / 10:36 AM PT Nov 26). **Rollback version:** `9937a9fc-802d-4928-9750-9a6f8eb3c31f` (Mario Q1 + baseball/Q3–Q6 anims). `/api/health` ok (30 days); `/api/puzzle?day=17` still serves today's parade Q1 with Q2–Q6 unchanged; day 18 returns "not open (open: 17-17)"; homepage and live client JS contain no Avengers/Mario prompt or 563; www 301 intact. No D1 changes. `daily-sets/2026-11-27.json` regenerated (6 entries, Q1 Avengers, Q2 baseball).

## 2026-11-27, 9:05 AM MT / 8:05 AM PT — Day 19 Q1 (Musk pledges two SpaceX shares to every US kid)

- **Target:** Day 19, live midnight PT Sat Nov 28, 2026 (`dateForPuzzle(19)` = 2026-11-28). Slot Q1 (index 0). Pre-edit copy: `.deploy/questions.src.before-day19-musk.mjs`.
- **Before:** Q1 Taylor Swift Eras shows 149; Q2 US AC Hz 60; Q3 Declaration signers 56; Q4 Greek letters 24; Q5 Nike swoosh $35; Q6 hummingbird bpm 1260.
- **After:** Q1 Musk SpaceX gift 18 (billion $); Q2 Eras 149; Q3 Hz 60; Q4 Declaration 56; Q5 Greek 24; Q6 hummingbird 1260. **Dropped:** Nike swoosh ($35) instead of the default Q6, so the day doesn't carry two dollar questions (rule 16); restore it to a later day if wanted.
- **New question:** Elon Musk, America's new rich uncle, pledged two SpaceX shares to every US kid. To the nearest billion dollars, what is the gift worth? (24 words, 135 characters)
- **Answer:** 18 (`billion $`, icon rocket). Clue: ~72 million US minors × a SpaceX share price.
- **Fact:** Axios: about 72 million US kids at SpaceX's Wednesday price, roughly triple Michael Dell's gift. Musk says he'll add a share every year. (23 words, 136 characters)
- **Sources:** https://www.aljazeera.com/economy/2026/11/26/musk-pledges-two-spacex-shares-for-every-us-child (Reuters via Al Jazeera, Nov 26: "worth a total of about $18bn"; `ev: \\$18bn`). src2: https://www.axios.com/2026/11/26/musk-spacex-shares-trump-accounts ("$18 billion-plus giveaway"; "around $18.35 billion" with ~72 million minors at Wednesday's close).
- **Why this story:** biggest billionaire-antics story of Nov 26–27: ~72k X posts on "SpaceX shares" + kids since Nov 26 (vs ~6.3k Eagles–Cowboys comeback, ~1.8k Trump Thanksgiving post, ~0.5k Iger book); Bloomberg, Guardian, Axios, CNBC, Reuters/Al Jazeera. Runner-up: Trump's 461-word Thanksgiving grievance post (Reuters) — unused, still available.
- **Gate:** check-candidates 0 failures (warnings: src2 now added; names Musk/America/Space appear in log — different stories: Huang petition, $446M midterm spending). Taste: hook/absurd PASS; estimable (kids × share price) PASS; not too easy PASS; mainstream PASS; wording/length PASS; scaled unit PASS; repeat/variety PASS (no SpaceX-share/Trump Accounts/Dell question in bank or log; 18 not used nearby; Day 18 Q1 was AI data centers, not Musk). verify-questions 19: 6/6 OK.
- **Repeat guard:** do not ask about Musk's Nov 2026 SpaceX-shares-for-every-child pledge / $18 billion again.
- **Animations:** Day 19 Q1 needs a new scene (Musk / SpaceX shares); Q2–Q6 shifted down one slot (Nike dropped). `daily-sets/2026-11-28.json` regenerated.
- **Deployed version:** `11db5534-648d-4e36-9d42-fcb9d0c82005` (wrangler OAuth from clean worktree of `3020464` with .deploy-lock; 16:03:03Z = 9:03 AM MT). **Rollback version:** `5f66720c-b53f-4030-9aa5-90ea819a0dac`.
- **Verified:** /api/health ok (30 days); /api/puzzle?day=18 unchanged (no answers); day=19 "not open (open: 18-18)"; POST /api/guess day 18 Q1 guess 8 → 150 pts; /api/today?day=18 200; homepage and live index-BVlshX7F.js contain no new prompt or answer; dist had no leak.

## 2026-11-27, ~9:30 AM MT / 8:30 AM PT — Day 19 Q1 restored to Nike swoosh ($35); Musk SpaceX shares removed

- **Target:** Day 19, live midnight PT Sat Nov 28, 2026 (`dateForPuzzle(19)` = 2026-11-28). Slot Q1 (index 0). Pre-edit copy: `.deploy/questions.src.before-day19-nike.mjs`.
- **Reason:** Logan, relayed through Game bot at 9:23 AM MT, prefers the Nike swoosh ($35) question over the Musk SpaceX shares Q1. Musk is showing up too much; he wants more variety.
- **Before:** Q1 Musk SpaceX gift 18 (billion $); Q2 Eras 149; Q3 Hz 60; Q4 Declaration 56; Q5 Greek 24; Q6 hummingbird 1260.
- **After:** Q1 Nike swoosh $35; Q2 Eras 149; Q3 Hz 60; Q4 Declaration 56; Q5 Greek 24; Q6 hummingbird 1260. **Removed entirely:** the Musk SpaceX-shares-for-every-child question (18 billion $). Q2–Q6 unchanged (varied mix; no Musk/SpaceX/Tesla; no topic overlap with live Day 18). Day 18 (today) and Logan's Day 18 edits were not touched.
- **Restored question:** How much did Nike pay for its swoosh logo in 1971? (11 words, 50 characters)
- **Answer:** 35 (`$`, icon shoe).
- **Fact:** A design student drew it. In 1983 Phil Knight gave her a gold Swoosh ring with a diamond and 500 shares of Nike stock. (24 words, 118 characters)
- **Sources:** https://en.wikipedia.org/wiki/Swoosh ("For her services, the company paid her $35"; 1983 gold Swoosh ring with a diamond and 500 shares). src2: https://about.nike.com/en/magazine/nike-swoosh-logo-history (Nike Archives, Oct 2 2025: "Davidson sent Knight an invoice for $35."). Also consistent with Reuters fact-check and ESPN/Carolyn Davidson.
- **Gate:** check-candidates 0 failures, 0 warnings. Taste vs notes: (1) hook/quirky story PASS; (2) estimable and hard but everyone has a shot PASS; (3) not too easy PASS; (4) handle (1971 student design fee) PASS; (5) already a listed sweet-spot story PASS; (6) mainstream brand PASS; (7) n/a; (8) deal/auction prices are weak unless a famous story carries them — this is the cited exception PASS; (9–10) not a year-guess PASS; (11) length PASS; (12) "swoosh logo" is plain PASS; (13) unit `$` natural PASS; (14) definite 35 PASS; (15–16) no Nike/swoosh repeat in the bank; Day 18 money questions are Black Friday spend and Holmes restitution, not a logo fee; Day 18–19 topics otherwise distinct (AI data centers, Chicago murders, Black Friday, DWTS, JFK, Holmes vs logo, Eras Tour, AC Hz, Declaration, Greek alphabet, hummingbird) PASS; (17) Q1 subjects varied (Day 18 is AI data centers, not a personality) and removes a frequent-Musk repeat PASS. verify-questions 19: 6/6 OK.
- **Taste rules:** rewrote `taste-rules.md` (still ~2 pages) and logged in `taste-log.md`: avoid the same personality (e.g. Musk) appearing often; keep Q1 subjects varied.
- **Repeat guard:** do not ask about Musk's Nov 2026 SpaceX-shares-for-every-child pledge / $18 billion again.
- **Animations:** Day 19 Q1 needs a Nike swoosh scene (Game bot). Q2–Q6 stay in the same slots. `daily-sets/2026-11-28.json` regenerated.
- **Deployed version:** `5654979c-6048-42ee-ac76-f4b35f5ceeb2` (deployment `58b857e2-9781-45d7-afa5-e738ec9cd6ed`, wrangler OAuth from clean worktree of `59b79af` with .deploy-lock; 16:40:20Z = 9:40 AM MT). **Rollback version:** `11db5534-648d-4e36-9d42-fcb9d0c82005` (Day 19 Musk SpaceX shares Q1).
- **Verified:** /api/health ok (30 days); /api/puzzle?day=18 identical to the pre-deploy snapshot (same six questions, answers hidden, date 2026-11-27); day=19 "not open (open: 18-18)"; /api/today?day=18 200; homepage and client unchanged (`index-BVlshX7F.js` / `index-CngAJu1y.css`); "No updated asset files to upload"; no CSS/scoring/results-screen changes. Uncommitted Game bot Day 19 anim registry lines were left in the main tree and were not deployed.

## 2026-11-27, ~10:15 AM MT — Day 19 Q3 Europe 50 Hz; Q4 shower (from Day 27); Hercules backfill

- **Target:** Day 19, live midnight PT Sat Nov 28, 2026. Q3 (index 2) and Q4 (index 3). Pre-edit copy: `.deploy/questions.src.before-day19-europe-q4.mjs`.
- **Q3:** Logan, via Game bot at 10:12 AM MT, wanted the household AC question changed from the United States (60 Hz) to Europe (50 Hz), keeping the phrase "frequency of household AC electricity" so the n28-achertz registry still matches.
  - **Question (exact):** What is the frequency of household AC electricity in Europe? (10 words, 60 characters)
  - **Answer:** 50 (`Hz`, icon bolt)
  - **Fact:** Per the VDE, Germany and most other European countries use 230 volts at 50 Hz. The United States uses 60 Hz. (21 words, 108 characters)
  - **Sources:** https://en.wikipedia.org/wiki/Mains_electricity_by_country (European countries listed at 50 Hz). src2: https://www.vde.com/topics-en/consumer-protection/power-supply-and-security-when-traveling ("In Germany and most other European countries, 230 volts at a mains frequency of 50 hertz (Hz) is standard.")
- **Q4:** One-off swap of the Declaration signers question (56) for a later-day 5★ question that is not US, Musk, or money, and does not overlap Day 18/19 topics. Moved Day 27 Q2, "To the nearest gallon, how much water does an average shower use?" (17 gallons, LOVE 5★), into Day 19 slot 3. No new "less USA-centric" or "no US-history" taste rule; logged only as a one-off in taste-log.md.
- **Backfill:** Day 27 Q2 is now "According to Greek myth, how many labors did Hercules have to complete?" Answer: 12 labors. Sources: Wikipedia Labours of Hercules ("fixed cycle of twelve labours"); Britannica Labours of Hercules (cycle of 12). check-candidates PASS; verify-questions D27 6/6 OK.
- **Unchanged:** Day 18 (today) and Logan's Day 18 edits; Day 19 Q1 Nike, Q2 Eras Tour, Q5 Greek alphabet, Q6 hummingbird. No other bank reflow. taste-rules.md not changed.
- **Gate:** check-candidates 0 failures, 0 warnings (Europe Q3 + Hercules fill). Taste vs notes for Q3: Logan requested; estimable, not too easy, mainstream, length PASS; no other Hz question left in the bank. Shower already a 5★ everyday estimate, no topic overlap with Day 18 or the rest of Day 19. verify-questions 19: 6/6 OK (Q4 manual, previously verified against NMSU + EPA).
- **Animations:** n28-achertz still matches Q3 via "frequency of household AC electricity". Day 19 Q4 needs a shower scene (Game bot). `daily-sets/2026-11-28.json` regenerated.
- **Deployed version:** `dce03891-cc54-45c6-866f-b7b792865b6d` (deployment `1ca638d7-b4aa-4691-93ac-af3ba248676e`, wrangler OAuth from clean worktree of `69c0bb0` with .deploy-lock; 17:20:25Z = 10:20 AM MT). **Rollback version:** `cc9241c9-851a-4258-b0b2-3eb2b6049dfb` (Day 19 Q5 Greek letters anim).
- **Verified:** /api/health ok (30 days); /api/puzzle?day=18 identical to the pre-deploy snapshot; day=19 "not open (open: 18-18)"; homepage and client unchanged (`index-C11anRBS.js` / `index-CngAJu1y.css`); "No updated asset files to upload"; no CSS/scoring/results-screen changes. Uncommitted marketing/shot files were left in the main tree and were not deployed.

## 2026-11-28, ~10:30 AM MT — Day 20 full set: SpaceX FCC Starmind Q1 (replaces Brady/Eagles kick)

- **Target:** Day 20, live midnight PT Sun Nov 29, 2026. Full six-question swap of the Day 20 bank (Q1–Q6). Pre-edit copy: `.deploy/questions.src.before-day20-spacex.mjs`. Brady/Eagles Q1 had been deployed earlier today as `d64353df-467d-43bb-a9e9-15581edc0b29` (rollback then `c1aded18-d87f-4f9f-9fd0-b0a006740f17`) and is replaced before the day opens.
- **Before (Brady set, not yet played):** Q1 Brady/Eagles kick 59; Q2 Benz-to-Gagarin 75; Q3 Genesis Flood 40; Q4 Sudoku 81; Q5 DynaTAC 1983; Q6 Saturn V 13. (That Q1 replaced the still-earlier default: Benz 75 / Genesis 40 / Sudoku 81 / DynaTAC 1983 / Saturn V 13 / rose petals 5.)
- **After:** Q1 SpaceX FCC 1,000 thousand satellites; Q2 Titleist Pro V1 388 dimples; Q3 dollar bill folds 4,000; Q4 Daft Punk "Around the World" 144 times; Q5 Crayola 12 million crayons a day; Q6 Times Square ball 5,280 Waterford crystals.
- **Rejected Q1 (do not restore):** "Tom Brady met the Eagles' Thanksgiving comeback over Dallas with a squeal viewed 6 million times. How many yards was the winning kick?" (59 yards). Logan rejected it: a question forced to hook onto a current event, then ask for a weaker or unrelated number, is bad; the surprising number must BE the story. Sources were SB Nation + Boston Globe.
- **Question (exact):** The FCC just cleared SpaceX to put AI data centers in orbit. How many thousand satellites does the approval allow? (20 words, 114 characters)
- **Answer:** 1000 (`thousand satellites`, icon satellite). Players type 1000, not 1 (unit is thousands, not millions).
- **Fact:** On Nov. 25, the FCC conditionally approved SpaceX's Starmind plan for up to 1 million satellites. The first must be flying by 2033.
- **Sources:** https://www.cbsnews.com/news/spacex-fcc-approval-data-centers-space/ (CBS News, Nov 25, src for verify-questions: Carr: "the FCC approved SpaceX's request for 1 million satellites (orbital compute modules) to create data centers in space"; `ev: 1 million satellites`). src2: https://www.cnbc.com/2026/11/25/spacex-fcc-satellite-approval.html (CNBC, Nov 25: "authorized Elon Musk's SpaceX to put 1 million artificial intelligence computing satellites in orbit"; headline "1 million orbital data center satellites"; Access Denied to the verify fetcher).
- **Why this story:** Logan-approved Onion-style current-events Q1 from Nov 25: the number (1 million satellites / AI data centers in orbit) is the story. Unit scaled to thousands so the typed answer is 4 digits (1000), not 1.
- **Rest of the set (Logan approved):**
  - Q2: Every golf ball is covered in dimples. How many are on a Titleist Pro V1? → 388 dimples (icon ball). Fact: The 2025 Pro V1 uses 388 dimples; its higher-flying sister ball, the Pro V1x, uses 348. Sources: Titleist newsroom (388 tetrahedral dimple design) + Golf Digest.
  - Q3: How many times can you fold a U.S. dollar bill back and forth before it tears? → 4,000 folds (icon coin). Fact: It takes 4,000 double folds, forward then back, per the U.S. Currency Education Program. Bills are 75% cotton and 25% linen. Sources: uscurrency.gov + BEP FAQs.
  - Q4: In the album version of Daft Punk's "Around the World," how many times is the phrase "around the world" sung? → 144 times (icon music). Fact: That phrase is the song's entire lyric. The shorter radio edit uses it 80 times. Sources: Wikipedia + Songfacts.
  - Q5: How many million crayons does Crayola make in a day? → 12 million crayons (icon paint). Fact: Crayola's Easton, Pennsylvania factory makes 12 million crayons a day, in 120 colors. Sources: Crayola FAQ ("twelve million daily") + 6abc, April 2025.
  - Q6: The Times Square New Year's Eve ball is covered in how many Waterford crystals? → 5,280 crystals (icon gem). Fact: That's exactly the number of feet in a mile. The ball is 12.5 feet wide and weighs 12,350 pounds. Sources: One Times Square press release (Nov 24, 2025; src, fetchable) + https://timessquareball.net/times-square-ball-facts/ (src2; TLS errors for fetchers at deploy time).
- **Gate:** check-candidates 0 failures, 2 warnings (Q4/Q6 proper names also appear in this same log entry — Daft/Punk/Around/World and Times/Square/Year/Waterford — not prior stories). verify-questions 20: 6/6 OK. Q1 src is CBS because CNBC Access Denied the verify fetcher; both sources confirm 1 million satellites.
- **Animations:** Day 20 needs new scenes for all six (Game bot). Do not reuse n29-brady-kick / n29-benz-gagarin / n29-flood-ark. `daily-sets/2026-11-29.json` regenerated from the new bank.
- **Repeat guard:** do not ask again about the Nov 25, 2026 FCC approval of SpaceX's 1 million Starmind / orbital AI data-center satellites. Also do not restore the rejected Brady/Eagles 59-yard kick Q1.
- **Deployed version:** `bf637517-535f-41ef-962d-4ff0aa6868be` (scripts/deploy.sh from main `31586df`, pushed to GitHub; 17:28:14Z = 10:28 AM MT). **Rollback version:** `6705db21-292e-4c0e-a69e-66aaed8c93db`.
- **Verified:** /api/health ok (30 days); /api/puzzle?day=19 byte-identical to the pre-deploy snapshot (Nike swoosh Q1; no answers leaked); day=20 "not open (open: 19-19)"; /api/today?day=19 200; live client unchanged (`index-DrprZZbM.js` / `index-DMpkPX7s.css`); wrangler reported "No updated asset files to upload"; homepage and client JS/CSS contain no Day 20 text; no CSS/scoring/results-screen changes. Uncommitted `src/anim` and `shots/anim` WIP was left in the main tree and was not deployed. Day 20 bank text could not be read from the public API (day not open); the live Worker is this commit's clean-worktree build.

## 2026-11-29, ~9:30 AM MT / 8:30 AM PT — Day 21 Q1 (Trump "Super Intelligence" mandate vs. MTG's five "Artificial Intelligence"s)

- **Target:** Day 21, live midnight PT Mon Nov 30, 2026. Q1 inserted; old Q1–Q5 shifted down to Q2–Q6; old Q6 (Cullinan Diamond, 3106 carats) dropped per howto default. Restore from git history if needed.
- **Before:** Q1 Salvator Mundi $450M; Q2 Hanukkah menorah 9; Q3 Magna Carta 1215; Q4 popcorn 180 °C; Q5 Burj Khalifa 163 floors; Q6 Cullinan 3106 carats.
- **After:** Q1 new; Q2 Salvator Mundi; Q3 menorah; Q4 Magna Carta; Q5 popcorn; Q6 Burj Khalifa.
- **Question (exact):** Trump says the SEC will force Fox to say "Super Intelligence." How many times did Marjorie Taylor Greene type "Artificial Intelligence" in reply?
- **Answer:** 5 times (icon computer).
- **Fact:** Trump demanded Fox stop saying "AI" on Nov. 28. Greene, once his ally, answered with five "Artificial Intelligence"s, then "Have a nice day!"
- **Sources:** https://www.independent.co.uk/news/world/americas/us-politics/trump-fox-news-ai-super-intelligence-b3093474.html ; https://www.mediaite.com/media/news/so-stupid-trump-roasted-by-conservatives-over-his-demand-that-ai-be-called-si/ (embeds Greene's post with five repeats). `manual` entry in the bank (count of quoted text).
- **Why:** The weekend's biggest meme story (Trump's Nov. 28 Truth Social demand; roasted by Fox and MAGA-world voices). Trump was Day 17 Q1 (turkey pardon); not back-to-back.
- **Gate:** check-candidates 0 failures, 1 name warning (common words from earlier entries, not same story). Rules: fun/hook PASS; estimable/shrug-count RISK (small count, accepted for buzz); mainstream PASS; length PASS; repeat PASS.
- **Repeat guard:** don't ask again about Trump's "Super Intelligence"/SI mandate or Greene's reply.

## 2026-11-30, ~9:40 AM MT / 8:40 AM PT — Day 22 Q1 (Ro Khanna's AI-edited Michigan–Ohio State photo; Michigan lost 45-0)

- **Target:** Day 22, live midnight PT Tue Dec 1, 2026. New Q1 replaces old Q1 (bowling perfect game 300), which was dropped instead of Q6 because it overlapped the new sports Q1 (and is easy). Q2–Q6 unchanged. Restore from git history if needed.
- **Before:** Q1 bowling 300; Q2 EU 27; Q3 maple leaf 11; Q4 Model T 15M; Q5 Philippines 7641; Q6 water boils 212 °F.
- **After:** Q1 new; Q2 EU 27; Q3 maple leaf 11; Q4 Model T 15M; Q5 Philippines 7641; Q6 212 °F.
- **Question (exact):** AI critic Ro Khanna admits his photo watching Michigan–Ohio State with Dad was AI-edited. The blowout was real. Michigan lost by how many points?
- **Answer:** 45 points (icon ball).
- **Fact:** Ohio State won 45-0 on Nov. 28, the biggest margin in 122 meetings. Khanna says his dad was tempted to turn it off at halftime.
- **Sources:** https://www.clickondetroit.com/all-about-ann-arbor/2026/11/28/ohio-state-crushes-michigan-football-45-0-setting-record-for-largest-shutout-win-in-the-game/ (45-0, record margin, 122nd meeting); src2 https://thehill.com/homenews/house/6246559-ro-khanna-admitted-ai-photo/ (Khanna's admission, "45-0 blowout", dad tempted to turn off TV at halftime). Also NY Post Nov 29 (Community Note, OpenAI verification tool).
- **Why:** Rivalry weekend's biggest result (record 45-0 shutout in The Game) plus a widely mocked AI-critic-posts-AI-photo moment (NY Post, The Hill, Daily Mail, Jake Tapper). Fresh (Nov 28–29), no Musk/Trump/Huang, new category (college football + AI gaffe).
- **Candidates considered:** Iran/Starlink WaPo report (Musk again; no clean number), Jensen Huang House interview Dec 1 (Huang over-featured), Vanity Fair Swift "Uggs" exposé (a week old), first-class-upgrade husband (no good number), White House ballroom $600M (Trump again, not new), Black Friday $13.1B (Day 18 Black Friday overlap).
- **Gate:** check-candidates 0 failures, 0 warnings (145 chars, 25 words). Rules: fun/hook PASS (AI critic + AI photo + dad nearly turned it off); estimable PASS ("blowout" handle, 0–60 range); mainstream PASS; wording/length PASS; repeat/variety PASS (no football/Michigan/Khanna in bank or log; 45 is in the bank only as "45 people" presidents, unrelated). verify-questions 22: 6/6 OK.
- **Repeat guard:** don't ask again about the Nov 28, 2026 Ohio State 45-0 Michigan game or Ro Khanna's AI-edited photo.
- **Animations:** Day 22 Q1 needs a new scene (no Day 22 animations had been started; the bowling Q1 is gone). `daily-sets/2026-12-01.json` written from the new bank.
- **Deployed:** commit `5129983` pushed to GitHub main; the auto-deployer tested it (day/e2e/smoke all HEALTHY) and deployed at 9:11 AM MT: live `125f1299-c8a0-4890-a0b5-5f667fff06d0`, rollback `2da3bb98-efcf-49ca-81ce-6279d7bf1dd2` (previous live before this session: `11754c2c-fd0f-4d3d-806b-4bea51d347a7`).
- **Verified (no plays recorded):** /api/health `{ok:true,days:30}`; /api/puzzle?day=21 byte-identical to the pre-deploy snapshot; day=22 "not open (open: 21-21)"; /api/today?day=21 200; homepage and live `index-Co8bkqJ3.js` contain no Khanna/Michigan text; Worker bundle built from 5129983's worker/questions.json (Day 22 Q1 = Khanna/45).

## 2026-12-01, ~9:35 AM MT / 8:35 AM PT — Day 23 Q1 (Melania's hologram Christmas tree goes dark; 56 trees)

- **Target:** Day 23, live midnight PT Wed Dec 2, 2026. Day had six ordinary questions: new Q1 inserted, old Q1–Q5 shifted to Q2–Q6, old Q6 (strawberry seeds, 200) dropped per howto default. Restore from git history if needed.
- **Before:** Q1 Super Bowl LIX ad 8M $; Q2 chromosomes 46; Q3 Wright Flyer 120 ft; Q4 Denali 20,310 ft; Q5 Disneyland→Disney World 16 years; Q6 strawberry seeds 200.
- **After:** Q1 new; Q2 Super Bowl ad; Q3 chromosomes; Q4 Wright Flyer; Q5 Denali; Q6 Disneyland→Disney World.
- **Question (exact):** Melania's hologram Christmas tree went dark at its debut, leaving bare metal poles. How many Christmas trees did the White House put up this year? (25 words, 145 characters)
- **Answer:** 56 trees (icon tree).
- **Fact:** Her office says the blackout was a planned demo. The decor also uses 60 wreaths, 8,800 icicles and 360 pounds of gingerbread dough.
- **Sources:** src https://www.foxnews.com/politics/melania-trump-decks-white-house-christmas-revealing-inspiration-years-display (Fox News, Nov 30: "56 Christmas trees, 60 classic wreaths and 8,800 icicles"; 360 pounds of dough); src2 https://nypost.com/2026/11/30/us-news/melania-trump-unveils-white-house-christmas-decorations-3/ (NY Post, Nov 30: tree "flickered and went out" in front of guests; "Most of the 56 trees"; 8,800 icicles; 360 pounds of gingerbread dough). Glitch/mockery: Independent (Newsom press office "the holo is glitching again"; office says switch-off was planned), indy100, Daily Beast, The Poke.
- **Why this story:** The Nov 30 White House Christmas unveiling is annual mainstream news, and the hologram tree blacking out became the viral, widely mocked moment of Dec 1 (Newsom's office, "metaphor for the administration" memes). Onion-worthy, fresh, holiday-season hook.
- **Candidates considered:** Cyber Monday $15.6B record (overlaps Day 18 Black Friday), SpaceX–Tesla $4T merger talk (Musk over-featured), Chip Wilson "Thai brides" Lululemon backlash (no clean number), Todd Howard "NPC" photo / Kirk Cousins tiny TV (too niche), Netflix "The Body" (no hook number), Kim Jong Un's Beijing visit (not satire material).
- **Gate:** check-candidates 0 failures, 1 warning (common words Christmas/White/House appear in earlier entries: Twelve Days of Christmas, White House rooms; different stories). Rules: fun/hook PASS (glitching hologram + "how many real trees" estimate); estimable PASS (dozens, players can reason room by room); mainstream PASS; wording/length PASS; repeat/variety PASS (no White House Christmas story in bank/log; 56 not used as an answer; Trump family last on Day 21 via Trump himself, Melania not featured before; Day 30 Q2 Rockefeller tree lights is a different story a week later — mild "Christmas tree" theme overlap, noted). verify-questions 23: 6/6 OK (Q6 MAN as before).
- **Repeat guard:** don't ask again about the 2026 White House "America in Bloom" decorations, Melania's hologram tree, or its 56 trees / 8,800 icicles / 360-lb gingerbread.
- **Animations:** Day 23 Q1 needs a new scene (Game bot). `daily-sets/2026-12-02.json` written from the new bank.
- **Pre-deploy live version (rollback id):** `ac05629e-3adb-41f1-83b7-733d707b2cf5` (main `cc9864b`).
- **Deployed:** commit `bf4b71d` pushed to GitHub main; the auto-deployer tested it (live-health HEALTHY) and deployed at 9:09 AM MT / 8:09 AM PT: live `14ff1966-4271-4d33-96a0-3260cee8df5b`, rollback `0e25311b-72a2-4e37-aede-d02febdab067` (version live before this session: `ac05629e-3adb-41f1-83b7-733d707b2cf5`).
- **Verified (no plays recorded):** /api/health `{ok:true,days:30}`; /api/puzzle?day=22 byte-identical to the pre-deploy snapshot (q/unit/icon only); day=23 "not open (open: 22-22)"; /api/today?day=22 200; homepage and live `index-DxEHOhKf.js` contain no Melania/hologram text; dist/ had no hits; bf4b71d's worker/questions.json has Day 23 Q1 = hologram tree/56 and Day 22 unchanged.

## 2026-12-02, ~9:25 AM MT / 8:25 AM PT — Day 24 Q1 (Spotify Wrapped's anonymous "Audio Twin"; 788 million monthly users)

- **Target:** Day 24, live midnight PT Thu Dec 3, 2026. Day had six ordinary questions: new Q1 inserted, old Q1–Q5 shifted to Q2–Q6, old Q6 (Equator countries, 13) dropped per howto default. Pre-edit copy: `/workspace/kytheros-d24/questions.src.before.mjs`; restore from git history if needed.
- **Before:** Q1 heart pumps 2,000 gallons/day; Q2 Rocky steps 72; Q3 Scrabble squares 225; Q4 Louvre Pyramid panes 673; Q5 Coca-Cola 12 oz 140 calories; Q6 Equator countries 13.
- **After:** Q1 new; Q2 heart 2,000 gallons; Q3 Rocky steps; Q4 Scrabble; Q5 Louvre panes; Q6 Coca-Cola calories.
- **Question (exact):** Spotify Wrapped says you have a secret "Audio Twin" abroad but won't say who. To the nearest million, how many monthly users must you search? (25 words, 142 characters)
- **Answer:** 788 (`million users`, icon music).
- **Fact:** Spotify reported 788 million monthly users in Q3 2026. Wrapped reveals your twin's city, age and star sign, but never their name.
- **Sources:** src https://newsroom.spotify.com/2026-10-22/spotify-q3-2026-earnings/ (Spotify Q3 2026 earnings: "Monthly Active Users (MAUs) rose by 11% Y/Y to 788 million"; verify-questions OK); src2 https://www.musicbusinessworldwide.com/spotify-is-on-course-for-a-3-3b-annual-operating-profit-in-2026-after-adding-6m-subscribers-in-q3/ (MBW, Oct 22: MAUs "grew 11% YoY to 788 million in Q3"). Wrapped launch/Audio Twin: https://newsroom.spotify.com/2026-12-02/2026-wrapped-top-artists-songs-albums-podcasts-audiobooks/ ("more than 788 million people"), HuffPost UK Dec 2 (Audio Twin shares city, age, star sign; "Identifying information is not shared"; users demanding to know who their twin is), indy100, Daily Mail.
- **Why this story:** Spotify Wrapped dropped Dec 2 and is the day's biggest mainstream buzz ("Spotify" #1 US X trend, ~937K posts); the new Audio Twin feature, which tells you a soulmate-listener exists abroad and refuses to introduce you, is the widely joked-about moment ("edging us all with human connection"). Everyone has seen Wrapped in their feed. No Musk/Trump/Huang.
- **Candidates considered:** Warren Buffett's death and Michael Caine's death (deaths, not satire material), Pantone "Aqua Splash" color of 2027 mocked as boring (no good number), Kristi Noem's birthday montage roasted ("more than 100 photos", not exact; moderate buzz), Andrew Tate's 40th-birthday jail complaint (135 days; criminal case, risky), WLFI token down 97% (Trump family again, crypto), Bad Bunny's 19.5B streams (stated as "more than", and 19.5 sits on a rounding edge), Star Wars: Starfighter trailer (too close to the Avengers trailer-views Q1 format).
- **Gate:** check-candidates 0 failures, 0 warnings (first draft at 150 chars failed length; trimmed). Rules: fun/hook PASS (the anonymous twin joke + "out of how many people?"); estimable PASS (players know Spotify is huge, hundreds of millions, ~10% of the world); not too easy PASS (nobody knows the exact MAU); mainstream PASS (Spotify Wrapped); wording/units PASS ("788 million users", nearest million, no "about"); repeat/variety PASS (no Spotify/Wrapped/streaming-user story in bank or log; 788 not used; Day 19 Q2 Eras Tour shows is music but a different topic; Day 24's other five are body, movie landmark, board game, architecture, food — no music/tech overlap). verify-questions 24: 6/6 OK.
- **Repeat guard:** don't ask again about Spotify Wrapped 2026, the Audio Twin feature, or Spotify's 788 million monthly users.
- **Animations:** Day 24 Q1 needs a new scene (Game bot). `daily-sets/2026-12-03.json` written from the new bank.
- **Pre-deploy live version (rollback id):** `148948fe-8568-4949-824a-6f52590cd2ce` (main `e73a3d5`).
- **Deployed:** commit `8cec916` pushed to GitHub main; the auto-deployer tested it (live-health HEALTHY) and deployed at 9:08 AM MT / 8:08 AM PT: live `7305aa8a-17b4-4e48-a649-3821a18e60b0`, rollback `d060ec81-3f27-41a8-83a7-a0e7735d124b` (version live before this session: `148948fe-8568-4949-824a-6f52590cd2ce`).
- **Verified (no plays recorded):** /api/health `{ok:true,days:30}`; /api/puzzle?day=23 byte-identical to the pre-deploy snapshot (q/unit/icon only, no answers); day=24 "not open (open: 23-23)"; /api/today?day=23 200; homepage and live `index-DyJTyaGW.js` contain no Audio Twin/Spotify question text; dist/ had no hits; 8cec916's worker/questions.json has Day 24 Q1 = Audio Twin/788 and Day 23 unchanged.

## 2026-12-02, ~10:10 AM MT — Day 24 Q1 wording change (Spotify monthly users; answer still 788)

- **Target:** Day 24, still live midnight PT Thu Dec 3, 2026. Logan shortened Q1; answer, unit, source unchanged. Day 23 (today) must stay unchanged.
- **Question (exact):** To the nearest million, how many monthly users does Spotify have?
- **Answer:** 788 (`million users`, icon music).
- **Fact:** Spotify reported 788 million monthly users in Q3 2026.
- **Sources:** src https://newsroom.spotify.com/2026-10-22/spotify-q3-2026-earnings/ (unchanged). Audio Twin / Wrapped copy moved out of the question; the fact now states only the Q3 2026 MAU figure.
- **Animations:** registry text for `spotify-audio-twin` updated to `/monthly users does Spotify have/i`. Scene retitled "Spotify monthly users": both listeners stay lit, gold "?" glyph hidden, pins still count users relative to the guess. No registry `max`.
- **Bank / daily set:** `scripts/questions.src.mjs` + rebuilt `worker/questions.json` + `daily-sets/2026-12-03.json`. Day 23 bank slot identical to origin/main.

## 2026-12-03, ~9:05 AM MT / 8:05 AM PT — Day 25 Q1 (AI labs find cracks in encryption; Bitcoin sinks to $50,910)

- **Target:** Day 25, live midnight PT Fri Dec 4, 2026 (`dateForPuzzle(25)` = 2026-12-04). Day had six ordinary questions: new Q1 inserted, old Q1–Q5 shifted to Q2–Q6, old Q6 (Magic 8 Ball answers, 20) dropped per howto default. Pre-edit copy: `/workspace/kytheros-d25/questions.src.before.mjs`; restore from git history if needed.
- **Before:** Q1 Russia time zones 11; Q2 Washington 2nd inaugural 135 words; Q3 Wimbledon balls 54 thousand; Q4 roulette pockets 38; Q5 first iPod 1,000 songs; Q6 Magic 8 Ball 20.
- **After:** Q1 new; Q2 Russia; Q3 Washington; Q4 Wimbledon; Q5 roulette; Q6 iPod.
- **Question (exact):** AI labs told the NSA they found cracks in some encryption. Crypto panicked. To the nearest thousand dollars, how low did Bitcoin sink Thursday? (24 words, 141 characters)
- **Answer:** 51 (`thousand $`, icon coin).
- **Fact:** Bitcoin hit $50,910 on Dec. 3, its lowest since 2024. Officials say AI's code-cracking advances pose no immediate, widespread threat.
- **Sources:** src https://www.cnbc.com/2026/12/03/bitcoin-btc-crypto-quantum-security-risks.html (CNBC, Dec 3: "fell as low as $50,910.18 its lowest level since August 2024"; CNBC blocks the fact-check UA, so the entry is `manual`, checked with a browser UA); src2 https://www.investing.com/news/stock-market-news/crypto-prices-sink-as-us-tech-companies-sound-quantumsecurity-alarm-5063609 (Reuters, Dec 3: "fell to $51,085, its lowest level since September 2024"). CoinGecko API 24h low at ~9:00 AM MT: $50,923 (price then $54,571, recovering). Background: NSA press release Dec 2, CISA/ONCD/NSA joint statement Dec 2, CoinDesk, The Verge, The Block.
- **Why this story:** The NSA/CISA warning that frontier AI labs disclosed "discoveries that impact the security of some cryptography", backed by Amazon, Anthropic, Apple, Cloudflare, Google, Microsoft, OpenAI and Oracle, sent Bitcoin to its worst day since FTX. "Bitcoin" #1 US X trend (~183K posts), plus Quantum, The NSA, Satoshi, NIST, Cloudflare, Elizabeth Warren ("I'm not going to tell anybody not to worry"); ~22.7K posts on crypto+encryption by 9 AM MT Dec 3 vs ~2K for the Trump rug all week. Onion hook: the AI labs "responsibly" warn the encryption is cracking, and crypto, an industry made of encryption, panics.
- **Candidates considered:** Aliyev's Trump-face rug (826,851 knots; fun but far less buzz), Nvidia testimony on Trump's alleged 25% H200 cut / $25M ballroom gift (Huang/Trump over-featured; allegations), JD Vance's Trump dance (no number), "Patriot Passport" Trump portrait (250,000; July news), Mike Johnson "90% approval" (polling fact-check, weak), crypto market losing "about $200 billion" (not exact), liquidations (sources disagree: $1.86B–$2.2B).
- **Gate:** check-candidates 0 failures, 1 warning (Bitcoin/Thursday appear in the log: Trump memecoin market cap and an unvoted Bitcoin-pizza bank idea; different stories and numbers). Rules: fun/hook PASS (AI cracking crypto, crypto panics); estimable PASS (players know Bitcoin sat near $90–120K; "crash" handle); not too easy PASS (nobody knows the intraday low); mainstream PASS (#1 US trend, CNBC/Reuters/Verge); wording/units PASS ("thousand $", nearest thousand, no "about"); repeat/variety PASS (no encryption/NSA/Bitcoin-crash story in bank or log; 51 unused as a thousand-$ answer; Day 25's other five are geography, history, sports, gambling, tech gadget — crypto/money is new for the day; Trump/Musk/Huang not featured). verify-questions 25: 6/6 OK (Q1 via `manual`).
- **Risk noted:** the answer is Thursday's low. At ~9:00 AM MT the low was $50,910 (CNBC) / $50,923 (CoinGecko) and price had rebounded to ~$54.6K; if Bitcoin falls below $50,500 later on Thursday the rounded answer (51) and fact would need updating before midnight PT.
- **Repeat guard:** don't ask again about the Dec 2, 2026 NSA/AI-labs encryption warning, the Dec 3 Bitcoin crash to ~$51K, or crypto liquidations from it.
- **Animations:** Day 25 Q1 needs a new scene (Game bot). `daily-sets/2026-12-04.json` written from the new bank (`node scripts/write-daily-set.mjs 2026-12-04`).
- **Pre-deploy live version (rollback id):** `69773c8f-f845-4f54-822b-ed7e60a71b51` (main `df01fea`).
- **Deployed:** commit `9a47ea6` pushed to GitHub main; the auto-deployer tested it (unit/e2e/smoke) and deployed at 9:10 AM MT / 8:10 AM PT: live `693672fa-dc20-49af-acb4-d78cc6f3b0cd`, rollback `ae228d79-c184-4276-b4e5-f354ed2a22b7` (version live before this session: `69773c8f-f845-4f54-822b-ed7e60a71b51`).
- **Verified (no plays recorded):** /api/health `{ok:true,days:30}`; /api/puzzle?day=24 byte-identical to the pre-deploy snapshot; day=25 "not open (open: 24-24)"; /api/today?day=24 200; homepage and live `index-Dil5-vob.js` contain no encryption/Bitcoin question text; dist/ had no hits; 9a47ea6's worker/questions.json has Day 25 Q1 = Bitcoin low/51 and Day 24 unchanged.

## 2026-12-04, ~9:30 AM MT / 8:30 AM PT — Day 26 Q1 (Jensen Huang's Senate hearing: Kennedy's Elvis jab; Nvidia went 33 years without a chief compliance officer)

- **Target:** Day 26, live midnight PT Sat Dec 5, 2026. Old Q1 was the flagged Q1 stand-in "How many years passed between the opening of the Eiffel Tower and the opening of the Golden Gate Bridge?" (48 years, icon bridge; full object in git history at bc09ff9), so it was replaced in place; Q2–Q6 unchanged.
- **Before:** Q1 Eiffel→Golden Gate 48; Q2 Lombardi Trophy 7 lb; Q3 peanuts per jar 540; Q4 Earths across the Sun 109; Q5 Brazil flag stars 27; Q6 $1M in $100 bills 22 lb.
- **After:** Q1 new (Nvidia compliance 33); Q2–Q6 unchanged.
- **Question (exact):** A senator asked Jensen Huang if he thinks Elvis is alive. Until last month, how many years had Nvidia gone without a chief compliance officer? (25 words, 142 characters)
- **Answer:** 33 years (icon computer).
- **Fact:** Nvidia, founded in 1993, created the job Nov. 30 amid chip-smuggling scrutiny. Sen. Kennedy also asked Huang if you can land on the sun at night. (26 words, 145 characters)
- **Sources:** Reuters wire, Dec 4, 2026 ("Nvidia likely to delay its quarterly financial report, Semafor reports"), as carried at https://lufkindailynews.com/news_reuters/business/nvidia-likely-to-delay-its-quarterly-financial-report-semafor-reports/article_2cc9c755-21bf-5b65-9605-c343bf159e58.html ("Nvidia has operated for 33 years without a dedicated chief compliance officer… It created the role just last month"). Also https://nvidianews.nvidia.com/news/nvidia-announces-expanded-national-security-and-export-controls-compliance-programs (Nov 30, 2026: "NVIDIA has created a new role, chief compliance officer"). Kennedy quotes: USA Today, Dec 3 (https://www.usatoday.com/story/news/politics/2026/12/03/jensen-huang-john-kennedy-hearing/93069812007/), The Verge "9 big moments".
- **Why this story:** Huang's first public testimony (Senate Banking, Dec 3) was the most-shared moment of the week: Kennedy's "rabbit on spring break", "do you think Elvis is still alive?", "land on the sun if you go at night"; Huang's photographed notes ("learn deep & painful lesson"); then Friday Nvidia fell ~8% on a reported 10-Q delay ("10-Q" US X trend, ~23K posts). Covered by USA Today, HuffPost, Verge, Reuters, Economic Times.
- **Candidates considered:** Trump's AI "It's a Wonderful Life" video with Reagan (4:22 long; weak number), London Costco Pokémon card brawl (no good number), November jobs report −6,000 (dry), Subaru ad 31M views (smaller buzz), Cynthia Erivo tree-lighting roast (no number), LA aftershocks (180+, evolving), DoorDash AI breach (no count disclosed), Nvidia's Friday market-value loss (evolving intraday; D15 already asked a Nvidia market-value number), Nvidia's $25M ballroom gift (25 million $ duplicates the logged Lutnick answer).
- **Gate:** check-candidates 0 failures, 1 warning (Jensen/Huang/Nvidia appear in the log: D4 chips 240,000, D7 Musk petition, D15 rehire market value; this is a different event, the Senate hearing, and a different number). Rules: fun/hook PASS (senator's Elvis jab + no compliance chief for decades); estimable PASS (Nvidia was founded early 1990s; players can reason to ~30s); not too easy PASS; mainstream PASS; wording/units PASS (no "about", 1–2 digits); repeat/variety PASS (33 unused as a years answer; no compliance/Elvis/Kennedy question; last Huang Q1 was Day 15, Nov 23; Day 26's others are sports, food, space, flags, money; Day 25 was crypto). verify-questions 26: 6/6 OK.
- **Repeat guard:** don't ask again about Huang's Dec 3, 2026 Senate testimony, Kennedy's Elvis/rabbit lines, Huang's hearing notes, Nvidia's new chief compliance officer / 33 years, or the Dec 4 10-Q delay.
- **Animations:** Day 26 Q1 needs a new scene (Game bot). `daily-sets/2026-12-05.json` written from the new bank (`node scripts/write-daily-set.mjs 2026-12-05`).
- **Pre-deploy live version (rollback id):** `d2c9756b-80cb-4cf2-8ef6-50b64e653f5c` (main `bc09ff9`; autodeployer rollback `eb987d56-b510-4beb-a5fd-e0a921146804`).
- **Deployed:** commit `e5e26e0` via `scripts/deploy.sh` (clean worktree of main HEAD, so other agents' uncommitted media edits were not included), pushed to GitHub main; live `34fab205-4149-4348-b4db-d0b8c0bb0c79` at 16:10:48Z = 9:10 AM MT / 8:10 AM PT (100%), rollback `d2c9756b-80cb-4cf2-8ef6-50b64e653f5c`.
- **Verified (no plays recorded):** /api/health `{ok:true,days:30}`; /api/puzzle?day=25 byte-identical to the pre-deploy snapshot (md5 2e6096a5…); day=26 "not open (open: 25-25)"; /api/today?day=25 200; homepage and live `index-aIEFpwBw.js` contain no compliance/Elvis text; dist/ had no hits; `tests/live-health.mjs` HEALTHY; `wrangler deployments status` shows 34fab205 at 100%; e5e26e0's worker/questions.json has Day 26 Q1 = Nvidia compliance/33 and no Eiffel→Golden Gate. No POST /api/guess was sent (avoids recording plays).

## 2026-12-04, ~9:16 AM MT / 8:16 AM PT — Day 26 Q1 swap (keep Elvis/Huang hook; ask how many years Elvis lived)

- **Target:** Day 26, live midnight PT Sat Dec 5, 2026. Same-day rewrite of the Q1 deployed this morning (e5e26e0 / 34fab205): keep the senator/Huang/Elvis setup, change the ask from Nvidia's 33 years without a chief compliance officer to how many years Elvis lived.
- **Before:** Q1 Nvidia compliance 33 years; Q2 Lombardi Trophy 7 lb; Q3 peanuts per jar 540; Q4 Earths across the Sun 109; Q5 Brazil flag stars 27; Q6 $1M in $100 bills 22 lb.
- **After:** Q1 new (Elvis lived 42 years); Q2–Q6 unchanged.
- **Question (exact):** A senator asked Jensen Huang if he thinks Elvis is alive. How many years did Elvis live? (17 words, 88 characters)
- **Answer:** 42 years (icon music).
- **Fact:** Elvis was born January 8, 1935, and died August 16, 1977, at 42. Sen. Kennedy also asked Huang if you can land on the sun at night. (27 words, 131 characters)
- **Sources:** Official Graceland Elvis FAQ, https://www.graceland.com/elvis-faq ("WHEN WAS ELVIS BORN? January 8, 1935"; "Elvis Presley passed away due to heart failure August 16, 1977, at Graceland in Memphis, Tennessee. He was 42 years old."). The existing senator/Huang news source is kept as src2: Reuters wire, Dec 4, 2026, as carried at https://lufkindailynews.com/news_reuters/business/nvidia-likely-to-delay-its-quarterly-financial-report-semafor-reports/article_2cc9c755-21bf-5b65-9605-c343bf159e58.html (the Dec 3 Senate Banking hearing / Kennedy Elvis jab coverage). Dates also confirmed by Library of Congress NACO n78079487 (birth 1935-01-08, death 1977-08-16).
- **Why this story:** Logan (via Game bot) asked to keep the Elvis setup but change the ask to Elvis's age, so the number comes from the hook instead of Nvidia's compliance-officer tenure.
- **Gate:** check-candidates 0 failures, 1 warning (Jensen/Huang/Elvis already in the log from this morning's Day 26 Q1; this is the same hearing hook, new number). Rules: fun/hook PASS (Kennedy's Elvis jab, number now comes from Elvis himself); estimable PASS (players know he died young-ish, can reason into the 40s); not too easy PASS; mainstream PASS; wording/units PASS (no "about", 2 digits); repeat/variety PASS (42 unused as a years answer; dog-teeth 42 is a different unit; no prior Elvis-age question). verify-questions 26: 6/6 OK.
- **Repeat guard:** don't ask again about Huang's Dec 3, 2026 Senate testimony, Kennedy's Elvis/rabbit lines, Huang's hearing notes, Nvidia's new chief compliance officer / 33 years, the Dec 4 10-Q delay, or how many years Elvis lived / his age at death (42).
- **Animations:** Day 26 Q1 needs a new scene (Game bot); the half-built compliance-officer scene is no longer needed. `daily-sets/2026-12-05.json` rewritten from the new bank (`node scripts/write-daily-set.mjs 2026-12-05`).
- **Pre-deploy live version (rollback id):** `34fab205-4149-4348-b4db-d0b8c0bb0c79` (main `e5e26e0`; prior rollback `d2c9756b-80cb-4cf2-8ef6-50b64e653f5c`).

- **Deployed:** commit `ad0c382` via `scripts/deploy.sh` (clean worktree of main HEAD, so other agents' uncommitted media edits were not included), pushed to GitHub main; live `108f7ef0-24ff-4f1e-ab0b-2ed64cc1b7e6` at 16:17:25Z = 9:17 AM MT / 8:17 AM PT (100%), rollback `34fab205-4149-4348-b4db-d0b8c0bb0c79`.
- **Verified (no plays recorded):** /api/health `{ok:true,days:30}`; /api/puzzle?day=25 byte-identical to the pre-deploy snapshot (md5 2e6096a5…); day=26 "not open (open: 25-25)"; /api/today?day=25 200; homepage and live `index-aIEFpwBw.js` contain no Day 26 Q1 question/fact text; dist/ had no hits; `tests/live-health.mjs` HEALTHY; `wrangler deployments status` shows 108f7ef0 at 100%; ad0c382's worker/questions.json has Day 26 Q1 = Elvis lived 42 years and Q2–Q6 unchanged. No POST /api/guess was sent (avoids recording plays).

## 2026-12-05, ~9:25 AM MT / 8:25 AM PT — Day 27 Q1 (Mike Waltz named press secretary; predecessor Katie Zacharia lasted 5 days)

- **Target:** Day 27, live midnight PT Sun Dec 6, 2026. Inserted a new Q1 into a day of six ordinary questions; shifted old Q1–Q5 down; dropped old Q6 (years-between, rule 9). Pre-edit copy: `.deploy/questions.src.before-day27.mjs`.
- **Before:** Q1 Gretzky goals 894; Q2 Hercules labors 12; Q3 Wiffle ball holes 8; Q4 corn kernels 800; Q5 Rockettes 36; Q6 Declaration→Statue of Liberty 110 years.
- **After:** Q1 new (5 days); Q2 Gretzky 894; Q3 Hercules 12; Q4 Wiffle 8; Q5 corn 800; Q6 Rockettes 36.
- **Dropped:** "How many years passed between the adoption of the Declaration of Independence and the dedication of the Statue of Liberty?" (110 years, icon crown, src https://www.nps.gov/stli/learn/statue-of-liberty-facts.htm, manual note) — restorable from the pre-edit copy.
- **Question (exact):** Mike Waltz, who once added a journalist to a secret war-plans group chat, is Trump's new press secretary. How many days did the last one last? (25 words, 142 characters)
- **Answer:** 5 days (icon microphone).
- **Fact:** Katie Zacharia was out in October after five days and one briefing of under 15 minutes. Waltz, who built the Signalgate chat, starts Jan. 1.
- **Sources:** src https://www.nbcnews.com/politics/white-house/white-house-press-secretary-katie-zacharia-out-after-5-days-rcna603912 ("out as White House press secretary after just five days on the job"); src2 https://www.bbc.com/news/articles/c32l4ekpvzl8o ("quits as White House press secretary five days into job"). Waltz news: BBC https://www.bbc.com/news/articles/c6894k714nelo (Dec 5: named press secretary, starts Jan 1; Zacharia's tenure lasted five days; first briefing under 15 minutes, three questions; Waltz added Jeffrey Goldberg to the Signal chat) and ABC News Dec 4.
- **Why this story:** Trump's late-Friday Truth Social post naming Mike Waltz — the man who built the Signalgate chat and accidentally added a journalist — as the official talker-to-journalists (ABC, BBC, WaPo; "Mike Waltz" trending on US X). Recapping Zacharia's 5-day tenure doubles the jab. Number avoids Signal-chat member counts (sources split 18 vs 19).
- **Candidates considered:** Huang's "not in love" / "situationship final boss" memes and 11-hour House interview (Huang testimony repeat guard), second judge blocking Trump's 250-ft arch (smaller buzz; 250 already used for Patriot Passport mention), Trump's AI "It's a Wonderful America" video (no good number; considered yesterday), GTA VI "can't steal cars" meme (GTA used twice), JD Vance's Trump dance (no number), KFC Dune sandworm (regional), Pilates Puss (crude), Tesla–SpaceX merger talk (Musk over-featured), F-16 down near Hormuz / Buffett death (not satire material).
- **Gate:** check-candidates 0 failures, 0 warnings (first two drafts failed length at 148 chars). Rules: fun/hook PASS (Signalgate guy becomes press secretary; "how long did the last one last?"); estimable PASS (players can reason "embarrassingly short" — days to weeks); not too easy PASS; mainstream PASS; wording/units PASS (no "about", 1 digit); repeat/variety PASS (no Waltz/Signal/press-secretary/Zacharia item in bank or log; Day 27's other five are hockey, myth, toy, food, dance — no politics). verify-questions 27: 6/6 OK (Q6 MAN as before).
- **Repeat guard:** don't ask again about Mike Waltz becoming press secretary, Signalgate, or Katie Zacharia's 5-day tenure.
- **Animations:** Day 27 Q1 needs a new scene (Game bot); Q2–Q6 shifted down one slot (Statue of Liberty dropped). `daily-sets/2026-12-06.json` written (`node scripts/write-daily-set.mjs 2026-12-06`).
- **Deployed:** commit `4bf2ba3` via `scripts/deploy.sh` (clean worktree of main HEAD), pushed to GitHub main; live `a3301f77-8c02-44bd-8fb9-a83f091a08ee`, rollback `3bae6fb6-bdba-4b75-9a96-9c3ffbe78e3f`.
- **Verified (no plays recorded):** /api/health `{ok:true,days:30}`; /api/puzzle?day=26 byte-identical to the pre-deploy snapshot; day=27 "not open (open: 26-26)"; homepage and live `index-C7uygfv5.js` contain no Waltz text; dist/ had no hits; `tests/live-health.mjs` HEALTHY; 4bf2ba3's worker/questions.json has Day 27 Q1 = Waltz/5 days, only Day 27 changed. No POST /api/guess was sent.

## 2026-12-06, ~9:30 AM MT / 8:30 AM PT — Day 28 Q1 (ex-NASA contractor listed a stolen moon rover wheel on Facebook Marketplace; $2,000)

- **Target:** Day 28, live midnight PT Mon Dec 7, 2026. Inserted a new Q1 into a day of six ordinary questions; shifted old Q1–Q5 down; dropped old Q6. Pre-edit copy: `.deploy/questions.src.before-day28.mjs`.
- **Before:** Q1 Green Eggs and Ham words 50; Q2 maple sap gallons 40; Q3 Rubik's God's number 20; Q4 Big Mac calories 580; Q5 Washington Monument steps 896; Q6 soccer ball panels 32.
- **After:** Q1 new ($2,000); Q2 Green Eggs 50; Q3 maple 40; Q4 Rubik's 20; Q5 Big Mac 580; Q6 Washington Monument 896.
- **Dropped:** "How many panels make up a classic black-and-white soccer ball?" (32 panels, icon ball, src https://en.wikipedia.org/wiki/Adidas_Telstar) — restorable from the pre-edit copy.
- **Question (exact):** A NASA contractor stole a wheel off a moon rover and listed it on Facebook Marketplace. How many dollars was he asking? (22 words, 119 characters)
- **Answer:** 2000, unit $ (icon moon).
- **Fact:** The wheel, from NASA's VIPER moon rover, was worth an estimated $40,000. A NASA employee spotted the listing; the ex-contractor pleaded guilty.
- **Sources:** src https://oig.nasa.gov/news/former-nasa-contractor-admits-to-stealing-lunar-rover-wheel/ ("listed a wheel from NASA's VIPER program for $2,000 on Facebook Marketplace"); src2 https://www.bbc.com/news/articles/c6rmgld3l4p1o ("listed the wheel on Facebook in June 2025 for $2,000"; "estimated to be worth $40,000"). Also AP, Washington Post, NBC News, The Verge (Dec 3–4).
- **Why this story:** the most Onion-ready story of the week with broad pickup (AP, BBC, WaPo, NBC, Verge; top of r/nottheonion, r/space, r/news). Number comes straight from the story.
- **Candidates considered:** Musk vs. Gates "scumbag"/USAID feud (biggest on X, 190k posts, but the hook is aid-cut deaths: no tragedy punchlines), SNL cold open roasting Jensen Huang (Huang was Day 26 Q1; variety), Trump's 364-word "maximally unattractive" Carville rant (smaller buzz; Trump word-count format used Day 21), Taylor Swift "pregnancy sweater" rumor (speculation about a person; no good number), Schumer retiring in 2028 (no fun number), Nick Fuentes raw-beef restaurant (Nov 21, stale; political).
- **Gate:** check-candidates 0 failures, 0 warnings. Rules: fun/hook PASS (moon wheel on FB Marketplace); estimable PASS (players reason "cheap resale" vs "priceless"); not too easy PASS; mainstream PASS; wording/units PASS (4 digits, unit $); repeat/variety PASS (no NASA-theft/rover/Marketplace item in bank or log; Day 28's other five are book, food, puzzle, fast food, landmark — no space). verify-questions 28: 6/6 (Q5 MAN as before).
- **Repeat guard:** don't ask again about the stolen VIPER rover wheel / Christopher Garcia.
- **Animations:** Day 28 Q1 needs a new scene (Game bot); Q2–Q6 shifted down one slot (soccer ball dropped). `daily-sets/2026-12-07.json` written.
- **Deployed:** commit `0def8e7` via `scripts/deploy.sh`, pushed to GitHub main; live `fdd714d2-d4f7-42eb-a4a7-7f71773b5b28`, rollback `f26096f1-8d12-40e6-b098-f7d917197861`.
- **Verified (no plays recorded):** /api/health `{ok:true,days:30}`; /api/puzzle?day=27 byte-identical to the pre-deploy snapshot (md5 b4ce532d…); day=28 "not open (open: 27-27)"; /api/today?day=27 200; homepage and live `index-B-nOdnfc.js` contain no Day 28 Q1 text; dist/ had no hits; `tests/live-health.mjs` HEALTHY. No POST /api/guess was sent.

## 2026-12-07, ~10:35 AM MT / 9:35 AM PT — Day 29 Q1 (Drake unmasked as Fortnite's Captain X; record 19M concurrent players) — re-run after the 8 AM PT run was interrupted
- **Target:** Day 29, live midnight PT Tue Dec 8, 2026 (`dateForPuzzle(29)` = 2026-12-08). The interrupted run left no partial work (no commit, no log entry, no source edit). Pre-edit copy: `.deploy/questions.src.before-day29-drake.mjs`.
- **Before:** Q1 Apple-to-iPhone years 31 (placeholder); Q2 ISS orbits 16; Q3 Pac-Man dots 244; Q4 president's salary 400; Q5 Lincoln columns 36; Q6 badminton feathers 16.
- **After:** Q1 Drake/Fortnite 19; Q2 ISS 16; Q3 Pac-Man 244; Q4 salary 400; Q5 Lincoln 36; Q6 feathers 16. The Apple-to-iPhone Q1 was dropped (not Q6): it is a "years between" question and Day 30 Q2 already has one (taste rule 9: never two within a week). To restore it, put the old Day 29 Q1 object back from the pre-edit copy.
- **New question:** Fortnite's masked villain was Drake, who played a record-setting in-game concert. To the nearest million, how many players were in at once? (22 words, 139 characters)
- **Answer / unit:** 19 / million players. Epic's own Fortnite X account: "Over 19 million players made 'Out of Time' and Drake's concert the largest live event in Fortnite history"; Fortnite.gg logged an all-time peak of 19,436,387 on Dec 5. (Epic's first statement said "more than 18 million".)
- **Sources:** https://www.musicbusinessworldwide.com/drakes-fortnite-concert-drew-more-than-18-million-concurrent-players-says-epic-games-the-games-previous-concert-record-was-14-3-million/ (Dec 7) and https://www.invenglobal.com/articles/29637/fortnite-breaks-live-event-record-with-drakes-out-of-time-concert (Dec 6). `verify-questions 29`: 6/6 OK.
- **Icon / fact:** microphone / "Epic called it the largest live event in Fortnite history. Drake sang six songs, including God's Plan and Hotline Bling."
- **Why this story:** Fortnite's Chapter 7 finale "Out of Time" (Sat Dec 5) unmasked the season's villain Captain X as Drake, with a six-song in-game concert; biggest live event in the game's history, trending across X, TikTok and Reddit through Dec 6–7 (MBW, Inven, Fortnite X; mixed/booing reactions from players).
- **Candidates considered:** Man who told DC police he was GTA VI's "Jason Duval" during a Thanksgiving crime spree (very Onion, but no clean number; the details are a violent carjacking), Musk vs. Hamilton "hypocrite" / Musk vs. Gates (Musk over-featured; Gates hook is aid-cut deaths), Schumer retiring (political, no fun number), Trump's AI "It's a Wonderful Life" parody and Carville rant (Trump Q1s on Days 17 and 21; Carville already considered Day 28), Tom Brady's moan clip (Brady kick Q1 was rejected by Logan on Day 20), Skims $148 advent calendar and JLo $150 lip balm AI ad (Nov story / smaller buzz), Jensen Huang hearing (Day 26).
- **Gate:** check-candidates 0 failures, 0 warnings. Rules: fun/hook PASS (a cartoon pirate villain who turns out to be Drake); estimable PASS (players reason from the earlier 12–15M records); not too easy PASS; mainstream PASS (Fortnite plus Drake); wording/units PASS (2 digits, million players, no "per <source>"); repeat/variety PASS (no Fortnite/Drake in bank or log; Q1 recent subjects Day 22-28: Khanna, Melania, Spotify, bitcoin/AI, Huang, Waltz, NASA; Pac-Man at Q3 is the only other video-game item, two slots away).
- **Repeat guard:** do not ask again about the Dec 5, 2026 Fortnite "Out of Time" / Drake concert attendance.
- **Animations:** Day 29 Q1 needs a new scene (Game bot); Q2–Q6 unchanged. `daily-sets/2026-12-08.json` written from the built bank (`node scripts/write-daily-set.mjs 2026-12-08`).
- **Deployed:** commit `aa8ee15` pushed to GitHub main, then `scripts/deploy.sh`; live `7d321e65-8a0c-4357-a987-d3f7a178e3c8`, rollback `015cba61-d0c0-43ae-af85-87a8b0427106`.
- **Verified (no plays recorded):** /api/health `{ok:true,days:30}`; /api/puzzle?day=28 byte-identical to the pre-deploy snapshot (md5 0356dc9a…); day=29 "not open (open: 28-28)"; /api/today?day=28 200; homepage and live `index-Bh5zoE46.js` contain no Drake/Captain X text; dist/ had no hits; `tests/live-health.mjs` HEALTHY. No POST /api/guess was sent.

## 2026-12-07, ~9:30 PM PT — Day 31 (Dec 10) added: six new questions (bank was ending at Day 30)
- **Why:** the bank had 30 days, so Dec 10 would have wrapped back to Day 1. The daily bot was out of usage; filled by a Claude Code session for Logan.
- **Day 31 (live midnight PT Thu Dec 10, 2026):** Q1 Dyson vacuum prototypes 5,127; Q2 Jenga blocks 54; Q3 Peanuts strips 18 thousand (17,897); Q4 Chaser the border collie's toy names 1,022; Q5 London Eye riders when full 800; Q6 Twinkies' 2013 shelf life 45 days. Q1 is an evergreen story question; a current-events Q1 can replace it later (drop Q6 per the how-to).
- **Gate:** check-candidates 0 failures, 0 warnings (first pass failed "nearly" in the Peanuts wording; reworded to "five decades"). Rules per candidate: fun/hook PASS for all (failure story, picturable tower 18x3, 50-years-of-strips reasoning, genius dog, 32-capsule handle, "Twinkies last forever" myth); too easy PASS (none known cold; Jenga is the closest, kept because players must reason 18 layers x 3); estimable PASS; mainstream PASS; wording/units PASS (Peanuts scaled to thousands); repeat/variety PASS (no Dyson/Jenga/Peanuts-comic/Chaser/London Eye/Twinkies item in bank or logs; Jenga 54 and London Eye 32 capsules were only unvoted drafts on 2026-11-25; categories: invention, toy, comics, animal, landmark, food). No answer repeats Day 30 (11, 50, 25, 364, 10, 5).
- **Rejected while drafting:** The Shining's 127 takes (disputed vs Guinness's 148), Hershey's Kisses a day (Hershey says both 70M and 80M), first YouTube video length (18 vs 19 s), Motorola brick talk time (30 vs 60 min), Chuck Taylor eyelets (no reliable source), Hollywood sign letters (45, already used), Statue of Liberty crown windows (25 = Day 30's Titanic answer), Pony Express 10 days (10 = Day 30's von Trapp answer), Clark Griswold's 25,000 lights (Christmas lights a day after Rockefeller).
- **Sources:** verify-questions 31: 6/6 OK (Dyson: Gizmodo + dyson.com; Jenga: Wikipedia + Hasbro; Peanuts: History.com + Schulz Museum; Chaser: Popular Science + NPR; London Eye: EF blog + London Eye press pack; Twinkies: CBS + NBC). `daily-sets/2026-12-10.json` written.
- **Day 30 Q1:** left as the NFL ball-in-play question (no current-events swap). Best fresh story found was NASA astronaut Anil Menon's treadmill marathon on the ISS (Dec 5), skipped because Day 29 Q2 is the ISS orbits question (near-repeat, taste rule 16).

## 2026-12-09, ~9:20 AM MT / 8:20 AM PT — Day 31 Q1 (TikTok kids'-privacy settlement money for Trump's triumphal arch; $300 million)
- **Target:** Day 31, live midnight PT Thu Dec 10, 2026 (`dateForPuzzle(31)` = 2026-12-10). Inserted a new current-events Q1 into a day of six evergreen questions; shifted old Q1–Q5 down; dropped old Q6. Pre-edit copy: `.deploy/questions.src.before-day31-tiktok.mjs`.
- **Before:** Q1 Dyson prototypes 5127; Q2 Jenga blocks 54; Q3 Peanuts strips 18 thousand; Q4 Chaser toy names 1022; Q5 London Eye riders 800; Q6 Twinkies shelf life 45 days.
- **After:** Q1 TikTok settlement 300 million $; Q2 Dyson 5127; Q3 Jenga 54; Q4 Peanuts 18 thousand; Q5 Chaser 1022; Q6 London Eye 800.
- **Dropped:** "When Twinkies came back in 2013 after Hostess went bankrupt, how many days of shelf life did they get?" (45 days, icon cake). Restorable from the pre-edit copy.
- **Question (exact):** Trump says he's "entitled" to TikTok's kids'-privacy money for his triumphal arch. To the nearest million, how many dollars are being tapped? (22 words, 141 characters)
- **Answer / unit:** 300 / million $
- **Fact:** TikTok paid $300 million immediately to settle alleged children's privacy violations. Trump said he's "entitled" to spend it on Washington.
- **Sources:** NBC News, Dec 7, 2026, https://www.nbcnews.com/politics/trump-administration/white-house-tiktok-settlement-trump-arch-rcna613292 ("plan to use $300 million that TikTok paid the U.S. government for allegedly violating children's privacy to pay for his triumphal arch and other construction projects"; Trump: "I'm entitled to use it for the enhancement of Washington"). CBS News, https://www.cbsnews.com/news/trumps-triumphal-arch-d-c-makeover-tiktok-settlement/ ("the initial settlement payment from TikTok — $300 million"; settlement totaled $400 million, $300 million due immediately). Also AP, BBC, NPR, Washington Post. Note: a DOJ spokesperson told the BBC the money would not be used for the arch specifically; the question attributes the arch link to Trump's own "entitled" remark, and the $300 million figure is the amount officials confirmed is being tapped for his DC projects.
- **Why this story:** The TikTok-settlement-for-the-arch story was a top politics story Dec 6–9 (AP, BBC, NBC, CBS, NPR, WaPo) and The Poke ran a 21-reaction roundup on Dec 8 ("Donald Trump tried to justify spaffing away $300m of his TikTok windfall on that triumphal arch vanity project"). Onion hook: kids'-privacy settlement money, and the president says he's "entitled" to it for a triumphal arch. Number comes from the story.
- **Candidates considered:** Nicky Hilton shaming her nanny over a lobster salad (very viral: BuzzFeed jokes, The Poke, Page Six, TMZ, the restaurant trolling her; rejected because the salad price is reported as $50, $54 and $55, and 54 is Day 31 Jenga). JD Vance "committed to fraud" slip (mocked, no clean story number). Vietnam's 86-story Trump Tower in Hanoi (cost reported as $916M, $919M and $920M). Kennedy Center Honors moved to Capital One Arena, Trump warning about a collapsing ceiling in the wrong building (funny, no clean number; health-decline framing). Musk "universal epic income" (Musk over-featured; no hard number). Spaceballs: The New One trailer pulled (trailer news, no number). Andrew Tate child-sex charges and the NYC subway killing (not satire; minors/tragedy). Epstein files (not satire).
- **Gate:** check-candidates 0 failures, 0 warnings (first fact draft was 163 characters; shortened). Rules: fun/hook PASS ("entitled" + kids'-privacy money + vanity arch); estimable PASS (players reason in the hundreds of millions); not too easy PASS; mainstream PASS; wording/units PASS (3 digits, million $, no "about"); repeat/variety PASS (no TikTok-settlement or triumphal-arch question in the bank or log; the arch was only a considered-not-used candidate on Dec 5; 300 was a dropped bowling perfect-game answer on Day 22, different unit and story; Day 31's other five are invention, toy, comics, animal, landmark). verify-questions 31: 6/6 OK.
- **Repeat guard:** don't ask again about the TikTok children's-privacy settlement funding Trump's DC projects or triumphal arch, or the $300 million figure from that story.
- **Animations:** Day 31 Q1 needs a new scene (Game bot). Q2–Q6 are the old Q1–Q5 shifted down one slot (Twinkies dropped). `daily-sets/2026-12-10.json` rewritten.
- **Deployed:** commit `63832c4` via `scripts/deploy.sh`, pushed to GitHub main. Live `142655cd-42e1-496d-9394-18dc1a808166`, rollback `b7e50f38-7b15-47c7-8679-b94f583fe871`.
- **Verified (no plays recorded):** /api/health `{ok:true,days:31}`; /api/puzzle?day=30 byte-identical to the pre-deploy snapshot (md5 aa734f0b…); day=31 "not open (open: 30-30)"; /api/today?day=30 200; homepage and live `index-DE4gCsT0.js` contain no Day 31 Q1 text; dist/ had no hits; `tests/live-health.mjs` HEALTHY. No POST /api/guess was sent.

## 2026-12-10, ~10:45 AM MT / 9:45 AM PT — Day 32 (Dec 11) added: six new questions, Q1 Vevo shutdown (250 billion views)
- **Target:** Day 32, live midnight PT Fri Dec 11, 2026. The bank ended at Day 31, so Dec 11 would have wrapped back to Day 1. Logan approved the full set (Vevo as Q1) before shipping. Pre-edit copy: `.deploy/questions.src.before-day32-vevo.mjs`.
- **Day 32:** Q1 Vevo shutdown 250 billion views; Q2 The Shining "shine" scene 148 takes (Guinness record); Q3 NYC subway stations 472; Q4 Warhol Campbell's Soup Cans 32 canvases; Q5 Bohemian Rhapsody opera-section overdubs 180; Q6 Meryl Streep Oscar nominations 21.
- **Q1 question:** Vevo, the logo stuck in the corner of every 2010s music video, is shutting down. To the nearest billion, how many views did its videos rack up? (22 words)
- **Answer / unit:** 250 / billion views (sources: "more than 250 billion" / "some 250 billion", the company's own figure).
- **Sources:** https://www.musicbusinessworldwide.com/vevo-shock-video-service-to-shut-down-in-early-2027/ and https://www.billboard.com/pro/music-video-company-vevo-shutting-down/ (both Dec 8, 2026).
- **Why this story:** Vevo's board announced on Dec 8, 2026 that Vevo winds down by March 30, 2027; nostalgia-driven, trending. Alternative Q1 (Game bot's NYT buys Letterboxd, $330 million) was verified but is a sale price and followed Day 31's $300 million settlement Q1; not used.
- **Streep check:** "most for any actor" is supported: People (Jan 22, 2026) "Streep is still the actor with the most Oscar nominations ever, 21 total"; Wikipedia list (Dec 2, 2026) "most-nominated actor of all, with twenty-one". The People headline refers to a different record (youngest woman to seven nominations).
- **Gate:** check-candidates 0 failures, 1 warning (Shining name appears in log as a rejected 127-takes draft; Guinness 148 is named in the question). verify-questions 32: 6/6 OK.
- **Repeat guard:** don't ask again about Vevo's shutdown / 250 billion views, the Shining 148 takes, NYC subway stations, Warhol soup cans, Bohemian Rhapsody overdubs, or Streep's 21 nominations.

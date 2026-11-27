# Kytheros category expansion — Nov 12, 2026

Not deployed and not committed. Local build only.

## Categories
- **Total categories: 113** (the 39 originals, unchanged, plus 74 new). All 113 are used in the bank.
- New keys + share emoji (74):
  tree 🌳, forest 🌲, flower 🌸, bird 🐦, cat 🐱, horse 🐴, whale 🐋, butterfly 🦋, dinosaur 🦕, egg 🥚, snake 🐍, turtle 🐢, penguin 🐧, spider 🕷️, mushroom 🍄, cactus 🌵, sun ☀️, cloud ☁️, snow ❄️, fire 🔥, volcano 🌋, rainbow 🌈, island 🏝️, pizza 🍕, apple 🍎, bread 🍞, cheese 🧀, cake 🎂, chili 🌶️, corn 🌽, train 🚂, car 🚗, bike 🚲, helicopter 🚁, balloon 🎈, guitar 🎸, violin 🎻, drum 🥁, trumpet 🎺, camera 📷, paint 🎨, theater 🎭, microphone 🎤, computer 💻, phone 📱, robot 🤖, satellite 🛰️, battery 🔋, radio 📻, telescope 🔭, microscope 🔬, flask 🧪, dna 🧬, key 🔑, lamp 💡, umbrella ☂️, hat 🎩, shoe 👟, candle 🕯️, bell 🔔, gift 🎁, ring 💍, coin 🪙, map 🗺️, pyramid 🔺, compass 🧭, anchor ⚓, hourglass ⏳, thermometer 🌡️, gem 💎, magnet 🧲, shell 🐚, mailbox 📬, ice 🧊
- Each new key has an 8×8 sprite in `SPR` and a `[light, mid, dark]` `THEME` in `src/pixel.js`. They use the default `tile()` path, so there are no new special-case renderers or sizes. Each also has a unique emoji in `ICON_EMOJI` in `src/main.js` (113 keys, 113 unique emoji, so none fall back to 🧱). The keys are in the `ICONS` set in `scripts/build-data.mjs`.
- Skipped from the suggested list: bus, tractor, lemon, grape, sushi, wine, glasses, scissors, hammer. They had no good verified question, or their sprite would have duplicated another one (wine bottle vs. cup/Nebuchadnezzar).
- 🔺 is used for pyramid because there is no pyramid emoji.
- Rendered icon sheet (real `blockCanvas` output in Chrome): `/workspace/kytheros-icon-sheet.png`.

## Questions
- **77 new questions**: 74 cover the new categories (one each), and 3 more go to underused old categories (bridge: Akashi Kaikyō span; candy: PEZ 1927; brick: Empire State Building's ten million bricks).
- Days 3–30 (168 slots): **91 existing questions kept as-is** (their lines are copied verbatim), and **77 replaced**.
- Every day from 3 to 30 has 2–3 new-category questions (7 days have 2, 21 days have 3), mixed with 3–4 familiar ones.
- Every day has 6 different icons. Day 18's double `card` is fixed. No icon repeats on adjacent days anywhere in days 2–30; the only repeat is plane on days 1→2, which are locked. There is at most one "what year" question per day.
- Comments in `questions.src.mjs` now follow the PT schedule: Day 3 = Nov 12 extra puzzle, 4 PM to midnight PT; Day 4 = Nov 13 … Day 30 = Dec 9.

### Before → after
| | all 30 days | days 3–30 | days used (after) |
|---|---|---|---|
| plane | 11 → 5 | 9 → 3 | 1, 2 (locked), 14, 22, 30 |
| film | 9 → 4 | 9 → 4 | 4, 13, 18, 28 |
| ball | 18 → 9 | 17 → 8 | 2 (locked), 6, 9, 12, 16, 19, 22, 26, 29 |
| "how many episodes of…" | 7 → 2 | | Friends, Breaking Bad |

The remaining planes are the Wright Flyer's 120 ft, SR-71s built, and the An-225's engines. All of these are gone: the 747 built, the 737 MAX seats, the 777 seats, the second A380, Concorde, and the Wright 12-second flight.

Duplicate subjects removed: the second A380, the second Wright flight, snooker (Day 2 keeps it), baseball ×2, American football touchdown, NBA minutes, water polo / ice hockey / volleyball team sizes, Monopoly deeds (spaces kept), the Mayflower Compact (Mayflower passengers kept), protein kcal, the second piano question, Hangul 24 (same answer as Greek 24), the LOTR 11 Oscars (same as Titanic's 11, and now there is a Rings of Power question), Titanic Oscars (the Titanic lifeboats question is kept), the Seven Wonders question (now the Great Pyramid question), and capsaicin SHU (now the Carolina Reaper question).

Underused categories: candy 1→2, brick 1→2, bridge 1→2. Target, leaf, bee and cup are unchanged at 1, 1, 2 and 3. I found no other good verified questions for them in this pass.

### Replaced on days 3–30 (77)
- chess: How many squares are on a chessboard?
- plane: How many Concorde aircraft were built, including prototypes?
- film: How many episodes of Seinfeld were made?
- flag: How many US states share a border with Canada?
- bone: How many teeth are in a full set of adult human teeth (including wisdom teeth)?
- chess: How many possible chess games are there after each player has made 2 moves (4 plies)?
- crown: How many episodes of Game of Thrones were made?
- planet: How many Earth days long is one year on Mars?
- plane: How many Boeing 747s were built?
- scroll: How many people signed the US Declaration of Independence?
- clock: How many hours are in a leap year?
- ball: How many feet apart are the bases in Major League Baseball?
- flag: How many cantons does Switzerland have?
- fish: How many legs does a lobster have?
- film: How many Academy Awards did the film Titanic (1997) win?
- rocket: How many Space Shuttle orbiters flew in space?
- film: How many episodes of The Office (US) were made?
- paw: How many teeth does an adult cat have?
- moon: What is the Moon's average distance from Earth, in kilometres (to the nearest 100 km)?
- dice: How many pips (dots) are on a standard six-sided die in total?
- building: How tall is Toronto's CN Tower, in whole metres (rounded down)?
- clock: How many seconds are in a 365-day year?
- medal: How many hurdles are in the men's 110 m hurdles?
- mountain: How tall is Mount Kilimanjaro, in metres?
- planet: How many planets are in our solar system?
- building: How many rooms are in the White House?
- ball: How many players per team are in the water in water polo, including the goalkeeper?
- flag: How many states does India have?
- plane: What is the maximum certified passenger capacity of the Airbus A380?
- food: How many Scoville heat units is pure capsaicin rated at?
- letter: How many basic letters (jamo) does the modern Korean Hangul alphabet use?
- wave: How many countries border the Caspian Sea?
- rocket: How many people have flown to the Moon?
- ball: How many balls are on a snooker table at the start of a frame, including the cue ball?
- bone: How many bones make up the adult human skull?
- wave: How long is an Olympic swimming pool, in metres?
- building: How many floors does the Empire State Building have?
- flag: How many original colonies founded the United States?
- music: How many black keys are on a standard 88-key piano?
- globe: What is Earth's equatorial diameter, in kilometres?
- food: How many kilocalories are in one gram of fat?
- trophy: How many Oscars did The Lord of the Rings: The Return of the King win?
- planet: How many Earth days does it take Mercury to orbit the Sun (rounded)?
- building: How tall is the Tokyo Skytree, in metres?
- ball: How many players does a baseball team have on the field while defending?
- game: How many different tetromino shapes are in Tetris?
- letter: How many letters are in the modern Russian alphabet?
- wave: How many metres are in one nautical mile?
- scroll: How many members are in the US Senate?
- film: How many episodes of Fawlty Towers were made?
- globe: How many states does Australia have?
- scroll: How many voting members are in the US House of Representatives?
- food: How many US teaspoons are in a tablespoon?
- planet: How many planets in our solar system have rings?
- ball: How many players per team are on the ice in ice hockey, including the goaltender?
- castle: How many of the Seven Wonders of the Ancient World still stand today?
- food: How many kilocalories are in one gram of protein (approx.)?
- plane: How many seconds did the Wright brothers' first powered flight last?
- globe: How many countries share a border with Brazil?
- bolt: How many different 4-digit PINs are possible (0000–9999)?
- ball: How many points is a touchdown worth in American football?
- rocket: How many Apollo astronauts flew to the Moon twice?
- clock: How many seconds are in one week?
- film: How many episodes of The Wire were made?
- flag: How many US state names begin with the letter M?
- plane: What is the maximum seating capacity of a Boeing 737 MAX 10?
- ball: How many players per team are on the court in indoor volleyball?
- flag: How many sitting US presidents have been assassinated?
- letter: How many letters are in the Hawaiian alphabet?
- globe: What is Earth's circumference at the equator, in kilometres (rounded)?
- ball: How many points do you need to win a game of table tennis?
- ship: How many men signed the Mayflower Compact in 1620?
- dice: How many property deeds are in a standard Monopoly game (streets, railroads and utilities)?
- food: How many sticks of butter come in a standard US 1-pound box?
- ball: How many minutes long is a regulation NBA game (not counting overtime)?
- paw: How many legs does a spider have?
- plane: How many passengers can a Boeing 777-300 seat in an all-economy layout (maximum)?

## Days 1–2
The Day 1 and Day 2 question lines are **byte-identical** to the original: `diff` of the original lines 6–24 against the new lines 7–25 is empty, and `JSON.stringify(DAYS.slice(0,2))` matches. Only the header comment at line 1 changed.

## Checks
- `npm run build`: OK (`questions.json: 30 days, 180 questions`, vite built). This rewrote `worker/questions.json` and `dist/` locally.
- `npm run verify`: **180 verified, 0 need review.** 1 is `manual`: the Day 1 787-10 question, unchanged. The 737 MAX manual question was removed. All 77 new questions verify against Wikipedia. I also read each new match by eye to rule out false keyword hits, and checked every fun fact against the same page.
- `node tests/day.mjs`: all passed. I did not run e2e or share tests, because they hit production.
- Unchanged: CSS, scoring, the results cross-link, and the plane block sizing.

## Caveats / needs a human look
1. **Timing:** Day 3 goes live at 4 PM PT today, and the live Worker still has the old Day 3 (Phelps, Friends, …). If this ships, deploy before 4 PM PT. Changing Day 3 after people have played it would mismatch their saved answers and scores.
2. Weakest sprites at 8×8: bike, theater (masks), trumpet and bread (toast). They are readable but worth a glance on the icon sheet.
3. Some answers are "about / more than" figures exactly as Wikipedia states them: orchids 28,000; fungi 148,000 described; apple cultivars 7,500+; Stradivari ~650 surviving; Van Gogh ~860 oils; Model Ts "more than 15 million"; Pony Express ~1,900 mi. They are fine for a closeness-scored game.
4. The wording is pinned to avoid moving targets. The penguin count is "per the IOU (International Ornithologists' Union)" (17–19 elsewhere). The Carolina Reaper question asks about the average from its Guinness testing, not "hottest pepper", since Pepper X later overtook it. The blue whale question is "heaviest ever recorded", 190 t (estimates go up to 199 t). Hyperion's height was skipped because Wikipedia now lists a 2026 remeasure.
5. 13 of the new questions are "what year" questions, a new flavor for this bank. They are spread to at most one per day.
6. Verify used the shared cache at `/tmp/kyth-src`. The new pages were fetched today; the kept questions were checked against previously cached copies.

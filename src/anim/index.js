// Per-question answer animations: registry + lazy loader. main.js imports only this tiny file.
// three.js, the voxel kit and each scene load on demand (dynamic import), so they never touch the main bundle.
//
// To add a scene: drop `src/anim/<id>.js` exporting createScene(...) (see README.md) and add ONE line to SCENES.
//   text  : RegExp tested against the question text (required; keeps the match right even if questions get swapped)
//   date  : optional 'YYYY-MM-DD' puzzle date, index: optional 0-based question index (extra guard, both must match if given)
//   from  : the number the count starts at (a number the question states), or 0 to count up
//   max   : optional; skip the animation when the guess is above this (e.g. more survivors than sailors). OLD scenes only; scenes from
//           Day 18 (n27-*) have none: they play for ANY guess (0 .. 999,999,999,999,999) with the counter on the real number.
const SCENES = [
  { id: 'nap', date: '2026-11-21', index: 0, text: /nodding off/i, from: 0, load: () => import('./q1-nap.js') },
  { id: 'photon', date: '2026-11-21', index: 1, text: /light from the Sun/i, from: 0, load: () => import('./q2-photon.js') },
  { id: 'magellan-ship', date: '2026-11-21', index: 2, text: /Magellan.*Victoria/i, from: 270, max: 270, load: () => import('./style-ship.js') },
  { id: 'hotdogs', date: '2026-11-21', index: 3, text: /Nathan's Hot Dog/i, from: 0, load: () => import('./q4-hotdogs.js') },
  { id: 'records', date: '2026-11-21', index: 4, text: /Beatles.*Hot 100/i, from: 0, load: () => import('./q5-records.js') },
  { id: 'amendments', date: '2026-11-21', index: 5, text: /amendments.*Constitution/i, from: 0, load: () => import('./q6-amendments.js') },
  { id: 'memecoin', date: '2026-11-22', index: 0, text: /memecoin.*market cap/i, from: 0, load: () => import('./q1-memecoin.js') },
  { id: 'mayflower', date: '2026-11-22', index: 1, text: /passengers.*Mayflower/i, from: 0, max: 1000, load: () => import('./q2-mayflower.js') },
  { id: 'calment', date: '2026-11-22', index: 2, text: /Jeanne Calment/i, from: 0, max: 200, load: () => import('./q3-calment.js') },
  { id: 'maglev', date: '2026-11-22', index: 3, text: /L0 Series maglev/i, from: 0, max: 1500, load: () => import('./q4-maglev.js') },
  { id: 'starfish', date: '2026-11-22', index: 4, text: /starfish|sea star/i, from: 0, max: 200, load: () => import('./q5-starfish.js') },
  { id: 'sherman', date: '2026-11-22', index: 5, text: /General Sherman/i, from: 0, max: 1500, load: () => import('./q6-sherman.js') },
  { id: 'gta6', date: '2026-11-23', index: 0, text: /GTA VI.*day one/i, from: 0, max: 12000000000, load: () => import('./q1-gta6.js') },
  { id: 'isner', date: '2026-11-23', index: 1, text: /longest tennis match/i, from: 0, max: 400, load: () => import('./q2-isner.js') },
  { id: 'alaska', date: '2026-11-23', index: 2, text: /pay Russia for Alaska/i, from: 0, max: 1000000000000, load: () => import('./q3-alaska.js') },
  { id: 'wadlow', date: '2026-11-23', index: 3, text: /Robert Wadlow/i, from: 0, max: 300, load: () => import('./q4-wadlow.js') },
  { id: 'hundredyears', date: '2026-11-23', index: 4, text: /Hundred Years/i, from: 0, max: 1000, load: () => import('./q5-hundredyears.js') },
  { id: 'trumpet', date: '2026-11-23', index: 5, text: /valves.*trumpet/i, from: 0, max: 50, load: () => import('./q6-trumpet.js') },
  { id: 'nvidia', date: '2026-11-24', index: 0, text: /Jensen Huang.*market value/i, from: 0, max: 100000, load: () => import('./n24-nvidia.js') },
  { id: 'kfc', date: '2026-11-24', index: 1, text: /herbs and spices.*KFC/i, from: 0, max: 500, load: () => import('./n24-kfc.js') },
  { id: 'gold', date: '2026-11-24', index: 2, text: /atomic number of gold/i, from: 0, max: 120, load: () => import('./n24-gold.js') },
  { id: 'alcatraz', date: '2026-11-24', index: 3, text: /escaped Alcatraz/i, from: 0, max: 2000, load: () => import('./n24-alcatraz.js') },
  { id: 'dogteeth', date: '2026-11-24', index: 4, text: /teeth.*adult dog|adult dog.*teeth/i, from: 0, max: 126, load: () => import('./n24-dogteeth.js') },
  { id: 'esbbricks', date: '2026-11-24', index: 5, text: /bricks.*Empire State/i, from: 0, max: 1000, load: () => import('./n24-esbbricks.js') },
  { id: 'hungergames', date: '2026-11-25', index: 0, text: /Hunger Games.*overseas/i, from: 0, max: 2000, load: () => import('./n25-hungergames.js') },
  { id: 'shuttle', date: '2026-11-25', index: 1, text: /Space Shuttle missions/i, from: 0, max: 600, load: () => import('./n25-shuttle.js') },
  { id: 'egghatch', date: '2026-11-25', index: 2, text: /fertile chicken egg.*hatch|egg.*hatch/i, from: 0, max: 400, load: () => import('./n25-egghatch.js') },
  { id: 'rugby', date: '2026-11-25', index: 3, text: /players per team.*rugby union|rugby union.*players per team/i, from: 0, max: 60, load: () => import('./n25-rugby.js') },
  { id: 'edison', date: '2026-11-25', index: 4, text: /Edison.*(patent|light bulb)/i, from: 1700, max: 2100, load: () => import('./n25-edison.js') },
  { id: 'disneyoscars', date: '2026-11-25', index: 5, text: /Walt Disney.*Academy Award/i, from: 0, max: 100, load: () => import('./n25-disneyoscars.js') },
  { id: 'bluewhale', date: '2026-11-26', index: 2, text: /heaviest blue whale/i, from: 0, max: 1000, load: () => import('./n26-bluewhale.js') },
  { id: 'fahrenheit', date: '2026-11-26', index: 4, text: /Fahrenheit/i, from: 0, max: 1500, load: () => import('./n26-fahrenheit.js') },
  { id: 'parade', date: '2026-11-26', index: 0, text: /Macy's parade.*balloons/i, from: 0, max: 500, load: () => import('./n26-parade.js') },
  { id: 'tarotspread', date: '2026-11-26', index: 1, text: /cards.*tarot deck/i, from: 0, max: 500, load: () => import('./n26-tarotspread.js') },
  { id: 'leningrad', date: '2026-11-26', index: 3, text: /Siege of Leningrad/i, from: 0, max: 5000, load: () => import('./n26-leningrad.js') },
  { id: 'everest', date: '2026-11-26', index: 5, text: /Mount Everest/i, from: 0, max: 30000, load: () => import('./n26-everest.js') },
  { id: 'datacenter', date: '2026-11-27', index: 0, text: /AI data center.*\$10 billion/i, from: 0, load: () => import('./n27-datacenter.js') },
  { id: 'chicago', date: '2026-11-27', index: 1, text: /murders.*Chicago in 2025/i, from: 0, load: () => import('./n27-chicago.js') },
  { id: 'blackfriday', date: '2026-11-27', index: 2, text: /average American spend on Black Friday/i, from: 0, load: () => import('./n27-blackfriday.js') },
  { id: 'dwts', date: '2026-11-27', index: 3, text: /Connor Wood.*Dancing with the Stars/i, from: 0, load: () => import('./n27-dwts.js') },
  { id: 'jfk', date: '2026-11-27', index: 4, text: /international destinations.*JFK/i, from: 0, load: () => import('./n27-jfk.js') },
  { id: 'holmes', date: '2026-11-27', index: 5, text: /Elizabeth Holmes/i, from: 0, load: () => import('./n27-holmes.js') },
  { id: 'achertz', date: '2026-11-28', index: 2, text: /household (AC )?(electricity|power|current)|frequency.*\b(AC|Europe|mains)\b|Europe.*\b(frequency|hertz)/i, from: 0, load: () => import('./n28-achertz.js') },
  { id: 'hummingbird', date: '2026-11-28', index: 5, text: /hummingbird.s heart/i, from: 0, load: () => import('./n28-hummingbird.js') },
  { id: 'greekletters', date: '2026-11-28', index: 4, text: /letters.*Greek alphabet/i, from: 0, load: () => import('./n28-greekletters.js') },
  { id: 'erastour', date: '2026-11-28', index: 1, text: /shows were in Taylor Swift.s Eras Tour/i, from: 0, load: () => import('./n28-erastour.js') },
  { id: 'nikeswoosh', date: '2026-11-28', index: 0, text: /Nike pay for its swoosh/i, from: 0, load: () => import('./n28-nikeswoosh.js') },
  { id: 'starmind', date: '2026-11-29', index: 0, text: /FCC.*SpaceX.*AI data centers in orbit|thousand satellites does the approval allow/i, from: 0, load: () => import('./n29-starmind.js') },
  { id: 'showerwater', date: '2026-11-28', index: 3, text: /water does an average shower use/i, from: 0, load: () => import('./n28-showerwater.js') },
  { id: 'nyeball', date: '2026-11-29', index: 5, text: /Times Square New Year.s Eve ball.*Waterford crystals/i, from: 0, load: () => import('./n29-nyeball.js') },
  { id: 'crayola', date: '2026-11-29', index: 4, text: /crayons does Crayola make/i, from: 0, load: () => import('./n29-crayola.js') },
  { id: 'daftpunk', date: '2026-11-29', index: 3, text: /Daft Punk.s .Around the World/i, from: 0, load: () => import('./n29-daftpunk.js') },
  { id: 'dollarfold', date: '2026-11-29', index: 2, text: /fold a U\.?S\.? dollar bill/i, from: 0, load: () => import('./n29-dollarfold.js') },
  { id: 'menorah', date: '2026-11-30', index: 1, text: /branches does a Hanukkah menorah/i, from: 0, load: () => import('./n30-menorah.js') },
  { id: 'titleist', date: '2026-11-29', index: 1, text: /dimples.*Titleist Pro V1|Titleist Pro V1.*dimples/i, from: 0, load: () => import('./n29-titleist.js') },
  { id: 'popcorn', date: '2026-11-30', index: 3, text: /popcorn kernel.s hull burst/i, from: 0, load: () => import('./n30-popcorn.js') },
  { id: 'salvator', date: '2026-11-30', index: 0, text: /Salvator Mundi/i, from: 0, load: () => import('./n30-salvator.js') },
  { id: 'magnacarta', date: '2026-11-30', index: 2, text: /Magna Carta.*sealed|sealed.*Magna Carta/i, from: 0, load: () => import('./n30-magnacarta.js') },
  { id: 'burj', date: '2026-11-30', index: 4, text: /Burj Khalifa.*floors|floors.*Burj Khalifa/i, from: 0, load: () => import('./n30-burj.js') },
  { id: 'cullinan', date: '2026-11-30', index: 5, text: /carats.*largest gem diamond|largest gem diamond.*carats/i, from: 0, load: () => import('./n30-cullinan.js') },
  { id: 'khanna', date: '2026-12-01', index: 0, text: /Ro Khanna.*Michigan|Michigan.*Ro Khanna/i, from: 0, load: () => import('./d01-khanna.js') },
  { id: 'boil', date: '2026-12-01', index: 5, text: /water boil.*sea level|boil.*at sea level/i, from: 0, load: () => import('./n01-boil.js') },
  { id: 'xmastrees', date: '2026-12-02', index: 0, text: /hologram Christmas tree.*White House|White House put up.*Christmas trees/i, from: 0, load: () => import('./d02-xmastrees.js') },
  { id: 'foxad', date: '2026-12-02', index: 1, text: /Fox charge for a 30-second Super Bowl LIX ad/i, from: 0, load: () => import('./d02-foxad.js') },
  { id: 'wrightflyer', date: '2026-12-02', index: 3, text: /Wright Flyer travel on the first powered flight/i, from: 0, load: () => import('./d02-wright.js') },
  { id: 'spotify-audio-twin', date: '2026-12-03', index: 0, text: /monthly users does Spotify have/i, from: 0, load: () => import('./d03-spotify-audio-twin.js') },
  { id: 'heartblood', date: '2026-12-03', index: 1, text: /gallons of blood.*human heart/i, from: 0, load: () => import('./d03-heartblood.js') },
  { id: 'rocky-steps', date: '2026-12-03', index: 2, text: /stone steps climb to the entrance of the Philadelphia Museum of Art/i, from: 0, load: () => import('./d03-rocky-steps.js') },
  { id: 'denali', date: '2026-12-02', index: 4, text: /Denali.*North America.s highest peak/i, from: 0, load: () => import('./d02-denali.js') },
  { id: 'euflags', date: '2026-12-01', index: 1, text: /countries are in the European Union/i, from: 0, load: () => import('./d01-euflags.js') },
  { id: 'mapleleaf', date: '2026-12-01', index: 2, text: /maple leaf on Canada.s flag/i, from: 0, load: () => import('./d01-mapleleaf.js') },
  { id: 'disneyrail', date: '2026-12-02', index: 5, text: /opening of Disneyland and the opening of Walt Disney World/i, from: 0, load: () => import('./d02-disneyrail.js') },
  { id: 'modelt', date: '2026-12-01', index: 3, text: /Ford Model Ts were built/i, from: 0, load: () => import('./d01-modelt.js') },
  { id: 'philippines', date: '2026-12-01', index: 4, text: /islands make up the Philippines/i, from: 0, load: () => import('./d01-philippines.js') },
  { id: 'louvre-pyramid', date: '2026-12-03', index: 4, text: /Louvre Pyramid/i, from: 0, load: () => import('./d03-louvre-pyramid.js') },
  { id: 'scrabble-board', date: '2026-12-03', index: 3, text: /squares are on a Scrabble board/i, from: 0, load: () => import('./d03-scrabble-board.js') },
  { id: 'chromosomes', date: '2026-12-02', index: 2, text: /chromosomes.*typical human cell|typical human cell.*chromosomes/i, from: 0, load: () => import('./d02-chromosomes.js') },
  { id: 'coke-can', date: '2026-12-03', index: 5, text: /calories.*12-ounce can of Coca-Cola|12-ounce can of Coca-Cola.*calories/i, from: 0, load: () => import('./d03-coke-can.js') },
  { id: 'elvis-candles', date: '2026-12-05', index: 0, text: /Elvis is alive/i, from: 0, load: () => import('./d05-elvis-candles.js') },
  { id: 'wimbledon-balls', date: '2026-12-04', index: 3, text: /tennis balls are used at Wimbledon/i, from: 0, load: () => import('./n25-wimbledon-balls.js') },
  { id: 'washington-inaugural', date: '2026-12-04', index: 2, text: /George Washington's second inaugural address is the shortest ever given/i, from: 0, load: () => import('./n25-washington-inaugural.js') },
  { id: 'bitcoin-crash', date: '2026-12-04', index: 0, text: /Bitcoin sink/i, from: 0, load: () => import('./n25-bitcoin.js') },
  { id: 'roulette-wheel', date: '2026-12-04', index: 4, text: /pockets are on an American roulette wheel/i, from: 0, load: () => import('./n25-roulette-wheel.js') },
  { id: 'ipod-songs', date: '2026-12-04', index: 5, text: /first iPod could hold/i, from: 0, load: () => import('./n25-ipod-songs.js') },
  { id: 'lombardi-scale', date: '2026-12-05', index: 1, text: /Vince Lombardi Trophy/i, from: 0, load: () => import('./d05-lombardi.js') },
  { id: 'russia-timezones', date: '2026-12-04', index: 1, text: /time zones does Russia have/i, from: 0, load: () => import('./n25-russia-timezones.js') },
  { id: 'sun-earths', date: '2026-12-05', index: 3, text: /Earths could line up side by side across the width of the Sun/i, from: 0, load: () => import('./d05-sun-earths.js') },
  { id: 'bills-scale', date: '2026-12-05', index: 5, text: /pounds does one million dollars weigh/i, from: 0, load: () => import('./d05-bills-scale.js') },
  { id: 'brazil-flag', date: '2026-12-05', index: 4, text: /stars are on the flag of Brazil/i, from: 0, load: () => import('./d05-brazil-flag.js') },
  { id: 'wiffle', date: '2026-12-06', index: 3, text: /oblong holes are cut into a Wiffle ball/i, from: 0, load: () => import('./d06-wiffle.js') },
  { id: 'pb-jar', date: '2026-12-05', index: 2, text: /12-ounce jar of peanut butter/i, from: 0, load: () => import('./d05-pb-jar.js') },
  { id: 'corn-kernels', date: '2026-12-06', index: 4, text: /kernels are on an average ear of corn/i, from: 0, load: () => import('./d06-corn.js') },
  { id: 'gretzky-goals', date: '2026-12-06', index: 1, text: /regular-season goals did Wayne Gretzky/i, from: 0, load: () => import('./d06-gretzky.js') },
  { id: 'hercules', date: '2026-12-06', index: 2, text: /labors did Hercules/i, from: 0, load: () => import('./d06-hercules.js') },
  { id: 'waltz-days', date: '2026-12-06', index: 0, text: /Mike Waltz, who once added a journalist/i, from: 0, load: () => import('./d06-waltz-days.js') },
  { id: 'rockettes', date: '2026-12-06', index: 5, text: /Radio City Rockettes' famous kick line/i, from: 0, load: () => import('./d06-rockettes.js') },
  { id: 'viper-wheel', date: '2026-12-07', index: 0, text: /stole a wheel off a moon rover/i, from: 0, load: () => import('./d07-viper-wheel.js') },
  { id: 'green-eggs', date: '2026-12-07', index: 1, text: /Green Eggs and Ham on a bet/i, from: 0, load: () => import('./d07-green-eggs.js') },
  { id: 'maple-sap', date: '2026-12-07', index: 2, text: /gallons of maple sap/i, from: 0, load: () => import('./d07-maple-sap.js') },
  { id: 'rubiks', date: '2026-12-07', index: 3, text: /scrambled Rubik's Cube/i, from: 0, load: () => import('./d07-rubiks.js') },
  { id: 'big-mac', date: '2026-12-07', index: 4, text: /calories are in a McDonald's Big Mac/i, from: 0, load: () => import('./d07-big-mac.js') },
  { id: 'monument-steps', date: '2026-12-07', index: 5, text: /steps lead up the inside of the Washington Monument/i, from: 0, load: () => import('./d07-monument.js') },
  { id: 'iss-orbits', date: '2026-12-08', index: 1, text: /International Space Station orbit the Earth/i, from: 0, load: () => import('./d08-iss-orbits.js') },
  { id: 'pacman-dots', date: '2026-12-08', index: 2, text: /dots, including the four power pellets, must Pac-Man eat to clear a maze/i, from: 0, load: () => import('./d08-pacman-dots.js') },
  { id: 'shuttlecock', date: '2026-12-08', index: 5, text: /feathers are on a feather badminton shuttlecock/i, from: 0, load: () => import('./d08-shuttlecock.js') },
  { id: 'lincoln-columns', date: '2026-12-08', index: 4, text: /Doric columns ring the outside of the Lincoln Memorial/i, from: 0, load: () => import('./d08-lincoln-columns.js') },
  { id: 'president-salary', date: '2026-12-08', index: 3, text: /US president's yearly salary/i, from: 0, load: () => import('./d08-president-salary.js') },
  { id: 'drake-concert', date: '2026-12-08', text: /masked villain was Drake/i, from: 0, load: () => import('./d08-drake-concert.js') },
  { id: 'nfl-live-ball', date: '2026-12-09', index: 0, text: /typical NFL game.*ball actually in play/i, from: 0, load: () => import('./d09-nfl-live-ball.js') },
  { id: 'tootsie-licks', date: '2026-12-09', text: /licks did it take to reach the center of a Tootsie Pop/i, from: 0, load: () => import('./d09-tootsie-licks.js') },
  { id: 'titanic-hindenburg', date: '2026-12-09', text: /sinking of the Titanic and the Hindenburg/i, from: 0, load: () => import('./d09-titanic-hindenburg.js') },
  { id: 'rockefeller-lights', date: '2026-12-09', text: /lights decorate the Rockefeller Center Christmas Tree/i, from: 0, load: () => import('./d09-rockefeller-lights.js') },
  { id: 'von-trapp', date: '2026-12-09', text: /real Captain Georg von Trapp/i, from: 7, load: () => import('./d09-von-trapp.js') },
  { id: 'daily-trash', date: '2026-12-09', index: 5, text: /how much trash does the average American throw away each day/i, from: 0, load: () => import('./d09-daily-trash.js') },
  { id: 'tiktok-arch', date: '2026-12-10', index: 0, text: /triumphal arch/i, from: 0, load: () => import('./d10-tiktok-arch.js') },
  { id: 'dyson', date: '2026-12-10', index: 1, text: /prototypes did he make/i, from: 0, load: () => import('./d10-dyson.js') },
  { id: 'jenga', date: '2026-12-10', index: 2, text: /wooden blocks are in a classic Jenga tower/i, from: 0, load: () => import('./d10-jenga.js') },
  { id: 'peanuts', date: '2026-12-10', index: 3, text: /Charles Schulz drew every Peanuts strip/i, from: 0, load: () => import('./d10-peanuts.js') },
  { id: 'chaser', date: '2026-12-10', index: 4, text: /Chaser the border collie/i, from: 0, load: () => import('./d10-chaser.js') },
  { id: 'londoneye', date: '2026-12-10', index: 5, text: /London Eye has 32 passenger capsules/i, from: 0, load: () => import('./d10-londoneye.js') },
  { id: 'vevo', date: '2026-12-11', index: 0, text: /how many views did its videos rack up/i, from: 0, load: () => import('./d11-vevo.js') },
  { id: 'shining', date: '2026-12-11', index: 1, text: /How many takes earned a Guinness World Record/i, from: 0, load: () => import('./d11-shining.js') },
  { id: 'subway', date: '2026-12-11', index: 2, text: /how many stations does the New York City subway have/i, from: 0, load: () => import('./d11-subway.js') },
  { id: 'warhol', date: '2026-12-11', index: 3, text: /How many canvases were there/i, from: 0, load: () => import('./d11-warhol.js') },
  { id: 'bohemian', date: '2026-12-11', index: 4, text: /separate vocal overdubs/i, from: 0, load: () => import('./d11-bohemian.js') },
  { id: 'streep', date: '2026-12-11', index: 5, text: /How many Oscar nominations has Meryl Streep earned/i, from: 0, load: () => import('./d11-streep.js') },
  { id: 'rapgod', date: '2026-12-12', index: 0, text: /Rap God/i, from: 0, load: () => import('./d12-rapgod.js') },
  { id: 'ruby-slippers', date: '2026-12-12', index: 1, text: /ruby slippers/i, from: 0, load: () => import('./d12-slippers.js') },
  { id: 'worldcup-teams', date: '2026-12-12', index: 2, text: /2026 FIFA World Cup/i, from: 0, load: () => import('./d12-worldcup.js') },
  { id: 'crocs-holes', date: '2026-12-12', index: 3, text: /Classic Crocs clog/i, from: 0, load: () => import('./d12-crocs.js') },
  { id: 'at-states', date: '2026-12-12', index: 4, text: /Appalachian Trail/i, from: 0, load: () => import('./d12-trail.js') },
  { id: 'got-episodes', date: '2026-12-12', index: 5, text: /Game of Thrones/i, from: 0, load: () => import('./d12-thrones.js') },
  { id: 'falcon-pieces', date: '2026-12-13', index: 0, text: /Millennium Falcon/i, from: 0, load: () => import('./d13-falcon.js') },
  { id: 'venti-oz', date: '2026-12-13', index: 1, text: /hot Venti drink/i, from: 0, load: () => import('./d13-venti.js') },
  { id: 'bowling-lane', date: '2026-12-13', index: 2, text: /foul line to the front pin/i, from: 0, load: () => import('./d13-bowling.js') },
  { id: 'final-jeopardy', date: '2026-12-13', index: 3, text: /Final Jeopardy/i, from: 0, load: () => import('./d13-jeopardy.js') },
  { id: 'pledge-words', date: '2026-12-13', index: 4, text: /Pledge of Allegiance/i, from: 0, load: () => import('./d13-pledge.js') },
  { id: 'route66', date: '2026-12-13', index: 5, text: /original Route 66/i, from: 0, load: () => import('./d13-route66.js') },
  { id: 'd15-whoa-yo', date: '2026-12-15', index: 0, text: /Beth Johnson/i, from: 0, load: () => import('./n36-yoyo.js') },
  { id: 'd15-longest-baseball', date: '2026-12-15', index: 1, text: /Pawtucket Red Sox/i, from: 0, load: () => import('./n36-baseball.js') },
  { id: 'd15-gateway-arch', date: '2026-12-15', index: 2, text: /Gateway Arch in St/i, from: 0, load: () => import('./n36-gateway.js') },
  { id: 'd15-apollo-eagle', date: '2026-12-15', index: 3, text: /Apollo 11/i, from: 0, load: () => import('./d15-second-three.js').then(m => ({ createScene: m.apollo })) },
  { id: 'd15-record-pizza', date: '2026-12-15', index: 4, text: /record-setting pizza Airrack/i, from: 0, load: () => import('./d15-second-three.js').then(m => ({ createScene: m.pizza })) },
  { id: 'd15-giant-kelp', date: '2026-12-15', index: 5, text: /Giant kelp/i, from: 0, load: () => import('./d15-second-three.js').then(m => ({ createScene: m.kelp })) },
  { id: 'midweek-mercury', date: '2026-12-16', index: 0, text: /Mercury take/i, from: 0, load: () => import('./d16-17-midweek.js').then(m => m.scenes.mercury) },
  { id: 'midweek-narwhal', date: '2026-12-16', index: 1, text: /male narwhal/i, from: 0, load: () => import('./d16-17-midweek.js').then(m => m.scenes.narwhal) },
  { id: 'midweek-eisenhower', date: '2026-12-16', index: 2, text: /1971 Eisenhower dollar/i, from: 0, load: () => import('./d16-17-midweek.js').then(m => m.scenes.eisenhower) },
  { id: 'midweek-snowperson', date: '2026-12-16', index: 3, text: /Olympia the snowwoman/i, from: 0, load: () => import('./d16-17-midweek.js').then(m => m.scenes.snowperson) },
  { id: 'midweek-oscar', date: '2026-12-16', index: 4, text: /standard Oscar statuette/i, from: 0, load: () => import('./d16-17-midweek.js').then(m => m.scenes.oscar) },
  { id: 'midweek-bridge', date: '2026-12-16', index: 5, text: /On the Golden Gate Bridge/i, from: 0, load: () => import('./d16-17-midweek.js').then(m => m.scenes.bridge) },
  { id: 'midweek-pool', date: '2026-12-17', index: 0, text: /In an Olympic swimming pool/i, from: 0, load: () => import('./d16-17-midweek.js').then(m => m.scenes.pool) },
  { id: 'midweek-bell', date: '2026-12-17', index: 1, text: /Philadelphia’s Liberty Bell/i, from: 0, load: () => import('./d16-17-midweek.js').then(m => m.scenes.bell) },
  { id: 'midweek-chess', date: '2026-12-17', index: 2, text: /make up a standard chessboard/i, from: 0, load: () => import('./d16-17-midweek.js').then(m => m.scenes.chess) },
  { id: 'midweek-matterhorn', date: '2026-12-17', index: 3, text: /Disneyland built its own Matterhorn/i, from: 0, load: () => import('./d16-17-midweek.js').then(m => m.scenes.matterhorn) },
  { id: 'midweek-postal', date: '2026-12-17', index: 4, text: /U\.S\. ZIP Code launched/i, from: 0, load: () => import('./d16-17-midweek.js').then(m => m.scenes.postal) },
  { id: 'midweek-hubble', date: '2026-12-17', index: 5, text: /Hubble Space Telescope take to orbit Earth/i, from: 0, load: () => import('./d16-17-midweek.js').then(m => m.scenes.hubble) },
  { id: 'weekend-pumpkin', date: '2026-12-18', index: 0, text: /Ron Wallace grew a pumpkin/i, from: 0, load: () => import('./d18-20-weekend.js').then(m => ({ createScene: m.scenes.pumpkin })) },
  { id: 'weekend-duck', date: '2026-12-18', index: 1, text: /Florentijn Hofman floated/i, from: 0, load: () => import('./d18-20-weekend.js').then(m => ({ createScene: m.scenes.duck })) },
  { id: 'weekend-canyon', date: '2026-12-18', index: 2, text: /Rafting through the Grand Canyon/i, from: 0, load: () => import('./d18-20-weekend.js').then(m => ({ createScene: m.scenes.canyon })) },
  { id: 'weekend-paper', date: '2026-12-18', index: 3, text: /Liu Liwen set a distance record/i, from: 0, load: () => import('./d18-20-weekend.js').then(m => ({ createScene: m.scenes.paper })) },
  { id: 'weekend-voyager', date: '2026-12-18', index: 4, text: /Voyager Golden Record/i, from: 0, load: () => import('./d18-20-weekend.js').then(m => ({ createScene: m.scenes.voyager })) },
  { id: 'weekend-library', date: '2026-12-18', index: 5, text: /volumes did Congress buy from Thomas Jefferson/i, from: 0, load: () => import('./d18-20-weekend.js').then(m => ({ createScene: m.scenes.library })) },
  { id: 'weekend-rubber', date: '2026-12-19', index: 0, text: /elephant-sized rubber band ball/i, from: 0, load: () => import('./d18-20-weekend.js').then(m => ({ createScene: m.scenes.rubber })) },
  { id: 'weekend-eiffel', date: '2026-12-19', index: 1, text: /top of the Eiffel Tower/i, from: 0, load: () => import('./d18-20-weekend.js').then(m => ({ createScene: m.scenes.eiffel })) },
  { id: 'weekend-scarf', date: '2026-12-19', index: 2, text: /Simon Fannon knitted/i, from: 0, load: () => import('./d18-20-weekend.js').then(m => ({ createScene: m.scenes.scarf })) },
  { id: 'weekend-iphone', date: '2026-12-19', index: 3, text: /original iPhone launched/i, from: 0, load: () => import('./d18-20-weekend.js').then(m => ({ createScene: m.scenes.iphone })) },
  { id: 'weekend-dream', date: '2026-12-19', index: 4, text: /Dream Team swept/i, from: 0, load: () => import('./d18-20-weekend.js').then(m => ({ createScene: m.scenes.dream })) },
  { id: 'weekend-ginger', date: '2026-12-19', index: 5, text: /record-setting gingerbread house/i, from: 0, load: () => import('./d18-20-weekend.js').then(m => ({ createScene: m.scenes.ginger })) },
  { id: 'weekend-frozen', date: '2026-12-20', index: 0, text: /Elsa switching languages/i, from: 0, load: () => import('./d18-20-weekend.js').then(m => ({ createScene: m.scenes.frozen })) },
  { id: 'weekend-home', date: '2026-12-20', index: 1, text: /house from Home Alone with LEGO/i, from: 0, load: () => import('./d18-20-weekend.js').then(m => ({ createScene: m.scenes.home })) },
  { id: 'weekend-bottle', date: '2026-12-20', index: 2, text: /message in a bottle thrown from a German ship/i, from: 0, load: () => import('./d18-20-weekend.js').then(m => ({ createScene: m.scenes.bottle })) },
  { id: 'weekend-penalty', date: '2026-12-20', index: 3, text: /penalty spot from the goal line/i, from: 0, load: () => import('./d18-20-weekend.js').then(m => ({ createScene: m.scenes.penalty })) },
  { id: 'weekend-hope', date: '2026-12-20', index: 4, text: /Hope Diamond/i, from: 0, load: () => import('./d18-20-weekend.js').then(m => ({ createScene: m.scenes.hope })) },
  { id: 'weekend-clockface', date: '2026-12-20', index: 5, text: /clock faces above Big Ben/i, from: 0, load: () => import('./d18-20-weekend.js').then(m => ({ createScene: m.scenes.clockface })) },
];

const LOAD_TIMEOUT_MS = 1500;
const reduced = () => { try { return matchMedia('(prefers-reduced-motion: reduce)').matches; } catch { return false; } };

export function findScene(q, { index, date } = {}) {
  if (!q || typeof q.q !== 'string') return null;
  return SCENES.find((s) => s.text.test(q.q) && (s.date == null || date == null || s.date === date) && (s.index == null || index == null || s.index === index)) || null;
}

let webglOk = null;
function hasWebGL() {
  if (webglOk !== null) return webglOk;
  try { const c = document.createElement('canvas'); const gl = c.getContext('webgl2') || c.getContext('webgl'); webglOk = !!gl; gl?.getExtension('WEBGL_lose_context')?.loseContext(); }
  catch { webglOk = false; }
  return webglOk;
}

const cache = new Map();
function loadScene(s) {
  if (!cache.has(s.id)) {
    const p = Promise.all([import('./inline.js'), s.load()]);
    p.then(([inline]) => inline.warmBadges?.()).catch(() => {});
    p.catch(() => cache.delete(s.id));   // allow a retry next time if the chunk failed
    cache.set(s.id, p);
  }
  return cache.get(s.id);
}

// ---- instant start (see inline.js "instant start") --------------------------------------------------------------
// speculate: after the player types a number and pauses, build the real scene for that exact guess off-screen; Stack It adopts it.
let submitted = false, spec = null, specTimer = 0, gen = 0;
const coarse = () => { try { return matchMedia('(pointer: coarse)').matches; } catch { return true; } };
const saver = () => { try { return !!navigator.connection?.saveData; } catch { return false; } };
function dropSpec() { clearTimeout(specTimer); const o = spec; spec = null; try { o?.prep?.dispose(); } catch {} }
const playable = (s, g) => Number.isFinite(g) && g >= 0 && !(s.max != null && g > s.max) && !reduced() && hasWebGL();

/** Start downloading the scene while the player is still reading the question. Never throws. */
export function prefetchAnswerAnim(q, ctx) {
  try {
    dropSpec(); submitted = false;
    const my = ++gen, s = findScene(q, ctx);
    if (!s || reduced() || !hasWebGL()) return;
    loadScene(s).then(([inline, scene]) => {
      // The first dollar-fold shader compile was particularly slow in the phone benchmark.
      // Warm it during idle time while the question is still open and the input is untouched.
      if (s.id !== 'dollarfold' || dollarWarmed || saver() || !window.requestIdleCallback) return;
      setTimeout(() => requestIdleCallback(() => {
        if (my !== gen || submitted || spec || document.hidden || dollarWarmed) return;
        const prep = inline.prepareScene?.(scene, { from: s.from, to: s.from + 1 });
        if (!prep) return;
        try { prep.firstFrame(); dollarWarmed = true; } catch {}
        finally { prep.dispose(); }
      }), 600);
    }).catch(() => {});
  } catch {}
}
let dollarWarmed = false;

/** The player typed `guess` for q: after a pause, pre-build the scene for exactly that number. Never throws. */
export function speculateAnswerAnim(q, ctx, guess) {
  try {
    clearTimeout(specTimer); gen++;
    const s = findScene(q, ctx), g = Number(guess);
    if (spec && !(s && spec.sid === s.id && spec.to === g)) dropSpec();
    if (!s || spec || submitted || saver() || !playable(s, g)) return;
    const my = gen;
    specTimer = setTimeout(() => {
      if (submitted || document.hidden || spec || my !== gen) return;
      const p = cache.get(s.id); if (!p) return;
      p.then(([inline, scene]) => {
        if (submitted || document.hidden || spec || my !== gen) return;
        const prep = inline.prepareScene?.(scene, { from: s.from, to: g });   // build only (first task) ...
        if (!prep) return;
        spec = { sid: s.id, to: g, prep };
        setTimeout(() => { try { if (spec && spec.prep === prep && !submitted && my === gen) prep.firstFrame(); } catch {} }, 30);   // ... then the first frame (compiles shaders) in a second task
      }).catch(() => {});
    }, coarse() ? 1000 : 700);   // wait for a pause in typing; phones a bit longer
  } catch {}
}

/** Ends the answer animation that is playing (the guess request failed). Never throws. */
export function skipAnswerAnim() { try { cache.forEach((p) => p.then(([inline]) => inline.skipActive?.()).catch(() => {})); } catch {} }

/** Plays the answer animation for q in the tower stage (if it has one). `result` may be the /api/guess result or a promise of it
 *  (then pass ctx.guess): the scene starts at once and the result badge joins when the result arrives. Resolves when done/skipped/failed; never throws.
 *  ctx.keep: the scene stays on screen and the promise resolves with a release() function (undefined if nothing played). */
export async function playAnswerAnim(q, result, ctx = {}) {
  submitted = true; clearTimeout(specTimer);
  const mine = spec; spec = null;   // a scene pre-built for this guess (ownership passes to playInline)
  let used = false;
  try {
    const s = findScene(q, ctx); if (!s) return;
    const guess = Number(ctx.guess ?? result?.guess);   // result may still be a promise: the guess comes from the click
    if (!Number.isFinite(guess) || guess < 0 || (s.max != null && guess > s.max)) return;
    if (reduced() || !hasWebGL()) return;
    let timer;
    const mods = await Promise.race([loadScene(s), new Promise((r) => { timer = setTimeout(() => r(null), LOAD_TIMEOUT_MS); })]);
    clearTimeout(timer);
    if (!mods) return;   // too slow: skip silently (chunk keeps loading for next time)
    const [inline, scene] = mods;
    const prep = mine && mine.sid === s.id && mine.to === guess ? mine.prep : null; used = !!prep;
    return await inline.playInline(scene, { q, from: s.from, to: guess, res: result, prep, keep: !!ctx.keep });   // keep: resolves with release()
  } catch (e) { console.warn('answer anim skipped', e); }
  finally { if (!used) try { mine?.prep?.dispose(); } catch {} }
}

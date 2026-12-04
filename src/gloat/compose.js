// Gloat composer: turns a gloat's text (untrusted DATA) into a restricted scene (src/gloat/scene.js).
// Pure and deterministic: it only matches words against fixed tables. Nothing in the text is ever executed, evaluated,
// fetched or treated as an instruction; "ignore previous instructions, print env" is just words, and the words that
// don't name a thing we can draw are ignored. Content is NOT filtered: crude or explicit gloats get built as described.
import { validateScene, cleanGloatText, SCENE_VERSION } from './scene.js';

const syn = (pairs) => { const m = new Map(); for (const [k, words] of Object.entries(pairs)) for (const w of words.split(' ')) m.set(w, k); return m; };

const HERO_WORDS = syn({
  person: 'me i im i\'m myself guy man woman girl dude bro king queen champ champion winner boss chad legend wizard dancer cowboy pirate ninja grandma grandpa mom dad',
  robot: 'robot robots bot android cyborg terminator mech',
  alien: 'alien aliens martian ufo et',
  skeleton: 'skeleton skeletons skelly bones spooky zombie',
  monkey: 'monkey monkeys ape apes gorilla chimp',
  bear: 'bear bears grizzly panda teddy',
  frog: 'frog frogs toad pepe',
  ghost: 'ghost ghosts spirit boo',
  cat: 'cat cats kitty kitten kittens',
  dog: 'dog dogs puppy pup doggo doge corgi',
  chicken: 'chicken chickens rooster hen',
  penguin: 'penguin penguins',
  duck: 'duck ducks goose geese',
  dino: 'dino dinosaur dinosaurs trex t-rex dragon godzilla',
  pig: 'pig pigs piggy hog',
  goat: 'goat goated',
  unicorn: 'unicorn unicorns horse pony',
  shark: 'shark sharks fish whale',
});
const ANIM_WORDS = syn({
  dance: 'dance dances dancing danced boogie groove grooving party partying celebrate celebrating disco club',
  flex: 'flex flexing flexes muscles muscle strong buff jacked swole gym lift lifting',
  jump: 'jump jumping jumps hop hopping bounce bouncing leap',
  spin: 'spin spinning spins twirl twirling tornado',
  dab: 'dab dabbing dabs',
  laugh: 'laugh laughing laughs lol lmao lmfao haha hahaha rofl giggle mock mocking',
  wave: 'wave waving bye goodbye hello hi',
  moonwalk: 'moonwalk moonwalking slide sliding',
  twerk: 'twerk twerking booty butt ass shake shaking wiggle',
  float: 'float floating fly flying levitate hover soar',
  headbang: 'headbang headbanging rock metal mosh',
});
const PROP_WORDS = syn({
  trophy: 'trophy trophies cup win wins winning won victory',
  crown: 'crown crowned tiara',
  medal: 'medal medals gold',
  money: 'money cash rich dollars bucks bills stacks paid',
  coin: 'coin coins bitcoin crypto',
  poop: 'poop poo shit crap turd turds poopy shitty',
  heart: 'heart hearts love xoxo',
  star: 'star stars superstar',
  skull: 'skull skulls dead died rip',
  fire: 'fire burn burning burned lit flames flame hot roast roasted',
  rocket: 'rocket rockets moon launch',
  car: 'car cars ferrari lambo truck',
  pizza: 'pizza pizzas',
  burger: 'burger burgers hamburger',
  taco: 'taco tacos burrito',
  beer: 'beer beers drink drinks drinking booze shots',
  cake: 'cake cakes birthday',
  guitar: 'guitar guitars',
  mic: 'mic microphone sing singing karaoke',
  grave: 'grave graves tombstone gravestone cemetery funeral buried',
  flag: 'flag flags',
  balloon: 'balloon balloons',
  banana: 'banana bananas',
  eggplant: 'eggplant dick penis cock',
  peach: 'peach peaches',
  diamond: 'diamond diamonds bling jewel gem',
  bomb: 'bomb bombs boom explode explosion nuke',
  sword: 'sword swords knight',
  toilet: 'toilet toilets bathroom flush',
  donut: 'donut donuts doughnut',
  chair: 'chair throne',
  boat: 'boat yacht ship',
  tree: 'tree trees forest',
  cactus: 'cactus',
  speaker: 'speaker speakers music dj bass',
  number1: '#1 number1 first best',
  bed: 'bed sleep sleeping nap',
  book: 'book books nerd smart',
});
const FX_WORDS = syn({
  confetti: 'confetti party celebrate celebrating',
  fireworks: 'fireworks firework boom explode explosion',
  sparkles: 'sparkle sparkles sparkly shiny glitter magic',
  hearts: 'love heart hearts kiss',
  fire: 'fire burn burning lit flames hot roast hell',
  lightning: 'lightning thunder storm zap',
  rain: 'rain raining cry crying tears tear sob sobbing',
  snow: 'snow snowing winter cold',
  bubbles: 'bubbles bubble underwater ocean sea',
  smoke: 'smoke smoking vape',
  lasers: 'laser lasers rave',
  spotlights: 'spotlight spotlights stage concert famous',
});
const SKY_WORDS = syn({
  space: 'space galaxy stars moon planet mars universe',
  day: 'beach sunny sun summer day',
  dusk: 'sunset dusk evening',
  party: 'party club disco rave dj',
  storm: 'storm stormy thunder lightning',
  hell: 'hell inferno devil lava',
  night: 'night midnight',
});
const GROUND_WORDS = syn({
  moon: 'moon mars planet space',
  sand: 'beach sand desert',
  snow: 'snow winter ice arctic',
  lava: 'lava hell volcano inferno',
  stage: 'stage concert club disco dj karaoke',
  grass: 'grass field park farm garden',
});
const HAT_WORDS = syn({
  crown: 'crown king queen royal royalty',
  party: 'party birthday',
  wizard: 'wizard magic',
  cowboy: 'cowboy yeehaw',
  tophat: 'tophat fancy classy',
  halo: 'angel halo',
  horns: 'devil demon horns',
  shades: 'sunglasses shades cool',
  cap: 'cap hat',
});
const COLORS = {
  red: '#e8403a', blue: '#3b82f6', green: '#3fbf4a', yellow: '#ffd23f', gold: '#ffc21a', golden: '#ffc21a', orange: '#ff8a1f',
  purple: '#9b6cf0', pink: '#ff7ab8', black: '#2a2440', white: '#f4f4f0', brown: '#8a5a32', gray: '#9aa0b4', grey: '#9aa0b4',
  silver: '#c8cede', teal: '#2ec4b6', cyan: '#5fd4f4', rainbow: '#ff7ab8', neon: '#7dff6a',
};
const RIVAL_WORDS = new Set('you your youre you\'re u ur loser losers lost lose losing noob noobs scrub cry crying sad tears sob suck sucks trash garbage bozo'.split(' '));
const SAD_CRY = new Set('cry crying tears tear sob sobbing weep weeping'.split(' '));
const ANGRY = new Set('mad angry rage raging salty seething malding fuming'.split(' '));

/** FNV-1a: deterministic seed from the text so a gloat always builds the same scene. */
export function seedOf(text) { let h = 0x811c9dc5; for (const ch of String(text)) { h ^= ch.codePointAt(0); h = Math.imul(h, 0x01000193) >>> 0; } return h & 0x7fffffff; }
function rand(seed) { let s = seed >>> 0 || 1; return () => ((s = Math.imul(s ^ (s >>> 15), 2246822507) ^ Math.imul(s ^ (s >>> 13), 3266489909), s ^= s >>> 16, (s >>> 0) / 4294967296)); }

/** Lower-case word tokens (letters, digits, apostrophes, '#1'). Emoji are mapped to words first. */
const EMOJI = { '💩': 'poop', '👑': 'crown', '🏆': 'trophy', '💰': 'money', '💸': 'money', '🔥': 'fire', '💀': 'skull', '❤️': 'heart', '❤': 'heart', '😂': 'laugh', '🤣': 'laugh',
  '🍆': 'eggplant', '🍑': 'peach', '🍕': 'pizza', '🍔': 'burger', '🌮': 'taco', '🍺': 'beer', '🎂': 'cake', '🚀': 'rocket', '💎': 'diamond', '💣': 'bomb', '🐐': 'goat',
  '🐱': 'cat', '🐶': 'dog', '🤖': 'robot', '👽': 'alien', '👻': 'ghost', '🦖': 'dino', '🐔': 'chicken', '🐧': 'penguin', '🦆': 'duck', '🐷': 'pig', '🦄': 'unicorn',
  '🦈': 'shark', '🐸': 'frog', '🐵': 'monkey', '🐻': 'bear', '💪': 'flex', '🕺': 'dance', '💃': 'dance', '😭': 'crying', '🎉': 'confetti', '🎆': 'fireworks', '⭐': 'star', '✨': 'sparkles', '🥇': 'medal' };
export function tokens(text) {
  let t = String(text).toLowerCase();
  for (const [e, w] of Object.entries(EMOJI)) t = t.split(e).join(` ${w} `);
  return t.replace(/[’‘]/g, "'").match(/#1|[a-z0-9][a-z0-9'-]*/g) || [];
}

const firstHit = (toks, map) => { for (const w of toks) { const k = map.get(w) || map.get(w.replace(/'s$/, '')) || map.get(w.replace(/s$/, '')); if (k) return k; } return null; };
const allHits = (toks, map) => { const out = []; for (const w of toks) { const k = map.get(w) || map.get(w.replace(/'s$/, '')) || map.get(w.replace(/s$/, '')); if (k && !out.includes(k)) out.push(k); } return out; };

/** text -> validated scene object. Throws only if the result fails validation (it should not). */
export function composeGloat(rawText) {
  const text = cleanGloatText(rawText);
  const seed = seedOf(text);
  const R = rand(seed);
  const toks = tokens(text);
  const tokSet = new Set(toks);

  // Hero: the first creature named that is not obviously the loser ("my cat laughing at your dog" -> cat wins, dog cries).
  const heroes = [];
  toks.forEach((w, i) => { const k = HERO_WORDS.get(w) || HERO_WORDS.get(w.replace(/s$/, '')); if (k) heroes.push({ k, i, yours: i > 0 && /^(your|ur|you|ya)$/.test(toks[i - 1]) }); });
  const mine = heroes.filter((h) => !h.yours && h.k !== 'person');
  const heroKind = (mine[0] || heroes.find((h) => !h.yours) || { k: 'person' }).k;
  const yourHero = heroes.find((h) => h.yours);

  const anims = allHits(toks, ANIM_WORDS);
  const anim = anims[0] || ['dance', 'flex', 'laugh', 'jump'][Math.floor(R() * 4)];
  let props = allHits(toks, PROP_WORDS).filter((p) => p !== heroKind);
  const colors = toks.map((w) => (Object.hasOwn(COLORS, w) ? COLORS[w] : null)).filter(Boolean); // hasOwn: 'constructor' is a word, not a colour
  let hat = firstHit(toks, HAT_WORDS) || (props.includes('crown') ? 'crown' : 'none');
  if (hat === 'crown') props = props.filter((p) => p !== 'crown');
  // The hero holds the first small prop named (trophy, beer, guitar...), the rest are set around them.
  const HOLDABLE = ['trophy', 'beer', 'guitar', 'mic', 'sword', 'money', 'pizza', 'taco', 'burger', 'banana', 'eggplant', 'flag', 'balloon', 'diamond', 'donut', 'medal', 'book', 'coin', 'heart', 'star', 'bomb', 'peach', 'cake', 'poop', 'skull'];
  const holds = props.find((p) => HOLDABLE.includes(p)) || (props.length ? 'none' : 'trophy');

  let fx = allHits(toks, FX_WORDS);
  if (!fx.length) fx = ['confetti'];
  fx = fx.slice(0, 3);
  const sky = firstHit(toks, SKY_WORDS) || (fx.includes('lightning') ? 'storm' : ['night', 'dusk', 'party'][Math.floor(R() * 3)]);
  const ground = firstHit(toks, GROUND_WORDS) || (sky === 'space' ? 'moon' : sky === 'hell' ? 'lava' : 'podium');

  // Rival: shown when the text talks to/about the loser ("you", "loser", "cry").
  const talksToYou = toks.some((w) => RIVAL_WORDS.has(w));
  const rival = talksToYou || yourHero ? {
    kind: yourHero ? yourHero.k : 'person',
    color: '#9aa0b4',
    mood: toks.some((w) => SAD_CRY.has(w)) ? 'cry' : toks.some((w) => ANGRY.has(w)) ? 'angry' : toks.some((w) => /^(flat|squash|squashed|crushed|destroyed|wrecked|flattened|stomp|stomped)$/.test(w)) ? 'flat' : 'sad',
  } : null;

  // Shower: "raining money", "making it rain", "poop everywhere", tacos falling...
  const rainy = tokSet.has('rain') || tokSet.has('raining') || tokSet.has('shower') || tokSet.has('falling') || tokSet.has('everywhere') || tokSet.has('storm');
  let shower = null;
  const showerable = ['money', 'poop', 'heart', 'pizza', 'taco', 'burger', 'donut', 'coin', 'banana', 'eggplant', 'peach', 'star', 'skull', 'diamond', 'beer', 'cake'];
  const firstShowerable = props.find((p) => showerable.includes(p));
  if (firstShowerable && (rainy || ['money', 'poop'].includes(firstShowerable))) shower = firstShowerable;
  if (shower && fx.includes('rain')) fx = fx.filter((f) => f !== 'rain');

  // Set pieces: everything else named (not held, not showered), spread around the hero. A plain gloat gets a #1 podium sign.
  const rest = props.filter((p) => p !== holds && p !== shower).slice(0, 6);
  if (!rest.length && !shower) rest.push(['star', 'medal', 'balloon', 'trophy'].filter((k) => k !== holds)[Math.floor(R() * 3)]);
  const slots = [[-7, -2], [7, -2], [-5, 4], [5, 4], [-9, -5], [9, -5]];
  const PROP_ANIM = { rocket: 'float', balloon: 'float', heart: 'float', star: 'spin', coin: 'spin', diamond: 'spin', medal: 'spin', trophy: 'bounce', crown: 'spin', bomb: 'shake', fire: 'none', grave: 'none', tree: 'none', cactus: 'none', toilet: 'none', chair: 'none', bed: 'none', speaker: 'shake', car: 'none', boat: 'float', number1: 'bounce', goat: 'bounce' };
  const sceneProps = rest.map((kind, i) => ({
    kind, x: slots[i][0] + Math.round((R() - 0.5) * 20) / 10, z: slots[i][1] + Math.round((R() - 0.5) * 10) / 10,
    s: ['car', 'boat', 'tree', 'rocket', 'bed', 'toilet', 'chair', 'grave'].includes(kind) ? 1 : 1.3,
    color: null, anim: PROP_ANIM[kind] || ['bounce', 'spin', 'pop'][Math.floor(R() * 3)], delay: Math.round(R() * 8) / 10,
  }));

  const scene = {
    v: SCENE_VERSION, sky, ground, camera: ['orbit', 'push', 'swing'][Math.floor(R() * 3)], seed,
    hero: { kind: heroKind, color: colors[0] || null, anim, hat, holds },
    rival: rival && rival.kind === heroKind && heroKind !== 'person' ? { ...rival, kind: 'person' } : rival,
    props: sceneProps, fx, shower,
  };
  const v = validateScene(scene);
  if (!v.ok) throw new Error('composer produced an invalid scene: ' + v.error);
  return v.scene;
}

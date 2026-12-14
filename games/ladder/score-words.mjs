const words = (singular, plural) => Object.freeze([singular, plural]);

export const SCORE_WORDS = Object.freeze({
  geography: words('country', 'countries'),
  money: words('billionaire', 'billionaires'),
  space: words('planet', 'planets'),
  arcade: words('system', 'systems'),
  states: words('state', 'states'),
  parks: words('park', 'parks'),
  lakes: words('lake', 'lakes'),
  basketball: words('player', 'players'),
  cinema: words('movie', 'movies'),
  airports: words('airport', 'airports'),
  animation: words('film', 'films'),
});

const fallback = words('answer', 'answers');

export function scoreText(count, scene) {
  const forms = Object.hasOwn(SCORE_WORDS, scene) ? SCORE_WORDS[scene] : fallback;
  return count + ' ' + forms[Number(count) === 1 ? 0 : 1];
}

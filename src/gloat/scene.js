// Custom gloat animations: shared constants, text cleaning and the RESTRICTED scene format.
// Used by the Worker (worker/gloat.js), the browser (src/gloat/*) and the box-side builder (scripts/gloat-builder.mjs).
//
// Safety model: a gloat's text is untrusted DATA. It is never executed or interpolated into code; the builder turns it
// into a small declarative JSON scene (enums, numbers and #rrggbb colours only) that a fixed, trusted three.js renderer
// (src/gloat/player.js) draws. validateScene() is the gate: the Worker refuses to store, and the browser refuses to play,
// anything that does not pass it. There is no field that can carry code, URLs, HTML or free text.

export const GLOAT_CAP = 20;          // global total, ever (one per user)
export const GLOAT_MAX_CHARS = 200;
export const SCENE_VERSION = 1;
export const SCENE_MAX_BYTES = 4096;

export const SKIES = ['night', 'dusk', 'day', 'party', 'space', 'storm', 'hell'];
export const GROUNDS = ['podium', 'grass', 'stage', 'moon', 'sand', 'snow', 'lava', 'none'];
export const HEROES = ['person', 'robot', 'alien', 'skeleton', 'monkey', 'bear', 'frog', 'ghost', 'cat', 'dog', 'chicken', 'penguin', 'duck', 'dino', 'pig', 'goat', 'unicorn', 'shark', 'president', 'bunny', 'eggplant'];
export const HERO_ANIMS = ['dance', 'flex', 'jump', 'spin', 'dab', 'laugh', 'wave', 'moonwalk', 'twerk', 'float', 'headbang', 'takethel'];
export const HATS = ['none', 'crown', 'cap', 'party', 'wizard', 'cowboy', 'tophat', 'halo', 'horns', 'shades'];
export const MOODS = ['sad', 'cry', 'flat', 'angry'];
export const PROPS = ['trophy', 'crown', 'medal', 'money', 'coin', 'poop', 'heart', 'star', 'skull', 'fire', 'rocket', 'car', 'pizza',
  'burger', 'taco', 'beer', 'cake', 'guitar', 'mic', 'grave', 'flag', 'balloon', 'banana', 'eggplant', 'peach', 'diamond', 'bomb',
  'sword', 'toilet', 'donut', 'chair', 'boat', 'tree', 'cactus', 'speaker', 'number1', 'goat', 'bed', 'book'];
export const PROP_ANIMS = ['none', 'bounce', 'spin', 'float', 'pop', 'orbit', 'shake', 'fall'];
export const FX = ['confetti', 'fireworks', 'sparkles', 'hearts', 'fire', 'lightning', 'rain', 'snow', 'bubbles', 'smoke', 'lasers', 'spotlights'];
export const CAMERAS = ['orbit', 'push', 'swing'];

const HEX_RE = /^#[0-9a-f]{6}$/;
const HERO_KEYS = ['kind', 'color', 'anim', 'hat', 'holds'];
const RIVAL_KEYS = ['kind', 'color', 'mood'];
const PROP_KEYS = ['kind', 'x', 'z', 's', 'color', 'anim', 'delay'];
const TOP_KEYS = ['v', 'sky', 'ground', 'hero', 'rival', 'props', 'fx', 'shower', 'camera', 'seed'];

/** Normalise gloat text: NFC, no control / bidi-override / zero-width characters, single spaces, trimmed. Returns '' if nothing is left. */
export function cleanGloatText(raw) {
  if (typeof raw !== 'string') return '';
  let s = raw.normalize('NFC');
  s = s.replace(/[\u0000-\u001f\u007f-\u009f\u200b-\u200f\u202a-\u202e\u2060-\u2069\ufeff\ufff9-\ufffb]/g, ' ');
  s = s.replace(/\s+/g, ' ').trim();
  return s;
}
/** Character count the way people see it (code points, so an emoji is 1). */
export const gloatLength = (s) => [...String(s)].length;

/** HTML-escape for the few places text goes into markup (the UI uses textContent; this is the belt to that brace). */
export const escapeHtml = (s) => String(s).replace(/[&<>"'`=\/]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;', '`': '&#96;', '=': '&#61;', '/': '&#47;' }[c]));

const isObj = (o) => o !== null && typeof o === 'object' && !Array.isArray(o) && Object.getPrototypeOf(o) === Object.prototype;
const onlyKeys = (o, keys) => Object.keys(o).every((k) => keys.includes(k));
const num = (v, lo, hi) => typeof v === 'number' && Number.isFinite(v) && v >= lo && v <= hi;
const color = (v) => v === null || (typeof v === 'string' && HEX_RE.test(v));

/**
 * Strict check of a scene. Returns { ok: true, scene } with a clean deep copy (only known keys), or { ok: false, error }.
 * Accepts an object or a JSON string (<= SCENE_MAX_BYTES).
 */
export function validateScene(input) {
  let s = input;
  if (typeof s === 'string') {
    if (s.length > SCENE_MAX_BYTES) return { ok: false, error: 'too big' };
    try { s = JSON.parse(s); } catch { return { ok: false, error: 'not json' }; }
  }
  if (!isObj(s)) return { ok: false, error: 'not an object' };
  if (JSON.stringify(s).length > SCENE_MAX_BYTES) return { ok: false, error: 'too big' };
  if (!onlyKeys(s, TOP_KEYS)) return { ok: false, error: 'unknown key' };
  if (s.v !== SCENE_VERSION) return { ok: false, error: 'bad version' };
  if (!SKIES.includes(s.sky)) return { ok: false, error: 'bad sky' };
  if (!GROUNDS.includes(s.ground)) return { ok: false, error: 'bad ground' };
  if (!CAMERAS.includes(s.camera)) return { ok: false, error: 'bad camera' };
  if (!Number.isInteger(s.seed) || s.seed < 0 || s.seed > 0x7fffffff) return { ok: false, error: 'bad seed' };
  const h = s.hero;
  if (!isObj(h) || !onlyKeys(h, HERO_KEYS) || !HEROES.includes(h.kind) || !HERO_ANIMS.includes(h.anim) || !HATS.includes(h.hat)
    || !color(h.color) || !(h.holds === 'none' || PROPS.includes(h.holds))) return { ok: false, error: 'bad hero' };
  let rival = null;
  if (s.rival != null) {
    const r = s.rival;
    if (!isObj(r) || !onlyKeys(r, RIVAL_KEYS) || !HEROES.includes(r.kind) || !MOODS.includes(r.mood) || !color(r.color)) return { ok: false, error: 'bad rival' };
    rival = { kind: r.kind, color: r.color, mood: r.mood };
  }
  if (!Array.isArray(s.props) || s.props.length > 8) return { ok: false, error: 'bad props' };
  const props = [];
  for (const p of s.props) {
    if (!isObj(p) || !onlyKeys(p, PROP_KEYS) || !PROPS.includes(p.kind) || !PROP_ANIMS.includes(p.anim) || !color(p.color)
      || !num(p.x, -12, 12) || !num(p.z, -8, 8) || !num(p.s, 0.4, 2.5) || !num(p.delay, 0, 4)) return { ok: false, error: 'bad prop' };
    props.push({ kind: p.kind, x: p.x, z: p.z, s: p.s, color: p.color, anim: p.anim, delay: p.delay });
  }
  if (!Array.isArray(s.fx) || s.fx.length > 3 || !s.fx.every((f) => FX.includes(f)) || new Set(s.fx).size !== s.fx.length) return { ok: false, error: 'bad fx' };
  if (!(s.shower === null || PROPS.includes(s.shower))) return { ok: false, error: 'bad shower' };
  return {
    ok: true,
    scene: { v: SCENE_VERSION, sky: s.sky, ground: s.ground, camera: s.camera, seed: s.seed,
      hero: { kind: h.kind, color: h.color, anim: h.anim, hat: h.hat, holds: h.holds }, rival, props, fx: [...s.fx], shower: s.shower },
  };
}

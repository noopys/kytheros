// Standard: the little picture above the dial. Each question names a scene (worker/standard-art.js);
// the scene is one small inline SVG drawn as clean ink shapes on the card's cream, with small details
// that pop in and out as the guess moves (a beard and a cane for old age, wings on a bigger house).
// No libraries, no images, no emoji: the dial calls update(t, value) at most once per frame, and each
// update only sets a few attributes or toggles a class.
//   t = where the guess sits in the question's range, 0 (min) to 1 (max).

const W = 240, H = 104, G = 96; // viewBox and ground line
const INK = '#1d2433', CR = '#fffdf7';
const lerp = (a, b, t) => a + (b - a) * t;
const clamp01 = (t) => Math.min(1, Math.max(0, t));
const f1 = (n) => (+n).toFixed(1);
// scale about a point (the feet of a person, the base of a house)
const about = (x, y, sx, sy = sx) => `translate(${x} ${y}) scale(${(+sx).toFixed(3)} ${(+sy).toFixed(3)}) translate(${-x} ${-y})`;
// small deterministic "random" so every player sees the same picture
const rnd = (i) => { const s = Math.sin(i * 12.9898 + 4.1414) * 43758.5453; return s - Math.floor(s); };

// paint shorthands
const K = `fill="${INK}"`;
const CF = `fill="${CR}"`;
const LN = `fill="none" stroke="${CR}" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"`;
const OL = (w = 2) => `fill="none" stroke="${INK}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"`;
const OUT = (w = 2.5) => `fill="${CR}" stroke="${INK}" stroke-width="${w}" stroke-linejoin="round"`;
const groundLine = `<line x1="10" x2="${W - 10}" y1="${G}" y2="${G}" stroke="${INK}" stroke-width="2" stroke-linecap="round" opacity=".3"/>`;
// a detail that pops in (class "on") and out; the CSS scales it up from its base
const pop = (cls, body) => `<g class="pop ${cls}">${body}</g>`;
const toggle = (els, on) => { for (const e of els) e.classList.toggle('on', on); };
const show = (el, on) => el && el.setAttribute('display', on ? 'inline' : 'none');

// ---------- glyphs: 24×24, ink with cream detail lines ----------
const GL = {
  ball: `<circle cx="12" cy="12" r="11" ${K}/><path d="M1 12h22M12 1v22M4.5 4.5q5 7.5 0 15M19.5 4.5q-5 7.5 0 15" ${LN}/>`,
  football: `<ellipse cx="12" cy="12" rx="11.5" ry="7" transform="rotate(-35 12 12)" ${K}/><path d="M8.5 15.5l7-7M9.5 11.5l3 3M11.5 9.5l3 3" ${LN}/>`,
  baseball: `<circle cx="12" cy="12" r="11" ${K}/><path d="M6 3q4.5 9 0 18M18 3q-4.5 9 0 18" ${LN}/>`,
  burger: `<path d="M2 11q0-9 10-9t10 9z" ${K}/><rect x="1" y="12.5" width="22" height="4" rx="2" ${K}/><path d="M2 18h20v1q0 4-4 4H6q-4 0-4-4z" ${K}/><path d="M8 6.5h.1M12 5h.1M16 7h.1" ${LN} stroke-width="2"/>`,
  car: `<path d="M1 17v-4.5l4-6h12l4.5 6H23v4.5z" ${K}/><path d="M6.5 12l2.5-4h3v4zM13.5 12V8h3l2.8 4z" ${CF}/><circle cx="6.5" cy="18" r="3.4" ${K} stroke="${CR}" stroke-width="1.2"/><circle cx="17.5" cy="18" r="3.4" ${K} stroke="${CR}" stroke-width="1.2"/>`,
  pump: `<rect x="2" y="3" width="13" height="20" rx="1.5" ${K}/><rect x="4.5" y="6" width="8" height="5" ${CF}/><path d="M15 8h3l2.5 3v8a1.5 1.5 0 0 1-3 0v-5H15" ${OL(2)}/>`,
  ring: `<circle cx="12" cy="15" r="7" ${OL(3)}/><path d="M7.5 5l4.5-4 4.5 4-4.5 4z" ${K}/><path d="M7.5 5h9" ${LN} stroke-width="1"/>`,
  briefcase: `<path d="M8 7V4h8v3" ${OL(2.2)}/><rect x="1" y="7" width="22" height="16" rx="2" ${K}/><path d="M1 14h22" ${LN}/><rect x="10" y="12" width="4" height="4" rx="1" ${CF}/>`,
  bulb: `<path d="M12 1a8 8 0 0 0-5 14.2V18h10v-2.8A8 8 0 0 0 12 1z" ${K}/><rect x="8" y="19" width="8" height="4" rx="1.5" ${K}/><path d="M10 14l2-3.5 2 3.5M8 6.5q1-2.5 3.5-3" ${LN}/>`,
  ticket: `<path d="M1 6h22v4a2 2 0 0 0 0 4v4H1v-4a2 2 0 0 0 0-4z" ${K}/><path d="M15.5 7.5v9" ${LN} stroke-dasharray="1.6 2"/><path d="M5 10h6M5 13.5h4" ${LN}/>`,
  egg: `<path d="M12 1C6.5 1 3 10 3 15a9 9 0 0 0 18 0C21 10 17.5 1 12 1z" ${K}/><path d="M7.5 14q0-5 3-8" ${LN}/>`,
  turkey: `<path d="M2 18q0-11 11-11t9 11z" ${K}/><path d="M16 9l4-4M18 12l4-2" stroke="${INK}" stroke-width="2.4" stroke-linecap="round"/><circle cx="20.5" cy="4.5" r="1.8" ${K}/><circle cx="22" cy="9.5" r="1.8" ${K}/><path d="M6 13q3-3 7-3" ${LN}/><path d="M0.5 20.5h23" ${OL(2.4)}/>`,
  cart: `<path d="M1 3h3.5l3 12.5h12" ${OL(2.2)}/><path d="M5.5 6H23l-3 8.5H7.5z" ${K}/><circle cx="9" cy="20" r="2.4" ${K}/><circle cx="18" cy="20" r="2.4" ${K}/>`,
  pumpkin: `<path d="M12 6C3 6 1 12 1 15s3 8 11 8 11-4 11-8-2-9-11-9z" ${K}/><path d="M12 7.5v14M7 8q-3.5 7 0 14M17 8q3.5 7 0 14" ${LN}/><path d="M12 6q0-4 3.5-5" ${OL(2.2)}/>`,
  cheese: `<path d="M1 21v-9.5L23 4v17z" ${K}/><circle cx="7.5" cy="16" r="2.2" ${CF}/><circle cx="15" cy="12.5" r="1.6" ${CF}/><circle cx="17" cy="18" r="1.3" ${CF}/>`,
  drumstick: `<ellipse cx="15" cy="9" rx="8" ry="6.5" transform="rotate(-40 15 9)" ${K}/><path d="M10 14l-5.5 5.5" stroke="${INK}" stroke-width="3" stroke-linecap="round"/><circle cx="3" cy="18.5" r="2.2" ${K}/><circle cx="5.5" cy="21" r="2.2" ${K}/><path d="M12.5 6q3-2.5 6.5-1" ${LN}/>`,
  bubble: `<path d="M3 2h18a2 2 0 0 1 2 2v10a2 2 0 0 1-2 2H11l-6 5.5V16H3a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2z" ${K}/><path d="M6 7h12M6 11h8" ${LN}/>`,
  speak: `<circle cx="9" cy="8" r="6.5" ${K}/><path d="M2 23q0-8 7-8t7 8z" ${K}/><path d="M17.5 4q2.5 4 0 8M21 2q4 6 0 12" ${OL(1.8)}/>`,
  gift: `<path d="M12 6C10 1 5 1 6 4.5 7 6.5 12 6 12 6s5 .5 6-1.5C19 1 14 1 12 6z" ${OL(1.8)}/><rect x="2" y="9.5" width="20" height="13.5" rx="1" ${K}/><rect x="1" y="6" width="22" height="4.5" rx="1" ${K}/><path d="M12 6.5v16M2 14h20" ${LN}/>`,
  foot: `<ellipse cx="11" cy="15.5" rx="5.5" ry="7.5" ${K}/><circle cx="6.5" cy="5.5" r="1.7" ${K}/><circle cx="10" cy="3.5" r="1.9" ${K}/><circle cx="13.8" cy="3.8" r="1.7" ${K}/><circle cx="17" cy="6" r="1.5" ${K}/>`,
  bolt: `<path d="M14.5 1L3.5 14h7.5L8.5 23 20.5 9H13z" ${K}/>`,
  cloudbolt: `<path d="M6 14a4.5 4.5 0 0 1 0-9 6.5 6.5 0 0 1 12-1 5 5 0 0 1 1 10z" ${K}/><path d="M12.5 12.5l-3.5 5h3.5l-1.5 5.5 5-7h-3.5l1.5-3.5z" ${K}/>`,
  cup: `<path d="M3 9h15v7a6 6 0 0 1-6 6H9a6 6 0 0 1-6-6z" ${K}/><path d="M18 11h1.5a3 3 0 0 1 0 6H18" ${OL(2)}/><path d="M8 1.5q-2 2 0 4M12.5 1.5q-2 2 0 4" ${OL(1.6)}/><path d="M6 12.5q0 4 3 5.5" ${LN}/>`,
  baby: `<circle cx="12" cy="7" r="6" ${K}/><path d="M4.5 13.5q7.5-4 15 0L17 23H7z" ${K}/><path d="M7.5 16.5q4.5 2 9 0" ${LN}/><path d="M10 6.5h.1M14 6.5h.1" ${LN} stroke-width="2"/><path d="M10.5 9.5q1.5 1 3 0" ${LN} stroke-width="1.1"/><path d="M12 1q2.5-.5 1.5 2" ${OL(1.4)}/>`,
  tornado: `<path d="M2 3h20M4.5 7h15M7 11h11M9 15h8M10.5 19h5M12 23h2" stroke="${INK}" stroke-width="3" stroke-linecap="round"/>`,
  person: `<circle cx="12" cy="5" r="4.2" ${K}/><path d="M5 23v-9a7 7 0 0 1 14 0v9z" ${K}/><path d="M9 17v6M15 17v6" ${LN}/>`,
  laptop: `<rect x="3.5" y="4" width="17" height="12.5" rx="1.5" ${K}/><rect x="5.5" y="6" width="13" height="8.5" ${CF}/><path d="M7.5 9h6M7.5 11.5h4" ${OL(1.2)}/><path d="M0.5 18h23l-2 3.5H2.5z" ${K}/>`,
  sleep: `<path d="M15 3a10 10 0 1 0 8 16A8.5 8.5 0 0 1 15 3z" ${K}/><path d="M2 2h4.5L2 7h4.5" ${OL(1.6)}/>`,
  phone: `<rect x="5.5" y="1" width="13" height="22" rx="2.5" ${K}/><rect x="7.5" y="4" width="9" height="14" ${CF}/><path d="M11 20.5h2" ${LN}/>`,
  tv: `<path d="M8 1l4 4 4-4M7 23l2-4h6l2 4" ${OL(2)}/><rect x="1" y="5" width="22" height="14" rx="2.5" ${K}/><rect x="3.5" y="7.5" width="17" height="9" rx="1" ${CF}/>`,
  rocket: `<path d="M12 1c4 3 5 8 5 13l-2 3H9l-2-3c0-5 1-10 5-13z" ${K}/><path d="M7 13l-3 5.5h4.5zM17 13l3 5.5h-4.5z" ${K}/><circle cx="12" cy="9" r="2.2" ${CF}/><path d="M10 19.5l2 3.5 2-3.5" ${OL(1.6)}/>`,
  film: `<rect x="1" y="9" width="22" height="14" rx="1" ${K}/><path d="M1.5 4.5L21 1l1 5-19.5 3.5z" ${K}/><path d="M6.5 3.6l2 4.4M11.5 2.7l2 4.4M16.5 1.8l2 4.4" ${LN}/>`,
  runner: `<circle cx="15.5" cy="3.5" r="2.8" ${K}/><path d="M13 8l-2 6.5M11 14.5l4 3-1 5.5M11 14.5l-4 2-2.5 4M13 8l4 3.5 3.5-1M13 8l-4.5 1-2.5 3.5" ${OL(3)}/>`,
  shower: `<path d="M4 23V6a4 4 0 0 1 8 0v1" ${OL(2.5)}/><path d="M7 8h11l-2.5-3h-6z" ${K}/><path d="M9.5 11.5v2M12.5 11.5v3M15.5 11.5v2M11 17v2M14 17v2" ${OL(1.8)}/>`,
  cactus: `<path d="M9.5 23V4a2.75 2.75 0 0 1 5.5 0v19z" ${K}/><path d="M9.5 14.5H7A3.5 3.5 0 0 1 3.5 11V7.5a1.75 1.75 0 0 1 3.5 0V11h2.5zM15 11h2a1 1 0 0 0 1-1V5.5a1.75 1.75 0 0 1 3.5 0V10a4.5 4.5 0 0 1-4.5 4.5h-2z" ${K}/><path d="M12.25 6v14" ${LN}/>`,
  earth: `<circle cx="12" cy="12" r="11" ${K}/><path d="M4 8q3-3 6-1t-1 5-4 1zM13 13q4-2 6 1t-3 5-3-6zM14 3.5q3 0 4 2" ${CF}/>`,
  house: `<path d="M1 11.5L12 2l11 9.5V23H1z" ${K}/><rect x="10" y="15" width="4" height="8" ${CF}/><rect x="4.5" y="12" width="3.5" height="3.5" ${CF}/><rect x="16" y="12" width="3.5" height="3.5" ${CF}/>`,
  cat: `<path d="M18.5 21q5.5 0 4-6" ${OL(2)}/><path d="M5 23q0-8.5 7-8.5t7 8.5z" ${K}/><path d="M6 10V1.5l4 3.5h4l4-3.5V10a6 6 0 0 1-12 0z" ${K}/><path d="M9.5 9h.1M14.5 9h.1" ${LN} stroke-width="2"/><path d="M2 11h5M2 13.5l5-1M17 11h5M17 12.5l5 1" ${OL(.9)}/>`,
  dog: `<path d="M6.5 5Q2 5 2 11t3.5 4.5zM17.5 5Q22 5 22 11t-3.5 4.5z" ${K}/><ellipse cx="12" cy="10" rx="6" ry="6.5" ${K}/><path d="M5.5 23q0-7.5 6.5-7.5t6.5 7.5z" ${K}/><ellipse cx="12" cy="13" rx="3.2" ry="2.2" ${CF}/><circle cx="12" cy="12" r="1.1" ${K}/><path d="M9.5 8.5h.1M14.5 8.5h.1" ${LN} stroke-width="2"/>`,
  column: `<path d="M1 8.5L12 2l11 6.5z" ${K}/><rect x="2" y="20" width="20" height="3" ${K}/><rect x="2" y="9.5" width="20" height="2" ${K}/><path d="M4.5 12v8M9.5 12v8M14.5 12v8M19.5 12v8" stroke="${INK}" stroke-width="2.6"/>`,
  bill: `<rect x="1" y="6" width="22" height="13" rx="1.5" ${K}/><rect x="3" y="8" width="18" height="9" rx="1" fill="none" stroke="${CR}" stroke-width=".9"/><circle cx="12" cy="12.5" r="2.8" ${CF}/>`,
  key: `<circle cx="7" cy="12" r="5.5" ${K}/><circle cx="7" cy="12" r="2" ${CF}/><path d="M12 12h11M19.5 12v4M22.5 12v3" ${OL(2.5)}/>`,
  star: `<path d="M12 1l2.6 8.4L23 12l-8.4 2.6L12 23l-2.6-8.4L1 12l8.4-2.6z" ${K}/>`,
  snowflake: `<path d="M12 1v22M2.5 6.5l19 11M2.5 17.5l19-11M9 3l3 3 3-3M9 21l3-3 3 3" ${OL(2)}/>`,
  penguin: `<ellipse cx="12" cy="13.5" rx="7.5" ry="9.5" ${K}/><ellipse cx="12" cy="16" rx="4.5" ry="6.5" ${CF}/><path d="M9.8 8h.1M14.2 8h.1" ${LN} stroke-width="2"/><path d="M10.6 10.2h2.8l-1.4 1.8z" ${CF}/><path d="M7.5 23.3h3.5M13 23.3h3.5" ${OL(2)}/>`,
  pine: `<path d="M12 1L4 14.5h5l-5.5 6.5h17L15 14.5h5z" ${K}/><rect x="10.5" y="20" width="3" height="4" ${K}/>`,
  mouse: `<path d="M2 22q1-10 10-10 6.5 0 9.5 5.5l2 1-2 1q-2.5 2.5-9.5 2.5z" ${K}/><circle cx="15.5" cy="11.5" r="3.4" ${K} stroke="${CR}" stroke-width="1"/><circle cx="18.5" cy="17" r="1" ${CF}/><path d="M2.5 21Q-1 17 3 14" ${OL(1.4)}/>`,
  chick: `<path d="M4 14q0-8 8-8t8 8q0 8-8 8t-8-8z" ${K}/><circle cx="14.5" cy="11.5" r="1.1" ${CF}/><path d="M19.5 12.5l3.5 1.5-3.5 1.5z" ${K}/><path d="M3 16l3 2 3-2 3 2 3-2 3 2 3-2v2q0 5-9 5t-9-5z" ${OUT(1.3)}/>`,
  moth: `<path d="M12 9Q4 2 1.5 8.5T11 14zM12 9q8-7 10.5-.5T13 14z" ${K}/><path d="M12 6v12" ${OL(2.2)}/><path d="M11.4 6q-2-3.5-4.5-3.5M12.6 6q2-3.5 4.5-3.5" ${OL(1)}/>`,
  bird: `<path d="M1.5 14q5-6.5 10.5-2 3-6.5 8.5-5l3 1.5-3 1q0 8.5-9.5 8.5-6.5 0-9.5-4z" ${K}/><circle cx="18" cy="9.5" r="1" ${CF}/><path d="M9 21.5v2.5M13 21.5v2.5" ${OL(1.4)}/>`,
  crab: `<ellipse cx="12" cy="16" rx="7.5" ry="4.8" ${CF}/><path d="M5 15q-4-2-3-6.5M19 15q4-2 3-6.5M7 19.5l-2.5 3.5M17 19.5l2.5 3.5M10 20.5l-1 3M14 20.5l1 3" fill="none" stroke="${CR}" stroke-width="1.7" stroke-linecap="round"/><circle cx="2.5" cy="8" r="2.2" ${CF}/><circle cx="21.5" cy="8" r="2.2" ${CF}/><path d="M10 13.5h.1M14 13.5h.1" ${OL(2)}/>`,
  chest: `<path d="M2 11q0-8 10-8t10 8z" ${CF}/><rect x="2" y="11.5" width="20" height="11.5" rx="1" ${CF}/><path d="M2 12.5h20M6 4.5v18M18 4.5v18" ${OL(1.4)}/><rect x="10.5" y="11" width="3" height="4" ${K}/>`,
  boat: `<path d="M11 1v15H2.5zM13 4v12h7.5z" ${K}/><path d="M1.5 17.5h21l-3.5 5H5z" ${K}/>`,
  umbrella: `<path d="M12 12v8.5a2.2 2.2 0 0 1-4.4 0" ${OL(2)}/><path d="M1 12.5a11 10.5 0 0 1 22 0q-1.8-1.8-3.7 0-1.8-1.8-3.7 0-1.8-1.8-3.6 0-1.8-1.8-3.7 0-1.8-1.8-3.6 0-1.8-1.8-3.7 0z" ${K}/><path d="M12 1.5v1.5" ${OL(2)}/>`,
  dumbbell: `<rect x="1" y="7" width="4.5" height="10" rx="1.2" ${K}/><rect x="18.5" y="7" width="4.5" height="10" rx="1.2" ${K}/><path d="M5.5 12h13" ${OL(2.8)}/>`,
  bottle: `<path d="M10 5.5q0-4.5 2-4.5t2 4.5z" ${K}/><rect x="8" y="5" width="8" height="3" rx="1" ${K}/><rect x="6.5" y="8.5" width="11" height="14.5" rx="3" ${K}/><path d="M9.5 13h3M9.5 16h3M9.5 19h3" ${LN}/>`,
  plant: `<path d="M6 16h12l-2 7H8z" ${K}/><path d="M12 16q0-6-1-8 0-3-4-3M12 12q2-3 6-2" ${OL(2)}/><path d="M6.5 5q-3 2-1 5 3-1 1-5zM18 10q2 3-.5 5-2.5-2 .5-5z" ${K}/>`,
  duck: `<path d="M2 15h13.5q4.5 0 6-5 1.5 4.5-.5 8.5-2 4-9 4-9 0-10-7.5z" ${OUT(1.6)}/><circle cx="8" cy="9" r="4.5" ${OUT(1.6)}/><path d="M3.6 8.5L.5 9.8l3.1 1.2z" ${K}/><circle cx="7.3" cy="8.3" r="1" ${K}/><path d="M11.5 17q2.5 1.5 5.5 0" ${OL(1.2)}/>`,
  // cream ones for the dark water
  fish: `<path d="M2 12q7-7.5 15 0-8 7.5-15 0zM16 12l6.5-4.5v9z" ${CF}/><circle cx="6.5" cy="11" r="1.1" ${K}/>`,
  angler: `<ellipse cx="11" cy="15" rx="8.5" ry="6.5" ${CF}/><path d="M18 15l5.5-5v10z" ${CF}/><path d="M3.5 16l1.5 2.2 1.5-2.2 1.5 2.2 1.5-2.2" ${OL(1)}/><circle cx="8" cy="12" r="1.3" ${K}/><path d="M9 9q1-6-5-6" fill="none" stroke="${CR}" stroke-width="1"/><circle cx="3.5" cy="3.5" r="2" ${CF}/><circle cx="3.5" cy="3.5" r="4" fill="none" stroke="${CR}" stroke-width=".6" opacity=".6"/>`,
};
// a glyph with its bottom centre at (cx, by), drawn size units tall; extra is drawn in the glyph's 24-unit space
const glyph = (name, cx, by, size, extra = '') => `<g transform="translate(${f1(cx - size / 2)} ${f1(by - size)}) scale(${(size / 24).toFixed(3)})">${GL[name] || ''}${extra}</g>`;

// ---------- a person, drawn with the feet at (0, 0), about 64 tall ----------
// The head is cream with an ink outline so that hair, glasses and a beard read on it; the body is solid ink.
function figure(o = {}) {
  const w = o.g === 'w';
  const torso = w
    ? `<path d="M-6 -46h12l10 24h-32z" ${K}/><path d="M-11 -30h22" ${LN}/>`
    : `<path d="M-11 -24v-16a6 6 0 0 1 6-6h10a6 6 0 0 1 6 6v16z" ${K}/><path d="M-4 -46l4 4 4-4M-11 -27.5h22" ${LN}/>`;
  const legs = `<rect x="-7" y="-26" width="6" height="26" rx="2.5" ${K}/><rect x="1" y="-26" width="6" height="26" rx="2.5" ${K}/>`;
  const arms = `<rect x="-15.5" y="-44" width="5" height="19" rx="2.5" ${K}/><rect x="10.5" y="-44" width="5" height="19" rx="2.5" ${K}/>`;
  const hair = w
    ? `<path d="M-10 -53a10 10 0 0 1 20 0q-3-6-10-6t-10 6z" ${K}/><path d="M8 -60q9 1 7 13-4-4-6-8z" ${K}/>`
    : `<path d="M-9.5 -55a9.5 9.5 0 0 1 19 0q-4-4-9.5-3.2-5.5-.8-9.5 3.2z" ${K}/>`;
  const head = `<circle cx="0" cy="-54" r="9" ${OUT(2.4)}/>`;
  const face = `<circle cx="-3.2" cy="-54.5" r="1.2" ${K}/><circle cx="3.2" cy="-54.5" r="1.2" ${K}/><path d="M-3 -50.2q3 2 6 0" ${OL(1.3)}/>`;
  return `<g class="bd">${legs}${torso}${arms}</g>
    ${head}${face}<g class="hair">${hair}</g>
    ${pop('bald', `<path d="M-9 -54.5q-2.5-4 .5-6.5M9 -54.5q2.5-4-.5-6.5" ${OL(2)}/>`)}
    ${pop('bun', `<circle cx="0" cy="-65" r="4.2" ${OUT(1.6)}/><path d="M-9.5 -55a9.5 9.5 0 0 1 19 0q-4-4-9.5-3.2-5.5-.8-9.5 3.2z" ${OUT(1.6)}/>`)}
    ${pop('beard', `<path d="M-8.8 -53q.5 9.5 8.8 10.5 8.3-1 8.8-10.5-2.5 2-5 2.2q-1.5 2.4-3.8 2.4t-3.8-2.4q-2.5-.2-5-2.2z" ${K}/><path d="M-2.4 -47.6h4.8" ${LN} stroke-width="1.1"/>`)}
    ${pop('wbeard', `<path d="M-8.6 -54q-.5 14 8.6 17 9.1-3 8.6-17-3 4.5-8.6 4.5t-8.6-4.5z" ${OUT(1.5)}/><path d="M-3 -48.8q3 1.4 6 0" ${OL(1.2)}/>`)}
    ${pop('glasses', `<g ${OL(1.5)}><circle cx="-3.6" cy="-54.5" r="3.1"/><circle cx="3.6" cy="-54.5" r="3.1"/><path d="M-.5 -54.5h1M-6.7 -55.5l-2.6-1M6.7 -55.5l2.6-1"/></g>`)}
    ${pop('cap', `<path d="M-9.5 -57a9.5 9.5 0 0 1 19 0z" ${K}/><path d="M-6 -60.5h12" ${LN}/><path d="M0 -66v-4" ${OL(1.6)}/><path class="spin" d="M-7 -70.5h14" ${OL(2.4)}/>`)}
    ${pop('hat', `<path d="M-15 -58.5h30" ${OL(3)}/><path d="M-8 -59q0-9 8-9t8 9z" ${K}/><path d="M-7.6 -61.5h15.2" ${LN} stroke-width="1.2"/>`)}
    ${pop('bird', glyph('bird', 2, -63, 14))}
    ${pop('cane', `<path d="M17 -27L19.5 0M17 -27q-1-5.5-5.5-4.5" ${OL(2.8)}/>`)}
    ${pop('tie', `<path d="M0 -44.5l-2.2 3 2.2 11 2.2-11z" ${CF}/>`)}
    ${o.held ? pop('held', glyph(o.held, 19, -14, o.held === 'baby' ? 17 : 13)) : ''}`;
}

const SCENES = {
  // A person who gets taller (or wider, for weight) next to a door for scale.
  // Short: a propeller cap. Tall: a bird lands on their head. Weight: a dumbbell when light, a button pops when heavy.
  person(o) {
    const cx = 140;
    const svg = `${groundLine}
      <rect x="46" y="31" width="32" height="65" rx="2" ${OUT(2.5)}/><rect x="51" y="36" width="22" height="24" rx="1" ${OL(1.4)}/><circle cx="72" cy="66" r="2.2" ${K}/>
      <g class="p" transform="translate(${cx} ${G})">${figure({ g: o.g, held: o.hero })}</g>
      <g class="db">${pop('dumb', glyph('dumbbell', 0, 0, 16))}</g>
      <g class="bt">${pop('btn', `<circle cx="0" cy="0" r="2.6" ${K}/><path d="M4 -4l4-3M5 1h5M4 5l4 3" ${OL(1.3)}/>`)}</g>`;
    return [svg, (s) => {
      const p = s.q('.p'), bd = s.q('.bd'), cap = s.qa('.cap'), bird = s.qa('.bird');
      const dumb = s.qa('.dumb'), db = s.q('.db'), btn = s.qa('.btn'), bt = s.q('.bt');
      toggle(s.qa('.held'), true);
      return (t) => {
        if (o.w) {
          const sx = lerp(0.72, 1.6, t);
          bd.setAttribute('transform', `scale(${sx.toFixed(3)} 1)`);
          db.setAttribute('transform', `translate(${f1(cx + 13 * sx + 4)} ${G - 20})`);
          bt.setAttribute('transform', `translate(${f1(cx + 11 * sx + 2)} ${G - 36})`);
          toggle(dumb, t < 0.25); toggle(btn, t > 0.75);
        } else {
          p.setAttribute('transform', `translate(${cx} ${G}) scale(${lerp(0.62, 1.22, t).toFixed(3)})`);
          toggle(cap, t < 0.22); toggle(bird, t > 0.8);
        }
      };
    }];
  },

  // Birthday candles count up with age, beside someone who ages with them.
  // People: baby, kid with a propeller cap, adult, then glasses and a beard, then a white beard and a cane.
  // Pets get a ball when young and glasses and a cane when old; a car gets rusty and smoky; a dollar bill gets taped up.
  cake(o) {
    const candles = Array.from({ length: 9 }, (_, i) => {
      const x = 128 + i * 8;
      return `<g class="cd"><rect x="${x - 2}" y="49" width="4" height="15" rx="1" ${OUT(1.4)}/><path class="fl" d="M${x} 39q3.5 4.5 0 7.5-3.5-3 0-7.5z" ${K}/></g>`;
    }).join('');
    const cake = `<rect x="124" y="62" width="72" height="34" rx="5" ${K}/>
      <path d="M124 70q6 7 12 0t12 0 12 0 12 0 12 0 12 0" ${LN} stroke-width="2"/><path d="M132 84h56" ${LN} stroke-dasharray="2 4"/>
      <path d="M116 96h88" ${OL(2.5)}/>`;
    const who = o.who || 'man';
    const people = ['man', 'mom', 'senator', 'farmer', 'nfl', 'buyer'];
    let hero = '';
    if (people.includes(who)) {
      const held = { mom: 'baby', nfl: 'football', buyer: 'key' }[who];
      hero = `<g class="kid-baby" display="none">${glyph('baby', 60, G, 30)}</g>
        <g class="fig" transform="translate(60 ${G})">${figure({ g: who === 'mom' ? 'w' : '', held })}</g>`;
    } else if (who === 'cat' || who === 'dog') {
      const ey = who === 'cat' ? 9 : 8.5;
      hero = glyph(who, 60, G, 46,
        pop('young', `<circle cx="-4" cy="20.5" r="3" ${K}/><path d="M-6.5 19.5q2.5 1.5 5 0" ${LN} stroke-width=".8"/>`) +
        pop('old', `<g fill="none" stroke="${CR}" stroke-width=".9"><circle cx="9.5" cy="${ey}" r="2.2"/><circle cx="14.5" cy="${ey}" r="2.2"/><path d="M11.7 ${ey}h.6"/></g><path d="M21.5 14.5L23 24M21.5 14.5q-.5-3-3-2.5" ${OL(1.5)}/>`));
    } else if (who === 'car') {
      hero = glyph('car', 60, G, 50,
        pop('young', glyph('star', -1, 6, 5) + glyph('star', 23, 4, 4)) +
        pop('old', `<path d="M8 9l1.5 1.5-.5 1.5M15 10l1.5-1" ${OL(.7)}/><path d="M13 14.5h.1M16 15.5h.1M4 14.5h.1" ${LN} stroke-width="1.4"/><g class="smoke"><circle cx="-1.5" cy="14" r="1.6" ${OL(.8)}/><circle cx="-4" cy="11" r="2.2" ${OL(.8)}/></g>`) +
        pop('ancient', `<path d="M3.5 21.4h6" ${OL(1.6)}/><path d="M1 13.5q3-1 5 1" ${LN} stroke-width="1"/>`));
    } else if (who === 'bill') {
      hero = glyph('bill', 60, 92, 52,
        pop('young', glyph('star', -1, 8, 5) + glyph('star', 24, 6, 4)) +
        pop('old', `<path d="M8 6l2.5 13" ${LN} stroke-width=".8"/><rect x="12.5" y="4.5" width="9" height="3.2" rx=".4" transform="rotate(25 17 6)" ${OUT(.6)} opacity=".92"/>`) +
        pop('ancient', `<path d="M17.5 19.2L23.2 13.5V19.2z" ${CF}/><path d="M1 9.5l2-1 1 1.5 1.5-.5" ${OL(.6)}/>`));
    }
    const svg = `${groundLine}${cake}${candles}${hero}`;
    return [svg, (s) => {
      const cds = s.qa('.cd');
      const fig = s.q('.fig'), baby = s.q('.kid-baby');
      const q = (c) => s.qa('.' + c);
      const hair = q('hair'), cap = q('cap'), glasses = q('glasses'), beard = q('beard'), wbeard = q('wbeard'), bald = q('bald'), bun = q('bun'), cane = q('cane');
      const young = q('young'), old = q('old'), ancient = q('ancient');
      const [a, b] = o.st || [0, 4];
      const wmn = who === 'mom';
      toggle(q('tie'), who === 'senator'); toggle(q('hat'), who === 'farmer'); const held = q('held');
      let shown = -1, stage = -1;
      return (t) => {
        const want = Math.max(1, Math.round(lerp(1, 9, t)));
        if (want !== shown) { cds.forEach((c, i) => c.classList.toggle('on', i < want)); shown = want; }
        if (fig) {
          const st = Math.min(b, a + Math.floor(t * (b - a + 1)));
          if (st === stage) return;
          stage = st;
          show(baby, st === 0); show(fig, st !== 0);
          fig.setAttribute('transform', `translate(60 ${G}) scale(${st === 1 ? 0.74 : st === 4 ? 0.95 : 1})`);
          toggle(cap, st === 1 && who !== 'farmer');
          for (const h of hair) show(h, st < 4 || wmn);
          toggle(glasses, st >= 3);
          toggle(beard, st === 3 && !wmn);
          toggle(wbeard, st === 4 && !wmn);
          toggle(bald, st === 4 && !wmn);
          toggle(bun, st === 4 && wmn);
          toggle(cane, st === 4);
          toggle(held, st >= 2);
        } else {
          toggle(young, t < 0.3); toggle(old, t > 0.6); toggle(ancient, t > 0.85);
        }
      };
    }];
  },

  // A house that grows from a patched shack into a mansion: a chimney, then a wing each side,
  // then a tower with a flag and smoke from the chimney, then hedges.
  house() {
    const wing = (x, right) => `<rect x="${x}" y="70" width="30" height="26" ${K}/>
      <path d="${right ? `M${x - 2} 71H${x + 32}L${x - 2} 56z` : `M${x - 2} 71H${x + 32}V56z`}" ${K}/>
      <rect x="${x + 6}" y="76" width="7" height="8" ${CF}/><rect x="${x + 17}" y="76" width="7" height="8" ${CF}/>`;
    const svg = `${groundLine}
      ${pop('wl', wing(66, false))}${pop('wr', wing(144, true))}
      ${pop('tower', `<rect x="56" y="44" width="16" height="27" ${K}/><path d="M53 45l11-16 11 16z" ${K}/><rect x="61" y="51" width="6" height="8" rx="3" ${CF}/><path d="M64 29V17" ${OL(1.6)}/><path d="M64 17l9 3-9 3z" ${K}/>`)}
      ${pop('hedge', `<path d="M30 96q0-14 9-14t9 14zM192 96q0-14 9-14t9 14z" ${K}/><path d="M36 90q3-3 6 0M198 90q3-3 6 0" ${LN}/>`)}
      <g class="h">
        ${pop('chim', `<rect x="132" y="38" width="9" height="18" ${K}/>`)}${pop('puff', `<g class="smoke"><circle cx="137" cy="31" r="3.5" ${OL(1.6)}/><circle cx="142" cy="23" r="4.5" ${OL(1.6)}/></g>`)}
        <rect x="94" y="60" width="52" height="36" ${K}/><path d="M88 62L120 34l32 28z" ${K}/>
        <rect x="114" y="76" width="12" height="20" ${CF}/><circle cx="123" cy="86" r="1" ${K}/>
        <rect x="100" y="66" width="9" height="8" ${CF}/><rect x="131" y="66" width="9" height="8" ${CF}/>
        <path d="M104.5 66v8M100 70h9M135.5 66v8M131 70h9" ${OL(1)}/>
        ${pop('patch', `<rect x="106" y="46" width="10" height="8" ${OUT(1)} transform="rotate(-8 111 50)"/><path d="M107 48l2 2M110 47l2 2M113 46.5l2 2" ${OL(.8)}/>`)}
      </g>`;
    return [svg, (s) => {
      const h = s.q('.h'), q = (c) => s.qa('.' + c);
      const chim = q('chim'), wl = q('wl'), wr = q('wr'), tower = q('tower'), hedge = q('hedge'), patch = q('patch'), smoke = q('puff');
      return (t) => {
        h.setAttribute('transform', about(120, G, lerp(0.62, 1, clamp01(t / 0.3))));
        toggle(patch, t < 0.18); toggle(chim, t > 0.32); toggle(wl, t > 0.45); toggle(wr, t > 0.6);
        toggle(tower, t > 0.75); toggle(smoke, t > 0.75); toggle(hedge, t > 0.88);
      };
    }];
  },

  // The Earth with something standing on top: a penguin and a snowflake when it's cold, a little pine tree
  // when it's mild, a cactus, cracked land and a beating sun when it's hot. Ice caps grow as it cools.
  globe() {
    const cx = 120, cy = 58, r = 37;
    const svg = `<defs><clipPath id="gclip"><circle cx="${cx}" cy="${cy}" r="${r}"/></clipPath></defs>
      <circle cx="${cx}" cy="${cy}" r="${r}" ${K}/>
      <g clip-path="url(#gclip)">
        <path d="M88 40q12-12 26-5 9 6 1 16-7 8-18 7-12-3-9-18zM124 56q14-7 23 2 7 11-2 21-9 8-16 2-9-9-5-25zM96 70q9-4 13 5 2 9-7 11-9-2-6-16z" ${CF}/>
        <g class="pop cracks"><path d="M95 44l5 4 4-2M132 64l5 5-2 5M100 76l4 2" ${OL(1.3)}/><path d="M104 40h.1M110 46h.1M139 60h.1M135 72h.1M101 81h.1" ${OL(1.8)}/></g>
        <ellipse class="cap" cx="${cx}" cy="${cy - r}" rx="${r}" ry="10" ${CF}/><ellipse class="cap" cx="${cx}" cy="${cy + r}" rx="${r}" ry="10" ${CF}/>
      </g>
      <circle cx="${cx}" cy="${cy}" r="${r}" fill="none" stroke="${INK}" stroke-width="2.5"/>
      ${pop('icicles', `<path d="M104 92l3 9 3-9.5M116 95l3 8 3-8M128 94l2.5 7 2.5-7.5" ${K}/>`)}
      ${pop('peng', glyph('penguin', cx, cy - r + 2, 20))}
      ${pop('tree', glyph('pine', cx, cy - r + 2, 18))}
      ${pop('cact', glyph('cactus', cx, cy - r + 2, 20))}
      ${pop('flake', glyph('snowflake', 52, 44, 22))}
      ${pop('hot', `<g transform="translate(192 34)"><circle r="11" ${K}/><g ${OL(2.6)}>${Array.from({ length: 8 }, (_, i) => `<path d="M0 -15v-6" transform="rotate(${i * 45})"/>`).join('')}</g></g><path d="M174 72q3-3 0-6t0-6M182 78q3-3 0-6t0-6" ${OL(1.6)}/>`)}`;
    return [svg, (s) => {
      const caps = s.qa('.cap'), q = (c) => s.qa('.' + c);
      const cracks = q('cracks'), icicles = q('icicles'), peng = q('peng'), tree = q('tree'), cact = q('cact'), flake = q('flake'), hot = q('hot');
      return (t) => {
        const k = Math.max(0, 1 - t * 1.7);
        caps[0].setAttribute('transform', about(cx, cy - r, 1, k * 3.4));
        caps[1].setAttribute('transform', about(cx, cy + r, 1, k * 3.4));
        toggle(peng, t < 0.3); toggle(icicles, t < 0.2); toggle(flake, t < 0.35);
        toggle(tree, t >= 0.3 && t <= 0.65);
        toggle(cact, t > 0.65); toggle(cracks, t > 0.7); toggle(hot, t > 0.65);
      };
    }];
  },

  // A sun with a face that swells and grows longer rays: a scarf when it's mild, sunglasses when it's hot,
  // sweat when it's scorching.
  sun(o) {
    const rays = Array.from({ length: 12 }, (_, i) => `<line x1="0" y1="0" x2="0" y2="-1" transform="rotate(${i * 30})"/>`).join('');
    const svg = `${o.hero ? groundLine + glyph(o.hero, 40, G, 36) : ''}
      <g transform="translate(132 50)"><g class="rays" ${OL(3.5)}>${rays}</g>
      <g class="sf"><circle r="20" ${OUT(3)}/>
        <g class="eyes"><circle cx="-6.5" cy="-3" r="2" ${K}/><circle cx="6.5" cy="-3" r="2" ${K}/></g>
        <path d="M-7 5q7 6 14 0" ${OL(2.2)}/>
        ${pop('scarf', `<path d="M-15 12q15 7 30 0l1 5q-16 7-32 0z" ${K}/><path d="M7 15l3 11h5l-3-11" ${K}/><path d="M-8 15.5l1 4M-2 16.5l.5 4M4 16l-.5 4" ${LN}/>`)}
        ${pop('shades', `<path d="M-15 -6h30" ${OL(2)}/><path d="M-13.5 -6h10.5q0 7-5.2 7t-5.3-7zM3 -6h10.5q0 7-5.3 7T3 -6z" ${K}/>`)}
        ${pop('sweat', `<path d="M19 -10q4 6 0 8-4-2 0-8zM-19 -2q3.5 5 0 7-3.5-2 0-7z" ${K}/>`)}
      </g></g>`;
    return [svg, (s) => {
      const rayG = s.q('.rays'), lines = s.qa('.rays line'), sf = s.q('.sf'), q = (c) => s.qa('.' + c);
      const scarf = q('scarf'), shades = q('shades'), sweat = q('sweat'), eyes = s.q('.eyes');
      return (t) => {
        const r = lerp(15, 27, t);
        sf.setAttribute('transform', `scale(${(r / 20).toFixed(3)})`);
        rayG.setAttribute('transform', `rotate(${f1(t * 45)})`);
        const y1 = f1(-(r + 5)), y2 = f1(-(r + lerp(8, 18, t)));
        for (const l of lines) { l.setAttribute('y1', y1); l.setAttribute('y2', y2); }
        toggle(scarf, t < 0.25); toggle(shades, t > 0.55); toggle(sweat, t > 0.82);
        show(eyes, t <= 0.55);
      };
    }];
  },

  // A thermometer and a face: knit hat and squeezed-shut eyes when cold, a smile when normal,
  // an ice pack, sweat and a wobbly mouth when feverish.
  thermo() {
    const svg = `<rect x="92" y="10" width="18" height="76" rx="9" ${OUT(2.5)}/>
      <rect class="merc" x="97" width="8" rx="4" ${K}/><circle cx="101" cy="86" r="11" ${K}/>
      ${[0, 1, 2, 3, 4].map((i) => `<line x1="110" x2="116" y1="${22 + i * 12}" y2="${22 + i * 12}" ${OL(2)}/>`).join('')}
      <g transform="translate(170 58)">
        <circle r="24" ${OUT(2.8)}/>
        <g class="e-ok"><circle cx="-8" cy="-4" r="2.4" ${K}/><circle cx="8" cy="-4" r="2.4" ${K}/><path d="M-9 8q9 8 18 0" ${OL(2.4)}/></g>
        <g class="e-cold"><path d="M-11 -6l5 3-5 2M11 -6l-5 3 5 2" ${OL(2)}/><path d="M-10 9l2.5-3 2.5 3 2.5-3 2.5 3 2.5-3 2.5 3 2.5-3" ${OL(1.8)}/></g>
        <g class="e-hot"><path d="M-11 -3q3-4 6 0M5 -3q3-4 6 0" ${OL(2)}/><path d="M-9 10q2.2-3 4.5 0t4.5 0 4.5 0 4.5 0" ${OL(2)}/><path d="M-17 2l4 4M-13 1l4 4M13 1l4 4M9 2l4 4" ${OL(1.1)}/></g>
        ${pop('khat', `<path d="M-23 -8a23 23 0 0 1 46 0z" ${K}/><path d="M-22 -10h44" ${LN} stroke-width="2"/><path d="M-14 -16v6M-6 -18v8M2 -18v8M10 -16v6" ${LN}/><circle cx="0" cy="-33" r="5" ${K}/>`)}
        ${pop('pack', `<rect x="-17" y="-34" width="34" height="11" rx="4" ${K}/><path d="M-10 -28.5h20" ${LN} stroke-dasharray="2 3"/>`)}
        ${pop('drops', `<path d="M25 -12q4 6 0 8-4-2 0-8zM-25 -2q3.5 5 0 7-3.5-2 0-7z" ${K}/>`)}
      </g>
      ${pop('flk', glyph('snowflake', 214, 34, 18))}`;
    return [svg, (s) => {
      const m = s.q('.merc'), ok = s.q('.e-ok'), cold = s.q('.e-cold'), hot = s.q('.e-hot'), q = (c) => s.qa('.' + c);
      const khat = q('khat'), pack = q('pack'), drops = q('drops'), flk = q('flk');
      let mood = '';
      return (t) => {
        const top = lerp(76, 16, t);
        m.setAttribute('y', f1(top)); m.setAttribute('height', f1(90 - top));
        const md = t < 0.3 ? 'cold' : t > 0.7 ? 'hot' : 'ok';
        if (md === mood) return;
        mood = md;
        show(ok, md === 'ok'); show(cold, md === 'cold'); show(hot, md === 'hot');
        toggle(khat, md === 'cold'); toggle(flk, md === 'cold'); toggle(pack, md === 'hot'); toggle(drops, md === 'hot');
      };
    }];
  },

  // An alarm clock that fills up as the time grows, next to what the time goes on.
  // Late in the range the bells ring and the clock shakes; for sleep, the Z's pile up.
  clock(o) {
    const ticks = Array.from({ length: 12 }, (_, i) => `<line x1="0" y1="-31" x2="0" y2="${i % 3 ? -27 : -24}" transform="rotate(${i * 30})"/>`).join('');
    const zs = o.icon === 'sleep' ? [0, 1, 2].map((i) => pop('z', `<path d="M${200 + i * 9} ${36 - i * 11}h${5 + i}l-${5 + i} ${6 + i}h${5 + i}" ${OL(1.8)}/>`)).join('') : '';
    const svg = `<g class="ck"><g transform="translate(92 56)">
        <path d="M-22 30l-6 9M22 30l6 9" ${OL(3.5)}/>
        <path d="M-36 -22a13 13 0 0 1 18-16zM36 -22a13 13 0 0 0-18-16z" ${K}/><rect x="-3" y="-44" width="6" height="6" rx="1.5" ${K}/>
        <circle r="36" ${OUT(3.5)}/>
        <path class="pie" ${K} opacity=".14"/>
        <g ${OL(2)}>${ticks}</g>
        <line x1="0" y1="0" x2="0" y2="-17" ${OL(3.5)} transform="rotate(300)"/>
        <line class="hand" x1="0" y1="0" x2="0" y2="-28" ${OL(3)}/>
        <circle r="4" ${K}/></g>
        ${pop('ring', `<path d="M48 24q-6 4-6 11M54 28q-4 3-4 8M136 24q6 4 6 11M130 28q4 3 4 8" ${OL(2)}/>`)}
      </g>
      <g class="ico">${glyph(o.icon || 'runner', 186, 84, 40)}</g>${zs}`;
    return [svg, (s) => {
      const pie = s.q('.pie'), hand = s.q('.hand'), ico = s.q('.ico'), ck = s.q('.ck'), ring = s.qa('.ring'), zz = s.qa('.z');
      return (t) => {
        const a = Math.max(0.01, t * 0.92) * 2 * Math.PI, R = 33;
        const x = Math.sin(a) * R, y = -Math.cos(a) * R;
        pie.setAttribute('d', `M0 0 L0 ${-R} A${R} ${R} 0 ${a > Math.PI ? 1 : 0} 1 ${f1(x)} ${f1(y)} Z`);
        hand.setAttribute('transform', `rotate(${f1(a * 180 / Math.PI)})`);
        ico.setAttribute('transform', about(186, 84, lerp(0.85, 1.12, t)));
        toggle(ring, t > 0.75); ck.classList.toggle('shake', t > 0.75);
        zz.forEach((z, i) => z.classList.toggle('on', t > 0.2 + i * 0.25));
      };
    }];
  },

  // A pile of things that grows as the number grows. Money: a moth flies out of an empty pile,
  // a bill sprouts wings and flies off the top of a big one. Cheese brings a mouse, eggs hatch a chick,
  // anything else gets sparkles.
  pile(o) {
    const N = o.n || 21, rows = [6, 5, 4, 3, 2, 1], cx = o.hero ? 150 : 120, items = [];
    const bill = o.e === 'bill', sz = bill ? 22 : 19, dy = bill ? 11 : 15.5;
    let k = 0, topY = G;
    for (let r = 0; r < rows.length && k < N; r++) for (let i = 0; i < rows[r] && k < N; i++, k++) {
      const x = cx - (rows[r] - 1) * 12 + i * 24 + (rnd(k) - 0.5) * 3, by = G + (bill ? 4 : 0) - r * dy;
      topY = Math.min(topY, by - sz);
      items.push(`<g class="pi">${glyph(o.e, x, by, sz)}</g>`);
    }
    const extra = bill
      ? pop('moth', glyph('moth', cx + 26, 74, 18)) +
        pop('fly', `<g class="flap">${glyph('bill', cx + 20, 24, 22, `<path d="M6 7Q0-4-5 3q3 1 5 0-1 3 6 4zM18 7q6-11 11-4-3 1-5 0 1 3-6 4z" ${K} stroke="${CR}" stroke-width=".6"/>`)}</g>`)
      : o.e === 'cheese' ? pop('fly', glyph('mouse', cx + 94, G, 22))
      : o.e === 'egg' ? pop('fly', glyph('chick', cx + 92, G, 20))
      : pop('fly', glyph('star', cx - 34, 28, 10) + glyph('star', cx + 40, 20, 7) + glyph('star', cx + 6, Math.max(12, topY - 3), 8));
    const svg = `${groundLine}${o.hero ? glyph(o.hero, 44, G, 40) : ''}${items.join('')}${extra}`;
    return [svg, (s) => {
      const els = s.qa('.pi'), moth = s.qa('.moth'), fly = s.qa('.fly');
      let shown = -1;
      return (t) => {
        toggle(moth, t < 0.12); toggle(fly, t > 0.85);
        const want = Math.max(1, Math.round(lerp(1, els.length, t)));
        if (want === shown) return;
        els.forEach((e, i) => e.classList.toggle('on', i < want));
        shown = want;
      };
    }];
  },

  // A mountain that rises: a cottage at its foot, pines once it's a hill, a snow cap once it's high,
  // and a climber's flag on the peak with clouds below when it's very high.
  mountain() {
    const svg = `${groundLine}
      ${pop('pines', glyph('pine', 50, G, 18) + glyph('pine', 196, G, 22) + glyph('pine', 212, G, 16))}
      <g class="mt">
        <path d="M44 96L124 14l80 82z" ${K}/>
        <path class="snow" d="M124 14l-20 20.5 7-1.5 5 6 8-6 8 6 5-6 7 1.5z" ${CF}/>
        <path d="M96 70l-8 10M152 66l10 12M136 52l5 7" ${LN}/>
      </g>
      ${glyph('house', 26, G, 18)}
      <g class="pk">${pop('flag', `<path d="M0 0v-16" ${OL(1.8)}/><path d="M0 -16l10 3.5L0 -9z" ${K}/>`)}</g>
      ${pop('cloud', `<path d="M58 62a7 7 0 0 1 9-9 9 9 0 0 1 16 2 6 6 0 0 1 2 11H62a5 5 0 0 1-4-4zM160 56a6 6 0 0 1 8-7 8 8 0 0 1 14 2 5 5 0 0 1 2 9h-20a4 4 0 0 1-4-4z" ${OUT(2)}/>`)}`;
    return [svg, (s) => {
      const mt = s.q('.mt'), snow = s.q('.snow'), pk = s.q('.pk'), q = (c) => s.qa('.' + c);
      const pines = q('pines'), flag = q('flag'), cloud = q('cloud');
      return (t) => {
        const sy = lerp(0.3, 1, t);
        mt.setAttribute('transform', about(124, G, lerp(0.82, 1.05, t), sy));
        pk.setAttribute('transform', `translate(124 ${f1(G - 82 * sy)})`);
        snow.setAttribute('opacity', clamp01((t - 0.35) * 3).toFixed(2));
        toggle(pines, t > 0.2); toggle(flag, t > 0.72); toggle(cloud, t > 0.85);
      };
    }];
  },

  // The ocean gets deeper. A crab on a shallow floor; a fish on the way down;
  // an anglerfish with its light and a sunken treasure chest on a deep one.
  ocean() {
    const svg = `<rect class="water" x="16" y="20" width="208" ${K}/>
      <path d="M16 22q13-6 26 0t26 0 26 0 26 0 26 0 26 0 26 0 26 0" ${LN} stroke-width="2"/>
      <path class="chain" d="M64 24V40" ${LN} stroke-dasharray="2 3"/>
      ${glyph('boat', 64, 22, 22)}
      <g class="fish">${glyph('fish', 150, 0, 16)}</g>
      <g class="bed">
        <rect x="16" y="-3" width="208" height="12" ${OUT(2)}/><path d="M30 4h.1M58 6h.1M90 3h.1M124 5h.1M160 4h.1M196 6h.1" ${OL(2)}/>
        ${pop('crab', glyph('crab', 180, -3, 16))}
        ${pop('angler', glyph('angler', 140, -9, 22))}
        ${pop('chest', glyph('chest', 196, -3, 16))}
      </g>`;
    return [svg, (s) => {
      const w = s.q('.water'), fish = s.q('.fish'), bed = s.q('.bed'), chain = s.q('.chain'), q = (c) => s.qa('.' + c);
      const crab = q('crab'), angler = q('angler'), chest = q('chest');
      return (t) => {
        const d = lerp(22, 70, t);
        w.setAttribute('height', f1(d));
        bed.setAttribute('transform', `translate(0 ${f1(20 + d)})`);
        chain.setAttribute('d', `M64 24V${f1(17 + d)}`);
        fish.setAttribute('transform', `translate(0 ${f1(34 + d * 0.4)})`);
        toggle(crab, t < 0.35); toggle(angler, t > 0.6); toggle(chest, t > 0.82);
      };
    }];
  },

  // The Moon slides away from the Earth: wide-eyed up close, a rocket on the way out, asleep when far.
  moon() {
    const svg = `<path class="ln" d="M52 52H60" ${OL(2)} stroke-dasharray="3 5"/>
      ${glyph('earth', 28, 74, 44)}
      ${pop('rk', `<g class="rkt">${glyph('rocket', 0, 0, 24)}</g>`)}
      <g class="mn"><circle r="12" ${OUT(2.5)}/><circle cx="5" cy="5" r="2.6" ${OL(1.4)}/><circle cx="-6" cy="5" r="1.6" ${OL(1.2)}/>
        <g class="awake"><circle cx="-4" cy="-3" r="1.6" ${K}/><circle cx="4" cy="-3" r="1.6" ${K}/><circle cx="0" cy="3" r="1.6" ${K}/></g>
        <g class="asleep" display="none"><path d="M-6 -3q2 2 4 0M2 -3q2 2 4 0" ${OL(1.4)}/><path d="M-2 3.5q2 1 4 0" ${OL(1.2)}/></g></g>
      <g class="zp">${pop('zz', `<path d="M0 0h5l-5 6h5M8 -9h4l-4 5h4" ${OL(1.5)}/>`)}</g>`;
    return [svg, (s) => {
      const mn = s.q('.mn'), ln = s.q('.ln'), rkt = s.q('.rkt'), awake = s.q('.awake'), asleep = s.q('.asleep'), zp = s.q('.zp'), q = (c) => s.qa('.' + c);
      const rk = q('rk'), zz = q('zz');
      return (t) => {
        const x = lerp(74, 214, t);
        mn.setAttribute('transform', `translate(${f1(x)} 52)`);
        ln.setAttribute('d', `M52 52H${f1(x - 14)}`);
        rkt.setAttribute('transform', `translate(${f1(lerp(52, x - 14, 0.55))} 52) rotate(90)`);
        zp.setAttribute('transform', `translate(${f1(Math.min(x + 10, 222))} 30)`);
        toggle(rk, t > 0.35); toggle(zz, t > 0.7);
        show(awake, t <= 0.7); show(asleep, t > 0.7);
      };
    }];
  },

  // Rain or snow from an ink cloud. Rain: the sun peeks out when it's dry, an umbrella goes up,
  // and a rubber duck floats in the puddle when it's wet. Snow: a snowman builds up, ball by ball, to a top hat.
  weather(o) {
    const snow = o.kind === 'snow', N = 16;
    const drops = Array.from({ length: N }, (_, i) => {
      const x = 72 + rnd(i) * 100, d = 0.7 + rnd(i + 40) * 0.5, dl = (-rnd(i + 80) * 1.2).toFixed(2);
      return snow
        ? `<path class="dr" d="M${f1(x - 2.5)} 40h5M${f1(x)} 37.5v5M${f1(x - 1.8)} 38.2l3.6 3.6M${f1(x + 1.8)} 38.2l-3.6 3.6" ${OL(1.2)} style="animation-duration:${(d * 2.2).toFixed(2)}s;animation-delay:${dl}s"/>`
        : `<line class="dr" x1="${f1(x)}" x2="${f1(x - 2)}" y1="40" y2="47" ${OL(2.4)} style="animation-duration:${d.toFixed(2)}s;animation-delay:${dl}s"/>`;
    }).join('');
    const man = snow
      ? `<g class="sm">${pop('s1', `<circle cx="204" cy="-9" r="9" ${OUT(2)}/>`)}${pop('s2', `<circle cx="204" cy="-24" r="7" ${OUT(2)}/><path d="M197 -24l-8-5M211 -24l8-5" ${OL(1.6)}/>`)}
          ${pop('s3', `<circle cx="204" cy="-36" r="5.5" ${OUT(2)}/><path d="M198 -41h12" ${OL(2)}/><rect x="200.5" y="-49" width="7" height="8" ${K}/><path d="M198.5 -31.5q5.5 3 11 0l1 2.5-2 4-1.5-3.5q-4 1-8-.5z" ${K}/><circle cx="202" cy="-37" r=".9" ${K}/><circle cx="206" cy="-37" r=".9" ${K}/>`)}</g>`
      : `<g class="sm">${pop('umb', glyph('umbrella', 50, 1, 28))}${pop('duck', glyph('duck', 120, 3, 18))}</g>`;
    const svg = `${!snow ? pop('peek', `<g transform="translate(178 22)"><circle r="10" ${OUT(2.2)}/><g ${OL(2)}>${Array.from({ length: 6 }, (_, i) => `<path d="M0 -14v-4" transform="rotate(${-40 + i * 30})"/>`).join('')}</g></g>`) : ''}
      <g class="drops">${drops}</g>
      <rect class="pile" x="24" width="192" rx="5" ${snow ? OUT(2) : K}/>
      ${groundLine}
      <path d="M70 36a14 14 0 0 1 8-22 18 18 0 0 1 32-4 16 16 0 0 1 28 4 14 14 0 0 1 44 6 12 12 0 0 1-2 16z" ${K}/>
      <path d="M86 20q6-6 14-4M130 18q5-3 10-1" ${LN} stroke-width="2"/>
      ${man}`;
    return [svg, (s) => {
      const ds = s.qa('.dr'), pile = s.q('.pile'), sm = s.q('.sm'), q = (c) => s.qa('.' + c);
      const peek = q('peek'), umb = q('umb'), duck = q('duck'), s1 = q('s1'), s2 = q('s2'), s3 = q('s3');
      let shown = -1;
      return (t) => {
        const want = Math.max(2, Math.round(lerp(2, N, t)));
        if (want !== shown) { ds.forEach((d, i) => d.classList.toggle('on', i < want)); shown = want; }
        const h = lerp(3, 22, t);
        pile.setAttribute('y', f1(G - h)); pile.setAttribute('height', f1(h + 3));
        sm.setAttribute('transform', `translate(0 ${f1(G - h)})`);
        toggle(peek, t < 0.25); toggle(umb, t > 0.4); toggle(duck, t > 0.7);
        toggle(s1, t > 0.2); toggle(s2, t > 0.45); toggle(s3, t > 0.7);
      };
    }];
  },

  // An eye that blinks at the rate on the dial. Hardly blinking: red veins. Blinking a lot: long fluttering lashes.
  eye() {
    const lashes = (n, L) => Array.from({ length: n }, (_, i) => {
      const rad = (-60 + (i * 120) / (n - 1)) * Math.PI / 180, x = Math.sin(rad) * 44, y = -Math.cos(rad) * 22 - 2;
      return `<path d="M${f1(x)} ${f1(y)}l${f1(Math.sin(rad) * L)} ${f1(-Math.cos(rad) * L)}"/>`;
    }).join('');
    const svg = `<g transform="translate(120 56)">
        <g ${OL(2.4)}>${lashes(5, 7)}</g>
        ${pop('long', `<g class="flutter" ${OL(2.2)}>${lashes(9, 14)}</g>`)}
        <path d="M-58 0Q0 -46 58 0Q0 46 -58 0Z" ${OUT(3)}/>
        ${pop('veins', `<path d="M-48 -2q8 2 12-2M-46 6q9-1 12 3M48 -3q-9 3-13-1M46 6q-8-2-12 2" ${OL(1)}/>`)}
        <circle r="18" ${K}/><circle r="9" fill="none" stroke="${CR}" stroke-width="1.5"/><circle cx="-6" cy="-6" r="4" ${CF}/>
        <path class="lid" d="M-60 0Q0 -50 60 0Q0 50 -60 0Z" ${K}/>
      </g>`;
    return [svg, (s) => {
      const lid = s.q('.lid'), veins = s.qa('.veins'), long = s.qa('.long');
      let last = 0;
      return (t, v) => {
        const per = Math.max(1, Math.round(v || 15));
        if (per !== last) { lid.style.animationDuration = (60 / per).toFixed(2) + 's'; last = per; }
        toggle(veins, t < 0.3); toggle(long, t > 0.7);
      };
    }];
  },

  // A credit-score gauge: a storm cloud over a poor score, a crown and sparkles over a great one.
  gauge() {
    const R = 66, seg = (a0, a1) => { const p = (a) => [Math.cos(a) * R, Math.sin(a) * R].map(f1).join(' '); return `<path d="M${p(a0)} A${R} ${R} 0 0 1 ${p(a1)}"/>`; };
    const svg = `<g transform="translate(120 90)">
        <g fill="none" stroke="${INK}" stroke-width="15">${[0, 1, 2, 3, 4].map((i) => seg(Math.PI + i * Math.PI / 5 + 0.03, Math.PI + (i + 1) * Math.PI / 5 - 0.03)).join('')}</g>
        <text x="-66" y="13" font-size="10" font-weight="800" text-anchor="middle" fill="${INK}">POOR</text>
        <text x="66" y="13" font-size="10" font-weight="800" text-anchor="middle" fill="${INK}">GREAT</text>
        <g class="ndl"><path d="M-4 0L0 -52 4 0z" ${K}/></g><circle r="8" ${K}/><circle r="3" ${CF}/>
      </g>
      ${pop('storm', glyph('cloudbolt', 32, 46, 26))}
      ${pop('crown', `<path d="M110 20l-4-14 9 7 5-9 5 9 9-7-4 14z" ${K}/><path d="M112 16h16" ${LN}/>` + glyph('star', 204, 32, 10) + glyph('star', 218, 50, 7) + glyph('star', 30, 36, 8))}`;
    return [svg, (s) => {
      const n = s.q('.ndl'), storm = s.qa('.storm'), crown = s.qa('.crown');
      return (t) => { n.setAttribute('transform', `rotate(${f1(lerp(-86, 86, t))})`); toggle(storm, t < 0.3); toggle(crown, t > 0.75); };
    }];
  },

  // A tank that fills: a thirsty plant when it's nearly empty, a rubber duck once it's full enough to float,
  // and water spilling over the top when it's brimming.
  tank(o) {
    const svg = `${groundLine}<rect class="wat" x="84" width="72" ${K}/><path class="wv" d="M84 0q9-4 18 0t18 0 18 0 18 0" ${LN} stroke-width="2"/>
      <rect x="84" y="14" width="72" height="82" rx="6" fill="none" stroke="${INK}" stroke-width="3"/>
      <g class="dk">${pop('duck', glyph('duck', 120, 2, 18))}</g>
      ${pop('plant', glyph('plant', 52, G, 26))}
      ${pop('spill', `<path d="M84 16q-6 4-6 12M156 16q6 4 6 12" ${OL(2.4)}/><path d="M77 34q2 3 0 5-2-2 0-5zM163 34q2 3 0 5-2-2 0-5z" ${K}/>`)}
      ${glyph(o.hero || 'shower', 198, 62, 36)}`;
    return [svg, (s) => {
      const w = s.q('.wat'), wv = s.q('.wv'), dk = s.q('.dk'), q = (c) => s.qa('.' + c);
      const duck = q('duck'), plant = q('plant'), spill = q('spill');
      return (t) => {
        const h = lerp(6, 76, t), y = 96 - h;
        w.setAttribute('y', f1(y)); w.setAttribute('height', f1(h));
        wv.setAttribute('transform', `translate(0 ${f1(y + 3)})`);
        dk.setAttribute('transform', `translate(0 ${f1(y + 4)})`);
        toggle(plant, t < 0.2); toggle(duck, t > 0.45); toggle(spill, t > 0.9);
      };
    }];
  },

  // A newborn on a scale whose dial turns with the weight. Light: a little bow. Heavy: a bottle and a groaning scale.
  grow() {
    const svg = `${groundLine}
      <rect x="82" y="80" width="76" height="16" rx="3" ${K}/>
      <g transform="translate(120 93)"><path d="M-10 0a10 10 0 0 1 20 0" fill="none" stroke="${CR}" stroke-width="1.4"/><path class="sn" d="M0 0v-8" fill="none" stroke="${CR}" stroke-width="1.8" stroke-linecap="round"/></g>
      <g class="g">${glyph('baby', 120, 80, 40)}
        ${pop('bow', `<g transform="rotate(25 129 46)"><path d="M129 46l-6-4v8zM129 46l6-4v8z" ${K}/><circle cx="129" cy="46" r="2" ${K}/></g>`)}
      </g>
      ${pop('bottle', glyph('bottle', 182, 80, 24))}
      ${pop('groan', `<path d="M76 78l-6-4M75 87h-7M164 78l6-4M165 87h7" ${OL(1.8)}/>`)}`;
    return [svg, (s) => {
      const g = s.q('.g'), sn = s.q('.sn'), q = (c) => s.qa('.' + c);
      const bow = q('bow'), bottle = q('bottle'), groan = q('groan');
      return (t) => {
        g.setAttribute('transform', about(120, 80, lerp(0.6, 1.3, t)));
        sn.setAttribute('transform', `rotate(${f1(lerp(-70, 70, t))})`);
        toggle(bow, t < 0.3); toggle(bottle, t > 0.65); toggle(groan, t > 0.85);
      };
    }];
  },

  // A strawberry that gets more seeds: a bite taken out of a sparse one, sparkles on a seedy one.
  berry() {
    const N = 42, seeds = [];
    for (let i = 0; i < N; i++) {
      const a = rnd(i) * 2 * Math.PI, r = Math.sqrt(rnd(i + 99));
      const x = 120 + Math.cos(a) * r * 26, y = 62 + Math.sin(a) * r * 24;
      seeds.push(`<path class="sd" d="M${f1(x)} ${f1(y - 2.6)}q2 2.6 0 5.2-2-2.6 0-5.2z" ${CF}/>`);
    }
    const svg = `<path d="M120 98C90 92 78 62 84 44 90 28 150 28 156 44c6 18-6 48-36 54z" ${K}/>
      ${seeds.join('')}
      ${pop('bite', `<circle cx="158" cy="52" r="9" ${CF}/><circle cx="160" cy="66" r="9" ${CF}/><circle cx="155" cy="79" r="8" ${CF}/>`)}
      <path d="M100 32l12 6 8-12 8 12 12-6-8 12h-24z" ${K} stroke="${CR}" stroke-width="1.5" stroke-linejoin="round"/><path d="M120 26q0-8 6-11" ${OL(2.6)}/>
      ${pop('spark', glyph('star', 174, 36, 12) + glyph('star', 188, 56, 8) + glyph('star', 64, 46, 9))}`;
    return [svg, (s) => {
      const sd = s.qa('.sd'), bite = s.qa('.bite'), spark = s.qa('.spark'); let shown = -1;
      return (t) => {
        toggle(bite, t < 0.2); toggle(spark, t > 0.8);
        const want = Math.round(lerp(4, N, t));
        if (want !== shown) { sd.forEach((e, i) => e.classList.toggle('on', i < want)); shown = want; }
      };
    }];
  },
};

// Returns update(t, value). With no scene (or an unknown one) it shows nothing and returns a no-op.
export function mountArt(host, spec) {
  const make = spec && SCENES[spec.s];
  if (!make) { host.hidden = true; return () => {}; }
  const [body, bind] = make(spec);
  host.innerHTML = `<svg viewBox="0 0 ${W} ${H}" aria-hidden="true" focusable="false">${body}</svg>`;
  const svg = host.firstChild;
  const update = bind({ q: (sel) => svg.querySelector(sel), qa: (sel) => [...svg.querySelectorAll(sel)] });
  // coalesce to one paint per frame
  let raf = 0, pt = 0, pv = 0;
  const [r0, r1] = spec.range || [0, 1];
  return (t, v) => {
    pt = lerp(r0, r1, clamp01(t)); pv = v;
    if (!raf) raf = requestAnimationFrame(() => { raf = 0; update(pt, pv); });
  };
}

// Standard: the little picture above the dial. Each question names a scene (worker/standard-art.js);
// the scene is one small inline SVG whose shapes move as the guess moves. No libraries, no images:
// the dial calls update(t, value) on every frame, and each update only sets a few attributes.
//   t = where the guess sits in the question's range, 0 (min) to 1 (max).

const W = 240, H = 104, G = 96; // viewBox and ground line
const INK = '#1d2433', BLUE = '#2f5bea', TOMATO = '#e0563b', MUSTARD = '#f2c14e', GREEN = '#2e9e5b';
const lerp = (a, b, t) => a + (b - a) * t;
const clamp01 = (t) => Math.min(1, Math.max(0, t));
const hex = (c) => [1, 3, 5].map((i) => parseInt(c.slice(i, i + 2), 16));
function mix(a, b, t) { const x = hex(a), y = hex(b); return `rgb(${x.map((v, i) => Math.round(lerp(v, y[i], t))).join(',')})`; }
const mix3 = (a, b, c, t) => (t < 0.5 ? mix(a, b, t * 2) : mix(b, c, (t - 0.5) * 2));
// scale about a point (the feet of a person, the base of a house)
const about = (x, y, sx, sy = sx) => `translate(${x} ${y}) scale(${sx.toFixed(3)} ${sy.toFixed(3)}) translate(${-x} ${-y})`;
const emo = (e, x, y, size, cls = '') => `<text class="emo ${cls}" x="${x}" y="${y}" font-size="${size}" text-anchor="middle">${e}</text>`;
const groundLine = `<line class="gl" x1="10" x2="${W - 10}" y1="${G}" y2="${G}"/>`;
// small deterministic "random" so every player sees the same picture
const rnd = (i) => { const s = Math.sin(i * 12.9898 + 4.1414) * 43758.5453; return s - Math.floor(s); };

const SCENES = {
  // A person who gets taller (or wider, for weight) next to a fixed door for scale.
  person(o) {
    const cx = 132;
    const torso = o.g === 'w'
      ? `<path d="M${cx - 6} 49 L${cx - 15} 80 L${cx + 15} 80 L${cx + 6} 49 Z" rx="4"/>`
      : `<rect x="${cx - 10}" y="48" width="20" height="28" rx="7"/>`;
    const svg = `${groundLine}
      <g class="door"><rect x="34" y="34" width="30" height="62" rx="2"/><circle cx="58" cy="66" r="2"/></g>
      ${o.hero ? emo(o.hero, 196, 92, 26) : ''}
      <g class="p" fill="${BLUE}" stroke="${INK}" stroke-width="2">
        <rect x="${cx - 18}" y="50" width="7" height="24" rx="3.5"/><rect x="${cx + 11}" y="50" width="7" height="24" rx="3.5"/>
        <rect x="${cx - 8}" y="74" width="7" height="22" rx="3"/><rect x="${cx + 1}" y="74" width="7" height="22" rx="3"/>
        ${torso}${o.w ? '' : `<circle cx="${cx}" cy="39" r="9" fill="#f6d2b4"/>`}
      </g>${o.w ? `<circle cx="${cx}" cy="39" r="9" fill="#f6d2b4" stroke="${INK}" stroke-width="2"/>` : ''}`;
    return [svg, (s) => {
      const p = s.q('.p');
      return (t) => p.setAttribute('transform', o.w ? about(cx, G, lerp(0.72, 1.6, t), 1) : about(cx, G, lerp(0.6, 1.24, t)));
    }];
  },

  // A house that grows (taller and wider), with a tree that stays put.
  house(o) {
    const svg = `${groundLine}
      <g class="tree"><rect x="198" y="72" width="5" height="24" fill="#8a5a3b"/><circle cx="200.5" cy="66" r="13" fill="${GREEN}" stroke="${INK}" stroke-width="2"/></g>
      <g class="h" stroke="${INK}" stroke-width="2" stroke-linejoin="round">
        <rect x="88" y="56" width="64" height="40" fill="${MUSTARD}"/>
        <path d="M82 58 L120 28 L158 58 Z" fill="${TOMATO}"/>
        <rect x="114" y="74" width="12" height="22" fill="#fbf7ec"/>
        <rect x="95" y="64" width="12" height="10" fill="#bfe0f5"/><rect x="133" y="64" width="12" height="10" fill="#bfe0f5"/>
      </g>`;
    return [svg, (s) => {
      const h = s.q('.h');
      return (t) => h.setAttribute('transform', o.wide ? about(120, G, lerp(0.55, 1.6, t), lerp(0.75, 1.15, t)) : about(120, G, lerp(0.5, 1.32, t)));
    }];
  },

  // The Earth: icy and white when cold, green in the middle, sandy desert when hot.
  globe() {
    const svg = `<defs><clipPath id="gclip"><circle cx="120" cy="52" r="44"/></clipPath></defs>
      <circle class="sea" cx="120" cy="52" r="44"/>
      <g clip-path="url(#gclip)">
        <path class="land" d="M84 30 q14 -12 30 -4 q10 6 2 18 q-8 10 -20 8 q-14 -4 -12 -22z M126 50 q16 -8 26 2 q8 12 -2 24 q-10 10 -18 2 q-10 -10 -6 -28z M92 66 q10 -4 14 6 q2 10 -8 12 q-10 -2 -6 -18z"/>
        <ellipse class="cap" cx="120" cy="8" rx="40" ry="10" fill="#fff"/><ellipse class="cap" cx="120" cy="96" rx="40" ry="10" fill="#fff"/>
      </g>
      <circle cx="120" cy="52" r="44" fill="none" stroke="${INK}" stroke-width="2.5"/>
      <g class="glow" opacity="0">${emo('☀️', 198, 34, 26)}</g><g class="frost" opacity="0">${emo('❄️', 42, 34, 24)}</g>`;
    return [svg, (s) => {
      const sea = s.q('.sea'), land = s.q('.land'), caps = s.qa('.cap'), glow = s.q('.glow'), frost = s.q('.frost');
      return (t) => {
        sea.setAttribute('fill', mix3('#dcebf5', '#3a7bd5', '#6f9fb8', t));
        land.setAttribute('fill', mix3('#f7fbff', '#4caf6d', '#e2b35f', t));
        const k = Math.max(0, 1 - t * 1.6);
        caps[0].setAttribute('transform', about(120, 0, 1, k * 2.6));
        caps[1].setAttribute('transform', about(120, 104, 1, k * 2.6));
        glow.setAttribute('opacity', clamp01((t - 0.6) * 3).toFixed(2));
        frost.setAttribute('opacity', clamp01((0.4 - t) * 3).toFixed(2));
      };
    }];
  },

  // A sun that swells and turns from yellow to fiery orange.
  sun(o) {
    const rays = Array.from({ length: 12 }, (_, i) => `<line x1="0" y1="0" x2="0" y2="-1" transform="rotate(${i * 30})"/>`).join('');
    const svg = `${o.hero ? groundLine + emo(o.hero, 40, 94, 34) : ''}
      <g transform="translate(130 50)"><g class="rays" stroke="${MUSTARD}" stroke-width="4" stroke-linecap="round">${rays}</g>
      <circle class="core" r="20" stroke="${INK}" stroke-width="2.5"/></g>`;
    return [svg, (s) => {
      const rayG = s.q('.rays'), core = s.q('.core'), lines = s.qa('.rays line');
      return (t) => {
        const r = lerp(15, 30, t);
        core.setAttribute('r', r.toFixed(1));
        core.setAttribute('fill', mix3('#ffe58a', '#ffb02e', '#ff5a1f', t));
        rayG.setAttribute('stroke', mix('#f2c14e', '#ff7a2f', t));
        rayG.setAttribute('transform', `rotate(${(t * 60).toFixed(1)})`);
        const y1 = -(r + 4), y2 = -(r + lerp(6, 16, t));
        for (const l of lines) { l.setAttribute('y1', y1.toFixed(1)); l.setAttribute('y2', y2.toFixed(1)); }
      };
    }];
  },

  // A thermometer and a face that goes from shivering to feverish.
  thermo() {
    const svg = `<rect x="104" y="8" width="18" height="80" rx="9" fill="#fff" stroke="${INK}" stroke-width="2.5"/>
      <rect class="merc" x="109" width="8" rx="4"/><circle class="bulb" cx="113" cy="88" r="12" stroke="${INK}" stroke-width="2.5"/>
      ${[0, 1, 2, 3, 4].map((i) => `<line x1="122" x2="128" y1="${20 + i * 14}" y2="${20 + i * 14}" stroke="${INK}" stroke-width="2"/>`).join('')}
      <text class="emo face" x="178" y="68" font-size="38" text-anchor="middle"></text>`;
    return [svg, (s) => {
      const m = s.q('.merc'), b = s.q('.bulb'), f = s.q('.face');
      return (t) => {
        const top = lerp(80, 14, t), c = mix(BLUE, TOMATO, t);
        m.setAttribute('y', top.toFixed(1)); m.setAttribute('height', (90 - top).toFixed(1));
        m.setAttribute('fill', c); b.setAttribute('fill', c);
        const e = t < 0.3 ? '🥶' : t > 0.7 ? '🤒' : '🙂';
        if (f.textContent !== e) f.textContent = e;
      };
    }];
  },

  // A clock that fills up as the time grows, next to what you're spending the time on.
  clock(o) {
    const ticks = Array.from({ length: 12 }, (_, i) => `<line x1="0" y1="-36" x2="0" y2="${i % 3 ? -32 : -29}" transform="rotate(${i * 30})"/>`).join('');
    const svg = `<g transform="translate(92 52)">
        <circle r="42" fill="#fffdf6" stroke="${INK}" stroke-width="3"/>
        <path class="pie" fill="${BLUE}" opacity=".2"/>
        <g stroke="${INK}" stroke-width="2" stroke-linecap="round">${ticks}</g>
        <line class="hand" x1="0" y1="0" x2="0" y2="-30" stroke="${TOMATO}" stroke-width="4" stroke-linecap="round"/>
        <circle r="4" fill="${INK}"/></g>
      <g class="ico">${emo(o.icon || '⏱️', 186, 68, 40)}</g>`;
    return [svg, (s) => {
      const pie = s.q('.pie'), hand = s.q('.hand'), ico = s.q('.ico');
      return (t) => {
        const a = Math.max(0.01, t * 0.92) * 2 * Math.PI, R = 40;
        const x = Math.sin(a) * R, y = -Math.cos(a) * R;
        pie.setAttribute('d', `M0 0 L0 ${-R} A${R} ${R} 0 ${a > Math.PI ? 1 : 0} 1 ${x.toFixed(1)} ${y.toFixed(1)} Z`);
        hand.setAttribute('transform', `rotate(${(a * 180 / Math.PI).toFixed(1)})`);
        ico.setAttribute('transform', about(186, 68, lerp(0.85, 1.15, t)));
      };
    }];
  },

  // A pile of things (bills, eggs, cheese) that grows as the number grows.
  pile(o) {
    const N = o.n || 21, rows = [6, 5, 4, 3, 2, 1], cx = o.hero ? 152 : 120, items = [];
    let k = 0;
    for (let r = 0; r < rows.length && k < N; r++) for (let i = 0; i < rows[r] && k < N; i++, k++) {
      const x = cx - (rows[r] - 1) * 12 + i * 24 + (rnd(k) - 0.5) * 4, y = G - 2 - r * 15.5;
      items.push(`<text class="emo pi" x="${x.toFixed(1)}" y="${y}" font-size="19" text-anchor="middle" style="transform-origin:${x.toFixed(1)}px ${y - 7}px">${o.e}</text>`);
    }
    const svg = `${groundLine}${o.hero ? emo(o.hero, 40, 92, 40) : ''}${items.join('')}`;
    return [svg, (s) => {
      const els = s.qa('.pi');
      let shown = -1;
      return (t) => {
        const want = Math.max(1, Math.round(lerp(1, els.length, t)));
        if (want === shown) return;
        els.forEach((e, i) => e.classList.toggle('on', i < want));
        shown = want;
      };
    }];
  },

  // A birthday cake whose candles count up with age.
  cake(o) {
    const candles = Array.from({ length: 9 }, (_, i) => {
      const x = 152 - 4 * 7 + i * 7;
      return `<g class="cd"><rect x="${x - 2}" y="40" width="4" height="15" rx="1" fill="${i % 2 ? BLUE : TOMATO}"/><ellipse class="fl" cx="${x}" cy="36" rx="2.4" ry="4" fill="${MUSTARD}"/></g>`;
    }).join('');
    const svg = `${groundLine}
      <rect x="114" y="62" width="76" height="34" rx="6" fill="${MUSTARD}" stroke="${INK}" stroke-width="2"/>
      <path d="M114 66 q0 -10 10 -10 h56 q10 0 10 10 q-6 8 -12 0 q-6 8 -13 0 q-6 8 -13 0 q-6 8 -13 0 q-6 8 -13 0 q-6 8 -12 0z" fill="#f7b3a6" stroke="${INK}" stroke-width="2"/>
      ${candles}<text class="emo hero" x="56" y="90" font-size="42" text-anchor="middle">${o.hero || ''}</text>`;
    return [svg, (s) => {
      const cds = s.qa('.cd'), hero = s.q('.hero'), ages = ['👶', '🧒', '🧑', '🧔', '🧓'];
      let shown = -1;
      return (t) => {
        const want = Math.max(1, Math.round(lerp(1, 9, t)));
        if (want !== shown) { cds.forEach((c, i) => c.classList.toggle('on', i < want)); shown = want; }
        if (o.ages) { const e = ages[Math.min(4, Math.floor(t * 5))]; if (hero.textContent !== e) hero.textContent = e; }
      };
    }];
  },

  // A mountain that rises; snow appears on top when it's high.
  mountain() {
    const svg = `${groundLine}${emo('🏠', 30, 94, 18)}
      <g class="mt" stroke="${INK}" stroke-width="2.5" stroke-linejoin="round">
        <path d="M44 96 L124 14 L204 96 Z" fill="#7d9b72"/>
        <path class="snow" d="M124 14 L104 35 L114 31 L124 38 L134 31 L144 35 Z" fill="#fff"/>
      </g>`;
    return [svg, (s) => {
      const mt = s.q('.mt'), snow = s.q('.snow');
      return (t) => { mt.setAttribute('transform', about(124, G, lerp(0.8, 1.05, t), lerp(0.3, 1, t))); snow.setAttribute('opacity', clamp01((t - 0.35) * 3).toFixed(2)); };
    }];
  },

  // The ocean gets deeper and darker; the octopus sinks with the sea floor.
  ocean() {
    const svg = `<rect class="water" x="16" y="18" width="208"/><rect class="floor" x="16" width="208" height="8" fill="#d9b77a" stroke="${INK}" stroke-width="2"/>
      <path d="M16 18 q13 -6 26 0 t26 0 t26 0 t26 0 t26 0 t26 0 t26 0 t26 0" fill="none" stroke="${INK}" stroke-width="2"/>
      ${emo('⛵', 60, 16, 22)}<g class="fish">${emo('🐟', 150, 0, 16)}</g><g class="oct">${emo('🐙', 190, 0, 20)}</g>`;
    return [svg, (s) => {
      const w = s.q('.water'), f = s.q('.floor'), oct = s.q('.oct'), fish = s.q('.fish');
      return (t) => {
        const d = lerp(20, 74, t);
        w.setAttribute('height', d.toFixed(1)); w.setAttribute('fill', mix('#8fcdf0', '#173f73', t));
        f.setAttribute('y', (18 + d).toFixed(1)); oct.setAttribute('transform', `translate(0 ${(16 + d).toFixed(1)})`);
        fish.setAttribute('transform', `translate(0 ${(24 + d * 0.45).toFixed(1)})`);
      };
    }];
  },

  // The Moon slides further from the Earth.
  moon() {
    const svg = `<line class="ln" y1="52" y2="52" x1="40" stroke="${INK}" stroke-width="2" stroke-dasharray="3 5"/>
      <circle cx="30" cy="52" r="20" fill="#3a7bd5" stroke="${INK}" stroke-width="2.5"/>
      <path d="M18 44 q8 -6 14 0 q4 8 -4 12 q-8 -2 -10 -12z M34 56 q8 -2 8 6 q-4 6 -10 2z" fill="#4caf6d"/>
      <g class="mn"><circle r="10" fill="#d8d6cf" stroke="${INK}" stroke-width="2.5"/><circle cx="-3" cy="-2" r="2.2" fill="#b7b3a8"/><circle cx="3" cy="3" r="1.6" fill="#b7b3a8"/></g>`;
    return [svg, (s) => {
      const mn = s.q('.mn'), ln = s.q('.ln');
      return (t) => { const x = lerp(78, 222, t); mn.setAttribute('transform', `translate(${x.toFixed(1)} 52)`); ln.setAttribute('x2', (x - 12).toFixed(1)); };
    }];
  },

  // Rain or snow: more falling, and a bigger puddle or drift on the ground.
  weather(o) {
    const snow = o.kind === 'snow', N = 16;
    const drops = Array.from({ length: N }, (_, i) => {
      const x = 70 + rnd(i) * 110, d = (0.7 + rnd(i + 40) * 0.5).toFixed(2), dl = (-rnd(i + 80) * 1.2).toFixed(2);
      return snow
        ? `<circle class="dr" cx="${x.toFixed(1)}" cy="38" r="2.6" fill="#fff" stroke="#8aa4bd" style="animation-duration:${(d * 2.2).toFixed(2)}s;animation-delay:${dl}s"/>`
        : `<line class="dr" x1="${x.toFixed(1)}" x2="${(x - 2).toFixed(1)}" y1="38" y2="46" stroke="#3a7bd5" stroke-width="2.5" stroke-linecap="round" style="animation-duration:${d}s;animation-delay:${dl}s"/>`;
    }).join('');
    const svg = `<g class="drops">${drops}</g>
      <rect class="pile" x="20" width="200" rx="5" fill="${snow ? '#fff' : '#8fcdf0'}" stroke="${INK}" stroke-width="2"/>
      ${groundLine}
      <g fill="#fff" stroke="${INK}" stroke-width="2.5" transform="translate(0 4)"><path d="M70 32 a14 14 0 0 1 8 -22 a18 18 0 0 1 32 -4 a16 16 0 0 1 28 4 a14 14 0 0 1 44 6 a12 12 0 0 1 -2 16 z"/></g>
      ${emo(snow ? '⛄' : '☂️', 214, 90, 24)}`;
    return [svg, (s) => {
      const ds = s.qa('.dr'), pile = s.q('.pile');
      let shown = -1;
      return (t) => {
        const want = Math.max(2, Math.round(lerp(2, N, t)));
        if (want !== shown) { ds.forEach((d, i) => d.classList.toggle('on', i < want)); shown = want; }
        const h = lerp(3, 26, t); pile.setAttribute('y', (G - h).toFixed(1)); pile.setAttribute('height', (h + 3).toFixed(1));
      };
    }];
  },

  // An eye that blinks at the rate on the dial (blinks per minute).
  eye() {
    const svg = `<g transform="translate(120 52)">
        <path d="M-58 0 Q0 -46 58 0 Q0 46 -58 0 Z" fill="#fff" stroke="${INK}" stroke-width="3"/>
        <circle r="18" fill="${BLUE}" stroke="${INK}" stroke-width="2"/><circle r="8" fill="${INK}"/><circle cx="-5" cy="-6" r="3.5" fill="#fff"/>
        <path class="lid" d="M-60 0 Q0 -50 60 0 Q0 50 -60 0 Z" fill="#f6d2b4" stroke="${INK}" stroke-width="3"/>
      </g>`;
    return [svg, (s) => {
      const lid = s.q('.lid');
      let last = 0;
      return (t, v) => {
        const per = Math.max(1, Math.round(v || 15)), dur = (60 / per).toFixed(2) + 's';
        if (per !== last) { lid.style.animationDuration = dur; last = per; }
      };
    }];
  },

  // A dial gauge, red to green (credit scores).
  gauge() {
    const seg = (a0, a1, c) => { const p = (a) => [Math.cos(a) * 70, Math.sin(a) * 70].map((n) => n.toFixed(1)).join(' '); return `<path d="M${p(a0)} A70 70 0 0 1 ${p(a1)}" stroke="${c}"/>`; };
    const cols = [TOMATO, '#f08a3c', MUSTARD, '#8fc35a', GREEN];
    const svg = `<g transform="translate(120 92)"><g fill="none" stroke-width="16">${cols.map((c, i) => seg(Math.PI + i * Math.PI / 5, Math.PI + (i + 1) * Math.PI / 5, c)).join('')}</g>
      <line class="ndl" x1="0" y1="0" x2="0" y2="-58" stroke="${INK}" stroke-width="4.5" stroke-linecap="round"/><circle r="7" fill="${INK}"/></g>`;
    return [svg, (s) => { const n = s.q('.ndl'); return (t) => n.setAttribute('transform', `rotate(${lerp(-86, 86, t).toFixed(1)})`); }];
  },

  // A tank of water that fills up.
  tank(o) {
    const svg = `${groundLine}<rect class="wat" x="84" width="72" fill="#8fcdf0"/>
      <rect x="84" y="14" width="72" height="82" rx="6" fill="none" stroke="${INK}" stroke-width="3"/>
      ${emo(o.hero || '🚿', 196, 60, 36)}`;
    return [svg, (s) => { const w = s.q('.wat'); return (t) => { const h = lerp(6, 78, t); w.setAttribute('y', (96 - h).toFixed(1)); w.setAttribute('height', h.toFixed(1)); w.setAttribute('fill', mix('#bfe4f7', '#3a8fd5', t)); }; }];
  },

  // One thing that grows (a newborn on the scale).
  grow(o) {
    const svg = `${groundLine}<rect x="86" y="88" width="68" height="8" rx="3" fill="#d8d6cf" stroke="${INK}" stroke-width="2"/>
      <text class="emo g" x="120" y="84" font-size="40" text-anchor="middle">${o.e}</text>`;
    return [svg, (s) => { const g = s.q('.g'); return (t) => g.setAttribute('transform', about(120, 88, lerp(0.6, 1.5, t))); }];
  },

  // A strawberry that gets more seeds.
  berry() {
    const N = 42, seeds = [];
    for (let i = 0; i < N; i++) {
      const a = rnd(i) * 2 * Math.PI, r = Math.sqrt(rnd(i + 99));
      const x = 120 + Math.cos(a) * r * 30, y = 58 + Math.sin(a) * r * 28 * (1 - (Math.sin(a) > 0 ? 0.15 : 0));
      seeds.push(`<ellipse class="sd" cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" rx="1.6" ry="2.6" fill="${MUSTARD}" stroke="#8a5a1b" stroke-width=".6"/>`);
    }
    const svg = `<path d="M120 98 C90 92 78 62 84 44 C90 28 150 28 156 44 C162 62 150 92 120 98 Z" fill="${TOMATO}" stroke="${INK}" stroke-width="2.5"/>
      <path d="M100 32 L112 38 L120 26 L128 38 L140 32 L132 44 L108 44 Z" fill="${GREEN}" stroke="${INK}" stroke-width="2" stroke-linejoin="round"/>
      ${seeds.join('')}`;
    return [svg, (s) => {
      const sd = s.qa('.sd'); let shown = -1;
      return (t) => { const want = Math.round(lerp(4, N, t)); if (want !== shown) { sd.forEach((e, i) => e.classList.toggle('on', i < want)); shown = want; } };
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

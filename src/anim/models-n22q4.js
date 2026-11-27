// Nov 22 Q4 (L0 Series maglev speed record) voxel models: the JR Central L0 lead car + intermediate car, the Yamanashi
// U-shaped guideway on viaduct piers, rolling foothills with pines, and Mt. Fuji. Imports only the shared voxel kit.
import { Vox, hash3 } from './voxel.js';
import { P, pine } from './models.js';

export const L0 = { white: '#f4f6fb', whiteD: '#dde2ee', blue: '#1f4ac4', blueD: '#163596', glass: '#151b38', glint: '#6f93ff', skirt: '#a7adc0', lamp: '#fff4c2' };
export const DIM = { HW: 7, HT: 15, NL: 41 };                    // body half-width, height, nose length (voxels)
const sq = (y, z) => (Math.abs(z) / 7.6) ** 4 + (Math.abs(y - 7.5) / 8.1) ** 4 <= 1;   // squarish body section, rounded corners

// L0 lead car: body from x = -len .. -1, the long 15 m nose from x = 0 .. NL (tip at +x). Bottom of body at y = 0.
export function l0Lead({ len = 60 } = {}) {
  const v = new Vox(); const { HW, HT, NL } = DIM;
  // body
  for (let x = -len; x < 0; x++) for (let y = 0; y <= HT; y++) for (let z = -HW; z <= HW; z++) {
    if (!sq(y, z)) continue; v.set(x, y, z, bodyPaint(x, y, z, len, true));
  }
  // nose: section shrinks + drops toward the tip; top is a soft dome, the very tip is rounded
  for (let x = 0; x <= NL; x++) {
    const u = x / NL; const e = u > 0.86 ? Math.sqrt(Math.max(0, 1 - ((u - 0.86) / 0.14) ** 2)) : 1;
    const yT0 = 2.6 + (HT - 2.6) * (1 - u) ** 1.25 * (1 - 0.18 * Math.sin(Math.PI * Math.min(1, u * 1.6)));  // long, slightly concave slope
    const yB = 0.4 + 1.6 * u ** 2.2;
    const mid = (yT0 + yB) / 2, yT = mid + (yT0 - mid) * (0.35 + 0.65 * e), yBo = mid - (mid - yB) * (0.35 + 0.65 * e);
    const hw = (HW + 0.4 - 3.2 * u ** 1.7) * (0.25 + 0.75 * e);
    if (hw < 0.5) continue;
    for (let z = -Math.ceil(hw); z <= Math.ceil(hw); z++) { const a = Math.abs(z) / hw; if (a > 1.02) continue;
      const top = yT - (yT - yBo) * 0.5 * a ** 2.4; const bot = yBo + (top - yBo) * 0.25 * a ** 6;
      for (let y = Math.round(bot); y <= Math.round(top); y++) {
        const surfTop = y >= Math.round(top) - 1;
        let c = y <= 2 && u < 0.6 ? L0.skirt : (y < mid - 1 ? L0.whiteD : L0.white);
        // chevron stripes on the nose (V pointing forward), the L0's signature blue flow lines
        const s = x + 1.5 * Math.abs(z);
        if (y > mid && ((s >= 4 && s < 10) || (s >= 15 && s < 20) || (s >= 25 && s < 29))) c = (s >= 15 ? L0.blue : L0.blueD);
        // small cockpit window near the root of the nose, on top
        if (x >= 3 && x <= 11 && surfTop && Math.abs(z) <= 3 && y >= 10) c = x === 5 && z === -2 ? L0.glint : L0.glass;
        v.set(x, y, z, c);
      }
    }
  }
  // headlights near the tip
  v.set(NL - 3, 3, 2, L0.lamp, true); v.set(NL - 3, 3, -2, L0.lamp, true);
  return v;
}
function bodyPaint(x, y, z, len, lead) {
  const side = Math.abs(z) >= 6;
  if (y <= 2) return L0.skirt;
  if (y === 11 || y === 13) return x % 13 === 0 ? L0.blueD : L0.blue;           // the two blue lines above the windows
  if (side && (y === 8 || y === 9)) { const k = ((x % 6) + 6) % 6; if (k >= 1 && k <= 3 && (!lead || x < -14) && x > -len + 3) return y === 9 && k === 1 ? L0.glint : L0.glass; }
  if (x === -len || x === -len + 1) return '#c3c8d6';
  return y < 6 ? L0.whiteD : L0.white;
}
/** Intermediate car: x = 0 .. len-1. */
export function l0Mid({ len = 60 } = {}) {
  const v = new Vox(); const { HW, HT } = DIM;
  for (let x = 0; x < len; x++) for (let y = 0; y <= HT; y++) for (let z = -HW; z <= HW; z++) if (sq(y, z)) v.set(x, y, z, bodyPaint(x - len, y, z, len, false));
  for (let y = 2; y <= HT - 2; y++) for (let z = -5; z <= 5; z++) { v.set(len, y, z, '#3a3f5c'); v.set(len + 1, y, z, '#2c3050'); }   // gangway bellows
  return v;
}

/** Guideway + viaduct, periodic every `per` voxels in x (so it can wrap while scrolling). Track bed top at y = -2. */
export function guideway({ x0, x1, per = 48, pierEvery = 24 } = {}) {
  const v = new Vox(); const md = (x) => ((x % per) + per) % per;
  for (let x = x0; x <= x1; x++) { const m = md(x), joint = m % 12 === 0;
    for (let z = -12; z <= 12; z++) {
      v.set(x, -3, z, Math.abs(z) > 10 ? '#8d93a8' : '#6c7290');                         // deck slab
      v.set(x, -4, z, '#7a8098');
      if (Math.abs(z) <= 8) v.set(x, -2, z, (m + z) % 4 === 0 ? '#5d6382' : '#666c8a');  // track bed
    }
    for (const s of [-1, 1]) for (let y = -2; y <= 1; y++) for (let k = 9; k <= 11; k++) {      // U-walls (sidewall coils inside)
      const z = s * k; let c = y === 1 ? '#e9ebf3' : (joint ? '#a9aec0' : (y < 0 ? '#bcc0d0' : '#cfd2de'));
      if (k === 9 && y === 0) c = m % 3 === 0 ? '#8d93ab' : '#b5b9ca';   // coil panels on the inner face
      v.set(x, y, z, c);
    }
    // piers + cross-head under the deck
    const pm = ((x % pierEvery) + pierEvery) % pierEvery;
    if (pm >= 10 && pm <= 13) for (let y = -15; y <= -5; y++) for (let z = -3; z <= 3; z++) v.set(x, y, z, pm === 10 ? '#7d839c' : (y > -8 ? '#a4a9bd' : '#959ab0'));
    if (pm >= 8 && pm <= 15) for (let z = -8; z <= 8; z++) v.set(x, -5, z, '#8a90a8');
  }
  return v;
}

/** Ground under the viaduct: grass + rice-paddy strips + a dirt edge, periodic. Top at y = 0. */
export function ground({ x0, x1, z0 = -16, z1 = 40, per = 48 } = {}) {
  const v = new Vox(); const md = (x) => ((x % per) + per) % per;
  for (let x = x0; x <= x1; x++) for (let z = z0; z <= z1; z++) { const m = md(x);
    const cell = (Math.floor(m / 12) * 7 + Math.floor((z + 40) / 9) * 3) % 4, road = z === 22 || z === 23, bund = m % 12 === 0 || (z + 40) % 9 === 0;
    let c = cell === 0 ? (m % 2 ? '#58c08e' : '#4aae82') : cell === 1 ? (m % 2 ? P.grassL : '#74cc48') : (hash3(m, 2, z) < 0.25 ? P.grassL : P.grass);
    if (bund && !road) c = '#3f9a2c'; if (road) c = z === 22 ? '#c9b48a' : '#b39c72';
    v.set(x, 0, z, c);
    if (z === z1 || x === x0 || x === x1) { v.set(x, -1, z, '#8a5a34'); v.set(x, -2, z, '#6e4426'); v.set(x, -3, z, '#4a2e1c'); }   // slab edge (the underside is never seen)
  }
  // a small farmhouse (dark tile roof) + a pine in every period, so the countryside visibly whips past
  for (let b = Math.floor(x0 / per) * per; b <= x1; b += per) { if (b + 40 > x1 || b + 26 < x0) continue;
    v.add(farmhouse(), b + 28, 1, 26); v.add(pine(9, b + 5, false), b + 40, 1, 30); }
  return v;
}
function farmhouse() {
  const v = new Vox(); const w = 9, d = 6, h = 4;
  for (let x = 0; x < w; x++) for (let y = 0; y < h; y++) for (let z = 0; z < d; z++) { if (x && x < w - 1 && z && z < d - 1) continue;
    let c = y === 0 ? '#7a5a3c' : ((x === 0 || x === w - 1) && (z === 0 || z === d - 1) ? '#6b4628' : '#f1ead8');
    if (z === d - 1 && y === 2 && x % 3 === 1) c = P.lamp; v.set(x, y, z, c, c === P.lamp); }
  for (let k = 0; k <= 3; k++) for (let x = -1 + k; x <= w - k; x++) for (let z = -1 + k; z <= d - k; z++) v.set(x, h + k, z, k === 3 ? '#3a3f5c' : (k % 2 ? '#4d5372' : '#565d80'));
  return v;
}

/** Rolling foothills with pines (midground), periodic. */
export function foothills({ x0, x1, per = 64, seed = 3 } = {}) {
  const v = new Vox(); const md = (x) => ((x % per) + per) % per;
  const hgt = (m) => 7 + 4 * Math.sin(m / per * Math.PI * 2 * 2) + 2.5 * Math.sin(m / per * Math.PI * 2 * 3 + 1);
  for (let x = x0; x <= x1; x++) { const m = md(x); const h = Math.round(hgt(m));
    for (let z = -4; z <= 4; z++) { const hz = h - Math.round(Math.abs(z) * 0.6); for (let y = z === 4 ? 0 : Math.max(0, hz - 2); y <= hz; y++) v.set(x, y, z, y === hz ? (hash3(m, y, z) < 0.3 ? '#3f8f4a' : '#2f7a3e') : '#2a5e36'); }
    if (m % 11 === 3) v.add(pine(8 + (m % 3) * 2, seed + m, false), x, h, 2);
  }
  return v;
}

/** Mt. Fuji as a thick relief: concave slopes, flat crater rim, snowcap with gullies reaching down. Base at y = 0, front face z = 0. */
export function fuji({ R = 46, H = 30, D = 5 } = {}) {
  const v = new Vox();
  for (let x = -R; x <= R; x++) { const k = Math.abs(x) / R; let h = H * (1 - k) ** 1.7; const rim = H - 2; h = Math.min(h, rim); if (Math.abs(x) < 4) h = rim - (Math.abs(x) < 2 ? 1 : 0);
    const hi = Math.round(h);
    for (let y = 0; y <= hi; y++) for (let z = -D; z <= 0; z++) {
      if (z < -D + Math.round((y / H) * 3)) continue;
      const ph = ((x + 40) % 7) / 7, tri = 1 - Math.abs(ph * 2 - 1);                        // sawtooth snow edge: pointed fingers down the gullies
      const snowLine = H * 0.64 - tri * (3 + 2.5 * hash3(Math.floor((x + 40) / 7), 1, 1));
      let c = y >= snowLine ? (hash3(x, y, z) < 0.1 ? '#d6dff5' : '#f4f7ff') : (y > H * 0.3 ? (hash3(x, y, z) < 0.2 ? '#46549e' : '#4e5daa') : (hash3(x, y, z) < 0.25 ? '#3a4688' : '#404d92'));
      if (y === hi && y < snowLine && hash3(x, y, 9) < 0.3) c = '#6672b8';
      v.set(x, y, z, c);
    }
  }
  return v;
}

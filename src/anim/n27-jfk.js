// Nov 27 (Kytheros Day 18) Q5: international destinations served nonstop from New York JFK over the past year.
// JFK at dusk. Saarinen's winged TWA Flight Center (now the TWA Hotel) glows in the foreground, the control tower's cab
// is lit green with a blinking beacon, the Manhattan skyline (One WTC's spire) sits on the orange horizon. Jets in real
// liveries (Delta, JetBlue, British Airways, Emirates, Air France, Lufthansa, Qatar, Aer Lingus, Virgin, American) roll
// down the runway one after another and climb away with contrails while the runway "rabbit" lights chase. A split-flap
// DEPARTURES board flips to a new international city on every tick. On the guess the last jet rotates, the board
// reads ALL FLIGHTS DEPARTED and the beacon flashes. Count UP from 0 to the guess. Never the answer.
import * as THREE from 'three';
import { Vox, hash3 } from './voxel.js';
import { rig, counter, seg, smooth, clamp01, pulse, lerp, easeOutCubic } from './n27-rig.js';
import { pixText, textWidth } from './n27-font.js';

export const UNIT = 'DESTINATIONS';
const D = 3.4, OUT0 = 3.12, MAXN = 1000, S = 0.5, PS = 0.27; const RZ = -50;
const CITIES = ['LONDON', 'PARIS', 'TOKYO', 'DUBAI', 'ROME', 'TEL AVIV', 'SAO PAULO', 'DUBLIN', 'MADRID', 'SEOUL', 'DOHA', 'FRANKFURT', 'MEXICO CITY', 'LIMA', 'ISTANBUL', 'ATHENS', 'DELHI', 'CANCUN',
  'AMSTERDAM', 'LISBON', 'ZURICH', 'BOGOTA', 'SANTIAGO', 'ACCRA', 'LAGOS', 'MANILA', 'SINGAPORE', 'HONG KONG', 'REYKJAVIK', 'NICE', 'MILAN', 'COPENHAGEN', 'MUNICH', 'BRUSSELS', 'BARCELONA', 'KINGSTON', 'PUNTA CANA', 'CASABLANCA'];
const AIR = [ // [code, body, belly, title, titleColor, fin(u, v) -> color]   u: 0 = fin leading edge .. 1 trailing, v: 0 root .. 1 tip
  ['DL', '#f4f5f7', '#0a2a6a', 'DELTA', '#0a2a6a', (u, v) => (v > 0.25 && u > 0.15 + (1 - v) * 0.35 && u < 0.85 - (v - 0.25) * 0.2 && v < 0.85) ? (u < 0.5 ? '#c8102e' : '#8a0c1e') : '#b0122e'],
  ['B6', '#f4f5f7', '#0a3478', 'JETBLUE', '#0a3478', (u, v) => ((Math.floor(u * 9) + Math.floor(v * 9)) % 2 ? '#0a3478' : '#2a6ad0')],
  ['AA', '#c8cdd4', '#a8adb4', 'AMERICAN', '#1a3a7a', (u, v) => { const w = v + u * 0.35; return w < 0.42 ? '#0a3a8a' : w < 0.5 ? '#f4f4f4' : w < 0.62 ? '#c8102e' : w < 0.7 ? '#f4f4f4' : '#9aa0aa'; }],
  ['EK', '#f4f5f7', '#c8c8cc', 'EMIRATES', '#b08a2a', (u, v) => v < 0.3 ? (u < 0.28 ? '#d71921' : v < 0.1 ? '#111111' : v < 0.2 ? '#ffffff' : '#00843d') : '#d71921'],
  ['BA', '#f4f5f7', '#1a2a5a', 'BRITISH', '#1a2a5a', (u, v) => { const c = 0.5 + 0.22 * Math.sin(u * 5 + 0.5); const d = Math.abs(v - c); return d < 0.07 ? '#d0102c' : d < 0.13 ? '#ffffff' : d < 0.26 ? '#0a2a6a' : '#f4f5f7'; }],
  ['LH', '#f4f5f7', '#c8c8cc', 'LUFTHANSA', '#05164d', (u, v) => { const r = Math.hypot((u - 0.55) * 1.1, v - 0.55); return r < 0.2 ? ((Math.abs(u - 0.55 - (v - 0.55) * 0.6) < 0.05 || (v > 0.55 && v < 0.62 && Math.abs(u - 0.55) < 0.15)) ? '#05164d' : '#ffffff') : r < 0.24 ? '#05164d' : r < 0.27 ? '#ffffff' : '#05164d'; }],
  ['AF', '#f4f5f7', '#c8c8cc', 'AIR FRANCE', '#0a2a8a', (u, v) => { const w = u - v * 0.5; return w > 0.3 && w < 0.42 ? '#0a2a8a' : w > 0.48 && w < 0.56 ? '#d01a2a' : '#f4f5f7'; }],
  ['QR', '#ece6e2', '#c8c0bc', 'QATAR', '#5c0632', (u, v) => (Math.hypot((u - 0.55) * 1.3, (v - 0.55) * 0.9) < 0.18 && !(u > 0.62 && v < 0.5)) ? '#f4f0ec' : '#5c0632'],
];

// ---------- airliner (forward +x, up +y, left wing +z), PS scale ----------
function jetV(a) { const [, body, belly, title, tcol, fin] = a; const v = new Vox(); const L = 92, R0 = 6;
  const yc = (x) => x < 18 ? (18 - x) * 0.22 : 0;                                    // tail cone sweeps up
  const rad = (x) => { const n = x > L - 12 ? Math.sqrt(Math.max(0, (L - x) / 12)) : 1; const t = x < 18 ? 0.35 + 0.65 * (x / 18) : 1; return R0 * Math.min(n, t); };
  for (let x = 0; x <= L; x++) { const r = rad(x), cy = yc(x); for (let y = -7; y <= 9; y++) for (let z = -7; z <= 7; z++) { const dy = y - cy, d = Math.hypot(dy, z); if (d > r + 0.45 || d < r - 1.4) continue;
    let c = dy < -2.2 ? belly : body;
    if (Math.abs(Math.abs(z) - r) < 1.3 && Math.round(dy) === 2 && x > 18 && x < L - 16 && x % 2 === 0) { v.set(x, y, z, '#ffe2a0', true); continue; }   // lit cabin windows
    if (x > L - 11 && x < L - 6 && Math.round(dy) === 3 && Math.abs(z) > 1.5) c = '#14202e';                                                            // cockpit glazing
    if (x >= 30 && x <= 31 && dy > -3 && dy < 3 && Math.abs(Math.abs(z) - r) < 1.3) c = '#b8bcc4';                                                     // door outline
    v.set(x, y, z, c); } }
  // titles along both sides, above the windows
  const tw = textWidth(title); pixText(title, (x, y) => { const dy = 1 - y; for (const sd of [-1, 1]) { const xx = sd > 0 ? 36 + x : 36 + tw - 1 - x; const r = rad(xx); const zz = Math.round(Math.sqrt(Math.max(0, r * r - dy * dy))) + 0; v.set(xx, dy + Math.round(yc(xx)), sd * zz, tcol); } });
  // wings: swept, dihedral, thickness 2, winglets, flap-track fairings
  for (let z = 3; z <= 44; z++) for (const s of [-1, 1]) { const sw = (z - 3) * 0.62, ch = 24 - (z - 3) * 0.38, yy = -3 + Math.round((z - 3) * 0.09);
    for (let k = 0; k < ch; k++) { const x = Math.round(58 - sw - k); v.set(x, yy, s * z, k < 1.5 ? '#dfe2e6' : k > ch - 3 ? '#b8bcc4' : body); v.set(x, yy - 1, s * z, '#c8ccd2'); }
    if (z % 9 === 0 && z < 38) for (let k = 0; k < 4; k++) v.set(Math.round(58 - sw - ch + k), yy - 2, s * z, '#a8adb4');
    if (z === 44) for (let y = 0; y <= 5; y++) for (let k = 0; k < 4; k++) v.set(Math.round(58 - sw - 6 - k - y * 0.6), yy + y, s * (z + Math.floor(y / 3)), fin(0.5, 0.6)); }
  // engines: nacelle, fan face, pylon, exhaust cone
  for (const s of [-1, 1]) { const ez = s * 15; for (let x = 44; x <= 62; x++) for (let y = -11; y <= -3; y++) for (let w = -4; w <= 4; w++) { const d = Math.hypot(y + 7, w), rr = x > 58 ? 4.2 : 4.2 - (58 - x) * 0.06; if (d > rr + 0.4) continue;
      if (x === 62) v.set(x, y, ez + w, d < 1 ? '#c8ccd2' : d < 3.2 ? '#22242a' : '#e8eaee'); else if (d > rr - 1.2) v.set(x, y, ez + w, x > 59 ? '#d8dbe0' : x < 46 ? '#8a8e96' : body); }
    v.box(48, -3, ez, 56, -2, ez, '#c8ccd2'); for (let x = 40; x <= 43; x++) v.set(x, -7, ez, '#5a5e66'); }
  // vertical fin with the airline's tail art (both faces), rudder line
  const FH = 30, FC0 = 24, FC1 = 12; for (let y = 0; y <= FH; y++) { const vv = y / FH, ch = Math.round(lerp(FC0, FC1, vv)), x0 = Math.round(2 + vv * 16);
    for (let k = 0; k < ch; k++) { const x = x0 + k, u = k / Math.max(1, ch - 1); const c = fin(u, vv); for (const z of [-1, 0, 1]) v.set(x, Math.round(yc(Math.max(0, x)) + R0 - 1 + y), z, z === 0 ? c : (k === ch - 4 ? shadeHex(c, 0.85) : c)); } }
  // horizontal stabilisers
  for (let z = 2; z <= 18; z++) for (const s of [-1, 1]) { const sw = z * 0.6, ch = 12 - z * 0.35; for (let k = 0; k < ch; k++) v.set(Math.round(14 - sw + 6 - k), Math.round(yc(10)) + 1, s * z, k > ch - 2 ? '#b8bcc4' : body); }
  // gear (retracted later by scaling), lights
  for (const [x, z] of [[78, 0], [54, -4], [54, 4]]) { v.box(x, -10, z, x, -6, z, '#5a5e66'); v.box(x - 1, -12, z - (z ? 1 : 0), x + 1, -11, z + (z ? 1 : 0), '#141416'); }
  v.set(L - 2, -2, 0, '#ffffff', true); v.set(Math.round(58 - 41 * 0.62 - 6), -1, -44, '#ff2020', true); v.set(Math.round(58 - 41 * 0.62 - 6), -1, 44, '#20ff60', true); v.set(40, -7, 0, '#ff3020', true);
  return v; }
function shadeHex(hex, k) { const n = parseInt(hex.slice(1), 16); const f = (c) => Math.max(0, Math.min(255, Math.round(c * k))); return '#' + [f(n >> 16), f((n >> 8) & 255), f(n & 255)].map((c) => c.toString(16).padStart(2, '0')).join(''); }
// ---------- TWA Flight Center ----------
function twaV() { const v = new Vox(); const C = '#eeeae0', Cd = '#d4cfc2';
  for (let x = -46; x <= 46; x++) for (let z = -18; z <= 18; z++) { const ax = Math.abs(x) / 46; const outline = Math.abs(z) <= 18 - 6 * ax * ax; if (!outline) continue;
    const y = Math.round(13 + 13 * ax ** 1.7 + 3 * (z / 18) - 3 * (1 - ax) * (1 - Math.abs(z) / 18)); v.set(x, y, z, (Math.abs(x) % 9 === 0 || x === 0) ? Cd : C); v.set(x, y + 1, z, C); v.set(x, y - 1, z, Cd);
    if (z === Math.floor(18 - 6 * ax * ax) && y > 2) for (let yy = 1; yy < y; yy++) v.set(x, yy, z, yy % 6 === 0 || x % 5 === 0 ? '#2a3440' : (yy < 7 && hash3(x, yy, 3) > 0.35 ? '#ffcf80' : (yy + Math.abs(x)) % 11 === 0 ? '#3a5a7a' : '#16223a'), (yy % 6 !== 0 && x % 5 !== 0 && yy < 7 && hash3(x, yy, 3) > 0.35)); }
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) { const x0 = sx * 34, z0 = sz * 11; for (let y = 0; y <= 22; y++) { const w = y < 6 ? 2 : 3 + Math.floor((y - 6) / 6); for (let dx = -w; dx <= w; dx++) for (let dz = -1; dz <= 1; dz++) if (Math.abs(dx) >= w - 1 || y < 6) v.set(x0 + dx * (y < 6 ? 1 : 1), y, z0 + dz, C); } }
  for (let x = -46; x <= 46; x++) for (let z = -18; z <= 18; z++) v.set(x, 0, z, '#7a7670');
  const w = textWidth('TWA'); for (let k = 0; k < 2; k++) pixText('TWA', (x, y) => { v.box(-w + x * 2, 10 - y * 2, 19 + k, -w + x * 2 + 1, 11 - y * 2, 19 + k, k ? '#ff2a20' : '#9a1810', !!k); });
  return v; }
function towerV() { const v = new Vox(); const W = '#d8dce2', Wd = '#aab0ba';
  for (let y = 0; y <= 74; y++) for (let x = -4; x <= 4; x++) for (let z = -4; z <= 4; z++) { if (Math.abs(x) < 4 && Math.abs(z) < 4) continue; v.set(x, y, z, (y % 8 === 0 || Math.abs(x) === 4 && Math.abs(z) === 4) ? Wd : W); }
  for (let y = 75; y <= 86; y++) { const r = y < 79 ? 4 + (y - 75) * 1.5 : y < 85 ? 10 : 9; for (let x = -r; x <= r; x++) for (let z = -r; z <= r; z++) { if (Math.abs(x) < r && Math.abs(z) < r && y < 86) continue;
    v.set(x, y, z, y >= 79 && y <= 84 ? (Math.abs(x) % 3 === 0 && Math.abs(z) === r ? '#2a3a3a' : '#5affc8') : W, y >= 79 && y <= 84 && !(Math.abs(x) % 3 === 0)); } }
  v.box(-2, 87, -2, 2, 89, 2, Wd); v.box(0, 90, 0, 0, 100, 0, '#c8ccd2');
  return v; }
function skylineV() { const v = new Vox(); const B = '#3a2a52';
  for (let k = 0; k < 40; k++) { const x0 = k * 7 - 140 + Math.round(hash3(k, 1, 1) * 3), h = 6 + Math.round(hash3(k, 2, 1) ** 2 * 26), w = 4 + Math.round(hash3(k, 3, 1) * 4);
    for (let x = x0; x < x0 + w; x++) for (let y = 0; y <= h; y++) for (let z = -3; z < 0; z++) if (x === x0 || x === x0 + w - 1 || y === h) v.set(x, y, z, '#2a2042'); for (let x = x0; x < x0 + w; x++) for (let y = 0; y <= h; y++) v.set(x, y, 0, (y % 2 && hash3(x, y, 5) < 0.18) ? '#ffcf80' : B, y % 2 && hash3(x, y, 5) < 0.18); }
  for (let y = 0; y <= 50; y++) { const w = Math.max(1, Math.round(5 - y * 0.08)); for (let x = -w; x <= w; x++) v.set(20 + x, y, 1, (y % 2 && hash3(x, y, 9) < 0.2) ? '#ffe0a0' : '#34284c', y % 2 && hash3(x, y, 9) < 0.2); }   // One WTC
  v.box(20, 51, 1, 20, 62, 1, '#c8ccd8'); v.set(20, 63, 1, '#ffffff', true);
  for (let y = 0; y <= 40; y++) { const w = y > 34 ? 1 : 3; for (let x = -w; x <= w; x++) v.set(-58 + x, y, 1, (y % 2 && hash3(x, y, 11) < 0.25) ? '#ffe0a0' : '#34284c', y % 2 && hash3(x, y, 11) < 0.25); } v.box(-58, 41, 1, -58, 47, 1, '#c8ccd8');   // ESB-ish
  return v; }

export function createScene({ canvas, W, H, from = 0, to = 116, lite = false }) {
  to = Math.max(0, Math.round(Number(to) || 0)); from = 0;
  const R = rig({ canvas, W, H, lite, VW: 100, exposure: 1.1, envI: 0.35, ao: 0.4 }); const { scene } = R;
  const cnt = counter({ from, to, c0: 0.3, c1: 2.55 });
  // dusk sky
  const SK = R.canvasTex(16, 256); { const g = SK.g; const gr = g.createLinearGradient(0, 0, 0, 256); gr.addColorStop(0, '#0e1236'); gr.addColorStop(0.45, '#3a2a62'); gr.addColorStop(0.72, '#b2506a'); gr.addColorStop(0.88, '#ff9a4a'); gr.addColorStop(1, '#ffc070'); g.fillStyle = gr; g.fillRect(0, 0, 16, 256); SK.t.needsUpdate = true; }
  const sky = new THREE.Mesh(new THREE.PlaneGeometry(600, 170), new THREE.MeshBasicMaterial({ map: SK.t, toneMapped: false, depthWrite: false })); sky.position.set(0, 40, -170); scene.add(sky); R.disposables.push(sky.geometry, sky.material);
  const sun = R.glow('#ffb060', 90, 0.55); sun.position.set(-30, 4, -165);
  const skl = R.vobj(skylineV(), { scale: 0.26, shadow: false }); skl.position.set(-30, 0, -140); scene.add(skl);
  // ground: grass, runway, taxiway, apron
  const plane = (w, d, col, x, z, y = 0, rough = 0.9, met = 0) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, d), new THREE.MeshStandardMaterial({ color: col, roughness: rough, metalness: met })); m.rotation.x = -Math.PI / 2; m.position.set(x, y, z); m.receiveShadow = true; scene.add(m); R.disposables.push(m.geometry, m.material); return m; };
  plane(600, 160, '#2a3424', 0, -50, -0.02); plane(600, 14, '#2c2e34', 0, RZ, 0.01, 0.6); plane(600, 6, '#33353c', 0, -32, 0.015, 0.7); plane(600, 60, '#55575e', 0, 20, 0.02, 0.55, 0.1);
  const marks = new Vox(); for (let x = -700; x <= 700; x += 10) for (let k = 0; k < 5; k++) marks.set(x + k, 0, 0, '#e8e8e0'); for (let x = -700; x <= 700; x++) { marks.set(x, 0, -16, '#c8c8c0'); marks.set(x, 0, 16, '#c8c8c0'); } for (let x = -700; x <= 700; x += 3) marks.set(x, 0, 38, '#e8c020');
  for (let k = 0; k < 8; k++) for (let x = -112; x <= -96; x++) { marks.set(x, 0, -13 + k * 3.6, '#e8e8e0'); marks.set(x, 0, -12 + k * 3.6, '#e8e8e0'); }   // threshold piano keys
  pixText('4L', (x, y) => { for (let a = 0; a < 3; a++) for (let b = 0; b < 3; b++) marks.set(-90 + y * 3 + a, 0, 9 - x * 3 - b, '#e8e8e0'); });                  // runway designator
  for (let x = -160; x <= -118; x += 6) for (let z = -6; z <= 6; z += 2) marks.set(x, 1, z, '#ffffff', true);                                                      // approach light bars
  const mk = R.vobj(marks, { scale: 0.4, shadow: false }); mk.position.set(0, 0.03, RZ); scene.add(mk);
  const NL = lite ? 40 : 80; const edge = R.cubes(NL, 0.45, new THREE.MeshBasicMaterial({ color: '#ffffff', toneMapped: false })); R.disposables.push(edge.material); edge.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(NL * 3), 3);
  const em = new THREE.Matrix4(), ec = new THREE.Color();
  // taxiway signs (black/yellow location, yellow/black direction) and PAPI lights
  const signV = (txt, loc) => { const v = new Vox(); const w = textWidth(txt) + 4; v.box(0, 2, 0, w, 8, 2, loc ? '#111111' : '#f0c020'); pixText(txt, (x, y) => v.set(2 + x, 7 - y, 3, loc ? '#f0c020' : '#111111')); v.box(1, 0, 1, 1, 1, 1, '#5a5a5a'); v.box(w - 1, 0, 1, w - 1, 1, 1, '#5a5a5a'); return v; };
  [['4L', 1, -40], ['B', 0, -12], ['B5', 1, 14], ['4L-22R', 0, 40]].forEach(([txt, loc, x]) => { const o = R.vobj(signV(txt, loc), { scale: 0.45 }); o.position.set(x, 0, RZ + 12); scene.add(o); });
  const papi = []; for (let k = 0; k < 4; k++) { const g = R.glow(k < 2 ? '#ffffff' : '#ff3020', 2.2, 0.9); g.position.set(-30 + k * 1.6, 0.6, RZ - 9); papi.push(g); }
  // buildings
  const twa = R.vobj(twaV(), { scale: S }); twa.position.set(-27, 0, 16); scene.add(twa);
  const tower = R.vobj(towerV(), { scale: S }); tower.position.set(-40, 0, -92); scene.add(tower);
  const beacon = R.glow('#ff3020', 8, 0); beacon.position.set(-40, 100 * S + 0.6, -91);
  const cabGlow = R.glow('#5affc8', 16, 0.18); cabGlow.position.set(-40, 82 * S, -88);
  // Terminal 4 across the field: long glass concourse, jet bridges, parked heavies showing their tails
  const termV = (() => { const v = new Vox(); for (let x = -300; x <= 300; x++) for (let y = 0; y <= 16; y++) { const c = y === 16 || y === 15 ? '#b8bcc4' : y < 2 ? '#4a4c54' : (x % 6 === 0 ? '#5a5e68' : (hash3(x, y, 2) > 0.6 ? '#ffd890' : '#24304a')); v.set(x, y, 0, c, c === '#ffd890'); }
    for (let x = -300; x <= 300; x += 3) v.set(x, 17, 0, '#8a8e98'); for (let x = -280; x <= 280; x += 70) { v.box(x, 6, 1, x + 2, 9, 26, '#9aa0a8'); v.box(x - 1, 0, 24, x + 3, 5, 24, '#5a5e66'); } return v; })();
  const term = R.vobj(termV, { scale: 0.4, shadow: false }); term.position.set(0, 0, -112); scene.add(term);
  const parkG = AIR.map((a) => R.geoOf(jetV(a), { scale: 0.19 }));
  for (let k = 0; k < 8; k++) { const o = R.objOf(parkG[(k * 3 + 1) % AIR.length], false); o.rotation.y = Math.PI / 2; o.position.set(-112 + k * 28, 2.6, -98 + 14); scene.add(o); }
  const tw = R.cubes(lite ? 30 : 70, 0.35, new THREE.MeshBasicMaterial({ color: '#4a7aff', toneMapped: false })); R.disposables.push(tw.material); { const m = new THREE.Matrix4(); for (let i = 0; i < tw.count; i++) { m.makeTranslation(-140 + (i >> 1) * (280 / (tw.count / 2)), 0.2, -32 + (i % 2 ? -3.2 : 3.2)); tw.setMatrixAt(i, m); } tw.instanceMatrix.needsUpdate = true; }
  // routes: every tick a glowing arc leaves JFK for a new city over the horizon
  const NARC = to === 0 ? 0 : Math.max(1, Math.min(lite ? 24 : 44, to)); const abt = cnt.beats(NARC); const APTS = 44;
  const arcs = R.particles(NARC * APTS, '#8fe8ff', 0.9, 1, scene); const ends = R.particles(NARC, '#ffe070', 2.6, 1, scene); const heads = R.particles(NARC, '#ffffff', 1.4, 1, scene);
  const arcDef = Array.from({ length: NARC }, (_, i) => { const side = hash3(i, 1, 5); const tx = lerp(-120, 120, (i * 0.618 + side * 0.3) % 1), ty = 3 + hash3(i, 2, 5) * 14, tz = -150; return { o: new THREE.Vector3(6, 4, RZ - 12), c: new THREE.Vector3(tx * 0.5, 34 + hash3(i, 3, 5) * 14, (RZ + tz) / 2), e: new THREE.Vector3(tx, ty, tz), t: abt[i] }; });
  const bez = (a, i, u, out) => { const k = 1 - u; out.set(k * k * a.o.x + 2 * k * u * a.c.x + u * u * a.e.x, k * k * a.o.y + 2 * k * u * a.c.y + u * u * a.e.y, k * k * a.o.z + 2 * k * u * a.c.z + u * u * a.e.z); return out; };
  const av = new THREE.Vector3();
  // departures board (split-flap), foreground right
  const BC = R.canvasTex(512, 300); const board = new THREE.Mesh(new THREE.PlaneGeometry(34, 20), new THREE.MeshBasicMaterial({ map: BC.t, toneMapped: false })); board.position.set(18, 10.5, 36); scene.add(board); R.disposables.push(board.geometry, board.material);
  const frameV = (() => { const v = new Vox(); for (let x = -1; x <= 76; x++) for (let y = -1; y <= 44; y++) if (x < 0 || x > 75 || y < 0 || y > 43) v.set(x, y, 0, '#2a2c32'); v.box(10, -24, 0, 12, -2, 0, '#3a3c44'); v.box(63, -24, 0, 65, -2, 0, '#3a3c44'); return v; })();
  const bf = R.vobj(frameV, { scale: 0.4 }); bf.scale.setScalar(34 / 30); bf.position.set(18 - 17.25, 10.5 - 10.05, 35.9); scene.add(bf);
  const boardGlow = R.glow('#ffd070', 40, 0.12); boardGlow.position.set(18, 10.5, 37);
  const order = Array.from({ length: CITIES.length }, (_, i) => i).sort((a, b) => hash3(a, 3, 3) - hash3(b, 3, 3));
  const drawBoard = (n, flip, done, tt) => { const g = BC.g; g.fillStyle = '#0b0c10'; g.fillRect(0, 0, 512, 300); g.textBaseline = 'middle';
    g.fillStyle = '#ffd040'; g.font = 'bold 40px Arial, sans-serif'; g.fillText('DEPARTURES', 14, 32); g.fillStyle = '#ffd040'; g.beginPath(); g.moveTo(470, 18); g.lineTo(500, 32); g.lineTo(470, 46); g.lineTo(478, 32); g.closePath(); g.fill();
    for (let r = 0; r < 4; r++) { const y = 92 + r * 58; const idx = n - r; g.fillStyle = '#17191f'; for (let c = 0; c < 11; c++) g.fillRect(10 + c * 30, y - 24, 28, 48); g.fillRect(352, y - 24, 150, 48);
      if (idx < 1) continue; const city = CITIES[order[(idx - 1) % order.length]].slice(0, 11);
      g.font = 'bold 36px "Courier New", monospace'; g.textAlign = 'center';
      for (let c = 0; c < city.length; c++) { const mid = r === 0 && flip > 0 && hash3(c, n, 1) < flip; if (mid) { g.fillStyle = '#2a2d36'; g.fillRect(11 + c * 30, y - 22, 26, 22); g.fillStyle = '#0b0c10'; g.fillRect(10 + c * 30, y - 1, 28, 3); continue; } g.fillStyle = '#f4f4f0'; g.fillText(city[c], 24 + c * 30, y + 2); }
      const st = done || r > 0 ? 'DEPARTED' : 'BOARDING'; g.font = 'bold 26px Arial'; g.fillStyle = st === 'BOARDING' ? (Math.floor(tt * 4) % 2 ? '#4aff7a' : '#2a9a4a') : '#ff9a40'; g.fillText(st, 427, y + 2); g.textAlign = 'left';
      g.fillStyle = 'rgba(0,0,0,0.6)'; g.fillRect(10, y, 492, 2); }
    if (done) { g.fillStyle = '#0b0c10'; g.fillRect(0, 50, 512, 250); g.fillStyle = '#4aff7a'; g.font = 'bold 50px Arial'; g.textAlign = 'center'; g.fillText('ALL FLIGHTS', 256, 140); g.fillText('DEPARTED', 256, 200); g.textAlign = 'left';
      g.fillStyle = '#2a9a4a'; g.fillRect(60, 240, 392, 6); }
    BC.t.needsUpdate = true; };
  // jets
  const NPL = to === 0 ? 0 : Math.max(1, Math.min(lite ? 6 : 9, to)); const jets = [];
  for (let i = 0; i < NPL; i++) { const a = AIR[i % AIR.length]; const o = R.vobj(jetV(a), { scale: PS }); const piv = new THREE.Group(); piv.add(o); o.position.set(-58 * PS, 12 * PS, 0); scene.add(piv); piv.visible = false;
    const tl = NPL === 1 ? cnt.c1 : lerp(cnt.c0 + 0.35, cnt.c1, i / (NPL - 1)); jets.push({ piv, tl, lane: i % 2 }); }
  const NT = lite ? 60 : 140; const trail = R.particles(NT, '#ffffff', 0.9, 0.55, scene); const tp = trail.geometry.attributes.position;
  // lights
  scene.add(new THREE.HemisphereLight('#a8a0d8', '#2a2a30', 0.7));
  const key = R.keyLight('#ffc090', 1.4, [-80, 40, 40], 70); const fill = new THREE.DirectionalLight('#8090ff', 0.35); fill.position.set(60, 40, 80); scene.add(fill);
  const twaL = new THREE.PointLight('#ffc070', 220, 50, 1.4); twaL.position.set(-27, 6, 28); scene.add(twaL);
  const dir = new THREE.Vector3(0, 0.31, 1).normalize();
  const jetAt = (j, t, out) => { const s = t - j.tl; // s < 0: on the runway rolling; s > 0: airborne
    const zRun = RZ; let x, y, z, pitch, sc;
    if (s < 0) { const r = clamp01(1 + s / 0.7); x = lerp(-95, 0, r * r); y = 0; z = zRun; pitch = 0; sc = 1; }
    else { x = s * 70; y = s * s * 40 + s * 14; z = zRun - s * 30; pitch = Math.min(0.32, s * 1.3); sc = 1 / (1 + s * 0.9); }
    out.x = x; out.y = y; out.z = z; out.pitch = pitch; out.sc = sc; return s; };
  const jp = {}; let lastB = '';
  function update(t) {
    const cf = cnt.cntAt(t), count = Math.min(to, Math.max(0, Math.round(cf))); const ts = t - cnt.c1;
    R.look(lerp(-4, 4, smooth(seg(t, 0, D))), 31, 0, 1.3 + 0.05 * smooth(seg(t, 0, D)) + 0.02 * pulse(ts, 7), dir);
    // jets
    let ti = 0; jets.forEach((j, i) => { const s = jetAt(j, t, jp); const vis = s > -0.72 && s < 1.6; j.piv.visible = vis; if (!vis) return;
      j.piv.position.set(jp.x, jp.y, jp.z); j.piv.rotation.set(0, -0.42, jp.pitch, 'YZX'); j.piv.scale.setScalar(jp.sc);
      if (s > 0) for (let k = 0; k < 14 && ti < NT; k++, ti++) { const s2 = s - k * 0.035; if (s2 < 0) { tp.setXYZ(ti, 0, -999, 0); continue; } jetAt(j, j.tl + s2, jp); const sc = jp.sc; tp.setXYZ(ti, jp.x - 58 * PS * sc, jp.y + 2 * sc + 0.4 * Math.sin(k + i), jp.z); } });
    for (; ti < NT; ti++) tp.setXYZ(ti, 0, -999, 0); tp.needsUpdate = true;
    { const ap = arcs.geometry.attributes.position, ep = ends.geometry.attributes.position, hp = heads.geometry.attributes.position;
      arcDef.forEach((a, i) => { const pr = clamp01((t - a.t + 0.32) / 0.32); for (let k = 0; k < APTS; k++) { const u = k / (APTS - 1); if (u > pr || pr === 0 || u < 0.1) ap.setXYZ(i * APTS + k, 0, -999, 0); else { bez(a, i, u, av); ap.setXYZ(i * APTS + k, av.x, av.y, av.z); } }
        if (pr > 0 && pr < 1) { bez(a, i, pr, av); hp.setXYZ(i, av.x, av.y, av.z); } else hp.setXYZ(i, 0, -999, 0);
        if (pr >= 1) { const b = 1 + 0.6 * pulse(t - a.t, 8); ep.setXYZ(i, a.e.x, a.e.y + 0 * b, a.e.z); } else ep.setXYZ(i, 0, -999, 0); });
      ap.needsUpdate = true; ep.needsUpdate = true; hp.needsUpdate = true; arcs.material.opacity = 0.75 + (ts > 0 ? 0.45 * Math.exp(-3 * ts) : 0); ends.material.opacity = 0.75 + 0.25 * Math.sin(t * 9); }
    // runway edge lights + rabbit chase
    for (let i = 0; i < NL; i++) { const side = i % 2, k = Math.floor(i / 2); const x = -100 + k * (200 / (NL / 2)); em.makeTranslation(x, 0.25, RZ + (side ? -6.6 : 6.6)); edge.setMatrixAt(i, em);
      const ch = ((t * 3.2 - k / (NL / 2) * 1.0) % 1 + 1) % 1; const b = side ? 1 : 1; const rab = Math.exp(-Math.pow(ch * 18, 2)) * (t < cnt.c1 + 0.3 ? 1 : 0);
      ec.setRGB(1.0 * b + 2 * rab, (0.82 + 2 * rab) * b, (0.5 + 2 * rab) * b); edge.instanceColor.setXYZ(i, ec.r, ec.g, ec.b); }
    edge.instanceMatrix.needsUpdate = true; edge.instanceColor.needsUpdate = true;
    beacon.material.opacity = (Math.floor(t * 3) % 2 ? 0.9 : 0.15) + (ts > 0 ? 0.6 * Math.exp(-4 * ts) : 0); beacon.scale.setScalar(1 + (ts > 0 ? 2 * Math.exp(-4 * ts) : 0));
    // board
    const done = count >= to && to > 0; const sinceTick = (() => { if (count < 1) return 9; const tc = cnt.tAt(count); return t - tc; })(); const flip = done ? 0 : clamp01(1 - sinceTick / 0.12);
    const bk = count + '|' + Math.round(flip * 6) + '|' + done + '|' + Math.floor(t * 4); if (bk !== lastB) { lastB = bk; drawBoard(count, flip, done, t); }
    boardGlow.material.opacity = 0.12 + 0.25 * pulse(sinceTick, 10) + (ts > 0 ? 0.4 * Math.exp(-3 * ts) : 0);
    return { count, settle: ts > 0 ? Math.exp(-6 * ts) * Math.sin(ts * 14) : 0, fadeIn: seg(t, 0, 0.2), fadeOut: seg(t, OUT0, D) };
  }
  jets.forEach((j) => { j.piv.visible = true; }); try { R.renderer.compile(scene, R.cam); } catch {}
  update(0);
  return { D, update, render: R.render, degrade: R.degrade, dispose: R.dispose };
}

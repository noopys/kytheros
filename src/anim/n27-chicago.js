// Nov 27 (Kytheros Day 18) Q2: murders reported in Chicago in 2025.
// Tasteful, striking: a winter night on the Chicago Riverwalk. The skyline across the river (Willis Tower with its twin
// masts, the X-braced Hancock, Trump Tower, Marina City's corncobs, the floodlit Wrigley Building clock) glows over the dark
// water; an L train rattles over the green trestle and a CPD squad's light bar pulses on the far bank. In the foreground a
// vigil along the ledge: glass-jar candles, roses, a hand-lettered PEACE IN CHI sign. Every tick one more candle is lit
// (flame pops, warm light spreads along the ledge) while snow falls and the Chicago flag waves; on the guess every flame
// flares together and the camera rises to the skyline. Count UP from 0 to the guess. No people, no weapons. Never the answer.
import * as THREE from 'three';
import { Vox, hash3 } from './voxel.js';
import { rig, counter, seg, smooth, clamp01, pulse, lerp, easeOutCubic } from './n27-rig.js';
import { pixText, textWidth } from './n27-font.js';

export const UNIT = 'MURDERS';
const D = 3.4, OUT0 = 3.08, MAXN = 2000, S = 0.5, CS = 0.55;

// ---------- skyline (S = 0.5) ----------
function win(v, x, y, z, base, seed, lit = 0.28) { const r = hash3(x, y + seed, z); v.set(x, y, z, r < lit ? (r < lit * 0.25 ? '#ffe9b0' : '#f6c870') : base, r < lit); }
function willis() { const v = new Vox(); const B = '#16171c', M = '#24262d';
  const tubes = []; for (let i = 0; i < 3; i++) for (let j = 0; j < 3; j++) tubes.push([i, j]);
  const h = { '0,0': 84, '1,0': 84, '0,1': 70, '1,1': 70, '2,1': 70, '2,0': 56, '0,2': 56, '1,2': 66, '2,2': 40 };
  for (const [i, j] of tubes) { const H = h[i + ',' + j]; for (let x = i * 6; x < i * 6 + 6; x++) for (let z = j * 6; z < j * 6 + 6; z++) for (let y = 0; y <= H; y++) {
    const face = x === 0 || x === 17 || z === 17 || z === 0 || y === H; if (!face) continue; if (y === H) { v.set(x, y, z, '#2c2e36'); continue; }
    if (x % 2 === 0 && z % 2 === 0) { v.set(x, y, z, M); continue; } if (y % 2 === 0) { v.set(x, y, z, B); continue; } win(v, x, y, z, B, 3, 0.22); } }
  for (const x of [2, 8]) { v.box(x, 85, 2, x, 104, 2, '#e8e8ea'); v.box(x - 1, 85, 1, x + 1, 87, 3, '#c8c8cc'); v.set(x, 105, 2, '#ff3020', true); v.set(x, 95, 2, '#ff3020', true); }
  return v; }
function hancock() { const v = new Vox(); const B = '#141518', X = '#5a5e68';
  for (let y = 0; y <= 76; y++) { const k = y / 76, hw = Math.round(lerp(8, 5, k)), hd = Math.round(lerp(5, 3, k));
    for (let x = -hw; x <= hw; x++) for (let z = -hd; z <= hd; z++) { if (Math.abs(x) < hw && Math.abs(z) < hd && y < 76) continue;
      const seg = Math.floor(y / 19), ly = y - seg * 19; const xb = Math.abs(Math.abs(x) - Math.round(lerp(0, hw, ly / 19))) <= 0 || Math.abs(Math.abs(x) - Math.round(lerp(hw, 0, ly / 19))) <= 0;
      if (z === hd && (xb || ly === 0 || Math.abs(x) === hw)) { v.set(x, y, z, X); continue; } if (y === 76) { v.set(x, y, z, '#222'); continue; }
      if (y % 2) win(v, x, y, z, B, 7, 0.24); else v.set(x, y, z, B); } }
  for (const x of [-2, 2]) { v.box(x, 77, 0, x, 98, 0, '#d8d8dc'); v.set(x, 99, 0, '#ff3020', true); }
  return v; }
function trump() { const v = new Vox(); const G = '#7e93a8', G2 = '#9fb2c4';
  const tiers = [[0, 46, 9, 5], [47, 66, 7, 4], [67, 78, 5, 3]];
  for (const [y0, y1, hw, hd] of tiers) for (let y = y0; y <= y1; y++) for (let x = -hw; x <= hw; x++) for (let z = -hd; z <= hd; z++) { if (Math.abs(x) < hw && Math.abs(z) < hd && y < y1) continue;
    if (y === y1) { v.set(x, y, z, '#c8d0d8'); continue; } if (Math.abs(x) % 3 === 0) { v.set(x, y, z, G2); continue; } win(v, x, y, z, G, 11, 0.18); }
  v.box(0, 79, 0, 0, 96, 0, '#c8ccd2'); v.set(0, 97, 0, '#ffffff', true);
  return v; }
function marina() { const v = new Vox(); // one corncob: radius 6, 52 tall, scalloped balcony rings, open spiral parking at the bottom
  for (let y = 0; y <= 52; y++) for (let x = -7; x <= 7; x++) for (let z = -7; z <= 7; z++) { const a = Math.atan2(z, x), r = Math.hypot(x, z); const petal = 5.4 + 1.2 * Math.abs(Math.cos(a * 8)); const core = r <= 2.5;
    if (y < 18) { if (core || (r <= 6 && r > 5 && y % 3 === 0)) v.set(x, y, z, y % 3 === 0 ? '#d8d4cc' : '#b8b4ac'); continue; }
    if (r > petal || r < petal - 1.2) continue; if (y % 2 === 0) v.set(x, y, z, '#e8e4dc'); else win(v, x, y, z, '#2a2c34', 13, 0.3); }
  v.box(-5, 53, -5, 5, 53, 5, '#c8c4bc'); return v; }
function wrigley() { const v = new Vox(); const W = '#f2efe6', Wd = '#d8d2c4';
  for (let y = 0; y <= 38; y++) for (let x = -10; x <= 10; x++) for (let z = -5; z <= 5; z++) { if (Math.abs(x) < 10 && Math.abs(z) < 5 && y < 38) continue; v.set(x, y, z, x % 2 === 0 || y % 3 === 0 ? W : (hash3(x, y, 1) < 0.3 ? '#ffe2a0' : Wd), x % 2 !== 0 && y % 3 !== 0 && hash3(x, y, 1) < 0.3); }
  for (let y = 39; y <= 60; y++) { const hw = y > 54 ? 2 : 4; for (let x = -hw; x <= hw; x++) for (let z = -hw; z <= hw; z++) if (Math.abs(x) === hw || Math.abs(z) === hw) v.set(x, y, z, y % 4 === 0 ? Wd : W); }
  for (let x = -2; x <= 2; x++) for (let y = 46; y <= 50; y++) if (Math.hypot(x, y - 48) <= 2.4) v.set(x, y, 5, Math.hypot(x, y - 48) < 1 ? '#3a3020' : '#fff6d0', true);
  v.box(0, 61, 0, 0, 66, 0, '#d8d2c4'); return v; }
function tower(w, d, h, seed, tone) { const v = new Vox(); const base = tone; for (let y = 0; y <= h; y++) for (let x = 0; x < w; x++) for (let z = 0; z < d; z++) { if (x > 0 && x < w - 1 && z < d - 1 && y < h) continue; if (y === h && z < d - 3) continue;
  if (y === h) { v.set(x, y, z, '#24262c'); continue; } if (y % 2 === 0 || x % 3 === 0) v.set(x, y, z, base); else win(v, x, y, z, base, seed, 0.26); }
  if (hash3(seed, 1, 1) > 0.6) v.set(Math.floor(w / 2), h + 1, Math.floor(d / 2), '#ff3020', true); return v; }

// ---------- far bank, river furniture, L ----------
function trestleV(len) { const v = new Vox(); const G = '#2f5a3a', Gd = '#1f4028';
  for (let x = 0; x < len; x++) { v.set(x, 26, 0, G); v.set(x, 26, 8, G); v.set(x, 27, 0, Gd); v.set(x, 27, 8, Gd); for (let z = 1; z <= 7; z++) if (x % 2 === 0) v.set(x, 26, z, '#3a3228'); v.set(x, 27, 2, '#8a8e96'); v.set(x, 27, 6, '#8a8e96'); }
  for (let x = 0; x < len; x += 18) for (const z of [0, 8]) { v.box(x, 0, z, x + 1, 25, z, G); for (let y = 2; y < 24; y += 6) v.line([x, y, z], [x + 8 > len - 1 ? len - 1 : x + 8, y + 5, z], Gd); }
  for (let x = 0; x < len; x += 3) { v.set(x, 25, 0, Gd); v.set(x, 25, 8, Gd); }
  return v; }
function trainCar(i) { const v = new Vox(); const SV = '#b8bec8', SVd = '#8a909a';
  v.box(0, 0, 0, 29, 9, 7, SV); for (let x = 1; x < 29; x++) { v.set(x, 0, 7, SVd); v.set(x, 3, 7, x % 2 ? '#1a50a0' : '#c8202c'); }
  for (let x = 2; x <= 27; x++) for (let y = 5; y <= 7; y++) if (x % 4 !== 1) { v.set(x, y, 7, '#fff0c0', true); v.set(x, y, 0, '#fff0c0', true); }
  for (const x of [8, 20]) v.box(x, 1, 7, x + 2, 7, 7, '#5a606a');
  if (i === 0) { v.set(29, 7, 2, '#ffffff', true); v.set(29, 7, 5, '#ffffff', true); v.box(29, 8, 3, 29, 9, 4, '#e04020', true); }
  for (const x of [3, 26]) { v.box(x - 1, -2, 1, x + 1, -1, 2, '#1a1a1e'); v.box(x - 1, -2, 5, x + 1, -1, 6, '#1a1a1e'); }
  return v; }
function squadV() { const v = new Vox(); const W = '#f2f3f5', BL = '#1a3a8a';
  v.box(0, 1, 0, 17, 4, 7, W); v.box(3, 5, 0, 13, 7, 7, W); for (let x = 4; x <= 12; x++) { v.set(x, 6, 0, '#1a2434'); v.set(x, 6, 7, '#1a2434'); } v.box(13, 5, 1, 13, 6, 6, '#1a2434');
  for (let x = 0; x <= 17; x++) for (const z of [0, 7]) { v.set(x, 3, z, (x + (z ? 1 : 0)) % 2 ? BL : W); v.set(x, 2, z, (x + 1) % 2 ? BL : W); }
  for (const x of [3, 14]) for (const z of [-1, 8]) { v.box(x - 1, 0, z, x + 1, 2, z, '#121214'); v.set(x, 1, z, '#c8ccd2'); }
  v.set(17, 3, 1, '#fff4c8', true); v.set(17, 3, 6, '#fff4c8', true); v.set(0, 3, 1, '#ff2a1a', true); v.set(0, 3, 6, '#ff2a1a', true);
  v.box(6, 8, 1, 8, 8, 6, '#2a2a30'); return v; }
function bankV() { const v = new Vox(); for (let x = -140; x <= 140; x++) { for (let z = 0; z <= 16; z++) v.set(x, 7, z, z < 3 ? '#5a5650' : (x + z) % 7 === 0 ? '#3a3c42' : '#2e3036'); for (let y = 0; y <= 6; y++) v.set(x, y, 0, y === 6 ? '#6a665e' : '#4a4640'); }
  for (let x = -140; x <= 140; x += 14) { v.box(x, 8, 1, x, 16, 1, '#1a1a1e'); v.set(x, 17, 1, '#ffd890', true); v.set(x + 1, 17, 1, '#2a2a2e'); }
  return v; }
// ---------- vigil (CS scale) ----------
function ledgeV() { const v = new Vox(); for (let x = -84; x <= 84; x++) for (let z = -2; z <= 20; z++) for (let y = 0; y <= 5; y++) { if (y < 5 && z < 20) continue; v.set(x, y, z, (hash3(x >> 2, y, z >> 2) > 0.5 ? '#8a847a' : '#7a756c')); }
  for (let x = -84; x <= 84; x++) { v.set(x, 6, -2, '#1a1a1e'); if (x % 12 === 0) v.box(x, 6, -2, x, 18, -2, '#1a1a1e'); v.set(x, 18, -2, '#24242a'); v.set(x, 12, -2, '#24242a'); }
  
  return v; }
function candleV(h, glass, wax) { const v = new Vox(); for (let y = 0; y <= h; y++) for (let x = -2; x <= 2; x++) for (let z = -2; z <= 2; z++) { const edge = Math.abs(x) === 2 || Math.abs(z) === 2; if (edge && Math.abs(x) === 2 && Math.abs(z) === 2) continue;
  if (edge) v.set(x, y, z, y === h ? '#e8eef4' : glass); else if (y < h - 1) v.set(x, y, z, wax); }
  v.set(0, h - 1, 0, '#2a2420'); return v; }
function roseV(seed) { const v = new Vox(); const cols = ['#c8102e', '#e8e4e0', '#d83a5a', '#b80c22']; for (let k = 0; k < 5; k++) { const x = Math.round((hash3(seed, k, 1) - 0.5) * 5), z = Math.round((hash3(seed, k, 2) - 0.5) * 3), h = 6 + Math.round(hash3(seed, k, 3) * 4);
  v.line([0, 0, 0], [x, h, z], '#2a6a2a'); const c = cols[Math.floor(hash3(seed, k, 4) * 4)]; v.box(x - 1, h, z - 1, x + 1, h + 1, z + 1, c); v.set(x, h + 2, z, c); v.set(x - 1, h - 1, z, '#3a8a3a'); }
  for (let x = -3; x <= 3; x++) for (let y = 0; y <= 5; y++) if (Math.abs(x) >= 3 - y * 0.4) v.set(x, y, 2, '#e8eef8'); return v; }
function signV() { const v = new Vox(); v.box(0, 0, 0, 30, 15, 0, '#b8925e'); for (let x = 0; x <= 30; x++) { v.set(x, 0, 1, '#a07c4c'); v.set(x, 15, 1, '#a07c4c'); }
  const put = (t, y0, col) => { const w = textWidth(t); pixText(t, (x, y) => v.set(15 - Math.round(w / 2) + x, y0 - y, 1, col)); };
  put('PEACE', 13, '#1a1a1e'); put('IN CHI', 6, '#c8102e'); for (const [x, y] of [[4, 4], [26, 4]]) { v.set(x, y, 1, '#c8102e'); v.set(x - 1, y + 1, 1, '#c8102e'); v.set(x + 1, y + 1, 1, '#c8102e'); } return v; }

export function createScene({ canvas, W, H, from = 0, to = 416, lite = false }) {
  to = Math.max(0, Math.round(Number(to) || 0)); from = 0;
  const R = rig({ canvas, W, H, lite, VW: 90, exposure: 1.12, envI: 0.18, ao: 0.4 }); const { scene } = R;
  const cnt = counter({ from, to, c0: 0.3, c1: 2.35 });
  const NC = to === 0 ? 0 : Math.max(1, Math.min(lite ? 24 : 34, to)); const bt = cnt.beats(NC);
  // skyline
  const sky = new THREE.Group(); scene.add(sky); sky.position.set(0, -13, -62);
  const add = (vx, x, z, mat) => { const o = R.vobj(vx, { scale: S, shadow: false, mat }); o.position.set(x, 6.5, z); sky.add(o); return o; };
  for (let k = 0; k < 20; k++) { const x = -82 + k * 8.6 + hash3(k, 2, 2) * 3; if (Math.abs(x + 4) < 7 || Math.abs(x + 30) < 6 || Math.abs(x - 16) < 6) continue; const h = 30 + Math.round(hash3(k, 3, 3) * 46), w = 10 + Math.round(hash3(k, 4, 4) * 8);
    const o = add(tower(w, 10, h, k, ['#2a2d36', '#3a3e48', '#4a4436', '#30343e', '#5a5e66'][k % 5]), x, -14 - hash3(k, 5, 5) * 14); o.rotation.y = (hash3(k, 6, 6) - 0.5) * 0.6; }
  // a hazier far layer behind for depth (River North / Loop / South Loop), plus red aviation beacons
  for (let k = 0; k < (lite ? 8 : 16); k++) { const x = -90 + k * 12 + hash3(k, 2, 12) * 5; const h = 24 + Math.round(hash3(k, 3, 12) * 40), w = 12 + Math.round(hash3(k, 4, 12) * 8);
    const o = add(tower(w, 12, h, k + 40, ['#1e2230', '#252a38', '#2a2a34'][k % 3]), x, -42 - hash3(k, 5, 12) * 10); o.rotation.y = (hash3(k, 6, 12) - 0.5) * 0.5;
    if (k % 3 === 0) { const b = R.glow('#ff3020', 2.4, 0.8, sky); b.position.set(x + w * S / 2, 6.5 + h * S + 0.8, -42); } }
  add(willis(), -4, -16); add(hancock(), -30, -12); add(trump(), 16, 2); add(marina(), 30, 6); add(marina(), 37, 8); add(wrigley(), -16, 6);
  // far bank + river
  const bank = R.vobj(bankV(), { scale: S, shadow: false }); bank.position.set(0, -0.5, -48); scene.add(bank);
  const river = new THREE.Mesh(new THREE.PlaneGeometry(300, 50), new THREE.MeshStandardMaterial({ color: '#0a1424', roughness: 0.15, metalness: 0.6 })); river.rotation.x = -Math.PI / 2; river.position.set(0, 0.2, -24); scene.add(river); R.disposables.push(river.geometry, river.material);
  const refl = []; for (let k = 0; k < (lite ? 14 : 30); k++) { const g = R.glow(hash3(k, 1, 7) > 0.7 ? '#ff9a50' : '#ffd890', 3, 0.35); g.scale.set(0.5, 6 + hash3(k, 2, 7) * 6, 1); g.position.set(-80 + k * 5.5 + hash3(k, 3, 7) * 3, 1.2, -30 - hash3(k, 4, 7) * 10); refl.push(g); }
  // L train on the trestle along the far bank
  const tr = R.vobj(trestleV(560), { scale: S }); tr.position.set(-140, 0, -40); scene.add(tr);
  const train = new THREE.Group(); scene.add(train); for (let i = 0; i < 4; i++) { const c = R.vobj(trainCar(i), { scale: S }); c.position.set(-i * 15.5, 0, 0); train.add(c); } train.position.set(-90, 27.5 * S + 1.0, -39.5);
  const trainGlow = R.glow('#fff0c0', 16, 0.25, train); trainGlow.position.set(-20, 3, 4);
  // squad car on the bank road with its light bar
  // Chicago flag (canvas, waving)
  const FC = R.canvasTex(480, 320); FC.g.scale(2, 2); { const g = FC.g; g.fillStyle = '#ffffff'; g.fillRect(0, 0, 240, 160); g.fillStyle = '#41b6e6'; g.fillRect(0, 22, 240, 26); g.fillRect(0, 112, 240, 26); g.fillStyle = '#e4002b';
    for (let k = 0; k < 4; k++) { const cx = 42 + k * 52, cy = 80, r = 18, ri = 7.5; g.beginPath(); for (let j = 0; j < 12; j++) { const a = -Math.PI / 2 + j * Math.PI / 6, rr = j % 2 ? ri : r; g.lineTo(cx + rr * Math.cos(a), cy + rr * Math.sin(a)); } g.closePath(); g.fill(); } FC.t.needsUpdate = true; }
  const flagG = new THREE.PlaneGeometry(15, 10, 24, 8); const flag = new THREE.Mesh(flagG, new THREE.MeshStandardMaterial({ map: FC.t, roughness: 0.8, side: THREE.DoubleSide, emissive: '#ffffff', emissiveMap: FC.t, emissiveIntensity: 0.18 })); R.disposables.push(flagG, flag.material);
  const fpos = flagG.attributes.position.array.slice(); const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.45, 0.55, 34, 10), new THREE.MeshStandardMaterial({ color: '#c8ccd2', metalness: 0.8, roughness: 0.3 })); R.disposables.push(pole.geometry, pole.material);
  pole.position.set(-31, 17, -4); scene.add(pole); const fin = new THREE.Mesh(new THREE.SphereGeometry(0.9, 12, 8), new THREE.MeshStandardMaterial({ color: '#d8b040', metalness: 0.9, roughness: 0.3 })); R.disposables.push(fin.geometry, fin.material); fin.position.set(-31, 34.4, -4); scene.add(fin); flag.position.set(-31 + 7.6, 28.5, -4); scene.add(flag);
  // riverwalk ledge + vigil
  const ledge = R.vobj(ledgeV(), { scale: CS }); ledge.position.set(0, 0, 0); scene.add(ledge);
  const TOPL = 6 * CS;
  const pave = new THREE.Mesh(new THREE.PlaneGeometry(300, 80), new THREE.MeshStandardMaterial({ color: '#34343a', roughness: 0.95, metalness: 0 })); pave.rotation.x = -Math.PI / 2; pave.position.set(0, 0.02, 50); scene.add(pave); R.disposables.push(pave.geometry, pave.material);
  const snowBank = R.particles(lite ? 40 : 90, '#dfe8f4', 0.9, 0.5, scene); { const a = snowBank.geometry.attributes.position; for (let i = 0; i < a.count; i++) a.setXYZ(i, -70 + hash3(i, 1, 4) * 140, 0.3, 12 + hash3(i, 2, 4) * 40); a.needsUpdate = true; }
  const lampV = (() => { const v = new Vox(); v.box(0, 0, 0, 1, 36, 1, '#1a1a1e'); v.box(-1, 0, -1, 2, 2, 2, '#24242a'); for (const s of [-1, 1]) { v.line([0, 34, 0], [s * 5, 36, 0], '#1a1a1e'); v.box(s * 5 - 1, 32, -1, s * 5 + 1, 35, 1, '#ffe8b0', true); v.box(s * 5 - 1, 36, -1, s * 5 + 1, 36, 1, '#1a1a1e'); } return v; })();
  for (const x of [-40, 40]) { const lp = R.vobj(lampV, { scale: CS }); lp.position.set(x, 0, 12); scene.add(lp); const lg = R.glow('#ffd890', 12, 0.35); lg.position.set(x, 18.5, 13); }
  const candles = []; const xs = (i) => lerp(-24, 24, NC > 1 ? i / (NC - 1) : 0.5);
  for (let i = 0; i < NC; i++) { const h = 6 + Math.round(hash3(i, 1, 3) * 6), glass = ['#c83a3a', '#e8e2d0', '#d8a040', '#c8d0d8', '#7a3ac0'][Math.floor(hash3(i, 2, 3) * 5)];
    const o = R.vobj(candleV(h, glass, '#f4ead8'), { scale: CS }); const x = xs(i) + (hash3(i, 3, 3) - 0.5) * 0.6, z = 2.6 + (i % 2) * 3.4 + hash3(i, 4, 3) * 0.8; o.position.set(x, TOPL, z); scene.add(o);
    const fl = R.glow('#ffb040', 4.2, 0); fl.position.set(x, TOPL + h * CS + 0.5, z + 0.3); const core = R.glow('#fff4c0', 1.4, 0); core.position.copy(fl.position); const jar = R.glow(glass === '#e8e2d0' || glass === '#c8d0d8' ? '#ffc060' : glass, 5.5, 0); jar.position.set(x, TOPL + h * CS * 0.5, z + 1.6);
    candles.push({ fl, core, jar, t: bt[i], ph: hash3(i, 5, 3) * 10 }); }
  for (let k = 0; k < (lite ? 6 : 12); k++) { const r = R.vobj(roseV(k), { scale: CS * 1.1 }); r.position.set(-28 + k * 5 + hash3(k, 1, 9) * 2, TOPL, 0.8 + hash3(k, 2, 9) * 0.6); r.rotation.y = (hash3(k, 3, 9) - 0.5) * 0.6; scene.add(r); }
  const sign = R.vobj(signV(), { scale: CS }); sign.position.set(-8.25, TOPL + 6.0, -0.6); sign.rotation.x = -0.12; const easel = R.vobj((() => { const v = new Vox(); v.box(2, 0, 0, 2, 11, 0, '#6a4a2a'); v.box(28, 0, 0, 28, 11, 0, '#6a4a2a'); return v; })(), { scale: CS }); easel.position.set(-7.7, TOPL, -0.7); scene.add(easel); scene.add(sign);
  // on the guess: a column of warm light rises from the vigil into the night
  const BC = R.canvasTex(32, 256); { const g = BC.g; const gr = g.createLinearGradient(0, 256, 0, 0); gr.addColorStop(0, 'rgba(255,220,150,1)'); gr.addColorStop(0.6, 'rgba(255,200,120,0.45)'); gr.addColorStop(1, 'rgba(255,190,110,0)'); g.fillStyle = gr; g.fillRect(0, 0, 32, 256);
    const gx = g.createLinearGradient(0, 0, 32, 0); gx.addColorStop(0, 'rgba(0,0,0,1)'); gx.addColorStop(0.5, 'rgba(0,0,0,0)'); gx.addColorStop(1, 'rgba(0,0,0,1)'); g.globalCompositeOperation = 'destination-out'; g.fillStyle = gx; g.fillRect(0, 0, 32, 256); BC.t.needsUpdate = true; }
  const beamBase = R.glow('#ffd890', 22, 0); beamBase.position.set(0, TOPL + 4, 6);
  const beam = new THREE.Mesh(new THREE.PlaneGeometry(12, 90), new THREE.MeshBasicMaterial({ map: BC.t, transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false })); R.disposables.push(beam.geometry, beam.material); scene.add(beam);
  // snow
  const NS = lite ? 70 : 160; const snow = R.particles(NS, '#ffffff', 0.55, 0.85, scene); const sp = snow.geometry.attributes.position;
  // lights: cold night + warm vigil glow
  scene.add(new THREE.HemisphereLight('#6a80b8', '#141820', 0.55));
  const key = R.keyLight('#a8bce8', 0.9, [-40, 80, 70], 70);
  const warm = new THREE.PointLight('#ffa848', 0, 40, 1.3); warm.position.set(0, 8, 8); scene.add(warm);
  const dir = new THREE.Vector3(0, 0.34, 1).normalize();
  function update(t) {
    const cf = cnt.cntAt(t), count = Math.min(to, Math.max(0, Math.round(cf))); const ts = t - cnt.c1; const winp = ts > 0 ? Math.exp(-2.2 * ts) : 0;
    const k = cnt.frac(t), up = smooth(seg(t, 1.7, 2.7));
    // camera: low along the ledge following the newest flame, then rises to frame the skyline
    const fx = NC ? xs(Math.min(NC - 1, Math.floor(k * NC))) : 0; const cx = lerp(lerp(-14, 10, smooth(seg(t, 0.2, 2.2))) * 0.6 + fx * 0.4, 0, up);
    R.look(cx, lerp(15, 23, up), 0, lerp(1.7, 1.22, up) + 0.03 * pulse(ts, 6), dir);
    // candles
    let lit = 0; candles.forEach((c, i) => { const s = t - c.t; if (s < 0) { c.fl.material.opacity = 0; c.core.material.opacity = 0; c.jar.material.opacity = 0; return; } lit++;
      const flick = 0.85 + 0.15 * Math.sin(t * 23 + c.ph) * Math.sin(t * 7.3 + c.ph * 2); const pop = pulse(s, 9); const fin = ts > 0 ? 0.6 * Math.exp(-3 * Math.max(0, ts - i * 0.004)) : 0;
      c.fl.material.opacity = Math.min(1, (0.55 + 0.6 * pop + fin) * flick); c.fl.scale.setScalar((1 + 0.9 * pop + 0.8 * fin) * smooth(clamp01(s / 0.08)) * flick);
      c.core.material.opacity = 0.95 * flick * smooth(clamp01(s / 0.06)); c.jar.material.opacity = Math.min(0.9, (0.5 + 0.4 * pop + fin * 0.5) * flick * smooth(clamp01(s / 0.1))); c.core.scale.set(1, 1.4 + 0.3 * Math.sin(t * 19 + c.ph), 1); });
    warm.intensity = NC ? (40 + 360 * lit / NC) * (1 + 1.2 * winp) : 0; warm.position.x = lerp(-20, 0, lit / Math.max(1, NC));
    const bk = ts > 0 ? smooth(clamp01(ts / 0.55)) : 0; beam.material.opacity = 1.0 * bk; beam.scale.y = Math.max(0.01, bk); beam.position.set(0, TOPL + 45 * bk, 3); beamBase.material.opacity = 0.7 * bk * (1 - 0.4 * smooth(seg(ts, 0.4, 0.9)));
    // flag wave
    const fp = flagG.attributes.position; for (let j = 0; j < fp.count; j++) { const x0 = fpos[j * 3], y0 = fpos[j * 3 + 1]; const u = (x0 + 7.5) / 15;
      fp.setZ(j, Math.sin(x0 * 0.55 - t * 6.5 + y0 * 0.15) * 1.3 * u); fp.setY(j, y0 - u * u * 0.8 + Math.sin(x0 * 0.4 - t * 5) * 0.2 * u); } fp.needsUpdate = true; flagG.computeVertexNormals();
    // L train crosses
    train.position.x = lerp(-70, 120, t / D);
    // squad light bar alternates, slow and low (not a crime scene)
    // river reflections shimmer
    refl.forEach((g, i) => { g.material.opacity = 0.22 + 0.14 * Math.sin(t * 3 + i * 1.7); g.position.x += 0; g.scale.x = 0.45 + 0.15 * Math.sin(t * 5 + i); });
    // snow
    for (let i = 0; i < NS; i++) { const fall = (hash3(i, 1, 1) * 60 + t * (5 + hash3(i, 2, 1) * 4)) % 60; sp.setXYZ(i, -60 + hash3(i, 3, 1) * 120 + Math.sin(t * 1.3 + i) * 1.2 + t * 1.5, 58 - fall, -30 + hash3(i, 4, 1) * 50); } sp.needsUpdate = true;
    return { count, settle: ts > 0 ? Math.exp(-6 * ts) * Math.sin(ts * 14) : 0, fadeIn: seg(t, 0, 0.22), fadeOut: seg(t, OUT0, D) };
  }
  // warm every program now
  candles.forEach((c) => { c.fl.material.opacity = 0.5; }); try { R.renderer.compile(scene, R.cam); } catch {}
  update(0);
  return { D, update, render: R.render, degrade: R.degrade, dispose: R.dispose };
}

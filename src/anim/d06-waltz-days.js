// Dec 6 (Kytheros Day 27) Q1 answer animation: "Waltz's briefing, days crossed off" (Mike Waltz is Trump's new press secretary. How many days did the last one last?)
// The White House briefing room: Mike Waltz (cropped dark hair going grey at the temples, square jaw, navy suit, flag pin) at the podium with a WALTZ plaque,
// gold seal behind him, flag at the left, a Signal-style group chat phone floating over his shoulder. A wall calendar on the right gets a red X on every day
// (one X per count step, 35 cells max; the gold number runs on to the real guess). At the guess he points at the calendar, it flashes, reporters' cameras pop.
// Counts UP from 0; plays for any guess; the calendar never shows a fixed day total (the filled count follows the guess).
// createScene({ canvas, W, H, from = 0, to, lite }) -> { D, update(t) -> { count, settle, fadeIn, fadeOut }, render(), dispose(), degrade() }
import * as THREE from 'three';
import { EffectComposer } from 'three/examples/jsm/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/examples/jsm/postprocessing/RenderPass.js';
import { GTAOPass } from 'three/examples/jsm/postprocessing/GTAOPass.js';
import { OutputPass } from 'three/examples/jsm/postprocessing/OutputPass.js';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { mesh, hash3, Vox } from './voxel.js';

const clamp01 = (k) => Math.max(0, Math.min(1, k)); const seg = (t, a, b) => clamp01((t - a) / (b - a));
const smooth = (k) => k * k * (3 - 2 * k); const easeOutCubic = (k) => 1 - (1 - k) ** 3; const lerp = (a, b, k) => a + (b - a) * k;
export const UNIT = 'DAYS';
export const FORMAT = (n) => { n = Math.round(Number(n)); if (!Number.isFinite(n)) return '0'; if (n < 1e6) return n.toLocaleString('en-US'); const u = [[1e12, 'T'], [1e9, 'B'], [1e6, 'M']].find(([v]) => n >= v); const k = n / u[0]; return (k >= 100 ? Math.round(k) : Math.round(k * 10) / 10) + u[1]; };
export const TL = { D: 3.5, inEnd: 0.2, c0: 0.3, c1: 2.35, outStart: 3.22 };
const MAXN = 1e15, VW = 88, NX = 7, NY = 5, NCELL = NX * NY;

// ---------------- characters ----------------
// ---------------- characters ----------------
// Shared 36-voxel rig. Local x -4..4 body, y 0 (feet) .. 35 (crown), face +z (z = 3 is the face plane). Arms are separate (shoulder pivot, elbow pivot).
function body(c) {
  const v = new Vox();
  for (const s of [-1, 1]) { const x0 = s < 0 ? -4 : 1, x1 = s < 0 ? -1 : 4;
    v.box(x0, 1, -1, x1, 12, 2, c.pants); v.box(x0, 0, -1, x1, 1, 4, c.shoe);
    if (c.flare) v.box(s < 0 ? -5 : 5, 0, -1, s < 0 ? -5 : 5, 4, 2, c.pants); }
  v.box(0, 9, -1, 0, 12, 2, c.pants);
  v.box(-4, 12, -2, 4, 25, 2, c.top);
  v.box(-1, 26, -1, 1, 26, 1, c.skin);
  for (let y = 27; y <= 35; y++) for (let x = -4; x <= 4; x++) for (let z = -3; z <= 3; z++) { if ((y === 27 || y === 35) && (Math.abs(x) === 4 || Math.abs(z) === 3)) continue; if ((y === 28) && Math.abs(x) === 4 && Math.abs(z) === 3) continue; v.set(x, y, z, c.skin); }
  v.box(-5, 30, 0, -5, 31, 1, c.skin); v.box(5, 30, 0, 5, 31, 1, c.skin);          // ears
  v.set(0, 30, 4, c.skinD); v.set(0, 31, 4, c.skinD); v.set(0, 29, 4, c.skinD);    // nose
  c.dress?.(v);
  return v;
}
function arm(c, sleeve, sleeve2, hand = true) {
  const up = new Vox(), lo = new Vox();
  up.box(-1, -5, -1, 1, 1, 1, sleeve); if (c.armTrim) up.box(-1, -5, 1, 1, 1, 1, c.armTrim);
  lo.box(-1, -4, -1, 1, 0, 1, sleeve2 || sleeve);
  if (hand) lo.box(-1, -7, -1, 1, -5, 1, c.skin);
  c.handDress?.(lo);
  return [up, lo];
}
const WALTZ = { skin: '#e9b78e', skinD: '#c98f68', top: '#1b2a4d', pants: '#141f3a', shoe: '#0b0b0d', armTrim: null,
  dress(v) { const H = '#2a1d16', G = '#9a9aa2', GL = '#c4c4cc', S = '#e9b78e', SD = '#c98f68';
    v.set(0, 31, 4, null); v.set(0, 29, 4, null);
    // short cropped hair, a side part, grey at the temples
    for (let x = -4; x <= 4; x++) for (let z = -3; z <= 3; z++) { if (Math.abs(x) === 4 && Math.abs(z) === 3) continue; v.set(x, 35, z, H); v.set(x, 36, z, H); }
    v.box(-4, 28, -3, 4, 34, -3, H); v.box(-4, 32, -3, -4, 34, 2, H); v.box(4, 32, -3, 4, 34, 2, H); v.box(-4, 28, -3, -4, 31, -1, H); v.box(4, 28, -3, 4, 31, -1, H);
    v.box(-4, 34, 0, 4, 34, 3, H); v.box(-4, 33, 1, -4, 33, 3, G); v.box(4, 33, 1, 4, 33, 3, G); v.box(-4, 32, 0, -4, 32, 3, GL); v.box(4, 32, 0, 4, 32, 3, GL); v.box(-4, 31, 1, -4, 31, 2, G); v.box(4, 31, 1, 4, 31, 2, G);
    v.box(-3, 36, -2, -1, 36, 3, '#4a362a'); v.box(-3, 35, 4, 3, 35, 4, H);
    // thick brows, narrowed eyes
    v.box(-3, 33, 4, -1, 33, 4, '#3a2a20'); v.box(1, 33, 4, 3, 33, 4, '#3a2a20');
    v.box(-3, 31, 4, -3, 32, 4, '#ffffff'); v.box(-2, 31, 4, -2, 32, 4, '#21140e'); v.box(2, 31, 4, 2, 32, 4, '#ffffff'); v.box(3, 31, 4, 3, 32, 4, '#21140e');
    // the lantern jaw: a wide square chin jutting forward, cheek shadow, smirk
    v.box(-3, 27, 3, 3, 27, 4, S); v.box(-2, 26, 3, 2, 26, 4, S); v.box(-4, 27, 2, -4, 28, 3, SD); v.box(4, 27, 2, 4, 28, 3, SD); v.set(-3, 29, 4, SD); v.set(3, 29, 4, SD);
    v.box(-2, 29, 4, 1, 29, 4, '#8c3f3c'); v.set(2, 30, 4, '#8c3f3c');
    // white shirt V, blue striped tie, lapels, flag pin
    v.box(-2, 20, 3, 2, 25, 3, '#f4f4f2'); v.box(-4, 12, 3, 4, 13, 3, '#111b33'); v.box(-4, 15, 3, -3, 25, 3, '#1f3158'); v.box(3, 15, 3, 4, 25, 3, '#1f3158'); v.box(-3, 20, 3, -3, 25, 3, '#101a30'); v.box(3, 20, 3, 3, 25, 3, '#101a30');
    v.box(-1, 21, 4, 1, 25, 4, '#d1262d'); v.box(-1, 14, 4, 1, 20, 4, '#b81e24'); v.box(-1, 22, 5, 1, 22, 5, '#8e1a1f'); v.box(-1, 18, 5, 1, 18, 5, '#8e1a1f'); v.box(-1, 15, 5, 1, 15, 5, '#8e1a1f'); v.set(0, 25, 5, '#d1262d');
    v.set(-3, 22, 4, '#2a56d0'); v.set(-2, 22, 4, '#d1262d'); v.set(-3, 21, 4, '#ffffff'); v.set(-2, 21, 4, '#ffffff');
    v.box(-1, 12, 3, 1, 14, 3, '#2f4673');
  } };
const REPORTER = (hair, skin) => { const v = new Vox(); v.box(-5, 0, -2, 5, 9, 2, '#10141f'); v.box(-1, 10, -1, 1, 11, 1, skin);
  for (let y = 12; y <= 19; y++) for (let x = -3; x <= 3; x++) for (let z = -3; z <= 3; z++) if (!(Math.abs(x) === 3 && Math.abs(z) === 3) && !(y === 19 && Math.abs(x) === 3)) v.set(x, y, z, y >= 17 || z > 0 ? hair : skin);
  v.box(-4, 14, 0, -4, 15, 1, skin);
  v.box(3, 8, -1, 5, 19, 1, '#1a2036'); v.box(3, 20, -1, 5, 21, 1, skin);                                  // raised arm
  v.box(1, 22, -3, 8, 28, 2, '#1c2030'); v.box(2, 23, 3, 7, 27, 3, '#8fb6ff', true); v.box(8, 26, -2, 9, 27, 0, '#ff5f4a'); v.box(-1, 29, 0, 3, 29, 1, '#8c93a8');
  return v; };
const PHONE = () => { const v = new Vox(); const W = 8, Hh = 15; v.box(-W, 0, 0, W, Hh * 2, 1, '#14161e'); v.box(-W + 1, 1, 2, W - 1, Hh * 2 - 1, 2, '#0a0e1c');
  // Signal-style chat: blue bubble, grey bubble, three typing dots
  v.box(-3, 20, 3, 6, 25, 3, '#3a76f0'); v.box(-4, 19, 3, -4, 24, 3, '#3a76f0'); v.set(5, 19, 3, '#3a76f0');
  v.box(-6, 12, 3, 3, 17, 3, '#3a3f52'); v.box(-7, 13, 3, -7, 16, 3, '#3a3f52');
  v.box(-5, 26, 3, -3, 28, 3, '#3ad06a', true); v.box(-1, 26, 3, 7, 28, 3, '#5a6178');  // incoming message
  for (const x of [-4, 0, 4]) v.box(x, 6, 3, x + 1, 7, 3, '#aeb6d0', true);
  v.box(-W, 0, 0, W, 0, 1, '#2a2e3c'); return v; };
const BUBBLE = (glyph, col = '#d1262d') => { const v = new Vox(); v.box(-7, 0, 0, 7, 11, 1, '#ffffff'); v.box(-8, 1, 0, -8, 10, 1, '#ffffff'); v.box(8, 1, 0, 8, 10, 1, '#ffffff'); v.box(-3, -1, 0, -1, -1, 1, '#ffffff'); v.box(-2, -2, 0, -2, -2, 1, '#ffffff'); v.box(-7, 0, 0, 7, 0, 0, '#d4d6e6');
  const G = { '!': ['00100', '00100', '00100', '00100', '00100', '00000', '00100'] }[glyph];
  G.forEach((r, i) => [...r].forEach((b, x) => { if (b === '1') v.box(-5 + x * 2, 10 - i, 2, -4 + x * 2, 10 - i, 2, col); })); return v; };
const GLY = { W: ['10001', '10001', '10001', '10101', '10101', '11011', '10001'], A: ['01110', '10001', '10001', '11111', '10001', '10001', '10001'], L: ['10000', '10000', '10000', '10000', '10000', '10000', '11111'], T: ['11111', '00100', '00100', '00100', '00100', '00100', '00100'], Z: ['11111', '00001', '00010', '00100', '01000', '10000', '11111'] };
function podium() { const v = new Vox(); const HW = 22, TOP = 20;
  v.box(-HW, 0, -6, HW, TOP, 6, '#1d2c56');
  v.box(-HW, 0, 6, HW, TOP, 7, '#243668'); v.box(-HW + 1, 1, 7, HW - 1, TOP - 1, 7, '#1a274c'); v.box(-HW, TOP, -7, HW, TOP + 1, 7, '#c8a050'); v.box(-HW + 1, TOP + 1, -6, HW - 1, TOP + 1, 6, '#e4c377');
  v.box(-HW - 1, 0, -6, -HW - 1, TOP, 7, '#131e3e'); v.box(HW + 1, 0, -6, HW + 1, TOP, 7, '#131e3e'); v.box(-HW, 0, 7, HW, 0, 7, '#c8a050'); v.box(-HW, 0, 6, HW, 0, 6, '#c8a050');
  return v; }
function plaque() { const v = new Vox(); v.box(-17, 0, 0, 17, 12, 1, '#0c1430'); v.box(-17, 0, 1, 17, 0, 2, '#e4c377'); v.box(-17, 12, 1, 17, 12, 2, '#e4c377'); v.box(-17, 0, 1, -17, 12, 2, '#e4c377'); v.box(17, 0, 1, 17, 12, 2, '#e4c377');
  let x0 = -14; for (const ch of 'WALTZ') { GLY[ch].forEach((r, i) => [...r].forEach((b, x) => { if (b === '1') v.box(x0 + x, 10 - i, 1, x0 + x, 10 - i, 2, '#ffe27a', true); })); x0 += 6; }
  return v; }
const MIC = () => { const v = new Vox(); v.box(0, 0, 0, 0, 10, 0, '#8a8e9a'); v.box(-1, 10, -1, 1, 12, 1, '#16161c'); v.set(0, 11, 2, '#6a6e7a'); v.box(-1, -1, -1, 1, 0, 1, '#2a2d3a'); return v; };
function flagPole() { const v = new Vox(); v.box(0, 0, 0, 0, 62, 0, '#c8a050'); v.box(-1, 62, -1, 1, 64, 1, '#ffd23a', true);
  for (let y = 0; y < 26; y++) for (let x = 1; x <= 15; x++) { const z = Math.round(Math.sin(y * 0.5 + x * 0.1) * 0.6); const canton = y < 13 && x <= 7;
    v.set(x, 60 - y, z, canton ? '#1f3e9e' : (Math.floor(y / 2) % 2 ? '#ffffff' : '#d1262d')); if (canton && y % 3 === 1 && x % 2 === 0) v.set(x, 60 - y, z + 1, '#ffffff'); } return v; }
function wall() { const v = new Vox(); const W = 50; for (let x = -W; x <= W; x++) for (let y = 0; y <= 70; y++) { const pan = Math.floor((x + 100) / 10) % 2; v.set(x, y, 0, y < 3 ? '#0e1838' : pan ? '#1a3070' : '#183167'); } for (let x = -W; x <= W; x += 10) v.box(x, 3, 1, x, 70, 1, '#102252'); v.box(-W, 3, 1, W, 3, 2, '#c8a050'); v.box(-W, 4, 1, W, 4, 1, '#e4c377'); return v; }
function floor() { const v = new Vox(); for (let x = -56; x <= 56; x++) for (let z = -16; z <= 44; z++) { const pl = Math.floor((x + 200) / 5) % 2; v.set(x, -2, z, pl ? '#6e4a30' : '#7c5436'); v.set(x, -3, z, '#3a2616'); } v.box(-56, -2, 44, 56, -3, 44, '#c8a050'); return v; }
function seal() { const v = new Vox(); const R = 14; for (let x = -R; x <= R; x++) for (let y = -R; y <= R; y++) { const d = Math.hypot(x, y); if (d > R + 0.3) continue; v.set(x, y, 0, d > 12 ? '#e4c377' : d > 10.5 ? '#8a6a20' : d > 9.3 ? '#e4c377' : '#223e86'); }
  for (let a = 0; a < 20; a++) { const an = a / 20 * 6.283; v.set(Math.round(Math.cos(an) * 11.4), Math.round(Math.sin(an) * 11.4), 1, '#ffffff'); } return v; }
// calendar: header, rings, a 7x5 grid of days. Each cell is 5 voxels with a 1-voxel grid line.
const CELL = 5, CAL_W = NX * CELL + 5, CAL_H = NY * CELL + 5 + 7;
function calendar() { const v = new Vox(); v.box(0, 0, 0, CAL_W - 1, CAL_H - 1, 1, '#f6f3ea'); v.box(0, CAL_H - 7, 0, CAL_W - 1, CAL_H - 1, 2, '#d1262d'); v.box(0, CAL_H - 7, 0, CAL_W - 1, CAL_H - 7, 2, '#8e1a1f');
  v.box(-1, 0, -1, -1, CAL_H - 1, 2, '#2a2d3a'); v.box(CAL_W, 0, -1, CAL_W, CAL_H - 1, 2, '#2a2d3a'); v.box(-1, -1, -1, CAL_W, -1, 2, '#2a2d3a'); v.box(-1, CAL_H, -1, CAL_W, CAL_H, 2, '#2a2d3a');
  for (const x of [5, CAL_W - 6, Math.floor(CAL_W / 2)]) v.box(x - 1, CAL_H - 2, 0, x + 1, CAL_H + 1, 3, '#d0d4de');
  v.box(3, -15, -3, 4, -1, -2, '#5a3a22'); v.box(CAL_W - 5, -15, -3, CAL_W - 4, -1, -2, '#5a3a22'); v.box(3, -1, -3, CAL_W - 4, 0, -2, '#5a3a22');   // easel
  for (let i = 0; i < NX; i++) v.box(2 + i * CELL, CAL_H - 6, 2, 2 + i * CELL + 2, CAL_H - 5, 2, '#ffe9e2');   // weekday tick marks in the header
  for (let c = 0; c <= NX; c++) v.box(2 + c * CELL - (c === NX ? 1 : 0), 2, 2, 2 + c * CELL - (c === NX ? 1 : 0), 2 + NY * CELL, 2, '#b9b6a8');
  for (let r = 0; r <= NY; r++) v.box(2, 2 + r * CELL - (r === NY ? 1 : 0), 2, 2 + NX * CELL - 1, 2 + r * CELL - (r === NY ? 1 : 0), 2, '#b9b6a8');
  for (let r = 0; r < NY; r++) for (let c = 0; c < NX; c++) { const x = 3 + c * CELL, y = 3 + r * CELL; v.box(x, y + 2, 2, x + 1, y + 3, 2, '#8a8a96'); v.set(x, y + 3, 2, '#6c6c7a'); }   // little day numerals
  return v; }
const XMARK = () => { const v = new Vox(); const C = '#ff2a3a'; for (let i = 0; i < 4; i++) { v.set(i, i, 0, C, true); v.set(3 - i, i, 0, C, true); } return v; };
const GLINT = () => { const v = new Vox(); v.set(0, 0, 0, '#ffffff', true); return v; };
const gradTex = (stops, size = 128) => { const d = new Uint8Array(size * size * 4); for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) { const r = Math.hypot(x - size / 2 + 0.5, y - size / 2 + 0.5) / (size / 2); let a = 0; for (let s = 0; s < stops.length - 1; s++) if (r >= stops[s][0] && r <= stops[s + 1][0]) a = lerp(stops[s][1], stops[s + 1][1], (r - stops[s][0]) / (stops[s + 1][0] - stops[s][0])); const i = (y * size + x) * 4; d[i] = 255; d[i + 1] = 255; d[i + 2] = 255; d[i + 3] = Math.round(255 * a); }
  const t = new THREE.DataTexture(d, size, size); t.needsUpdate = true; return t; };


const CAL_S = 0.92, CAL_X = 4, CAL_Y = 16, CAL_Z = -9, PODZ = 8, WX = -13;
export function createScene({ canvas, W: CW, H: CH, from = 0, to = 5, lite = false }) {
  to = Math.max(0, Math.min(MAXN, Math.round(to))); from = Math.max(0, Math.min(Math.round(from), to));
  const c0 = TL.c0, c1 = to <= 3 ? 1.5 : TL.c1;
  const lvAt = (t) => to > from ? easeOutCubic(seg(t, c0, c1)) : 0;
  const cntAt = (t) => from + (to - from) * lvAt(t);
  const NX_ = Math.min(NCELL, Math.max(0, to));                    // days crossed off (the number runs on past 35)
  const tCross = (k) => { const f = Math.min(0.999, (k + 0.5) / Math.max(1, NX_)); return c0 + (c1 - c0) * (1 - Math.pow(1 - f, 1 / 3)); };

  const renderer = new THREE.WebGLRenderer({ canvas, antialias: !lite, alpha: true, powerPreference: 'high-performance' });
  renderer.setPixelRatio(1); renderer.setSize(CW, CH, false); renderer.setClearColor(0x000000, 0);
  renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap; renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 0.9;
  const scene = new THREE.Scene(); const ov = new THREE.Scene(); const aspect = CW / CH; const disposables = [];
  const pmrem = new THREE.PMREMGenerator(renderer); const envTex = pmrem.fromScene(new RoomEnvironment(), 0.04).texture; scene.environment = envTex; scene.environmentIntensity = 0.45; pmrem.dispose(); disposables.push(envTex);
  const stdMat = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.55, metalness: 0.04, envMapIntensity: 0.6 }); disposables.push(stdMat);
  const glowMat = new THREE.MeshBasicMaterial({ vertexColors: true, toneMapped: false }); disposables.push(glowMat);
  const geoOf = (vox, o = {}) => { const { solid, glow } = mesh(vox, { jitter: 0.03, ...o }); if (solid) disposables.push(solid); if (glow) disposables.push(glow); return { solid, glow }; };
  const objOf = (g, mat = stdMat, shadow = true, recv = true) => { const grp = new THREE.Group(); if (g.solid) { const m = new THREE.Mesh(g.solid, mat); m.castShadow = shadow; m.receiveShadow = recv; grp.add(m); } if (g.glow) grp.add(new THREE.Mesh(g.glow, glowMat)); return grp; };
  const hh = VW / aspect / 2;

  const glowTex = gradTex([[0, 0.6], [0.5, 0.22], [1, 0]]); disposables.push(glowTex);
  const mkHalo = (size, col, x, y, z, parent = scene) => { const h = new THREE.Mesh(new THREE.PlaneGeometry(size, size), new THREE.MeshBasicMaterial({ map: glowTex, color: col, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false })); h.position.set(x, y, z); parent.add(h); disposables.push(h.geometry, h.material); return h; };

  const world = new THREE.Group(); scene.add(world);
  const flo = objOf(geoOf(floor(), { jitter: 0.02, scale: 1, center: [0, 0, 0] }), stdMat, false, true); world.add(flo);
  const wl = objOf(geoOf(wall(), { jitter: 0.02, scale: 1, center: [0, 0, 0] }), stdMat, false, true); wl.position.set(0, 0, -16); world.add(wl);
  const sl = objOf(geoOf(seal(), { jitter: 0.02, scale: 1.05, center: [0, 0, 0] }), stdMat, false, true); sl.position.set(WX, 47, -14.4); world.add(sl);
  const fl = objOf(geoOf(flagPole(), { jitter: 0.02, scale: 0.9, center: [0, 0, 0] })); fl.position.set(-42, 0, -10); world.add(fl);
  const bglow = mkHalo(110, '#3a5cff', -6, 30, -13, world); bglow.material.opacity = 0.5;

  const build = (cfg, sc, x, z) => {
    const g = new THREE.Group(); g.position.set(x, 0.6, z); world.add(g);
    const bo = objOf(geoOf(body(cfg), { jitter: 0.02, scale: sc, center: [0, 0, 0] })); g.add(bo);
    const mk = (side) => { const [up, lo] = arm(cfg, cfg.top, cfg.sleeve2, true); const sh = new THREE.Group(); sh.position.set(side * 6 * sc, 24 * sc, 0); g.add(sh); sh.add(objOf(geoOf(up, { jitter: 0.02, scale: sc, center: [0, 0, 0] })));
      const el = new THREE.Group(); el.position.set(0, -5.5 * sc, 0); sh.add(el); el.add(objOf(geoOf(lo, { jitter: 0.02, scale: sc, center: [0, 0, 0] }))); return { sh, el }; };
    return { g, bo, aL: mk(-1), aR: mk(1), sc };
  };
  const waltz = build(WALTZ, 1.5, WX, -2);
  const pod = objOf(geoOf(podium(), { jitter: 0.02, scale: 1, center: [0, 0, 0] })); pod.position.set(WX, 0, PODZ); world.add(pod);
  { const pl = objOf(geoOf(plaque(), { jitter: 0.01, scale: 1.25, center: [0, 0, 0] })); pl.position.set(WX, 4.5, PODZ + 7.6); world.add(pl); }
  for (const s of [-1, 1]) { const m = objOf(geoOf(MIC(), { jitter: 0.02, scale: 0.9, center: [0, 0, 0] })); m.position.set(WX + s * 3.2, 21.6, 2.5); m.rotation.x = -0.35; world.add(m); }
  const phone = objOf(geoOf(PHONE(), { jitter: 0.02, scale: 0.78, center: [0, 0, 0] }), stdMat, true, false); const phoneG = new THREE.Group(); phoneG.add(phone); world.add(phoneG); phone.position.set(0, -15 * 0.78, 0);
  const phoneLight = new THREE.PointLight('#5a8aff', 0, 50); phoneLight.position.set(0, 0, 8); phoneG.add(phoneLight);
  const bubB = objOf(geoOf(BUBBLE('!'), { jitter: 0.02, scale: 1.15, center: [0, 0, 0] }), glowMat, false, false); world.add(bubB);

  const cal = objOf(geoOf(calendar(), { jitter: 0.02, scale: CAL_S, center: [0, 0, 0] })); cal.position.set(CAL_X, CAL_Y, CAL_Z); world.add(cal);
  const xG = geoOf(XMARK(), { jitter: 0, scale: CAL_S * 1.0, center: [0, 0, 0] });
  const xs = Array.from({ length: NX_ }, (_, k) => { const col = k % NX, rowTop = Math.floor(k / NX), r = NY - 1 - rowTop; const m = new THREE.Mesh(xG.glow || xG.solid, glowMat);
    m.position.set(CAL_X + (3 + col * CELL) * CAL_S, CAL_Y + (3 + r * CELL) * CAL_S, CAL_Z + 2.6 * CAL_S + 0.2); m.scale.setScalar(0.001); world.add(m); return { m, ti: tCross(k), c: [col, r] }; });
  const calFlash = mkHalo(60, '#ffe07a', CAL_X + CAL_W * CAL_S / 2, CAL_Y + CAL_H * CAL_S / 2, CAL_Z + 3, world); calFlash.material.opacity = 0;

  // press pool at the bottom: dark silhouettes with raised cameras, flashes at the guess
  const REP_X = [-37, -19, -1, 17, 35], REP_S = 0.62, REP_Z = 47;
  const reps = REP_X.map((x, i) => { const hairs = ['#3a2416', '#c8a04a', '#16120e', '#8a5a34', '#5a5a64'], skins = ['#d9a67c', '#f0c49a', '#a8754e', '#e0b088', '#f0c49a'];
    const o = objOf(geoOf(REPORTER(hairs[i], skins[i]), { jitter: 0.02, scale: REP_S, center: [0, 0, 0] })); o.position.set(x, 0, REP_Z + (i % 2) * 2); o.rotation.y = x < 0 ? 0.15 : -0.15; world.add(o);
    const fh = mkHalo(30, '#ffffff', x + 4.5 * REP_S, 24 * REP_S + 4, REP_Z - 2 + (i % 2) * 2, world); fh.material.opacity = 0; return { o, fh, d: 0.04 + hash3(i, 5, 3) * 0.5, x }; });

  scene.add(new THREE.HemisphereLight('#cfe0ff', '#2a1a30', 1.0));
  const key = new THREE.DirectionalLight('#fff0dc', 2.9); key.position.set(-30, 70, 70); key.castShadow = true; key.shadow.mapSize.set(lite ? 1024 : 2048, lite ? 1024 : 2048);
  Object.assign(key.shadow.camera, { left: -60, right: 60, top: 60, bottom: -40, near: 1, far: 300 }); key.shadow.bias = -0.0005; key.shadow.normalBias = 0.06; key.shadow.radius = 3; key.target.position.set(0, 20, 0); scene.add(key, key.target);
  const rim = new THREE.DirectionalLight('#ff6a7a', 1.1); rim.position.set(50, 25, -35); scene.add(rim);
  const rim2 = new THREE.DirectionalLight('#7fa0ff', 0.7); rim2.position.set(-50, 10, 20); scene.add(rim2);
  const flashLight = new THREE.PointLight('#ffffff', 0, 120); flashLight.position.set(0, 30, 40); world.add(flashLight);

  const pxPerUnit = CH / (VW / aspect);
  const sprTex = (() => { const m = 64, d = new Uint8Array(m * m * 4); for (let y = 0; y < m; y++) for (let x = 0; x < m; x++) { const r = Math.hypot(x - m / 2 + 0.5, y - m / 2 + 0.5) / (m / 2); const a = Math.max(0, 1 - r) ** 1.4; const i = (y * m + x) * 4; d[i] = d[i + 1] = d[i + 2] = 255; d[i + 3] = Math.round(255 * a); } const t = new THREE.DataTexture(d, m, m); t.needsUpdate = true; return t; })(); disposables.push(sprTex);
  const mkPoints = (n, size, opacity, colors = false) => { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(new Float32Array(n * 3), 3)); if (colors) g.setAttribute('color', new THREE.Float32BufferAttribute(new Float32Array(n * 3), 3));
    const m = new THREE.PointsMaterial({ size: size * pxPerUnit, sizeAttenuation: false, map: sprTex, vertexColors: colors, color: '#ffffff', transparent: true, opacity, depthWrite: false, toneMapped: false, blending: THREE.AdditiveBlending }); const p = new THREE.Points(g, m); p.frustumCulled = false; ov.add(p); disposables.push(g, m); return p; };
  const NB = lite ? 36 : 70; const burst = mkPoints(NB, 2.4, 1, true);
  const COLS = ['#ff4a5a', '#ffffff', '#5a8aff', '#ffd23a'];
  const bD = Array.from({ length: NB }, (_, i) => ({ a: hash3(i, 1, 21) * 6.283, sp: 14 + hash3(i, 2, 21) * 34, ph: hash3(i, 3, 21), c: new THREE.Color(COLS[i % 4]) }));
  { const ca = burst.geometry.attributes.color; bD.forEach((p, i) => ca.setXYZ(i, p.c.r, p.c.g, p.c.b)); ca.needsUpdate = true; }

  const cam = new THREE.OrthographicCamera(-VW / 2, VW / 2, hh, -hh, 1, 1400);
  const dir = new THREE.Vector3(0.0, 0.24, 1).normalize(); const target = new THREE.Vector3(0, 0, 0);
  const composer = new EffectComposer(renderer, new THREE.WebGLRenderTarget(CW, CH, { type: THREE.HalfFloatType, samples: lite ? 0 : 4 }));
  composer.addPass(new RenderPass(scene, cam));
  let gt = null; if (!lite) { gt = new GTAOPass(scene, cam, CW, CH); gt.updateGtaoMaterial({ radius: 1.4, distanceExponent: 1.5, thickness: 1.5, scale: 1.0, samples: 10 }); gt.blendIntensity = 0.38; composer.addPass(gt); }
  composer.addPass(new OutputPass());
  const burstO = new THREE.Vector3();

  function update(t) {
    const lv = lvAt(t), cnt = Math.round(cntAt(t)), ts = t - c1, kin = smooth(seg(t, 0, 0.3));
    const fin = to > from ? ts : -1; const fk = fin > 0 ? Math.min(1, fin / 0.7) : 0;
    const pose = fin > 0 ? smooth(seg(fin, 0, 0.22)) : 0;
    const W = waltz; const sp = Math.sin(t * 6.2);
    // Waltz at the podium: talking head bob, right hand chops, left hand on the podium; at the guess he whips round and points at the calendar
    W.g.position.y = 0.6 + Math.sin(t * 6.2) * 0.25 + (fin > 0 ? Math.sin(fk * Math.PI) * 2.4 : 0); W.g.rotation.y = lerp(0.1 * Math.sin(t * 1.7), 0.32, pose); W.bo.rotation.z = 0.03 * sp;
    W.aR.sh.rotation.set(lerp(-0.55, 0, pose), 0, lerp(0.45 + 0.2 * Math.sin(t * 7.1 + 1), 2.0, pose)); W.aR.el.rotation.set(lerp(-1.0 - 0.25 * Math.sin(t * 7.1), 0, pose), 0, lerp(0.2, 0, pose));
    W.aL.sh.rotation.set(-0.75, 0, -0.12); W.aL.el.rotation.set(-0.95, 0, 0.1);
    // phone with the group chat: pops in over his shoulder, buzzes at the guess
    const pk = smooth(seg(t, 0.05, 0.4)); const buzz = fin > 0 ? Math.exp(-3 * fin) * Math.sin(fin * 70) : 0;
    phoneG.position.set(-35 + buzz * 0.8, 34 + Math.sin(t * 3.4) * 1.0, 8); phoneG.rotation.set(0, 0.35, -0.12 + 0.05 * Math.sin(t * 2.6) + buzz * 0.2); phoneG.scale.setScalar(Math.max(0.001, pk)); phoneLight.intensity = 60 + 140 * (fin > 0 ? Math.exp(-3 * fin) : 0);
    const bk = smooth(seg(fin, 0.1, 0.4)) * (1 - smooth(seg(t, TL.outStart - 0.15, TL.outStart + 0.05)));
    bubB.position.set(CAL_X - 2, 56 + Math.sin(t * 4) * 0.8, 6); bubB.scale.setScalar(Math.max(0.001, bk) * (1 + 0.1 * Math.sin(t * 10))); bubB.visible = fin > 0 && bk > 0.01; bubB.rotation.z = 0.08;
    // red X on each day
    let lastX = null;
    xs.forEach((x, k) => { const u = (t - x.ti) / 0.16; if (u < 0 || to <= from) { x.m.scale.setScalar(0.001); return; } const pop = 1 + 0.5 * Math.exp(-6 * (t - x.ti)) * Math.sin(Math.min(1, u) * 3.14 + 0.2); const s = Math.min(1, u) * pop * 1.0; x.m.scale.set(s, s, s); x.m.rotation.z = (1 - Math.min(1, u)) * 0.6; lastX = x; });
    calFlash.material.opacity = fin > 0 ? 0.65 * Math.exp(-2.4 * fin) * (0.6 + 0.4 * Math.sin(fin * 25)) : (lastX ? 0.18 * Math.exp(-8 * (t - lastX.ti)) : 0);
    // reporters: cameras flash at the guess
    let fsum = 0; reps.forEach((r, i) => { const u = fin - r.d; const f1 = u > 0 && u < 0.5 ? Math.exp(-14 * u) * (0.7 + 0.3 * Math.sin(u * 70)) : 0; const f2 = fin - r.d - 0.55 > 0 && fin - r.d - 0.55 < 0.45 ? Math.exp(-14 * (fin - r.d - 0.55)) : 0; const f = Math.max(f1, f2 * 0.7); r.fh.material.opacity = f * (to > from ? 1 : 0); r.fh.scale.setScalar(0.6 + f * 0.9); fsum += f;
      r.o.position.y = Math.sin(t * 5 + i * 1.7) * 0.15 + (f > 0.3 ? 0.4 : 0); });
    flashLight.intensity = Math.min(1, fsum) * 260;
    bglow.material.opacity = 0.45 + 0.25 * (fin > 0 ? Math.exp(-3 * fin) : 0);
    // finale burst from the last crossed day
    { const a = burst.geometry.attributes.position; const k0 = seg(t, c1 - 0.02, c1 + 0.85); const rt = new THREE.Vector3().setFromMatrixColumn(cam.matrixWorld, 0), up = new THREE.Vector3().setFromMatrixColumn(cam.matrixWorld, 1);
      bD.forEach((p, i) => { const tt = k0 * (0.4 + p.ph * 0.6); const r = (4 + p.sp * tt) * (1 - 0.35 * tt); const vis = k0 > 0 && k0 < 1 && to > from; const dx = Math.cos(p.a) * r, dy = Math.sin(p.a) * r * 0.9 - tt * tt * 6;
        a.setXYZ(i, vis ? burstO.x + rt.x * dx + up.x * dy : -999, vis ? burstO.y + rt.y * dx + up.y * dy : -999, vis ? burstO.z + rt.z * dx + up.z * dy : -999); }); a.needsUpdate = true; burst.material.opacity = 0.9 * (1 - k0); }
    world.position.y = lerp(-3, 0, kin) - 22;
    cam.position.copy(target).addScaledVector(dir, 700); cam.lookAt(target); cam.zoom = 0.97 + 0.03 * smooth(seg(t, 0, TL.D)); cam.updateProjectionMatrix(); cam.updateMatrixWorld(true);
    { const w = new THREE.Vector3(CAL_X + CAL_W * CAL_S / 2, CAL_Y + CAL_H * CAL_S * 0.55, CAL_Z + 3); world.localToWorld(w); burstO.copy(w); }
    return { count: Math.min(to, Math.max(from, cnt)), settle: ts > 0 ? Math.exp(-6 * ts) * Math.sin(ts * 14) : 0, fadeIn: seg(t, 0, TL.inEnd), fadeOut: seg(t, TL.outStart, TL.D) };
  }
  update(0);
  return { D: TL.D, update, render: () => { composer.render(); renderer.setRenderTarget(null); renderer.autoClear = false; renderer.clearDepth(); renderer.render(ov, cam); renderer.autoClear = true; }, degrade: () => { if (gt) gt.enabled = false; },
    dispose: () => { scene.traverse((o) => { if (o.isMesh && !o.isInstancedMesh) { o.geometry?.dispose(); } }); disposables.forEach((d) => d.dispose?.()); scene.environment?.dispose(); composer.dispose?.(); renderer.dispose(); renderer.forceContextLoss?.(); } };
}
export const createWaltzDays = createScene;

// Reusable voxel sprite kit (ships, people, animals, trees, buildings, props, water). All sizes in voxels.
import * as THREE from 'three';
import { Vox, rng, hash3, toObject } from './voxel.js';

export const P = {
  ink: '#17122b', wood: '#7a4726', woodD: '#5a3218', woodL: '#a8703c', tar: '#2e211a', deck: '#c99a5e', deckD: '#b0844c', gold: '#ffc21a', goldD: '#c98a0e',
  sail: '#f4ecd6', sailD: '#e0d3b2', red: '#d8322c', redD: '#9c1e1a', yellow: '#ffd23f', skin: '#f0b98a', skinD: '#d0946a', hair: '#3a2416',
  white: '#f6f6f2', grass: '#5cc23a', grassD: '#3f9a2c', grassL: '#86dc4e', leaf: '#2f8a3a', leafL: '#4fb048', leafD: '#1f6a2c', sand: '#f2d48a', sandD: '#dcb86a',
  stone: '#9aa0b4', stoneL: '#b8bdcc', stoneD: '#6f7488', plaster: '#f4e8c8', plasterD: '#e6d4a8', roof: '#c8573a', roofD: '#a0402a', roofL: '#de7050',
  water: '#3fb8ff', waterD: '#1f86d8', snow: '#f4f8ff', ice: '#c8ecff', lamp: '#ffcf5a', fire: '#ff8a1f',
};
const pick = (r, a) => a[Math.floor(r() * a.length) % a.length];

/** 16th-century carrack. Bow points +x. Returns { vox, deckY, deckSpots, len, width }. */
export function carrack({ lateenFurled = false, furled = false, furlCourse = false, shrouds = true, torn = 0, seed = 3, cross = true, lanterns = true, pennant = true } = {}) {
  const v = new Vox(), r = rng(seed); const L = 30, mid = 14; const furledAll = furled;
  const deckAt = (x) => x < 8 ? 11 : x > 23 ? 10 : 8;          // aft castle / forecastle / waist
  for (let x = 0; x <= L; x++) {
    const k = (x - mid) / (x < mid ? 15 : 16.5); const hw = 5.2 * Math.sqrt(Math.max(0, 1 - k ** (x < mid ? 4 : 2)));
    const bottom = Math.round(2.2 * Math.abs(k) ** 2.2 * 3); const top = deckAt(x) + (x === 0 ? 1 : 0);
    if (hw < 0.6) continue;
    for (let y = bottom; y <= top; y++) {
      const t = (y - bottom) / Math.max(1, top - bottom); const w = Math.round(hw * (0.5 + 0.5 * Math.min(1, t * 1.6 + 0.15)));
      for (let z = -w; z <= w; z++) {
        const edge = Math.abs(z) === w || y === bottom;
        let c = y < 3 ? P.tar : (y % 2 ? P.wood : P.woodD);
        if (y === 5) c = P.ink;                                   // wale
        if (y === top && edge) c = P.goldD;                       // gilded rail
        if (!edge && y === top) c = (x % 2 ? P.deck : P.deckD);
        v.set(x, y, z, c);
      }
    }
    // gunports with red lids on both sides
    const w6 = Math.round(hw * 0.95); if (x > 4 && x < 26 && x % 4 === 1 && hw > 3) for (const s of [-1, 1]) { v.set(x, 6, s * w6, P.ink); v.set(x, 7, s * w6, P.red); }
  }
  // railings on castles
  for (let x = 0; x <= 7; x++) for (const s of [-1, 1]) { const z = s * Math.round(4.6 * Math.sqrt(Math.max(0, 1 - ((x - mid) / 15) ** 4)) * 0.98); if (x % 2 === 0) v.set(x, 12, z, P.goldD); }
  for (let x = 24; x <= 28; x++) for (const s of [-1, 1]) { const hw = 5.2 * Math.sqrt(Math.max(0, 1 - ((x - mid) / 16.5) ** 2)); if (hw > 1.5 && x % 2 === 0) v.set(x, 11, s * Math.round(hw * 0.95), P.goldD); }
  // stern windows + lantern
  for (const z of [-2, 0, 2]) { v.set(0, 9, z, lanterns ? P.lamp : P.ink, lanterns); v.set(0, 10, z, P.goldD); }
  if (lanterns) { v.set(-1, 13, 0, P.ink); v.set(-1, 14, 0, P.lamp, true); v.set(-1, 15, 0, P.ink); }
  // bowsprit
  v.line([29, 10, 0], [37, 14, 0], P.woodL);
  // masts
  const masts = [{ x: 22, h: 30, sails: 2 }, { x: 14, h: 37, sails: 3 }, { x: 5, h: 28, sails: 0 }];
  for (const m of masts) {
    v.box(m.x, 8, 0, m.x, m.h, 0, P.woodL);
    if (m.sails) {
      const levels = m.sails === 3 ? [[12, 22, 7], [23, 30, 5], [31, 35, 3]] : [[12, 21, 6], [22, 28, 4]];
      for (const [y0, y1, zw] of levels) {
        if (y1 > m.h) continue; const furled = furledAll || (furlCourse && y0 === 12);
        v.box(m.x, y1 + 1, -zw - 1, m.x, y1 + 1, zw + 1, P.woodD);       // yard
        if (furled) { for (let z = -zw; z <= zw; z++) { v.set(m.x + 1, y1, z, (z & 1) ? P.sail : P.sailD); v.set(m.x + 1, y1 + 1, z, P.sail); if (Math.abs(z) % 3 === 1) v.set(m.x + 1, y1, z, P.woodD); }
          if (torn) for (let z = -zw + 1; z <= zw - 1; z += 3) { const n = 1 + Math.floor(r() * (y1 - y0) * 0.5); for (let k = 1; k <= n; k++) v.set(m.x + 1 + (k > 2 ? 1 : 0), y1 - k, z + (k % 2), k === n ? P.sailD : P.sail); }
          continue; }
        for (let y = y0; y <= y1; y++) for (let z = -zw; z <= zw; z++) {
          if (torn && r() < torn * (y < y0 + 3 ? 1.8 : 0.6)) continue;     // ragged holes, mostly at the foot
          const bil = Math.round(2.2 * (1 - (z / (zw + 1)) ** 2) * Math.sin(Math.PI * (y - y0 + 0.5) / (y1 - y0 + 1)));
          const u = (z + zw) / (2 * zw), w = (y - y0) / (y1 - y0);
          let c = (z + 99) % 3 === 0 ? P.sailD : P.sail;
          if (cross && zw >= 5 && (Math.abs(u - w) < 0.09 || Math.abs(u - (1 - w)) < 0.09)) c = (y + z) % 3 ? P.red : P.redD; // Burgundy saltire
          v.set(m.x + 1 + bil, y, z, c);
        }
      }
      // crow's nest
      if (m.sails === 3) { for (let a = -2; a <= 2; a++) for (const s of [-2, 2]) { v.set(m.x + a, 31, s, P.woodD); v.set(m.x + s, 31, a, P.woodD); } v.box(m.x - 1, 30, -1, m.x + 1, 30, 1, P.woodD); }
    } else {
      // mizzen lateen: triangle in the x-y plane
      v.line([m.x + 5, 13, 0], [m.x - 6, 26, 0], P.woodD);
      if (furled || lateenFurled) { v.line([m.x + 4, 14, 1], [m.x - 5, 25, 1], P.sail); v.line([m.x + 4, 13, 1], [m.x - 5, 24, 1], P.sailD); } else
      for (let y = 13; y <= 25; y++) { const span = Math.round((y - 13) / 12 * 9); for (let x = m.x + 4 - span; x <= m.x + 4 - Math.round((y - 13) / 12 * 1); x++) if (!(torn && r() < torn * 0.8)) v.set(x, y, 1, (x + y) % 4 ? P.sail : P.sailD); }
    }
    // shrouds
    if (shrouds) for (const s of [-1, 1]) for (const dx of [-1, 1]) v.line([m.x + dx, deckAt(m.x) + 1, s * 4], [m.x, Math.min(m.h - 4, deckAt(m.x) + 18), 0], '#3b2a1c');
    if (pennant) { for (let i = 0; i < 6; i++) { v.set(m.x + 1 + i, m.h - Math.floor(i / 3), 0, i % 2 ? P.yellow : P.red); if (i < 3) v.set(m.x + 1 + i, m.h - 1, 0, i % 2 ? P.red : P.yellow); } }
  }
  // stays from bowsprit to foremast and fore to main
  v.line([37, 14, 0], [22, 29, 0], '#3b2a1c'); v.line([22, 29, 0], [14, 35, 0], '#3b2a1c');
  // deck clutter: barrels, coils, hatch
  for (const [x, z] of [[10, -3], [11, 3], [18, 2]]) { v.box(x, 9, z, x, 10, z, P.woodL); v.set(x, 10, z, P.woodD); }
  v.box(16, 9, -1, 19, 9, 1, P.woodD); v.box(17, 9, 0, 18, 9, 0, P.ink);
  const deckSpots = []; for (let x = 9; x <= 22; x += 2) for (const z of [-3, -1, 1, 3]) deckSpots.push([x, 9, z]);
  return { vox: v, deckY: 9, deckSpots, len: L, width: 11 };
}

/** Tiny sailor (3 wide x 2 deep x 7 tall). kind: 'sailor' | 'captain' | 'towns' */
export function person({ shirt = '#3b82f6', pants = '#4a3a2a', hat = null, beard = false, skin = P.skin, dress = false } = {}) {
  const v = new Vox();
  v.set(0, 0, 0, P.tar); v.set(2, 0, 0, P.tar); v.set(0, 0, 1, P.tar); v.set(2, 0, 1, P.tar);              // boots
  v.box(0, 1, 0, 0, 1, 1, pants); v.box(2, 1, 0, 2, 1, 1, pants); if (dress) v.box(0, 1, 0, 2, 2, 1, shirt);
  v.box(0, 2, 0, 2, 4, 1, shirt); v.box(1, 2, 0, 1, 2, 1, dress ? shirt : P.tar);                          // torso + belt
  v.box(-1, 3, 0, -1, 4, 1, shirt); v.box(3, 3, 0, 3, 4, 1, shirt); v.set(-1, 2, 1, skin); v.set(3, 2, 1, skin); // arms + hands
  v.box(0, 5, 0, 2, 6, 1, skin); v.set(0, 6, 2, P.ink); v.set(2, 6, 2, P.ink);                             // head + eyes (face +z)
  v.set(0, 6, 1, skin); v.set(2, 6, 1, skin);
  v.box(0, 7, 0, 2, 7, 1, P.hair); v.box(0, 6, 0, 2, 6, 0, P.hair);
  if (beard) { v.box(0, 5, 2, 2, 5, 2, P.hair); }
  if (hat === 'cap') { v.box(0, 7, 0, 2, 7, 1, P.red); v.set(1, 8, 0, P.red); }
  if (hat === 'captain') { v.box(-1, 7, -1, 3, 7, 2, P.ink); v.box(0, 8, 0, 2, 8, 1, P.ink); v.set(1, 9, 0, '#ffffff'); v.set(1, 8, 2, P.gold); }
  if (hat === 'gold') { v.box(-1, 7, -1, 3, 7, 2, P.gold); v.box(0, 8, 0, 2, 9, 1, P.gold); v.set(1, 10, 0, '#ffffff'); v.set(1, 8, 2, P.goldD); }
  if (hat === 'straw') { v.box(-1, 7, -1, 3, 7, 2, '#e8c46a'); v.box(0, 8, 0, 2, 8, 1, '#e8c46a'); }
  return v;
}
export const SHIRTS = ['#3b82f6', '#e8403a', '#f4ecd6', '#3fbf4a', '#9b6cf0', '#ff8a1f', '#5fd4f4', '#c48a58'];

export function chicken(seed = 1) {
  const v = new Vox(), r = rng(seed); const body = r() < 0.7 ? '#fbfbf6' : '#c87a3a';
  v.box(0, 1, 0, 2, 2, 1, body); v.box(2, 2, 0, 3, 3, 1, body); v.set(-1, 2, 0, body); v.set(-1, 3, 0, body); v.set(-1, 2, 1, body);
  v.set(4, 3, 0, P.yellow); v.set(4, 3, 1, P.yellow); v.set(3, 4, 0, P.red); v.set(3, 4, 1, P.red); v.set(3, 2, 0, P.red);
  v.set(3, 3, 1, P.ink); v.set(1, 0, 0, '#e89a2a'); v.set(1, 0, 1, '#e89a2a');
  return v;
}

export function pine(h = 10, seed = 1, snow = false) {
  const v = new Vox(), r = rng(seed); v.box(0, 0, 0, 0, 2, 0, P.woodD);
  let y = 2; const tiers = Math.max(3, Math.round(h / 2.2));
  for (let t = 0; t < tiers; t++) { const s = Math.max(0, Math.round((tiers - t) * 0.9)); for (let k = 0; k < 2; k++, y++) for (let x = -s + k; x <= s - k; x++) for (let z = -s + k; z <= s - k; z++) {
    if (Math.abs(x) + Math.abs(z) > s * 1.5 + 0.5) continue; const top = k === 1; let c = top ? (r() < 0.5 ? P.leafL : P.leaf) : (r() < 0.3 ? P.leafD : P.leaf);
    if (snow && top && r() < 0.65) c = P.snow; v.set(x, y, z, c); } }
  v.set(0, y, 0, snow ? P.snow : P.leafL); return v;
}

export function orangeTree(seed = 1) {
  const v = new Vox(), r = rng(seed); v.box(0, 0, 0, 0, 3, 0, P.woodD);
  for (let x = -3; x <= 3; x++) for (let y = 3; y <= 8; y++) for (let z = -3; z <= 3; z++) { const d = x * x / 9 + (y - 5.5) ** 2 / 7 + z * z / 9; if (d > 1 || r() < 0.08) continue; v.set(x, y, z, r() < 0.1 && d > 0.55 ? '#ff9a1f' : r() < 0.4 ? P.leafL : P.leaf); }
  return v;
}

export function palm(h = 12, seed = 1, lean = 1) {
  const v = new Vox(), r = rng(seed); let x = 0;
  for (let y = 0; y <= h; y++) { x = Math.round(lean * (y / h) ** 2 * 4); v.set(x, y, 0, y % 2 ? '#a8763c' : '#8a5a30'); }
  const tx = x, ty = h + 1; v.box(tx - 1, ty - 1, -1, tx, ty - 1, 0, '#6b3e1f');
  for (let a = 0; a < 7; a++) { const ang = a / 7 * Math.PI * 2 + r(); const dx = Math.cos(ang), dz = Math.sin(ang);
    for (let i = 1; i <= 6; i++) { const yy = ty + Math.round(1.6 - 0.12 * (i - 2.5) ** 2 * 1.2); v.set(tx + Math.round(dx * i), yy, Math.round(dz * i), i > 4 ? P.leafL : P.leaf); if (i > 2) v.set(tx + Math.round(dx * i), yy - 1, Math.round(dz * i), P.leafD); } }
  v.set(tx, ty, 0, P.leafL);
  return v;
}

/** Plastered Andalusian house with terracotta shingle roof, ivy and window boxes. Front faces +z. */
export function house({ w = 9, d = 7, h = 8, seed = 1, wall = P.plaster, lit = true } = {}) {
  const v = new Vox(), r = rng(seed);
  for (let x = 0; x < w; x++) for (let y = 0; y < h; y++) for (let z = 0; z < d; z++) {
    const shell = x === 0 || x === w - 1 || z === 0 || z === d - 1; if (!shell) continue;
    let c = (hash3(x, y, z + seed) < 0.18) ? P.plasterD : wall;
    if (y === 0) c = P.stoneD;
    const corner = (x === 0 || x === w - 1) && (z === 0 || z === d - 1); if (corner) c = P.woodD;
    if (y === h - 1) c = P.woodD;
    v.set(x, y, z, c);
  }
  // windows + door on the front (+z)
  const fz = d - 1;
  for (let x = 2; x < w - 2; x += 3) for (const y0 of h > 9 ? [2, 6] : [3]) { if (y0 + 2 >= h - 1) continue; const win = lit && r() < 0.6;
    v.box(x, y0, fz, x + 1, y0 + 1, fz, win ? P.lamp : '#2b3a5c', win); v.box(x, y0 - 1, fz + 1, x + 1, y0 - 1, fz + 1, P.woodD);
    v.set(x, y0, fz + 1 + 1, r() < 0.5 ? P.red : '#ff6fa8'); v.set(x + 1, y0, fz + 2, P.leafL); }
  const dx = Math.floor(w / 2); v.box(dx, 1, fz, dx, 2, fz, P.woodD); v.set(dx, 3, fz, P.woodD);
  // gable roof along x with alternating shingle rows
  const rh = Math.ceil(d / 2) + 1;
  for (let k = 0; k <= rh; k++) for (let x = -1; x <= w; x++) for (const z of [k - 1, d - k]) { if (z < -1 || z > d) continue; const y = h + k; const c = (k + (x >> 1)) % 2 ? P.roof : (k % 2 ? P.roofD : P.roofL); v.set(x, y, z, c); if (x === -1 || x === w) v.set(x, y, z, P.roofD); }
  for (let k = 0; k <= rh; k++) for (let z = k; z <= d - 1 - k; z++) { v.set(0, h + k, z, wall); v.set(w - 1, h + k, z, wall); }
  if (r() < 0.8) v.box(w - 3, h + 1, 1, w - 3, h + rh + 1, 1, P.stoneD);    // chimney
  // ivy creeping up a side
  const ivyX = r() < 0.5 ? 0 : w - 1, side = ivyX ? 1 : -1;
  for (let y = 0; y < h + 1; y++) for (let z = 0; z < d; z++) if (hash3(ivyX, y, z + seed * 7) < 0.55 - y / (h * 1.6)) v.set(ivyX + side, y, z, hash3(y, z, seed) < 0.5 ? P.leaf : P.leafL);
  return v;
}

/** Giralda-style bell tower. */
export function tower(h = 34) {
  const v = new Vox();
  for (let y = 0; y < h; y++) for (let x = 0; x < 7; x++) for (let z = 0; z < 7; z++) { if (x > 0 && x < 6 && z > 0 && z < 6) continue;
    let c = (x + y + z) % 5 === 0 ? '#c9935a' : '#e0b070'; if (y % 6 === 0) c = '#f0d8a8'; if ((y % 6 === 3) && (x === 3 || z === 3)) c = '#5a3218'; v.set(x, y, z, c); }
  for (let y = h; y < h + 6; y++) for (let x = 1; x < 6; x++) for (let z = 1; z < 6; z++) { if (x > 1 && x < 5 && z > 1 && z < 5 && y < h + 5) { if (y === h + 2) v.set(x, y, z, P.gold, true); continue; } if ((x === 3 || z === 3) && y > h && y < h + 4) continue; v.set(x, y, z, '#f4e2b8'); }
  v.box(2, h + 6, 2, 4, h + 7, 4, '#f4e2b8'); v.box(3, h + 8, 3, 3, h + 10, 3, P.gold);
  return v;
}

export function lanternPost() { const v = new Vox(); v.box(0, 0, 0, 0, 7, 0, P.ink); v.box(-1, 8, -1, 1, 8, 1, P.ink); v.set(0, 9, 0, P.lamp, true); v.box(-1, 10, -1, 1, 10, 1, P.ink); return v; }

/** Bunting between two points (voxel coords). */
export function bunting(v, a, b, sag = 3) {
  const cols = [P.red, P.yellow, '#3b82f6', '#ffffff', '#3fbf4a', '#ff6fa8']; const n = Math.round(Math.hypot(b[0] - a[0], b[2] - a[2]));
  for (let i = 0; i <= n; i++) { const k = i / n; const x = a[0] + (b[0] - a[0]) * k, z = a[2] + (b[2] - a[2]) * k, y = a[1] + (b[1] - a[1]) * k - sag * 4 * k * (1 - k);
    v.set(x, y, z, '#3b2a1c'); if (i % 2 === 0 && i > 0 && i < n) { const c = cols[(i / 2) % cols.length]; v.set(x, y - 1, z, c); v.set(x, y - 2, z, c); } }
}

export function barrel() { const v = new Vox(); v.box(0, 0, 0, 1, 2, 1, P.woodL); v.box(0, 1, 0, 1, 1, 1, P.woodD); return v; }
export function gull() { const v = new Vox(); v.box(0, 0, 0, 2, 1, 0, '#ffffff'); v.set(3, 1, 0, '#ffffff'); v.set(4, 1, 0, '#ffb020'); v.set(3, 2, 0, '#ffffff'); v.box(1, 2, -1, 1, 2, 1, '#d8dce8'); v.set(-1, 1, 0, '#9aa0b4'); v.set(1, -1, 0, '#ffb020'); return v; }
export function penguin() { const v = new Vox(); v.box(0, 0, 0, 1, 4, 1, P.ink); v.box(0, 1, 1, 1, 3, 1, '#ffffff'); v.box(0, 4, 0, 1, 5, 1, P.ink); v.set(0, 4, 2, '#ffb020'); v.set(0, 0, 2, '#ffb020'); v.set(1, 0, 2, '#ffb020'); return v; }

/** Instanced voxel ocean with GPU waves; returns { mesh, uniforms, heightAt(x,z,t) } in world units. */
export function ocean({ x0, x1, z0, z1, y = 0, cell = 1, color = P.water, opacity = 0.82, amp = 0.35 } = {}) {
  const nx = Math.round((x1 - x0) / cell), nz = Math.round((z1 - z0) / cell);
  const geo = new THREE.BoxGeometry(cell, 4 * cell, cell); geo.translate(0, -2 * cell, 0);
  const mat = new THREE.MeshStandardMaterial({ color, transparent: true, opacity, roughness: 0.18, metalness: 0.05, emissive: new THREE.Color('#0b5fb0'), emissiveIntensity: 0.55 });
  const uniforms = { uTime: { value: 0 }, uAmp: { value: amp }, uCell: { value: cell } };
  mat.onBeforeCompile = (sh) => { Object.assign(sh.uniforms, uniforms);
    sh.vertexShader = 'uniform float uTime; uniform float uAmp; uniform float uCell; varying float vCrest;\n' + sh.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>
      vec3 ip = vec3(instanceMatrix[3][0], instanceMatrix[3][1], instanceMatrix[3][2]);
      float wv = sin(ip.x*0.32 + uTime*1.6)*0.6 + sin(ip.z*0.45 - uTime*1.2 + ip.x*0.17)*0.4 + sin((ip.x+ip.z)*0.9 + uTime*2.3)*0.18;
      float hgt = floor(wv * uAmp * 4.0 / uCell + 0.5) * uCell * 0.25;
      transformed.y += hgt; vCrest = smoothstep(0.75, 1.05, wv) * step(0.82, fract(sin(dot(ip.xz, vec2(12.9898,78.233)))*43758.5453));`);
    sh.fragmentShader = 'varying float vCrest;\n' + sh.fragmentShader.replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
      totalEmissiveRadiance += vec3(0.35,0.6,0.8) * vCrest * 0.35; diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.85,0.96,1.0), vCrest*0.35);`); };
  const mesh = new THREE.InstancedMesh(geo, mat, nx * nz); const m = new THREE.Matrix4(); let i = 0;
  const col = new THREE.Color(); const c1 = new THREE.Color(color), c2 = new THREE.Color(P.waterD);
  for (let a = 0; a < nx; a++) for (let b = 0; b < nz; b++) { m.makeTranslation(x0 + (a + 0.5) * cell, y, z0 + (b + 0.5) * cell); mesh.setMatrixAt(i, m); col.copy(c1).lerp(c2, hash3(a, b, 9) * 0.35); mesh.setColorAt(i, col); i++; }
  mesh.receiveShadow = true;
  const heightAt = (x, z, t) => { const wv = Math.sin(x * 0.32 + t * 1.6) * 0.6 + Math.sin(z * 0.45 - t * 1.2 + x * 0.17) * 0.4 + Math.sin((x + z) * 0.9 + t * 2.3) * 0.18; return y + Math.floor(wv * amp * 4 / cell + 0.5) * cell * 0.25; };
  return { mesh, uniforms, heightAt };
}

/** Soft gradient sky texture. */
export function skyTexture(top = '#7cc4ff', bottom = '#ffe7c2') {
  const c = document.createElement('canvas'); c.width = 4; c.height = 256; const g = c.getContext('2d'); const gr = g.createLinearGradient(0, 0, 0, 256);
  gr.addColorStop(0, top); gr.addColorStop(1, bottom); g.fillStyle = gr; g.fillRect(0, 0, 4, 256); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
}

/** Cloud puff. */
export function cloud(seed = 1, s = 6, color = '#ffffff') {
  const v = new Vox(), r = rng(seed); for (let i = 0; i < 5; i++) { const cx = (r() - 0.5) * s * 1.6, cy = r() * s * 0.3, cz = (r() - 0.5) * s * 0.6, rr = s * (0.35 + r() * 0.3);
    for (let x = -rr; x <= rr; x++) for (let y = -rr; y <= rr; y++) for (let z = -rr; z <= rr; z++) if (x * x + y * y * 1.8 + z * z <= rr * rr && y > -rr * 0.4) v.set(cx + x, cy + y, cz + z, y > 0 ? color : '#dfe8f6'); }
  return v;
}

export { toObject, Vox, rng, hash3 };

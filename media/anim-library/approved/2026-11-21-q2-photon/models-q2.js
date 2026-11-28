// Q2 (light from the Sun) voxel models: Sun, rocky planets, Earth with clouds, photon. Read-only use of voxel.js.
import * as THREE from 'three';
import { Vox, mesh, hash3, rng } from './voxel.js';

// smooth 3D value noise (deterministic) for granulation / continents
const sm = (k) => k * k * (3 - 2 * k);
export function vnoise(x, y, z, seed = 0) {
  const xi = Math.floor(x), yi = Math.floor(y), zi = Math.floor(z), xf = sm(x - xi), yf = sm(y - yi), zf = sm(z - zi);
  const h = (a, b, c) => hash3(a + seed * 131, b - seed * 71, c + seed * 17);
  const l = (a, b, k) => a + (b - a) * k;
  return l(l(l(h(xi, yi, zi), h(xi + 1, yi, zi), xf), l(h(xi, yi + 1, zi), h(xi + 1, yi + 1, zi), xf), yf),
           l(l(h(xi, yi, zi + 1), h(xi + 1, yi, zi + 1), xf), l(h(xi, yi + 1, zi + 1), h(xi + 1, yi + 1, zi + 1), xf), yf), zf);
}
export const fbm = (x, y, z, seed = 0, oct = 3) => { let s = 0, a = 0.5, f = 1, n = 0; for (let i = 0; i < oct; i++) { s += a * vnoise(x * f, y * f, z * f, seed + i); n += a; a *= 0.5; f *= 2; } return s / n; };

/** Voxel shell of a sphere: calls color(x,y,z,nx,ny,nz) for each voxel with |p| in [R-th, R]. */
export function sphere(R, color, th = 2.2) {
  const v = new Vox(); const r = Math.ceil(R);
  for (let x = -r; x <= r; x++) for (let y = -r; y <= r; y++) for (let z = -r; z <= r; z++) {
    const d = Math.hypot(x, y, z); if (d > R || d < R - th) continue; const c = color(x, y, z, x / (d || 1), y / (d || 1), z / (d || 1)); if (c) v.set(x, y, z, c.hex || c, !!c.glow);
  }
  return v;
}

/** Bake simple per-face shading into an emissive (unlit) voxel geometry so blocks still read as cubes. */
export function faceShade(geo, { top = 1, bottom = 0.7, side = 0.86, front = 0.95 } = {}) {
  const n = geo.attributes.normal, c = geo.attributes.color;
  for (let i = 0; i < n.count; i++) { const ny = n.getY(i), nz = n.getZ(i);
    const k = ny > 0.5 ? top : ny < -0.5 ? bottom : nz > 0.5 ? front : side; c.setXYZ(i, c.getX(i) * k, c.getY(i) * k, c.getZ(i) * k); }
  c.needsUpdate = true; return geo;
}

// ---------- the Sun: hot granulated voxel ball, rendered unlit (it IS the light) ----------
const SUN = ['#fff4b8', '#ffe066', '#ffd23f', '#ffc21a', '#ffa318', '#ff8a1f', '#f06a1a'];
export function sunVox(R = 16) {
  return sphere(R, (x, y, z, nx, ny, nz) => {
    const g = fbm(x * 0.34 + 7, y * 0.34, z * 0.34, 3, 3);              // granulation
    const limb = Math.max(0, nz);                                        // limb darkening: hot white-yellow centre, orange rim
    const spot = fbm(x * 0.2 + 40, y * 0.2, z * 0.2, 9, 2); if (spot > 0.73 && limb > 0.35 && Math.abs(ny) < 0.5) return spot > 0.78 ? '#9c3a18' : '#d0561a';
    const k = Math.min(SUN.length - 1, Math.max(0, Math.round((1 - limb ** 0.8) * 5.6 + (0.5 - g) * 3.4 + (hash3(x, y, z) - 0.5) * 0.8)));
    return SUN[k];
  }, 2.6);
}
/** Solar prominence: a voxel arc of glowing plasma rooted on the limb, in local space (x outward). */
export function prominence(h = 7, w = 8, seed = 1) {
  const v = new Vox(); const r = rng(seed);
  for (let i = 0; i <= 60; i++) { const a = i / 60 * Math.PI; const x = Math.sin(a) * h, y = Math.cos(a) * w * 0.5;
    const hot = Math.sin(a); const c = hot > 0.85 ? '#fff1a8' : hot > 0.5 ? '#ffb340' : '#ff8a1f';
    for (const [dx, dy] of [[0, 0], [1, 0], [0, 1]]) v.set(x + dx, y + dy, 0, c, true);
    if (r() < 0.3) v.set(x + 1, y, r() < 0.5 ? 1 : -1, '#ff6a2a', true); }
  return v;
}
// ---------- rocky planets ----------
export function rockyVox(R, pal, seed = 1) {
  return sphere(R, (x, y, z) => { const n = fbm(x * 0.5, y * 0.5, z * 0.5, seed, 2); return pal[Math.min(pal.length - 1, Math.floor(n * pal.length * 1.15))]; }, 2);
}
export const MERCURY = ['#6f7488', '#8a8fa2', '#9aa0b4', '#b8bdcc'];
export const VENUS = ['#d89a4a', '#e8b86a', '#f2d48a', '#f6e2a8', '#fff0c8'];

// ---------- Earth: oceans in the site's sea blues, voxel continents, ice caps; clouds as a separate shell ----------
export function earthVox(R = 8) {
  return sphere(R, (x, y, z, nx, ny, nz) => {
    if (Math.abs(ny) > 0.88) return hash3(x, y, z) < 0.25 ? '#c8ecff' : '#f4f8ff';
    if (Math.hypot(x, y, z) > R - 1.1 && Math.abs(ny) < 0.8 && fbm(x * 0.3 + 50, y * 0.9, z * 0.3, 33, 2) > 0.67) return hash3(x, y, z) < 0.3 ? '#e6eefc' : '#ffffff';   // clouds, painted flush
    const n = fbm(x * 0.15 + 3, y * 0.17 + 11, z * 0.15, 21, 3);
    if (n > 0.55) { const h = fbm(x * 0.4, y * 0.4, z * 0.4, 5, 2);
      if (Math.abs(ny) < 0.3 && h > 0.6) return '#f2d48a';             // desert belt
      return n > 0.64 ? '#3f9a2c' : h < 0.42 ? '#86dc4e' : '#5cc23a'; }
    if (n > 0.52) return '#4fcdf6';                                       // shallows
    return hash3(x, y, z) < 0.5 ? '#1fb2f0' : '#139ee6';
  }, 2.2);
}
/** Thin cloud streaks hugging the surface (one voxel thick, banded by latitude). */
export function cloudShell(R = 9) {
  return sphere(R, (x, y, z, nx, ny) => { const n = fbm(x * 0.3 + 50, y * 0.9, z * 0.3, 33, 2); return n > 0.66 && Math.abs(ny) < 0.8 ? '#ffffff' : null; }, 0.9);
}

// ---------- glow helpers (valid premultiplied output so it composites over the page sky on every browser) ----------
let _glowTex = null;
export function glowTexture() {
  if (_glowTex) return _glowTex;
  const s = 128, c = document.createElement('canvas'); c.width = c.height = s; const g = c.getContext('2d');
  const r = g.createRadialGradient(s / 2, s / 2, 0, s / 2, s / 2, s / 2);
  r.addColorStop(0, 'rgba(255,255,255,1)'); r.addColorStop(0.18, 'rgba(255,255,255,0.55)'); r.addColorStop(0.45, 'rgba(255,255,255,0.16)'); r.addColorStop(1, 'rgba(255,255,255,0)');
  g.fillStyle = r; g.fillRect(0, 0, s, s); _glowTex = new THREE.CanvasTexture(c); _glowTex.colorSpace = THREE.SRGBColorSpace; return _glowTex;
}
export function glowMaterial(color, opacity = 1) {
  return new THREE.SpriteMaterial({ map: glowTexture(), color: new THREE.Color(color), opacity, transparent: true, depthWrite: false, depthTest: true, toneMapped: false,
    blending: THREE.CustomBlending, blendEquation: THREE.AddEquation, blendSrc: THREE.SrcAlphaFactor, blendDst: THREE.OneFactor, blendSrcAlpha: THREE.OneFactor, blendDstAlpha: THREE.OneFactor });
}
export function glowSprite(color, size, opacity = 1) { const s = new THREE.Sprite(glowMaterial(color, opacity)); s.scale.set(size, size, 1); return s; }

/** Unlit mesh of a voxel model (for self-luminous things), with baked AO + face shading. */
export function emissiveObject(vox, opts = {}, shade) {
  const { solid, glow } = mesh(vox, opts); const g = new THREE.Group();
  for (const geo of [solid, glow]) if (geo) { faceShade(geo, shade); g.add(new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ vertexColors: true, toneMapped: false }))); }
  return g;
}

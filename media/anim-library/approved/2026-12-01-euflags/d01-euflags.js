// Dec 1 (Kytheros Day 22) Q2: how many countries are in the European Union?
// Brussels at dusk: the Berlaymont (European Commission HQ: the long glass-louvred X-plan block with its giant EU-flag banner) behind
// a plaza row of flagpoles. One EU flag (blue, circle of 12 gold stars) runs up a pole per count tick, the row scrolling left so the
// newest flag is always centre-right; raised flags wave. On the guess the last flag snaps open at the top and a ring of gold stars
// bursts from it. Count UP 0 -> guess. Flag meshes are a recycled pool; above 40 the row's scroll is capped (count still runs to the guess).
import { Vox, hash3 } from './voxel.js';
import { rig, counter, seg, smooth, clamp01, pulse, lerp } from './n27-rig.js';

export const UNIT = 'COUNTRIES';
const D = 3.45, OUT0 = 3.12, S = 0.5, SP = 17, POOL = 14, VCAP = 40;
const BLUE = '#003399', GOLD = '#ffcc00';

function drawFlag(g, w, h) {
  g.fillStyle = BLUE; g.fillRect(0, 0, w, h);
  const cx = w / 2, cy = h / 2, r = h * 0.33;
  for (let i = 0; i < 12; i++) { const a = i / 12 * Math.PI * 2; const x = Math.round(cx + Math.sin(a) * r - 0.5), y = Math.round(cy - Math.cos(a) * r - 0.5);
    g.fillStyle = GOLD; g.fillRect(x - 1, y, 3, 1); g.fillRect(x, y - 1, 1, 3); g.fillStyle = '#ffe680'; g.fillRect(x, y, 1, 1); }
  g.fillStyle = 'rgba(0,0,0,0.12)'; for (let y = 0; y < h; y += 2) g.fillRect(0, y, w, 1);
}
function berlaymontV() {
  const v = new Vox(); const L = '#aeb3bd', LD = '#878d99', GL = '#2e4566', GLD = '#22344f', WIN = '#ffd98a';
  // long louvred slab with a central bay stepping forward and curved end wings
  const slab = (x0, x1, z0, y1) => { for (let x = x0; x <= x1; x++) for (let y = 0; y <= y1; y++) { const louv = y % 3 === 0; const lit = !louv && y > 6 && hash3(x >> 3, y >> 1, 5) > 0.93;
    for (let z = z0 - 2; z <= z0; z++) v.set(x, y, z, z < z0 ? GLD : louv ? (x % 14 === 0 ? LD : L) : lit ? WIN : (x % 14 === 7 ? GLD : GL), lit && z === z0); }
    v.box(x0, y1 + 1, z0 - 2, x1, y1 + 2, z0, LD); v.box(x0 + 3, y1 + 3, z0 - 2, x1 - 3, y1 + 6, z0 - 1, '#7e848e'); };
  slab(-210, -40, -6, 54); slab(40, 210, -6, 54); slab(-40, 40, 0, 60);
  for (let x = -40; x <= 40; x++) for (let y = 0; y <= 60; y++) if (x === -40 || x === 40) v.set(x, y, 1, LD);
  // giant EU banner on the central bay
  for (let x = -14; x <= 14; x++) for (let y = 14; y <= 52; y++) v.set(x, y, 2, BLUE);
  for (let i = 0; i < 12; i++) { const a = i / 12 * Math.PI * 2; const x = Math.round(Math.sin(a) * 10), y = Math.round(33 + Math.cos(a) * 10);
    v.set(x, y, 3, GOLD, true); v.set(x - 1, y, 3, GOLD, true); v.set(x + 1, y, 3, GOLD, true); v.set(x, y - 1, 3, GOLD, true); v.set(x, y + 1, 3, GOLD, true); }
  // ground floor colonnade + entrance canopy
  for (let x = -210; x <= 210; x += 6) v.box(x, 0, 1, x + 1, 6, 2, LD);
  v.box(-20, 7, 1, 20, 8, 8, '#e4e6ea');
  return v;
}
function plazaV() {
  const v = new Vox();
  for (let x = -150; x <= 150; x++) for (let z = -60; z <= 70; z++) { const c = (x % 8 === 0 || z % 8 === 0) ? '#8a8578' : hash3(x >> 2, 1, z >> 2) > 0.5 ? '#a49e90' : '#9a9486'; v.set(x, -1, z, c); }
  for (let x = -150; x <= 150; x++) { v.set(x, 0, 18, '#c6c0b0'); v.set(x, 0, 19, '#b6b0a0'); }   // kerb line the poles stand on
  // clipped box hedges in planters along the front, with gaps
  for (let x = -150; x <= 150; x++) { if (((x % 40) + 40) % 40 > 30) continue; for (let y = 0; y <= 5; y++) for (let z = 44; z <= 50; z++) v.set(x, y, z, y < 2 ? '#6e6a60' : hash3(x, y, z) > 0.6 ? '#3f6a3a' : hash3(x, y, z) > 0.3 ? '#355e32' : '#4a7a42'); }
  return v;
}
function poleV() { const v = new Vox(); v.box(-1, 0, -1, 1, 1, 1, '#9aa0a8'); v.box(0, 2, 0, 0, 52, 0, '#e8ecf0'); v.box(-1, 53, -1, 1, 54, 1, '#f2d060'); return v; }

export function createScene({ canvas, W, H, from = 0, to, lite }) {
  const R = rig({ canvas, W, H, lite, VW: 100, exposure: 1.05, envI: 0.35, ao: 0.4 }); const { THREE, scene } = R;
  const cnt = counter({ from, to, c0: 0.3, c1: 2.6 }); const HIT = cnt.c1;
  const span = Math.max(0, to - from); const vScale = span > VCAP ? VCAP / span : 1;   // visual flags per count unit
  const bld = R.vobj(berlaymontV(), { scale: S }); bld.position.set(0, 0, -40); scene.add(bld);
  const plaza = R.vobj(plazaV(), { scale: S }); scene.add(plaza);
  // flag texture + geometry (one shared texture, each flag its own wavy plane)
  const FT = R.canvasTex(36, 24); FT.t.magFilter = THREE.NearestFilter; FT.t.minFilter = THREE.NearestFilter; FT.t.generateMipmaps = false; drawFlag(FT.g, 36, 24); FT.t.needsUpdate = true;
  const fMat = new THREE.MeshStandardMaterial({ map: FT.t, side: THREE.DoubleSide, roughness: 0.75 }); R.disposables.push(fMat);
  const FW = 15, FH = 10, SX = 12, SY = 6;
  const poleObjG = R.geoOf(poleV(), { scale: S });
  const poles = Array.from({ length: POOL }, () => { const g = new THREE.Group(); const p = R.objOf(poleObjG); g.add(p);
    const geo = new THREE.PlaneGeometry(FW, FH, SX, SY); geo.translate(FW / 2, -FH / 2, 0); R.disposables.push(geo); const base = Float32Array.from(geo.attributes.position.array);
    const f = new THREE.Mesh(geo, fMat); f.castShadow = true; f.position.set(0.3, 0, 0); g.add(f); scene.add(g); return { g, f, geo, base }; });
  // lights: low warm sun from the left, cool sky fill, rim
  scene.add(new THREE.HemisphereLight('#cfe0ff', '#5a4a3a', 0.75));
  const key = R.keyLight('#ffd6a0', 1.7, [-60, 45, 60], 70); key.target.position.set(0, 10, 0);
  const rim = new THREE.DirectionalLight('#9ab8ff', 0.5); rim.position.set(60, 40, -40); scene.add(rim);
  const sunGlow = R.glow('#ffb870', 110, 0.18); sunGlow.position.set(-70, 22, -60);
  // star burst on the guess (gold, additive), sparkle trail on each raise
  const glints = Array.from({ length: POOL }, () => R.glow('#ffe58a', 7, 0));
  const burst = R.particles(36, '#ffd84a', 3.4, 1); const bpos = burst.geometry.attributes.position;
  const dir = new THREE.Vector3(0.18, 0.26, 1).normalize(); const pS = (i) => hash3(i, 4, 11);
  const X0 = 10;   // world x of flag 1 (flag 2, the newest once the row scrolls, sits at X0 + SP)
  function update(t) {
    const cf = cnt.cntAt(t), count = Math.min(to, Math.max(from, Math.round(cf))); const ts = t - HIT; const fr = cnt.frac(t);
    const vf = (cf - from) * vScale, vTo = span * vScale;   // visual flag progress
    const scroll = Math.max(0, vf - 1);                       // row scrolls once two flags are up: the newest stays centre-right
    const xOf = (i, sc) => X0 + (i - 1 - sc) * SP;
    for (let k = 0; k < POOL; k++) {
      // pool slot k shows flag index i (1-based) closest to the focus window
      const first = Math.floor(scroll) - 6; let i = first + ((k - first) % POOL + POOL) % POOL; if (i < first) i += POOL;
      const P = poles[k]; const x = xOf(i, scroll);
      P.g.position.set(x, 0.6, 9.5); P.g.visible = x > -60 && x < 70;
      // raise amount: flag i goes up while vf passes i-1 -> i (ease), last flag fully up exactly at the guess
      const up = i >= 1 && i <= vTo ? smooth(clamp01(vf - (i - 1))) : 0; const top = 26.6;
      P.f.visible = up > 0.01; P.f.position.y = lerp(4 + FH, top, up);
      const arrive = i >= 1 && i <= vTo ? vf - i : -1; const gl = glints[k]; gl.position.set(x, 27.6, 10.5); gl.material.opacity = arrive >= 0 ? 0.9 * Math.exp(-5 * arrive) : 0; gl.scale.setScalar(1 + 0.8 * clamp01(arrive * 3));
      // wave: flags that are up flutter; a raising flag hangs limp until it's high
      const open = up >= 1 ? 1 : up * 0.6; const snap = i === Math.round(vTo) && ts > 0 ? pulse(ts, 5) : 0; const pos = P.geo.attributes.position;
      for (let j = 0; j < pos.count; j++) { const bx = P.base[j * 3], by = P.base[j * 3 + 1]; const u = bx / FW;
        const w = Math.sin(bx * 0.55 - t * 7.5 + i * 1.7) * 1.1 * u * (0.5 + 0.5 * open) + snap * Math.sin(bx * 0.9 - ts * 30) * 1.2 * u;
        const droop = (1 - open) * u * u * 5.5; pos.setXYZ(j, bx * (0.6 + 0.4 * open), by - droop + Math.sin(bx * 0.4 - t * 6 + i) * 0.25 * u, w); }
      pos.needsUpdate = true; P.geo.computeVertexNormals();
    }
    // camera: gentle drift right with the row, small kick on the guess
    const kick = ts > 0 ? 0.3 * Math.exp(-9 * ts) * Math.sin(ts * 50) : 0;
    R.look(4 + 3 * smooth(seg(t, 0, 3.4)) + kick, 21 - 2 * smooth(seg(t, 0, 1)), 0, lerp(1.75, 1.6, smooth(seg(t, 0, 1.2))), dir);
    bld.position.x = -Math.min(scroll * SP * 0.06, 22);   // slow parallax (capped so the HQ never leaves the frame)
    sunGlow.material.opacity = 0.14 + 0.06 * fr;
    // burst from the last flag on the guess
    const lastX = xOf(Math.max(1, Math.round(vTo)), Math.max(0, vTo - 1)) + FW * 0.5;
    for (let n = 0; n < 36; n++) { const u = ts > 0.05 ? ts - 0.05 : -1; if (u < 0 || vTo < 1) { bpos.setXYZ(n, 0, -999, 0); continue; } const a = n / 36 * Math.PI * 2 + pS(n) * 0.3, sp = 18 + pS(n + 9) * 14;
      bpos.setXYZ(n, lastX + Math.cos(a) * sp * u, 22 + Math.sin(a) * sp * u - 10 * u * u, 14); }
    bpos.needsUpdate = true; burst.material.opacity = ts > 0.05 ? Math.max(0, 1 - (ts - 0.05) * 1.6) : 0;
    return { count, settle: ts > 0 ? Math.exp(-6 * ts) * Math.sin(ts * 14) : 0, fadeIn: seg(t, 0, 0.2), fadeOut: seg(t, OUT0, D) };
  }
  update(0);
  return { D, update, render: R.render, degrade: R.degrade, dispose: R.dispose };
}

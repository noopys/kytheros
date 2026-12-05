// Dec 1 (Kytheros Day 22) Q5: how many islands make up the Philippines, by the official national count?
// The Philippine archipelago seen from above at dusk (real Natural Earth 1:50m coastlines rasterised into voxels): the islands
// burst up out of the sea in order of size, Luzon, Mindanao, Samar, Negros, Palawan, Panay..., each with a foam ring, then a
// sprinkle of islets. The flag of the Philippines (sun and three stars) unfurls over Manila once Luzon is up. On the guess a gold
// shimmer sweeps the whole chain. Count UP 0 -> guess. Up to 48 named landmasses then up to 360 islets (meshes capped; count
// still runs to the guess). Islands never encode the real count.
import { Vox, hash3 } from './voxel.js';
import { rig, counter, seg, smooth, clamp01, pulse, lerp } from './n27-rig.js';

export const UNIT = 'ISLANDS';
const D = 3.45, OUT0 = 3.12, S = 0.98, ISLETS = 360;
const MAP = [
  '..............................].............................',
  '............................................................',
  '...............................\\............................',
  '............................................................',
  '............................................................',
  '............................................................',
  '............................................................',
  '............................................................',
  '............................................................',
  '............................T...............................',
  '..........................[.................................',
  '..............................R.............................',
  '............................................................',
  '............................................................',
  '.......................00000................................',
  '.......................0000000..0...........................',
  '......................00000000000...........................',
  '......................00000000000...........................',
  '......................00000000000...........................',
  '.....................00000000000............................',
  '.....................000000000000...........................',
  '......................00000000000...........................',
  '......................000000000000..........................',
  '......................0000000000000.........................',
  '.....................0000000000000..........................',
  '.....................0000000000000..........................',
  '.....................000000000000...........................',
  '.....................000000000000...........................',
  '.....................000000000000...........................',
  '..................00.0000000000.............................',
  '..................00000000000...............................',
  '..................00000000000...............................',
  '..................00000000000...............................',
  '...................000000000................................',
  '...................000000000................................',
  '...................000000000................................',
  '...................0000000000.CC............................',
  '....................000000000...............................',
  '.....................00..0000...............................',
  '.....................00..0000...............................',
  '........................000000..............................',
  '.......................0000000.S.0000.......................',
  '.......................00000000.S00000.0.....;..............',
  '....................P...00000..000..00..000..;;.............',
  '..........................00....000..00000..;;;.............',
  '...............................>..0...0000..................',
  '......................66666...>>...0...000..................',
  '......................666666...>........000.................',
  '.......................66666.........I..0000................',
  '........................6666................0...............',
  '........................6666...............00...............',
  '.........................666....._..........................',
  '.........................666...A..GG...::.L...333333........',
  '..................=.......6....A.......::::...3333333.......',
  '...................==..................:..::...333333.......',
  '..................E.......................::.....3333.......',
  '...............................44.................333.......',
  '................................444...........FF.W333.......',
  '.................U..............4444444.......7...3333......',
  '................................4444444...X...7777.333......',
  '...............5................444444.........7777.333.....',
  '...............5................44444..2.......7777.........',
  '..............55...............44444..222..8.....7..........',
  '...............55..............444.D.2222..8..^..77.........',
  '..............555.J............4...D.222..88.....77.........',
  '.............55......................222..88.....777........',
  '............55.......................222.8.......7...@......',
  '...........55.......................222.88..9999...Q..@.....',
  '..........5.......................22222.88.99999........H...',
  '.........55.......................22222.8..9999......1..Z...',
  '........55.........................2222.8............11.....',
  '.......555..........................2222.............111....',
  '......555............................222.K......N....11111..',
  '.....55..............................................11111..',
  '....555..........................................1.1111111..',
  '...55............................................111111111..',
  '..55....................................11....1..11111111...',
  '......................................11111...1111111111111.',
  '..Y...................................11111..11111111111111.',
  '...................................111111111111111111111111.',
  'M................................11111111111111111111111111.',
  '................................111111111.11111111111111111.',
  '................................11...1.11...1111111111111111',
  '................................11...V.......111111111111111',
  '................................1............111111111111111',
  '...............................11...........1111111111..1111',
  '...............................11...........111111111.O.111.',
  '............................................111111111....1..',
  '..............................<<<...........111111111....1..',
  '...............................<<...........1111111111...1..',
  '.............................................111111111......',
  '..............................................11111111......',
  '.........................??.....................111.11......',
  '....................................................11......',
  '....................................................1.......',
  '............................................................',
  '............................................................',
  '...................B........................................',
];
const NY = MAP.length, NX = MAP[0].length;
const idAt = (x, y) => (x < 0 || y < 0 || x >= NX || y >= NY ? 0 : MAP[y].charCodeAt(x) === 46 ? 0 : MAP[y].charCodeAt(x) - 47);

function buildIslands() {
  // distance to the sea (manhattan, few passes) -> relief
  const dist = Array.from({ length: NY }, (_, y) => Array.from({ length: NX }, (_, x) => (idAt(x, y) ? 99 : 0)));
  for (let pass = 0; pass < 6; pass++) for (let y = 0; y < NY; y++) for (let x = 0; x < NX; x++) if (dist[y][x]) {
    const m = Math.min(y > 0 ? dist[y - 1][x] : 0, y < NY - 1 ? dist[y + 1][x] : 0, x > 0 ? dist[y][x - 1] : 0, x < NX - 1 ? dist[y][x + 1] : 0); dist[y][x] = Math.min(dist[y][x], m + 1); }
  const isl = new Map();
  for (let y = 0; y < NY; y++) for (let x = 0; x < NX; x++) { const id = idAt(x, y); if (!id) continue;
    if (!isl.has(id)) isl.set(id, { id, v: new Vox(), sx: 0, sy: 0, n: 0, h: 0 }); const I = isl.get(id);
    const d = dist[y][x]; const n = hash3(x, y, 3); const h = d <= 1 ? 1 : Math.min(7, 1 + Math.round((d - 1) * 0.9 + n * 1.4));
    const X = x - NX / 2, Z = y - NY / 2;
    const beach = d <= 1 && n > 0.55;
    for (let k = -3; k <= h; k++) { const top = k === h; const c = k < 1 ? '#d8c48a' : top ? (beach ? '#e8d6a0' : h <= 2 ? (n > 0.5 ? '#5cb04e' : '#52a446') : h <= 4 ? (n > 0.5 ? '#3a8a3e' : '#347e38') : h <= 6 ? (n > 0.5 ? '#2a6e34' : '#26662f') : '#7a8a5a') : '#4a6e34';
      I.v.set(X, k, Z, c); }
    I.sx += X; I.sy += Z; I.n++; I.h = Math.max(I.h, h); }
  const list = [...isl.values()].sort((a, b) => a.id - b.id); list.forEach((I) => { I.cx = I.sx / I.n; I.cz = I.sy / I.n; });
  // islet candidates: sea cells next to land, deterministic shuffle
  const cand = []; for (let y = 0; y < NY; y++) for (let x = 0; x < NX; x++) { if (idAt(x, y)) continue; let near = 0; for (let dy = -2; dy <= 2; dy++) for (let dx = -2; dx <= 2; dx++) if (idAt(x + dx, y + dy)) near++;
    if (near > 0 && near < 14) cand.push([x - NX / 2, y - NY / 2, hash3(x, y, 77)]); }
  cand.sort((a, b) => a[2] - b[2]);
  return { list, islets: cand.slice(0, ISLETS) };
}
function drawPhFlag(g, w, h) {
  g.fillStyle = '#0038a8'; g.fillRect(0, 0, w, h / 2); g.fillStyle = '#ce1126'; g.fillRect(0, h / 2, w, h / 2);
  g.fillStyle = '#ffffff'; g.beginPath(); g.moveTo(0, 0); g.lineTo(h * 0.866, h / 2); g.lineTo(0, h); g.closePath(); g.fill();
  const sx = h * 0.29, sy = h / 2; g.fillStyle = '#fcd116'; g.beginPath(); g.arc(sx, sy, h * 0.09, 0, 7); g.fill();
  for (let i = 0; i < 8; i++) { const a = i / 8 * Math.PI * 2; g.save(); g.translate(sx, sy); g.rotate(a); g.fillRect(h * 0.1, -h * 0.018, h * 0.08, h * 0.036); g.restore(); }
  for (const [x, y] of [[h * 0.07, h * 0.12], [h * 0.07, h * 0.88], [h * 0.7, h * 0.5]]) { g.beginPath(); for (let i = 0; i < 10; i++) { const r = i % 2 ? h * 0.025 : h * 0.06, a = i / 10 * Math.PI * 2 - Math.PI / 2; g.lineTo(x + Math.cos(a) * r, y + Math.sin(a) * r); } g.closePath(); g.fill(); }
}
function bancaV() { const v = new Vox();
  for (let x = -9; x <= 9; x++) { const w = Math.abs(x) > 6 ? 0 : 1; v.box(x, 0, -w, x, 1, w, x % 3 === 0 ? '#e8e0d0' : '#2a7ab0'); v.set(x, 2, -w - 0, '#f4ecd8'); }
  v.set(-10, 2, 0, '#2a7ab0'); v.set(10, 2, 0, '#2a7ab0'); v.set(11, 3, 0, '#2a7ab0'); v.set(-11, 3, 0, '#2a7ab0');
  for (const s of [-1, 1]) { v.box(-7, 0, s * 6, 7, 0, s * 6, '#c8b088'); v.box(-3, 1, s * 1, -3, 1, s * 6, '#8a6a48'); v.box(4, 1, s * 1, 4, 1, s * 6, '#8a6a48'); }
  v.box(0, 2, 0, 0, 10, 0, '#8a6a48');
  return v; }
function poleV() { const v = new Vox(); v.box(0, 0, 0, 0, 30, 0, '#e8ecf0'); v.box(-1, 31, -1, 1, 32, 1, '#fcd116'); v.box(-1, 0, -1, 1, 0, 1, '#9aa0a8'); return v; }

export function createScene({ canvas, W, H, from = 0, to, lite }) {
  const R = rig({ canvas, W, H, lite, VW: 100, exposure: 1.05, envI: 0.4, ao: 0.35 }); const { THREE, scene } = R;
  const cnt = counter({ from, to, c0: 0.3, c1: 2.6 }); const HIT = cnt.c1;
  const span = Math.max(0, to - from);
  const { list, islets } = buildIslands(); const NB = list.length;
  const Vmax = Math.min(span, NB + islets.length);
  // visual island progress: one island per count for small guesses; for big guesses spread evenly over the count's time
  const vOf = (fr, cf) => (span <= NB ? cf - from : Vmax * (1 - Math.cbrt(Math.max(0, 1 - fr))));
  const world = new THREE.Group(); scene.add(world);
  const isles = list.map((I) => { const o = R.vobj(I.v, { scale: S }); world.add(o); return { o, I }; });
  // islets: instanced little sand/green cubes
  const im = R.cubes(islets.length, S * 1.1, new THREE.MeshStandardMaterial({ color: '#e2cf96', roughness: 0.8 }), world); R.disposables.push(im.material); im.castShadow = true;
  const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), sc = new THREE.Vector3(), ps = new THREE.Vector3();
  // sea: translucent so rising islands show under the surface first
  const AT = R.canvasTex(128, 128); { const gr = AT.g.createRadialGradient(64, 64, 20, 64, 64, 64); gr.addColorStop(0, '#ffffff'); gr.addColorStop(0.72, '#bbbbbb'); gr.addColorStop(1, '#000000'); AT.g.fillStyle = gr; AT.g.fillRect(0, 0, 128, 128); AT.t.colorSpace = THREE.NoColorSpace; AT.t.needsUpdate = true; }
  const sea = new THREE.Mesh(new THREE.PlaneGeometry(NX * S * 2.2, NY * S * 1.5), new THREE.MeshStandardMaterial({ color: '#1f6b94', roughness: 0.35, metalness: 0.1, transparent: true, opacity: 0.85, alphaMap: AT.t, depthWrite: false }));
  sea.rotation.x = -Math.PI / 2; sea.position.y = 0.55 * S; sea.receiveShadow = true; world.add(sea); R.disposables.push(sea.geometry, sea.material);
  const deep = new THREE.Mesh(new THREE.PlaneGeometry(NX * S * 2.2, NY * S * 1.5), new THREE.MeshBasicMaterial({ color: '#0b2a48', transparent: true, alphaMap: AT.t, depthWrite: false })); deep.rotation.x = -Math.PI / 2; deep.position.y = -3.5 * S; world.add(deep); R.disposables.push(deep.geometry, deep.material);
  // foam rings
  const rings = isles.slice(0, 16).map(() => { const g = R.glow('#ffffff', 10, 0, world); g.rotation.x = -Math.PI / 2; return g; });
  // the flag over Manila (Luzon, id 1)
  const lu = list[0]; const MX = (lu.cx - 3) * S, MZ = (lu.cz + 9) * S;
  const pole = R.vobj(poleV(), { scale: S * 0.9 }); pole.position.set(MX, 2 * S, MZ); world.add(pole);
  const FT = R.canvasTex(96, 48); drawPhFlag(FT.g, 96, 48); FT.t.needsUpdate = true;
  const FW = 15, FH = 7.5; const fgeo = new THREE.PlaneGeometry(FW, FH, 16, 6); fgeo.translate(FW / 2, -FH / 2, 0); R.disposables.push(fgeo); const fbase = Float32Array.from(fgeo.attributes.position.array);
  const fmat = new THREE.MeshStandardMaterial({ map: FT.t, side: THREE.DoubleSide, roughness: 0.8 }); R.disposables.push(fmat);
  const flag = new THREE.Mesh(fgeo, fmat); flag.castShadow = true; pole.add(flag); flag.position.set(0.2, 32 * S * 0.9, 0);
  // a banca (outrigger boat) sailing up the west coast with a little flag
  const boat = R.vobj(bancaV(), { scale: S * 0.9 }); world.add(boat);
  const bflag = new THREE.Mesh(new THREE.PlaneGeometry(4, 2), new THREE.MeshBasicMaterial({ map: FT.t, side: THREE.DoubleSide })); R.disposables.push(bflag.geometry, bflag.material); boat.add(bflag); bflag.position.set(2, 8.2 * S, 0);
  const wake = R.glow('#ffffff', 6, 0.35, world); wake.rotation.x = -Math.PI / 2; wake.scale.set(1.8, 0.6, 1);
  // lights: low warm sun from the west, cool sky fill
  scene.add(new THREE.HemisphereLight('#cfe4ff', '#20384a', 0.8));
  const key = R.keyLight('#ffd8a8', 1.8, [-60, 70, 30], 60); key.target.position.set(0, 0, 0);
  const rim = new THREE.DirectionalLight('#9ec4ff', 0.4); rim.position.set(50, 30, -50); scene.add(rim);
  const shimmer = R.particles(lite ? 40 : 70, '#ffe08a', 2.2, 1); const shp = shimmer.geometry.attributes.position;
  const glint = R.particles(lite ? 20 : 34, '#ffffff', 1.6, 0.5); const glp = glint.geometry.attributes.position;
  const dir = new THREE.Vector3(0.12, 1.15, 1).normalize(); const pS = (i) => hash3(i, 9, 21);
  function update(t) {
    const cf = cnt.cntAt(t), count = Math.min(to, Math.max(from, Math.round(cf))); const ts = t - HIT; const fr = cnt.frac(t);
    const v = Math.min(Vmax, vOf(fr, cf));
    isles.forEach(({ o, I }, k) => { const u = clamp01((v - k) / (span <= NB ? 1 : 3)); const e = u <= 0 ? 0 : 1 - (1 - u) ** 3; const bob = u > 0 && u < 1 ? 0 : 0;
      o.visible = u > 0; o.position.y = lerp(-(I.h + 4) * S, 0, e) + 0.6 * S * Math.sin(Math.PI * u) * (u < 1 ? 1 : 0) + bob;
      if (k < rings.length) { const g = rings[k]; const a = clamp01((v - k) / (span <= NB ? 1 : 3) * 1.3); g.position.set(I.cx * S, 0.7 * S, I.cz * S); g.material.opacity = a > 0 && a < 1.3 ? 0.55 * Math.sin(Math.PI * Math.min(1, a)) : 0; g.scale.setScalar(Math.sqrt(I.n) * 0.35 + 2 * a); } });
    let n = 0; for (let i = 0; i < islets.length; i++) { const u = clamp01((v - NB - i) / 4); const [x, z] = islets[i];
      sc.setScalar(u <= 0 ? 0.0001 : 1); ps.set(x * S, lerp(-2 * S, 0.7 * S, 1 - (1 - u) ** 2), z * S); m4.compose(ps, q, sc); im.setMatrixAt(i, m4); if (u > 0) n++; }
    im.instanceMatrix.needsUpdate = true;
    // flag rises with Luzon then flies
    const fu = clamp01((v - 0.2) / (span <= NB ? 1 : 3)); pole.visible = fu > 0; pole.scale.y = Math.max(0.001, smooth(fu)); 
    const fp = fgeo.attributes.position; const open = smooth(clamp01((fu - 0.5) * 2));
    for (let j = 0; j < fp.count; j++) { const bx = fbase[j * 3], by = fbase[j * 3 + 1]; const u = bx / FW; fp.setXYZ(j, bx * (0.25 + 0.75 * open), by - (1 - open) * u * 4, Math.sin(bx * 0.6 - t * 7) * 0.9 * u); }
    fp.needsUpdate = true; fgeo.computeVertexNormals();
    const bt = t / D; const bx = lerp(-24, -12, bt) * S, bz = lerp(20, 4, bt) * S; boat.position.set(bx, 0.6 * S + 0.15 * Math.sin(t * 4), bz); boat.rotation.set(0.05 * Math.sin(t * 3), 0.9, 0.04 * Math.sin(t * 2.3)); wake.position.set(bx - 5 * S, 0.62 * S, bz + 4 * S);
    // camera: slow push in, gentle orbit
    const kick = ts > 0 ? 0.25 * Math.exp(-9 * ts) * Math.sin(ts * 50) : 0;
    world.rotation.y = lerp(-0.1, 0.06, smooth(seg(t, 0, D)));
    R.look(1 + kick, 0, 4, lerp(1.1, 1.2, smooth(seg(t, 0, 2.8))), dir);
    // sea glints + gold shimmer sweep on the guess (north -> south)
    for (let i = 0; i < glp.count; i++) { const x = (pS(i) - 0.5) * NX * S * 1.2, z = (pS(i + 50) - 0.5) * NY * S * 0.9; glp.setXYZ(i, x, 0.8 * S, z); }
    glp.needsUpdate = true; glint.material.opacity = 0.25 + 0.2 * Math.sin(t * 5);
    for (let i = 0; i < shp.count; i++) { const I = list[Math.floor(pS(i + 7) * Math.min(NB, 12))]; const sweep = ts - 0.05 - (I.cz / NY + 0.5) * 0.4; const a = sweep > 0 && sweep < 0.6 ? Math.sin(Math.PI * sweep / 0.6) : 0;
      shp.setXYZ(i, a > 0 ? (I.cx + (pS(i) - 0.5) * 8) * S : 0, a > 0 ? (3 + 4 * sweep) * S : -999, (I.cz + (pS(i + 3) - 0.5) * 10) * S); }
    shp.needsUpdate = true; shimmer.material.opacity = ts > 0 ? 0.95 : 0;
    return { count, settle: ts > 0 ? Math.exp(-6 * ts) * Math.sin(ts * 14) : 0, fadeIn: seg(t, 0, 0.2), fadeOut: seg(t, OUT0, D) };
  }
  update(0);
  return { D, update, render: R.render, degrade: R.degrade, dispose: R.dispose };
}

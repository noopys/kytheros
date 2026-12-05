// Dec 1 (Kytheros Day 22) Q3: how many points does the maple leaf on Canada's flag have?
// Parliament Hill, Ottawa, at dusk: the floodlit Peace Tower (clock face, copper-green spire) behind a big Maple Leaf flag
// (red-white-red, pixel-drawn) cracking in the wind. The leaf in the white square starts as a smooth red bud; one point punches out
// per count tick (top first, then alternating left/right down the sides), each with a white flick. A Mountie in red serge and
// Stetson stands at attention by the pole and snaps a salute on the guess; maple leaves gust past. Count UP 0 -> guess.
// The leaf is laid out for the player's guess (never the answer); above 48 points the drawing caps at 48 (count still runs to the guess).
import { Vox, hash3 } from './voxel.js';
import { rig, counter, seg, smooth, clamp01, pulse, lerp } from './n27-rig.js';

export const UNIT = 'POINTS';
const D = 3.45, OUT0 = 3.12, S = 0.5, VCAP = 48;
const RED = '#d52b1e', REDD = '#a81f14';
const TW = 128, TH = 64;

// ---------- the flag texture ----------
function drawFlag(g, n, grown) {   // n = spikes in the layout, grown(k) = 0..1 length of spike k
  g.fillStyle = RED; g.fillRect(0, 0, TW, TH); g.fillStyle = '#fbfbf7'; g.fillRect(32, 0, 64, TH);
  const cx = 64, cy = 34, rV = 12.5;   // valley radius
  // spike angles (0 = straight up), symmetric layout; order of appearance: top, then alternating sides downward
  const ang = []; const span = n <= 1 ? 0 : Math.min(2.35, 0.55 + n * 0.19);
  for (let k = 0; k < n; k++) ang.push(n === 1 ? 0 : -span + (2 * span) * k / (n - 1));
  const order = ang.map((a, k) => k).sort((a, b) => Math.abs(ang[a]) - Math.abs(ang[b]) || ang[a] - ang[b]);
  const len = new Array(n).fill(0); order.forEach((k, j) => { len[k] = grown(j); });
  g.fillStyle = RED; g.beginPath();
  // trace the outline from the stem round the top and back: valley-tip-valley...
  const pts = []; const base = Math.PI * 0.86;
  pts.push([cx - 2, cy + 11], [cx - 2, cy + 7]);
  const rT = (a) => 27 * (0.7 + 0.3 * Math.cos(a / 1.3));
  const stepTo = (a, r) => pts.push([cx + Math.sin(a) * r, cy - Math.cos(a) * r]);
  stepTo(-base, rV * 0.8);
  for (let k = 0; k < n; k++) { const a = ang[k]; const prev = k === 0 ? -base : (ang[k - 1] + a) / 2; const next = k === n - 1 ? base : (a + ang[k + 1]) / 2;
    const w = Math.min(0.5, (next - prev) * 0.46);
    stepTo(a - w, rV + 1.5); stepTo(a - w * 0.25, lerp(rV + 2, rT(a) * 0.86, len[k])); stepTo(a, lerp(rV + 2, rT(a), len[k])); stepTo(a + w * 0.25, lerp(rV + 2, rT(a) * 0.86, len[k])); stepTo(a + w, rV + 1.5);
    if (k < n - 1) stepTo(next, rV - (n > 16 ? 0 : 1)); }
  if (n === 0) for (let a = -base; a <= base; a += 0.3) stepTo(a, rV + 1.5);
  stepTo(base, rV * 0.8); pts.push([cx + 2, cy + 7], [cx + 2, cy + 11]);
  g.moveTo(pts[0][0], pts[0][1]); for (const p of pts) g.lineTo(p[0], p[1]); g.closePath(); g.fill();
  g.fillRect(cx - 1.5, cy + 4, 3, 12);   // stem
  // weave shading
  g.fillStyle = 'rgba(0,0,0,0.06)'; for (let y = 0; y < TH; y += 2) g.fillRect(0, y, TW, 1);
  return { ang, order, tip: (j) => { const k = order[j]; const a = ang[k]; const r = rT(a); return [cx + Math.sin(a) * r, cy - Math.cos(a) * r]; } };
}

// ---------- models ----------
function peaceTowerV() {
  const v = new Vox(); const ST = '#c9b48a', STD = '#a8946c', STL = '#e2cfa4', CU = '#5f9e8a', CUD = '#467a68', WIN = '#ffd88a';
  // tower shaft with buttresses and slit windows
  for (let y = 0; y <= 96; y++) for (let x = -9; x <= 9; x++) for (let z = -9; z <= 9; z++) { if (Math.abs(x) < 9 && Math.abs(z) < 9) continue;
    const butt = Math.abs(x) >= 8 && Math.abs(z) >= 8; const slit = !butt && z === 9 && Math.abs(x) <= 1 && y % 14 > 4 && y % 14 < 12 && y < 70;
    v.set(x, y, z, slit ? WIN : butt ? STL : (y % 4 === 0 ? STD : hash3(x, y, z) > 0.85 ? STL : ST), slit); }
  for (const s of [-1, 1]) for (const t of [-1, 1]) for (let y = 0; y <= 100; y++) v.box(s * 10, y, t * 10, s * 10, y, t * 10, y > 96 ? '#d8c69a' : STL);
  // belfry arches + clock faces
  for (let y = 70; y <= 84; y++) for (let x = -6; x <= 6; x++) if (Math.abs(x) % 4 !== 0) v.set(x, y, 9, y > 80 ? STD : '#2a2018');
  for (let y = -6; y <= 6; y++) for (let x = -6; x <= 6; x++) { const r = Math.hypot(x, y); if (r > 6.4) continue; v.set(x, 60 + y, 10, r > 5.4 ? '#d8b040' : '#f8f0d8', r <= 5.4); }
  v.line([0, 60, 11], [0, 64, 11], '#2a2018'); v.line([0, 60, 11], [3, 60, 11], '#2a2018');
  // copper-green spire with dormers and the finial + little flag pole
  for (let y = 97; y <= 140; y++) { const r = Math.max(0, Math.round(10 - (y - 97) * 0.235)); for (let x = -r; x <= r; x++) for (let z = -r; z <= r; z++) { if (Math.abs(x) < r && Math.abs(z) < r) continue; v.set(x, y, z, (x + y) % 5 === 0 ? CUD : CU); } }
  for (const s of [-1, 1]) v.box(s * 5, 101, 7, s * 3, 107, 8, CU);
  v.box(0, 141, 0, 0, 150, 0, '#8a8a8a');
  return v;
}
function centreBlockV() {
  const v = new Vox(); const ST = '#bfa97e', STD = '#9c8862', CU = '#5f9e8a', WIN = '#ffd88a';
  for (let x = -110; x <= 110; x++) for (let y = 0; y <= 34; y++) for (let z = -14; z <= -12; z++) { const lit = z === -12 && y % 9 > 3 && y % 9 < 8 && x % 6 !== 0 && Math.abs(x % 6) > 2 && hash3(x >> 2, y >> 3, 1) > 0.35;
    v.set(x, y, z, lit ? WIN : y % 9 === 0 ? STD : ST, lit); }
  for (let x = -110; x <= 110; x++) for (let k = 0; k <= 8; k++) { if (Math.abs(x % 22) > 14 - k) continue; v.set(x, 35 + k, -13, k > 0 ? CU : STD); }   // green roof gables
  return v;
}
function lawnV() {
  const v = new Vox();
  for (let x = -160; x <= 160; x++) for (let z = -40; z <= 130; z++) { const path = Math.abs(x + 4) < 5; v.set(x, -1, z, path ? (hash3(x, 0, z >> 1) > 0.5 ? '#b8ae98' : '#aaa08a') : hash3(x >> 1, 1, z >> 1) > 0.5 ? '#4a7a3e' : '#43703a'); }
  return v;
}
function poleV() { const v = new Vox(); v.box(-2, 0, -2, 2, 1, 2, '#7a7a80'); v.box(0, 2, 0, 0, 86, 0, '#e8ecf0'); v.box(-1, 87, -1, 1, 88, 1, '#d8b040'); return v; }
// RCMP Mountie in red serge
const SERGE = '#c8102e', SERGED = '#9a0c22', NAVY = '#1a2140', YEL = '#f2c230', BOOT = '#4a2a16', SKIN = '#e0b08a', HAT = '#9a6a3a';
function mountieBody() { const v = new Vox();
  for (const s of [-1, 1]) { v.box(s * 1, 0, -2, s * 4, 3, 2, BOOT); v.box(s * 1, 4, -2, s * 4, 11, 2, BOOT); v.box(s * 1, 12, -2, s * 4, 18, 2, NAVY); v.box(s * 4, 12, -1, s * 4, 18, 0, YEL); }
  v.box(-5, 19, -3, 5, 30, 3, SERGE); v.box(-5, 19, -3, 5, 20, 3, '#5a3a1e'); v.set(0, 20, 4, YEL); v.box(-1, 22, 4, -1, 29, 4, SERGED);
  for (let y = 21; y <= 29; y += 3) v.set(0, y, 4, YEL); v.box(-5, 29, -3, 5, 30, 3, SERGED); v.line([-4, 30, 4], [4, 21, 4], '#5a3a1e');
  v.box(-4, 30, -2, 4, 30, 2, NAVY);
  return v; }
function mountieHead() { const v = new Vox();
  v.box(-1, 0, -1, 1, 1, 1, SKIN); v.box(-3, 2, -3, 3, 8, 3, SKIN); v.set(-1, 6, 4, '#2a1a12'); v.set(1, 6, 4, '#2a1a12'); v.box(-1, 4, 4, 1, 4, 4, '#a85a48'); v.set(0, 5, 4, SKIN);
  // Stetson: wide flat brim, pinched "Montana" crown
  for (let x = -7; x <= 7; x++) for (let z = -7; z <= 7; z++) if (Math.hypot(x, z) <= 7.2) v.set(x, 8, z, HAT);
  for (let y = 9; y <= 13; y++) for (let x = -3; x <= 3; x++) for (let z = -3; z <= 3; z++) { if (y > 11 && (Math.abs(x) + Math.abs(z) > 4 - (y - 12))) continue; v.set(x, y, z, y === 9 ? '#5a3a1e' : HAT); }
  return v; }
function upperV() { const v = new Vox(); v.box(-1, -6, -1, 1, 0, 1, SERGE); return v; }
function foreV() { const v = new Vox(); v.box(-1, -5, -1, 1, 0, 1, SERGE); v.box(-1, -5, -1, 1, -4, 1, YEL); v.box(-1, -7, -1, 1, -6, 1, SKIN); return v; }
function leafV() { const v = new Vox(); const c = ['#e0571e', '#c8341a', '#f0a020'];
  const sh = ['00100', '10101', '11111', '01110', '00100']; for (let r = 0; r < 5; r++) for (let q = 0; q < 5; q++) if (sh[r][q] === '1') v.set(q - 2, 2 - r, 0, c[(r + q) % 3]); return v; }

export function createScene({ canvas, W, H, from = 0, to, lite }) {
  const R = rig({ canvas, W, H, lite, VW: 100, exposure: 1.05, envI: 0.35, ao: 0.4 }); const { THREE, scene } = R;
  const cnt = counter({ from, to, c0: 0.3, c1: 2.6 }); const HIT = cnt.c1;
  const span = Math.max(0, to - from); const N = Math.min(VCAP, span);   // spikes in the drawing
  const vOf = (c) => (span > VCAP ? (c - from) * VCAP / span : c - from);
  scene.add(R.vobj(lawnV(), { scale: S }));
  const cb = R.vobj(centreBlockV(), { scale: S }); cb.position.set(0, 0, -34); scene.add(cb);
  const pt = R.vobj(peaceTowerV(), { scale: 0.42 }); pt.position.set(18, 0, -30); scene.add(pt);
  const towerGlow = R.glow('#ffcf8a', 60, 0.18); towerGlow.position.set(18, 30, -20);
  const pole = R.vobj(poleV(), { scale: S }); pole.position.set(-28, 0, 4); scene.add(pole);
  // flag: waving plane with a pixel texture redrawn as points grow
  const FT = R.canvasTex(TW, TH); FT.t.magFilter = THREE.NearestFilter; FT.t.minFilter = THREE.LinearFilter; FT.t.generateMipmaps = false;
  const FW = 46, FH = 23, SX = 24, SY = 8;
  const fgeo = new THREE.PlaneGeometry(FW, FH, SX, SY); fgeo.translate(FW / 2, -FH / 2, 0); R.disposables.push(fgeo); const base = Float32Array.from(fgeo.attributes.position.array);
  const fmat = new THREE.MeshStandardMaterial({ map: FT.t, side: THREE.DoubleSide, roughness: 0.8 }); R.disposables.push(fmat);
  const flag = new THREE.Mesh(fgeo, fmat); flag.castShadow = true; flag.position.set(-28 + 0.4, 43.4, 4); scene.add(flag);
  // mountie
  const mt = new THREE.Group(); mt.add(R.vobj(mountieBody(), { scale: S })); const head = R.vobj(mountieHead(), { scale: S }); head.position.y = 31 * S; mt.add(head);
  const limb = (x) => { const sh = new THREE.Group(); sh.position.set(x * S, 29 * S, 0); mt.add(sh); sh.add(R.vobj(upperV(), { scale: S })); const el = new THREE.Group(); el.position.y = -6 * S; sh.add(el); el.add(R.vobj(foreV(), { scale: S })); const hd = new THREE.Group(); hd.position.y = -7 * S; el.add(hd); return { sh, el, hd }; };
  const AR = limb(-6), AL = limb(6);
  mt.position.set(-14, 0, 16); mt.rotation.y = 0.15; scene.add(mt);
  // salute pose: right hand to the hat brim over the right eye (solved once)
  const SAL = (() => { const tgt = new THREE.Vector3(-3.2 * S, 39 * S, 4.2 * S); mt.updateWorldMatrix(true, true); tgt.applyMatrix4(mt.matrixWorld); const hp = new THREE.Vector3(); let best = [1e9, 0, 0, 0];
    for (let a = -3.1; a <= 0; a += 0.07) for (let c = -2.6; c <= 0.3; c += 0.07) for (let e = -2.6; e <= 0; e += 0.1) { AR.sh.rotation.set(a, 0, c); AR.el.rotation.set(e, 0, 0); AR.hd.updateWorldMatrix(true, false); hp.setFromMatrixPosition(AR.hd.matrixWorld); const d = hp.distanceToSquared(tgt); if (d < best[0]) best = [d, a, c, e]; }
    AR.sh.rotation.set(0, 0, 0); AR.el.rotation.set(0, 0, 0); return best; })();
  // drifting maple leaves
  const leafG = R.geoOf(leafV(), { scale: S * 0.8 }); const leaves = Array.from({ length: lite ? 6 : 10 }, () => { const o = R.objOf(leafG, false); scene.add(o); return o; });
  // tick flicks (white sparkles at new tips), final burst
  const flick = R.particles(8, '#ffffff', 3, 1); const fpos = flick.geometry.attributes.position;
  const burst = R.particles(30, '#ff6a4a', 3, 1); const bpos = burst.geometry.attributes.position;
  // lights: warm floodlight key from the front-left, cool dusk fill, rim
  scene.add(new THREE.HemisphereLight('#c8d8ff', '#3a3020', 0.7));
  const key = R.keyLight('#ffdcae', 1.6, [-50, 60, 70], 70); key.target.position.set(0, 20, 0);
  const rim = new THREE.DirectionalLight('#8ab0ff', 0.55); rim.position.set(50, 40, -50); scene.add(rim);
  const dir = new THREE.Vector3(0.16, 0.16, 1).normalize(); const pS = (i) => hash3(i, 2, 13);
  // flag point (u,v in texture px) -> world, following the wave
  const fpt = new THREE.Vector3(); const toWorld = (px, py) => { fpt.set(px / TW * FW, -py / TH * FH, 0); return fpt; };
  const wave = (x, y, t, k) => Math.sin(x * 0.28 - t * 7) * 1.4 * (x / FW) + Math.sin(x * 0.5 + y * 0.3 - t * 9.5) * 0.35 * (x / FW) + k;
  let lastKey = '', layC = null;
  function update(t) {
    const cf = cnt.cntAt(t), count = Math.min(to, Math.max(from, Math.round(cf))); const ts = t - HIT; const fr = cnt.frac(t);
    const vf = vOf(cf);
    // spike j grows as vf passes j..j+1 (eased), snapping out
    const grown = (j) => { const u = clamp01((vf - j) * 1.4); return u <= 0 ? 0 : Math.min(1.12, 1 - (1 - u) ** 3 + 0.12 * Math.sin(Math.PI * u)); };
    const key = Array.from({ length: N }, (_, j) => Math.round(grown(j) * 20)).join(',');
    let lay = null; if (key !== lastKey) { lay = drawFlag(FT.g, N, grown); FT.t.needsUpdate = true; lastKey = key; }
    // wave the cloth
    const pos = fgeo.attributes.position; const gust = 1 + 0.5 * pulse(ts, 3);
    for (let j = 0; j < pos.count; j++) { const bx = base[j * 3], by = base[j * 3 + 1]; pos.setXYZ(j, bx - 0.04 * bx * (1 - gust * 0.3), by + Math.sin(bx * 0.2 - t * 6) * 0.25 * (bx / FW), wave(bx, by, t, 0) * gust); }
    pos.needsUpdate = true; fgeo.computeVertexNormals();
    // flicks at the newest tips
    if (lay) layC = lay; const L = layC;
    for (let i = 0; i < 8; i++) { const j = Math.floor(vf) - (i >> 1); const age = vf - j; if (!L || j < 0 || j >= N || age > 1.6) { fpos.setXYZ(i, 0, -999, 0); continue; }
      const [px, py] = L.tip(j); const w = toWorld(px, py); const sp = (i & 1 ? 1 : -1) * age * 2.2;
      fpos.setXYZ(i, flag.position.x + w.x + sp, flag.position.y + w.y + Math.abs(sp) * 0.6, flag.position.z + wave(w.x, w.y, t, 1.2)); }
    fpos.needsUpdate = true; flick.material.opacity = 0.9;
    // camera
    const kick = ts > 0 ? 0.3 * Math.exp(-9 * ts) * Math.sin(ts * 50) : 0;
    R.look(-3 + kick, lerp(33, 30, smooth(seg(t, 0, 1.2))), 0, lerp(1.6, 1.48, smooth(seg(t, 0, 1.4))), dir);
    // mountie: attention, salute on the guess
    const sal = ts > 0 ? smooth(clamp01(ts / 0.18)) : 0;
    AR.sh.rotation.set(SAL[1] * sal, 0, SAL[3] * 0 + SAL[2] * sal); AR.el.rotation.set(SAL[3] * sal, 0, 0); AL.sh.rotation.set(0, 0, 0.05);
    head.rotation.set(-0.05 * sal, -0.25 + 0.2 * sal, 0); mt.position.y = 0.3 * pulse(ts, 9); mt.position.x = -14;
    // leaves gust across
    leaves.forEach((o, i) => { const sp = 14 + pS(i) * 10, ph = pS(i + 20) * 9; const x = -70 + ((ph * 14 + t * sp) % 140); o.position.set(x, 8 + pS(i + 3) * 46 + Math.sin(t * 2 + i) * 3, -6 + pS(i + 7) * 24); o.rotation.set(t * (2 + pS(i)), t * 3 + i, t * 1.5); });
    towerGlow.material.opacity = 0.16 + 0.06 * fr;
    // burst of red-white sparks on the guess from the leaf
    const lc = toWorld(64, 30);
    for (let n = 0; n < 30; n++) { const u = ts > 0.03 ? ts - 0.03 : -1; if (u < 0) { bpos.setXYZ(n, 0, -999, 0); continue; } const a = pS(n + 40) * 6.283, sp = 14 + pS(n + 70) * 14;
      bpos.setXYZ(n, flag.position.x + lc.x + Math.cos(a) * sp * u, flag.position.y + lc.y + Math.sin(a) * sp * u - 8 * u * u, flag.position.z + 3); }
    bpos.needsUpdate = true; burst.material.opacity = ts > 0.03 ? Math.max(0, 1 - (ts - 0.03) * 1.7) : 0; burst.material.color.set(Math.floor(ts * 12) % 2 ? '#ffffff' : '#ff5a40');
    return { count, settle: ts > 0 ? Math.exp(-6 * ts) * Math.sin(ts * 14) : 0, fadeIn: seg(t, 0, 0.2), fadeOut: seg(t, OUT0, D) };
  }
  update(0);
  return { D, update, render: R.render, degrade: R.degrade, dispose: R.dispose };
}

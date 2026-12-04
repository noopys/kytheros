// Dec 2 (Kytheros Day 23) Q4: how far, in feet, did the Wright Flyer travel on the first powered flight in 1903?
// Kill Devil Hills, Dec 17 1903: the Flyer (cream muslin biplane, front elevator, twin rudders, two chain-driven pusher props, Orville
// prone on the lower wing) rolls down its 60 ft wooden rail on the little launch dolly with Wilbur trotting at the wing tip, lifts off
// and flutters just above the sand (the real flight bobbed), then skids in. Orange survey stakes every 10 ft slide past on the ground,
// so the world scrolls by the distance counted. Count UP 0 -> guess (feet). On-screen distance is 1:1 up to 300 ft, then log-compressed
// so a huge guess still reads; the count itself always runs to the guess.
import { Vox, hash3 } from './voxel.js';
import { rig, seg, smooth, clamp01, lerp, easeOutCubic } from './n27-rig.js';

export const UNIT = 'FEET';
// big guesses tick in k / M / B / T so the gold counter never outgrows the stage
export const FORMAT = (n) => { n = Math.round(Number(n)); if (!Number.isFinite(n)) return '0'; if (n < 1e6) return n.toLocaleString('en-US');
  const u = [[1e12, 'T'], [1e9, 'B'], [1e6, 'M']].find(([v]) => n >= v); const k = n / u[0]; return (k >= 100 ? Math.round(k) : Math.round(k * 10) / 10) + u[1]; };
const D = 3.45, OUT0 = 3.12, S = 0.5, C0 = 0.25, C1 = 2.65, FT = 2;   // FT = voxels per foot
const SPR = '#c79a5c', SPRD = '#9c7440', MUS = '#efe6cf', MUSD = '#cfc09a', STEEL = '#4a4a50', SAND = '#e3cf9d';

const vf = (n) => (n <= 300 ? n : 300 + 70 * Math.log(n / 300));   // feet counted -> feet drawn

// ---------- Flyer ----------
function flyerV() {
  const v = new Vox();
  const wing = (y0) => { for (let x = -6; x <= 6; x++) for (let z = -40; z <= 40; z++) {
    const e = Math.abs(z) > 37 && Math.abs(z) + Math.abs(x) > 42 - 3; if (e) continue;
    const edge = x === 6 || x === -6; const rib = (z + 40) % 7 === 0;
    v.set(x, y0, z, edge ? SPR : rib ? MUSD : MUS); if (x > -5 && x < 5) v.set(x, y0 + 1, z, rib ? MUSD : '#f4ecd8'); } };
  wing(0); wing(12);
  for (let z = -40; z <= 40; z += 8) { for (const x of [-5, 5]) v.box(x, 1, z, x, 11, z, SPR); }
  for (let z = -40; z < 40; z += 8) for (const x of [-5, 5]) { v.line([x, 1, z], [x, 11, z + 8], '#6a5a48'); v.line([x, 11, z], [x, 1, z + 8], '#6a5a48'); }
  // skids + posts (front tips curve up)
  for (const z of [-9, 9]) { v.box(-14, -5, z, 22, -4, z, SPRD); for (let k = 0; k < 8; k++) v.box(22 + k, -4 + Math.floor(k * k / 8), z, 22 + k, -3 + Math.floor(k * k / 8), z, SPRD);
    for (const x of [-4, 5]) v.box(x, -3, z, x, 0, z, SPR); v.line([30, 3, z], [6, 0, z], SPR); }
  // front elevator: two cloth planes on struts, fed by booms from the lower wing
  for (const y of [0, 8]) for (let x = 24; x <= 31; x++) for (let z = -15; z <= 15; z++) v.set(x, y + 1, z, x === 24 || x === 31 ? SPR : MUS);
  for (const z of [-14, 0, 14]) v.box(27, 2, z, 27, 8, z, SPR);
  for (const z of [-3, 3]) { v.line([6, 12, z], [24, 9, z], SPR); v.line([6, 0, z], [24, 1, z], SPR); }
  // rear booms + twin rudders (vertical cloth panels, flat to the camera)
  for (const z of [-7, 7]) { v.line([-6, 12, z], [-27, 11, z], SPR); v.line([-6, 0, z], [-27, 1, z], SPR);
    for (let x = -30; x <= -19; x++) for (let y = 0; y <= 12; y++) { const fr = x === -30 || x === -19 || y === 0 || y === 12; v.set(x, y, z, fr ? SPR : MUS); } }
  // engine (right of the pilot) with its tank, chain sprockets to the two props
  v.box(-5, 2, 6, 1, 6, 12, '#4a4a52'); v.box(-4, 3, 7, 0, 5, 11, '#6a6a72'); v.box(-3, 7, 8, 0, 9, 11, '#9a8a5a');
  for (const z of [-14, 14]) { v.line([-4, 5, z > 0 ? 11 : -3], [-11, 5, z], '#2a2a2e'); }
  v.box(-13, 3, -14, -9, 3, -14, STEEL); v.box(-13, 3, 14, -9, 3, 14, STEEL);
  for (const z of [-14, 14]) v.box(-12, 2, z, -10, 9, z, SPRD);   // prop shaft posts to the upper wing
  // hip cradle the pilot lies in
  v.box(-9, 1, -9, -6, 2, -3, SPRD);
  return v;
}
function pilotV() {   // Orville, prone, head up and forward, mustache, flat cap; lies left of the engine
  const v = new Vox(); const SUIT = '#3d3b44', SK = '#e8b690';
  v.box(-14, 2, -9, -4, 4, -4, SUIT);                                   // legs/hips
  v.box(-4, 2, -9, 3, 5, -3, '#4a4852'); v.box(-3, 5, -8, 1, 6, -4, '#e9e9ee');   // torso + white collar
  v.box(3, 3, -8, 8, 4, -7, SUIT); v.box(3, 3, -5, 8, 4, -4, SUIT);        // forearms to the controls
  v.box(4, 4, -8, 9, 9, -3, SK);                                        // big head
  v.box(9, 6, -7, 9, 6, -4, SK); v.box(10, 5, -6, 10, 5, -5, '#5a3a22');  // nose, mustache
  v.box(10, 4, -7, 10, 4, -4, '#4a2e1a'); v.box(9, 5, -7, 9, 5, -4, '#4a2e1a');
  v.box(9, 7, -7, 9, 8, -7, '#2a1c14'); v.box(9, 7, -4, 9, 8, -4, '#2a1c14');   // eyes
  v.box(3, 9, -8, 9, 10, -3, '#35353d'); v.box(10, 9, -8, 11, 9, -3, '#2a2a30'); // cap + brim
  v.box(4, 6, -9, 4, 7, -9, SK); v.box(4, 6, -2, 4, 7, -2, SK);           // ears
  return v;
}
// ---------- Wilbur (gaunt, long nose, flat cap, high white collar, dark suit) ----------
function wHead() { const v = new Vox(); const SK = '#e6b48c';
  v.box(-2, 0, -2, 2, 6, 2, SK);                                        // long narrow head
  v.box(-2, 0, -2, -2, 3, 2, '#d9a37a');                                 // shaded cheek
  v.box(3, 2, -1, 4, 3, 1, SK); v.box(3, 3, 0, 3, 3, 0, '#d9a37a');       // beaky nose
  v.box(2, 5, -2, 2, 6, -2, '#2a1c14'); v.box(2, 5, 2, 2, 6, 2, '#2a1c14'); v.box(2, 5, -1, 2, 5, 1, '#d9a37a');   // eyes + brow
  v.box(2, 0, -1, 2, 0, 1, '#b57a60');                                  // narrow chin line
  v.box(-3, 3, -2, -3, 6, 2, '#6a4a30'); v.box(-2, 3, -3, -1, 4, -3, '#6a4a30'); v.box(-2, 3, 3, -1, 4, 3, '#6a4a30'); // hair at the sides
  v.box(-3, 7, -3, 3, 8, 3, '#3a3a44'); v.box(0, 9, -2, 3, 9, 2, '#30303a'); v.box(4, 7, -2, 6, 7, 2, '#26262c'); // flat cap + brim
  return v; }
function wTorso() { const v = new Vox();
  v.box(-2, 0, -3, 2, 7, 3, '#303038'); v.box(-1, 7, -2, 1, 8, 2, '#f2f2f2'); v.box(2, 1, -1, 2, 6, 1, '#e8e8ee'); v.box(2, 4, 0, 2, 5, 0, '#222'); v.box(-2, 0, -3, 2, 0, 3, '#25252b'); return v; }
const wLeg = () => { const v = new Vox(); v.box(-1, 0, -1, 1, 6, 1, '#2a2a32'); v.box(-1, -1, -1, 3, 0, 1, '#18181a'); return v; };
const wArm = () => { const v = new Vox(); v.box(-1, -6, -1, 1, 0, 1, '#303038'); v.box(-1, -8, -1, 1, -7, 1, '#e6b48c'); return v; };

function railV() { const v = new Vox();
  for (let x = -8; x <= 128; x++) { v.box(x, 0, -1, x, 1, 1, x % 24 === 0 ? '#7a5a34' : '#b69a6a'); if (x % 12 === 0) v.box(x, -1, -4, x + 1, 0, 4, '#8a6a3c'); }
  return v; }
function doll() { const v = new Vox(); v.box(-7, 1, -1, 7, 3, 1, SPRD); v.box(-3, 3, -11, 3, 4, 11, SPR);
  for (const x of [-6, 6]) { v.box(x - 1, 1, -3, x + 1, 3, -3, '#2a2a2e'); v.box(x - 1, 1, 3, x + 1, 3, 3, '#2a2a2e'); } return v; }
function stakeV(tall) { const v = new Vox(); const h = tall ? 13 : 8; v.box(0, 0, 0, 0, h, 0, '#a07a44');
  for (let i = 0; i < 5; i++) v.box(1, h - 1 - i, 0, 4 - i, h - 1 - i, 0, i % 2 ? '#fff4e0' : '#e8501a'); if (tall) v.box(1, 0, 0, 1, 1, 0, '#a07a44'); return v; }
function propV() { const v = new Vox(); v.box(0, -9, -1, 1, 9, 0, SPRD); for (let y = -9; y <= 9; y++) v.set(1, y, 1, SPR); v.box(0, -1, -1, 1, 1, 1, '#2a2a2e'); return v; }

const P = 240;   // ground / dune tile period (voxels)
function groundV() { const v = new Vox();
  for (let x = -P; x < 2 * P; x++) for (let z = -125; z <= 140; z++) {
    const xm = ((x % P) + P) % P; const n = hash3(xm >> 1, 3, z >> 1), rip = Math.sin((xm + z * 0.6) * 0.33) > 0.7;
    const packed = Math.abs(z) < 7; const c = packed ? (n > 0.5 ? '#cdb784' : '#c2ac7a') : rip ? '#d6c28c' : n > 0.8 ? '#ecdcb0' : n > 0.35 ? SAND : '#dac692';
    v.set(x, -1, z, c); if (z < -8 && hash3(xm, 9, z) > 0.9965 || (z > 56 && hash3(xm, 7, z) > 0.997)) { const h = 2 + Math.floor(hash3(xm, 1, z) * 3); for (let y = 0; y < h; y++) v.set(x, y, z, y > h - 3 ? '#a8a45a' : '#7c8446'); v.set(x + 1, h - 2, z, '#a8a45a'); v.set(x - 1, h - 3, z, '#a8a45a'); } }
  return v; }
function duneV(seed, base, amp, c1, c2, zz) { const v = new Vox();
  for (let x = -P; x < 2 * P; x++) { const xm = ((x % P) + P) % P; const a = xm / P * Math.PI * 2;
    const h = Math.round(base + amp * (0.6 * Math.sin(a + seed) + 0.3 * Math.sin(2 * a + seed * 2.3) + 0.1 * Math.sin(5 * a + seed * 4)) + amp * 0.5);
    for (let y = -1; y <= h; y++) v.set(x, y, zz, y > h - 2 ? c2 : y % 5 === 0 ? c1 : c1); }
  return v; }
function shedV() { const v = new Vox(); const W0 = '#9a8a66', W1 = '#8a7a58', RF = '#5a4a3c';   // the Wrights' camp hangar
  for (let x = 0; x <= 56; x++) for (let y = 0; y <= 20; y++) v.set(x, y, 0, (x % 4 === 0) ? W1 : W0);
  for (let x = -3; x <= 59; x++) for (let k = 0; k < 14; k++) { const y = 21 + k; const half = 31 - k * 2.2; const xc = 28; if (Math.abs(x - xc) <= half) v.set(x, y, 0, k % 3 === 0 ? '#6a5a48' : RF); }
  v.box(14, 0, 1, 42, 15, 1, '#3a3228'); v.box(28, 0, 1, 28, 15, 1, '#4a4034');
  return v; }

export function createScene({ canvas, W, H, from = 0, to, lite }) {
  const R = rig({ canvas, W, H, lite, VW: 38, exposure: 1.08, envI: 0.38, ao: 0.45 }); const { THREE, scene } = R;
  const span = Math.max(0, to - from);
  const cntAt = (t) => { const k = seg(t, C0, C1); const e = 0.5 * smooth(k) + 0.5 * easeOutCubic(k); return from + span * e; };
  const feet = (t) => vf(cntAt(t)) - vf(from);   // feet drawn
  // backdrop (parallax) -------------------------------------------------------------------
  const mk = (vox, o) => R.vobj(vox, { scale: S, ...o });
  const farDune = mk(duneV(1, 10, 13, '#3b4268', '#4e5580', -170)); farDune.position.z = 0; scene.add(farDune);
  const midDune = mk(duneV(3.7, 8, 12, '#a1946e', '#bba97c', -120)); scene.add(midDune);
  const shed = mk(shedV()); shed.scale.setScalar(0.7); scene.add(shed);
  const gnd = mk(groundV()); scene.add(gnd);
  const tile = (g, p, extra = 0) => { g.__p = p; g.__e = extra; };
  tile(farDune, 0.35); tile(midDune, 0.6); tile(shed, 0.8); tile(gnd, 1);
  // rail, dolly, plane, wilbur --------------------------------------------------------------
  const rail = mk(railV()); scene.add(rail);
  const dolly = mk(doll()); scene.add(dolly);
  const fly = new THREE.Group(); scene.add(fly);
  const fb = mk(flyerV(), { center: [0, 0, 0] }); fly.add(fb);
  const pil = mk(pilotV()); fly.add(pil);
  const props = [-14, 14].map((z) => { const g = new THREE.Group(); g.position.set(-14 * S, 6 * S, z * S); const b = mk(propV()); g.add(b);
    const disc = new THREE.Mesh(new THREE.CircleGeometry(9.5 * S, 24), new THREE.MeshBasicMaterial({ color: '#f0e4c0', transparent: true, opacity: 0.2, side: THREE.DoubleSide, depthWrite: false }));
    disc.rotation.y = Math.PI / 2; R.disposables.push(disc.geometry, disc.material); g.add(disc); fly.add(g); return { g, b }; });
  const wil = new THREE.Group(); scene.add(wil);
  const wH = mk(wHead(), { center: [0, 0, 0] }), wT = mk(wTorso()), wL1 = mk(wLeg()), wL2 = mk(wLeg()), wA1 = mk(wArm()), wA2 = mk(wArm());
  const wBody = new THREE.Group(); wil.add(wBody);
  wBody.add(wT); wT.position.y = 6 * S; wH.position.set(0.5 * S, 15 * S, 0); wBody.add(wH);
  wL1.position.set(0, 6 * S, -1.5 * S); wL2.position.set(0, 6 * S, 1.5 * S); wil.add(wL1, wL2);
  wA1.position.set(0, 12.5 * S, -4 * S); wA2.position.set(0, 12.5 * S, 4 * S); wBody.add(wA1, wA2);
  // stakes ---------------------------------------------------------------------------------
  const SP = 20, NS = 14;
  const stGeo = [R.geoOf(stakeV(false), { scale: S }), R.geoOf(stakeV(true), { scale: S })];
  const stakes = Array.from({ length: NS }, () => { const g = new THREE.Group(); const a = R.objOf(stGeo[0]), b = R.objOf(stGeo[1]); g.add(a, b); scene.add(g); return { g, a, b }; });
  // dust ---------------------------------------------------------------------------------
  const NDU = 40; const dust = R.cubes(NDU, 1, new THREE.MeshStandardMaterial({ color: '#b99d68', roughness: 1 }));
  const dm = new THREE.Object3D();
  const blob = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ color: '#2a2418', transparent: true, opacity: 0.3, depthWrite: false })); blob.rotation.x = -Math.PI / 2; R.disposables.push(blob.geometry, blob.material); scene.add(blob);
  // lights --------------------------------------------------------------------------------
  scene.add(new THREE.HemisphereLight('#cfe0ff', '#7a6a50', 0.5));
  const key = R.keyLight('#ffe0b0', 2.3, [-45, 60, 55], 60);
  const rim = new THREE.DirectionalLight('#9ab4ff', 0.5); rim.position.set(60, 30, -40); scene.add(rim);
  const sun = R.glow('#ffcf90', 30, 0.0);

  // helpers -----------------------------------------------------------------------------------
  const RAIL_END = 120;
  const planeX = (t) => feet(t) * FT;
  // lift-off is placed relative to the player's own distance (about a third of the way), so every guess gets a visible flight
  const FEND = Math.max(0, feet(C1)); const LIFT0 = Math.min(44, FEND * 0.3), LIFT1 = LIFT0 + Math.max(2, Math.min(22, FEND * 0.25));
  const liftOf = (ftx) => smooth(seg(ftx, LIFT0, LIFT1));
  function update(t) {
    const cf = cntAt(t), count = Math.min(to, Math.max(from, Math.round(cf)));
    const ftx = feet(t), px = ftx * FT; const lifted = liftOf(ftx);
    const land = 1 - smooth(seg(t, C1 - 0.7, C1 + 0.02)); const ts = t - C1;
    const bobA = 1 + 0.5 * Math.sin(ftx * 0.13) + 0.3 * Math.sin(ftx * 0.31);
    const alt = lifted * land * (19 * bobA);
    const dalt = lifted * land * 19 * (0.5 * 0.13 * Math.cos(ftx * 0.13) + 0.3 * 0.31 * Math.cos(ftx * 0.31));
    const rattle = (1 - lifted) * Math.min(1, ftx / 6) * (ts > 0 ? 0 : 0.35 * Math.sin(t * 70));
    const cam = px + 1;
    const camX = cam * S;
    const settle = ts > 0 ? Math.exp(-5 * ts) * Math.sin(ts * 12) : 0;
    fly.position.set(px * S, (9 + alt + rattle) * S, 0);
    fly.rotation.z = (lifted * 0.0 + Math.atan(dalt * 0.012) * 1.2) * 1 + (ts > 0 && lifted > 0.3 ? 0.04 * settle : 0) - lifted * land * 0.02;
    props.forEach(({ g, b }, i) => { b.rotation.x = t * 38 + i * 1.5; });
    dolly.position.set(Math.min(px, RAIL_END) * S, 1 * S, 0);
    // wilbur: runs at the wing tip until he runs out of breath ~19 ft, then stops and waves his cap
    const wxStop = 40, wx = Math.min(px - 5, wxStop); const running = px - 5 < wxStop - 0.5 && ftx > 0.05;
    const ph = wx * 0.45; const slow = clamp01((wxStop - (px - 5)) / 14) ; const runAmt = running ? 1 : 0;
    wil.position.set(wx * S, (running ? Math.abs(Math.sin(ph)) * 1.0 : 0) * S, 46 * S);
    wBody.rotation.z = runAmt * -0.2; wL1.rotation.z = Math.sin(ph) * 0.6 * runAmt; wL2.rotation.z = -Math.sin(ph) * 0.6 * runAmt;
    const wave = runAmt ? 0 : clamp01(seg(t, C1 - 1.2, C1 - 0.6)) * (0.7 + 0.5 * Math.sin(t * 14));
    wA1.rotation.z = runAmt ? 2.3 : 2.5 + (px > wxStop ? 0.4 * Math.sin(t * 10) : 0) + wave * 0.0; wA2.rotation.z = Math.sin(ph + 3) * 0.9 * runAmt - (runAmt ? 0 : 0.2);
    wil.rotation.y = 0;
    // parallax tiles
    for (const g of [farDune, midDune, shed, gnd]) { const m = (((camX / S) * g.__p) % P + P) % P; g.position.x = camX - m * S; }
    shed.position.x += 70 * S; shed.position.z = -55 * S;   // set the camp building away from the start line
    // stakes
    const kBase = Math.floor((cam - 90) / SP);
    stakes.forEach((s, j) => { const k = kBase + ((j - kBase) % NS + NS) % NS; const vis = k >= 0 && k <= 4000; s.g.visible = vis && Math.abs(k * SP - cam) < 100;
      s.g.position.set(k * SP * S, 0, 34 * S); const tall = k % 5 === 0; s.a.visible = !tall; s.b.visible = tall; });
    // dust at the touchdown + a few kicked by the dolly
    for (let i = 0; i < NDU; i++) { const tb = C1 - 0.06 + (i % 20) * 0.014; const age = t - tb; if (age < 0 || age > 1.0) { dm.position.set(0, -99, 0); dm.scale.setScalar(0.001); } else {
      const r = hash3(i, 4, 1), r2 = hash3(i, 8, 3), r3 = hash3(i, 2, 9); const amt = 0.45 + 0.55 * lifted;
      const x0 = feet(tb) * FT + (i < 20 ? -6 : 8); const ax = x0 - (6 + r * 14) * age * 0.5 + 10 * age * (1 - age);
      dm.position.set(ax * S, (1 + (8 + r2 * 14) * age - 30 * age * age) * S * amt, (-9 + 18 * (i % 2) + (r3 - 0.5) * 8) * S);
      const sc = (1.6 + r * 1.8) * (1 - age) * 1.0 * S * amt; dm.scale.setScalar(Math.max(0.001, sc)); dm.position.y = Math.max(0.2 * S, dm.position.y); }
      dm.updateMatrix(); dust.setMatrixAt(i, dm.matrix); }
    dust.instanceMatrix.needsUpdate = true;
    { const ha = (alt + rattle) / 30; blob.position.set((px - 3 + alt * 0.35) * S, 0.12, (2 + alt * 0.15) * S); blob.scale.set((50 + alt * 0.3) * S, (80 - alt * 0.4) * S, 1); blob.material.opacity = 0.34 * (1 - 0.55 * clamp01(ha)); }
    key.position.set(camX - 45, 60, 55); key.target.position.set(camX, 0, 0); key.target.updateMatrixWorld();
    sun.position.set(camX - 14, 22, -60);
    const dir = new THREE.Vector3(0.38, 0.16, 1).normalize();
    R.look(camX, 13.5, 0, 1, dir);
    return { count, settle: ts > 0 ? Math.exp(-6 * ts) * Math.sin(ts * 14) : 0, fadeIn: seg(t, 0, 0.2), fadeOut: seg(t, OUT0, D) };
  }
  update(0);
  return { D, update, render: R.render, degrade: R.degrade, dispose: R.dispose };
}

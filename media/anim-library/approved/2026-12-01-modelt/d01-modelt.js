// Dec 1 (Kytheros Day 22) Q4: how many Ford Model Ts were built, to the nearest million?
// Highland Park, 1914: the moving assembly line. Bare chassis creep in from the left on the conveyor; at the "body drop" a black
// Tin Lizzie body swings down on its chain onto each chassis; finished Model Ts (black, tall, spoked wheels, brass lamps, upright
// windshield, folded top) roll on to the right. The line advances one car per count tick (1 car = 1 million), fast at first,
// slowing to a stop on the guess; then the newest Model T's horn honks (puff + brass glint). The blue-oval Ford sign hangs over
// the line. Count UP 0 -> guess. The conveyor's travel is capped at 40 cars (count still runs to the guess).
import { Vox, hash3 } from './voxel.js';
import { rig, counter, seg, smooth, clamp01, pulse, lerp } from './n27-rig.js';

export const UNIT = 'MILLION CARS';
const D = 3.45, OUT0 = 3.12, S = 0.5, SP = 38, POOL = 6, VCAP = 40, XS = -8;   // XS = body-drop station x
const BLK = '#1c1c20', BLKL = '#33333a', BRASS = '#d9a640', TIRE = '#2a2622', SPOKE = '#b08a5a';

function chassisV() {
  const v = new Vox();
  v.box(-26, 9, -7, 26, 10, -6, BLK); v.box(-26, 9, 6, 26, 10, 7, BLK);   // frame rails
  v.box(-26, 9, -7, -25, 10, 7, BLK); v.box(25, 9, -7, 26, 10, 7, BLK);
  v.box(-28, 7, -1, 28, 8, 1, '#3a3a40');   // axles/driveshaft
  v.box(16, 11, -5, 24, 17, 5, '#4a4a52'); v.box(18, 18, -2, 22, 19, 2, '#5a5a62');   // engine block
  v.box(25, 11, -6, 27, 25, 6, BRASS); for (let y = 12; y <= 24; y += 2) v.box(27, y, -5, 27, y, 5, '#a07a28');   // radiator
  v.box(-6, 11, -1, 6, 13, 1, '#3a3a40'); v.line([10, 12, -4], [2, 22, -3], '#3a3a40'); v.box(1, 22, -5, 3, 22, -1, BLK);   // steering column + wheel
  return v;
}
function bodyV() {
  const v = new Vox();
  // hood (louvred), cowl, tub with two seats, rear deck
  for (let x = 6; x <= 24; x++) for (let y = 17; y <= 24; y++) for (let z = -6; z <= 6; z++) { const r = y > 22 ? Math.abs(z) > 6 - (y - 22) * 2 : false; if (r) continue; v.set(x, y, z, (z === 6 || z === -6) && y > 18 && y < 22 && x % 3 === 0 && x > 9 ? BLKL : BLK); }
  for (let x = -24; x <= 5; x++) for (let y = 11; y <= 26; y++) for (let z = -8; z <= 8; z++) { if (Math.abs(z) < 8 && y > 13 && x > -22 && x < 4) continue; if (y > 23 && x > -14 && x < -6) continue; v.set(x, y, z, BLK); }
  v.box(-21, 14, -7, -15, 18, 7, '#3a2018'); v.box(-21, 18, -7, -20, 26, 7, '#3a2018');   // rear seat (dark leather)
  v.box(-5, 14, -7, 2, 18, 7, '#3a2018'); v.box(-5, 18, -7, -4, 24, 7, '#3a2018');   // front seat
  // upright windshield in a brass frame
  v.box(5, 25, -7, 5, 37, -7, BRASS); v.box(5, 25, 7, 5, 37, 7, BRASS); v.box(5, 37, -7, 5, 37, 7, BRASS); v.box(5, 31, -7, 5, 31, 7, BRASS);
  for (let y = 26; y <= 36; y++) for (let z = -6; z <= 6; z++) if (y !== 31) v.set(5, y, z, '#a8c8d8');
  // the black canvas top, up: bows, a flat roof over both seats, rear curtain with a little oval window
  for (let x = -25; x <= 6; x++) for (let z = -9; z <= 9; z++) v.set(x, 44 + (x < -20 ? -1 : 0), z, (x % 6 === 0) ? '#2e2e34' : '#1a1a1e');
  for (let y = 26; y <= 43; y++) for (let z = -9; z <= 9; z++) { const w = Math.hypot((y - 36) / 3, z / 3.5) < 1; v.set(-25 - (y > 40 ? 0 : 1), y, z, w ? '#8aa0b0' : '#1a1a1e'); }
  for (const s of [-1, 1]) { v.line([5, 37, s * 8], [6, 44, s * 9], '#2e2e34'); v.line([-12, 26, s * 9], [-12, 43, s * 9], '#3a3a40'); for (let x = -24; x <= 4; x++) v.set(x, 43, s * 9, '#26262a'); }
  // fenders + running boards
  for (const s of [-1, 1]) { const z0 = s * 9, z1 = s * 12;
    for (let x = -30; x <= -12; x++) { const y = 15 + Math.round(4 * Math.sin(Math.PI * (x + 30) / 18)); v.box(x, y, z0, x, y, z1, BLK); }
    for (let x = 12; x <= 30; x++) { const y = 15 + Math.round(4 * Math.sin(Math.PI * (x - 12) / 18)); v.box(x, y, z0, x, y, z1, BLK); }
    v.box(-12, 12, z0, 12, 12, z1, BLKL); v.box(-12, 11, z0, 12, 11, z1, '#555'); }
  // brass headlamps + horn, little side lamps, door handle
  for (const s of [-1, 1]) { v.box(27, 22, s * 6, 29, 25, s * 8, BRASS); v.set(30, 23, s * 7, '#fff4c8', true); v.set(30, 24, s * 7, '#fff4c8', true); v.box(6, 24, s * 9, 7, 26, s * 9, BRASS); }
  v.box(24, 26, 6, 28, 27, 7, BRASS);
  return v;
}
function wheelV() { const v = new Vox(); const R0 = 8.5;
  for (let a = 0; a < 96; a++) { const t = a / 96 * Math.PI * 2; for (let r = R0 - 1.4; r <= R0; r += 0.5) v.set(Math.round(Math.cos(t) * r), Math.round(Math.sin(t) * r), 0, TIRE); v.set(Math.round(Math.cos(t) * (R0 - 2)), Math.round(Math.sin(t) * (R0 - 2)), 0, '#6a4a2a'); }
  for (let k = 0; k < 12; k++) { const t = k / 12 * Math.PI * 2; v.line([0, 0, 0], [Math.round(Math.cos(t) * (R0 - 2)), Math.round(Math.sin(t) * (R0 - 2)), 0], SPOKE); }
  v.box(-1, -1, -1, 1, 1, 1, BRASS);
  for (const p of [...v.m.values()]) v.set(p.x, p.y, 1, p.hex);
  return v; }
function factoryV() {
  const v = new Vox(); const BR = '#8a3a2a', BRD = '#6e2c20', BRL = '#a04a36';
  for (let x = -150; x <= 150; x++) for (let y = 0; y <= 120; y++) {
    const wx = ((x % 38) + 38) % 38, win = wx > 6 && wx < 32 && y > 16 && y < 70;
    if (win) { const mull = (wx - 7) % 5 === 0 || (y - 25) % 6 === 0; v.set(x, y, -40, mull ? '#3a3a3a' : '#9ab8c8', !mull); continue; }
    const dk = y > 74 ? 0.55 : 1; const c = (y % 4 === 0) ? '#5a2a20' : ((x + (y >> 2) * 3) % 6 === 0 ? BRD : hash3(x >> 1, y, 0) > 0.85 ? BRL : BR); v.set(x, y, -40, dk < 1 ? (y % 4 === 0 ? '#2a1610' : '#4a2218') : c); }
  // steel columns + overhead beam with the body-drop hoist rail
  for (let x = -150; x <= 150; x += 38) v.box(x - 1, 0, -30, x + 1, 112, -28, '#4a5058');
  v.box(-150, 106, -30, 150, 110, -28, '#4a5058');
  for (let x = -150; x <= 150; x++) v.set(x, -1, 0, '#000') && 0;
  return v;
}
function floorV() { const v = new Vox(); for (let x = -160; x <= 160; x++) for (let z = -40; z <= 230; z++) v.set(x, -1, z, (z % 20 === 0) ? '#555046' : hash3(x >> 2, 2, z >> 2) > 0.5 ? '#6a6458' : '#625c50'); return v; }
function conveyorV() { const v = new Vox();
  for (let x = -160; x <= 160; x++) { v.box(x, 0, -14, x, 2, -13, '#3a3a40'); v.box(x, 0, 13, x, 2, 14, '#3a3a40'); for (let z = -12; z <= 12; z++) v.set(x, 1, z, x % 4 === 0 ? '#2a2a30' : '#4a4a52'); }
  return v; }
function signV() { const v = new Vox();
  for (let x = -26; x <= 26; x++) for (let y = -11; y <= 11; y++) { const r = Math.hypot(x / 26, y / 11); if (r > 1) continue; v.set(x, y, 0, r > 0.88 ? '#c8d0e0' : '#1d3f8f'); v.set(x, y, -1, '#2a2a30'); }
  return v; }
function drawFord(g, w, h) { g.clearRect(0, 0, w, h); g.fillStyle = '#ffffff'; g.font = `italic bold ${Math.round(h * 0.7)}px Georgia, 'Times New Roman', serif`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('Ford', w / 2, h / 2 + 1); }
function hookV() { const v = new Vox(); for (let y = 0; y <= 60; y++) v.set(0, y, 0, y % 2 ? '#7a7a80' : '#5a5a60'); v.box(-14, -1, -1, 14, 0, 1, '#4a4a52'); v.box(-14, -6, 0, -14, -1, 0, '#6a6a70'); v.box(14, -6, 0, 14, -1, 0, '#6a6a70'); return v; }

export function createScene({ canvas, W, H, from = 0, to, lite }) {
  const R = rig({ canvas, W, H, lite, VW: 100, exposure: 1.08, envI: 0.35, ao: 0.45 }); const { THREE, scene } = R;
  const cnt = counter({ from, to, c0: 0.3, c1: 2.6 }); const HIT = cnt.c1;
  const span = Math.max(0, to - from); const vScale = span > VCAP ? VCAP / span : 1; const vTo = span * vScale;
  const fac = R.vobj(factoryV(), { scale: S }); scene.add(fac);
  scene.add(R.vobj(floorV(), { scale: S }));
  const conv = R.vobj(conveyorV(), { scale: S }); scene.add(conv);
  // Ford sign with a script texture
  const sign = R.vobj(signV(), { scale: S }); sign.position.set(XS + 19, 37, -14); scene.add(sign);
  const FT = R.canvasTex(256, 96); drawFord(FT.g, 256, 96); FT.t.needsUpdate = true;
  const script = new THREE.Mesh(new THREE.PlaneGeometry(19, 7), new THREE.MeshBasicMaterial({ map: FT.t, transparent: true, toneMapped: false })); R.disposables.push(script.geometry, script.material);
  script.position.set(XS + 19, 37, -14 + 0.5); scene.add(script);
  // hoist chain + hook over the body-drop station
  const hook = R.vobj(hookV(), { scale: S }); scene.add(hook);
  // car pool: chassis + body + 4 wheels each
  const chG = R.geoOf(chassisV(), { scale: S }), boG = R.geoOf(bodyV(), { scale: S }), whG = R.geoOf(wheelV(), { scale: S });
  const cars = Array.from({ length: POOL }, () => { const g = new THREE.Group(); g.add(R.objOf(chG)); const body = R.objOf(boG); g.add(body); const wh = [];
    for (const [x, z] of [[-21, -10.5], [-21, 10.5], [21, -10.5], [21, 10.5]]) { const w = R.objOf(whG); w.position.set(x * S, 8 * S, z * S); g.add(w); wh.push(w); }
    scene.add(g); return { g, body, wh }; });
  // lights: warm window daylight key from the back-left, cool fill, shafts
  scene.add(new THREE.HemisphereLight('#fff0d8', '#3a2a20', 0.7));
  const key = R.keyLight('#ffe2b0', 1.7, [-40, 70, 50], 70); key.target.position.set(0, 0, 0);
  const rim = new THREE.DirectionalLight('#a8c0ff', 0.5); rim.position.set(50, 30, -40); scene.add(rim);
  const shafts = [-46, -30, -14, 2, 18, 34].map((x, i) => { const gl = R.glow('#ffe8b0', 34, 0.07); gl.position.set(x, 30, -10); gl.scale.set(0.35, 1.6, 1); gl.rotation.z = -0.35; return gl; });
  const honk = R.particles(18, '#ffffff', 5, 0.9); const horn = R.glow('#ffd070', 12, 0); const hpos = honk.geometry.attributes.position;
  const sparks = R.particles(16, '#ffc860', 2, 1); const spos = sparks.geometry.attributes.position;
  const dir = new THREE.Vector3(0.28, 0.17, 1).normalize(); const pS = (i) => hash3(i, 5, 17);
  const xOf = (k, vf) => XS + (vf - k) * SP;   // car k sits at the station when vf == k
  const WR = 8.5 * S;
  function update(t) {
    const cf = cnt.cntAt(t), count = Math.min(to, Math.max(from, Math.round(cf))); const ts = t - HIT; const fr = cnt.frac(t);
    const vf = (cf - from) * vScale;
    // pool: cars k from floor(vf)-3 .. +3 (k may be <=0: bare chassis queue; k > vTo never gets a body... and stays left)
    const k0 = Math.floor(vf) - 2;
    let newest = null;
    for (let s = 0; s < POOL; s++) { const k = k0 + ((s - k0) % POOL + POOL) % POOL; const C = cars[((k % POOL) + POOL) % POOL]; const x = xOf(k, vf);
      C.g.position.set(x, 1.5 * S + 0.2, 0); C.g.visible = x > -80 && x < 80;
      // body: hangs on the hook above the station, drops onto chassis k as it arrives; cars past the guess never get one
      const has = k >= 1 && k <= Math.round(vTo) + 0.001; const arr = has ? clamp01((vf - (k - 0.45)) / 0.45) : 0;   // 0 hanging .. 1 seated
      C.body.visible = has && vf > k - 0.45; C.body.position.y = (1 - smooth(arr)) * 14 + (arr >= 1 ? 0.25 * pulse(vf - k, 18) : 0);
      C.body.position.x = (1 - smooth(arr)) * (XS - x) * 0; 
      for (const w of C.wh) w.rotation.z = -(x / WR);
      if (has && k === Math.round(vTo)) newest = C; }
    // the waiting body on the hook (for the next car), and the hook itself rides down with each drop
    const nextK = Math.floor(vf) + 1; const drop = clamp01((vf - (nextK - 0.45)) / 0.45);
    hook.position.set(XS - 4, 46 * S + 2 + 14 * (1 - smooth(drop)), 0);
    // camera: open on the drop station, ease out to show the line + finished cars
    const kick = ts > 0 ? 0.25 * Math.exp(-9 * ts) * Math.sin(ts * 50) : 0;
    R.look(lerp(-4, 5, smooth(seg(t, 0, 1.4))) + kick, lerp(21, 19, smooth(seg(t, 0, 1.4))), 0, lerp(1.95, 1.72, smooth(seg(t, 0, 1.4))), dir);
    // honk puff from the newest car on the guess
    for (let i = 0; i < 18; i++) { const u = ts > 0.05 ? ts - 0.05 : -1; if (u < 0 || !newest) { hpos.setXYZ(i, 0, -999, 0); continue; } const a = -0.6 + pS(i) * 1.2, sp = 10 + pS(i + 30) * 8;
      hpos.setXYZ(i, newest.g.position.x + 15 + Math.cos(a) * sp * u, 14 + Math.sin(a) * sp * u + 4 * u, 6); }
    hpos.needsUpdate = true; honk.material.opacity = ts > 0.05 ? Math.max(0, 0.75 - (ts - 0.05) * 1.0) : 0;
    if (newest) { horn.position.set(newest.g.position.x + 13.5, 13.5, 6); horn.material.opacity = ts > 0 ? 0.9 * Math.exp(-3 * ts) : 0; newest.g.position.y += ts > 0 ? 0.25 * Math.abs(Math.sin(ts * 30)) * Math.exp(-4 * ts) : 0; }
    // sparks at the station on each drop
    for (let i = 0; i < 16; i++) { const k = Math.floor(vf) - (i >> 3); const age = (vf - k) / Math.max(0.05, vScale) * 0.0 + (t - (k >= 1 ? cnt.tAt(from + k / vScale) : -9)); if (k < 1 || k > vTo || age < 0 || age > 0.35) { spos.setXYZ(i, 0, -999, 0); continue; }
      const a = pS(i + k * 7) * Math.PI, sp = 10 + pS(i + 3) * 10; spos.setXYZ(i, XS + Math.cos(a) * sp * age, 6 + Math.sin(a) * sp * age - 30 * age * age, 7); }
    spos.needsUpdate = true;
    shafts.forEach((g, i) => { g.material.opacity = 0.06 + 0.02 * Math.sin(t * 1.3 + i); });
    return { count, settle: ts > 0 ? Math.exp(-6 * ts) * Math.sin(ts * 14) : 0, fadeIn: seg(t, 0, 0.2), fadeOut: seg(t, OUT0, D) };
  }
  update(0);
  return { D, update, render: R.render, degrade: R.degrade, dispose: R.dispose };
}

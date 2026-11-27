// Nov 27 (Kytheros Day 18) Q6: Elizabeth Holmes's federal court-ordered restitution (million $).
// A white Theranos lab. Close on a patient's fingertip: the lancet clicks, a bead of blood wells up and Holmes (blonde,
// black turtleneck, red lips, wide unblinking blue eyes) wicks it into a purple-capped nanotainer, then slots it into the
// Edison: the two-tone desktop analyzer with its angled black touchscreen and front cartridge bay. Instead of results the
// Edison spits out bundles of $100 bills that stack on a pallet, one per tick, the screen reads ANALYZING..., and on the
// guess the judge's gavel slams down and the screen flashes FRAUD. Count UP from 0 to the guess (million $). Never the answer.
import { Vox, hash3 } from './voxel.js';
import { rig, counter, seg, smooth, clamp01, pulse, lerp, easeOutCubic } from './n27-rig.js';
import { pixText, textWidth } from './n27-font.js';

export const UNIT = 'MILLION $';
const D = 3.45, OUT0 = 3.12, MAXN = 5000, S = 0.4;
const SKIN = '#f6d6c2', SKIND = '#e6b9a0', BLK = '#121216', BLK2 = '#1d1d24', HAIR = '#e9cf8a', HAIRL = '#f8e6b4', HAIRD = '#c9a660';

// ---------- Holmes (articulated) ----------
function torsoV() { const v = new Vox();
  for (let y = 0; y <= 18; y++) { const w = y >= 15 ? 7 : y >= 5 && y <= 10 ? 5 : 6; for (let x = -w; x <= w; x++) for (let z = -3; z <= 3; z++) { if (Math.abs(x) < w && Math.abs(z) < 3 && y > 0 && y < 18) continue;
    v.set(x, y, z, y <= 2 ? '#0c0c10' : (z === 3 && (x + y) % 7 === 0) ? BLK2 : BLK); } }
  return v; }
function headV() { const v = new Vox();
  v.box(-3, 0, -3, 3, 4, 3, BLK); for (let x = -3; x <= 3; x++) v.set(x, 4, 4, BLK2);                   // the turtleneck collar, rolled
  for (let y = 5; y <= 16; y++) for (let x = -5; x <= 5; x++) for (let z = -5; z <= 5; z++) { const jaw = y < 8 ? (8 - y) : 0; if (Math.abs(x) > 5 - jaw * 0.9) continue; v.set(x, y, z, SKIN); }
  // the stare: big pale-blue eyes, dark rims, lashes; strong brows
  for (const s of [-1, 1]) { v.box(s * 2, 10, 6, s * 3, 11, 6, '#ffffff'); v.set(s * 2, 10, 6, '#3d7fd0'); v.set(s * 2, 11, 6, '#2a5aa0'); v.set(s * 3, 12, 6, '#1a1010'); v.set(s * 2, 12, 6, '#1a1010'); v.set(s * 4, 11, 6, '#1a1010');
    v.set(s * 2, 14, 6, '#a88850'); v.set(s * 3, 14, 6, '#a88850'); v.set(s * 4, 13, 6, '#a88850'); }
  v.set(0, 9, 6, SKIND); v.set(0, 10, 6, SKIN);
  for (let x = -2; x <= 2; x++) v.set(x, 6, 6, Math.abs(x) === 2 ? SKIND : '#c4545e'); v.set(0, 7, 6, SKIN);   // red lips (closed)
  // hair: straight-ish blonde, side part, past the shoulders, tucked behind one ear
  for (let x = -7; x <= 7; x++) for (let z = -7; z <= 6; z++) for (let y = 12; y <= 19; y++) { const r = Math.hypot(x / 6.8, (y - 14.5) / 5.2, z / 6.6); if (r > 1) continue; if (z >= 5 && y < 16 && x > -4) continue;
    v.set(x, y, z, x === -2 && y >= 17 ? HAIRD : hash3(x, y, z) > 0.75 ? HAIRL : HAIR); }
  for (let x = -4; x <= 5; x++) v.set(x, 16, 6, x < 0 ? HAIR : HAIRL);                                     // swept fringe from the side part
  for (let y = -4; y <= 13; y++) { for (let x = -6; x <= 6; x++) for (let z = -7; z <= -5; z++) v.set(x, y, z, (x + Math.floor((y + 20) / 4)) % 4 === 0 ? HAIRD : HAIR);
    for (let z = -5; z <= 2; z++) { v.set(-6, y, z, (z + y) % 5 === 0 ? HAIRL : HAIR); if (y > 4) v.set(6, y, z - 1, HAIR); } }
  v.set(6, 9, 1, SKIND); v.set(6, 10, 1, SKIND);                                                       // ear, hair tucked behind it
  return v; }
function upperArmV() { const v = new Vox(); v.box(-2, -10, -2, 2, 0, 2, BLK); return v; }
function foreArmV() { const v = new Vox(); v.box(-2, -8, -2, 2, 0, 2, BLK); v.box(-1, -12, -2, 1, -9, 2, SKIN); v.box(-2, -11, 0, -2, -10, 1, SKIN); v.set(1, -9, -2, '#c8202c'); return v; }
function thighV() { const v = new Vox(); v.box(-3, -13, -3, 3, 0, 3, BLK); return v; }
function shinV() { const v = new Vox(); v.box(-3, -11, -3, 3, 0, 3, BLK); v.box(-3, -14, -3, 3, -12, 5, '#0a0a0c'); return v; }

// ---------- props ----------
function edisonV() { // ~40 w x 36 h x 30 d. White two-tone shell, gloss-black front with angled screen recess and cartridge bay
  const v = new Vox(); const Wt = '#f1f2f4', Wd = '#d9dce1';
  for (let x = 0; x <= 40; x++) for (let y = 0; y <= 34; y++) for (let z = 0; z <= 30; z++) {
    const shell = x === 0 || x === 40 || y === 0 || y === 34 || z === 0 || z === 30; if (!shell) continue;
    const top = y >= 27 ? (z > 30 - (y - 27) * 1.6) : false; if (top) continue;               // chamfered top-front edge (screen slope)
    let c = (x + z) % 9 === 0 && y === 34 ? Wd : Wt;
    if (z === 30) { c = y < 4 ? Wd : '#0c0d12'; if (y >= 4 && (x <= 1 || x >= 39)) c = Wt; }
    if (y === 0) c = '#9aa0a8'; v.set(x, y, z, c);
  }
  for (let y = 27; y <= 34; y++) for (let x = 1; x <= 39; x++) { const z = Math.round(30 - (y - 27) * 1.6); v.set(x, y, z, (x <= 2 || x >= 38) ? Wt : '#0a0b10'); v.set(0, y, z, Wt); v.set(40, y, z, Wt); }
  // cartridge bay slot + bezel
  for (let x = 8; x <= 32; x++) { v.set(x, 14, 31, '#2a2d36'); v.set(x, 20, 31, '#2a2d36'); } for (let y = 14; y <= 20; y++) { v.set(8, y, 31, '#2a2d36'); v.set(32, y, 31, '#2a2d36'); }
  for (let x = 9; x <= 31; x++) for (let y = 15; y <= 19; y++) v.set(x, y, 30, '#050507');
  // status light bar + wordmark
  for (let x = 14; x <= 26; x++) v.set(x, 11, 31, '#7fd6ff', true);
  const w = textWidth('THERANOS'); pixText('THERANOS', (x, y) => { v.set(20 - Math.round(w / 2) + x, 9 - y, 31, '#e9e2cf'); v.set(20 - Math.round(w / 2) + x, 9 - y, 32, '#f4efe0'); }); 
  for (const [dx, dy] of [[0, 0], [1, 1], [-1, 1], [1, -1], [-1, -1], [0, 2], [0, -2], [2, 0], [-2, 0]]) v.set(20 + dx, 23 + dy, 31, dx === 0 && dy === 0 ? '#ffd23a' : '#e8b830', true);   // flower mark
  for (const x of [3, 37]) for (const z of [3, 27]) v.box(x, -2, z, x + 1, -1, z + 1, '#2a2a2a');
  return v; }
function drawerV() { const v = new Vox(); v.box(0, 0, 0, 22, 4, 10, '#1a1c22'); v.box(2, 1, 2, 12, 4, 8, '#e9ecf0'); v.box(14, 3, 3, 20, 4, 7, '#2e3240'); v.box(0, 0, 11, 22, 4, 11, '#0c0d12'); return v; }
function counterV() { const v = new Vox(); v.box(-80, 0, 0, 80, 27, 32, '#e7e9ee'); v.box(-82, 28, -2, 82, 29, 34, '#fafbfc'); for (let x = -80; x <= 80; x += 20) for (let y = 3; y <= 25; y++) v.set(x, y, 33, '#c9ccd3'); for (let x = -78; x <= 78; x++) { if (x % 20 > 8 && x % 20 < 12) v.set(x, 22, 33, '#9aa0a8'); } v.box(-80, 0, 32, 80, 2, 33, '#5a5e68'); return v; }
function wallV() { const v = new Vox(); for (let x = -150; x <= 150; x++) for (let y = 0; y <= 95; y++) { const tile = x % 12 === 0 || y % 12 === 0; v.set(x, y, 0, tile ? '#d4d9e2' : (hash3(x >> 3, y >> 3, 2) > 0.5 ? '#eef1f6' : '#e8ecf2')); }
  for (let x = -150; x <= 150; x++) v.set(x, 96, 1, '#c3c8d2');
  // shelves with nanotainer racks and boxes
  for (const [sx, sy] of [[-120, 56], [70, 62]]) { v.box(sx, sy, 1, sx + 46, sy, 7, '#b9bec8'); for (let k = 0; k < 9; k++) { const x = sx + 3 + k * 5; v.box(x, sy + 1, 3, x + 1, sy + 5, 4, '#ffffff'); v.box(x, sy + 6, 3, x + 1, sy + 6, 4, k % 3 ? '#7a4cc8' : '#3a7ad0'); }
    v.box(sx + 30, sy + 1, 2, sx + 44, sy + 10, 7, '#f4f4f0'); }
  // framed logo
  if (false) v.box(-40, 58, 1, 40, 86, 1, '#1a1c22'); if (false)  { const w = textWidth('THERANOS') * 2; pixText('THERANOS', (x, y) => v.box(-Math.round(w / 2) + x * 2, 72 - y * 2, 2, -Math.round(w / 2) + x * 2 + 1, 73 - y * 2, 2, '#f4ecd6')); }
  return v; }
function floorV() { const v = new Vox(); for (let x = -150; x <= 150; x++) for (let z = -2; z <= 120; z++) v.set(x, -1, z, ((x >> 3) + (z >> 3)) & 1 ? '#cfd4dc' : '#dde1e8'); return v; }
function bundleV() { const v = new Vox(); v.box(0, 0, 0, 11, 2, 5, '#8fb08a'); for (let x = 0; x <= 11; x++) { v.set(x, 2, 0, '#a9c8a2'); v.set(x, 1, 5, '#7a9a74'); } v.box(4, 0, -0, 6, 2, 5, '#f2ead0'); v.box(4, 3, 0, 6, 3, 5, null);
  v.set(2, 2, 2, '#5f7f5a'); v.set(9, 2, 3, '#5f7f5a'); return v; }
function palletV() { const v = new Vox(); v.box(0, 0, 0, 38, 1, 20, '#b08050'); v.box(0, 2, 0, 38, 3, 20, null); for (const z of [0, 10, 20]) v.box(0, 2, z, 38, 3, z, '#8a6038'); v.box(0, 4, 0, 38, 4, 20, '#c08e5a'); for (let x = 0; x <= 38; x += 4) v.box(x, 4, 0, x, 4, 20, '#a87848'); return v; }
function gavelV() { const v = new Vox(); const Wd = '#7a4524', Wl = '#9a5a30', Wdd = '#5a3018', G = '#e8b830';
  for (let x = -9; x <= 9; x++) for (let y = -5; y <= 5; y++) for (let z = -5; z <= 5; z++) if (Math.hypot(y, z) <= 5.2) v.set(x, y, z, Math.abs(x) === 6 || Math.abs(x) === 7 ? G : Math.abs(x) >= 8 ? Wdd : (hash3(x, y, z) > 0.6 ? Wl : Wd));
  for (let y = -40; y <= -5; y++) for (let x = -1; x <= 1; x++) for (let z = -1; z <= 1; z++) v.set(x, y, z, y < -36 ? Wdd : y % 9 === 0 ? G : Wd);
  return v; }
function blockV() { const v = new Vox(); for (let x = -9; x <= 9; x++) for (let z = -9; z <= 9; z++) if (Math.hypot(x, z) <= 9.3) for (let y = 0; y <= 3; y++) v.set(x, y, z, y === 3 && Math.hypot(x, z) > 8 ? '#9a5a30' : '#7a4524'); return v; }
function handV() { // patient's hand from the left, index finger extended (+x), palm down
  const v = new Vox(); const sk = '#e9b894', skd = '#d49e78', sl = '#5a7ab8';
  v.box(-110, -6, -6, -14, 6, 6, sl); for (let x = -110; x <= -14; x += 5) v.box(x, -6, 6, x, 6, 6, '#4a68a0');           // sleeve
  v.box(-14, -5, -5, -12, 5, 5, '#f2f2f2');
  for (let x = -11; x <= 6; x++) for (let y = -5; y <= 5; y++) for (let z = -6; z <= 6; z++) { if (Math.hypot(y / 5.5, z / 6.5) > 1) continue; v.set(x, y, z, sk); }   // palm/back
  for (let k = 0; k < 3; k++) { const z = -5 + k * 3.5; for (let x = 6; x <= 11; x++) for (let y = -4; y <= -1; y++) v.set(x, y, z, k ? sk : skd); }                    // curled fingers
  for (let x = -6; x <= 3; x++) for (let y = -6; y <= -3; y++) v.set(x, y, 6 + (x > -2 ? 1 : 0), skd);                                                                     // thumb
  for (let x = 7; x <= 22; x++) for (let y = 0; y <= 4; y++) for (let z = 2; z <= 6; z++) { if (x > 19 && Math.hypot(x - 19, (y - 2) * 1.2) > 3.4) continue; v.set(x, y, z, x === 15 && y === 4 ? skd : sk); }   // index finger
  v.box(20, 4, 3, 21, 4, 5, '#f8d8c8');
  return v; }
function lancetV() { const v = new Vox(); v.box(-2, 0, -2, 2, 18, 2, '#f4f6f8'); v.box(-2, 6, 3, 2, 12, 3, '#3a8ad8'); v.box(-1, 19, -1, 1, 21, 1, '#3a8ad8'); v.box(-1, -2, -1, 1, -1, 1, '#d0d4da'); v.set(0, -3, 0, '#c0c4ca'); return v; }
function nanoV() { const v = new Vox(); v.box(-1, 0, -1, 1, 6, 1, '#f6fbff'); v.box(-2, 7, -2, 2, 9, 2, '#7a4cc8'); return v; }

function figure(R) {
  const geo = (vx) => R.vobj(vx, { scale: S, jitter: 0.03 }); const T = R.THREE;
  const root = new T.Group(), hips = new T.Group(); hips.position.y = 27 * S; root.add(hips);
  const torso = geo(torsoV()); hips.add(torso); const neck = new T.Group(); neck.position.y = 18 * S; torso.add(neck); neck.add(geo(headV()));
  const arm = (s) => { const sh = new T.Group(); sh.position.set(s * 9 * S, 16.5 * S, 0); torso.add(sh); sh.add(geo(upperArmV())); const el = new T.Group(); el.position.y = -10 * S; sh.add(el); el.add(geo(foreArmV())); const hand = new T.Group(); hand.position.y = -11 * S; el.add(hand); return { sh, el, hand }; };
  const leg = (s) => { const hp = new T.Group(); hp.position.set(s * 3.5 * S, 0, 0); hips.add(hp); hp.add(geo(thighV())); const kn = new T.Group(); kn.position.y = -13 * S; hp.add(kn); kn.add(geo(shinV())); return { hp, kn }; };
  return { root, torso, neck, L: arm(1), R: arm(-1), LL: leg(1), RL: leg(-1) };
}

export function createScene({ canvas, W, H, from = 0, to = 452, lite = false }) {
  to = Math.max(0, Math.round(Number(to) || 0)); from = 0;
  const R = rig({ canvas, W, H, lite, VW: 74, exposure: 1.05, envI: 0.55, ao: 0.5 }); const { THREE, scene } = R;
  const cnt = counter({ from, to, c0: 1.0, c1: 2.4 });
  const NBUN = Math.max(1, Math.min(45, Math.ceil(to / 12))); const bt = cnt.beats(NBUN);
  // set
  const floor = R.objOf(R.geoOf(floorV(), { scale: S, jitter: 0.02 }), false, R.glossMat); scene.add(floor);
  const wall = R.vobj(wallV(), { scale: S, shadow: false }); wall.position.set(-12, 0, -18); scene.add(wall);
  const ctr = R.vobj(counterV(), { scale: S }); ctr.position.set(0, 0, -16.5); scene.add(ctr);
  const TOP = 29.5 * S;
  const ed = R.vobj(edisonV(), { scale: S, mat: 'gloss' }); ed.scale.setScalar(1.15); ed.position.set(-5, TOP + 2 * S, -16); ed.rotation.y = -0.12; scene.add(ed);
  const drawer = R.vobj(drawerV(), { scale: S }); ed.add(drawer); drawer.position.set(9 * S, 15 * S, 19 * S);
  const SC = R.canvasTex(200, 110); const scr = new THREE.Mesh(new THREE.PlaneGeometry(37 * S, 11.2 * S), new THREE.MeshBasicMaterial({ map: SC.t, toneMapped: false })); R.disposables.push(scr.geometry, scr.material);
  scr.position.set(20 * S, 30.8 * S, 25.4 * S); scr.rotation.x = -Math.atan2(1.6, 1) + 0.25; ed.add(scr);
  const scrGlow = R.glow('#7fd6ff', 26, 0.2, ed); scrGlow.position.set(20 * S, 31 * S, 28 * S);
  const pallet = R.vobj(palletV(), { scale: S }); pallet.position.set(11, 0, 9); scene.add(pallet);
  const bunG = R.geoOf(bundleV(), { scale: S, jitter: 0.04 }); const bundles = [];
  for (let i = 0; i < NBUN; i++) { const b = R.objOf(bunG); b.visible = false; scene.add(b); const layer = Math.floor(i / 9), k = i % 9; bundles.push({ b, tgt: new THREE.Vector3(11 + (1 + (k % 3) * 12.5) * S, (5 + layer * 3) * S, 9 + (2 + Math.floor(k / 3) * 6.2) * S), t0: bt[i] }); }
  const GS = S * 1.15, GL = 40 * GS; const gav = R.vobj(gavelV(), { scale: GS }); const gp = new THREE.Group(); gp.add(gav); gav.rotation.z = Math.PI / 2; gav.position.set(-GL, 0, 0); scene.add(gp); gp.position.set(22 + GL, TOP + 4 * S + 5.2 * GS, -8);
  const sleeve = (() => { const v = new Vox(); v.box(0, -5, -5, 22, 5, 5, '#141418'); v.box(-1, -6, -6, 1, 6, 6, '#1e1e24'); v.box(-6, -3, -3, -2, 3, 3, '#e3b391'); v.box(-8, -1, -3, -6, 2, 2, '#e3b391'); return R.vobj(v, { scale: S }); })(); gp.add(sleeve); sleeve.position.set(-6 * S, 0, 0);
  const blk = R.vobj(blockV(), { scale: S }); blk.position.set(22, TOP, -8); scene.add(blk);
  const shock = R.glow('#fff1c0', 20, 0); shock.position.set(22, TOP + 1, -6);
  // FRAUD: a 3D rubber stamper drives into the Edison's front panel on the guess and leaves a red FRAUD mark on it
  const FS = R.canvasTex(320, 120); { const g = FS.g; g.clearRect(0, 0, 320, 120); g.strokeStyle = '#ff1a30'; g.lineWidth = 10; g.strokeRect(8, 8, 304, 104); g.lineWidth = 3; g.strokeRect(20, 20, 280, 80); g.fillStyle = '#ff1a30'; g.font = 'bold 76px Arial Black, Arial, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('FRAUD', 160, 64);
    g.globalCompositeOperation = 'destination-out'; for (let i = 0; i < 260; i++) { g.fillRect(hash3(i, 1, 9) * 320, hash3(i, 2, 9) * 120, 2 + hash3(i, 3, 9) * 4, 2); } g.globalCompositeOperation = 'source-over'; FS.t.needsUpdate = true; }
  const stamp = new THREE.Mesh(new THREE.PlaneGeometry(30 * S, 11.25 * S), new THREE.MeshBasicMaterial({ map: FS.t, transparent: true, toneMapped: false, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4 })); R.disposables.push(stamp.geometry, stamp.material);
  stamp.position.set(20 * S, 18 * S, 33.2 * S); stamp.rotation.z = 0.1; ed.add(stamp); stamp.visible = false;
  const stamper = (() => { const v = new Vox(); v.box(-15, -6, 0, 15, 6, 1, '#c8121e'); v.box(-16, -7, 2, 16, 7, 5, '#7a4524'); v.box(-16, -7, 5, 16, -7, 5, '#5a3018'); for (let x = -13; x <= 13; x += 4) v.set(x, 7, 4, '#9a5a30');
    v.box(-2, -2, 6, 2, 2, 16, '#3a2a20'); for (let x = -4; x <= 4; x++) for (let y = -4; y <= 4; y++) for (let z = 16; z <= 23; z++) if (Math.hypot(x, y, (z - 19.5) * 1.1) <= 4.4) v.set(x, y, z, '#1a1a1e');
    const o = R.vobj(v, { scale: S }); return o; })();
  ed.add(stamper); stamper.visible = false;
  // lab clutter on the counter: microscope, centrifuge, sample rack
  { const v = new Vox(); v.box(0, 0, 0, 12, 1, 9, '#e9ecf0'); v.box(9, 2, 3, 11, 20, 6, '#f1f2f4'); v.box(2, 18, 3, 11, 21, 6, '#f1f2f4'); v.box(3, 12, 3, 5, 17, 6, '#2a2d36'); v.box(3, 9, 2, 8, 9, 7, '#2a2d36'); v.box(2, 22, 4, 4, 26, 5, '#2a2d36'); v.box(6, 22, 4, 7, 25, 5, '#2a2d36'); v.box(10, 8, 7, 11, 10, 8, '#9aa0a8');
    const ms = R.vobj(v, { scale: S }); ms.position.set(-44, TOP, -14); ms.rotation.y = 0.4; scene.add(ms); }
  { const v = new Vox(); for (let x = -8; x <= 8; x++) for (let z = -8; z <= 8; z++) if (Math.hypot(x, z) <= 8.4) for (let y = 0; y <= 9; y++) v.set(x, y, z, y === 9 ? (Math.hypot(x, z) < 6 ? '#9fc8e8' : '#d9dce1') : y === 4 ? '#3a8ad8' : '#f1f2f4');
    v.box(-3, 1, 8, 3, 3, 9, '#2a2d36'); v.set(0, 2, 10, '#4aff7a', true); const cf = R.vobj(v, { scale: S }); cf.position.set(16, TOP, -12); scene.add(cf); }
  { const v = new Vox(); v.box(0, 0, 0, 20, 2, 6, '#3a7ad0'); for (let k = 0; k < 6; k++) { v.box(2 + k * 3, 3, 2, 3 + k * 3, 9, 3, '#ffffff'); v.box(2 + k * 3, 10, 2, 3 + k * 3, 11, 3, k % 2 ? '#7a4cc8' : '#e8b830'); } const rk = R.vobj(v, { scale: S }); rk.position.set(-38, TOP, -13); scene.add(rk); }
  // Holmes
  const hol = figure(R); scene.add(hol.root); hol.root.position.set(-15, 0, 0);
  const nano = R.vobj(nanoV(), { scale: S * 0.55 }); hol.R.hand.add(nano); nano.position.set(0, -2 * S, 1.2 * S); nano.rotation.x = Math.PI;
  const fill = new THREE.Mesh(new THREE.BoxGeometry(2.2 * S * 0.55, 6 * S * 0.55, 2.2 * S * 0.55), new THREE.MeshStandardMaterial({ color: '#b0101c', roughness: 0.25 })); R.disposables.push(fill.geometry, fill.material); nano.add(fill);
  // patient hand + lancet + blood drop
  const hand = R.vobj(handV(), { scale: S * 0.62 }); hand.position.set(-30, TOP + 4.5, 6); scene.add(hand);
  const lan = R.vobj(lancetV(), { scale: S * 0.62 }); scene.add(lan);
  const dropM = new THREE.MeshStandardMaterial({ color: '#c0101e', roughness: 0.12, metalness: 0.0, emissive: '#3a0005' }); R.disposables.push(dropM);
  const drop = new THREE.Mesh(new THREE.SphereGeometry(0.9, 16, 12), dropM); R.disposables.push(drop.geometry); scene.add(drop);
  const tip = new THREE.Vector3(-30 + 21 * S * 0.62, TOP + 4.5 + 4.6 * S * 0.62, 6 + 4 * S * 0.62);
  // lights: clean bright lab, cool fill, warm key
  scene.add(new THREE.HemisphereLight('#ffffff', '#9aa4b8', 0.9));
  const key = R.keyLight('#fff4e8', 1.7, [-20, 70, 60], 50); key.target.position.set(0, 10, 0);
  const red = new THREE.PointLight('#ff2030', 0, 50, 1.5); red.position.set(4, 28, 8); scene.add(red);
  const bill = R.cubes(lite ? 16 : 28, 1, new THREE.MeshStandardMaterial({ color: '#9fc096', roughness: 0.6 })); R.disposables.push(bill.material);   // loose bills fluttering
  const mtx = new THREE.Matrix4(), q4 = new THREE.Quaternion(), e3 = new THREE.Euler(), v3 = new THREE.Vector3(), sc3 = new THREE.Vector3(), mouth = new THREE.Vector3();
  let lastScr = '';
  const drawScr = (mode, k, fl) => { const g = SC.g; g.fillStyle = mode === 'fraud' ? '#3a0008' : '#06121c'; g.fillRect(0, 0, 200, 110);
    g.fillStyle = '#e8b830'; g.beginPath(); g.arc(16, 16, 6, 0, 7); g.fill(); g.fillStyle = '#e9e2cf'; g.font = 'bold 15px Arial, sans-serif'; g.fillText('theranos', 28, 21);
    if (mode === 'ready') { g.fillStyle = '#7fd6ff'; g.font = 'bold 16px Arial'; g.fillText('INSERT SAMPLE', 30, 66); }
    else if (mode === 'run') { g.fillStyle = '#7fd6ff'; g.font = 'bold 16px Arial'; g.fillText('ANALYZING' + '...'.slice(0, 1 + Math.floor(k * 30) % 3), 30, 60); g.fillStyle = '#1a3a4a'; g.fillRect(20, 74, 160, 12); g.fillStyle = '#3fd6ff'; g.fillRect(20, 74, 160 * k, 12); }
    else { g.fillStyle = fl ? '#ff3a4a' : '#ff8a94'; g.font = 'bold 34px Arial'; g.fillText('FRAUD', 46, 78); }
    SC.t.needsUpdate = true; };
  const dir = new THREE.Vector3(0.1, 0.22, 1).normalize();
  function update(t) {
    const cf = cnt.cntAt(t), count = Math.min(to, Math.max(0, Math.round(cf))); const ts = t - cnt.c1; const win = ts > 0 ? Math.exp(-2.5 * ts) : 0;
    // camera: open tight on the fingertip, pull back to the lab by 0.75 s
    const pk = smooth(seg(t, 0.35, 0.95)); const kick = ts > 0.1 ? 0.5 * Math.exp(-8 * (ts - 0.1)) * Math.sin((ts - 0.1) * 60) : 0; R.look(lerp(-24, 2, pk) + kick, lerp(TOP + 3, 15, pk) - kick * 0.6, 0, lerp(2.5, 1.36, pk) + 0.05 * smooth(seg(t, 1, 3.5)), dir);
    // lancet click + drop
    const lk = seg(t, 0.05, 0.2), lback = seg(t, 0.24, 0.42); lan.position.set(tip.x - 0.2, tip.y + 2.2 + 5 * (1 - lk) * 0.4 + 6 * lback - 0.6 * pulse(t - 0.2, 20), tip.z); lan.rotation.z = 0.1;
    const dk = smooth(seg(t, 0.2, 0.42)) * (1 - smooth(seg(t, 0.5, 0.62))); drop.scale.setScalar(Math.max(0.001, dk)); drop.position.set(tip.x - 0.2, tip.y + 0.9 * dk, tip.z);
    // Holmes: right hand brings the nanotainer to the drop, then turns and slots it into the Edison
    const a1 = smooth(seg(t, 0.15, 0.45)), a2 = smooth(seg(t, 0.6, 0.88)), a3 = smooth(seg(t, 1.0, 1.35));
    hol.root.rotation.y = lerp(-0.55, 1.25, a2) - 0.95 * a3; hol.torso.rotation.set(0.1 * a1 * (1 - a2) + 0.08 * a2, 0, 0); hol.neck.rotation.set(lerp(0.15, 0.05, a2), lerp(-0.2, 0.25, a2) * 0 , 0);
    hol.R.sh.rotation.set(-lerp(0.2, 1.25, a1) - 0.1 * a2 + 0.95 * a3, 0, -lerp(0.15, 0.1, a1)); hol.R.el.rotation.x = -lerp(0.3, 0.6, a1) + 0.3 * a2 + 0.1 * a3;
    hol.L.sh.rotation.set(-0.2 - 0.3 * a1, 0, 0.12 + 0.6 * win); hol.L.el.rotation.x = -0.9 - 0.4 * win;
    hol.LL.hp.rotation.set(-0.05, 0, 0.03); hol.RL.hp.rotation.set(0.05, 0, -0.03);
    hol.root.position.x = -15 + 6.5 * a2 - 3.5 * a3;
    { const live = smooth(seg(t, 1.3, 1.6)); if (live > 0) { // TED-talk pitch to camera while the cash pours out, then the slam startles her
        const g = Math.sin((t - 1.3) * 6.5), jolt = ts > 0.1 ? Math.exp(-7 * (ts - 0.1)) : 0, after = ts > 0.1 ? smooth(clamp01((ts - 0.1) * 4)) : 0;
        hol.root.rotation.y = lerp(hol.root.rotation.y, 0.35 - 0.25 * after, live);
        hol.R.sh.rotation.set(lerp(hol.R.sh.rotation.x, -0.9 - 0.25 * g + 0.75 * after, live), 0, lerp(hol.R.sh.rotation.z, -0.35 + 0.25 * after, live)); hol.R.el.rotation.x = lerp(hol.R.el.rotation.x, -0.9 + 0.2 * g + 0.7 * after, live);
        hol.L.sh.rotation.set(lerp(hol.L.sh.rotation.x, -0.25 + 0.15 * after, live), 0, lerp(hol.L.sh.rotation.z, 0.5 - 0.35 * after, live)); hol.L.el.rotation.x = lerp(hol.L.el.rotation.x, -1.5 + 0.9 * after, live);
        hol.torso.rotation.x = lerp(hol.torso.rotation.x, 0.04 * g - 0.12 * jolt, live); hol.torso.rotation.z = 0.03 * Math.sin((t - 1.3) * 3.2) * live * (1 - after);
        hol.hips_y = 0; hol.root.position.y = 0.35 * jolt * Math.abs(Math.sin(ts * 30)) + 0.12 * Math.abs(g) * live * (1 - after);
        hol.root.position.x += -1.6 * after; hol.neck.rotation.y = lerp(0, 0.35 * Math.sin((t - 1.3) * 2.4) * (1 - after) - 0.5 * after, live); } }
    fill.scale.y = Math.max(0.01, smooth(seg(t, 0.45, 0.62))); fill.position.y = (3 + 3 * (1 - fill.scale.y)) * S * 0.55 - 0.2;
    nano.visible = t < 1.02;
    // drawer opens 0.7 -> closes 1.05; screen
    const dopen = smooth(seg(t, 0.6, 0.76)) * (1 - smooth(seg(t, 0.98, 1.12))); drawer.position.z = (19 + 9 * dopen) * S;
    const mode = ts > 0.05 ? 'fraud' : t > 1.05 ? 'run' : 'ready'; const kk = cnt.frac(t); const fl = mode === 'fraud' && Math.floor(t * 8) % 2 === 0;
    const sk = mode + '|' + Math.round(kk * 40) + '|' + Math.floor(t * 4) + fl; if (sk !== lastScr) { lastScr = sk; drawScr(mode, kk, fl); }
    scrGlow.material.color.set(mode === 'fraud' ? '#ff3040' : '#7fd6ff'); scrGlow.material.opacity = mode === 'fraud' ? 0.6 + 0.3 * (fl ? 1 : 0) : 0.25;
    red.intensity = mode === 'fraud' ? 260 * (0.5 + 0.5 * (fl ? 1 : 0)) : 0;
    // bundles: shoot out of the bay mouth and arc onto the pallet
    ed.updateMatrixWorld(true); mouth.set(20 * S, 17 * S, 38 * S); ed.localToWorld(mouth);
    let lastFly = 0;
    for (const B of bundles) { const s = t - B.t0; if (s < -0.02 || to === 0) { B.b.visible = false; continue; } B.b.visible = true; const k = clamp01(s / 0.36);
      const kx = smooth(clamp01((k - 0.15) / 0.85)); v3.copy(mouth).lerp(B.tgt, kx); v3.z = lerp(mouth.z, B.tgt.z, Math.min(1, k * 1.8)); v3.y += Math.sin(k * Math.PI) * 5; B.b.position.copy(v3); B.b.rotation.set((1 - k) * 0.5, (1 - k) * 1.2, (1 - k) * 0.4); B.b.scale.setScalar(lerp(0.4, 1, Math.min(1, k * 2))); if (k < 1) lastFly = 1; }
    for (let i = 0; i < bill.count; i++) { const s = (t - 0.95 - i * 0.06); if (s < 0 || to === 0 || t > cnt.c1 + 0.5) { mtx.makeScale(0, 0, 0); bill.setMatrixAt(i, mtx); continue; } const u = (s % 1.1);
      v3.set(mouth.x + u * (6 + hash3(i, 1, 1) * 10), mouth.y + u * 6 - u * u * 9, mouth.z + hash3(i, 2, 1) * 4 + u * 5); e3.set(u * 7 + i, u * 5, i); q4.setFromEuler(e3); sc3.set(2.4, 0.08, 1.1); mtx.compose(v3, q4, sc3); bill.setMatrixAt(i, mtx); }
    bill.instanceMatrix.needsUpdate = true;
    // gavel: lifts as the count runs, slams on the guess
    const lift = smooth(seg(t, 1.5, 2.3)); const slam = ts > 0 ? clamp01(ts / 0.1) ** 2 : 0;
    gp.rotation.z = -lerp(0.12, 0.8, lift) * (1 - slam) + 0.05 * pulse(ts - 0.1, 14);
    shock.material.opacity = ts > 0.1 ? 0.9 * Math.exp(-5 * (ts - 0.1)) : 0; shock.scale.setScalar(1 + 2.5 * clamp01((ts - 0.1) * 3));
    // the stare: tiny head shake on the slam
    hol.neck.rotation.z = ts > 0.1 ? 0.08 * Math.sin(ts * 30) * Math.exp(-5 * ts) : 0;
    { // stamper: swings in from the front-right, hits the panel at ts 0.22, holds a beat, lifts off up and out of frame
      const a = ts - 0.02, hitT = 0.2; stamper.visible = a > 0 && a < 0.6; stamp.visible = a >= hitT;
      if (stamper.visible) { let z, y, x, rz, ry = 0; if (a < hitT) { const k = a / hitT, e = k * k; z = lerp(70, 33.4, e); y = lerp(44, 18, e); x = lerp(40, 20, e); rz = 0.1 + 0.4 * (1 - e); ry = 1.1 * (1 - e); }
        else { const k = clamp01((a - hitT - 0.1) / 0.28), e = k * k; z = 33.4 + 40 * e - 0.4 * pulse(a - hitT, 30); y = 18 + 46 * e; x = 20 + 20 * e; rz = 0.1 - 0.2 * e; ry = -0.9 * e; }
        stamper.position.set(x * S, y * S, z * S); stamper.rotation.set(0, ry, rz); }
      if (stamp.visible) { const k = clamp01((a - hitT) / 0.08); stamp.scale.setScalar(1.06 - 0.06 * k); } }
    return { count, settle: ts > 0 ? Math.exp(-6 * ts) * Math.sin(ts * 14) : 0, fadeIn: seg(t, 0, 0.2), fadeOut: seg(t, OUT0, D) };
  }
  update(0);
  return { D, update, render: R.render, degrade: R.degrade, dispose: R.dispose };
}

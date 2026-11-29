// Nov 30 (Kytheros Day 21) Q1: "Trump says the SEC will force Fox to say "Super Intelligence." How many times did Marjorie
// Taylor Greene type "Artificial Intelligence" in reply?" (unit: times).
// A Fox-style news desk. Trump (orange swoop, red tie, jabbing finger) shouts "SUPER INTELLIGENCE!" in a red speech bubble.
// Greene (blonde bob, red lips, black blazer) thumbs her phone and every beat a blue "ARTIFICIAL INTELLIGENCE" reply flies off
// it and stacks into a tower between them (a feed that scrolls once it is taller than five). When the count lands she pops
// "HAVE A NICE DAY!" and waves; Trump slumps away. Count UP from 0. Depends on the guess only, never the answer.
import * as THREE from 'three';
import { Vox, hash3 } from './voxel.js';
import { rig, counter, seg, smooth, clamp01, pulse, lerp } from './n27-rig.js';

export const UNIT = 'TIMES';
const D = 3.45, OUT0 = 3.1, S = 0.85, DESK = 14.5, BW = 27, BH = 8.0, PITCH = 8.2, MAXV = 5, FLY = 0.24;

const SKT = '#eb9460', SKTD = '#d07a46', SKTL = '#fbdcc4', HT = '#d98318', HTL = '#f2a526', HTD = '#a85a14';
const SKG = '#f6d2bc', SKGD = '#e6b49c', HG = '#d9b258', HGL = '#eed289', HGD = '#ab8230';
const NAVY = '#17234a', NAVYL = '#25356a', BLK = '#18181d', BLKL = '#2a2a33';

// ---------- Trump ----------
function torsoT() { const v = new Vox();
  for (let y = 0; y <= 20; y++) { const w = y >= 15 ? 8 : 7; for (let x = -w; x <= w; x++) for (let z = -3; z <= 3; z++) { if (Math.abs(x) < w && Math.abs(z) < 3 && y > 0 && y < 20) continue; v.set(x, y, z, y >= 19 ? NAVYL : NAVY); } }
  for (let y = 9; y <= 20; y++) { const hw = 1 + Math.floor((y - 9) / 4); for (let x = -hw; x <= hw; x++) v.set(x, y, 3, '#f4f4f6'); }        // white shirt V
  for (const s of [-1, 1]) { for (let y = 9; y <= 19; y++) { const x = s * (2 + Math.floor((y - 9) / 4)); v.set(x, y, 4, NAVYL); v.set(x + s, y, 3, NAVYL); } }   // lapels
  v.set(-1, 20, 4, '#ffffff'); v.set(1, 20, 4, '#ffffff'); v.set(-2, 19, 4, '#ffffff'); v.set(2, 19, 4, '#ffffff');   // collar points
  for (let y = 3; y <= 19; y++) { const knot = y >= 17, tail = y <= 6; const hw = knot ? 1 : tail ? 2 : 1; for (let x = -hw; x <= hw; x++) { if (knot && y === 19 && x !== 0 && Math.abs(x) > 1) continue; v.set(x, y, 4, (x + y) % 5 === 0 ? '#a8121c' : '#d41f2a'); } }
  v.set(0, 2, 4, '#d41f2a'); v.set(-1, 2, 4, '#a8121c'); v.set(1, 2, 4, '#a8121c');
  v.set(-5, 14, 4, '#e8e8f0'); v.set(-5, 13, 4, '#d41f2a'); v.set(-6, 14, 4, '#e8e8f0');   // flag pin
  return v; }
function headT() { const v = new Vox();
  v.box(-3, 0, -3, 3, 4, 3, SKTD);
  for (let y = 4; y <= 18; y++) for (let x = -7; x <= 7; x++) for (let z = -6; z <= 5; z++) {
    const hw = y <= 6 ? 4 + (y - 4) * 0.8 : y >= 18 ? 4.5 : 6; if (Math.abs(x) > hw) continue; if (y >= 17 && z < -3) continue;
    v.set(x, y, z, y <= 5 ? SKTD : (Math.abs(x) >= 5 && z < 1 ? '#e69660' : SKT)); }
  for (const s of [-1, 1]) { v.set(s * 7, 10, 0, SKT); v.set(s * 7, 9, 0, SKTD); v.set(s * 7, 11, 0, SKT); }     // ears
  for (let x = -5; x <= 5; x++) { v.set(x, 5, 5, '#e89868'); }   // jowl line
  for (const s of [-1, 1]) { for (let x = 1; x <= 4; x++) for (let y = 10; y <= 12; y++) v.set(s * x, y, 5, SKTL);   // pale goggle-tan patches
    v.set(s * 3, 11, 5, '#ffffff'); v.set(s * 2, 11, 5, '#ffffff'); v.set(s * 2, 11, 6, '#4a6e9a'); v.set(s * 4, 11, 5, SKTL);
    v.set(s * 2, 12, 6, '#a86a38'); v.set(s * 3, 12, 6, '#a86a38');
    for (let x = 1; x <= 5; x++) v.set(s * x, 13 + (x >= 4 ? 0 : -0), 6, '#f0b030'); v.set(s * 1, 13, 6, '#e09a22'); v.set(s * 5, 13, 6, '#f0b030'); v.set(s * 4, 14, 6, '#f0b030'); }   // thick brows
  v.set(0, 8, 6, '#e08a58'); v.set(0, 9, 6, '#e8955f'); v.set(0, 10, 5, '#e8955f'); v.set(-1, 8, 5, '#e08a58'); v.set(1, 8, 5, '#e08a58');
  for (let x = -2; x <= 2; x++) v.set(x, 6, 5, '#b8584c'); for (let x = -1; x <= 1; x++) v.set(x, 7, 6, '#d98878'); v.set(-3, 7, 5, '#c97a5a'); v.set(3, 7, 5, '#c97a5a');   // pursed, downturned mouth
  v.set(-3, 6, 5, '#c97a5a'); v.set(3, 6, 5, '#c97a5a');
  // the hair: tall golden swoop, combed forward over the forehead to one side
  for (let x = -8; x <= 8; x++) for (let z = -7; z <= 7; z++) for (let y = 13; y <= 24; y++) { const r = Math.hypot(x / 7.8, (y - 18) / 6.4, z / 7.4); if (r > 1) continue; if (z >= 4 && y < 17) continue; if (z >= 3 && y < 16 && Math.abs(x) < 6) continue;
    v.set(x, y, z, y > 21 && hash3(x, y, z) > 0.4 ? HTL : hash3(x, y, z) > 0.78 ? HTL : (z < -2 || y < 15) ? HTD : HT); }
  for (let y = 15; y <= 20; y++) for (let x = -6; x <= 9; x++) { const reach = x > 2 ? 5 : x > -2 ? 4 : 2; for (let z = 5; z <= 5 + reach; z++) { if (y - 15 > 3.5 + (x + 5) / 4) continue; if (y === 15 && x < 1) continue; v.set(x, y, z, hash3(x, y, z) > 0.6 ? HTL : HT); } }   // forward swoop over the brow
  for (let y = 18; y <= 24; y++) for (let x = 5; x <= 11; x++) if (x - 5 <= 24 - y + 1) for (let z = 0; z <= 5; z++) v.set(x, y, z, z > 3 ? HTL : HT);     // sweep flick to the side
  for (const s of [-1, 1]) for (let y = 11; y <= 15; y++) v.set(s * 7, y, -1, HTD);
  return v; }
// ---------- Greene ----------
function torsoG() { const v = new Vox();
  for (let y = 0; y <= 19; y++) { const w = y >= 15 ? 7 : 6; for (let x = -w; x <= w; x++) for (let z = -3; z <= 3; z++) { if (Math.abs(x) < w && Math.abs(z) < 3 && y > 0 && y < 19) continue; v.set(x, y, z, y >= 18 ? BLKL : BLK); } }
  for (let y = 7; y <= 19; y++) { const hw = Math.floor((y - 5) / 4); for (let x = -hw; x <= hw; x++) v.set(x, y, 3, '#f6f2ee'); }   // blouse V
  for (const s of [-1, 1]) for (let y = 7; y <= 19; y++) { const x = s * (2 + Math.floor((y - 7) / 4)); v.set(x, y, 4, BLKL); }
  for (let i = 0; i < 9; i++) { const x = Math.round(Math.sin(i / 8 * Math.PI) * 3) * (i % 2 ? 1 : 1); v.set(i - 4, 17 - Math.round(Math.sin(i / 8 * Math.PI) * 3), 4, '#e8c24a'); }   // gold chain
  v.set(5, 13, 4, '#d41f2a'); v.set(6, 13, 4, '#ffffff'); v.set(5, 12, 4, '#2a4aa8'); v.set(6, 12, 4, '#2a4aa8');   // flag pin
  return v; }
function headG() { const v = new Vox();
  v.box(-2, 0, -2, 2, 4, 2, SKGD);
  for (let y = 4; y <= 16; y++) for (let x = -5; x <= 5; x++) for (let z = -4; z <= 4; z++) { const hw = y <= 5 ? 3 : y <= 7 ? 4 : 5; if (Math.abs(x) > hw) continue; v.set(x, y, z, y <= 5 ? SKGD : SKG); }
  for (const s of [-1, 1]) { v.set(s * 2, 10, 4, '#ffffff'); v.set(s * 3, 10, 4, '#2f78d8'); v.set(s * 4, 10, 4, '#ffffff'); v.set(s * 2, 11, 4, '#b88a78'); v.set(s * 3, 11, 4, '#4a3228'); v.set(s * 4, 11, 4, '#4a3228');
    v.set(s * 3, 9, 4, '#e8b8a4');
    for (let x = 1; x <= 4; x++) v.set(s * x, 13, 4, '#6e4a1a'); v.set(s * 4, 12, 4, '#6e4a1a');
    v.set(s * 4, 8, 4, '#f4c0b2'); }
  v.set(0, 8, 5, SKGD); v.set(0, 9, 4, SKG);
  for (let x = -2; x <= 2; x++) v.set(x, 6, 4, '#c8283c'); v.set(-3, 7, 4, '#d86a70'); v.set(3, 7, 4, '#d86a70');
  // blonde bob with a side part, fringe swept across the forehead
  for (let x = -7; x <= 7; x++) for (let z = -7; z <= 6; z++) for (let y = 3; y <= 20; y++) { const r = Math.hypot(x / 6.6, (y - 13) / 5.6, z / 6.4); if (r > 1) continue; if (z >= 4 && y < 14) continue; if (y < 12 && Math.abs(x) < 6 && z > -1) continue;
    v.set(x, y, z, x === -2 && y >= 17 ? HGD : hash3(x, y, z) > 0.72 ? HGL : y < 8 ? HGD : HG); }
  for (let y = -2; y <= 12; y++) for (const s of [-1, 1]) for (let z = -6; z <= 3; z++) { v.set(s * 6, y, z, hash3(z, y, 3) > 0.7 ? HGL : HG); if (y < 9) v.set(s * 7, y, z, HG); if (y < 4) v.set(s * 8, y, z, HGD); }
  for (let x = -7; x <= 7; x++) for (let y = -2; y <= 10; y++) v.set(x, y, -6, hash3(x, y, 7) > 0.7 ? HGL : HG);
  for (let x = -2; x <= 5; x++) for (let y = 14; y <= 16; y++) { if (y === 14 && x < 1) continue; v.set(x, y, 5, y === 16 ? HGL : HG); }   // fringe
  for (const s of [-1, 1]) v.set(s * 6, 7, 1, '#e8c24a');    // earrings
  return v; }
function upperArm(c) { const v = new Vox(); v.box(-2, -10, -2, 2, 0, 2, c); return v; }
function foreArm(c, skin, hand) { const v = new Vox(); v.box(-2, -8, -2, 2, 0, 2, c); v.box(-2, -9, -2, 2, -9, 2, '#f4f4f6'); v.box(-2, -12, -2, 2, -10, 2, skin);
  if (hand === 'point') { v.box(-1, -17, 0, 0, -13, 1, skin); v.box(-2, -12, -2, 2, -10, 2, skin); }
  return v; }
function figure(R, kind) {
  const T = R.THREE, tr = kind === 'T'; const geo = (vx) => R.vobj(vx, { scale: S, jitter: 0.03 });
  const sk = tr ? SKT : SKG, sl = tr ? NAVY : BLK;
  const root = new T.Group(); const torso = geo(tr ? torsoT() : torsoG()); root.add(torso); const neck = new T.Group(); neck.position.y = (tr ? 20 : 19) * S; torso.add(neck); const hd = geo(tr ? headT() : headG()); hd.scale.setScalar(1.15); neck.add(hd);
  const arm = (s, hand) => { const sh = new T.Group(); sh.position.set(s * (tr ? 9.5 : 8.5) * S, (tr ? 17.5 : 16.5) * S, 0); torso.add(sh); sh.add(geo(upperArm(sl))); const el = new T.Group(); el.position.y = -10 * S; sh.add(el); el.add(geo(foreArm(sl, sk, hand))); const h = new T.Group(); h.position.y = -11 * S; el.add(h); return { sh, el, hand: h }; };
  return { root, torso, neck, L: arm(1, tr ? 'point' : 'fist'), R: arm(-1, 'fist') };
}
function phoneV() { const v = new Vox(); v.box(-4, -7, -1, 4, 7, 0, '#24262d'); v.box(-4, -7, -1, 4, -7, 0, '#3a3d48'); v.box(-3, 3, 1, 0, 6, 1, '#12131a'); v.set(-2, 5, 2, '#3a6aa8'); v.box(-1, -1, 1, 1, 1, 1, '#c9ccd6'); return v; }
function deskV() { const v = new Vox();
  v.box(-60, -13, 4, 60, 0, 22, '#1a2a56'); v.box(-61, -1, 3, 61, 0, 23, '#2d3a68');
  for (let x = -60; x <= 60; x++) { v.set(x, -4, 23, '#d92e2e'); v.set(x, -5, 23, '#d92e2e'); v.set(x, -7, 23, '#f4f4f6'); v.set(x, -9, 23, '#2f6fe0'); if (x % 8 === 0) for (let y = -12; y <= -2; y++) v.set(x, y, 23, '#22346c'); }
  return v; }
function slabV(col, colD) { const v = new Vox(); const w = Math.round(BW / S), h = Math.round(BH / S);
  for (let x = 0; x < w; x++) for (let y = 0; y < h; y++) { if ((x < 2 && (y < 2 || y >= h - 2)) || (x >= w - 2 && (y < 2 || y >= h - 2)) ) continue; if ((x === 0 || x === w - 1) && (y < 3 || y >= h - 3)) continue;
    for (let z = 0; z < 3; z++) v.set(x, y, z, y === 0 || x === 0 ? colD : col); }
  return v; }

export function createScene({ canvas, W, H, from = 0, to = 5, lite = false }) {
  to = Math.max(0, Math.round(Number(to) || 0)); from = 0;
  const R = rig({ canvas, W, H, lite, VW: 78, exposure: 0.92, envI: 0.35, ao: 0.5, shadow: 2048 }); const { scene } = R;
  const cnt = counter({ from, to, c0: 0.85, c1: 2.5 });
  const NB = Math.max(0, Math.min(lite ? 24 : 36, to)); const bt = cnt.beats(NB);
  // backdrop
  const WL = R.canvasTex(512, 400); { const g = WL.g; const gr = g.createLinearGradient(0, 0, 0, 400); gr.addColorStop(0, '#0b1535'); gr.addColorStop(1, '#1b2a62'); g.fillStyle = gr; g.fillRect(0, 0, 512, 400);
    const rl = g.createRadialGradient(100, 280, 10, 100, 280, 190); rl.addColorStop(0, 'rgba(255,60,60,0.38)'); rl.addColorStop(1, 'rgba(255,60,60,0)'); g.fillStyle = rl; g.fillRect(0, 0, 512, 400);
    const bl = g.createRadialGradient(420, 280, 10, 420, 280, 190); bl.addColorStop(0, 'rgba(80,150,255,0.38)'); bl.addColorStop(1, 'rgba(80,150,255,0)'); g.fillStyle = bl; g.fillRect(0, 0, 512, 400);
    g.fillStyle = 'rgba(255,255,255,0.05)'; for (let x = 0; x < 512; x += 32) g.fillRect(x, 0, 2, 400);
    g.fillStyle = '#d92e2e'; g.fillRect(0, 118, 512, 5); g.fillStyle = '#f4f4f6'; g.fillRect(0, 126, 512, 3); g.fillStyle = '#2f6fe0'; g.fillRect(0, 132, 512, 5);
    for (let i = 0; i < 30; i++) { g.fillStyle = 'rgba(255,255,255,0.5)'; g.fillRect(hash3(i, 1, 4) * 512, hash3(i, 2, 4) * 100, 2, 2); } WL.t.needsUpdate = true; }
  const wall = new THREE.Mesh(new THREE.PlaneGeometry(190, 148), new THREE.MeshBasicMaterial({ map: WL.t, toneMapped: false })); R.disposables.push(wall.geometry, wall.material); wall.position.set(0, 36, -16); scene.add(wall);
  const desk = R.vobj(deskV(), { scale: S, mat: 'gloss' }); desk.position.set(0, DESK, -6); scene.add(desk);
  // bubbles: shared geometry + text planes
  const txt = (lines, bg, fg, w = 224, h = 96, font = 31) => { const T = R.canvasTex(w, h); const g = T.g; g.clearRect(0, 0, w, h); g.fillStyle = fg; g.font = `bold ${font}px Arial Black, Arial, sans-serif`; g.textAlign = 'center'; g.textBaseline = 'middle';
    lines.forEach((l, i) => g.fillText(l, w / 2, h / 2 + (i - (lines.length - 1) / 2) * (font + 3))); T.t.needsUpdate = true; return T.t; };
  const tReply = txt(['ARTIFICIAL', 'INTELLIGENCE'], null, '#ffffff', 224, 96, 30), tSuper = txt(['SUPER', 'INTELLIGENCE!'], null, '#ffffff', 224, 96, 30), tDay = txt(['HAVE A', 'NICE DAY!'], null, '#17234a', 224, 96, 32);
  const slabGeo = (col, colD) => R.geoOf(slabV(col, colD), { scale: S, jitter: 0.03 });
  const gReply = slabGeo('#2f8cff', '#1f62c0'), gSuper = slabGeo('#e23a32', '#a82420'), gDay = slabGeo('#ffe27a', '#d9ad32');
  const planeMat = (map) => { const m = new THREE.MeshBasicMaterial({ map, transparent: true, toneMapped: false, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -3 }); R.disposables.push(m); return m; };
  const mReply = planeMat(tReply), mSuper = planeMat(tSuper), mDay = planeMat(tDay);
  const plGeo = new THREE.PlaneGeometry(BW * 0.96, BH * 0.96); R.disposables.push(plGeo);
  const bubble = (geo, mat, tailDir) => { const g = new THREE.Group(); const o = R.objOf(geo); g.add(o); const p = new THREE.Mesh(plGeo, mat); p.position.set(BW / 2, BH / 2, 3 * S + 0.05); g.add(p);
    const tail = (() => { const v = new Vox(); for (let i = 0; i < 5; i++) v.box(0, -i, 0, 4 - i, -i, 2, i === 4 ? '#ffffff' : '#ffffff'); return null; })(); g.userData.tail = tail; return g; };
  const bubbles = Array.from({ length: NB }, () => { const b = bubble(gReply, mReply); b.visible = false; scene.add(b); return b; });
  const superB = bubble(gSuper, mSuper); scene.add(superB); const dayB = bubble(gDay, mDay); dayB.visible = false; scene.add(dayB);
  // people
  const tru = figure(R, 'T'), gre = figure(R, 'G'); scene.add(tru.root, gre.root);
  const TX = -27.5, GX = 27.5, BY = DESK - 2.2; tru.root.position.set(TX, BY, -3); gre.root.position.set(GX, BY, -3); tru.root.rotation.y = 0.42; gre.root.rotation.y = -0.42;
  const phone = R.vobj(phoneV(), { scale: S * 0.9 }); gre.R.hand.add(phone); phone.position.set(-0.4, -1.2, 1.4); phone.rotation.set(-0.3, 0.1, 0.1);
  const screenGlow = R.glow('#bfe0ff', 15, 0.0); screenGlow.position.set(GX - 5, BY + 22, 6);
  const hit = R.glow('#8cc4ff', 34, 0); const hit2 = R.glow('#fff1b0', 40, 0);
  // lights
  scene.add(new THREE.HemisphereLight('#dfe8ff', '#7a82a8', 0.6));
  const key = R.keyLight('#fff0dc', 1.35, [-26, 74, 70], 62); key.target.position.set(0, 20, 0);
  const fillL = new THREE.DirectionalLight('#7fa8ff', 0.6); fillL.position.set(60, 30, 40); scene.add(fillL);
  // confetti of tiny cubes at the landing
  const NC = lite ? 16 : 30; const conf = R.cubes(NC, 0.7, new THREE.MeshBasicMaterial({ color: '#ffd23a', toneMapped: false })); R.disposables.push(conf.material);
  const mtx = new THREE.Matrix4(), qq = new THREE.Quaternion(), ee = new THREE.Euler(), vv = new THREE.Vector3(), ss = new THREE.Vector3();
  const slotY = (i, nL) => DESK + 1.2 + (i + 1 - Math.max(0, nL - MAXV)) * PITCH;
  const phoneW = new THREE.Vector3(GX - 6.5, BY + 26, 3);
  const TOWX = -BW / 2;
  const dir = new THREE.Vector3(0.04, 0.2, 1).normalize();
  const pre = new Array(NB);
  function update(t) {
    const cf = cnt.cntAt(t), count = Math.min(to, Math.max(0, Math.round(cf))); const ts = t - cnt.c1; const done = ts > 0 ? 1 : 0;
    const push = smooth(seg(t, 0, 0.9)); R.look(0, 39.5, 0, lerp(1.12, 1.0, push) + 0.03 * smooth(seg(t, 1, 3.4)), dir);
    // landed progress for the scrolling feed
    let nL = 0; for (let j = 0; j < NB; j++) nL += smooth(seg(t, bt[j] - FLY, bt[j] + 0.1));
    // Trump's bubble: shouted onto the desk, it becomes the base of the reply tower (and scrolls off once the feed is long)
    { const a = smooth(seg(t, 0, 0.2)), sc = Math.max(0.001, a), sl = 0 - Math.max(0, nL - MAXV); superB.visible = sl > -1 && a > 0;
      superB.scale.set(sc * (1 + 0.05 * pulse(t - 0.15, 8)), sc, 1);
      superB.position.set(TOWX + BW * (1 - sc) / 2, DESK + 1.2 + sl * PITCH, 3.5); superB.rotation.z = 0.04 * (1 - a); }
    // reply bubbles: fly off Greene's phone into the tower
    let last = -1; for (let i = 0; i < NB; i++) { const b = bubbles[i], tf = t - (bt[i] - FLY); if (tf < 0) { b.visible = false; continue; }
      const k = clamp01(tf / FLY), e = k * k * (3 - 2 * k), landed = t - bt[i]; const slot = i + 1 - Math.max(0, nL - MAXV);
      const ty = slotY(i, nL), tx = TOWX; const px = phoneW.x - BW * 0.35, py = phoneW.y + 1;
      const sink = clamp01(slot + 1);   // slides under the desk top when scrolled off
      b.visible = slot > -1;
      const sq = landed > 0 ? 1 - 0.16 * pulse(landed, 16) * Math.cos(landed * 40) : 1;
      b.scale.set(lerp(0.35, 1, e) * (2 - sq) ** 0.5, lerp(0.35, 1, e) * sq, 1);
      b.position.set(lerp(px, tx, e), lerp(py, ty, e) + 9 * Math.sin(Math.PI * k) * (landed > 0 ? 0 : 1), 3.5);
      b.rotation.z = (1 - e) * 0.5 * (i % 2 ? 1 : -1); if (landed >= 0) last = i; }
    // the landing flash + confetti
    const lastT = last >= 0 ? bt[last] : -9, la = t - lastT; const lastY = last >= 0 ? slotY(last, nL) + BH / 2 : 0;
    hit.material.opacity = last >= 0 && la >= 0 ? 0.55 * Math.exp(-9 * la) : 0; hit.position.set(0, lastY, 6);
    hit2.material.opacity = ts > 0 ? 0.6 * Math.exp(-3.5 * ts) * smooth(seg(ts, 0, 0.1)) : 0; hit2.position.set(0, lastY + 4, 6);
    for (let i = 0; i < NC; i++) { const u = ts > 0 ? ts : -1; const on = u > 0 && u < 1.1 && NB > 0; if (!on) { sss(0); continue; } const a = hash3(i, 3, 5) * 6.28, sp = 8 + hash3(i, 5, 1) * 18;
      vv.set(Math.cos(a) * sp * u * 0.9, lastY + 2 + Math.sin(a) * sp * u * 0.7 - 12 * u * u, 8 + hash3(i, 7, 2) * 4); ee.set(u * 6 + i, u * 5, i); qq.setFromEuler(ee); const sc = 1 - smooth(seg(u, 0.55, 1.1)); ss.set(sc, sc, sc); mtx.compose(vv, qq, ss); conf.setMatrixAt(i, mtx); }
    function sss(s) { ss.set(s, s, s); vv.set(0, -99, 0); mtx.compose(vv, qq, ss); for (let i = 0; i < NC; i++) conf.setMatrixAt(i, mtx); }
    conf.instanceMatrix.needsUpdate = true;
    // Greene: thumbs on the phone, then she pockets the typing and waves
    const typing = smooth(seg(t, 0.3, 0.6)) * (1 - smooth(seg(ts, 0, 0.12))); const wave = smooth(seg(ts, 0.1, 0.35));
    const th = Math.sin(t * 46) * 0.06 * typing, th2 = Math.sin(t * 46 + 2) * 0.06 * typing;
    gre.torso.rotation.set(0.06 * typing + 0.02 * Math.sin(t * 5), -0.04, 0);
    gre.neck.rotation.set(0.28 * typing * (1 - wave), 0.15 * wave * 0 - 0.1 * wave, 0.08 * wave);
    gre.R.sh.rotation.set(lerp(-1.15, -0.5, wave) - 0.0, 0.25, 0.0); gre.R.el.rotation.x = lerp(-1.25 + th, -0.9, wave);
    gre.L.sh.rotation.set(lerp(-1.1, 0.0, wave), 0, lerp(-0.1, 2.6 + 0.3 * Math.sin(ts * 14), wave)); gre.L.el.rotation.x = lerp(-1.25 + th2, -0.2, wave);
    phone.rotation.x = -0.3 + 0.1 * Math.sin(t * 46) * typing; gre.R.hand.rotation.x = 0.1;
    screenGlow.material.opacity = 0.32 * typing + 0.05; screenGlow.position.y = BY + 22 + 0.6 * Math.sin(t * 46) * typing;
    const bounce = 0.5 * Math.abs(Math.sin(t * 9)) * typing * 0.3; gre.root.position.y = BY + bounce + (ts > 0.05 ? 0.4 * pulse(ts - 0.05, 9) * Math.abs(Math.sin(ts * 25)) : 0);
    // Trump: jabbing finger, rocking, then deflates when the count lands
    const rant = smooth(seg(t, 0, 0.2)) * (1 - smooth(seg(ts, 0, 0.3)));
    const jab = Math.sin(t * 8.5) * rant;
    tru.L.sh.rotation.set(lerp(-0.3, -1.45 + 0.18 * jab, rant), 0, lerp(0.2, 1.1, rant)); tru.L.el.rotation.x = -0.35 * rant + 0.3 * jab * rant;
    tru.R.sh.rotation.set(-0.15 * rant, 0, -0.18 - 0.55 * rant * (0.5 + 0.5 * Math.sin(t * 4))); tru.R.el.rotation.x = -0.5 * rant;
    tru.torso.rotation.set(0.05 * rant + 0.05 * jab, 0.12 * Math.sin(t * 4.3) * rant, -0.05 * rant);
    tru.neck.rotation.set(-0.05 * rant, lerp(0.05 * Math.sin(t * 5.1), -0.55, smooth(seg(ts, 0.1, 0.5))), 0.07 * jab);
    tru.root.position.y = BY + 0.35 * Math.abs(jab) * rant;
    // "HAVE A NICE DAY!" pops over Greene
    { const k = smooth(seg(ts, 0.22, 0.4)); const pop = k > 0 ? 1 + 0.12 * Math.sin(Math.min(1, (ts - 0.22) / 0.22) * Math.PI) : 0; dayB.visible = k > 0; const ds = 0.8 * k * pop; dayB.scale.setScalar(Math.max(0.001, ds)); dayB.position.set(38.5 - BW * ds, BY + 40 + 0.5 * Math.sin(ts * 6), -2); dayB.rotation.z = -0.04; }
    return { count, settle: ts > 0 ? Math.exp(-6 * ts) * Math.sin(ts * 14) : 0, fadeIn: seg(t, 0, 0.2), fadeOut: seg(t, OUT0, D) };
  }
  update(0);
  return { D, update, render: R.render, degrade: R.degrade, dispose: R.dispose };
}

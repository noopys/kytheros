// Dec 1 (Kytheros Day 22) Q1: "AI critic Ro Khanna admits his photo watching Michigan-Ohio State with Dad was AI-edited. The blowout
// was real. Michigan lost by how many points?" (unit: points).
// A living room at night, TV glowing between two armchairs. Ro Khanna (neat black side-part, huge grin, navy blazer) and his Dad (grey
// hair, round glasses, grey moustache, sweater vest) watch the game. The TV scoreboard reads MICH 0 and OSU = the count: scarlet pixels
// march the field and every beat the screen flashes, a football pops out of the TV and Ro's grin sags. When the count lands Dad
// reaches for the remote, CLICK, the TV collapses to a dot while Ro facepalms. Count UP from 0. Depends on the guess only.
import * as THREE from 'three';
import { Vox, hash3 } from './voxel.js';
import { rig, counter, seg, smooth, clamp01, pulse, lerp } from './n27-rig.js';
import { pixText } from './n27-font.js';

export const UNIT = 'POINTS';
const D = 3.45, OUT0 = 3.1, S = 0.85, BY = 9, TVY = 29, TVWV = 43, TVHV = 25, TVW = (TVWV + 1) * 0.85, TVH = (TVHV + 1) * 0.85;

const SKR = '#c98b5c', SKRD = '#a8693f', SKRL = '#dba473', HRO = '#15110f', HROL = '#2e2622';
const SKD = '#bd8559', SKDD = '#9c6a44', GRY = '#d9d9de', GRYD = '#a9abb5';
const NAVY = '#1b2a55', NAVYL = '#2b3f7a', SHIRT = '#bcd8f2', VEST = '#6f7f9a', VESTD = '#566680', CREAM = '#efe6d2';

// ---------- Ro Khanna ----------
function torsoR() { const v = new Vox();
  for (let y = 0; y <= 20; y++) { const w = y >= 15 ? 8 : 7; for (let x = -w; x <= w; x++) for (let z = -3; z <= 3; z++) { if (Math.abs(x) < w && Math.abs(z) < 3 && y > 0 && y < 20) continue; v.set(x, y, z, y >= 19 ? NAVYL : NAVY); } }
  for (let y = 7; y <= 20; y++) { const hw = 1 + Math.floor((y - 7) / 3.4); for (let x = -hw; x <= hw; x++) v.set(x, y, 3, y > 18 ? '#ffffff' : SHIRT); }      // open collar, light-blue shirt
  for (const s of [-1, 1]) for (let y = 7; y <= 19; y++) { const x = s * (2 + Math.floor((y - 7) / 3.4)); v.set(x, y, 4, NAVYL); v.set(x + s, y, 3, NAVYL); }
  v.set(-1, 20, 4, '#ffffff'); v.set(1, 20, 4, '#ffffff'); v.set(-2, 19, 4, '#ffffff'); v.set(2, 19, 4, '#ffffff');
  v.set(-5, 14, 4, '#e8e8f0'); v.set(-5, 13, 4, '#d41f2a'); v.set(-6, 14, 4, '#e8e8f0');     // flag lapel pin
  return v; }
function headR() { const v = new Vox();
  v.box(-3, 0, -3, 3, 4, 3, SKRD);                                                              // neck
  for (let y = 4; y <= 17; y++) for (let x = -6; x <= 6; x++) for (let z = -5; z <= 5; z++) { const hw = y <= 5 ? 3 : y <= 6 ? 4 : y <= 8 ? 5 : 5.6; if (Math.abs(x) > hw) continue; v.set(x, y, z, y <= 5 ? SKRD : Math.abs(x) >= 5 ? SKRD : SKR); }
  for (const s of [-1, 1]) { v.set(s * 6, 9, 0, SKR); v.set(s * 6, 10, 0, SKR); v.set(s * 6, 9, 1, SKRD); v.set(s * 7, 10, 0, SKRD); }   // ears
  for (const s of [-1, 1]) { v.box(s * 2, 10, 6, s * 3, 11, 6, '#ffffff'); { const px = s < 0 ? -2 : 3; v.set(px, 10, 7, '#2a1710'); v.set(px, 11, 7, '#2a1710'); } v.set(s * 4, 11, 6, '#33211a');             // eyes: bright whites, pupils looking at the TV
    v.set(s * 1, 13, 6, HRO); v.set(s * 2, 14, 6, HRO); v.set(s * 3, 14, 6, HRO); v.set(s * 4, 14, 6, HRO); v.set(s * 5, 13, 6, HRO);                                           // raised, friendly brows
    }                                                                                           // cheek apples
  v.set(0, 8, 7, SKRL); v.set(0, 9, 7, SKRL); v.set(0, 10, 6, SKR); v.set(-1, 7, 6, SKRD); v.set(1, 7, 6, SKRD);                                           // nose
  for (let x = -3; x <= 3; x++) v.set(x, 5, 6, '#ffffff');                                                                                                 // the grin: teeth
  for (let x = -2; x <= 2; x++) v.set(x, 4, 6, '#8c3a2c');
  v.set(-4, 6, 6, '#8c3a2c'); v.set(4, 6, 6, '#8c3a2c'); v.set(-4, 5, 5, SKRD); v.set(4, 5, 5, SKRD);
  // hair: dark, tidy, side-parted, a generous quiff over the brow
  for (let x = -8; x <= 8; x++) for (let z = -7; z <= 7; z++) for (let y = 13; y <= 23; y++) { const r = Math.hypot(x / 7.2, (y - 17) / 5.6, z / 7); if (r > 1) continue; if (z >= 4 && y < 16) continue; if (z >= 2 && y < 15 && Math.abs(x) < 6) continue;
    v.set(x, y, z, (y > 20 && hash3(x, y, z) > 0.55) ? HROL : HRO); }
  for (let y = 16; y <= 19; y++) for (let x = -5; x <= 6; x++) { const reach = x > 0 ? 3 : 2; for (let z = 5; z <= 5 + reach; z++) { if (y - 16 > 2.5 + (x + 4) / 5) continue; v.set(x, y, z, hash3(x, y, z) > 0.7 ? HROL : HRO); } }
  for (let x = -5; x <= -2; x++) v.set(x, 21, 3, '#050404');                                                                                                // the side part line
  for (const s of [-1, 1]) for (let y = 11; y <= 14; y++) v.set(s * 6, y, -1, HRO);
  return v; }
// ---------- Dad ----------
function torsoD() { const v = new Vox();
  for (let y = 0; y <= 19; y++) { const w = y >= 15 ? 7 : 6; for (let x = -w; x <= w; x++) for (let z = -3; z <= 3; z++) { if (Math.abs(x) < w && Math.abs(z) < 3 && y > 0 && y < 19) continue; v.set(x, y, z, y >= 18 ? CREAM : VEST); } }
  for (let y = 8; y <= 19; y++) { const hw = Math.floor((y - 6) / 3); for (let x = -hw; x <= hw; x++) v.set(x, y, 3, CREAM); }     // cream collar shirt in a vest V
  for (const s of [-1, 1]) for (let y = 8; y <= 19; y++) { const x = s * (2 + Math.floor((y - 8) / 3)); v.set(x, y, 4, VESTD); }
  for (let y = 0; y <= 14; y += 2) for (let x = -5; x <= 5; x++) if ((x + y / 2) % 2 === 0 && Math.abs(x) > 2) v.set(x, y, 4, VESTD);     // knit pattern
  return v; }
function headD() { const v = new Vox();
  v.box(-3, 0, -3, 3, 4, 3, SKDD);
  for (let y = 4; y <= 17; y++) for (let x = -6; x <= 6; x++) for (let z = -5; z <= 5; z++) { const hw = y <= 5 ? 3.4 : y <= 7 ? 4.6 : 5.6; if (Math.abs(x) > hw) continue; v.set(x, y, z, y <= 5 ? SKDD : Math.abs(x) >= 5 ? SKDD : SKD); }
  for (const s of [-1, 1]) { v.set(s * 6, 9, 0, SKD); v.set(s * 6, 10, 0, SKD); v.set(s * 6, 8, 0, SKD); v.set(s * 7, 9, 0, SKDD); v.set(s * 7, 10, 0, SKDD); }       // big ears
  for (const s of [-1, 1]) {
    for (const [x, y] of [[1, 9], [2, 9], [3, 9], [4, 9], [1, 12], [2, 12], [3, 12], [4, 12], [1, 10], [1, 11], [4, 10], [4, 11]]) v.set(s * x, y, 6, '#6b5a4a');             // round glasses
    v.set(s * 2, 10, 6, '#ffffff'); v.set(s * 3, 10, 6, '#ffffff'); v.set(s * 2, 11, 6, '#ffffff'); v.set(s * 3, 11, 6, '#ffffff'); { const px = s < 0 ? -3 : 2; v.set(px, 10, 7, '#2a1710'); v.set(px, 11, 7, '#2a1710'); }
    for (let x = 1; x <= 4; x++) v.set(s * x, 14, 6, GRY); v.set(s * 5, 13, 6, GRYD);                                                                                      // bushy grey brows
    v.set(s * 5, 9, 6, '#1a1612'); v.set(s * 6, 9, 5, '#1a1612'); }                                                                                                       // temples
  v.set(0, 10, 6, '#1a1612'); v.set(0, 9, 7, SKD); v.set(0, 8, 7, SKD); v.set(-1, 7, 6, SKDD); v.set(1, 7, 6, SKDD);
  for (let x = -4; x <= 4; x++) { v.set(x, 6, 7, x === 0 ? GRYD : GRY); if (Math.abs(x) >= 2) v.set(x, 5, 6, GRY); }                                                       // big grey moustache
  for (let x = -2; x <= 2; x++) v.set(x, 4, 6, '#8c4a3a');
  for (const s of [-1, 1]) { v.set(s * 4, 8, 6, SKDD); v.set(s * 5, 7, 5, SKDD); v.set(s * 4, 12, 6, SKDD); }                                                             // lines
  // hair: bald crown, a thin grey fringe round the ears and back
  for (let y = 7; y <= 12; y++) for (const sd of [-1, 1]) for (let z = -5; z <= 0; z++) v.set(sd * 6, y, z, hash3(y, z, 2) > 0.5 ? GRY : GRYD);
  for (let x = -6; x <= 6; x++) for (let y = 8; y <= 15; y++) v.set(x, y, -5, hash3(x, y, 3) > 0.5 ? GRY : GRYD);
  for (let x = -5; x <= 5; x++) for (let z = -4; z <= 4; z++) if (Math.hypot(x / 5.6, z / 5) < 1) v.set(x, 17, z, SKD);
  for (const sd of [-1, 1]) for (let z = -4; z <= 1; z++) v.set(sd * 5, 15 + (z > -2 ? 0 : 1), z, GRY);
  return v; }
function upperArm(c) { const v = new Vox(); v.box(-2, -10, -2, 2, 0, 2, c); return v; }
function foreArm(c, skin, cuff) { const v = new Vox(); v.box(-2, -8, -2, 2, 0, 2, c); v.box(-2, -9, -2, 2, -9, 2, cuff); v.box(-2, -12, -2, 2, -10, 2, skin); return v; }
function figure(R, kind) {
  const T = R.THREE, ro = kind === 'R'; const geo = (vx) => R.vobj(vx, { scale: S, jitter: 0.03 });
  const sk = ro ? SKR : SKD, sl = ro ? NAVY : VEST, cuff = ro ? '#ffffff' : CREAM;
  const root = new T.Group(); const torso = geo(ro ? torsoR() : torsoD()); root.add(torso); const neck = new T.Group(); neck.position.y = (ro ? 20 : 19) * S; torso.add(neck); const hd = geo(ro ? headR() : headD()); hd.scale.setScalar(1.15); neck.add(hd);
  const arm = (s) => { const sh = new T.Group(); sh.position.set(s * (ro ? 9.5 : 8.5) * S, (ro ? 17.5 : 16.5) * S, 0); torso.add(sh); sh.add(geo(upperArm(sl))); const el = new T.Group(); el.position.y = -10 * S; sh.add(el); el.add(geo(foreArm(sl, sk, cuff))); const h = new T.Group(); h.position.y = -11 * S; el.add(h); return { sh, el, hand: h }; };
  return { root, torso, neck, L: arm(1), R: arm(-1) };
}
// ---------- props ----------
function chairV() { const v = new Vox(), L = '#6a3d27', LD = '#5a3321', LL = '#7a4832';
  const c = (x, y, z) => (hash3(x, y, z) > 0.85 ? LL : hash3(x, y, z + 9) > 0.8 ? LD : L);
  v.box(-11, -12, -8, 11, 2, 6, c);                                                       // seat block (hides the legs)
  for (const s of [-1, 1]) v.box(s * 11, -12, -8, s * 13, 9, 7, (x, y, z) => (y >= 8 ? LL : c(x, y, z)));       // rolled arms
  v.box(-11, 3, -9, 11, 26, -7, c);                                                       // back
  for (let x = -11; x <= 11; x++) for (let y = 24; y <= 28; y++) if (Math.hypot(x / 11.5, (y - 24) / 4.4) < 1) v.set(x, y, -8, c(x, y, 5));
  for (let x = -11; x <= 11; x += 3) for (let y = 6; y <= 24; y += 4) v.set(x, y, -6, LD);        // button-tuft dimples
  v.box(-11, -12, 7, 11, -9, 8, LD);
  return v; }
function consoleV() { const v = new Vox(), W = '#8b5e3c', WD = '#6c4529', WL = '#a47448';
  v.box(-14, 0, -5, 14, 5, 5, (x, y, z) => (y === 5 ? WL : hash3(x, y, z) > 0.75 ? WD : W));
  for (const s of [-1, 1]) v.box(s * 8, 1, 6, s * 8, 4, 6, WD);
  v.box(-12, -9, -3, -10, -1, 3, WD); v.box(10, -9, -3, 12, -1, 3, WD);
                                                    // TV foot
  return v; }
function tvFrameV() { const v = new Vox(), w = TVWV, h = TVHV;
  v.box(0, 0, 0, w, h, 4, (x, y, z) => ((x < 2 || y < 2 || x > w - 2 || y > h - 2) && z === 4 ? '#2a2d38' : '#15171d'));
  v.box(w / 2 - 3, 1, 4, w / 2 + 3, 1, 4, '#3a3e4c'); v.set(w - 3, 1, 4, '#ff3b30', true);                // power LED
  return v; }
function footballV() { const v = new Vox();
  for (let x = -6; x <= 6; x++) for (let y = -3; y <= 3; y++) for (let z = -3; z <= 3; z++) { const k = Math.abs(x) / 6.4; const r = Math.hypot(y, z) / (3.3 * Math.sqrt(Math.max(0, 1 - k * k)) + 0.01); if (r > 1) continue;
    v.set(x, y, z, (Math.abs(x) === 4 && Math.hypot(y, z) > 1.5) ? '#f4f0e6' : y >= 2 && Math.abs(x) <= 2 && x % 2 === 0 ? '#f4f0e6' : hash3(x, y, z) > 0.7 ? '#9c5a2a' : '#7e4520'); }
  return v; }
function lampV() { const v = new Vox(); v.box(-1, 0, -1, 1, 2, 1, '#2a2a33'); v.box(0, 3, 0, 0, 18, 0, '#3a3a44');
  for (let y = 0; y <= 6; y++) { const r = 3 + y * 0.45; for (let x = -4; x <= 4; x++) for (let z = -4; z <= 4; z++) { const d = Math.hypot(x, z); if (d <= r && d >= r - 1.2) v.set(x, 18 + y, z, '#ffd98a', true); } }
  return v; }
function frameV() { const v = new Vox(); v.box(0, 0, 0, 21, 16, 0, '#e6c36a'); v.box(0, 0, 1, 21, 1, 1, '#c79d3c'); v.box(0, 15, 1, 21, 16, 1, '#c79d3c'); v.box(0, 0, 1, 1, 16, 1, '#c79d3c'); v.box(20, 0, 1, 21, 16, 1, '#c79d3c'); return v; }
const BM = { M: ['10001', '11011', '10101', '10001', '10001'], O: ['01110', '10001', '10001', '10001', '01110'] };
function pennantV(bg, fg, letter) { const v = new Vox(); for (let x = 0; x <= 24; x++) { const hh = Math.round(6 * (1 - x / 27)); for (let y = -hh; y <= hh; y++) v.set(x, y, 0, (y === -hh || y === hh) ? fg : bg); }
  BM[letter].forEach((row, ry) => { for (let rx = 0; rx < 5; rx++) if (row[rx] === '1') v.set(3 + rx, 2 - ry, 1, fg); }); v.box(-1, -7, 0, 0, 7, 1, '#6a4a2a'); return v; }
function remoteV() { const v = new Vox(); v.box(-1, -4, -1, 1, 4, 0, '#1b1c22'); v.set(0, 3, 1, '#ff4a40', true); v.set(0, 1, 1, '#4b4f60'); v.set(0, -1, 1, '#4b4f60'); v.set(0, -3, 1, '#4b4f60'); return v; }

const fmt = (n) => { if (n < 1000) return String(n); const u = ['K', 'M', 'B', 'T', 'Q']; let i = -1, x = n; while (x >= 1000 && i < 4) { x /= 1000; i++; } const s = x >= 100 ? String(Math.floor(x)) : x >= 10 ? String(Math.floor(x)) : (Math.floor(x * 10) / 10).toFixed(1).replace(/\.0$/, ''); return s + u[i]; };

export function createScene({ canvas, W, H, from = 0, to = 45, lite = false }) {
  to = Math.max(0, Math.round(Number(to) || 0)); from = 0;
  const R = rig({ canvas, W, H, lite, VW: 82, exposure: 0.95, envI: 0.32, ao: 0.5, shadow: 2048 }); const { scene } = R;
  const cnt = counter({ from, to, c0: 0.3, c1: 2.3 });
  const NB = to <= 0 ? 0 : Math.min(lite ? 4 : 6, Math.max(1, Math.ceil(to / 7))); const bt = cnt.beats(NB);
  // ---- room (wall + floor on one painted backdrop) ----
  const WL = R.canvasTex(512, 480); { const g = WL.g, gr = g.createLinearGradient(0, 0, 0, 480); gr.addColorStop(0, '#0e1636'); gr.addColorStop(0.72, '#1a2552'); gr.addColorStop(1, '#10163a'); g.fillStyle = gr; g.fillRect(0, 0, 512, 480);
    for (let x = 0; x < 512; x += 28) { g.fillStyle = 'rgba(255,255,255,0.035)'; g.fillRect(x, 0, 3, 395); }                     // wallpaper stripes
    g.fillStyle = '#0a0f28'; g.fillRect(0, 395, 512, 12); g.fillStyle = '#2b1b16'; g.fillRect(0, 407, 512, 73);                  // skirting + floor
    for (let i = 0; i < 12; i++) { g.fillStyle = i % 2 ? 'rgba(255,255,255,0.05)' : 'rgba(0,0,0,0.18)'; g.fillRect(0, 407 + i * 6.2, 512, 2); }
    const lg = g.createRadialGradient(70, 130, 8, 70, 130, 190); lg.addColorStop(0, 'rgba(255,190,110,0.42)'); lg.addColorStop(1, 'rgba(255,190,110,0)'); g.fillStyle = lg; g.fillRect(0, 0, 512, 480);
    for (let i = 0; i < 26; i++) { g.fillStyle = 'rgba(255,255,255,0.45)'; g.fillRect(hash3(i, 1, 4) * 512, hash3(i, 2, 4) * 70, 2, 2); } WL.t.needsUpdate = true; }
  const wall = new THREE.Mesh(new THREE.PlaneGeometry(200, 187.5), new THREE.MeshBasicMaterial({ map: WL.t, toneMapped: false })); R.disposables.push(wall.geometry, wall.material); wall.position.set(0, 36, -20); scene.add(wall);
  const cons = R.vobj(consoleV(), { scale: S }); cons.position.set(0, 3.5, -2); scene.add(cons);
  const tv = new THREE.Group(); tv.position.set(-TVW / 2, TVY, -9); scene.add(tv); tv.add(R.vobj(tvFrameV(), { scale: S }));
  // ---- the TV screen (canvas redrawn only when something changes) ----
  const SW = 128, SH = 80, scr = R.canvasTex(SW, SH); scr.t.minFilter = scr.t.magFilter = THREE.NearestFilter; scr.t.generateMipmaps = false; scr.t.anisotropy = 1;
  const scrMat = new THREE.MeshBasicMaterial({ map: scr.t, toneMapped: false, transparent: true }); R.disposables.push(scrMat);
  const scrGeo = new THREE.PlaneGeometry(TVW * 0.93, TVH * 0.88); R.disposables.push(scrGeo);
  const screen = new THREE.Mesh(scrGeo, scrMat); screen.position.set(TVW / 2, TVH / 2 + 0.1, 5 * S + 0.08); tv.add(screen);
  let lastKey = '';
  const P1 = [[0, 0], [1, 0.5], [2, -0.5], [0, 1.4], [1.8, 1.2], [3, 0.3]];
  function drawScreen(count, fr, flash, ts, off) {
    const g = scr.g; const key = `${count}|${Math.round(fr * 40)}|${Math.round(flash * 6)}|${off}`; if (key === lastKey) return; lastKey = key;
    g.imageSmoothingEnabled = false; g.fillStyle = '#0c1a10'; g.fillRect(0, 0, SW, SH);
    // field: stripes, yard lines, end zones
    for (let i = 0; i < 12; i++) { g.fillStyle = i % 2 ? '#2f8f3f' : '#38a049'; g.fillRect(8 + i * 9, 20, 9, 52); }
    g.fillStyle = '#a02828'; g.fillRect(0, 20, 8, 52); g.fillStyle = '#10347a'; g.fillRect(SW - 8, 20, 8, 52); g.fillStyle = 'rgba(255,255,255,0.8)'; for (let i = 1; i < 12; i++) g.fillRect(8 + i * 9, 20, 1, 52);
    g.fillStyle = '#ffffff'; g.fillRect(0, 71, SW, 1);
    // the teams: scarlet marches left (toward the Michigan end zone) as the score climbs; a few blue-and-maize defenders back up
    const cx = lerp(SW - 30, 26, fr);
    for (let i = 0; i < 6; i++) { const [dx, dy] = P1[i]; const px = cx + dx * 6 + (i % 2) * 3, py = 30 + dy * 11 + (i % 3) * 4; g.fillStyle = '#e8222a'; g.fillRect(px | 0, py | 0, 4, 5); g.fillStyle = '#d9d9de'; g.fillRect(px | 0, (py - 1) | 0, 4, 1); }
    for (let i = 0; i < 5; i++) { const px = lerp(cx - 20, 6, fr * 0.8) - i * 6 + (i % 2) * 3, py = 30 + (i * 9) % 38; g.fillStyle = '#ffcb05'; g.fillRect(Math.max(1, px | 0), py | 0, 4, 5); g.fillStyle = '#14409a'; g.fillRect(Math.max(1, px | 0), (py - 1) | 0, 4, 1); }
    // scoreboard bar
    g.fillStyle = '#0a0d1c'; g.fillRect(0, 0, SW, 19);
    g.fillStyle = '#14409a'; g.fillRect(2, 2, 52, 15); g.fillStyle = '#e8222a'; g.fillRect(SW - 54, 2, 52, 15); g.fillStyle = '#ffcb05'; g.fillRect(2, 2, 52, 1); g.fillStyle = '#d9d9de'; g.fillRect(SW - 54, 2, 52, 1);
    const txt = (s, x, y, c, sc = 1) => { g.fillStyle = c; pixText(s, (px, py) => g.fillRect(x + px * sc, y + py * sc, sc, sc), 1); };
    txt('MICH', 5, 5, '#ffcb05'); txt('0', 40, 6, '#ffffff', 2); txt('OSU', 59 + 20, 5, '#ffffff');
    const num = fmt(count); const w = num.length * 4 - 1; const sc = w * 2 <= 22 ? 2 : 1; txt(num, SW - 6 - w * sc, sc === 2 ? 6 : 9, '#ffffff', sc);
    if (flash > 0) { g.fillStyle = `rgba(255,70,60,${0.5 * flash})`; g.fillRect(0, 19, SW, SH); }
    scr.t.needsUpdate = true;
  }
  // ---- people ----
  const ro = figure(R, 'R'), dad = figure(R, 'D'); scene.add(ro.root, dad.root);
  const RX = -27, DX = 27; ro.root.position.set(RX, BY, -1); dad.root.position.set(DX, BY, -1); ro.root.rotation.y = 0.46; dad.root.rotation.y = -0.46;
  const chR = R.vobj(chairV(), { scale: S }), chD = R.vobj(chairV(), { scale: S }); chR.position.set(RX, BY - 3, -1); chD.position.set(DX, BY - 3, -1); chR.rotation.y = 0.3; chD.rotation.y = -0.3; scene.add(chR, chD);
  const pM = R.vobj(pennantV('#14409a', '#ffcb05', 'M'), { scale: S }), pO = R.vobj(pennantV('#e8222a', '#f2f2f6', 'O'), { scale: S }); pM.position.set(-37, 52, -12); pO.position.set(20.5, 52, -12); pM.rotation.z = 0.04; pO.rotation.z = -0.04; scene.add(pM, pO);
  const remote = R.vobj(remoteV(), { scale: S }); dad.R.hand.add(remote); remote.position.set(0, -1, 1); remote.rotation.set(-0.5, 0, 0);
  const ball0 = R.vobj(footballV(), { scale: S * 0.8 }); ball0.position.set(-9, 12.6, 0); ball0.rotation.set(0, 0.6, 0); scene.add(ball0);        // a football on the console
  // glow + lights
  const tvGlow = new THREE.PointLight('#8fc0ff', 0, 90, 1.4); tvGlow.position.set(0, TVY + 8, 14); scene.add(tvGlow);
  const flashGlow = R.glow('#ff5a4a', 70, 0); flashGlow.position.set(0, TVY + 12, -4);
  const dotGlow = R.glow('#ffffff', 6, 0); const irGlow = R.glow('#ff6a5a', 7, 0); dad.R.hand.add(irGlow); irGlow.position.set(0, -4, 2.5); dotGlow.position.set(0, TVY + TVH / 2, -4);
  scene.add(new THREE.HemisphereLight('#d0dcff', '#7a6a8a', 0.8));
  const key = R.keyLight('#ffe2b8', 1.45, [-30, 62, 70], 62); key.target.position.set(0, 22, 0);
  const rimL = new THREE.DirectionalLight('#7fa8ff', 0.75); rimL.position.set(60, 40, -30); scene.add(rimL);
  const fillL = new THREE.DirectionalLight('#9ab6ff', 0.6); fillL.position.set(50, 20, 60); scene.add(fillL);
  // footballs popping out of the TV + confetti
  const balls = Array.from({ length: NB }, () => { const b = R.vobj(footballV(), { scale: S * 0.85, shadow: false }); b.visible = false; scene.add(b); return b; });
  const NC = lite ? 14 : 28; const conf = R.cubes(NC, 0.8, new THREE.MeshBasicMaterial({ color: '#ffffff', toneMapped: false })); R.disposables.push(conf.material);
  const cc = new THREE.Color(); for (let i = 0; i < NC; i++) { cc.set(i % 3 === 0 ? '#e8222a' : i % 3 === 1 ? '#f2f2f6' : '#ffcb05'); conf.setColorAt(i, cc); } if (conf.instanceColor) conf.instanceColor.needsUpdate = true;
  const mtx = new THREE.Matrix4(), qq = new THREE.Quaternion(), ee = new THREE.Euler(), vv = new THREE.Vector3(), ss = new THREE.Vector3();
  const dir = new THREE.Vector3(0.0, 0.18, 1).normalize();
  const TOFF = cnt.c1 + 0.12;                 // Dad reaches for the remote when the count lands
  const CLICK = TOFF + 0.38;
  function update(t) {
    const cf = cnt.cntAt(t), count = Math.min(to, Math.max(0, Math.round(cf))), fr = cnt.frac(t); const ts = t - cnt.c1;
    // beat bookkeeping
    let last = -1; for (let i = 0; i < NB; i++) if (t >= bt[i]) last = i; const la = last >= 0 ? t - bt[last] : 9; const flash = last >= 0 ? Math.exp(-9 * la) : 0;
    const off = t >= CLICK ? 1 : 0; const toff = t - CLICK;
    drawScreen(count, fr, flash, ts, off);
    const push = smooth(seg(t, 0, 0.9)); const shake = flash * 0.5 * Math.sin(t * 90);
    R.look(shake * 0.5, 29.5 + shake * 0.3, 0, lerp(1.0, 0.96, push) + 0.03 * smooth(seg(t, 1, 3.4)), dir);
    // TV: shrink to a dot when switched off
    const k1 = smooth(seg(toff, 0, 0.1)), k2 = smooth(seg(toff, 0.08, 0.2)); screen.visible = toff < 0.24; screen.scale.set(lerp(1, 0.03, k2), lerp(1, 0.01, k1) + 0.005, 1);
    scrMat.opacity = 1 - smooth(seg(toff, 0.16, 0.24));
    dotGlow.material.opacity = toff > 0 ? 0.9 * (1 - smooth(seg(toff, 0.1, 0.42))) * smooth(seg(toff, 0, 0.04)) : 0; dotGlow.scale.setScalar(1 + 0.4 * (1 - smooth(seg(toff, 0.1, 0.42)))); irGlow.material.opacity = toff > -0.02 ? 0.9 * Math.exp(-10 * Math.max(0, toff)) * smooth(seg(toff, -0.02, 0.01)) : 0;
    tvGlow.intensity = (off ? 0 : lerp(0, 55, smooth(seg(t, 0, 0.3))) + 70 * flash); tvGlow.color.set(flash > 0.2 ? '#ff7a6a' : '#8fc0ff');
    flashGlow.material.opacity = off ? 0 : 0.55 * flash;
    // footballs: each beat one pops out of the screen and arcs over to a side
    for (let i = 0; i < NB; i++) { const b = balls[i], tf = t - bt[i]; const dur = 0.55; if (tf < 0 || tf > dur) { b.visible = false; continue; } const k = tf / dur, side = i % 2 ? 1 : -1;
      b.visible = true; b.position.set(side * 30 * k, TVY + TVH / 2 + 2 + 24 * Math.sin(Math.PI * k), 8); b.rotation.set(0, 0, k * 9 * side); const s0 = 1 - smooth(seg(k, 0.82, 1)); b.scale.setScalar(Math.max(0.001, s0) * (0.4 + 0.6 * smooth(seg(k, 0, 0.2)))); }
    // confetti at the final beat only (the guess has landed)
    { const u = ts - 0.0; const on = NB > 0 && u > 0 && u < 0.9;
      for (let i = 0; i < NC; i++) { if (!on) { ss.setScalar(0); vv.set(0, -99, 0); mtx.compose(vv, qq, ss); conf.setMatrixAt(i, mtx); continue; }
        const a = hash3(i, 3, 5) * 6.28, sp = 10 + hash3(i, 5, 1) * 20; vv.set(Math.cos(a) * sp * u, TVY + TVH / 2 + Math.sin(a) * sp * u * 0.9 - 10 * u * u, 4 + hash3(i, 7, 2) * 4); ee.set(u * 6 + i, u * 5, i); qq.setFromEuler(ee); const sc = 1 - smooth(seg(u, 0.5, 0.9)); ss.setScalar(sc); mtx.compose(vv, qq, ss); conf.setMatrixAt(i, mtx); }
      conf.instanceMatrix.needsUpdate = true; }
    // Ro: leaning in, grinning, then slumping; facepalm after the count
    const sink = smooth(fr) * 0.3, lean = 0.1 * Math.sin(t * 3) + flash * -0.1; const fp = smooth(seg(ts, 0.1, 0.38)), creep = smooth(fr) * (1 - fp);
    ro.torso.rotation.set(0.05 + lean * 0.5 + 0.08 * creep + 0.1 * fp, 0, 0); ro.neck.rotation.set(-0.05 + sink * 0.6 + 0.35 * fp, lerp(0.0, -0.18, push), 0.04 * Math.sin(t * 5) * (1 - fp) - 0.12 * flash);
    ro.R.sh.rotation.set(lerp(lerp(-0.45, -0.75, creep), -1.15, fp), 0, lerp(0.1, -0.2, fp)); ro.R.el.rotation.set(lerp(lerp(-0.9, -1.35, creep), -2.1, fp), 0, 0);
    ro.L.sh.rotation.set(-0.5 - 0.35 * flash, 0, -0.1 - 0.15 * flash); ro.L.el.rotation.set(-0.9 - 0.5 * flash, 0, 0);          // a clenched jolt on every score
    ro.root.position.y = BY + 0.5 * flash * Math.abs(Math.sin(t * 30));
    // Dad: sinks, shakes his head, lifts the remote and clicks
    const rm = smooth(seg(t, cnt.c1 - 0.25, TOFF + 0.25)) * (1 - smooth(seg(toff, 0.3, 0.6))); const click = pulse(toff, 18) * (toff >= 0 ? 1 : 0);
    dad.torso.rotation.set(0.05 + sink * 0.3 + 0.04 * Math.sin(t * 2.4), 0, 0); dad.neck.rotation.set(-0.04 + sink * 0.5, lerp(0.0, 0.2, push) + 0.2 * Math.sin(t * 7) * smooth(seg(t, 0.8, 1.6)) * (1 - rm), 0);
    // the remote is in his R arm rig; the other arm rests
    dad.R.sh.rotation.set(lerp(-0.5, -1.3, rm), 0, lerp(-0.1, -0.12, rm)); dad.R.el.rotation.set(lerp(-0.9, -0.3, rm) - 0.15 * click, 0, 0);
    dad.L.sh.rotation.set(-0.5, 0, 0.1); dad.L.el.rotation.set(-0.9, 0, 0);
    dad.root.position.y = BY;
    ball0.rotation.y = 0.6; ball0.position.y = 12.6 + (last >= 0 ? 0.6 * pulse(la, 14) * Math.abs(Math.sin(la * 40)) : 0);
    return { count, settle: ts > 0 ? Math.exp(-6 * ts) * Math.sin(ts * 14) : 0, fadeIn: seg(t, 0, 0.2), fadeOut: seg(t, OUT0, D) };
  }
  update(0);
  return { D, update, render: R.render, degrade: R.degrade, dispose: R.dispose };
}

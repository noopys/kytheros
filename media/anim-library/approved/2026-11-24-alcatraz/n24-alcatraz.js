// Kytheros Day 15 answer animation: "Lights Out on the Rock".
// Officially, no one ever escaped Alcatraz. Night over the island (long barred-window cellhouse, lighthouse, water tower, dock guard tower,
// Golden Gate Bridge behind). Every tick of the count a striped convict vaults off the rocks and dives into the Bay, then crawls away
// from the island while the searchlight sweeps the water. The number of swimmers IS the player's count (never the answer): one splash per
// prisoner up to a cap (each swimmer then stands for several), and on the guess the searchlight locks onto the swarm.
// createScene({ canvas, W, H, from = 0, to, lite }) -> { D, update(t) -> { count, settle, fadeIn, fadeOut }, render(), dispose(), degrade() }
import * as THREE from 'three';
import { EffectComposer } from 'three/examples/jsm/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/examples/jsm/postprocessing/RenderPass.js';
import { GTAOPass } from 'three/examples/jsm/postprocessing/GTAOPass.js';
import { OutputPass } from 'three/examples/jsm/postprocessing/OutputPass.js';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { Vox, toObject, hash3 } from './voxel.js';
import { ocean } from './models.js';
import { AC, island, cellhouse, lighthouse, waterTower, guardTower, fence, bridge, headland, crescent, convict, swimmerBody, swimmerArm } from './models-n24-alcatraz.js';

const clamp01 = (k) => Math.max(0, Math.min(1, k)); const seg = (t, a, b) => clamp01((t - a) / (b - a));
const smooth = (k) => k * k * (3 - 2 * k);
export const TL = { D: 3.6, inEnd: 0.22, c0: 0.12, c1: 2.75, outStart: 3.32 };
export const UNIT = 'PRISONERS';

export function createScene({ canvas, W, H, from = 0, to = 36, lite = false }) {
  to = Math.max(0, Math.round(to)); from = Math.max(0, Math.min(Math.round(from), to));
  const N = Math.min(to, lite ? 30 : 40);                                // swimmers drawn (each stands for to/N prisoners when to is huge)
  const PC = to <= 12 ? 1.5 : to <= 60 ? 1.75 : 2.1;
  const ease = (k) => 1 - (1 - k) ** PC, easeInv = (e) => 1 - (1 - e) ** (1 / PC);
  const prog = (t) => ease(seg(t, TL.c0, TL.c1));

  const renderer = new THREE.WebGLRenderer({ canvas, antialias: !lite, alpha: true, powerPreference: 'high-performance' });
  renderer.setPixelRatio(1); renderer.setSize(W, H, false); renderer.setClearColor(0x000000, 0);
  renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap; renderer.toneMapping = THREE.ACESFilmicToneMapping;
  const scene = new THREE.Scene();
  const pmrem = new THREE.PMREMGenerator(renderer); scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture; scene.environmentIntensity = 0.2; pmrem.dispose();
  const disposables = [];
  const add = (o, x = 0, y = 0, z = 0, p = scene) => { o.position.set(x, y, z); p.add(o); return o; };
  const noShadow = (o) => o.traverse((m) => { if (m.isMesh) { m.castShadow = false; m.receiveShadow = false; } });
  const BOX = new THREE.BoxGeometry(1, 1, 1); disposables.push(BOX);

  // ---------- the Rock (one group, voxel units scaled 0.8) ----------
  const IS = 0.62, ISX = -20; const rock = new THREE.Group(); rock.scale.setScalar(IS); rock.position.set(ISX, 0, 0); scene.add(rock);
  const isl = island(); const T = isl.T;
  rock.add(toObject(isl.vox, { jitter: 0.05 }));
  add(toObject(cellhouse(T), { jitter: 0.03 }), -30, 0, 0, rock);
  add(toObject(lighthouse(), { jitter: 0.03 }), 11, T + 1, 1, rock);
  add(toObject(waterTower(), { jitter: 0.03 }), 18, isl.topAt(18, -6) + 1, -6, rock);
  const GT = add(toObject(guardTower(), { jitter: 0.03 }), 26, isl.topAt(26, -2) + 1, -2, rock);
  // front outcrop the convicts vault from (hides their start behind a lip of rock)
  const outcrop = new Vox(); for (let x = 21; x <= 32; x++) for (let z = 5; z <= 14; z++) { const d = Math.hypot((x - 26.5) / 5.8, (z - 9) / 5); if (d > 1) continue; const h = Math.round(11 - 8 * d * d + (hash3(x, 3, z) - 0.5) * 1.4); for (let y = -3; y <= h; y++) outcrop.set(x, y, z, y === h ? (hash3(x, y, z) < 0.5 ? AC.grass : AC.rockL) : hash3(x, y, z) < 0.5 ? AC.rock : AC.rockD); }
  rock.add(toObject(outcrop, { jitter: 0.05 }));
  for (const [x, z, n] of [[-27, 8, 12], [-12, 8, 8], [-27, -8, 14]]) { const fv = fence(n); add(toObject(fv, { jitter: 0.02, castShadow: false }), x, T + 1, z, rock); }
  // far cliff-top rim fence on the shore side + rocky islets
  const islets = new Vox(); for (const [cx, cz, r, h] of [[30, -14, 4, 3], [-40, 12, 4, 2]]) for (let x = -r; x <= r; x++) for (let z = -r; z <= r; z++) { const d = Math.hypot(x, z) / r; if (d > 1) continue; const hh = Math.round(h * (1 - d)); for (let y = -3; y <= hh; y++) islets.set(cx + x, y, cz + z, y === hh ? AC.rockL : AC.rock); }
  rock.add(toObject(islets, { jitter: 0.05 }));
  // gull-free dock lamp posts (tiny warm glints along the shore)
  const lamp = new Vox(); for (const [x, z] of [[18, 3], [17, 6]]) { lamp.box(x, 8, z, x, 11, z, AC.steelD); lamp.set(x, 12, z, '#ffd27a', true); }
  rock.add(toObject(lamp, { jitter: 0, castShadow: false }));

  // ---------- Golden Gate Bridge + headlands (far, fogged) ----------
  const far = new THREE.Group(); far.position.set(0, 0, -62); scene.add(far);
  const BS = 0.68; const br = add(toObject(bridge(30, 30), { jitter: 0.03, castShadow: false, receiveShadow: false }), 4, 0, 0, far); br.scale.setScalar(BS);
  br.traverse((o) => { if (o.isMesh && o.material.isMeshStandardMaterial) { o.material = o.material.clone(); o.material.emissive = new THREE.Color('#3a1408'); o.material.emissiveIntensity = 0.4; o.material.color.set('#dcaa9a'); disposables.push(o.material); } });
  const hl = (w, h, sd, x, z, sc) => { const o = toObject(headland(w, h, sd, 8), { jitter: 0.02, castShadow: false, receiveShadow: false }); o.scale.setScalar(sc); add(o, x, 0, z, far); };
  hl(46, 14, 2, 26, -6, 1.3); hl(40, 10, 5, -62, -4, 1.4); hl(50, 8, 7, -36, -9, 1.2);
  // horizon fog bank: soft pale-blue gradient wall behind the bridge/hills + a low band in front of them
  const fogTex = (() => { const c = document.createElement('canvas'); c.width = 4; c.height = 128; const g = c.getContext('2d'); const gr = g.createLinearGradient(0, 128, 0, 0); gr.addColorStop(0, 'rgba(160,185,235,0.0)'); gr.addColorStop(0.18, 'rgba(160,185,235,0.55)'); gr.addColorStop(0.5, 'rgba(110,140,215,0.22)'); gr.addColorStop(1, 'rgba(70,100,190,0.0)'); g.fillStyle = gr; g.fillRect(0, 0, 4, 128); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; disposables.push(t); return t; })();
  const fogMat = new THREE.MeshBasicMaterial({ map: fogTex, transparent: true, depthWrite: false, toneMapped: false, opacity: 1.0 }); disposables.push(fogMat);
  const fogWall = new THREE.Mesh(new THREE.PlaneGeometry(220, 34), fogMat); fogWall.position.set(0, 11, -66); scene.add(fogWall);
  const fogFront = new THREE.Mesh(new THREE.PlaneGeometry(220, 18), fogMat.clone()); fogFront.material.opacity = 0.55; fogFront.position.set(0, 4, -45); scene.add(fogFront); disposables.push(fogFront.material);

  // ---------- water ----------
  const oc = ocean({ x0: -48, x1: 38, z0: -84, z1: 48, y: 0, cell: lite ? 2 : 1.6, color: '#1b5088', opacity: 0.92, amp: 0.4 });
  { const m4 = new THREE.Matrix4(), pp = new THREE.Vector3(), c = new THREE.Color(), cn = new THREE.Color('#14407a'), cf = new THREE.Color('#2f6aa8'), cx = new THREE.Color('#1c5a96');
    for (let i = 0; i < oc.mesh.count; i++) { oc.mesh.getMatrixAt(i, m4); pp.setFromMatrixPosition(m4); const f = clamp01((-pp.z - 5) / 70); c.copy(cn).lerp(cf, f * f); c.lerp(cx, 0.45 * hash3(i, 7, 7) * (1 - f)); oc.mesh.setColorAt(i, c); } oc.mesh.instanceColor.needsUpdate = true; }
  oc.mesh.material.emissive.set('#082c58'); oc.mesh.material.emissiveIntensity = 0.38; scene.add(oc.mesh); disposables.push(oc.mesh.material, oc.mesh.geometry);

  // ---------- sky: stars + moon ----------
  const NST = 28; const stars = new THREE.InstancedMesh(BOX, new THREE.MeshBasicMaterial({ color: '#fff4c0', toneMapped: false }), NST); stars.frustumCulled = false; scene.add(stars); disposables.push(stars.material);
  const dummy = new THREE.Object3D();
  for (let i = 0; i < NST; i++) { dummy.position.set(-60 + hash3(i, 1, 4) * 120, 56 + hash3(i, 2, 4) * 50, -90); dummy.rotation.set(0, 0, Math.PI / 4); dummy.scale.setScalar(0.5 + hash3(i, 5, 5) * 0.8); dummy.updateMatrix(); stars.setMatrixAt(i, dummy.matrix); }
  const moon = toObject(crescent(), { jitter: 0, castShadow: false, receiveShadow: false }); moon.scale.setScalar(1.5); add(moon, 23, 78, -80);

  // ---------- lights ----------
  scene.add(new THREE.HemisphereLight('#aab6f5', '#232a5a', 1.05));
  const moonL = new THREE.DirectionalLight('#d6e0ff', 2.3); moonL.position.set(40, 90, 70); moonL.castShadow = true; moonL.shadow.mapSize.set(lite ? 1024 : 2048, lite ? 1024 : 2048);
  Object.assign(moonL.shadow.camera, { left: -52, right: 52, top: 52, bottom: -52, near: 1, far: 400 }); moonL.shadow.bias = -0.0004; moonL.shadow.normalBias = 0.08; moonL.shadow.radius = 3; scene.add(moonL);
  moonL.target.position.set(-4, 10, 0); scene.add(moonL.target);
  const fill = new THREE.DirectionalLight('#8f86ff', 0.45); fill.position.set(-80, 30, 60); scene.add(fill);
  

  // ---------- searchlight (dock guard tower) + lighthouse beam ----------
  const lampW = new THREE.Vector3(); rock.updateMatrixWorld(true); lampW.set(2.2, 17.5, 0).applyMatrix4(GT.matrixWorld); lampW.set(lampW.x + 0.5, lampW.y, lampW.z + 1.2);
  const lhW = new THREE.Vector3(11, T + 1 + 29.5, 1).multiplyScalar(IS); lhW.x += ISX;
  const BEAM_VS = 'varying float vT; varying vec3 vN; void main(){ vT = -position.y; vN = normalize(normalMatrix * normal); gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }';
  const BEAM_FS = 'uniform vec3 uColor; uniform float uOpacity; uniform float uPow; varying float vT; varying vec3 vN; void main(){ float a = pow(abs(vN.z), uPow) * pow(1.0 - vT, 1.4) * smoothstep(0.0, 0.06, vT); gl_FragColor = vec4(uColor * a * uOpacity, 1.0); }';
  const mkBeam = (color, opacity, pw) => { const m = new THREE.ShaderMaterial({ uniforms: { uColor: { value: new THREE.Color(color) }, uOpacity: { value: opacity }, uPow: { value: pw } }, vertexShader: BEAM_VS, fragmentShader: BEAM_FS, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide }); disposables.push(m);
    const g = new THREE.ConeGeometry(1, 1, 24, 1, true); g.translate(0, -0.5, 0); disposables.push(g); const mesh = new THREE.Mesh(g, m); mesh.frustumCulled = false; scene.add(mesh); return mesh; };
  const beam = mkBeam('#bfd6ff', 1.35, 1.6), lhBeam = mkBeam('#ffe9a8', 0.3, 1.4);
  const orient = (mesh, from3, to3, r) => { const d = tmp.copy(to3).sub(from3); const L = d.length(); d.normalize(); mesh.position.copy(from3); mesh.quaternion.setFromUnitVectors(down, d); mesh.scale.set(r * L, L, r * L); };
  const glowTex = (() => { const c = document.createElement('canvas'); c.width = c.height = 64; const g = c.getContext('2d'); const gr = g.createRadialGradient(32, 32, 0, 32, 32, 32); gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(0.25, 'rgba(255,255,255,0.55)'); gr.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = gr; g.fillRect(0, 0, 64, 64); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; disposables.push(t); return t; })();
  const glowMat = (color, op) => { const m = new THREE.MeshBasicMaterial({ map: glowTex, color, transparent: true, opacity: op, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false }); disposables.push(m); return m; };
  const spriteG = (color, op, s, pos) => { const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTex, color, transparent: true, opacity: op, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false })); disposables.push(sp.material); sp.scale.set(s, s, 1); sp.position.copy(pos); scene.add(sp); return sp; };
  const aoSkip = [];
  const alarmW = new THREE.Vector3(ISX + (-30 + 20) * IS, (T + 1 + 17) * IS, 1.5);
  const alarm = spriteG('#ff3a2a', 0, 9, alarmW); aoSkip.push(alarm);
  const lampGlow = spriteG('#d8e6ff', 0.9, 8, lampW), lhGlow = spriteG('#ffe29a', 0.8, 11, lhW); aoSkip.push(lampGlow, lhGlow, beam, lhBeam);
  const pool = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), glowMat('#cfe2ff', 0.8)); pool.rotation.x = -Math.PI / 2; pool.position.y = 0.55; scene.add(pool); aoSkip.push(pool);
  const spot = new THREE.SpotLight('#dbe8ff', 14, 0, 0.3, 0.7, 0); spot.position.copy(lampW); scene.add(spot); scene.add(spot.target);

  // ---------- camera ----------
  const aspect = W / H; const cam = new THREE.OrthographicCamera(-1, 1, 1, -1, 1, 1500);
  const dir = new THREE.Vector3(0, 0.42, 1).normalize(); const up = new THREE.Vector3(0, 1, 0).addScaledVector(dir, -dir.y).normalize();
  const hh = Math.max(33, 30 / aspect); const target = new THREE.Vector3(-3, 18.5, 0);
  cam.left = -hh * aspect; cam.right = hh * aspect; cam.top = hh; cam.bottom = -hh; cam.updateProjectionMatrix();
  const composer = new EffectComposer(renderer, new THREE.WebGLRenderTarget(W, H, { type: THREE.HalfFloatType, samples: lite ? 0 : 4 }));
  composer.addPass(new RenderPass(scene, cam));
  let gt = null; if (!lite) { gt = new GTAOPass(scene, cam, W, H); gt.updateGtaoMaterial({ radius: 2.2, distanceExponent: 1.5, thickness: 3, scale: 1.2, samples: 12 }); gt.blendIntensity = 0.55; composer.addPass(gt); const gtr = gt.render.bind(gt); gt.render = (...a) => { for (const o of aoSkip) o.visible = false; gtr(...a); for (const o of aoSkip) o.visible = true; }; }
  composer.addPass(new OutputPass());

  // ---------- swimmers (instanced: body + two arms) and leaping convicts (pool) ----------
  const tintMat = () => { const m = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.8, metalness: 0 }); disposables.push(m); return m; };
  const geoOf = (vox, scale, jitter = 0.03) => { const o = toObject(vox, { scale, jitter, castShadow: false }); const g = o.children[0].geometry; disposables.push(g); return g; };
  const SS = 0.56, CS = 0.52;
  const bodyIM = new THREE.InstancedMesh(geoOf(swimmerBody(), SS), tintMat(), Math.max(1, N)); const armIM = new THREE.InstancedMesh(geoOf(swimmerArm(), SS), bodyIM.material, Math.max(1, N) * 2);
  for (const im of [bodyIM, armIM]) { im.frustumCulled = false; im.castShadow = false; im.receiveShadow = false; scene.add(im); }
  const cvGeo = geoOf(convict(), CS, 0.04); const cvMat = tintMat(); const NP = lite ? 14 : 18;
  const flyers = Array.from({ length: NP }, () => { const m = new THREE.Mesh(cvGeo, cvMat); m.castShadow = true; m.visible = false; m.frustumCulled = false; scene.add(m); return m; });
  const FMAX = 900; const foam = new THREE.InstancedMesh(BOX, new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: 0.7, emissive: new THREE.Color('#9ec4ff'), emissiveIntensity: 0.45 }), FMAX); foam.frustumCulled = false; foam.castShadow = false; scene.add(foam); disposables.push(foam.material);
  let nf = 0; const put = (x, y, z, s) => { if (nf >= FMAX || s <= 0.04) return; dummy.position.set(x, y, z); dummy.rotation.set(0, 0, 0); dummy.scale.setScalar(s); dummy.updateMatrix(); foam.setMatrixAt(nf++, dummy.matrix); };

  // window reflections + moon glints on the water in front of the Rock (flicker with the waves)
  const NG = 34; const glint = new THREE.InstancedMesh(BOX, new THREE.MeshBasicMaterial({ color: '#ffd98a', toneMapped: false }), NG); glint.frustumCulled = false; scene.add(glint); disposables.push(glint.material);
  const glintPos = Array.from({ length: NG }, (_, i) => [-34 + hash3(i, 1, 21) * 34, 17 + hash3(i, 2, 21) * 10]);
  // spawn schedule: swimmer i leaves the rock when the count passes n_i; lands ~0.2 s later
  const G = 92; const L0 = new THREE.Vector3(ISX + 26.5 * IS, 0, 7 * IS);          // launch spot behind the outcrop lip
  const sw = [];
  const slotsPick = []; { const SY = 0.4;   // screen-space spacing (z is squashed by the camera tilt)
    const cands = (i) => { const out = []; for (let k = 0; k < 14; k++) { const u = hash3(i, k, 11), w = hash3(i, k, 12), zone = hash3(i, k, 13);
        out.push(zone < 0.68 ? [4 + u * 26, -50 + w * 64] : [-4 + u * 34, 16 + w * 17]); } return out; };
    for (let i = 0; i < N; i++) { let best = null, bd = -1; for (const c of cands(i)) { let md = 1e9; for (const s of slotsPick) md = Math.min(md, Math.hypot((c[0] - s[0]) * 0.8, (c[1] - s[1]) * SY * 1.6)); if (md > bd) { bd = md; best = c; } } slotsPick.push(best); } }
  const order = slotsPick.map((s, i) => i).sort((a, b) => (slotsPick[b][0] + 0.15 * slotsPick[b][1]) - (slotsPick[a][0] + 0.15 * slotsPick[a][1]));   // far slots go first
  for (let r = 0; r < N; r++) {
    const ni = Math.ceil((r + 1) * to / N); const tick = TL.c0 + (TL.c1 - TL.c0) * easeInv(ni / to);
    const tl = Math.max(0.03, tick - 0.2); const s = slotsPick[order[r]];
    const vy = 11 + hash3(r, 1, 2) * 4, vx = 15 + hash3(r, 2, 2) * 8; const y0 = 6; const tau = (vy + Math.sqrt(vy * vy + 2 * G * y0)) / G;
    const land = new THREE.Vector3(L0.x + vx * tau, 0, L0.z + (s[1] > 10 ? 6 + hash3(r, 4, 2) * 5 : -hash3(r, 4, 2) * 4) * 0.8 + (hash3(r, 5, 2) - 0.5) * 2);
    sw.push({ tl, tau, tland: tl + tau, vx, vy, vz: (land.z - L0.z) / tau, land, slot: new THREE.Vector3(Math.max(s[0], land.x), 0, s[1]), ph: hash3(r, 6, 2) * 6.28, tilt: hash3(r, 7, 2) });
  }
  const swimDone = sw.map((o) => o.tland);
  const tmp = new THREE.Vector3(), tmp2 = new THREE.Vector3(), down = new THREE.Vector3(0, -1, 0);
  const M4 = new THREE.Matrix4(), M5 = new THREE.Matrix4(), Q = new THREE.Quaternion(), Eu = new THREE.Euler(), SC = new THREE.Vector3(), POS = new THREE.Vector3();
  const centroid = new THREE.Vector3(); sw.forEach((o) => centroid.add(o.slot)); if (N) centroid.multiplyScalar(1 / N); else centroid.set(24, 0, 6);

  function update(t) {
    const p = prog(t); const h = to * p; const ts = t - TL.c1; const lock = clamp01(ts / 0.35);
    nf = 0; oc.uniforms.uTime.value = t;
    for (let i = 0; i < NG; i++) { const g = glintPos[i]; const on = 0.5 + 0.5 * Math.sin(t * (3 + hash3(i, 4, 21) * 3) + i * 1.7); dummy.position.set(g[0] + 0.5 * Math.sin(t * 2 + i), 0.45 + oc.heightAt(g[0], g[1], t) * 0.3, g[1]); dummy.rotation.set(0, 0, 0); dummy.scale.set(0.5 + 0.5 * hash3(i, 5, 21), 0.18, 0.2 + 0.6 * on * on); dummy.updateMatrix(); glint.setMatrixAt(i, dummy.matrix); }
    glint.instanceMatrix.needsUpdate = true;
    // swimmers
    let bi = 0, ai = 0, fl = 0; for (const f of flyers) f.visible = false;
    for (let i = 0; i < N; i++) {
      const o = sw[i];
      if (t < o.tl) { dummy.scale.setScalar(0); dummy.updateMatrix(); bodyIM.setMatrixAt(i, dummy.matrix); armIM.setMatrixAt(2 * i, dummy.matrix); armIM.setMatrixAt(2 * i + 1, dummy.matrix); continue; }
      if (t < o.tland) {   // in the air: arc off the rocks, arms up, tipping into a dive
        const a = t - o.tl; const f = flyers[fl++ % NP]; f.visible = true;
        const vyn = o.vy - G * a; f.position.set(L0.x + o.vx * a, 6 + o.vy * a - 0.5 * G * a * a, L0.z + o.vz * a);
        f.rotation.order = 'YZX'; f.rotation.y = Math.PI / 2 - 0.25 * (o.land.z - L0.z > 0 ? 1 : -1) * 0; f.rotation.z = -Math.max(-0.2, Math.min(1.3, Math.atan2(-vyn, o.vx) * 0.95)); f.rotation.x = 0.15 * Math.sin(a * 9 + o.ph); f.scale.setScalar(1);
        dummy.scale.setScalar(0); dummy.updateMatrix(); bodyIM.setMatrixAt(i, dummy.matrix); armIM.setMatrixAt(2 * i, dummy.matrix); armIM.setMatrixAt(2 * i + 1, dummy.matrix); continue; }
      const b = t - o.tland;
      // splash on entry: droplets + a ripple ring
      if (b < 0.7) { for (let j = 0; j < 8; j++) { const vx = (hash3(i, j, 31) - 0.5) * 6, vy = 6 + hash3(i, j, 32) * 9, vz = (hash3(i, j, 33) - 0.5) * 5; const y = vy * b - 0.5 * 40 * b * b; if (y < -0.2) continue; put(o.land.x + vx * b, 0.5 + y, o.land.z + vz * b, 0.55 * (1 - b / 0.7) + 0.1); }
        for (let j = 0; j < 10; j++) { const th = j / 10 * Math.PI * 2, rr = 1.0 + b * 6; put(o.land.x + Math.cos(th) * rr, 0.4, o.land.z + Math.sin(th) * rr * 0.75, 0.5 * (1 - b / 0.7)); } }
      // swim: ease toward the slot (keeps paddling there), nose pointing along the path
      const k = 1 - Math.exp(-b / 0.5); const x = o.land.x + (o.slot.x - o.land.x) * k, z = o.land.z + (o.slot.z - o.land.z) * k;
      const hd = Math.atan2(o.slot.z - o.land.z, Math.max(0.5, o.slot.x - o.land.x)); const y = oc.heightAt(x, z, t) + 0.35 + 0.18 * Math.sin(t * 6 + o.ph) - 1.4 * Math.exp(-b * 6);
      POS.set(x, y, z); Eu.set(0.12 * Math.sin(t * 5 + o.ph), -hd * 0.9, 0.1 * Math.sin(t * 4 + o.ph * 2), 'YXZ'); Q.setFromEuler(Eu); const dsc = Math.max(0.6, 1 + 0.0075 * z); SC.set(dsc, dsc, dsc); M4.compose(POS, Q, SC); bodyIM.setMatrixAt(i, M4);
      for (let s = 0; s < 2; s++) { const ang = t * 9.5 + o.ph + s * Math.PI; M5.makeTranslation(-2 * SS, 1.0 * SS, (s ? -2.8 : 2.8) * SS).multiply(new THREE.Matrix4().makeRotationZ(ang)); armIM.setMatrixAt(2 * i + s, new THREE.Matrix4().multiplyMatrices(M4, M5)); }
      // wake puffs behind the head
      for (let j = 0; j < 3; j++) { const ph = ((t * 2.2 + o.ph + j / 3) % 1); put(x - 3.2 - ph * 3.2, 0.25 + oc.heightAt(x, z, t) * 0.3, z + (j - 1) * 0.9 * (0.5 + ph), 0.8 * (1 - ph) * Math.min(1, b * 5)); }
    }
    bodyIM.instanceMatrix.needsUpdate = true; armIM.instanceMatrix.needsUpdate = true;
    for (let i = nf; i < FMAX; i++) { dummy.scale.setScalar(0); dummy.updateMatrix(); foam.setMatrixAt(i, dummy.matrix); } foam.instanceMatrix.needsUpdate = true;
    // searchlight sweeps the water, then locks onto the swarm on the guess
    const sx = 22 + 11 * Math.sin(t * 2.3 + 0.6) + 3 * Math.sin(t * 5.1), sz = 8 + 14 * Math.sin(t * 1.55 + 1.3);
    tmp2.set(sx + (centroid.x - sx) * smooth(lock), 0, sz + (centroid.z - sz) * smooth(lock));
    orient(beam, lampW, tmp2, 0.17); pool.position.x = tmp2.x; pool.position.z = tmp2.z; pool.scale.set(15 + 4 * lock, 15 + 4 * lock, 1); pool.material.opacity = 0.75 + 0.25 * Math.sin(t * 30) * 0 + (ts > 0 ? 0.25 * Math.exp(-6 * ts) : 0);
    spot.target.position.copy(tmp2); lampGlow.material.opacity = 0.85 + (ts > 0 ? 0.6 * Math.exp(-5 * ts) : 0);
    const la = Math.PI + 0.85 * Math.sin(t * 1.9 + 0.5); tmp.set(lhW.x + Math.cos(la) * 70, lhW.y - 5 - 4 * Math.sin(t * 1.9), lhW.z - 20 - Math.abs(Math.sin(la)) * 40); orient(lhBeam, lhW, tmp, 0.14); lhGlow.material.opacity = 0.7 + 0.2 * Math.sin(t * 7);
    alarm.material.opacity = ts > -0.15 ? (0.35 + 0.65 * Math.max(0, Math.sin((t - TL.c1) * 26))) * smooth(clamp01((ts + 0.15) / 0.12)) : 0;
    const cs = ts > 0 ? 0.3 * Math.exp(-9 * ts) * Math.sin(ts * 55) : 0;
    cam.position.copy(target).addScaledVector(dir, 700); cam.position.x += cs; cam.position.y += cs * 0.6; cam.lookAt(target.x, target.y, target.z);
    const count = Math.min(to, Math.max(from, Math.floor(h + 1e-6)));
    return { count, settle: ts > 0 ? Math.exp(-6 * ts) * Math.sin(ts * 14) : 0, fadeIn: seg(t, 0, TL.inEnd), fadeOut: seg(t, TL.outStart, TL.D) };
  }
  return { D: TL.D, update, render: () => composer.render(), degrade: () => { if (gt) gt.enabled = false; },
    dispose: () => { scene.traverse((o) => { if (o.isMesh && !o.isInstancedMesh) { o.geometry?.dispose(); const m = o.material; if (m) (Array.isArray(m) ? m : [m]).forEach((x) => x.dispose?.()); } }); disposables.forEach((d) => d.dispose?.()); bodyIM.dispose(); armIM.dispose(); foam.dispose(); glint.dispose(); stars.dispose(); scene.environment?.dispose(); composer.dispose?.(); renderer.dispose(); renderer.forceContextLoss?.(); } };
}

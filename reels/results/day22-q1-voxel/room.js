import * as THREE from 'three';
import { artwork, box, ease, group, mat, random, shape, texture, voxels } from './art.js';

const beige = '#b7a693';
const oak = '#915237';
const walnut = '#492d27';
const trim = '#efe3cd';
const dark = '#292629';
const rind = '#6b5d3d';

function picture(parent, x, y, z, w, h, seed) {
  const frame = group(parent, x, y, z);
  box(frame, walnut, 0, 0, 0, w, h, .075);
  box(frame, '#e3d6af', 0, 0, .043, w - .075, h - .075, .024);
  const { map } = texture(32, 24, (ctx) => {
    const rng = random(seed);
    ctx.fillStyle = ['#7c8e8b', '#807450', '#525679'][seed % 3];
    ctx.fillRect(0, 0, 32, 24);
    ctx.fillStyle = '#4d5958';
    ctx.fillRect(0, 16, 32, 8);
    for (const cx of [9, 22]) {
      ctx.fillStyle = rng() > .5 ? '#3d4c63' : '#b58355';
      ctx.fillRect(cx-4, 12, 8, 10);
      ctx.fillStyle = '#c59162';
      ctx.fillRect(cx-2, 7, 5, 6);
      ctx.fillStyle = '#322d2d';
      ctx.fillRect(cx-2, 6, 5, 2);
    }
  }, true);
  artwork(frame, map, w - .15, h - .15, 0, 0, .058);
  return frame;
}

function pottery(parent, x, y, z, color, radius, height) {
  const result = group(parent, x, y, z);
  const levels = [.68, .92, 1, .76, .43, .62];
  levels.forEach((size, index) =>
    box(result, mat(color, .37), 0, height * (index+.5)/6, 0, radius * size, height/6, radius * size));
  box(result, '#573941', 0, height+.003, 0, radius*.34, .01, radius*.34);
  return result;
}

function lamp(parent, x, y, z, scale = 1) {
  const result = group(parent, x, y, z);
  result.scale.setScalar(scale);
  box(result, '#8e6533', 0, .055, 0, .48, .11, .45);
  box(result, '#a47140', 0, .42, 0, .11, .74, .1);
  const shade = new THREE.Mesh(new THREE.CylinderGeometry(.23, .39, .42, 8),
    new THREE.MeshStandardMaterial({ color: '#ffdc99', emissive: '#d9914c', emissiveIntensity: .55 }));
  shade.position.y = .85;
  result.add(shade);
  const glow = new THREE.PointLight('#ffba73', 5.2, 3.5, 2);
  glow.position.y = .63;
  result.add(glow);
  return result;
}

function cabinet(parent, x, y, z) {
  const cabinet = group(parent, x, y, z);
  box(cabinet, walnut, 0, .65, 0, 1.28, 1.17, .55);
  box(cabinet, oak, 0, 1.25, 0, 1.38, .12, .67);
  const trim = '#654037';
  for (const offset of [-.31, .31]) {
    box(cabinet, trim, offset, .48, .29, .55, .68, .04);
    box(cabinet, walnut, offset, .48, .32, .43, .53, .032);
    box(cabinet, '#ba9455', offset + (offset < 0 ? .13 : -.13), .59, .36, .047, .08, .05);
  }
  return cabinet;
}

function shelf(parent) {
  const bookcase = group(parent, .19, 0, -3.9);
  const rng = random(663);
  box(bookcase, walnut, 0, 1.74, -.17, 1.52, 3.48, .12);
  for (const x of [-.76, .76]) box(bookcase, oak, x, 1.74, .08, .13, 3.5, .5);
  for (const y of [.18, .84, 1.52, 2.2, 2.83, 3.48]) box(bookcase, oak, 0, y, .08, 1.56, .105, .55);
  box(bookcase, '#b37145', 0, 3.51, .09, 1.68, .14, .67);
  for (const y of [.89, 1.58, 2.25]) {
    let x = -.58;
    for (let i = 0; i < 8; i++) {
      const width = .08 + rng()*.06;
      const height = .24 + rng()*.23;
      if (i !== 4) {
        const color = ['#9f5545','#788577','#bfab77','#674941','#485978'][Math.floor(rng()*5)];
        box(bookcase, color, x, y+height/2, .205, width, height, .26).rotation.z = i === 5 ? .14 : 0;
        box(bookcase, '#a89770', x, y+height*.72, .338, width*.79, .024, .014);
      }
      x += width + .017;
    }
  }
  picture(bookcase, -.29, 3.11, .14, .42, .4, 3).rotation.y = .15;
  pottery(bookcase, .3, 2.89, .13, '#547c82', .31, .37);
  return bookcase;
}

function stairs(parent) {
  const rail = group(parent, -3.0, 0, -4.2);
  rail.rotation.y = -.48;
  const stepCount = 9;
  for (let index = 0; index < stepCount; index++) {
    const x = -.65 + index*.288;
    const y = .15 + index*.22;
    box(rail, trim, x, y/2, 0, .3, y, .92);
    box(rail, oak, x, y, 0, .34, .075, .98);
    if (index % 2 === 0) box(rail, trim, x, y+.49, .45, .056, .91, .063);
  }
  const banister = box(rail, oak, .51, 1.94, .46, 3.01, .095, .13);
  banister.rotation.z = .65;
  box(rail, oak, -.83, .62, .45, .16, 1.26, .15);
  box(rail, '#b2764f', -.83, 1.30, .45, .21, .11, .21);
}

function kitchen(parent) {
  box(parent, '#a88966', -4.05, .027, -5.46, 4.2, .054, 3.2);
  box(parent, '#a68e78', -4.4, 2.6, -6.68, 4.6, 5.2, .14);
  for (const x of [-5.84,-4.99,-4.14,-3.29]) {
    for (const y of [.61, 3.76]) {
      box(parent, walnut, x, y, -6.3, .8, 1.12, .72);
      box(parent, oak, x, y, -5.925, .63, .92, .045);
      box(parent, '#654034', x, y, -5.89, .46, .75, .034);
      box(parent, '#bc9c67', x + .24, y, -5.854, .055, .15, .048);
    }
  }
  box(parent, '#ddd4c1', -4.5, 1.21, -6.24, 4.05, .11, .88);
  box(parent, '#443b38', -4.2, 1.76, -6.25, .85, .97, .75);
  box(parent, '#b6b1a5', -4.2, 2.22, -5.851, .87, .095, .05);
  box(parent, '#181b26', -4.2, 1.83, -5.851, .68, .35, .05);
  box(parent, '#d9ccbb', -4.82, .61, -4.26, 3.42, 1.22, .82);
  box(parent, '#e0d1b8', -4.82, 1.25, -4.26, 3.56, .14, 1.0);
  const flower = group(parent, -4.91, 1.31, -4.19);
  pottery(flower, 0, 0, 0, '#b29b79', .36, .35);
  for (let i = 0; i < 6; i++) {
    const x = (i-2.5)*.105;
    const y = .62 + .06*Math.sin(i*1.2);
    box(flower, '#46623b', x*.65, .54, 0, .035, .58, .035).rotation.z = -x;
    const blossom = group(flower, x, y+.27, .03);
    for (const [dx, dy] of [[-.068,0],[.068,0],[0,.063],[0,-.063]])
      box(blossom, '#d4a3b6', dx, dy, 0, .105, .095, .075);
    box(blossom, '#f1c4cc', 0, 0, .051, .085, .078, .05);
  }
  box(parent, '#796445', -4.4, 4.47, -4.65, .042, 1.05, .045);
  box(parent, '#977749', -4.4, 3.91, -4.65, 1.09, .044, .065);
  const glow = new THREE.MeshStandardMaterial({ color: '#f7dfaa', emissive: '#ecb772', emissiveIntensity: .42 });
  for (const x of [-4.89,-4.4,-3.91]) {
    box(parent, glow, x, 3.9, -4.65, .35, .19, .32);
    box(parent, glow, x, 4.02, -4.65, .41, .12, .36);
  }
}

function couch(parent) {
  const sofa = group(parent, -1.77, 0, -2.04);
  sofa.rotation.y = -.12;
  const fabric = '#9c9771';
  const seats = '#b2a582';
  box(sofa, '#665f47', 0, .23, 0, 4.05, .42, 1.61);
  box(sofa, fabric, 0, .49, .02, 4.2, .28, 1.7);
  box(sofa, rind, 0, .63, .82, 3.85, .07, .035);
  box(sofa, fabric, 0, .94, -.73, 4.15, 1.02, .35);
  for (const x of [-1.02, 1.02]) {
    box(sofa, seats, x, .76, .015, 1.94, .28, 1.4);
    box(sofa, '#a69b77', x, .885, .025, 1.89, .06, 1.32);
    const cushion = box(sofa, seats, x, 1.34, -.54, 1.93, 1.0, .4);
    cushion.rotation.x = -.13;
    box(sofa, '#938566', x, 1.62, -.317, 1.77, .04, .035);
    for (const line of [-.68,-.34,0,.34,.68])
      box(sofa, '#a69a77', x+line, 1.26, -.316, .017, .58, .013).rotation.x = -.13;
  }
  for (const x of [-2.02, 2.02]) {
    box(sofa, fabric, x, .83, .02, .48, .53, 1.72);
    box(sofa, seats, x, 1.08, .04, .52, .19, 1.75);
    box(sofa, '#b9ab84', x, 1.20, .05, .4, .10, 1.58);
    box(sofa, '#855f44', x, .08, .66, .18, .15, .18);
  }
  const pillow = box(sofa, '#bc9562', 1.76, 1.20, -.40, .53, .55, .24);
  pillow.rotation.set(-.2, -.12, -.31);
  return sofa;
}

function person(parent, x, older) {
  const root = group(parent, x, .92, -.06);
  root.rotation.y = .29;
  const skin = older ? '#cc9b7a' : '#b77a57';
  const shade = older ? '#b78364' : '#9e6042';
  const top = older ? '#252528' : '#38536d';
  const pants = older ? '#657284' : '#b1a287';
  const socks = older ? '#d9d6ca' : '#2d2931';
  const body = group(root, 0, 0, 0);
  box(body, top, 0, .39, 0, .63, .67, .41);
  box(body, top, 0, .65, -.012, .70, .23, .405);
  box(body, older ? '#343134' : '#4a5e71', 0, .10, .0, .64, .095, .418);
  box(body, skin, 0, .773, .012, .185, .19, .17);
  if (!older) {
    box(body, '#dad5c8', 0, .704, .218, .201, .085, .024);
    box(body, '#637589', 0, .57, .212, .063, .24, .024);
    box(body, '#a6a9a3', 0, .673, .224, .02, .036, .018);
  }

  const head = group(body, 0, 1.01, .032);
  shape(head, .233, .281, .213, .037, (a,b,c) => {
    const hairline = older ? .18 + (c > .02 ? .032 : -.046) : .155 + (a > .08 ? -.04 : .006);
    if (b > hairline || (c < -.095 && b > -.05))
      return older ? (a < -.06 ? '#aca8a0' : '#878780') : (a < .04 ? '#302824' : '#211f22');
    return b < -.15 || a < -.14 ? shade : skin;
  });
  for (const side of [-1,1]) {
    box(head, skin, side*.234, -.028, .005, .063, .114, .075);
    box(head, shade, side*.256, -.028, .039, .022, .06, .022);
    box(head, older ? '#69544b' : '#30251f', side*.091, .037, .199, .118, .031, .035)
      .rotation.z = side*(older ? -.11 : .05);
    box(head, '#e6d7c5', side*.091, -.004, .202, .088, .034, .032);
    box(head, '#2d2422', side*.091+.014, -.005, .223, .034, .035, .011);
    if (older) box(head, '#ab765a', side*.119, -.043, .199, .092, .013, .013);
  }
  box(head, skin, 0, -.047, .215, .079, .12, .081);
  box(head, shade, 0, -.081, .246, .098, .052, .047);
  box(head, older ? '#7b584e' : '#754939', -.003, -.138, .198, .117, .022, .032);
  box(head, skin, 0, -.169, .192, .109, .034, .036);

  const legs = [];
  const segment = (origin, tip, width, depth, color) => {
    const a = new THREE.Vector3(...origin);
    const b = new THREE.Vector3(...tip);
    const link = box(root, color, 0, 0, 0, width, a.distanceTo(b), depth);
    link.position.copy(a.clone().lerp(b, .5));
    link.quaternion.setFromUnitVectors(new THREE.Vector3(0,1,0), b.sub(a).normalize());
    return link;
  };
  for (const side of [-1,1]) {
    const cross = side === (older ? 1 : -1);
    const knee = [side*.25, -.08, .67];
    const foot = cross ? [-side*.28, -.29, .94] : [side*.28, -.82, .88];
    segment([side*.18,-.09,.02], knee, .28, .29, pants);
    segment(knee, foot, .242, .25, pants);
    const toe = box(root, socks, foot[0], foot[1]-.02, foot[2]+.10, .223, .16, .363);
    toe.rotation.y = cross ? -side*.61 : side*.14;
    legs.push(toe);
  }

  const arms = [-1,1].map((side) => {
    const shoulder = group(body, side*.345, .663, .01);
    const arm = box(shoulder, top, side*.052, -.167, 0, .23, .39, .253);
    arm.rotation.z = side*.08;
    const elbow = group(shoulder, side*.065, -.33, .012);
    box(elbow, top, 0, -.124, .012, .216, .316, .224);
    box(elbow, '#5a554f', 0, -.268, .011, .195, .046, .187);
    const hand = group(elbow, 0, -.331, .015);
    box(hand, skin, 0, -.018, 0, .153, .148, .157);
    box(hand, skin, -side*.075, -.02, .026, .065, .077, .085);
    return { shoulder, elbow, hand };
  });
  if (older) {
    const remote = group(arms[1].hand, .006, -.064, .075);
    box(remote, '#27282e', 0, -.02, .061, .144, .067, .316);
    for (let i = 0; i < 4; i++) {
      for (const x of [-.039, .039])
        box(remote, i === 0 && x < 0 ? '#e4464c' : '#888694', x, .017, -.025+i*.061, .037, .018, .032);
    }
    box(arms[0].hand, '#f1eadd', -.04, -.07, .055, .16, .035, .17).rotation.z = .34;
  }
  return { root, body, head, arms, legs, older };
}

function posePerson(person, t, beat) {
  const { older, body, head, arms, legs } = person;
  const raise = ease(t, beat.halftime-.05, beat.halftime+.50);
  const lower = ease(t, beat.remote+.12, beat.remote+.91);
  const recoil = (ease(t, beat.answer, beat.answer+.22) - ease(t, beat.answer+.22, beat.answer+.86));
  const look = ease(t, beat.halftime+.25, beat.halftime+.66)
    - ease(t, beat.halftime+.95, beat.halftime+1.45);
  const blink = (Math.cos(t*1.31+Number(older)) > .998 ? .03 : 0);
  body.rotation.x = .02*Math.sin(t*1.3) + (older ? -.105 : .125)*recoil;
  body.position.y = .014*Math.sin(t*1.8 + Number(older));
  head.rotation.set(.024*Math.sin(t*2.1) - .12*recoil + blink,
    older ? .51-.15*look : .39-.60*look, .025*Math.sin(t*.9) + .11*look);
  for (const [index, { shoulder, elbow }] of arms.entries()) {
    shoulder.rotation.set(index ? -.59 : -.30, 0, index ? .29 : -.44);
    elbow.rotation.set(index ? -1.03 : -.44, index ? -.16 : .16, 0);
  }
  if (older) {
    const amount = raise * (1-lower);
    arms[1].shoulder.rotation.x -= .78*amount;
    arms[1].shoulder.rotation.z += .29*amount;
    arms[1].elbow.rotation.x += .75*amount;
    arms[1].elbow.rotation.y -= .39*amount;
    const click = ease(t,beat.remote-.05,beat.remote+.04) - ease(t,beat.remote+.04,beat.remote+.19);
    arms[1].hand.rotation.x = -.22*click;
  } else {
    arms[0].shoulder.rotation.x -= .25*look;
    arms[0].elbow.rotation.z = -.25*look;
  }
  legs[older ? 1 : 0].rotation.x = .07*Math.sin(t*2.7 + Number(older)) - .10*recoil;
}

export function buildRoom(scene, tvMap) {
  const room = group(scene, 0,0,0);
  const carpet = texture(256, 256, (ctx,w,h) => {
    const rng = random(92);
    ctx.fillStyle = beige;
    ctx.fillRect(0,0,w,h);
    for (let i = 0; i < 12500; i++) {
      ctx.fillStyle = rng() < .5 ? '#a59483' : '#c2b29f';
      ctx.globalAlpha = .18 + rng()*.19;
      ctx.fillRect(rng()*w,rng()*h,1+rng()*3,1+rng()*2);
    }
  }).map;
  carpet.wrapS = carpet.wrapT = THREE.RepeatWrapping;
  carpet.repeat.set(10, 11);
  const floor = box(room, new THREE.MeshStandardMaterial({ map: carpet, roughness: .92 }), 0,-.12,-.5,15,.24,18);
  floor.castShadow = false;
  box(room, '#d7c8ae', -5.9, 2.82, -1.2, .16, 5.64, 10.1);
  box(room, '#e4d3b4', -.36, 2.86, -4.42, 3.39, 5.72, .16);
  box(room, '#e7d6b9', 4.35, 2.86, -4.42, 4.82, 5.72, .16);
  box(room, '#d2bfa2', -4.15, 4.70, -4.40, 4.18, 1.1, .19);
  box(room, trim, -.40, .13, -4.28, 3.40, .26, .085);
  box(room, trim, 4.34, .13, -4.28, 4.82, .26, .085);
  box(room, trim, -5.80, .13, -1.19, .08, .26, 10.1);
  const ceiling = box(room, '#bdb09f', .35, 5.63, 4.96, 14.1, .21, 20.3);
  ceiling.castShadow = false;
  for (const [x,z] of [[-3.5,-.85],[3.78,1.85]]) {
    const bezel = new THREE.Mesh(new THREE.CylinderGeometry(.19,.19,.05,16),mat('#d5c9ad'));
    bezel.position.set(x,5.52,z);
    room.add(bezel);
    const diffuser = new THREE.Mesh(new THREE.CylinderGeometry(.14,.14,.02,16),
      new THREE.MeshBasicMaterial({color:'#f3dcb1'}));
    diffuser.position.set(x,5.490,z);
    room.add(diffuser);
  }
  kitchen(room);
  stairs(room);
  shelf(room);

  // Framed entry, wall grille, and photo cluster from the reference room.
  box(room, '#3b352f', 1.38, 1.57, -4.78, 1.36, 3.14, .10);
  box(room, '#80583d', 1.38, .035,-4.64,1.36,.065,.79);
  for (const x of [.73,2.025]) box(room, trim, x, 1.57, -4.22, .13, 3.24, .16);
  box(room, trim, 1.38, 3.18, -4.22, 1.47, .14, .16);
  for (const [x,y,w,h,seed] of [[-1.88,3.3,.49,.38,2],[-1.50,2.80,.41,.56,5],[-1.91,2.49,.4,.36,1],[.16,3.87,.64,.48,6]])
    picture(room, x,y,-4.30,w,h,seed);
  box(room, '#c9bda6', .26, 4.43, -4.31, 1.16, .36, .08);
  box(room, '#7c7772', .26, 4.43, -4.259, .99, .238, .039);
  for (let i=0; i<14; i++) box(room, '#c3b8a5', -.185+i*.067, 4.43,-4.23,.024,.23,.029);
  const side = cabinet(room, .07,0,-2.86);
  lamp(side, .12, 1.31,.035,.75);
  picture(side,-.41,1.53,.13,.35,.46, 2).rotation.x = -.19;

  const sofa = couch(room);
  const dad = person(sofa, -1.02, true);
  const ro = person(sofa, .90, false);

  const set = group(room, 2.33, 0, -2.74);
  set.rotation.y = -.21;
  box(set, '#28252c', 0, 2.93, -.08, 3.69, 2.12, .17);
  box(set, '#161820', 0, 2.93, .014, 3.58, 2.015, .045);
  const screen = artwork(set,tvMap,3.49,1.963,0,2.93,.046,true);
  box(set, '#202028', 0, 1.824, .002, 2.93, .13, .19);
  box(set, '#8e6b50', 0, .148, .27, 3.44, .13, .715);
  box(set, walnut, 0, .687, .23, 3.5, 1.12, .86);
  box(set, '#5d372d', 0, 1.285, .23, 3.62, .135, .99);
  for (const x of [-1.58,1.58]) for (const z of [-.12,.54])
    box(set, walnut, x, .138, z, .16, .25, .16);
  for (const x of [-1.26,-.42,.42,1.26]) {
    box(set, '#362727', x,.897,.671,.72,.54,.037);
    box(set, '#6c4336', x,.43,.681,.71,.24,.043);
    box(set, '#aa8854', x,.43,.721,.10,.10,.033);
    box(set, '#593f37', x,.88,.696,.66,.06,.037);
  }
  pottery(set, -1.43, 1.36,.36, '#557d9e', .27, .29);
  pottery(set, 1.01, 1.36,.43, '#b08a37', .25, .28);
  const photo = picture(set,1.36,1.61,.35,.49,.48,4);
  photo.rotation.set(-.19,-.10,0);
  const preview = group(room,.02,0,1.15);
  preview.rotation.set(-.06,-.06,0);
  const tabletopPhoto = picture(preview,0,1.17,0,.64,.52,8);
  const privacyPixels = group(tabletopPhoto,0,0,.064);
  const mosaic = [];
  for (let row=0; row<3; row++) {
    for (let col=0; col<5; col++) {
      const palette = ['#c79772','#8b756b','#b6ad8c','#738780','#d1b791'];
      mosaic.push([-.195+col*.096,.103-row*.077,0,.096,.077,.018,palette[(row*2+col*3)%5]]);
    }
  }
  voxels(privacyPixels,mosaic);

  shape(group(set,.05,1.58,.39),.135,.23,.12,.045,(x,y) => y<.02 ? '#983e46' : '#ead3b3');
  const cast = new THREE.PointLight('#96befe', 14, 5.1, 1.65);
  cast.position.set(0, 2.85, .55);
  set.add(cast);

  const table = group(room,-.67,0,1.30);
  table.rotation.y = -.19;
  const glass = new THREE.MeshPhysicalMaterial({ color:'#7c9d98', transparent:true, opacity:.43,
    roughness:.13, metalness:.25, depthWrite:false });
  for (const x of [-.82,.82]) for (const z of [-.70,.70]) {
    box(table, oak, x,.40,z,.16,.8,.16).rotation.z = -Math.sign(x)*.11;
    box(table, '#583e32', x,.04,z,.19,.085,.18);
  }
  for (const z of [-.76,.76]) {
    box(table, oak, 0,.83,z,1.94,.176,.13);
    box(table, '#bd8055', 0,.92,z,1.94,.039,.15);
  }
  for (const x of [-.94,.94]) box(table, '#a06542',x,.84,0,.153,.165,1.59);
  box(table, oak, .0,.86,0,.11,.12,1.47);
  for (const x of [-.48,.48]) {
    const pane = box(table, glass, x,.899,0,.82,.024,1.39);
    pane.castShadow = false;
  }
  pottery(table, -.51,.93,-.31,'#a56c49',.20,.34);
  pottery(table, .61,.92,.35,'#aa6c5d',.25,.25);
  box(table, '#745947', .44,.932,-.46,.37,.033,.29).rotation.y = .18;
  const bowl = group(table, -.41,.93,.41);
  box(bowl, '#a59871', 0,.035,0,.25,.075,.24);
  box(bowl, '#c7b590', 0,.105,0,.39,.084,.32);
  const kernels = [];
  const rng = random(61);
  for (let i=0; i<32; i++) kernels.push([(rng()-.5)*.31,.14+rng()*.065,(rng()-.5)*.25,.045,.047,.045,rng()>.3?'#eee1b2':'#c69961']);
  voxels(bowl, kernels);
  const foreground = group(room, -5.25, 0, 2.38);
  box(foreground, '#8f8a6b', 0,.62,0,1.50,1.23,1.91);
  box(foreground, '#a8a080', .43,1.19,.03,.35,.38,1.8);

  const tower = group(room,1.49,0,.22);
  const layers = ['#bd6b63','#d9ad5e','#668dad','#75a26f','#ad7da2','#efc864'].map((color,index) => {
    const block = group(tower,0,0,0);
    const width = 1.04-.073*index;
    box(block,color,0,.13,0,width,.26,.66);
    box(block,'#f7e5aa',0,.268,0,width,.023,.66);
    box(block,'#5d534e',0,.131,.34,width*.77,.034,.025);
    return block;
  });

  const flicker = (t) => 1 + .10*Math.sin(9*t) + .04*Math.sin(17*t);
  function pose(t, beat) {
    posePerson(dad, t, beat);
    posePerson(ro, t, beat);
    const censor = ease(t,1.55,1.77);
    privacyPixels.scale.set(censor,censor,1);
    privacyPixels.visible = censor > 0;
    const dim = ease(t,beat.remote,beat.remote+.10);
    screen.material.color.setScalar(1-dim*.31);
    cast.intensity = (12-dim*9)*flicker(t);
    layers.forEach((layer,index) => {
      const start = beat.end + .22 + index*.195;
      const p = ease(t,start,start+.28);
      layer.visible = t >= start;
      layer.position.y = index*.281 + (1-p)*(2.4+.10*index);
      layer.rotation.y = (1-p)*.40 + (index%2 ? -.055 : .055);
    });
  }
  return { pose };
}

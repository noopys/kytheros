import fs from 'fs';
import * as d3 from 'd3-geo';
import * as topo from 'topojson-client';
const t = JSON.parse(fs.readFileSync('node_modules/us-atlas/states-10m.json'));
const fc = topo.feature(t, t.objects.states);
const ak = fc.features.find(f => f.properties.name === 'Alaska');
const NX = 120;
const proj = d3.geoConicEqualArea().rotate([154, 0]).parallels([55, 65]).center([0, 62]).scale(1).translate([0, 0]);
const path = d3.geoPath(proj);
const b = path.bounds(ak); console.log(b);
const [[x0, y0], [x1, y1]] = b; const w = x1 - x0, h = y1 - y0;
const NY = Math.ceil(NX * h / w); console.log(NX, NY);
const SS = 4;
// point in land via rasterising geojson with d3 contains
const land = (lon, lat) => d3.geoContains(ak, [lon, lat]);
const inv = (px, py) => proj.invert([x0 + px / NX * w, y0 + py / NY * h]);
const cov = [];
for (let j = 0; j < NY; j++) { const row = []; for (let i = 0; i < NX; i++) { let c = 0; for (let a = 0; a < SS; a++) for (let bb = 0; bb < SS; bb++) { const p = inv(i + (a + .5) / SS, j + (bb + .5) / SS); if (p && land(p[0], p[1])) c++; } row.push(c / (SS * SS)); } cov.push(row); console.error(j, NY); }
// ridges (lon, lat) polylines, height 0-9, half-width in degrees
const R = [
 [[[-154.5,60.0],[-153.5,61.5],[-152,62.5],[-151.0,63.07],[-149,63.3],[-147,63.3],[-145,63.2],[-143,62.9]], 9.2, 0.9],
 [[[-143.5,62.2],[-142,61.7],[-141,61.0],[-140,60.4],[-138.5,59.9],[-137,59.2]], 9.6, 0.9],
 [[[-148.5,61.0],[-146,60.7],[-144,60.6]], 6.5, 0.7],
 [[[-163,68.1],[-158,68.4],[-153,68.3],[-149,68.2],[-145,68.5],[-141,68.9]], 6.8, 0.9],
 [[[-136,58.6],[-134.5,57.5],[-133,56.5],[-131.5,55.6]], 6.8, 0.8],
 [[[-150.3,60.4],[-149.6,59.7]], 5.5, 0.5],
 [[[-157,59.3],[-155,58.7],[-153.5,58.0]], 6, 0.5],
 [[[-162.5,66.0],[-161,65.4]], 4.5, 0.7],
 [[[-156,62.5],[-158.5,61.5],[-160,60.5]], 5.2, 0.9],
 [[[-165,66.8],[-163,67.6]], 5, 0.6],
 [[[-154,57.7],[-159,56.2]],5.5,0.4],
 [[[-170,53.8],[-176,52.0],[-179.5,51.6],[-179,51.9]], 5.2, 0.35],
 [[[-160.5,55.5],[-164,54.7],[-167,53.9],[-169.5,53.1]], 5.4, 0.35],
];
const dseg = (p, a, bq) => { const ax = bq[0] - a[0], ay = bq[1] - a[1]; const L = ax * ax + ay * ay; let k = L ? ((p[0] - a[0]) * ax + (p[1] - a[1]) * ay) / L : 0; k = Math.max(0, Math.min(1, k)); return Math.hypot(p[0] - (a[0] + ax * k), p[1] - (a[1] + ay * k)); };
const hash = (x, y) => { let h = Math.imul(x * 374761393 + y * 668265263, 1274126177); h ^= h >>> 13; h = Math.imul(h, 1103515245); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };
const hs = [], bs = [];
for (let j = 0; j < NY; j++) { let hr = '', br = ''; for (let i = 0; i < NX; i++) {
  const pp0 = inv(i + .5, j + .5); const aleu = pp0 && pp0[1] < 55.6 && (pp0[0] > 0 || pp0[0] < -158);
  if (cov[j][i] < (aleu ? 0.05 : 0.22)) { hr += '.'; br += '.'; continue; }
  const p = inv(i + .5, j + .5); let lon = p[0], lat = p[1]; if (lon > 0) lon -= 360;
  let hh = 1.2 + 1.3 * hash(i, j);
  for (const [pl, H, wd] of R) { let d = 1e9; for (let k = 0; k < pl.length - 1; k++) d = Math.min(d, dseg([lon, lat], pl[k], pl[k + 1])); hh = Math.max(hh, H * Math.exp(-((d / wd) ** 2)) * (0.82 + 0.3 * hash(i + 7, j + 3))); }
  // coast taper: partial coverage cells lower
  hh *= 0.7 + 0.3 * Math.min(1, cov[j][i] * 1.5);
  // north slope plain is flat
  if (lat > 68.7 && lon > -158) hh = Math.min(hh, 1.6);
  hh = Math.max(1, Math.min(9, Math.round(hh)));
  // biome: a spruce, b tundra, c glacier/ice, d aleutian/maritime grass, e rock
  let bi = 'a';
  if (lat > 67.5 || (lat > 64 && lon < -160) ) bi = 'b';
  if (lat > 62 && lat < 66.2 && lon < -156) bi = 'b';
  if (lat < 56.5 && lon < -158) bi = 'd';
  if (lon > -158 && lon < -150 && lat < 59.2 && lat>55) bi='d';
  if (hh >= 8 && lat < 63.5) bi = 'c';
  if (lon > -142 && lon < -136.5 && lat > 59.5 && lat < 61.6 && hh >= 5) bi = 'c';
  const RV = [[[-141,65.5],[-145,66.5],[-150,66.0],[-153,65.8],[-157,65.3],[-159.5,63.5],[-161,62.6],[-164.4,62.6]],[[-152.5,62.9],[-155.5,62.3],[-158,61.6],[-161.5,60.6]],[[-149.5,61.6],[-150.2,61.0]],[[-155.3,59.9],[-155.0,59.4]],[[-152,66.0],[-155,67.2],[-157,67.5]]];
  let dr = 1e9; for (const pl of RV) for (let k = 0; k < pl.length - 1; k++) dr = Math.min(dr, dseg([lon, lat], pl[k], pl[k + 1]));
  if (dr < 0.16 && hh <= 3) { bi = 'r'; hh = 1; }
  if (Math.hypot(lon + 155.0, lat - 59.55) < 0.45) { bi = 'r'; hh = 1; }
  hr += hh; br += bi;
} hs.push(hr); bs.push(br); }
fs.writeFileSync('ak.json', JSON.stringify({ NX, NY, h: hs, b: bs }));
console.log(hs.join('\n'));

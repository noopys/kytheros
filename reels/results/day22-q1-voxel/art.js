import * as THREE from 'three';

const geometry = new THREE.BoxGeometry();
const materials = new Map();
export const clamp = (value) => THREE.MathUtils.clamp(value, 0, 1);
export const range = (t, from, to) => clamp((t - from) / (to - from));
export function ease(t, from, to) {
  const p = range(t, from, to);
  return p * p * (3 - 2 * p);
}

export function random(seed) {
  return () => {
    seed = (Math.imul(1664525, seed) + 1013904223) >>> 0;
    return seed / 4294967296;
  };
}

export function mat(color, roughness = 0.83) {
  const key = `${color}:${roughness}`;
  if (!materials.has(key)) materials.set(key, new THREE.MeshStandardMaterial({ color, roughness }));
  return materials.get(key);
}

export function box(parent, material, x, y, z, w, h, d) {
  const object = new THREE.Mesh(geometry, typeof material === 'object' ? material : mat(material));
  object.position.set(x, y, z);
  object.scale.set(w, h, d);
  object.castShadow = true;
  object.receiveShadow = true;
  parent.add(object);
  return object;
}

export function group(parent, x, y, z) {
  const object = new THREE.Group();
  object.position.set(x, y, z);
  parent.add(object);
  return object;
}

export function texture(w, h, paint, pixelated = false) {
  const canvas = Object.assign(document.createElement('canvas'), { width: w, height: h });
  const ctx = canvas.getContext('2d');
  paint?.(ctx, w, h);
  const map = new THREE.CanvasTexture(canvas);
  map.colorSpace = THREE.SRGBColorSpace;
  if (pixelated) map.magFilter = THREE.NearestFilter;
  return { ctx, map };
}

export function artwork(parent, map, w, h, x, y, z, luminous = false) {
  const material = luminous
    ? new THREE.MeshBasicMaterial({ map, toneMapped: false })
    : new THREE.MeshStandardMaterial({ map, roughness: 0.8 });
  const mesh = new THREE.Mesh(new THREE.PlaneGeometry(w, h), material);
  mesh.position.set(x, y, z);
  mesh.receiveShadow = !luminous;
  parent.add(mesh);
  return mesh;
}

export function voxels(parent, specs, variance = 0.045) {
  const batch = new THREE.InstancedMesh(geometry, mat('white'), specs.length);
  const matrix = new THREE.Matrix4();
  const position = new THREE.Vector3();
  const scale = new THREE.Vector3();
  const rotation = new THREE.Quaternion();
  const color = new THREE.Color();
  const rng = random(144);
  specs.forEach(([x, y, z, w, h, d, hex], index) => {
    matrix.compose(position.set(x, y, z), rotation, scale.set(w, h, d));
    batch.setMatrixAt(index, matrix);
    batch.setColorAt(index, color.set(hex).multiplyScalar(1 + (rng() - 0.5) * variance * 2));
  });
  batch.castShadow = batch.receiveShadow = true;
  parent.add(batch);
  return batch;
}

export function shape(parent, w, h, d, size, palette) {
  const cells = [];
  const [nx, ny, nz] = [w, h, d].map((radius) => Math.floor(radius / size));
  for (let i = -nx; i <= nx; i++) {
    for (let j = -ny; j <= ny; j++) {
      for (let k = -nz; k <= nz; k++) {
        const inside = (a, b, c) => (a * size / w) ** 2 + (b * size / h) ** 2 + (c * size / d) ** 2 <= 1;
        if (!inside(i, j, k)) continue;
        if (inside(i-1,j,k) && inside(i+1,j,k) && inside(i,j-1,k)
          && inside(i,j+1,k) && inside(i,j,k-1) && inside(i,j,k+1)) continue;
        cells.push([i*size, j*size, k*size, size, size, size, palette(i*size,j*size,k*size)]);
      }
    }
  }
  return voxels(parent, cells);
}

// three.js + the voxel kit go in their own lazy chunks so every answer-animation scene shares them (src/anim/README.md).
const manualChunks = (id) => {
  if (id.includes('/node_modules/three/')) return 'three';
  if (/\/node_modules\/(posthog-js|@posthog)\//.test(id)) return 'posthog'; // lazy: loaded only when analytics is on
  if (/\/src\/anim\/(voxel|models)\.js$/.test(id)) return 'voxkit';
};
export default { build: { outDir: 'dist', assetsInlineLimit: 0, chunkSizeWarningLimit: 700, rollupOptions: { input: { daily: 'index.html', range: 'range-preview.html' }, output: { manualChunks } } } };

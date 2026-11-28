// Q2 worker's local test server (port 5302): same app, but main.js's anim registry import is redirected to q2-index.js.
import path from 'path';
export default { cacheDir: 'node_modules/.vite-q2', server: { port: 5302, strictPort: true, host: '127.0.0.1' }, build: { outDir: 'dist-q2', assetsInlineLimit: 0 },
  plugins: [{ name: 'q2-registry', enforce: 'pre', resolveId(src, importer) { if (src === './anim/index.js' && importer && importer.endsWith('/src/main.js')) return path.resolve('src/anim/q2-index.js'); } }] };

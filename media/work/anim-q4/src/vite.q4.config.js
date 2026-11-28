// Local Q4 test server (port 5304): same app, but main.js's ./anim/index.js import resolves to the Q4 test registry.
import path from 'path';
export default { server: { port: 5304, strictPort: true, host: '127.0.0.1' },
  plugins: [{ name: 'q4-registry', enforce: 'pre', resolveId(src, imp) { if (src === './anim/index.js' && imp && imp.endsWith(path.join('src', 'main.js'))) return path.resolve('src/anim/q4-index.js'); } }] };

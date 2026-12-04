import base from '../vite.config.js';
export default { ...base, root: new URL('..', import.meta.url).pathname, server: { hmr: false, watch: null, fs: { allow: ['/workspace'] } } };

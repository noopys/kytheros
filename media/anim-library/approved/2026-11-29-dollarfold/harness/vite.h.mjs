import base from '../vite.config.js';
export default { ...base, server: { fs: { allow: ['/workspace'] } } };

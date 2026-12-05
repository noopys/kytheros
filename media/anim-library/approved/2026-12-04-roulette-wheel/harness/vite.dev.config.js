import base from '../vite.config.js';
export default { ...base, root: process.cwd(), server: { fs: { strict: false } } };

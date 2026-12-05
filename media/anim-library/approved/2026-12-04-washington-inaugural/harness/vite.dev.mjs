import base from '../vite.config.js';
export default { ...(typeof base === 'function' ? base({ mode: 'development', command: 'serve' }) : base), server: { fs: { strict: false }, host: '127.0.0.1', port: 5941 } };

import base from '../../vite.config.js';
export default (env) => { const c = typeof base === 'function' ? base(env) : base; return { ...c, server: { ...(c.server || {}), fs: { allow: ['/workspace'] } } }; };

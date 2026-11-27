// Prints the sha256 of the Worker bundle exactly as gen-deploy-code.mjs builds it (compare with the live module before a client-only deploy).
import { build } from 'esbuild'; import { createHash } from 'node:crypto';
const o = await build({ entryPoints: [new URL('../worker/index.js', import.meta.url).pathname], bundle: true, format: 'esm', platform: 'neutral', target: 'es2022', write: false, minify: false, loader: { '.json': 'json' } });
const t = o.outputFiles[0].text; console.log(t.length, createHash('sha256').update(t).digest('hex'));

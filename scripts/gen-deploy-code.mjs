// Generates the code files for deploying Kytheros via the Cloudflare connector's execute tool (see scripts/deploy-notes.md).
import { build } from 'esbuild';
import { readFileSync, writeFileSync, readdirSync, statSync, mkdirSync } from 'node:fs';
import { join, relative, extname } from 'node:path';
import { createHash } from 'node:crypto';

const ROOT = new URL('..', import.meta.url).pathname;
const SCRIPT = 'kytheros';
const D1_ID = '010a629d-c6f7-404a-baa3-84d088884dd7';
const PAXLE_D1_ID = '263321db-74aa-4736-9cab-a7a453d0c609';   // LEGACY path: deploy with wrangler from main (deploy-notes.md)
const NUDGE_D1_ID = '90ec8e01-7b84-4184-ae48-8b03948ab12f';
const COMPAT = '2026-11-01';
const MIME = { '.html': 'text/html', '.js': 'application/javascript', '.css': 'text/css', '.svg': 'image/svg+xml',
  '.woff': 'font/woff', '.woff2': 'font/woff2', '.json': 'application/json', '.png': 'image/png', '.ico': 'image/x-icon', '.webmanifest': 'application/manifest+json', '.txt': 'text/plain' };

const out = await build({ entryPoints: [join(ROOT, 'worker/index.js')], bundle: true, format: 'esm', platform: 'neutral',
  target: 'es2022', write: false, minify: false, loader: { '.json': 'json' } });
const workerCode = out.outputFiles[0].text;

const files = {};
const walk = d => readdirSync(d).forEach(f => { const p = join(d, f); statSync(p).isDirectory() ? walk(p) : (files['/' + relative(join(ROOT, 'dist'), p)] = p); });
walk(join(ROOT, 'dist'));
const assets = Object.entries(files).map(([path, p]) => {
  const buf = readFileSync(p);
  return { path, hash: createHash('sha256').update(buf).digest('hex').slice(0, 32), size: buf.length,
    mime: MIME[extname(p)] || 'application/octet-stream', b64: buf.toString('base64') };
});

// Phase 1 (execute): open an assets upload session; returns { jwt, buckets }.
const manifest = Object.fromEntries(assets.map(a => [a.path, { hash: a.hash, size: a.size }]));
const session = `async () => (await cloudflare.request({ method: 'POST', path: \`/accounts/\${accountId}/workers/scripts/${SCRIPT}/assets-upload-session\`, body: { manifest: ${JSON.stringify(manifest)} } })).result`;
// Phase 2 (box, scripts/upload-assets.mjs): upload buckets with the session JWT; yields completion JWT.
// Phase 3 (execute): PUT the script with bindings + enable workers.dev. __COMPLETION_JWT__ is filled in by upload-assets.mjs.
const put = `async () => {
const metadata = { main_module: 'worker.js', compatibility_date: ${JSON.stringify(COMPAT)}, observability: { enabled: true },
  assets: { jwt: '__COMPLETION_JWT__', config: { not_found_handling: 'single-page-application', run_worker_first: true } },
  bindings: [{ type: 'assets', name: 'ASSETS' }, { type: 'd1', name: 'DB', id: ${JSON.stringify(D1_ID)} }, { type: 'd1', name: 'PAXLE_DB', id: ${JSON.stringify(PAXLE_D1_ID)} }, { type: 'd1', name: 'NUDGE_DB', id: ${JSON.stringify(NUDGE_D1_ID)} }, { type: 'send_email', name: 'EMAIL', destination_address: 'loganschottland@gmail.com', allowed_sender_addresses: ['feedback@kytheros.app'] }, { type: 'inherit', name: 'SOURCES_KEY' }, { type: 'inherit', name: 'PREVIEW_TOKEN' }] };
const form = new FormData();
form.append('metadata', new Blob([JSON.stringify(metadata)], { type: 'application/json' }));
form.append('worker.js', new Blob([${JSON.stringify(workerCode)}], { type: 'application/javascript+module' }), 'worker.js');
const r = (await cloudflare.request({ method: 'PUT', path: \`/accounts/\${accountId}/workers/scripts/${SCRIPT}\`, body: form })).result;
const sub = (await cloudflare.request({ method: 'POST', path: \`/accounts/\${accountId}/workers/scripts/${SCRIPT}/subdomain\`, body: { enabled: true, previews_enabled: true } })).result;
return { id: r.id, modified_on: r.modified_on, has_assets: r.has_assets, subdomain: sub };
}`;
mkdirSync(join(ROOT, '.deploy'), { recursive: true });
writeFileSync(join(ROOT, '.deploy/1-session.js'), session);
writeFileSync(join(ROOT, '.deploy/3-put-template.js'), put);
writeFileSync(join(ROOT, '.deploy/assets.json'), JSON.stringify(assets));
console.log(`wrote .deploy/1-session.js, 3-put-template.js, assets.json (${assets.length} assets, worker ${(workerCode.length / 1024).toFixed(0)} KB)`);

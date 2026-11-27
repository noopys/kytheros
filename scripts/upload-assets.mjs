// Phase 2: upload asset buckets from the box using the upload-session JWT (the connector
// sandbox's fetch can't send a custom Authorization header). Usage:
//   node scripts/upload-assets.mjs .deploy/session.json   (file = phase-1 result: {jwt, buckets})
// Writes .deploy/3-put.js with the completion JWT filled in.
import { readFileSync, writeFileSync } from 'node:fs';
const ACCOUNT = '882875428d3f2df9664429c66f548e3d';
const raw = JSON.parse(readFileSync(process.argv[2], 'utf8'));
const sess = raw.result && raw.result.jwt ? raw.result : raw;
const assets = Object.fromEntries(JSON.parse(readFileSync('.deploy/assets.json', 'utf8')).map(a => [a.hash, a]));
let jwt = sess.jwt;
for (const bucket of sess.buckets || []) {
  const form = new FormData();
  for (const h of bucket) form.append(h, new File([assets[h].b64], h, { type: assets[h].mime }));
  const r = await fetch(`https://api.cloudflare.com/client/v4/accounts/${ACCOUNT}/workers/assets/upload?base64=true`,
    { method: 'POST', headers: { Authorization: `Bearer ${sess.jwt}` }, body: form });
  const j = await r.json();
  if (!j.success) throw new Error(`upload failed (${r.status}): ${JSON.stringify(j.errors)}`);
  if (j.result?.jwt) jwt = j.result.jwt;
  console.log(`uploaded bucket of ${bucket.length} (HTTP ${r.status})`);
}
const putFile = `.deploy/3-put-${Date.now().toString(36)}.js`;   // unique name: the connector may cache $file contents by path
writeFileSync(putFile, readFileSync('.deploy/3-put-template.js', 'utf8').replace('__COMPLETION_JWT__', jwt));
console.log(`buckets: ${(sess.buckets || []).length}; wrote ${putFile}`);

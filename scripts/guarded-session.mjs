// Wraps .deploy/1-session.js so the upload session only opens if production is still on the expected version.
// Usage: node scripts/guarded-session.mjs <expected-live-version-id>  -> writes .deploy/1-session-guarded-<id8>.js (unique name: the connector may cache $file contents by path)
import { readFileSync, writeFileSync } from 'node:fs';
const exp = process.argv[2]; const inner = readFileSync('.deploy/1-session.js', 'utf8');
const out = `.deploy/1-session-guarded-${exp.slice(0, 8)}.js`;
writeFileSync(out, `async () => {
  const d = (await cloudflare.request({ method: 'GET', path: \`/accounts/\${accountId}/workers/scripts/kytheros/deployments\` })).result;
  const live = d.deployments[0].versions[0].version_id;
  if (live !== ${JSON.stringify(exp)}) return { abort: 'live version changed', live };
  return await (${inner})();
}`);
console.log('wrote ' + out);

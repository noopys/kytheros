#!/usr/bin/env node
// Retired: the keyword composer must not publish scenes. Custom gloats stay queued until a hand-built
// scene is uploaded through POST /api/admin/gloats/<id> { scene } (the Worker re-validates it).
// Create-time notify is a Worker push (ctx.waitUntil). This file now just runs the 30-min fallback
// sweep (retry undelivered webhooks) and exits — it never composes or uploads a scene.
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';

const REPO = join(dirname(fileURLToPath(import.meta.url)), '..');
console.log(new Date().toISOString(), 'gloat composer auto-publish is off; running webhook sweep once');
const r = spawnSync(process.execPath, [join(REPO, 'scripts/gloat-sweep.mjs')], {
  env: { ...process.env },
  stdio: 'inherit',
});
process.exit(r.status === 0 ? 0 : (r.status || 1));

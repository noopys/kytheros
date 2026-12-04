#!/usr/bin/env node
// Fallback sweep for custom gloats. The Worker already POSTs gloat.created at create time (ctx.waitUntil).
// This script asks it to retry any queued gloat whose webhook did not land. It does not compose or upload scenes.
// Intended to be run every 30 minutes from a routine: `node /workspace/kytheros/scripts/gloat-sweep.mjs`
// env: BASE (default https://kytheros.app). Admin key from .deploy/secrets.json or GLOAT_ADMIN_KEY (never logged).
import { readFileSync, writeFileSync, renameSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';

const REPO = join(dirname(fileURLToPath(import.meta.url)), '..');
const BASE = (process.env.BASE || 'https://kytheros.app').replace(/\/$/, '');
const STATUS = process.env.STATUS_FILE || '/home/box/claude-inbox/kytheros-gloat-builder-status.json';

function adminKey() {
  if (process.env.GLOAT_ADMIN_KEY) return process.env.GLOAT_ADMIN_KEY;
  try { return JSON.parse(readFileSync(join(REPO, '.deploy/secrets.json'), 'utf8')).SOURCES_KEY || ''; } catch { return ''; }
}
const KEY = adminKey();
delete process.env.GLOAT_ADMIN_KEY;
const log = (...a) => console.log(new Date().toISOString(), ...a);

if (!KEY) { console.error('no admin key (.deploy/secrets.json SOURCES_KEY or GLOAT_ADMIN_KEY)'); process.exit(1); }

const r = await fetch(BASE + '/api/admin/gloats/sweep', {
  method: 'POST',
  headers: { 'x-admin-key': KEY, 'content-type': 'application/json' },
  body: '{}',
  signal: AbortSignal.timeout(20000),
});
const body = await r.json().catch(() => ({}));
if (!r.ok) {
  log(`sweep ${r.status}`);
  try { writeFileSync(STATUS + '.tmp', JSON.stringify({ state: 'error', base: BASE, pid: process.pid, checked_at: new Date().toISOString(), last_error: `sweep ${r.status}` }, null, 1)); renameSync(STATUS + '.tmp', STATUS); } catch {}
  process.exit(1);
}
log(`sweep ok: pending ${body.pending || 0}, resent ${body.sent || 0}`);
try {
  writeFileSync(STATUS + '.tmp', JSON.stringify({
    state: 'idle', mode: 'sweep', base: BASE, pid: process.pid, checked_at: new Date().toISOString(),
    pending: body.pending || 0, resent: body.sent || 0,
  }, null, 1));
  renameSync(STATUS + '.tmp', STATUS);
} catch {}

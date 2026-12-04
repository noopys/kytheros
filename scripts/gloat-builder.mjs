#!/usr/bin/env node
// Kytheros gloat builder (box-side worker). Polls the live queue of custom gloats and builds each one:
//   1. claim the job (POST /api/admin/gloats/<id> {status:'building'})
//   2. compose: the gloat text (untrusted DATA) goes on STDIN to scripts/gloat/compose-sandboxed.mjs inside bubblewrap:
//      no env vars, no network, no /home or /workspace, read-only src/gloat only, 15 s timeout, 16 KB output cap.
//      The text is never put on a command line, into a shell, into code, or into a prompt; it is only matched against word tables.
//   3. validate the scene (src/gloat/scene.js: enums, numbers, #rrggbb only; no field can hold code, URLs or text)
//   4. self-check: render it headless (scripts/gloat/render-check.mjs; the page has no network) - not blank, it moves, no errors
//   5. upload the scene (the Worker validates it again); on any failure mark it failed (retried up to 3 times by the queue)
// The admin key (SOURCES_KEY from .deploy/secrets.json, or GLOAT_ADMIN_KEY) is read into memory, sent only as a header to
// BASE, and never logged or passed to a child process. Start/stop/status: scripts/gloat-builder-start.sh.
// env: BASE (default https://kytheros.app), POLL seconds (20), ONCE=1 (one pass then exit), OUT (logs/strips dir).
import { spawn } from 'node:child_process';
import { readFileSync, writeFileSync, appendFileSync, mkdirSync, existsSync, renameSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';
import { validateScene } from '../src/gloat/scene.js';
import { renderCheck } from './gloat/render-check.mjs';

const REPO = join(dirname(fileURLToPath(import.meta.url)), '..');
const BASE = (process.env.BASE || 'https://kytheros.app').replace(/\/$/, '');
const POLL = Math.max(5, Number(process.env.POLL) || 20) * 1000;
const OUT = process.env.OUT || '/workspace/kytheros-logs/gloats';
const STATUS = process.env.STATUS_FILE || '/home/box/claude-inbox/kytheros-gloat-builder-status.json';
const NODE_BIN = existsSync('/usr/local/lib/nodejs/node') ? '/usr/local/lib/nodejs/node' : process.execPath;
mkdirSync(OUT, { recursive: true });

function adminKey() {
  if (process.env.GLOAT_ADMIN_KEY) return process.env.GLOAT_ADMIN_KEY;
  try { return JSON.parse(readFileSync(join(REPO, '.deploy/secrets.json'), 'utf8')).SOURCES_KEY || ''; } catch { return ''; }
}
const KEY = adminKey();
delete process.env.GLOAT_ADMIN_KEY; // never inherited by a child process
const log = (...a) => console.log(new Date().toISOString(), ...a);
const stats = { built: 0, failed: 0, started_at: new Date().toISOString() };
function status(state, extra = {}) {
  try { const s = { state, base: BASE, pid: process.pid, checked_at: new Date().toISOString(), ...stats, ...extra }; writeFileSync(STATUS + '.tmp', JSON.stringify(s, null, 1)); renameSync(STATUS + '.tmp', STATUS); } catch {}
}

async function api(path, body) {
  const r = await fetch(BASE + path, { method: body ? 'POST' : 'GET', headers: { 'x-admin-key': KEY, ...(body ? { 'content-type': 'application/json' } : {}) }, body: body ? JSON.stringify(body) : undefined, signal: AbortSignal.timeout(20000) });
  const j = await r.json().catch(() => ({}));
  return { status: r.status, ok: r.ok, body: j };
}

/** Compose in the sandbox. Resolves to the parsed scene object; rejects on timeout / crash / oversize output. */
export function composeSandboxed(text) {
  return new Promise((resolve, reject) => {
    const args = ['--unshare-all', '--die-with-parent', '--new-session', '--clearenv', '--setenv', 'PATH', '/usr/bin',
      '--ro-bind', '/usr', '/usr', '--ro-bind', '/lib', '/lib', '--symlink', 'usr/lib64', '/lib64', '--symlink', 'usr/bin', '/bin',
      '--proc', '/proc', '--dev', '/dev', '--tmpfs', '/tmp',
      '--ro-bind', join(REPO, 'src/gloat'), '/sandbox/gloat', '--ro-bind', join(REPO, 'scripts/gloat/compose-sandboxed.mjs'), '/sandbox/run.mjs',
      '--chdir', '/sandbox', NODE_BIN, '--max-old-space-size=128', '/sandbox/run.mjs'];
    const p = spawn('/usr/bin/bwrap', args, { env: {}, stdio: ['pipe', 'pipe', 'pipe'] });
    let out = '', err = '', dead = false;
    const kill = (why) => { if (dead) return; dead = true; try { p.kill('SIGKILL'); } catch {} reject(new Error(why)); };
    const timer = setTimeout(() => kill('compose timed out'), 15000);
    p.stdout.on('data', (c) => { out += c; if (out.length > 16384) kill('compose output too big'); });
    p.stderr.on('data', (c) => { err += c; if (err.length > 4096) err = err.slice(-4096); });
    p.on('error', (e) => { clearTimeout(timer); kill('sandbox failed to start: ' + e.message); });
    p.on('close', (code) => { clearTimeout(timer); if (dead) return; dead = true;
      if (code !== 0) return reject(new Error(`compose exit ${code}: ${err.trim().slice(0, 160)}`));
      try { resolve(JSON.parse(out)); } catch { reject(new Error('compose output is not JSON')); } });
    p.stdin.end(JSON.stringify({ text }));
  });
}

async function buildOne(job) {
  const t0 = Date.now();
  if (!/^g[0-9a-z]{12}$/.test(job.id || '') || typeof job.text !== 'string') return;
  const claim = await api(`/api/admin/gloats/${job.id}`, { status: 'building' });
  if (!claim.ok) { log(`skip ${job.id}: claim ${claim.status}`); return; }
  try {
    const raw = await composeSandboxed(job.text);
    const v = validateScene(raw); if (!v.ok) throw new Error('scene invalid: ' + v.error);
    const [chk] = await renderCheck([{ id: job.id, scene: v.scene }], { outDir: OUT });
    if (!chk.ok) throw new Error('render check failed: ' + JSON.stringify({ errors: (chk.errors || []).slice(0, 2), diff: chk.diff, sd: chk.sd }).slice(0, 180));
    const up = await api(`/api/admin/gloats/${job.id}`, { scene: v.scene });
    if (!up.ok) throw new Error(`upload ${up.status} ${up.body.error || ''}`);
    stats.built++;
    appendFileSync(join(OUT, 'builds.jsonl'), JSON.stringify({ id: job.id, at: new Date().toISOString(), ok: true, ms: Date.now() - t0, png: chk.png, scene: v.scene, text: job.text }) + '\n');
    log(`built ${job.id} in ${Date.now() - t0} ms (${v.scene.hero.kind}/${v.scene.hero.anim}, ${v.scene.props.length} props, fx ${v.scene.fx.join('+') || '-'})`);
  } catch (e) {
    stats.failed++;
    const msg = String(e && e.message || e).slice(0, 190);
    log(`FAILED ${job.id}: ${msg}`);
    appendFileSync(join(OUT, 'builds.jsonl'), JSON.stringify({ id: job.id, at: new Date().toISOString(), ok: false, error: msg }) + '\n');
    await api(`/api/admin/gloats/${job.id}`, { status: 'failed', error: msg }).catch(() => {});
  }
}

async function cycle() {
  const q = await api('/api/admin/gloats/queue');
  if (!q.ok) { status('error', { last_error: `queue ${q.status}` }); log(`queue ${q.status}`); return; }
  for (const job of q.body.jobs || []) await buildOne(job);
  status('idle', { last_poll: new Date().toISOString() });
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  if (!KEY) { console.error('no admin key (.deploy/secrets.json SOURCES_KEY or GLOAT_ADMIN_KEY)'); process.exit(1); }
  log(`gloat builder up: ${BASE}, poll ${POLL / 1000}s, out ${OUT}`);
  let stop = false; for (const s of ['SIGTERM', 'SIGINT']) process.on(s, () => { stop = true; status('stopped'); process.exit(0); });
  do {
    try { await cycle(); } catch (e) { status('error', { last_error: String(e.message || e).slice(0, 160) }); log('cycle error:', String(e.message || e).slice(0, 160)); }
    if (process.env.ONCE === '1') break;
    await new Promise((r) => setTimeout(r, POLL));
  } while (!stop);
}

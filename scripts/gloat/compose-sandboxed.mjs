// Runs INSIDE the bubblewrap sandbox (see scripts/gloat-builder.mjs): no env vars, no network, no /home or /workspace,
// read-only view of src/gloat only. Reads {"text": "..."} on stdin, writes the composed scene JSON on stdout.
import { composeGloat } from '/sandbox/gloat/compose.js';
let buf = '';
process.stdin.setEncoding('utf8');
process.stdin.on('data', (c) => { buf += c; if (buf.length > 8192) { process.stderr.write('input too big\n'); process.exit(2); } });
process.stdin.on('end', () => {
  try {
    const { text } = JSON.parse(buf);
    if (typeof text !== 'string') throw new Error('no text');
    process.stdout.write(JSON.stringify(composeGloat(text)));
  } catch (e) { process.stderr.write('compose failed: ' + String(e && e.message).slice(0, 200) + '\n'); process.exit(1); }
});

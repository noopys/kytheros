// Builds the favicon set from public/favicon.svg (the 16x16 pixel tower). Run: node scripts/gen-icons.mjs
import sharp from 'sharp';
import { readFileSync, writeFileSync } from 'node:fs';
const pub = new URL('../public/', import.meta.url).pathname;
const svg = readFileSync(pub + 'favicon.svg', 'utf8');
const square = svg.replace(/ rx="3"/, ''); // full-bleed for apple-touch / maskable (the OS rounds corners)
const render = (src, size) => sharp(Buffer.from(src), { density: 72 * size / 16 }).resize(size, size, { kernel: 'nearest' }).png({ compressionLevel: 9 }).toBuffer();
const out = { 'favicon-48x48.png': [svg, 48], 'favicon-96x96.png': [svg, 96], 'favicon.png': [svg, 192], 'icon-192.png': [svg, 192], 'icon-512.png': [svg, 512],
  'apple-touch-icon.png': [square, 180], 'icon-maskable-512.png': [null, 512] };
for (const [name, [src, size]] of Object.entries(out)) {
  let buf;
  if (src) buf = await render(src, size);
  else { // maskable: tower inside the 80% safe zone on a full navy square
    const inner = await render(square, Math.round(size * 0.625));
    buf = await sharp({ create: { width: size, height: size, channels: 4, background: '#0b1030' } }).composite([{ input: inner, gravity: 'center' }]).png().toBuffer();
  }
  writeFileSync(pub + name, buf); console.log(name, size);
}
// favicon.ico with 16, 32, 48 PNG entries
const sizes = [16, 32, 48]; const pngs = await Promise.all(sizes.map(s => render(svg, s)));
const head = Buffer.alloc(6 + 16 * sizes.length); head.writeUInt16LE(0, 0); head.writeUInt16LE(1, 2); head.writeUInt16LE(sizes.length, 4);
let off = head.length;
sizes.forEach((s, i) => { const e = 6 + 16 * i; head[e] = s; head[e + 1] = s; head[e + 2] = 0; head[e + 3] = 0; head.writeUInt16LE(1, e + 4); head.writeUInt16LE(32, e + 6); head.writeUInt32LE(pngs[i].length, e + 8); head.writeUInt32LE(off, e + 12); off += pngs[i].length; });
writeFileSync(pub + 'favicon.ico', Buffer.concat([head, ...pngs])); console.log('favicon.ico', sizes.join('/'));
writeFileSync(pub + 'site.webmanifest', JSON.stringify({
  name: 'Kytheros', short_name: 'Kytheros', description: 'Daily number trivia: pick a range, the tighter the better.',
  id: '/', start_url: '/', scope: '/', display: 'standalone', background_color: '#0b1030', theme_color: '#0b1030',
  icons: [
    { src: '/icon-192.png', sizes: '192x192', type: 'image/png' },
    { src: '/icon-512.png', sizes: '512x512', type: 'image/png' },
    { src: '/icon-maskable-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
  ],
}, null, 2) + '\n'); console.log('site.webmanifest');

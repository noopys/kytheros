import { chromium } from 'playwright-core';
import { once } from 'node:events';
import { spawn } from 'node:child_process';
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { join } from 'node:path';

const [mode,out,...times] = process.argv.slice(2);
if (!['stills','raw','video'].includes(mode) || !out) {
  throw new Error('Use render.mjs stills|raw DIRECTORY TIME... or render.mjs video FILE [IN OUT]');
}
const data = JSON.parse(await readFile(new URL('./data.json',import.meta.url),'utf8'));
const scale = Number(process.env.REEL_SCALE ?? 1);
if (![0.5,1].includes(scale)) throw new Error('REEL_SCALE must be 0.5 or 1');
const url = new URL('http://localhost:5181/reels/results/day22-q1-voxel/');
url.searchParams.set('scale',scale);
const args = process.platform === 'darwin'
  ? ['--use-angle=metal','--enable-gpu','--ignore-gpu-blocklist']
  : [];
const browser = await chromium.launch({ channel:'chrome',args });
try {
  const page = await browser.newPage({ viewport:{ width:1080*scale,height:1920*scale } });
  const errors = [];
  page.on('pageerror',(error) => {
    errors.push(error);
    console.error(error);
  });
  await page.goto(url.href);
  await page.waitForFunction(() => window.ready === true, null,{ timeout:20000 });
  const frame = async (seconds,raw = false) => {
    const dataUrl = await page.evaluate(({ seconds, raw }) =>
      window.renderFrame(seconds,raw).toDataURL('image/jpeg',.95), { seconds,raw });
    if (errors.length) throw new AggregateError(errors,'Browser render failed');
    return Buffer.from(dataUrl.slice(dataUrl.indexOf(',')+1),'base64');
  };
  if (mode === 'video') {
    const first = Math.round(Number(times[0] ?? 0)*30);
    const end = Math.round(Number(times[1] ?? data.timeline.duration)*30);
    const ffmpeg = spawn('ffmpeg',[
      '-y','-hide_banner','-loglevel','error','-f','image2pipe','-framerate','30','-c:v','mjpeg','-i','pipe:0',
      '-vf','scale=in_range=pc:out_range=tv:out_color_matrix=bt709',
      '-c:v','libx264','-preset','fast','-crf','17','-pix_fmt','yuv420p',
      '-color_primaries','bt709','-color_trc','bt709','-colorspace','bt709',
      '-movflags','+faststart',out,
    ],{ stdio:['pipe','inherit','inherit'] });
    const exit = once(ffmpeg,'close');
    ffmpeg.stdin.on('error',error => console.error(error.message));
    try {
      for (let i=first; i<end; i++) {
        const jpg = await frame(i/30);
        if (ffmpeg.exitCode !== null || ffmpeg.stdin.destroyed) throw new Error('FFmpeg ended early');
        if (!ffmpeg.stdin.write(jpg)) {
          await Promise.race([once(ffmpeg.stdin,'drain'),exit.then(() => { throw new Error('FFmpeg ended early'); })]);
        }
        if ((i-first)%90 === 0) console.log(`${i-first}/${end-first}`);
      }
    } finally {
      ffmpeg.stdin.end();
      const [code] = await exit;
      if (code !== 0) throw new Error(`FFmpeg status ${code}`);
    }
  } else {
    await mkdir(out,{ recursive:true });
    for (const time of times.map(Number))
      await writeFile(join(out,`t${time.toFixed(2)}.jpg`),await frame(time,mode==='raw'));
  }
} finally {
  await browser.close();
}

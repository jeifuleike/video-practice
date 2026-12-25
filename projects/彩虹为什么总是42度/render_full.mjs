import { spawn } from 'node:child_process';
import path from 'node:path';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const require = createRequire(import.meta.url);
const { chromium } = require(path.resolve(__dirname, '../canton-tower/node_modules/playwright-core'));

const FPS = 30;
const TOTAL_FRAMES = 1152; // 38.4s = 12 bars @ 75 BPM
const htmlUri = 'file:///' + path.resolve(__dirname, 'full-38s.html').replace(/\\/g, '/');
const outMp4 = path.resolve(__dirname, 'out/full-38s-silent.mp4');

const browser = await chromium.launch({
  executablePath: 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe',
});
const page = await browser.newPage({
  viewport: { width: 1920, height: 1080 },
  deviceScaleFactor: 1,
});
await page.goto(htmlUri, { waitUntil: 'networkidle' });

const ff = spawn(
  'ffmpeg',
  [
    '-y',
    '-f', 'image2pipe',
    '-vcodec', 'mjpeg',
    '-framerate', String(FPS),
    '-i', '-',
    '-c:v', 'libx264',
    '-preset', 'medium',
    '-crf', '16',
    '-pix_fmt', 'yuv420p',
    '-colorspace', 'bt709',
    '-color_primaries', 'bt709',
    '-color_trc', 'bt709',
    '-movflags', '+faststart',
    outMp4,
  ],
  { stdio: ['pipe', 'ignore', 'pipe'] }
);

let ffErr = '';
ff.stderr.on('data', (d) => { ffErr += d.toString(); });

const t0 = Date.now();
for (let f = 0; f < TOTAL_FRAMES; f++) {
  await page.evaluate(
    ([frame, total, fps]) => window.renderFrame(frame, total, fps),
    [f, TOTAL_FRAMES, FPS]
  );
  const buf = await page.screenshot({ type: 'jpeg', quality: 96 });
  if (!ff.stdin.write(buf)) {
    await new Promise((r) => ff.stdin.once('drain', r));
  }
  if ((f + 1) % 192 === 0 || f === TOTAL_FRAMES - 1) {
    const sec = ((Date.now() - t0) / 1000).toFixed(1);
    console.log(`Rendered ${f + 1}/${TOTAL_FRAMES} frames (${sec}s)`);
  }
}

ff.stdin.end();
const exitCode = await new Promise((resolve) => ff.on('close', resolve));
await browser.close();

if (exitCode !== 0) {
  console.error('FFmpeg failed:', ffErr.slice(-800));
  process.exit(exitCode);
}
console.log('Done:', outMp4);

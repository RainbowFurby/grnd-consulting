// Frame-perfect MP4 export for film.html (no screen recording needed).
// Needs: Node 18+, Playwright (npm i -D playwright && npx playwright install chromium), ffmpeg.
// Usage: node export.mjs [reel|square|landscape] [fps]      e.g.  node export.mjs reel 30
import { chromium } from 'playwright';
import { mkdirSync, writeFileSync, rmSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { fileURLToPath, pathToFileURL } from 'node:url';
import path from 'node:path';

const fmt = process.argv[2] || 'reel';
const fps = Number(process.argv[3] || 30);
const dir = path.dirname(fileURLToPath(import.meta.url));
const [w, h] = { reel: [1080, 1920], square: [1080, 1080], landscape: [1920, 1080] }[fmt] || [1080, 1920];
const frames = path.join(dir, `frames-${fmt}`);
rmSync(frames, { recursive: true, force: true }); mkdirSync(frames);

const browser = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
const page = await browser.newPage({ viewport: { width: w, height: h }, deviceScaleFactor: 1 });
page.on('console', m => m.type() === 'error' && console.error('[page]', m.text()));
await page.goto(pathToFileURL(path.join(dir, 'film.html')).href + `?frames=${fmt}`);
await page.waitForFunction(() => window.__filmReady === true, null, { timeout: 60000 });

const duration = await page.evaluate(() => window.__film.duration);
const total = Math.round(duration * fps);
for (let f = 0; f < total; f++) {
  await page.evaluate(t => window.__film.renderAt(t), f / fps);
  await page.screenshot({ path: path.join(frames, String(f).padStart(4, '0') + '.png') });
  if (f % fps === 0) process.stdout.write(`\rframe ${f}/${total}`);
}
const wav = await page.evaluate(() => window.__film.renderAudio());
writeFileSync(path.join(dir, `audio-${fmt}.wav`), Buffer.from(wav, 'base64'));
await browser.close();

const out = path.join(dir, `xyz-winter-solstice-${fmt}.mp4`);
execFileSync('ffmpeg', ['-y', '-loglevel', 'error', '-framerate', String(fps), '-i', path.join(frames, '%04d.png'),
  '-i', path.join(dir, `audio-${fmt}.wav`), '-c:v', 'libx264', '-pix_fmt', 'yuv420p', '-crf', '16', '-preset', 'slow',
  '-c:a', 'aac', '-b:a', '192k', '-shortest', '-movflags', '+faststart', out], { stdio: 'inherit' });
rmSync(frames, { recursive: true, force: true });
rmSync(path.join(dir, `audio-${fmt}.wav`), { force: true });
console.log(`\nWrote ${out}`);

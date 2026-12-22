// Storyboard: render keyframe stills of a deterministic film.html (needs window.__film.renderAt) and tile them
// into one contact sheet, so the look can be approved BEFORE the full video export.
// Usage: node storyboard.cjs <film.html> [reel|landscape|square] [t1,t2,...] [outDir]
// Writes <outDir>/key-<fmt>-<t>.png for each time, plus <outDir>/storyboard-<fmt>.png (needs ffmpeg).
const path = require('path'), fs = require('fs'), { execFileSync } = require('child_process');
let chromium;
try { ({ chromium } = require('playwright')); }
catch { console.error('Playwright not found: npm i -D playwright (or set NODE_PATH to a global node_modules)'); process.exit(1); }
(async () => {
  const [film, fmt = 'reel', times = '1,3,5,7,9', outDir = '.'] = process.argv.slice(2);
  if (!film) { console.error('usage: node storyboard.cjs <film.html> [fmt] [t1,t2,...] [outDir]'); process.exit(1); }
  const [w, h] = { reel: [1080, 1920], landscape: [1920, 1080], square: [1080, 1080] }[fmt] || [1080, 1920];
  fs.mkdirSync(outDir, { recursive: true });
  const b = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  const p = await b.newPage({ viewport: { width: w, height: h } });
  const errs = []; p.on('pageerror', e => errs.push(e.message)); p.on('console', m => m.type() === 'error' && errs.push(m.text()));
  await p.goto('file://' + path.resolve(film) + '?frames=' + fmt);
  await p.waitForFunction(() => window.__filmReady === true, null, { timeout: 90000 });
  const shots = [];
  for (const t of times.split(',').map(Number)) {
    await p.evaluate(t => window.__film.renderAt(t), t);
    const f = path.join(outDir, `key-${fmt}-${t}.png`); await p.screenshot({ path: f }); shots.push(f);
  }
  await b.close();
  if (errs.length) console.log('PAGE ERRORS:\n' + errs.join('\n'));
  try {   // one contact sheet, small enough to look at in a single image read
    const sheet = path.join(outDir, `storyboard-${fmt}.png`), n = shots.length;
    const width = fmt === 'landscape' ? Math.min(2400, n * 480) : Math.min(2400, n * 300);
    execFileSync('ffmpeg', ['-loglevel', 'error', '-y', ...shots.flatMap(s => ['-i', s]),
      '-filter_complex', `${n > 1 ? `hstack=${n},` : ''}scale=${width}:-1`, sheet]);
    console.log('storyboard:', sheet);
  } catch { console.log('stills:', shots.join(', '), '(ffmpeg missing, no contact sheet)'); }
})();

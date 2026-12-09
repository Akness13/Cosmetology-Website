// Рендер серии в видео.
//   node render.js <папка серии> [--preview t1,t2,...] [--fps 30] [--workers 4]
// preview: сохраняет PNG кадров в build/preview/, иначе — build/video.mp4 (без звука)
const { chromium } = require('playwright');
const fs = require('fs'), path = require('path'), { spawn } = require('child_process');

const ep = path.resolve(process.argv[2]);
const arg = (k, d) => { const i = process.argv.indexOf(k); return i > 0 ? process.argv[i + 1] : d; };
const FPS = +arg('--fps', 30), WORKERS = +arg('--workers', 4), preview = arg('--preview', null);
const tl = JSON.parse(fs.readFileSync(path.join(ep, 'build/timeline.json'), 'utf8'));
const page_url = 'file://' + path.join(__dirname, 'render.html');

async function openPage(browser) {
  const page = await browser.newPage({ viewport: { width: 1080, height: 1920 } });
  page.on('pageerror', e => { console.error('PAGE ERROR', e.message); process.exit(1); });
  page.on('console', m => { if (m.type() === 'error') console.error('console:', m.text()); });
  await page.goto(page_url);
  const segs = await page.evaluate(t => window.setup(t), tl);
  return { page, segs };
}
async function grab(page, t) {
  const b64 = await page.evaluate(t => { window.render(t); return document.getElementById('c').toDataURL('image/jpeg', 0.96).slice(23); }, t);
  return Buffer.from(b64, 'base64');
}

(async () => {
  const browser = await chromium.launch({ args: ['--disable-gpu-vsync', '--force-color-profile=srgb', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });  // WebGL для 3D-сцен
  if (process.argv.includes('--cover')) {
    const { page } = await openPage(browser);
    await page.evaluate(() => window.renderCover());
    const b64 = await page.evaluate(() => document.getElementById('c').toDataURL('image/png').slice(22));
    fs.writeFileSync(path.join(ep, 'build/cover.png'), Buffer.from(b64, 'base64'));
    console.log('cover.png'); await browser.close(); return;
  }
  if (preview) {
    const { page, segs } = await openPage(browser);
    console.log(segs);
    const dir = path.join(ep, 'build', arg('--out', 'preview')); fs.mkdirSync(dir, { recursive: true });
    for (const ts of preview.split(',')) fs.writeFileSync(path.join(dir, `p_${(+ts).toFixed(2).padStart(6, '0')}.jpg`), await grab(page, +ts));
    await browser.close(); return;
  }
  const range = arg('--range', null);   // --range 53.1,56.5: перерендер куска в build/_range.mp4
  if (range) {
    const [ra, rb] = range.split(',').map(Number); const { page } = await openPage(browser);
    const out = path.join(ep, 'build/_range.mp4');
    const ff = spawn('ffmpeg', ['-y', '-v', 'error', '-f', 'image2pipe', '-framerate', String(FPS), '-c:v', 'mjpeg', '-i', '-', '-c:v', 'libx264', '-preset', 'medium', '-crf', '14', '-pix_fmt', 'yuv420p', out], { stdio: ['pipe', 'inherit', 'inherit'] });
    for (let f = Math.round(ra * FPS); f < Math.round(rb * FPS); f++) { const buf = await grab(page, f / FPS); if (!ff.stdin.write(buf)) await new Promise(r => ff.stdin.once('drain', r)); }
    ff.stdin.end(); await new Promise(r => ff.on('close', r)); await browser.close(); console.log('range', out); return;
  }
  const N = Math.ceil(tl.duration * FPS), per = Math.ceil(N / WORKERS);
  const parts = [];
  const t0 = Date.now();
  await Promise.all([...Array(WORKERS).keys()].map(async w => {
    const a = w * per, b = Math.min(N, a + per); if (a >= b) return;
    const out = path.join(ep, `build/_part${w}.mp4`); parts[w] = out;
    const { page } = await openPage(browser);
    const ff = spawn('ffmpeg', ['-y', '-v', 'error', '-f', 'image2pipe', '-framerate', String(FPS), '-c:v', 'mjpeg', '-i', '-',
      '-c:v', 'libx264', '-preset', 'medium', '-crf', '14', '-pix_fmt', 'yuv420p', out], { stdio: ['pipe', 'inherit', 'inherit'] });
    for (let f = a; f < b; f++) {
      const buf = await grab(page, f / FPS);
      if (!ff.stdin.write(buf)) await new Promise(r => ff.stdin.once('drain', r));
      if (w === 0 && f % 60 === 0) console.log(`  кадр ${f}/${b} (${((Date.now() - t0) / 1000).toFixed(0)}с)`);
    }
    ff.stdin.end(); await new Promise(r => ff.on('close', r));
  }));
  await browser.close();
  const list = path.join(ep, 'build/_parts.txt');
  fs.writeFileSync(list, parts.filter(Boolean).map(p => `file '${p}'`).join('\n'));
  await new Promise(r => spawn('ffmpeg', ['-y', '-v', 'error', '-f', 'concat', '-safe', '0', '-i', list, '-c', 'copy', path.join(ep, 'build/video.mp4')], { stdio: 'inherit' }).on('close', r));
  parts.filter(Boolean).forEach(p => fs.unlinkSync(p)); fs.unlinkSync(list);
  console.log(`готово: ${N} кадров за ${((Date.now() - t0) / 1000).toFixed(0)}с`);
})();

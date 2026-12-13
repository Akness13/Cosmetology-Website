import { chromium } from 'playwright';
import { execSync } from 'child_process';
import fs from 'fs';
const D = '/tmp/claude-0/s/640432883464/scratchpad/rx';
execSync(`npx esbuild drex.js --bundle --format=iife --global-name=RX --outfile=${D}/rx.js`, { cwd: '/home/user/Cosmetology-Website/tiktok-studio/pipeline/three3d' });
const poses = JSON.parse(process.argv[2] || '[{}]'); const win = JSON.parse(process.argv[3] || '[-7,-0.3,5.6,6.8]'); const out = process.argv[4] || `${D}/rex.png`;
const b = await chromium.launch(); const pg = await b.newPage();
await pg.setContent(`<body style="margin:0;background:#9db58a"><script>${fs.readFileSync(D + '/rx.js', 'utf8')}</script></body>`);
await pg.evaluate(([poses, win]) => {
  for (const p of poses) { const c = document.createElement('canvas'); const W = 900, H = Math.round(W * (win[3] - win[1]) / (win[2] - win[0])); c.width = W; c.height = H; c.style.cssText = 'display:block;border-bottom:2px solid #555'; document.body.appendChild(c); RX.rexCanvas(c.getContext('2d'), W, H, win, p); }
}, [poses, win]);
await pg.setViewportSize({ width: 900, height: 600 });
await pg.screenshot({ path: out, fullPage: true }); await b.close();

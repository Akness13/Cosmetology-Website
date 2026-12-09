const { chromium } = require('playwright'); const { spawn } = require('child_process');
(async () => { const b = await chromium.launch({args:['--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']});
 const p = await b.newPage({ viewport: { width: 1080, height: 1920 } });
 await p.goto('http://localhost:8765/scene.html'); await p.waitForFunction(() => window.__done);
 const ff = spawn('ffmpeg', ['-v','error','-y','-f','image2pipe','-framerate','30','-i','-','-c:v','libx264','-crf','18','-pix_fmt','yuv420p','clip.mp4']);
 const T0 = Date.now(), F = 90;
 for (let f = 0; f < F; f++) { await p.evaluate(t => window.renderAt(t), f / 30);
   const buf = await p.evaluate(() => document.querySelector('canvas').toDataURL('image/jpeg', 0.92));
   ff.stdin.write(Buffer.from(buf.split(',')[1], 'base64')); }
 ff.stdin.end(); await new Promise(r => ff.on('close', r));
 console.log('s/frame', ((Date.now() - T0) / F / 1000).toFixed(2)); await b.close(); })();

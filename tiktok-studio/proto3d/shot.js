const { chromium } = require('playwright');
(async () => { const b = await chromium.launch({args:['--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']});
 const p = await b.newPage({ viewport: { width: 1080, height: 1920 } });
 p.on('console', m => console.log('console:', m.text())); p.on('pageerror', e => console.log('err:', e.message));
 const t0=Date.now(); await p.goto('http://localhost:8765/scene.html?t='+(process.argv[3]||0)); await p.waitForFunction(() => window.__done, null, {timeout: 120000});
 console.log('render ms', await p.evaluate(()=>window.__ms), 'total', Date.now()-t0);
 await p.screenshot({ path: process.argv[2] || 'out.png' }); await b.close(); })();

// node render_avatar.js → avatar_<вариант>.png (1080×1080) + preview.png (как выглядит в круге)
const { chromium } = require('playwright'), path = require('path');
(async () => {
  const b = await chromium.launch(), p = await b.newPage({ viewport: { width: 1080, height: 1080 } });
  p.on('pageerror', e => { console.error(e.message); process.exit(1); });
  await p.goto('file://' + path.join(__dirname, 'avatar.html'));
  for (const v of ['keyhole', 'door', 'narrator']) {
    await p.evaluate(v => draw(v), v);
    await p.locator('#c').screenshot({ path: path.join(__dirname, `avatar_${v}.png`) });
    console.log('ok', v);
  }
  await b.close();
})();

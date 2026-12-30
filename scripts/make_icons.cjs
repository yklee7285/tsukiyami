// Makes the app icons from favicon.svg. Usage: node scripts/make_icons.cjs (needs Playwright with Chromium)
const { chromium } = require('playwright'), fs = require('fs'), path = require('path');
const root = path.join(__dirname, '..'), svg = fs.readFileSync(path.join(root, 'favicon.svg'), 'utf8'), square = svg.replace(/ rx="[\d.]+"/, '');
(async () => {
  const b = await chromium.launch();
  // Android cuts its own shape out of the maskable icon, so that one has square corners and a smaller mark.
  for (const [name, size, art] of [['icon-192', 192, svg], ['icon-512', 512, svg], ['maskable-512', 512, square]]) {
    const p = await b.newPage({ viewport: { width: size, height: size } });
    await p.setContent(`<style>body{margin:0}body{background:${art === square ? '#150b21' : 'none'}}svg{display:block;width:100vw}${art === square ? 'svg{transform:scale(.78)}' : ''}</style>${art}`);
    await p.screenshot({ path: path.join(root, 'icons', name + '.png'), omitBackground: true });
  }
  await b.close();
})();

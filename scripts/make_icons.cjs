// Makes the app icons from favicon.svg. Usage: node scripts/make_icons.cjs (needs Playwright with Chromium)
const { chromium } = require('playwright'), fs = require('fs'), path = require('path');
const root = path.join(__dirname, '..'), svg = fs.readFileSync(path.join(root, 'favicon.svg'), 'utf8'), square = svg.replace(/ rx="[\d.]+"/, '');
(async () => {
  const b = await chromium.launch();
  // Phones cut their own shape out of the maskable and Apple icons, so those have square corners.
  for (const [name, size, art] of [['icon-192', 192, svg], ['icon-512', 512, svg], ['maskable-512', 512, square], ['apple-touch-icon', 180, square]]) {
    const p = await b.newPage({ viewport: { width: size, height: size } });
    await p.setContent(`<style>body{margin:0}svg{display:block;width:100vw}</style>${art}`);
    await p.screenshot({ path: path.join(root, 'icons', name + '.png'), omitBackground: true });
  }
  await b.close();
})();

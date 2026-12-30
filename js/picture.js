// Draws a reading as one picture, on the person's own device.
import { moonPath } from './moon.js';

const W = 1080, EDGE = 64;
const load = (src) => new Promise((done) => { const i = new Image(); i.onload = () => done(i); i.onerror = () => done(null); i.src = src; });

// cards: [{ src, name, r, place }]. colors: { bg, ink, sub, ac, panel, lit, dark, rim }. Returns a PNG blob.
export async function drawReading({ title, under, angle, cards, colors }) {
  const n = cards.length, cols = n < 4 ? n : n === 4 ? 2 : n < 10 ? 3 : n < 13 ? 4 : n < 26 ? 5 : 8;
  const fonts = Promise.all(['400 50px Marcellus', '400 26px Figtree', '600 26px Figtree'].map((f) => document.fonts.load(f, title))).catch(() => {});
  const [pics] = await Promise.all([Promise.all(cards.map((c) => load(c.src))), fonts]);
  const canvas = document.createElement('canvas'), g = canvas.getContext('2d');
  const wrap = (text, font, width) => {
    g.font = font; const lines = [''];
    for (const word of text.split(/\s+/)) {
      const next = lines.at(-1) ? lines.at(-1) + ' ' + word : word;
      if (g.measureText(next).width <= width) { lines[lines.length - 1] = next; continue; }
      if (lines.at(-1)) lines.push('');
      for (const ch of word) { if (g.measureText(lines.at(-1) + ch).width > width) lines.push(''); lines[lines.length - 1] += ch; }
    }
    return lines;
  };
  const gap = cols > 4 ? 16 : 32, cell = (W - 2 * EDGE - gap * (cols - 1)) / cols, w = Math.min(cell, n === 1 ? 470 : n < 10 ? 290 : 220), size = cols > 5 ? 15 : cols > 3 ? 21 : 26;
  const head = wrap(title, '400 50px Marcellus, Georgia, serif', W - 2 * EDGE), sub = wrap(under, '400 27px Figtree, Arial, sans-serif', W - 2 * EDGE);
  const items = cards.map((c, i) => ({ ...c, pic: pics[i], h: pics[i] ? (w * pics[i].naturalHeight) / pics[i].naturalWidth : w * 1.75,
    top: wrap(c.place, `400 ${size}px Figtree, Arial, sans-serif`, cell), name: wrap(c.name + (c.r ? ', reversed' : ''), `600 ${size}px Figtree, Arial, sans-serif`, cell) }));
  const rows = []; for (let i = 0; i < n; i += cols) rows.push(items.slice(i, i + cols));
  const line = size * 1.35, tall = (row) => Math.max(...row.map((c) => c.h + 14 + (c.top.length + c.name.length) * line));
  let y = EDGE + head.length * 60 + sub.length * 38 + 44;
  const H = Math.max(W, Math.ceil(y + rows.reduce((s, r) => s + tall(r) + 40, 0) + 90));
  canvas.width = W; canvas.height = H;
  const print = (lines, font, color, x, top, step) => { g.font = font; g.fillStyle = color; lines.forEach((l, i) => g.fillText(l, x, top + i * step)); };
  g.fillStyle = colors.bg; g.fillRect(0, 0, W, H); g.textAlign = 'center'; g.textBaseline = 'top';
  print(head, '400 50px Marcellus, Georgia, serif', colors.ink, W / 2, EDGE, 60);
  print(sub, '400 27px Figtree, Arial, sans-serif', colors.sub, W / 2, EDGE + head.length * 60 + 10, 38);
  const spare = (H - 90 - y - rows.reduce((s, r) => s + tall(r) + 40, 0)) / 2; y += spare;
  for (const row of rows) {
    const deep = Math.max(...row.map((c) => c.h));
    row.forEach((c, i) => {
      const x = W / 2 + (i - (row.length - 1) / 2) * (cell + gap);
      g.save(); g.translate(x, y + deep - c.h / 2); if (c.r) g.rotate(Math.PI);
      g.beginPath(); g.roundRect(-w / 2, -c.h / 2, w, c.h, w / 24); g.clip();
      if (c.pic) g.drawImage(c.pic, -w / 2, -c.h / 2, w, c.h); else { g.fillStyle = colors.panel; g.fillRect(-w / 2, -c.h / 2, w, c.h); }
      g.restore();
      print(c.top, `400 ${size}px Figtree, Arial, sans-serif`, colors.sub, x, y + deep + 14, line);
      print(c.name, `600 ${size}px Figtree, Arial, sans-serif`, colors.ink, x, y + deep + 14 + c.top.length * line, line);
    });
    y += tall(row) + 40;
  }
  g.font = '400 32px Marcellus, Georgia, serif'; const mark = g.measureText('Tsukiyami').width;
  print(['Tsukiyami'], g.font, colors.ink, W / 2 + 22, H - 74, 0);
  g.translate(W / 2 - mark / 2 - 8, H - 58); g.scale(15, 15);
  g.fillStyle = colors.dark; g.beginPath(); g.arc(0, 0, 1, 0, 7); g.fill(); g.fillStyle = colors.lit; g.fill(new Path2D(moonPath(angle)));
  g.strokeStyle = colors.rim; g.lineWidth = 0.1; g.beginPath(); g.arc(0, 0, 1, 0, 7); g.stroke();
  return new Promise((done, fail) => canvas.toBlob((b) => (b ? done(b) : fail(new Error('No picture'))), 'image/png'));
}

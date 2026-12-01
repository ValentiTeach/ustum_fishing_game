// Збирає вебшрифт «Устим Піксель» із гліфів js/font.js → css/pixfont.css (вбудований base64).
// Потрібен opentype.js (лише для збирання):  npm i opentype.js@1.3.4  і  NODE_PATH=<теки з node_modules>
// Запуск:  node tools/build-font.js
'use strict';
const fs = require('fs');
const path = require('path');
const opentype = require('opentype.js');
const font = require('../js/font.js');

const PX = 100; // одиниць на піксель
const UPM = font.LINE * PX; // 1100: розмір шрифту = 11 «пікселям» сітки
const ASC = font.ASC * PX;
const glyphs = [new opentype.Glyph({ name: '.notdef', unicode: 0, advanceWidth: 4 * PX, path: new opentype.Path() })];
glyphs.push(new opentype.Glyph({ name: 'space', unicode: 32, advanceWidth: 3 * PX, path: new opentype.Path() }));
glyphs.push(new opentype.Glyph({ name: 'nbsp', unicode: 160, advanceWidth: 3 * PX, path: new opentype.Path() }));

for (const ch of font.chars()) {
  const g = font.glyph(ch);
  const p = new opentype.Path();
  // зливаємо пікселі в горизонтальні відрізки, щоб не було швів
  const rows = {};
  for (const [x, y] of g.px) (rows[y] = rows[y] || []).push(x);
  for (const y in rows) {
    const xs = rows[y].sort((a, b) => a - b);
    let s = xs[0], prev = xs[0];
    const flush = (a, b) => {
      const x0 = a * PX, x1 = (b + 1) * PX, top = ASC - +y * PX, bot = top - PX;
      p.moveTo(x0, top); p.lineTo(x0, bot); p.lineTo(x1, bot); p.lineTo(x1, top); p.close();
    };
    for (let i = 1; i < xs.length; i++) { if (xs[i] !== prev + 1) { flush(s, prev); s = xs[i]; } prev = xs[i]; }
    flush(s, prev);
  }
  glyphs.push(new opentype.Glyph({ name: 'u' + ch.codePointAt(0).toString(16), unicode: ch.codePointAt(0), advanceWidth: (g.w + 1) * PX, path: p }));
}
const f = new opentype.Font({ familyName: 'UstymPix', styleName: 'Regular', unitsPerEm: UPM, ascender: ASC, descender: -(UPM - ASC), glyphs });
const buf = Buffer.from(f.toArrayBuffer());
const css = `/* Згенеровано tools/build-font.js з js/font.js — не редагувати вручну */
@font-face { font-family: "UstymPix"; src: url(data:font/otf;base64,${buf.toString('base64')}) format("opentype"); font-display: block; }
`;
fs.writeFileSync(path.join(__dirname, '..', 'css', 'pixfont.css'), css);
console.log('OK css/pixfont.css', glyphs.length, 'гліфів,', (buf.length / 1024).toFixed(1), 'КБ');

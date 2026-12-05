// Збирає статичну гру в public/ для Vercel та іншого статичного хостингу: node tools/public.js
const fs = require('fs');
const path = require('path');
const root = path.join(__dirname, '..');
const out = path.join(root, 'public');
const items = ['index.html', 'manifest.webmanifest', 'css', 'js', 'icons', 'dist'];
fs.rmSync(out, { recursive: true, force: true });
fs.mkdirSync(out, { recursive: true });
for (const it of items) {
  const src = path.join(root, it);
  if (!fs.existsSync(src)) { console.error('Немає ' + it); process.exit(1); }
  fs.cpSync(src, path.join(out, it), { recursive: true });
}
console.log('OK', out, items.join(', '));

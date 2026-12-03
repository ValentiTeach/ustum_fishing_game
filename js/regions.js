/*
 * Регіони світу: пейзажі нових локацій і «актори» — живі деталі сцени.
 *   Україна: Карпати (Черемош), Дельта Дунаю (Вилкове) + українські деталі в старих локаціях;
 *   Європа: Норвезький фіорд (Лофотени, північне сяйво);
 *   Африка: Ніл (озеро Насер, давній храм, фелюги, крокодили);
 *   Азія: Меконг (хатки на палях, пагода, човен з довгим хвостом);
 *   Австралія: Відкритий океан (риболовля з човна, кити, летючі риби);
 *   Північна Америка: Аляска (ведмідь ловить лосося, білоголовий орлан);
 *   Південна Америка: Амазонка (джунглі, тукани, рожеві дельфіни, гігантське латаття, очі каймана вночі).
 * Усе малюється процедурно, піксель за пікселем, без жодної картинки.
 */
(function () {
  'use strict';
  const G = window.G, U = G.U, W = G.W, H = G.H;
  const world = G.world, TH = world.THEMES, K = world.kit;
  const { tree, pine, palm, reed, rect, px, disc } = K;
  // пагорби для нових країв: частота за замовчуванням (раніше її пропускали — і пагорби не малювались)
  const hills = (g, seed, baseY, amp, col, toY, top) => K.hills(g, seed, baseY, amp, 0.02, col, toY, top);

  /* ================= інструменти пейзажу ================= */
  // гори: baseY — підніжжя, amp — висота вершин; ampK(x) — де гори вищі (стіни фіорду);
  // снігові шапки вище snowLine з м'яким дизерингом на межі
  function mountains(g, seed, baseY, amp, col, o = {}) {
    const fr = o.freq || 0.016, toY = o.toY || baseY;
    const hAt = (x) => {
      const n = U.fbm(x * fr, seed, 2);
      const ridge = 1 - Math.abs(U.fbm(x * fr * 0.55, seed + 7, 2) * 2 - 1);
      const f = U.clamp(n * 0.5 + ridge * 0.6, 0, 1);
      return Math.round(baseY - amp * (o.ampK ? o.ampK(x) : 1) * (0.3 + 0.7 * f));
    };
    for (let x = o.x0 || 0; x < (o.x1 || W); x++) {
      const h = Math.max(2, hAt(x));
      const sunny = hAt(x + 3) >= hAt(x - 3); // освітлений лівий схил, тінь — на правому
      rect(g, x, h, 1, toY - h, col);
      if (o.shade && !sunny) rect(g, x, h, 1, toY - h, o.shade);
      if (o.snow && h < o.snowLine) {
        const depth = Math.min(14, (o.snowLine - h) * 0.6) + U.fbm(x * 0.15, seed + 3, 2) * 4;
        for (let y = h; y < h + depth + 3; y++) {
          const k = (y - h) / (depth + 3);
          if (k < 0.75 || U.bayer(x, y) > (k - 0.75) * 4) px(g, x, y, sunny ? o.snow : o.snowShade || o.snow);
        }
      }
    }
  }
  const spruce = { trunk: '#3a2a1e', dark: '#1e3a2c', mid: '#2a4a38' };
  const spruceFar = { trunk: '#2a3a3a', dark: '#2e4a4a', mid: '#3a5a58' };
  function flagUA(g, x, y, h) {
    rect(g, x, y, 1, h, '#8a8a8a');
    rect(g, x + 1, y, 7, 2, '#3a6fd8');
    rect(g, x + 1, y + 2, 7, 2, '#ffd23f');
  }
  function stork(g, x, y) { // лелека на гнізді
    rect(g, x - 5, y + 2, 11, 3, '#6a4a2a'); for (let i = -5; i <= 5; i += 2) px(g, x + i, y + 1, '#8a643a');
    rect(g, x - 2, y - 3, 5, 4, '#f4f4f0'); rect(g, x - 3, y - 1, 2, 2, '#1a1a1a'); px(g, x + 2, y - 1, '#1a1a1a');
    rect(g, x + 2, y - 7, 1, 4, '#f4f4f0'); rect(g, x + 2, y - 8, 2, 2, '#f4f4f0'); rect(g, x + 4, y - 7, 3, 1, '#e8483b');
  }
  function sunflower(g, x, base, h) {
    rect(g, x, base - h, 1, h, '#4a8a3a'); px(g, x - 1, base - Math.round(h * 0.5), '#5aa84a'); px(g, x + 1, base - Math.round(h * 0.65), '#5aa84a');
    const y = base - h - 2;
    for (const [dx, dy] of [[-2, 0], [2, 0], [0, -2], [0, 2], [-1, -1], [1, -1], [-1, 1], [1, 1]]) px(g, x + dx, y + dy, '#ffd23f');
    px(g, x, y, '#6a4a1a'); px(g, x - 1, y, '#5a3a12'); px(g, x + 1, y, '#5a3a12');
  }
  function hata(g, x, base) { // біла хата-мазанка під стріхою
    rect(g, x, base - 11, 24, 11, '#f4f2ea'); rect(g, x, base - 1, 24, 1, '#c8c0a8');
    rect(g, x + 4, base - 8, 4, 4, '#3a6fd8'); rect(g, x + 5, base - 7, 2, 2, '#ffd86a');
    rect(g, x + 16, base - 8, 4, 4, '#3a6fd8'); rect(g, x + 17, base - 7, 2, 2, '#ffd86a');
    rect(g, x + 10, base - 9, 4, 8, '#8a5a2a');
    for (let i = 0; i < 8; i++) rect(g, x - 3 + i, base - 12 - i, 30 - i * 2, 1, i % 2 ? '#c8a050' : '#b08a3a');
    rect(g, x - 3, base - 12, 30, 1, '#9a7a2a');
    rect(g, x + 18, base - 21, 3, 5, '#d8d0c0');
  }
  function tyn(g, x0, x1, base) { // тин — плетений тин з глечиками
    for (let x = x0; x <= x1; x += 3) rect(g, x, base - 8, 1, 8, '#6a4a2a');
    for (let y = base - 7; y < base - 1; y += 2) for (let x = x0; x <= x1; x++) if ((x + y) % 3) px(g, x, y, '#8a643a');
    disc(g, x0 + 4, base - 10, 1.6, '#c86a3a'); disc(g, x0 + 10, base - 10, 1.6, '#a8502a'); px(g, x0 + 4, base - 12, '#c86a3a');
  }
  function windmill(g, x, base) { // вітряк
    for (let i = 0; i < 14; i++) rect(g, x - 4 + Math.round(i * 0.15), base - i, 9 - Math.round(i * 0.3), 1, i % 3 ? '#7a5a3a' : '#5a3e26');
    for (let i = 0; i < 5; i++) rect(g, x - 3 + Math.round(i * 0.5), base - 14 - i, 7 - i, 1, '#4a3420');
    const cx = x + 1, cy = base - 15;
    for (let k = -9; k <= 9; k++) { px(g, cx + k, cy + k, '#5a3e26'); px(g, cx + k, cy - k, '#5a3e26'); }
    for (let k = 3; k <= 9; k += 2) { px(g, cx + k + 1, cy + k, '#d8c8a8'); px(g, cx - k - 1, cy - k, '#d8c8a8'); px(g, cx + k, cy - k - 1, '#d8c8a8'); px(g, cx - k, cy + k + 1, '#d8c8a8'); }
  }
  function goldChurch(g, x, base) { // біла церква із золотими банями
    rect(g, x - 9, base - 16, 19, 16, '#f2eee4'); rect(g, x - 9, base - 1, 19, 1, '#c8c0b0');
    for (const wx of [x - 6, x + 4]) rect(g, wx, base - 12, 2, 4, '#5a6a8a');
    rect(g, x - 1, base - 8, 3, 8, '#8a5a2a');
    rect(g, x - 3, base - 26, 7, 10, '#f2eee4');
    const dome = (cx, cy, r) => { disc(g, cx, cy, r, '#e8b830'); px(g, cx - 1, cy - 1, '#fff0a0'); rect(g, cx, cy - r - 3, 1, 3, '#e8b830'); px(g, cx - 1, cy - r - 2, '#e8b830'); px(g, cx + 1, cy - r - 2, '#e8b830'); };
    dome(x, base - 28, 3); dome(x - 7, base - 18, 2); dome(x + 7, base - 18, 2);
  }
  function hutsulChurch(g, x, base) { // дерев'яна гуцульська церква з ярусними дахами
    const wood = '#7a4a2a', dark = '#4a2c18', roof = '#3a2a22';
    rect(g, x - 8, base - 10, 17, 10, wood);
    for (let i = 0; i < 17; i += 2) rect(g, x - 8 + i, base - 10, 1, 10, dark);
    let y = base - 10;
    for (const w2 of [11, 8, 5]) {
      for (let k = 0; k < 4; k++) rect(g, x - w2 + k, y - k, (w2 - k) * 2 + 1, 1, k % 2 ? roof : '#2a1e18');
      y -= 4;
      rect(g, x - Math.max(1, w2 - 5), y - 2, Math.max(1, w2 - 5) * 2 + 1, 2, wood);
      y -= 2;
    }
    disc(g, x, y - 1, 1.6, '#2a1e18');
    rect(g, x, y - 7, 1, 5, '#d8b040'); rect(g, x - 1, y - 6, 3, 1, '#d8b040');
    rect(g, x - 1, base - 6, 3, 6, '#2a1a10');
  }
  function haystack(g, x, base) { // оборіг: копиця сіна навколо жердини
    rect(g, x, base - 16, 1, 16, '#5a3e26');
    for (let i = 0; i < 9; i++) rect(g, x - 5 + Math.round(i * 0.45), base - i - 1, 11 - Math.round(i * 0.9), 1, i % 2 ? '#c8a848' : '#b09038');
  }
  function stiltHouse(g, x, base, roofC) { // хатка на палях
    for (const px2 of [x + 1, x + 9, x + 17]) rect(g, px2, base - 10, 1, 12, '#5a3e26');
    rect(g, x - 1, base - 11, 21, 2, '#8a643a');
    rect(g, x + 1, base - 18, 17, 7, '#a07a48'); rect(g, x + 7, base - 16, 4, 5, '#3a2818'); rect(g, x + 13, base - 16, 3, 3, '#3a2818');
    for (let i = 0; i < 7; i++) rect(g, x - 2 + i, base - 19 - i, 24 - i * 2, 1, i % 2 ? roofC : U.shade(roofC, -0.15));
  }
  function boatSide(g, x, y, len, col) {
    for (let i = 0; i < len; i++) { const d = i < 3 ? 3 - i : i > len - 4 ? i - len + 4 : 0; rect(g, x + i, y + d, 1, 3 - Math.min(2, d), i % 4 ? col : U.shade(col, -0.2)); }
    rect(g, x + 2, y, len - 4, 1, U.shade(col, 0.2));
  }

  /* ================= актори ================= */
  // ширяючий хижий птах (беркут, орлан, білоголовий орлан)
  function eagle(cx, cy, r, o = {}) {
    const a = { layer: 'bg', ang: Math.random() * 6, x: cx, y: cy };
    a.update = (sc, dt) => { a.ang += dt * 0.25; a.x = cx + Math.cos(a.ang) * r; a.y = cy + Math.sin(a.ang * 2) * 5; };
    a.draw = (g, sc, t) => {
      const x = Math.round(a.x), y = Math.round(a.y), f = Math.sin(t * 2) > 0.85 ? 1 : 0, c = o.body || '#4a3220';
      rect(g, x - 1, y, 3, 2, c);
      for (let k = 1; k <= 5; k++) { px(g, x - 1 - k, y - (k > 3 ? 1 : 0) - f, c); px(g, x + 1 + k, y - (k > 3 ? 1 : 0) - f, c); }
      px(g, x - 6, y - 2 - f, c); px(g, x + 6, y - 2 - f, c);
      px(g, x + (Math.cos(a.ang) > 0 ? -2 : 2), y, o.head || '#6a4a2a');
      if (o.head) px(g, x + (Math.cos(a.ang) > 0 ? -2 : 2), y - 1, o.head);
    };
    return a;
  }
  // дим із димаря
  function smoke(x, y) {
    const parts = [];
    return {
      layer: 'bg',
      update(sc, dt, t, env) {
        if (Math.random() < dt * 4) parts.push({ x, y, life: 1.6 });
        for (let i = parts.length - 1; i >= 0; i--) { const p = parts[i]; p.life -= dt * 0.5; p.y -= dt * 6; p.x += (env.wind * 10 + 1.5) * dt; if (p.life <= 0) parts.splice(i, 1); }
      },
      draw(g) { for (const p of parts) { g.globalAlpha = Math.min(0.6, p.life); rect(g, p.x, p.y, p.life < 1 ? 3 : 2, p.life < 1 ? 3 : 2, '#d8dce4'); } g.globalAlpha = 1; }
    };
  }
  // човен, що пливе далекою водою (фелюга, рибальський, довгохвостий)
  function sailer(kind, y0, speed) {
    const a = { layer: 'bg', x: Math.random() * W, v: speed, spray: [] };
    a.update = (sc, dt, t, env) => {
      a.x += (a.v + env.wind * (kind === 'felucca' ? 4 : 1)) * dt;
      if (a.x > W + 40) a.x = -40; if (a.x < -44) a.x = W + 30;
      if (kind === 'longtail' && Math.random() < dt * 30) a.spray.push({ x: a.x - 2, y: sc.L.waterY - 1, vx: -U.rand(8, 20), vy: -U.rand(4, 12), life: 0.5 });
      for (let i = a.spray.length - 1; i >= 0; i--) { const s = a.spray[i]; s.life -= dt; s.x += s.vx * dt; s.y += s.vy * dt; s.vy += 40 * dt; if (s.life <= 0) a.spray.splice(i, 1); }
    };
    a.draw = (g, sc, t, env) => {
      const x = Math.round(a.x), y = sc.L.waterY - 2 + Math.round(Math.sin(t * 1.4) * (env.W.waves ? 1.4 : 0.8)) + (y0 || 0);
      if (kind === 'felucca') {
        boatSide(g, x, y, 16, '#6a4428');
        rect(g, x + 7, y - 20, 1, 20, '#4a3020');
        for (let i = 0; i < 20; i++) rect(g, x + 7 - Math.round(i * 0.55), y - 21 + i, Math.max(1, Math.round(i * 0.75)), 1, i % 5 ? '#f4f0e4' : '#e0d8c8');
        for (let i = 0; i < 12; i++) px(g, x + 8 - i, y - 21 + Math.round(i * 1.5), '#6a4428');
      } else if (kind === 'longtail') {
        boatSide(g, x, y, 22, '#8a3a2a');
        rect(g, x + 4, y - 1, 14, 1, '#d8b040');
        rect(g, x + 1, y - 3, 3, 2, '#3a3a3a'); for (let i = 0; i < 7; i++) px(g, x + 1 - i, y + Math.round(i * 0.3), '#5a5a5a');
        rect(g, x + 2, y - 7, 2, 4, '#e8b890'); rect(g, x + 1, y - 8, 4, 1, '#3a6fd8');
        g.fillStyle = '#ffffff'; for (const s of a.spray) { g.globalAlpha = s.life * 2; g.fillRect(Math.round(s.x), Math.round(s.y), 1, 1); } g.globalAlpha = 1;
      } else if (kind === 'fisher') {
        boatSide(g, x, y, 18, '#3a6a9a');
        rect(g, x + 4, y - 6, 7, 6, '#f2f2ea'); rect(g, x + 5, y - 5, 2, 2, '#5a8ab0'); rect(g, x + 8, y - 5, 2, 2, '#5a8ab0'); rect(g, x + 3, y - 7, 9, 1, '#c8483a');
        rect(g, x + 13, y - 12, 1, 12, '#4a4a4a'); for (let i = 0; i < 8; i++) px(g, x + 13 + i, y - 12 + Math.round(i * 1.2), '#8a8a8a');
      } else { // вітрильник
        boatSide(g, x, y, 14, '#f2f2ea');
        rect(g, x + 6, y - 16, 1, 16, '#5a5a5a');
        for (let i = 0; i < 14; i++) rect(g, x + 7, y - 15 + i, Math.round(i * 0.5) + 1, 1, '#ffffff');
        for (let i = 0; i < 10; i++) rect(g, x + 6 - Math.round(i * 0.4), y - 12 + i, Math.round(i * 0.4) + 1, 1, '#e8eef2');
      }
    };
    return a;
  }
  // пелікани: зграя в небі й кілька на воді
  function pelicans(sc) {
    const L = sc.L, fly = [], swim = [];
    for (let i = 0; i < 4; i++) fly.push({ dx: -i * 9, dy: i * 3 });
    for (let i = 0; i < 2; i++) swim.push({ x: 170 + i * 60, dir: i ? -1 : 1, v: 2 + i, p: i * 2 });
    const a = { layers: ['bg', 'surface'], fx: -60, fy: 30 };
    a.update = (sc2, dt) => {
      a.fx += 9 * dt; if (a.fx > W + 60) { a.fx = -60; a.fy = 18 + Math.random() * 30; }
      for (const s of swim) { s.x += s.dir * s.v * dt; if (s.x < L.anchorX + 40 || s.x > W - 12) s.dir = -s.dir; }
    };
    a.draw = (g, sc2, t, env, layer) => {
      if (layer === 'bg') {
        for (const b of fly) {
          const x = Math.round(a.fx + b.dx), y = Math.round(a.fy + b.dy), f = Math.sin(t * 3 + b.dx) > 0 ? 1 : 0;
          rect(g, x - 2, y, 6, 2, '#f4ece8'); px(g, x + 4, y, '#f4ece8'); rect(g, x + 5, y, 3, 1, '#e8b040');
          for (let k = 1; k <= 5; k++) { px(g, x - k + 1, y - 1 - (k > 2 ? f : 0), k > 4 ? '#2a2a2a' : '#f0e4e0'); px(g, x + k, y - 1 - (k > 2 ? f : 0), k > 4 ? '#2a2a2a' : '#f0e4e0'); }
        }
      } else {
        for (const s of swim) {
          const sx = Math.round(s.x), sy = world.surfY(sc2, sx, t, env) - 3, f = s.dir;
          rect(g, sx - 4, sy, 9, 3, '#f8eeea'); rect(g, sx - 3, sy + 2, 7, 1, '#e0d0cc');
          rect(g, sx + 3 * f, sy - 4, 2, 4, '#f8eeea'); px(g, sx + 3 * f + (f > 0 ? 1 : 0), sy - 5, '#f8eeea');
          for (let k = 1; k <= 5; k++) px(g, sx + 3 * f + (f > 0 ? 1 : 0) + k * f, sy - 4 + (k > 3 ? 1 : 0), k > 3 ? '#e89030' : '#f0b040');
          px(g, sx + 3 * f + (f > 0 ? 2 : -1), sy - 4, '#1a1a1a');
        }
      }
    };
    return a;
  }
  // крокодил: пливе біля поверхні, іноді пірнає
  function crocodile(x0) {
    const a = { layer: 'surface', x: x0, dir: -1, t: 0, under: 0 };
    a.update = (sc, dt) => {
      a.t += dt;
      if (a.under > 0) { a.under -= dt; if (a.under <= 0) { a.x = U.rand(sc.L.anchorX + 60, W - 30); G.fx.ripple(a.x, sc.L.waterY); } return; }
      a.x += a.dir * 3 * dt;
      if (a.x < sc.L.anchorX + 50 || a.x > W - 20) a.dir = -a.dir;
      if (Math.random() < dt * 0.04) { a.under = U.rand(8, 16); G.fx.ripple(a.x, sc.L.waterY); }
    };
    a.draw = (g, sc, t, env) => {
      if (a.under > 0) return;
      const x = Math.round(a.x), y = world.surfY(sc, x, t, env), f = a.dir;
      for (let i = -10; i <= 8; i++) if (i % 3 === 0) px(g, x + i * f, y - 1, '#3a4a2a');
      rect(g, x - 10, y, 21, 1, '#4a5a32');
      rect(g, x + 9 * f - (f < 0 ? 1 : 0), y - 1, 2, 1, '#4a5a32');
      px(g, x + 9 * f, y - 2, '#e8d040'); px(g, x + 13 * f, y - 1, '#2a3420'); rect(g, x + 10 * f - (f < 0 ? 3 : 0), y, 4, 1, '#4a5a32');
    };
    return a;
  }
  // ведмідь-грізлі на перекаті: чекає лосося, що вистрибує йому просто в пащу
  function bear(x, sc) {
    const L = sc.L, a = { layer: 'bg', x, jump: null, t: 4, eat: 0, ok: 0 };
    a.update = (sc2, dt) => {
      a.t -= dt; if (a.eat > 0) a.eat -= dt;
      if (!a.jump && a.t <= 0) { a.jump = { k: 0, catchIt: Math.random() < 0.45 }; a.t = U.rand(5, 10); G.fx.splash(x + 26, L.waterY, 4); }
      if (a.jump) { a.jump.k += dt / 0.9; if (a.jump.k >= 1) { if (a.jump.catchIt) { a.eat = 2.2; a.ok++; } else G.fx.splash(x + 2, L.waterY, 5); a.jump = null; } }
    };
    a.draw = (g, sc2, t) => {
      const y = L.waterY + 1, bx = Math.round(x), lean = a.jump && a.jump.k > 0.5 ? 1 : 0;
      const c = '#6a4a2e', d = '#4a3220', l = '#8a6a44';
      rect(g, bx - 6, y - 10, 13, 8, c); rect(g, bx - 6, y - 3, 3, 3, d); rect(g, bx + 4, y - 3, 3, 3, d);
      rect(g, bx - 5, y - 11, 6, 2, l); rect(g, bx - 4, y - 12, 4, 1, c);
      const hx = bx + 6 + lean, hy = y - 13 + lean;
      rect(g, hx, hy, 6, 5, c); px(g, hx, hy - 1, d); px(g, hx + 3, hy - 1, d); rect(g, hx + 5, hy + 2, 2, 2, l); px(g, hx + 6, hy + 2, '#1a1a1a'); px(g, hx + 3, hy + 1, '#1a1a1a');
      if (a.eat > 0) { rect(g, hx + 4, hy + 4, 5, 2, '#d84a3a'); px(g, hx + 9, hy + 4, '#3a6a3a'); }
      if (a.jump) {
        const k = a.jump.k, fx = bx + 26 - 20 * k, fy = L.waterY - Math.sin(k * Math.PI) * 16;
        rect(g, Math.round(fx) - 3, Math.round(fy), 6, 2, '#d84a3a'); px(g, Math.round(fx) - 4, Math.round(fy) - 1, '#d84a3a'); px(g, Math.round(fx) - 4, Math.round(fy) + 2, '#d84a3a'); px(g, Math.round(fx) + 2, Math.round(fy), '#3a6a3a');
      }
    };
    return a;
  }
  // кит: фонтан і хвіст на обрії
  function whale() {
    const a = { layer: 'bg', t: 6, x: 240, k: -1, spout: [] };
    a.update = (sc, dt) => {
      a.t -= dt;
      if (a.k < 0 && a.t <= 0) { a.k = 0; a.x = U.rand(170, 290); a.t = U.rand(18, 30); }
      if (a.k >= 0) {
        a.k += dt / 6;
        if (a.k < 0.35 && Math.random() < dt * 40) a.spout.push({ x: a.x + U.rand(-1, 1), y: sc.L.waterY - 3, vy: -U.rand(14, 22), vx: U.rand(-3, 3), life: 0.9 });
        if (a.k >= 1) a.k = -1;
      }
      for (let i = a.spout.length - 1; i >= 0; i--) { const s = a.spout[i]; s.life -= dt; s.y += s.vy * dt; s.vy += 18 * dt; s.x += s.vx * dt; if (s.life <= 0) a.spout.splice(i, 1); }
    };
    a.draw = (g, sc) => {
      const y = sc.L.waterY - 1, k = a.k;
      if (k >= 0 && k < 0.6) { const h = Math.round(Math.sin((k / 0.6) * Math.PI) * 3); rect(g, Math.round(a.x) - 6, y - h, 13, h + 1, '#2a3a4a'); }
      if (k >= 0.6 && k < 0.95) {
        const h = Math.round(Math.sin(((k - 0.6) / 0.35) * Math.PI) * 9), x = Math.round(a.x) + 8;
        rect(g, x, y - h, 1, h, '#2a3a4a'); rect(g, x - 3, y - h - 2, 3, 2, '#2a3a4a'); rect(g, x + 1, y - h - 2, 3, 2, '#2a3a4a');
      }
      g.fillStyle = '#ffffff'; for (const s of a.spout) { g.globalAlpha = Math.min(1, s.life * 1.5); g.fillRect(Math.round(s.x), Math.round(s.y), 1, 1); } g.globalAlpha = 1;
    };
    return a;
  }
  // летючі риби планерують над хвилями
  function flyingFish() {
    const a = { layer: 'front', list: [], t: 3 };
    a.update = (sc, dt) => {
      a.t -= dt;
      if (a.t <= 0) { a.t = U.rand(4, 9); const n = U.randi(1, 3), x = U.rand(160, 260), dir = U.chance(0.5) ? 1 : -1; for (let i = 0; i < n; i++) a.list.push({ x: x + i * 6, k: -i * 0.08, dir, len: U.rand(50, 90), h: U.rand(4, 8) }); G.fx.splash(x, sc.L.waterY, 4); }
      for (let i = a.list.length - 1; i >= 0; i--) { const f = a.list[i]; f.k += dt / 1.4; if (f.k >= 1) { G.fx.splash(f.x + f.dir * f.len, sc.L.waterY, 3); a.list.splice(i, 1); } }
    };
    a.draw = (g, sc, t) => {
      for (const f of a.list) {
        if (f.k < 0) continue;
        const x = Math.round(f.x + f.dir * f.len * f.k), y = Math.round(sc.L.waterY - 2 - Math.sin(f.k * Math.PI) * f.h);
        rect(g, x - 2, y, 5, 1, '#3a6ab0'); px(g, x + 2 * f.dir, y, '#c8d8e8');
        px(g, x, y - 1, '#9ac0e8'); px(g, x - f.dir, y - 1, '#9ac0e8'); px(g, x - f.dir, y - 2, '#c8e0f8');
      }
    };
    return a;
  }
  // яскраві птахи тропіків (тукани, ара)
  function parrots(n, cols) {
    const a = { layer: 'front', list: [] };
    for (let i = 0; i < n; i++) a.list.push({ x: Math.random() * W, y: 14 + Math.random() * 40, v: (Math.random() < 0.5 ? -1 : 1) * U.rand(14, 22), ph: Math.random() * 6, c: cols[i % cols.length] });
    a.update = (sc, dt) => { for (const b of a.list) { b.x += b.v * dt; b.ph += dt * 9; if (b.x > W + 12) b.x = -12; if (b.x < -12) b.x = W + 12; } };
    a.draw = (g) => {
      for (const b of a.list) {
        const x = Math.round(b.x), y = Math.round(b.y + Math.sin(b.ph * 0.3) * 2), f = Math.sin(b.ph) > 0 ? 1 : -1, d = b.v > 0 ? 1 : -1;
        rect(g, x - 2, y, 5, 2, b.c[0]); px(g, x - 3 * d, y + 1, b.c[1]); px(g, x - 4 * d, y + 2, b.c[1]);
        px(g, x + 3 * d, y, b.c[2]); px(g, x + 4 * d, y, b.c[2]);
        px(g, x - 1, y - f, b.c[1]); px(g, x, y - 2 * f, b.c[1]); px(g, x + 1, y - f, b.c[0]);
      }
    };
    return a;
  }
  // дельфін, що виринає (рожевий амазонський або сірий морський)
  function dolphin(col, belly, every) {
    const a = { layer: 'bg', t: every * 0.5, j: null };
    a.update = (sc, dt) => {
      a.t -= dt;
      if (!a.j && a.t <= 0) { a.j = { x: U.rand(sc.L.anchorX + 50, W - 40), dir: U.chance(0.5) ? 1 : -1, k: 0 }; a.t = U.rand(every, every * 2); G.fx.splash(a.j.x, sc.L.waterY, 4); }
      if (a.j) { a.j.k += dt / 1.4; if (a.j.k >= 1) { G.fx.ripple(a.j.x + a.j.dir * 18, sc.L.waterY); a.j = null; } }
    };
    a.draw = (g, sc) => {
      if (!a.j) return;
      const j = a.j, x = Math.round(j.x + j.dir * 18 * j.k), y = Math.round(sc.L.waterY - 1 - Math.sin(j.k * Math.PI) * 4);
      rect(g, x - 5, y, 11, 2, col); rect(g, x - 4, y + 2, 9, 1, belly); px(g, x + 6 * j.dir, y + 1, col); px(g, x + 7 * j.dir, y + 1, belly);
      px(g, x, y - 1, U.shade(col, -0.2)); px(g, x - 1, y - 1, U.shade(col, -0.2)); px(g, x - 6 * j.dir, y - 1, col);
    };
    return a;
  }
  // плавець косатки на обрії
  function orcaFin() {
    const a = { layer: 'bg', t: 10, x: -20, on: false };
    a.update = (sc, dt) => { a.t -= dt; if (!a.on && a.t <= 0) { a.on = true; a.x = W + 10; } if (a.on) { a.x -= 14 * dt; if (a.x < 130) { a.on = false; a.t = U.rand(25, 45); } } };
    a.draw = (g, sc, t) => {
      if (!a.on) return;
      const x = Math.round(a.x), y = sc.L.waterY - 1, up = Math.sin(t * 1.5) > -0.4;
      if (!up) return;
      for (let i = 0; i < 8; i++) rect(g, x + Math.round(i * 0.25), y - i, Math.max(1, 4 - Math.round(i * 0.4)), 1, '#1a1a22');
      rect(g, x - 4, y, 12, 1, '#1a1a22'); px(g, x + 9, y, '#f0f0f0');
    };
    return a;
  }
  // тюлень визирає з води
  function seal() {
    const a = { layer: 'surface', t: 5, x: 200, up: 0 };
    a.update = (sc, dt) => { a.t -= dt; if (a.up > 0) { a.up -= dt; if (a.up <= 0) G.fx.ripple(a.x, sc.L.waterY); } else if (a.t <= 0) { a.x = U.rand(sc.L.anchorX + 40, W - 20); a.up = U.rand(3, 6); a.t = U.rand(12, 22); G.fx.ripple(a.x, sc.L.waterY); } };
    a.draw = (g, sc, t, env) => {
      if (a.up <= 0) return;
      const x = Math.round(a.x), y = world.surfY(sc, x, t, env) - 4;
      rect(g, x - 2, y, 5, 4, '#6a6a72'); rect(g, x - 1, y - 1, 3, 1, '#7a7a84'); px(g, x - 1, y + 1, '#1a1a1a'); px(g, x + 1, y + 1, '#1a1a1a'); px(g, x, y + 2, '#3a3a3a');
    };
    return a;
  }
  // перекати гірської річки: піна навколо каменів
  function rapids(xs) {
    return {
      layer: 'surface',
      draw(g, sc, t) {
        for (const x0 of xs) {
          const y = sc.L.waterY - 1;
          for (let i = -8; i <= 10; i++) if (((i * 7 + Math.floor(t * 12)) % 5) < 2) px(g, x0 + i, y + ((i + Math.floor(t * 8)) % 3 === 0 ? -1 : 0), '#ffffff');
          rect(g, x0 - 3, y - 2, 6, 3, '#8a8a84'); rect(g, x0 - 2, y - 3, 4, 1, '#a8a8a0'); px(g, x0 - 2, y - 2, '#c8c8c0');
        }
      }
    };
  }
  // гігантське латаття Вікторія
  function giantLilies(list) {
    return {
      layer: 'surface',
      draw(g, sc, t, env) {
        for (const [x, r, flower] of list) {
          const y = world.surfY(sc, x, t, env);
          rect(g, x - r, y - 1, r * 2 + 1, 2, '#3a8a3a'); rect(g, x - r + 1, y - 2, r * 2 - 1, 1, '#5ab04a');
          px(g, x - r, y - 2, '#c84a3a'); px(g, x + r, y - 2, '#c84a3a'); rect(g, x - r, y - 3, 1, 1, '#b83a2a'); rect(g, x + r, y - 3, 1, 1, '#b83a2a');
          for (let k = -r + 2; k < r - 1; k += 3) px(g, x + k, y - 1, '#2a6a2a');
          if (flower) { px(g, x + 2, y - 4, '#ffffff'); px(g, x + 1, y - 3, '#ffd0e0'); px(g, x + 3, y - 3, '#ffd0e0'); px(g, x + 2, y - 3, '#ff8ab0'); }
        }
      }
    };
  }
  // очі каймана світяться вночі
  function caimanEyes(xs) {
    return {
      layer: 'glow',
      draw(g, sc, t, env) {
        if (env.night < 0.45) return;
        for (const [x, p] of xs) {
          if (Math.sin(t * 0.5 + p) < -0.6) continue;
          const y = sc.L.waterY - 1, xx = Math.round(x + Math.sin(t * 0.2 + p) * 6);
          g.globalAlpha = env.night; px(g, xx, y, '#ff8a2a'); px(g, xx + 3, y, '#ff8a2a'); g.globalAlpha = env.night * 0.3; disc(g, xx + 1.5, y, 3, '#ff6a1a'); g.globalAlpha = 1;
        }
      }
    };
  }
  // північне сяйво
  function aurora() {
    return {
      layer: 'sky',
      draw(g, sc, t, env) {
        const n = env.night, clear = 1 - env.k * ((env.W.clouds || 0) > 4 ? 0.95 : env.wx === 'fog' ? 0.8 : 0.1);
        if (n < 0.35 || clear < 0.2) return;
        g.globalCompositeOperation = 'lighter';
        for (let x = 0; x < W; x += 1) {
          const base = 26 + Math.sin(x * 0.03 + t * 0.15) * 10 + Math.sin(x * 0.011 - t * 0.07) * 8;
          const hgt = 14 + Math.sin(x * 0.07 + t * 0.6) * 6 + Math.sin(x * 0.23 + t * 1.3) * 2;
          const a = (0.5 + 0.5 * Math.sin(x * 0.05 + t * 0.4)) * n * clear;
          if (a < 0.08) continue;
          for (let y = Math.round(base - hgt); y < base; y++) {
            if (y >= sc.skyline[x] - 1 || y < 0) continue;
            const k = (y - (base - hgt)) / hgt;
            if (U.bayer(x, y) > k + 0.15) continue;
            g.globalAlpha = a * (0.25 + 0.35 * k);
            g.fillStyle = k > 0.75 ? '#5aff9a' : k > 0.4 ? '#3ad88a' : '#9a6aff';
            g.fillRect(x, y, 1, 1);
          }
        }
        g.globalAlpha = 1;
        g.globalCompositeOperation = 'source-over';
      }
    };
  }

  /* ================= УКРАЇНА: Карпати, Черемош ================= */
  TH.carpaty = {
    sky: ['#5aa8e8', '#78bcee', '#9ccff2', '#c4e2f4', '#e4f2f2'],
    water: ['#5ac0c8', '#3a9ab0', '#287890', '#1a5670'], tint: '#2a8aa0', surf: '#e6fcff',
    bed: '#9a9488', bed2: '#848074', soil: '#6a5a48', soil2: '#5a4a3a', bankTop: '#5a9a4a', bankTop2: '#4a8040',
    weeds: ['#3a7a4a', '#4a8a3a'], clouds: 4, cloudPal: ['#ffffff', '#d6e8f2'],
    amb: { dragonflies: 1, butterflies: 3, birds: 2, jumpers: true, fireflies: 6, schools: 1, crayfish: 1 },
    paintBg(g, L, rnd) {
      mountains(g, 5, L.waterY - 2, 66, '#9ab4cc', { shade: '#8aa4bc', freq: 0.012 });
      mountains(g, 11, L.waterY - 2, 38, '#4a7a5a', { shade: '#3e6a4e', freq: 0.02 });
      // полонина з копицями та смереки на схилах
      for (let x = 100; x < W; x += 3 + rnd() * 5) pine(g, Math.round(x), L.waterY - 4 - Math.round(rnd() * 14), 8 + Math.floor(rnd() * 10), spruceFar, false);
      hutsulChurch(g, 236, L.waterY - 13);
      haystack(g, 196, L.waterY - 8); haystack(g, 210, L.waterY - 7);
      // гражда — гуцульська хата
      const hx = 280, hy = L.waterY - 4;
      rect(g, hx, hy - 8, 20, 8, '#7a4a2a'); for (let i = 0; i < 20; i += 3) rect(g, hx + i, hy - 8, 1, 8, '#5a3420');
      for (let i = 0; i < 7; i++) rect(g, hx - 3 + i, hy - 9 - i, 26 - i * 2, 1, '#3a2a22');
      rect(g, hx + 4, hy - 6, 3, 3, '#ffd86a'); rect(g, hx + 15, hy - 16, 2, 5, '#5a4a3a');
      rect(g, 90, L.waterY - 3, W - 90, 3, '#5a8a46');
      for (let x = 0; x < 80; x += 6 + rnd() * 5) pine(g, Math.round(x), L.feetY + 2, 26 + Math.floor(rnd() * 22), spruce, false);
    },
    lights(L) { return [{ x: 285, y: L.waterY - 9, r: 6, c: '#ffd86a' }]; },
    paintFg(g, L, rnd, terr) {
      for (let x = 0; x < L.shoreX + 4; x++) {
        const ty = Math.round(terr[x]);
        if (ty >= L.waterY) continue;
        if (x > 30 && rnd() < 0.3) disc(g, x, ty + 1, 1 + rnd() * 1.5, U.pick(['#9a9488', '#a8a498', '#848074']));
        if (rnd() < 0.5) { const h = 1 + Math.floor(rnd() * 3); for (let k = 1; k <= h; k++) px(g, x, ty - k, k === h ? '#8cc65c' : '#4a8a3a'); }
        if (rnd() < 0.05) px(g, x, ty - 3, U.pick(['#ffffff', '#b07aff', '#ffe14d']));
      }
      // горобина з червоними гронами
      tree(g, 14, L.feetY - 2, 18, { trunk: '#5a4030', dark: '#2e5a2e', mid: '#3e7a3a', light: '#5a9a4a' }, rnd);
      for (let i = 0; i < 10; i++) disc(g, 6 + rnd() * 18, L.feetY - 30 + rnd() * 14, 1, '#e83a2a');
      // камені посеред течії
      for (const x of [150, 214]) { disc(g, x, L.waterY + 6, 4, '#7a7a74'); disc(g, x - 1, L.waterY + 4, 2, '#9a9a92'); }
      for (let x = L.shoreX - 8; x < L.shoreX + 10; x += 3) reed(g, x, Math.round(terr[x]) - 1, 6 + Math.floor(rnd() * 6), '#4a7a3a', null);
    },
    actors(sc) { return [eagle(220, 26, 46, { body: '#4a3220', head: '#c8a060' }), smoke(296, sc.L.waterY - 21), rapids([150, 214])]; }
  };

  /* ================= УКРАЇНА: Дельта Дунаю, Вилкове ================= */
  TH.danube = {
    sky: ['#6ab8ee', '#88c8f0', '#a8d8f2', '#cce8f0', '#ecf4e8'],
    water: ['#6a9a8a', '#4a7a6a', '#33584e', '#223c36'], tint: '#3a6a5a', surf: '#dcf2e4',
    bed: '#6a5a40', bed2: '#5a4a34', soil: '#5a4a30', soil2: '#4a3c26', bankTop: '#6a9a46', bankTop2: '#5a8a3a',
    weeds: ['#3a6a3a', '#5a8a3a'], clouds: 3, cloudPal: ['#ffffff', '#dceaf0'],
    amb: { dragonflies: 3, birds: 1, jumpers: true, fireflies: 12, ducks: 1, schools: 2, crayfish: 1, frog: false },
    paintBg(g, L, rnd) {
      hills(g, 71, L.waterY - 10, 6, '#9ac0a8', L.waterY);
      // верби й тополі на тому березі
      const willow = { trunk: '#4a3a2a', dark: '#5a7a4a', mid: '#7a9a5a', light: '#a0b878' };
      for (let x = 100; x < W + 10; x += 14 + rnd() * 10) tree(g, x, L.waterY - 2, 9 + rnd() * 6, willow, rnd);
      for (const x of [118, 262]) { rect(g, x, L.waterY - 34, 2, 32, '#5a4a32'); for (let y = L.waterY - 36; y < L.waterY - 6; y += 2) rect(g, x - 2 + (y % 4 === 0 ? 1 : 0), y, 6, 2, y % 6 ? '#4a7a3a' : '#5a8a4a'); }
      goldChurch(g, 200, L.waterY - 4);
      // хатки Вилкового з очеретяними дахами й човни-каюки біля них
      for (const [x, wall] of [[150, '#e8f0f8'], [232, '#b8d0ec'], [284, '#f4ecd8']]) {
        rect(g, x, L.waterY - 13, 16, 9, wall); rect(g, x + 3, L.waterY - 11, 3, 3, '#3a6fd8'); rect(g, x + 10, L.waterY - 11, 3, 3, '#3a6fd8');
        for (let i = 0; i < 6; i++) rect(g, x - 2 + i, L.waterY - 14 - i, 20 - i * 2, 1, i % 2 ? '#c8b060' : '#a89048');
        boatSide(g, x + 2, L.waterY - 3, 12, '#3a5a8a');
      }
      stork(g, 172, L.waterY - 30); rect(g, 172, L.waterY - 26, 1, 22, '#6a5a4a');
      // смуга очерету вздовж каналу
      for (let x = 96; x < W; x++) { const h = 4 + Math.round(U.fbm(x * 0.2, 9, 2) * 6); rect(g, x, L.waterY - h, 1, h, x % 3 ? '#6a8a3a' : '#8aa848'); if (x % 7 === 0) rect(g, x, L.waterY - h - 2, 1, 2, '#8a5a2a'); }
    },
    lights(L) { return [{ x: 157, y: L.waterY - 9, r: 6, c: '#ffd86a' }, { x: 290, y: L.waterY - 9, r: 6, c: '#ffd86a' }]; },
    paintFg(g, L, rnd, terr) {
      for (let x = 0; x < L.shoreX - 2; x++) {
        const ty = Math.round(terr[x]);
        if (rnd() < 0.6) { const h = 1 + Math.floor(rnd() * 4); for (let k = 1; k <= h; k++) px(g, x, ty - k, k === h ? '#8ab05a' : '#5a8a3a'); }
      }
      // кладка над водою, каюк і прапор
      rect(g, L.heroX + 12, L.feetY, 30, 2, '#8a5a34'); for (let x = L.heroX + 14; x < L.heroX + 42; x += 9) rect(g, x, L.feetY + 2, 2, 16, '#5a3a20');
      flagUA(g, L.heroX - 26, L.feetY - 26, 26);
      for (let x = L.shoreX - 14; x < L.shoreX + 24; x += 2 + Math.floor(rnd() * 2)) reed(g, x, Math.round(terr[x]) - 1, 14 + Math.floor(rnd() * 14), '#5a7a32', rnd() < 0.7 ? '#7a4a22' : null);
      // затонулий якір
      const ax = 250, ay = Math.round(terr[250]);
      rect(g, ax, ay - 10, 2, 10, '#5a4a3a'); rect(g, ax - 4, ay - 3, 10, 2, '#5a4a3a'); disc(g, ax + 0.5, ay - 11, 1.5, '#5a4a3a');
    },
    actors(sc) { return [pelicans(sc)]; }
  };

  /* ================= ЄВРОПА: Норвезький фіорд ================= */
  TH.fjord = {
    sky: ['#4a8ad0', '#6aa0d8', '#8ab8e0', '#b4d0e8', '#dce8f0'],
    water: ['#2a6a8a', '#1e5470', '#163e56', '#0e2a3e'], tint: '#1a4a66', surf: '#dcf2ff',
    bed: '#4a5058', bed2: '#3e444c', soil: '#3a3e44', soil2: '#30343a', bankTop: '#5a6a5a', bankTop2: '#4a5a4a',
    weeds: ['#6a5a2a', '#8a7a3a'], clouds: 4, cloudPal: ['#ffffff', '#d8e2ec'],
    amb: { gulls: 3, waves: 1.2, schools: 2, crabs: 1, jellies: 1 },
    paintBg(g, L, rnd) {
      // скелі фіорду: обидва береги стрімко йдуть угору
      const walls = (x) => 0.55 + 0.45 * U.clamp(Math.abs(x - 220) / 110, 0, 1);
      mountains(g, 31, L.waterY - 1, 90, '#7a8a9a', { shade: '#68788a', snow: '#f6f9fc', snowShade: '#d4e0ec', snowLine: L.waterY - 58, freq: 0.024, ampK: walls });
      mountains(g, 37, L.waterY - 1, 34, '#4a5a5a', { shade: '#3e4e4e', freq: 0.03, ampK: (x) => (x < 180 ? 1 : 0.5) });
      // червоні рорбу на палях і рами з тріскою, що сохне
      for (const [x, c] of [[196, '#b8302a'], [218, '#c83a2a'], [244, '#e0b030'], [266, '#b8302a']]) {
        for (const p of [x + 1, x + 13]) rect(g, p, L.waterY - 6, 1, 6, '#3a2a1a');
        rect(g, x, L.waterY - 14, 15, 8, c); rect(g, x + 2, L.waterY - 12, 3, 3, '#f4f4f0'); rect(g, x + 9, L.waterY - 12, 3, 3, '#f4f4f0');
        for (let i = 0; i < 5; i++) rect(g, x - 1 + i, L.waterY - 15 - i, 17 - i * 2, 1, '#2a2a2e');
      }
      for (const x of [168, 290]) {
        for (let i = 0; i < 10; i++) { px(g, x + Math.round(i * 0.4), L.waterY - 2 - i, '#5a4a3a'); px(g, x + 8 - Math.round(i * 0.4), L.waterY - 2 - i, '#5a4a3a'); }
        rect(g, x - 1, L.waterY - 11, 11, 1, '#5a4a3a');
        for (let k = 0; k < 9; k += 2) rect(g, x + k, L.waterY - 10, 1, 3, '#c8b890');
      }
    },
    lights(L) { return [{ x: 222, y: L.waterY - 10, r: 6, c: '#ffd86a' }, { x: 248, y: L.waterY - 10, r: 6, c: '#ffd86a' }]; },
    paintFg(g, L) {
      // скеля зліва й дерев'яний причал
      for (let x = 0; x < 40; x++) {
        const top = L.feetY - 40 + Math.round(x * 0.6 + U.fbm(x * 0.2, 4, 2) * 8);
        for (let y = top; y < H; y++) px(g, x, y, (y + (x >> 2) * 3) % 9 === 0 ? '#3e444c' : U.hash(x >> 1, y >> 1, 6) < 0.15 ? '#6a7078' : x % 4 ? '#5a6068' : '#4e545c');
        px(g, x, top, '#6a8a5a'); if (x % 3 === 0) px(g, x, top + 1, '#5a7a4a');
      }
      const deck = L.feetY;
      for (const x of [44, 72, 100, L.shoreX - 4]) { rect(g, x, deck, 4, H - deck, '#4a3422'); rect(g, x + 1, deck, 1, H - deck, '#5a422a'); for (let y = L.waterY + 2; y < H; y += 4) px(g, x + 2, y, '#5a7a4a'); }
      for (let x = 30; x < L.shoreX; x++) { rect(g, x, deck, 1, 4, x % 7 === 0 ? '#4a3018' : x % 7 < 4 ? '#7a5434' : '#6a4a2c'); px(g, x, deck, '#9a7048'); }
      rect(g, 30, deck + 4, L.shoreX - 30, 1, '#2a1a10');
      // ящик для риби й буй
      rect(g, L.heroX - 26, deck - 7, 12, 7, '#3a7ac8'); rect(g, L.heroX - 26, deck - 7, 12, 1, '#5a9ae0');
      disc(g, L.heroX + 20, deck - 3, 3, '#e8483b'); rect(g, L.heroX + 17, deck - 3, 7, 1, '#ffffff');
    },
    actors() { return [eagle(150, 30, 60, { body: '#4a3a2a', head: '#e8e0c8' }), sailer('fisher', 0, 2.5), orcaFin(), seal(), aurora()]; }
  };

  /* ================= АФРИКА: Ніл, озеро Насер ================= */
  TH.nile = {
    sky: ['#4aa0e8', '#6ab4ee', '#94caf0', '#c8e0ec', '#f4ecd8'],
    water: ['#3a8aa0', '#2a6e88', '#1e5470', '#143c54'], tint: '#2a6a80', surf: '#eafafa',
    bed: '#d8c08a', bed2: '#c8b07a', soil: '#c8a870', soil2: '#b89860', bankTop: '#e6d098', bankTop2: '#d8c088',
    weeds: ['#4a8a4a', '#6a9a3a'], clouds: 1, cloudPal: ['#ffffff', '#f0e8dc'],
    amb: { birds: 2, butterflies: 1, jumpers: true, schools: 2, crayfish: 0 },
    paintBg(g, L, rnd) {
      // золоті дюни
      hills(g, 81, L.waterY - 16, 14, '#e8c880', L.waterY, '#f4dca0');
      hills(g, 85, L.waterY - 8, 8, '#dcb870', L.waterY);
      // давній скельний храм із сидячими велетнями
      const tx = 196, ty = L.waterY - 2;
      for (let x = tx - 6; x < tx + 92; x++) { const top = ty - 40 + Math.round(Math.abs(x - tx - 43) * 0.12 + U.fbm(x * 0.3, 3, 2) * 3); rect(g, x, top, 1, ty - top, x % 5 ? '#d8b078' : '#c8a068'); }
      for (let i = 0; i < 4; i++) {
        const x = tx + 4 + i * 22 + (i > 1 ? 4 : 0), base = ty;
        rect(g, x, base - 6, 14, 6, '#b88a58'); rect(g, x + 2, base - 18, 10, 12, '#c89868');
        rect(g, x + 4, base - 25, 6, 7, '#c89868'); rect(g, x + 3, base - 27, 8, 3, '#e8c070'); for (let k = 0; k < 8; k += 2) px(g, x + 3 + k, base - 26, '#3a6fd8');
        rect(g, x + 3, base - 24, 1, 6, '#e8c070'); rect(g, x + 10, base - 24, 1, 6, '#e8c070');
        px(g, x + 5, base - 22, '#5a3a20'); px(g, x + 8, base - 22, '#5a3a20'); rect(g, x + 6, base - 18, 2, 1, '#8a5a3a');
        rect(g, x + 2, base - 12, 10, 1, '#a87848');
      }
      rect(g, tx + 46, ty - 14, 5, 14, '#3a2410'); rect(g, tx + 45, ty - 15, 7, 1, '#e8c070');
      // фінікові пальми й папірус
      palm(g, 120, L.waterY - 1, 26, 0.4, rnd); palm(g, 140, L.waterY - 1, 20, -0.5, rnd); palm(g, 302, L.waterY - 1, 24, -0.8, rnd);
      for (let x = 96; x < 186; x += 3) { const h = 6 + Math.round(rnd() * 5); rect(g, x, L.waterY - h, 1, h, '#5a8a3a'); rect(g, x - 1, L.waterY - h - 1, 3, 1, '#8ab04a'); }
    },
    paintFg(g, L, rnd, terr) {
      for (let x = 0; x < L.shoreX + 4; x++) { const ty = Math.round(terr[x]); if (ty < L.waterY && rnd() < 0.08) px(g, x, ty, U.pick(['#f4e0b0', '#c8a868'])); }
      palm(g, 12, L.feetY + 1, 40, 0.7, rnd);
      // глиняні глеки й мотузка
      for (const [x, c] of [[L.heroX - 30, '#b8683a'], [L.heroX - 24, '#c8783a']]) { disc(g, x, L.feetY - 3, 3, c); rect(g, x - 1, L.feetY - 8, 3, 2, c); px(g, x - 1, L.feetY - 4, U.shade(c, 0.25)); }
      for (let x = L.shoreX - 10; x < L.shoreX + 14; x += 3) reed(g, x, Math.round(terr[x]) - 1, 14 + Math.floor(rnd() * 8), '#5a8a3a', '#9ac04a');
      // під водою: давня амфора й уламок колони
      const ax = 214, ay = Math.round(terr[214]);
      for (let k = 0; k < 9; k++) rect(g, ax + k, ay - 4 + (k > 6 ? 1 : 0), 1, 4 - (k > 6 ? 1 : 0), k % 3 ? '#b8683a' : '#9a5a2a');
      rect(g, ax + 8, ay - 3, 3, 1, '#9a5a2a');
      const cx = 266, cy = Math.round(terr[266]);
      rect(g, cx, cy - 5, 14, 5, '#c8b898'); for (let k = 0; k < 14; k += 3) rect(g, cx + k, cy - 5, 1, 5, '#a89878');
    },
    actors() { return [sailer('felucca', 0, 3), crocodile(220), crocodile(280)]; }
  };

  /* ================= АЗІЯ: Меконг ================= */
  TH.mekong = {
    sky: ['#6ab0e0', '#88c0e6', '#a8d0e8', '#c8e0e4', '#e8f0e0'],
    water: ['#a08a5a', '#806c44', '#5e5032', '#3e3622'], tint: '#7a6a44', surf: '#efe6cc',
    bed: '#6a5a3a', bed2: '#5a4a30', soil: '#5a4a30', soil2: '#4a3c26', bankTop: '#6aa04a', bankTop2: '#5a8a3a',
    weeds: ['#4a7a3a', '#6a8a3a'], clouds: 4, cloudPal: ['#ffffff', '#dce6ea'],
    amb: { birds: 2, butterflies: 3, fireflies: 14, schools: 2, crayfish: 1, dragonflies: 2 },
    paintBg(g, L, rnd) {
      // рисові тераси на пагорбі
      hills(g, 91, L.waterY - 10, 8, '#6aa860', L.waterY);
      // рисові тераси: пагорб сходинками
      for (let x = 96; x < 200; x++) {
        const top = Math.round(L.waterY - 4 - Math.sin(((x - 96) / 104) * Math.PI) * 30);
        for (let y = top; y < L.waterY; y++) px(g, x, y, (y - top) % 4 === 0 ? '#4a8a40' : (y >> 2) % 2 ? '#8ac870' : '#7ab860');
        px(g, x, top, '#a8e08a');
      }
      // золота пагода (кхмерська вежа-ступа)
      const px0 = 222, base = L.waterY - 8;
      rect(g, px0 - 12, base - 4, 25, 4, '#c8b080'); rect(g, px0 - 9, base - 8, 19, 4, '#d8c090');
      for (let i = 0; i < 18; i++) { const w2 = Math.round(8 - i * 0.4); rect(g, px0 - w2, base - 8 - i, w2 * 2 + 1, 1, i % 4 === 3 ? '#c89a20' : '#e8b830'); }
      rect(g, px0, base - 32, 1, 6, '#f0c840'); px(g, px0, base - 33, '#fff0a0');
      // хатки на палях, банани й пальми
      stiltHouse(g, 150, L.waterY - 1, '#a8904a'); stiltHouse(g, 262, L.waterY - 1, '#9a8040');
      palm(g, 196, L.waterY - 2, 22, -0.4, rnd); palm(g, 300, L.waterY - 2, 26, 0.5, rnd); palm(g, 132, L.waterY - 2, 18, 0.3, rnd);
      for (const x of [178, 248]) for (let k = 0; k < 4; k++) { rect(g, x, L.waterY - 10, 1, 9, '#6a8a3a'); for (let j = 0; j < 7; j++) px(g, x + (k % 2 ? j : -j), L.waterY - 10 - k * 2 + Math.round(j * 0.4), '#4a9a3a'); }
      // водяний буйвіл на березі
      const bx = 286, by = L.waterY - 2;
      rect(g, bx, by - 6, 11, 5, '#3a3a40'); rect(g, bx + 1, by - 1, 1, 2, '#2a2a30'); rect(g, bx + 8, by - 1, 1, 2, '#2a2a30');
      rect(g, bx + 10, by - 7, 4, 4, '#3a3a40'); px(g, bx + 9, by - 8, '#d8d0c0'); px(g, bx + 10, by - 9, '#d8d0c0'); px(g, bx + 14, by - 8, '#d8d0c0'); px(g, bx + 15, by - 9, '#d8d0c0');
    },
    lights(L) { return [{ x: L.heroX - 18, y: L.feetY - 24, r: 9, c: '#ff9a4a', torch: false }, { x: 158, y: L.waterY - 15, r: 5, c: '#ffd86a' }]; },
    paintFg(g, L) {
      // бамбуковий поміст на палях
      const deck = L.feetY;
      for (const x of [8, 34, 60, 86, L.shoreX - 4]) { rect(g, x, deck, 3, H - deck, '#8a7a3a'); for (let y = deck + 3; y < H; y += 6) rect(g, x, y, 3, 1, '#6a5a2a'); }
      for (let x = 0; x < L.shoreX; x++) { rect(g, x, deck, 1, 3, x % 5 === 0 ? '#7a6a2a' : '#b8a050'); px(g, x, deck, '#d8c070'); }
      rect(g, 0, deck + 3, L.shoreX, 1, '#4a3a1a');
      // дах-навіс зліва, ліхтарик і кошик для риби
      for (let i = 0; i < 6; i++) rect(g, 0, deck - 34 - i, 46 - i * 3, 1, i % 2 ? '#c8a850' : '#a88a3a');
      rect(g, 40, deck - 34, 2, 34, '#6a5a2a');
      rect(g, L.heroX - 19, deck - 28, 1, 3, '#3a3a3a'); rect(g, L.heroX - 21, deck - 25, 5, 5, '#e8483b'); px(g, L.heroX - 19, deck - 23, '#ffd86a');
      for (let k = 0; k < 6; k++) rect(g, L.heroX - 34 + Math.round(k * 0.3), deck - k - 1, 9 - Math.round(k * 0.6), 1, k % 2 ? '#c8a050' : '#a8843a');
    },
    actors() { return [sailer('longtail', 0, 26)]; }
  };

  /* ================= АВСТРАЛІЯ: відкритий океан біля Кернса (з човна) ================= */
  TH.ocean = {
    sky: ['#2a90e8', '#4aa8f0', '#74c0f4', '#a8daf6', '#dcf2f8'],
    water: ['#1e7ac8', '#1460a8', '#0e4884', '#08305e'], tint: '#105a9a', surf: '#f2fbff',
    bed: '#2a4a6a', bed2: '#22405e', soil: '#1e3a56', soil2: '#18324c', bankTop: '#2a4a6a', bankTop2: '#22405e',
    weeds: ['#2a6a7a', '#3a8a8a'], clouds: 5, cloudPal: ['#ffffff', '#d4ecf6'],
    amb: { gulls: 2, waves: 1.8, schools: 2, jellies: 1 },
    paintBg(g, L) {
      // далекий зелений острів на обрії
      for (let x = 206; x < 286; x++) { const h = Math.round(Math.max(0, Math.sin(((x - 206) / 80) * Math.PI)) * 9 + U.fbm(x * 0.2, 7, 2) * 2); rect(g, x, L.waterY - h, 1, h, '#4a8a6a'); if (h > 3) px(g, x, L.waterY - h, '#6aa87a'); }
      rect(g, 200, L.waterY - 1, 92, 1, '#f4e8c0');
    },
    paintFg(g, L) {
      // човен: корпус, палуба, кабіна, крісло для боротьби з великою рибою, аутригери
      const deck = L.feetY, end = L.shoreX + 6;
      for (let x = 0; x < end; x++) {
        const bow = x > end - 14 ? Math.round((x - (end - 14)) * 0.55) : 0;
        rect(g, x, deck, 1, L.waterY + 7 - deck - bow, '#f4f6f8');
        rect(g, x, deck + 4, 1, 2, '#1e4aa8');
        rect(g, x, L.waterY + 1, 1, Math.max(0, 6 - bow), '#b8302a');
        px(g, x, deck, '#c8ccd4');
      }
      rect(g, 0, deck - 8, end - 4, 1, '#c8ccd4'); for (let x = 2; x < end - 6; x += 10) rect(g, x, deck - 8, 1, 8, '#c8ccd4');
      // кабіна
      rect(g, 0, deck - 30, 30, 22, '#f4f6f8'); rect(g, 0, deck - 32, 34, 3, '#1e4aa8');
      rect(g, 4, deck - 26, 8, 6, '#5ab0e8'); rect(g, 16, deck - 26, 8, 6, '#5ab0e8'); px(g, 5, deck - 25, '#ffffff');
      // аутригери
      for (let i = 0; i < 46; i++) { px(g, 32 + Math.round(i * 0.25), deck - 32 - i, '#9aa0aa'); px(g, 28 - Math.round(i * 0.15), deck - 32 - i, '#9aa0aa'); }
      // крісло для боротьби
      const cx = L.heroX - 16;
      rect(g, cx, deck - 12, 3, 12, '#c8ccd4'); rect(g, cx - 3, deck - 14, 9, 3, '#e8e8ea'); rect(g, cx - 3, deck - 22, 2, 9, '#e8e8ea');
      // відро з наживкою
      rect(g, L.heroX + 16, deck - 6, 6, 6, '#ffd23f'); rect(g, L.heroX + 16, deck - 6, 6, 1, '#ffffff');
    },
    actors() { return [whale(), flyingFish(), dolphin('#6a7a8a', '#d8e0e8', 14), sailer('sail', 0, 1.5)]; }
  };

  /* ================= ПІВНІЧНА АМЕРИКА: Аляска, річка Кенай ================= */
  TH.alaska = {
    sky: ['#5a9ad8', '#7aaee0', '#9cc4e8', '#c4daec', '#e6eef2'],
    water: ['#4aa8a8', '#348a90', '#246c74', '#174e56'], tint: '#2a7a80', surf: '#e6fcf8',
    bed: '#8a8a80', bed2: '#76766c', soil: '#5a5040', soil2: '#4a4234', bankTop: '#5a8a4a', bankTop2: '#4a7a40',
    weeds: ['#3a6a4a', '#4a7a3a'], clouds: 4, cloudPal: ['#ffffff', '#dae4ee'],
    amb: { birds: 1, jumpers: true, schools: 2, crayfish: 0, butterflies: 1 },
    paintBg(g, L, rnd) {
      mountains(g, 101, L.waterY - 4, 84, '#8a9aac', { shade: '#76869a', snow: '#f8fbfd', snowShade: '#d6e2ee', snowLine: L.waterY - 52, freq: 0.012 });
      mountains(g, 107, L.waterY - 1, 26, '#4a6a5a', { shade: '#3e5e4e', freq: 0.03 });
      for (let x = 96; x < W + 4; x += 4 + rnd() * 5) pine(g, Math.round(x), L.waterY - 1, 12 + Math.floor(rnd() * 14), spruce, false);
      // хатинка з колод
      const hx = 150, hy = L.waterY - 4;
      rect(g, hx, hy - 10, 22, 10, '#8a5a32'); for (let y = hy - 10; y < hy; y += 2) rect(g, hx, y, 22, 1, '#6a4224');
      for (let i = 0; i < 6; i++) rect(g, hx - 2 + i, hy - 11 - i, 26 - i * 2, 1, '#3a3a3e');
      rect(g, hx + 4, hy - 7, 4, 4, '#ffd86a'); rect(g, hx + 13, hy - 7, 4, 7, '#4a2c18'); rect(g, hx + 17, hy - 20, 3, 6, '#6a6a6a');
      rect(g, 96, L.waterY - 2, W - 96, 2, '#5a6a50');
    },
    lights(L) { return [{ x: 156, y: L.waterY - 9, r: 7, c: '#ffd86a' }]; },
    paintFg(g, L, rnd, terr) {
      for (let x = 0; x < L.shoreX + 4; x++) {
        const ty = Math.round(terr[x]);
        if (ty >= L.waterY) continue;
        if (x > 26 && rnd() < 0.35) disc(g, x, ty + 1, 1 + rnd(), U.pick(['#8a8a80', '#a0a096']));
        if (rnd() < 0.35) { const h = 1 + Math.floor(rnd() * 3); for (let k = 1; k <= h; k++) px(g, x, ty - k, '#4a7a3a'); }
      }
      // іван-чай — рожеві квіти Аляски
      for (let x = 4; x < 40; x += 3) { const ty = Math.round(terr[x]), h = 6 + Math.floor(rnd() * 6); rect(g, x, ty - h, 1, h, '#4a7a3a'); for (let k = 0; k < 3; k++) px(g, x + (k % 2), ty - h + k, '#e85aa8'); }
      for (let x = 0; x < 30; x += 8) pine(g, x, L.feetY + 2, 30 + Math.floor(rnd() * 16), spruce, false);
      // холодильна скринька рибалки
      rect(g, L.heroX - 30, L.feetY - 6, 12, 6, '#e8e8ea'); rect(g, L.heroX - 30, L.feetY - 7, 12, 2, '#c8302a');
    },
    actors(sc) { return [bear(262, sc), eagle(200, 24, 50, { body: '#3a2a1e', head: '#ffffff' }), smoke(168, sc.L.waterY - 24)]; }
  };

  /* ================= ПІВДЕННА АМЕРИКА: Амазонка ================= */
  TH.amazon = {
    sky: ['#5ab0e8', '#7ac0ec', '#9cd0ee', '#c0e2ee', '#e2f2ea'],
    water: ['#8a6a3a', '#6a5230', '#4a3a24', '#2e2618'], tint: '#6a5232', surf: '#f2e2b8',
    bed: '#5a4a30', bed2: '#4a3c26', soil: '#5a3e24', soil2: '#4a321c', bankTop: '#4a8a3a', bankTop2: '#3a7a30',
    weeds: ['#3a6a2a', '#5a7a2a'], clouds: 4, cloudPal: ['#ffffff', '#dceaea'],
    amb: { butterflies: 4, fireflies: 18, schools: 2, crayfish: 1, dragonflies: 2, jumpers: true },
    paintBg(g, L, rnd) {
      // стіна джунглів у кілька ярусів
      const p1 = { trunk: '#3a2a1a', dark: '#1e4a26', mid: '#2a6a32', light: '#3a8a3a', hi: '#5aa84a' };
      const p2 = { trunk: '#4a3420', dark: '#2a5a2a', mid: '#3a7a36', light: '#5a9a42', hi: '#7ab85a' };
      hills(g, 111, L.waterY - 30, 10, '#2a5a30', L.waterY);
      for (let x = 92; x < W + 12; x += 9 + rnd() * 6) tree(g, x, L.waterY - 6, 12 + rnd() * 6, rnd() < 0.5 ? p1 : p2, rnd);
      // велетенське дерево над лісом
      rect(g, 250, L.waterY - 56, 3, 52, '#6a5a44'); tree(g, 251, L.waterY - 48, 18, p2, rnd);
      for (let x = 92; x < W + 10; x += 7 + rnd() * 8) tree(g, x, L.waterY - 1, 8 + rnd() * 5, rnd() < 0.5 ? p2 : p1, rnd);
      for (const [x, h] of [[120, 40], [182, 46], [308, 38]]) palm(g, x, L.waterY - 2, h, 0.2, rnd);
      // ліани
      for (let i = 0; i < 12; i++) { const x = Math.round(100 + rnd() * 220), len = 8 + Math.round(rnd() * 16); for (let k = 0; k < len; k++) px(g, x + Math.round(Math.sin(k * 0.4) * 1), L.waterY - 34 + k, k % 4 ? '#3a6a2a' : '#5a9a3a'); }
      // папуги на гілках
      for (const [x, y, c] of [[160, L.waterY - 30, '#e8483b'], [210, L.waterY - 26, '#3a8ae8'], [290, L.waterY - 34, '#ffd23f']]) { rect(g, x, y, 2, 3, c); px(g, x, y + 3, c); px(g, x, y + 4, c); px(g, x + 2, y, '#2a2a2a'); }
    },
    paintFg(g, L, rnd, terr) {
      for (let x = 0; x < L.shoreX - 2; x++) {
        const ty = Math.round(terr[x]);
        if (rnd() < 0.6) { const h = 1 + Math.floor(rnd() * 5); for (let k = 1; k <= h; k++) px(g, x, ty - k, k === h ? '#6ab04a' : '#3a7a2a'); }
      }
      // банани й геліконії
      for (const x of [8, 26]) { rect(g, x, L.feetY - 26, 2, 26, '#5a7a3a'); for (let k = 0; k < 4; k++) for (let j = 0; j < 12; j++) px(g, x + (k % 2 ? j : -j), L.feetY - 26 - k * 3 + Math.round(j * j * 0.06), j % 2 ? '#3a8a3a' : '#4aa84a'); }
      for (const x of [L.heroX - 30, L.heroX - 20]) { rect(g, x, L.feetY - 10, 1, 10, '#3a7a2a'); for (let k = 0; k < 4; k++) { px(g, x + 1, L.feetY - 10 + k * 2, '#e8483b'); px(g, x + 2, L.feetY - 10 + k * 2, '#ffd23f'); } }
      // каное на березі
      for (let i = 0; i < 20; i++) rect(g, L.heroX + 10 + i, L.feetY - 2 + (i < 3 || i > 16 ? -1 : 0), 1, 2, i % 5 ? '#8a5a2a' : '#6a4220');
      // затоплене коріння під водою
      for (let i = 0; i < 4; i++) { let x = 200 + i * 14, y = Math.round(terr[200 + i * 14]); for (let k = 0; k < 18; k++) { x += U.rand(-1, 1.3); y -= 1; px(g, x, y, '#3a2a1a'); } }
      for (let x = L.shoreX - 12; x < L.shoreX + 10; x += 3) reed(g, x, Math.round(terr[x]) - 1, 8 + Math.floor(rnd() * 8), '#3a7a2a', null);
    },
    actors() { return [parrots(4, [['#3a8ae8', '#ffd23f', '#2a2a2a'], ['#e8483b', '#3a8ae8', '#2a2a2a'], ['#1a1a1a', '#ffffff', '#ff8a2a']]), dolphin('#e8a0b0', '#f8d8e0', 12), giantLilies([[176, 6, true], [214, 7, false], [262, 5, true]]), caimanEyes([[200, 0], [276, 2]])]; }
  };

  /* ================= українські деталі в старих локаціях ================= */
  // Старий ставок (Полтавщина): біла хата-мазанка, тин із глечиками, соняшники й лелека
  const pondBg = TH.pond.paintBg, pondFg = TH.pond.paintFg;
  TH.pond.paintBg = function (g, L, rnd) {
    pondBg.call(this, g, L, rnd);
    hata(g, 222, L.waterY - 2);
    tyn(g, 196, 218, L.waterY - 2);
    stork(g, 270, L.waterY - 26); rect(g, 270, L.waterY - 22, 1, 20, '#6a5a4a');
    for (let x = 252; x < 300; x += 6) sunflower(g, x, L.waterY - 2, 7 + (x % 4));
  };
  TH.pond.lights = (L) => [{ x: 228, y: L.waterY - 8, r: 6, c: '#ffd86a', win: [227, L.waterY - 9, 2, 2] }];
  TH.pond.paintFg = function (g, L, rnd, terr) {
    pondFg.call(this, g, L, rnd, terr);
    for (const x of [44, 52, 60]) sunflower(g, x, Math.round(terr[x]), 14 + (x % 5));
  };
  // Тиха річка (Десна): вітряк на далекому пагорбі
  const riverBg = TH.river.paintBg;
  TH.river.paintBg = function (g, L, rnd) {
    riverBg.call(this, g, L, rnd);
    windmill(g, 262, L.waterY - 22);
  };
  // Морський пірс (Одеса): синьо-жовтий прапор на причалі
  const seaFg = TH.sea.paintFg;
  TH.sea.paintFg = function (g, L, rnd, terr) {
    seaFg.call(this, g, L, rnd, terr);
    flagUA(g, 6, L.feetY - 30, 30);
  };
  // Зимова ополонка й Лісове озеро — прапорець біля лунки та на човні
  const lakeFg = TH.lake.paintFg;
  TH.lake.paintFg = function (g, L, rnd, terr) { lakeFg.call(this, g, L, rnd, terr); flagUA(g, L.heroX + 38, L.feetY - 18, 18); };
})();

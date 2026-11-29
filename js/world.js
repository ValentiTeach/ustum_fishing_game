/* Світ: процедурні піксельні локації, вода в розрізі, жива природа */
(function () {
  'use strict';
  const G = window.G, U = G.U;
  const W = G.W, H = G.H;
  const world = (G.world = { cache: {} });

  /* ---------- примітиви ---------- */
  const rect = (g, x, y, w, h, c) => { g.fillStyle = c; g.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h)); };
  const px = (g, x, y, c) => { g.fillStyle = c; g.fillRect(Math.round(x), Math.round(y), 1, 1); };
  const disc = (g, cx, cy, r, c) => {
    g.fillStyle = c;
    r = Math.max(0.5, r);
    for (let y = -Math.ceil(r); y <= Math.ceil(r); y++) {
      const hw = Math.floor(Math.sqrt(Math.max(0, r * r - y * y)) + 0.3);
      if (r * r - y * y < 0) continue;
      g.fillRect(Math.round(cx - hw), Math.round(cy + y), hw * 2 + 1, 1);
    }
  };
  world.px = px;
  world.rect = rect;
  world.disc = disc;

  function skyGrad(pb, stops, y0, y1) {
    for (let y = y0; y < y1; y++) {
      const t = ((y - y0) / Math.max(1, y1 - y0)) * (stops.length - 1);
      const i = Math.floor(t), f = t - i;
      const a = stops[Math.min(i, stops.length - 1)], b = stops[Math.min(i + 1, stops.length - 1)];
      for (let x = 0; x < W; x++) pb.set(x, y, f > U.bayer(x, y) ? b : a);
    }
  }
  function hills(g, seed, baseY, amp, freq, col, toY, top) {
    for (let x = 0; x < W; x++) {
      const h = Math.round(baseY - U.fbm(x * freq, seed, 3) * amp);
      rect(g, x, h, 1, toY - h, col);
      if (top) px(g, x, h, top);
    }
  }
  function tree(g, x, base, s, pal, rnd) {
    const th = Math.round(s * 1.1);
    rect(g, x - 1, base - th, s > 14 ? 3 : 2, th, pal.trunk);
    const n = 3 + Math.floor(s / 4);
    const blobs = [];
    for (let i = 0; i < n; i++) blobs.push({ x: x + (rnd() - 0.5) * s * 1.1, y: base - s * 1.15 - rnd() * s * 0.8, r: s * 0.32 + rnd() * s * 0.22 });
    for (const b of blobs) disc(g, b.x + 1, b.y + 1.5, b.r, pal.dark);
    for (const b of blobs) disc(g, b.x, b.y, b.r * 0.88, pal.mid);
    for (const b of blobs) disc(g, b.x - b.r * 0.28, b.y - b.r * 0.32, b.r * 0.45, pal.light);
    for (const b of blobs) {
      for (let k = 0; k < b.r * 2; k++) {
        const a = rnd() * Math.PI * 2, d = rnd() * b.r;
        px(g, b.x + Math.cos(a) * d, b.y + Math.sin(a) * d, rnd() < 0.5 ? pal.dark : pal.light);
      }
    }
  }
  function pine(g, x, base, h, pal, snow) {
    rect(g, x, base - 3, 1, 3, pal.trunk);
    for (let y = 0; y < h; y++) {
      const k = y / h;
      const hw = Math.round((1 - k) * h * 0.3 + (y % 4 === 0 ? 1 : 0));
      rect(g, x - hw, base - 3 - y, hw * 2 + 1, 1, y % 4 < 2 ? pal.dark : pal.mid);
      if (snow && y % 4 === 0) rect(g, x - hw, base - 3 - y, Math.max(1, hw), 1, '#f2f7fc');
    }
    if (snow) px(g, x, base - 3 - h, '#f2f7fc');
  }
  function reed(g, x, base, h, col, head) {
    for (let y = 0; y < h; y++) px(g, x + (y > h * 0.6 ? 1 : 0), base - y, col);
    if (head) { rect(g, x, base - h - 3, 2, 4, head); px(g, x + 1, base - h - 4, col); }
  }
  function cloudSprite(rnd, w, pal) {
    const h = Math.round(w * 0.45);
    const [c, g] = U.canvas(w + 4, h + 4);
    const blobs = [];
    const n = 3 + Math.floor(w / 10);
    for (let i = 0; i < n; i++) {
      const bx = 2 + (w * (i + 0.5)) / n + (rnd() - 0.5) * 4;
      const r = h * 0.28 + rnd() * h * 0.3 * (1 - Math.abs(i / n - 0.5));
      blobs.push([bx, h + 1 - r, r]);
    }
    for (const [bx, by, r] of blobs) disc(g, bx, by + 1, r, pal[1]);
    for (const [bx, by, r] of blobs) disc(g, bx, by, r * 0.9, pal[0]);
    rect(g, 2, h, w, 2, pal[1]);
    return c;
  }

  /* ---------- рельєф ---------- */
  function terrainY(L, x, seed) {
    const n = (U.fbm(x * 0.05, seed) - 0.5) * 7;
    if (L.kind === 'shore') {
      const s0 = L.shoreX - 18, s1 = L.shoreX + 4;
      if (x < s0) return L.feetY;
      if (x < s1) return U.lerp(L.feetY, L.waterY + 5, U.smooth((x - s0) / (s1 - s0)));
      const k = U.smooth((x - s1) / 90);
      return Math.min(176, L.waterY + 5 + (L.depth - 5) * k + n * k);
    }
    if (L.kind === 'pier') return Math.min(176, L.waterY + L.depth * (0.55 + 0.45 * U.smooth(x / 220)) + n);
    return Math.min(176, L.waterY + L.depth * (0.62 + 0.38 * U.smooth((x - 30) / 200)) + n);
  }

  /* ---------- теми ---------- */
  const THEMES = {};

  THEMES.river = {
    water: ['#5ab0d2', '#3a8cb4', '#25668c', '#174766'], tint: '#2b7aa2', surf: '#c6ecf8',
    bed: '#b8a27a', bed2: '#9e8a64', soil: '#7a5a3a', soil2: '#6a4a2e', bankTop: '#6aa84f', bankTop2: '#4f8a3a',
    gravel: ['#b9b3a3', '#9b9587', '#d6d1c4', '#878172'],
    weeds: ['#3f8a3a', '#5aaa48'], clouds: 5, cloudPal: ['#ffffff', '#d4e8f4'],
    amb: { dragonflies: 2, butterflies: 2, birds: 1, jumpers: true },
    paintBg(g, L, rnd) {
      const pb = U.pixbuf(W, H);
      skyGrad(pb, ['#6fbcf0', '#8ccbf4', '#acdbf6', '#cfeaf5', '#e7f4ef'], 0, L.waterY + 2);
      g.drawImage(pb.toCanvas(), 0, 0);
      disc(g, 286, 24, 11, '#fff7d0');
      disc(g, 286, 24, 8, '#fffbe6');
      hills(g, 3, L.waterY - 26, 16, 0.012, '#a9cdb9', L.waterY);
      hills(g, 9, L.waterY - 14, 12, 0.02, '#87b89a', L.waterY);
      const pal1 = { trunk: '#4a3626', dark: '#2c5a2e', mid: '#4f8a3c', light: '#7cbc58' };
      const pal2 = { trunk: '#4a3626', dark: '#356a34', mid: '#5f9c46', light: '#94cc66' };
      for (let x = 92; x < W + 10; x += 9 + rnd() * 6) tree(g, x, L.waterY - 1, 9 + rnd() * 7, rnd() < 0.5 ? pal1 : pal2, rnd);
      rect(g, 80, L.waterY - 3, W, 3, '#5b8f3c');
      for (let x = 80; x < W; x++) if (rnd() < 0.4) px(g, x, L.waterY - 4, '#76ad4c');
      // велике дерево й кущі за героєм — як на фото
      tree(g, 16, L.feetY - 4, 26, pal1, rnd);
      for (let x = -6; x < 84; x += 10 + rnd() * 6) tree(g, x, L.feetY + 2, 7 + rnd() * 5, pal2, rnd);
    },
    paintFg(g, L, rnd, terr) {
      // гравійна стежка під ногами і трава по краях
      for (let x = 0; x < L.shoreX + 4; x++) {
        const ty = Math.round(terr[x]);
        if (ty >= L.waterY) continue;
        for (let y = ty; y < ty + 4; y++) {
          if (x > 24 && x < L.shoreX - 16) px(g, x, y, this.gravel[Math.floor(U.hash(x, y, 4) * 4)]);
        }
      }
      for (let x = 0; x < L.shoreX - 2; x++) {
        const ty = Math.round(terr[x]);
        const tall = x < 24 || x > L.shoreX - 18;
        if (rnd() < (tall ? 0.8 : 0.15)) {
          const h = tall ? 2 + Math.floor(rnd() * 5) : 1 + Math.floor(rnd() * 2);
          for (let k = 1; k <= h; k++) px(g, x, ty - k, k > h - 1 ? '#8cc65c' : '#5a9a40');
        }
        if (tall && rnd() < 0.08) px(g, x, ty - 4 - Math.floor(rnd() * 3), U.pick(['#ffffff', '#ff8fc0', '#ffe14d', '#b07aff']));
      }
      for (let x = L.shoreX - 10; x < L.shoreX + 16; x += 2 + Math.floor(rnd() * 3)) reed(g, x, Math.round(terr[x]) - 1, 10 + Math.floor(rnd() * 10), '#5a8a34', rnd() < 0.4 ? '#7a4a24' : null);
    }
  };

  THEMES.lake = {
    water: ['#4f7aa0', '#365f86', '#244568', '#16304c'], tint: '#2c5580', surf: '#ffc89a',
    bed: '#8a7a5a', bed2: '#746648', soil: '#5a4030', soil2: '#4a3424', bankTop: '#4f6e3a', bankTop2: '#3a5a2e',
    weeds: ['#3a6a3a', '#5a8a46'], clouds: 3, cloudPal: ['#ffd0b0', '#e89a8a'],
    amb: { birds: 3, jumpers: true },
    paintBg(g, L, rnd) {
      const pb = U.pixbuf(W, H);
      skyGrad(pb, ['#2e2460', '#5a3480', '#a24a84', '#e06a72', '#f7a25a', '#ffd08a'], 0, L.waterY + 2);
      g.drawImage(pb.toCanvas(), 0, 0);
      // ретро-сонце зі смугами
      const sx = 236, sy = L.waterY - 8;
      disc(g, sx, sy, 22, '#ffb070');
      disc(g, sx, sy, 19, '#ffd59a');
      disc(g, sx, sy, 15, '#fff0c8');
      for (let i = 0; i < 5; i++) rect(g, sx - 24, sy + 2 + i * 4, 48, 1 + (i >> 1), '#f7a25a');
      hills(g, 21, L.waterY - 20, 14, 0.015, '#6a3a72', L.waterY);
      const pal = { trunk: '#231a30', dark: '#2a1f3f', mid: '#33264a' };
      for (let x = 0; x < W + 6; x += 5 + rnd() * 7) pine(g, Math.round(x), L.waterY + 1, 12 + Math.floor(rnd() * 16), pal, false);
      rect(g, 0, L.waterY - 2, W, 2, '#2a1f3f');
      const pal2 = { trunk: '#1d1626', dark: '#241c34', mid: '#2e2442' };
      for (let x = 0; x < 70; x += 6 + rnd() * 6) pine(g, Math.round(x), L.feetY + 2, 26 + Math.floor(rnd() * 22), pal2, false);
    },
    paintFg(g, L, rnd, terr) {
      for (let x = 0; x < L.shoreX - 2; x++) {
        const ty = Math.round(terr[x]);
        if (rnd() < 0.5) { const h = 1 + Math.floor(rnd() * 4); for (let k = 1; k <= h; k++) px(g, x, ty - k, k === h ? '#a8a050' : '#4f6e3a'); }
      }
      for (let x = L.shoreX - 12; x < L.shoreX + 18; x += 2 + Math.floor(rnd() * 3)) reed(g, x, Math.round(terr[x]) - 1, 12 + Math.floor(rnd() * 12), '#3e5a2e', rnd() < 0.6 ? '#6a3a1c' : null);
      // місток-поміст
      rect(g, L.heroX + 10, L.feetY, 30, 2, '#7a5030');
      for (let x = L.heroX + 12; x < L.heroX + 40; x += 9) rect(g, x, L.feetY + 2, 2, 14, '#5a3a20');
    }
  };

  THEMES.pond = {
    water: ['#245468', '#1a4252', '#10303e', '#0a202c'], tint: '#0e3242', surf: '#8ac8d8',
    bed: '#4a4230', bed2: '#3a3424', soil: '#2e2418', soil2: '#241c12', bankTop: '#24442c', bankTop2: '#1a3422',
    weeds: ['#1e4a2e', '#2a6a3a'], clouds: 0, cloudPal: ['#3a4a7a', '#2a3460'],
    amb: { fireflies: 14, stars: true, lily: true, frog: true },
    paintBg(g, L, rnd) {
      const pb = U.pixbuf(W, H);
      skyGrad(pb, ['#070a22', '#0c1234', '#141c48', '#1e2a5c', '#28386a'], 0, L.waterY + 2);
      g.drawImage(pb.toCanvas(), 0, 0);
      // місяць
      for (let r = 20; r > 11; r -= 3) disc(g, 262, 30, r, U.mix('#28386a', '#5a6aa8', (20 - r) / 20));
      disc(g, 262, 30, 10, '#f6f0d0');
      disc(g, 258, 27, 2, '#dcd4b0'); disc(g, 266, 33, 3, '#dcd4b0'); disc(g, 264, 25, 1, '#dcd4b0');
      hills(g, 31, L.waterY - 18, 12, 0.018, '#141c38', L.waterY);
      const pal = { trunk: '#0a0f1a', dark: '#0a121e', mid: '#0f1a28', light: '#16243a' };
      for (let x = 90; x < W + 10; x += 10 + rnd() * 8) tree(g, x, L.waterY - 1, 10 + rnd() * 8, pal, rnd);
      rect(g, 0, L.waterY - 2, W, 2, '#0a121e');
      // плакуча верба зліва
      tree(g, 14, L.feetY - 2, 24, { trunk: '#0f141c', dark: '#0f1e1a', mid: '#163024', light: '#1f4030' }, rnd);
      for (let x = 0; x < 34; x += 2) { const len = 10 + Math.floor(rnd() * 16); for (let k = 0; k < len; k++) px(g, x + (k > len * 0.7 ? 1 : 0), L.feetY - 34 + k, k % 3 ? '#1f4030' : '#2a5a3a'); }
    },
    paintFg(g, L, rnd, terr) {
      for (let x = 0; x < L.shoreX - 2; x++) {
        const ty = Math.round(terr[x]);
        if (rnd() < 0.6) { const h = 1 + Math.floor(rnd() * 4); for (let k = 1; k <= h; k++) px(g, x, ty - k, '#24442c'); }
      }
      for (let x = L.shoreX - 14; x < L.shoreX + 20; x += 2 + Math.floor(rnd() * 3)) reed(g, x, Math.round(terr[x]) - 1, 12 + Math.floor(rnd() * 14), '#1e3a24', rnd() < 0.7 ? '#4a2a14' : null);
      // ліхтар біля героя
      const lx = L.heroX - 16, ly = L.feetY;
      rect(g, lx, ly - 7, 5, 6, '#2a2a2a');
      rect(g, lx + 1, ly - 6, 3, 4, '#ffd86a');
      rect(g, lx + 1, ly - 9, 3, 2, '#2a2a2a');
      rect(g, lx, ly - 1, 5, 1, '#1a1a1a');
    }
  };

  THEMES.winter = {
    water: ['#3f7a9a', '#2a5f80', '#1c4664', '#12324a'], tint: '#20587a', surf: '#d8f0ff',
    bed: '#6a7a7a', bed2: '#5a6868', soil: '#4a4a4a', soil2: '#3e3e3e', bankTop: '#f4f8fc', bankTop2: '#d8e6f2',
    weeds: ['#2a5a4a', '#3a7a5a'], clouds: 3, cloudPal: ['#ffffff', '#dfe8f2'],
    amb: { snow: 60, breath: true },
    paintBg(g, L, rnd) {
      const pb = U.pixbuf(W, H);
      skyGrad(pb, ['#8fbde6', '#a8cdee', '#c4dcf0', '#dde9f4', '#eef4f9'], 0, L.waterY);
      g.drawImage(pb.toCanvas(), 0, 0);
      disc(g, 60, 26, 9, '#fffdf0');
      hills(g, 41, L.feetY - 20, 18, 0.013, '#e2ebf5', L.feetY + 2, '#ffffff');
      hills(g, 47, L.feetY - 8, 10, 0.022, '#cfdeec', L.feetY + 2, '#f4f8fc');
      const pal = { trunk: '#3a2a20', dark: '#24463c', mid: '#2f5a4a' };
      for (let x = 150; x < W + 6; x += 6 + rnd() * 10) pine(g, Math.round(x), L.feetY - 4 + Math.floor(rnd() * 4), 14 + Math.floor(rnd() * 16), pal, true);
      for (let x = 0; x < 60; x += 7 + rnd() * 6) pine(g, Math.round(x), L.feetY, 22 + Math.floor(rnd() * 18), pal, true);
      // хатинка з димарем
      const hx = 200, hy = L.feetY - 6;
      rect(g, hx, hy - 10, 18, 10, '#8a5a3a');
      for (let i = 0; i < 8; i++) rect(g, hx - 2 + i, hy - 11 - i, 22 - i * 2, 1, i < 2 ? '#ffffff' : '#a33a2a');
      rect(g, hx + 13, hy - 20, 3, 6, '#6a4a3a');
      rect(g, hx + 4, hy - 7, 4, 4, '#ffd86a');
      rect(g, hx + 11, hy - 6, 4, 6, '#5a3a24');
      // сніговик
      const sx = 270, sy = L.feetY - 2;
      disc(g, sx, sy - 4, 5, '#ffffff'); disc(g, sx, sy - 12, 4, '#ffffff'); disc(g, sx, sy - 18, 3, '#ffffff');
      px(g, sx - 1, sy - 19, '#222'); px(g, sx + 1, sy - 19, '#222'); px(g, sx + 2, sy - 18, '#ff8a1a'); px(g, sx + 3, sy - 18, '#ff8a1a');
      rect(g, sx - 3, sy - 22, 7, 1, '#222'); rect(g, sx - 2, sy - 25, 5, 3, '#222');
      rect(g, sx - 4, sy - 15, 9, 1, '#d8473c');
    },
    paintFg(g, L, rnd) {
      // лід зі снігом, лунка
      const top = L.feetY, bot = L.waterY + 2;
      for (let x = 0; x < W; x++) {
        if (Math.abs(x - L.holeX) <= 4) continue;
        for (let y = top; y <= bot; y++) {
          let c;
          if (y < top + 2) c = (U.hash(x, y, 2) < 0.15) ? '#dfeaf5' : '#f6f9fc';
          else if (y < top + 3) c = '#c4daea';
          else c = (y + x) % 7 === 0 ? '#c8e6f6' : (y === bot ? '#7ab0cf' : '#a6cfe6');
          px(g, x, y, c);
        }
        if (rnd() < 0.05) px(g, x, top - 1, '#ffffff');
      }
      // крижані бортики лунки
      rect(g, L.holeX - 7, top - 1, 3, 2, '#e6f1fa');
      rect(g, L.holeX + 5, top - 1, 3, 2, '#e6f1fa');
      px(g, L.holeX - 6, top - 2, '#ffffff'); px(g, L.holeX + 6, top - 2, '#ffffff');
      // ящик-стілець та льодобур
      const bx = L.heroX - 18;
      rect(g, bx, top - 7, 10, 7, '#3a6fd4'); rect(g, bx, top - 7, 10, 1, '#ffd23f'); rect(g, bx + 3, top - 9, 4, 2, '#2a2a2a');
      const dx = L.holeX + 14;
      rect(g, dx, top - 18, 1, 18, '#9aa0aa'); rect(g, dx - 3, top - 18, 7, 1, '#d8473c'); rect(g, dx - 2, top - 3, 5, 3, '#6a7080');
    }
  };

  THEMES.sea = {
    water: ['#2ea6d6', '#1f86b8', '#156694', '#0c4672'], tint: '#1878a8', surf: '#e6faff',
    bed: '#e2ca92', bed2: '#cdb47c', soil: '#b89a64', soil2: '#a48858', bankTop: '#e2ca92', bankTop2: '#cdb47c',
    weeds: ['#2a7a5a', '#c8584a'], clouds: 5, cloudPal: ['#ffffff', '#cfe6f4'],
    amb: { gulls: 3, boat: true, waves: 1.6 },
    paintBg(g, L, rnd) {
      const pb = U.pixbuf(W, H);
      skyGrad(pb, ['#4aa8ec', '#6abcf2', '#92d0f6', '#bfe4f8', '#e2f4fa'], 0, L.waterY + 2);
      g.drawImage(pb.toCanvas(), 0, 0);
      disc(g, 40, 22, 10, '#fff8d8');
      hills(g, 61, L.waterY - 6, 8, 0.02, '#9cc8e2', L.waterY);
      // мис з маяком
      const cx = 286;
      for (let x = 250; x < W; x++) {
        const h = Math.round(L.waterY - 4 - Math.max(0, Math.sin(((x - 250) / 70) * Math.PI * 0.9)) * 18);
        rect(g, x, h, 1, L.waterY - h, x % 5 === 0 ? '#7a6a5a' : '#8e7c68');
        px(g, x, h, '#6aa04a');
      }
      const ly = L.waterY - 22;
      for (let i = 0; i < 18; i++) rect(g, cx - 3 + Math.floor(i / 9), ly - i, 7 - Math.floor(i / 9) * 2, 1, Math.floor(i / 4) % 2 ? '#ffffff' : '#d8473c');
      rect(g, cx - 3, ly - 22, 7, 4, '#3a3a46');
      rect(g, cx - 2, ly - 21, 5, 2, '#ffe680');
      rect(g, cx - 4, ly - 23, 9, 1, '#d8473c');
    },
    paintFg(g, L, rnd) {
      // пірс
      const deck = L.feetY;
      for (const x of [10, 42, 74, 106, L.shoreX - 4]) {
        rect(g, x, deck, 4, H - deck, '#5a3a22');
        rect(g, x + 1, deck, 1, H - deck, '#6e4a2c');
        for (let y = L.waterY + 2; y < H; y += 5) px(g, x + 2, y, '#3a6a4a');
      }
      for (let x = 0; x < L.shoreX; x++) {
        rect(g, x, deck, 1, 4, (x % 8 === 0) ? '#6a4428' : (x % 8 < 4 ? '#a0703e' : '#946636'));
        px(g, x, deck, '#c08a50');
      }
      rect(g, 0, deck + 4, L.shoreX, 1, '#3a2414');
      for (let x = 4; x < L.shoreX; x += 24) rect(g, x, deck - 9, 2, 9, '#7a5030');
      rect(g, 0, deck - 9, L.shoreX - 20, 1, '#a0703e');
      // відро та бухта мотузки
      const bx = L.heroX - 20;
      rect(g, bx, deck - 6, 7, 6, '#3a8ad8'); rect(g, bx, deck - 6, 7, 1, '#5aa8f0'); rect(g, bx + 1, deck - 8, 5, 1, '#8a8a8a');
      disc(g, L.heroX - 34, deck - 2, 3, '#d8c08a'); disc(g, L.heroX - 34, deck - 2, 1, '#a08858');
    }
  };

  THEMES.lagoon = {
    water: ['#6ae6ee', '#44c4e0', '#3096c8', '#2a64a8'], tint: '#38b8d8', surf: '#ffffff',
    bed: '#ffe2b0', bed2: '#f7d09a', soil: '#e8b880', soil2: '#dca870', bankTop: '#ffe8b8', bankTop2: '#f7d6a0',
    weeds: ['#ff8fc0', '#b07aff'], clouds: 4, cloudPal: ['#ffffff', '#ffd0ea'],
    amb: { balloons: 6, sparkles: true, butterflies: 3, candles: true },
    paintBg(g, L, rnd, sc) {
      const pb = U.pixbuf(W, H);
      skyGrad(pb, ['#8a7cf0', '#c08ae8', '#ff9ad5', '#ffc0e0', '#ffe2ef'], 0, L.waterY + 2);
      g.drawImage(pb.toCanvas(), 0, 0);
      // веселка
      const cols = ['#ff5a5a', '#ffa33a', '#ffe14d', '#62d66b', '#4db8ff', '#9a6bff'];
      for (let i = 0; i < cols.length; i++) {
        const r = 96 - i * 4;
        for (let a = Math.PI; a <= Math.PI * 2; a += 0.004) {
          const x = 190 + Math.cos(a) * r, y = L.waterY + 6 + Math.sin(a) * r;
          rect(g, x, y, 1, 4, cols[i]);
        }
      }
      // цукеркові пагорби
      for (let x = 0; x < W; x++) {
        const h = Math.round(L.waterY - 10 - U.fbm(x * 0.02, 71, 2) * 18);
        for (let y = h; y < L.waterY; y++) px(g, x, y, (Math.floor((x + y) / 4) % 2) ? '#ffd0e8' : '#ffffff');
        px(g, x, h, '#ff8fc0');
      }
      // торт-острів
      const tx = 252, tb = L.waterY - 1;
      const layers = [[44, 10, '#ffb0d0', '#ff7fb0'], [34, 9, '#fff3e0', '#f2d8b8'], [24, 8, '#c8a0ff', '#a07ae8']];
      let y = tb;
      sc.candles = [];
      for (const [w, h, c1, c2] of layers) {
        rect(g, tx - w / 2, y - h, w, h, c1);
        rect(g, tx - w / 2, y - h, w, 2, '#ffffff');
        for (let x = 0; x < w; x += 4) rect(g, tx - w / 2 + x, y - h + 2, 2, 1 + ((x / 4) % 2), '#ffffff');
        rect(g, tx - w / 2, y - 1, w, 1, c2);
        y -= h;
      }
      for (let i = 0; i < 5; i++) {
        const cx = tx - 10 + i * 5;
        rect(g, cx, y - 6, 2, 6, i % 2 ? '#3ab0ff' : '#ffd23f');
        sc.candles.push([cx, y - 8]);
      }
      // пальми-льодяники зліва
      for (const [x, h] of [[10, 34], [30, 26]]) {
        for (let k = 0; k < h; k++) rect(g, x, L.feetY - k, 3, 1, Math.floor(k / 3) % 2 ? '#ffffff' : '#ff4d6d');
        for (let a = 0; a < 5; a++) { const ang = -Math.PI + a * (Math.PI / 4); for (let r = 0; r < 9; r++) px(g, x + 1 + Math.cos(ang) * r, L.feetY - h + Math.sin(ang) * r * 0.6 + r * 0.2, '#62d66b'); }
      }
    },
    paintFg(g, L, rnd, terr) {
      for (let x = 0; x < L.shoreX + 4; x++) {
        const ty = Math.round(terr[x]);
        if (ty >= L.waterY) continue;
        if (rnd() < 0.08) px(g, x, ty, U.pick(['#ff8fc0', '#ffd23f', '#7ad0ff', '#b07aff']));
      }
      // подарунки на березі
      const gx = L.heroX - 24, gy = L.feetY;
      rect(g, gx, gy - 7, 8, 7, '#3ab0ff'); rect(g, gx + 3, gy - 7, 2, 7, '#ffd23f'); rect(g, gx, gy - 5, 8, 1, '#ffd23f');
      rect(g, gx + 10, gy - 5, 6, 5, '#ff5d8f'); rect(g, gx + 12, gy - 5, 2, 5, '#ffffff');
      // льодяник у піску
      const cx = L.shoreX - 12;
      for (let k = 0; k < 10; k++) px(g, cx, gy - k, k % 2 ? '#ffffff' : '#ff4d6d');
      rect(g, cx, gy - 12, 3, 1, '#ff4d6d'); px(g, cx + 3, gy - 11, '#ffffff'); px(g, cx + 3, gy - 10, '#ff4d6d');
    }
  };

  /* ---------- побудова сцени ---------- */
  world.get = (locId) => world.cache[locId] || (world.cache[locId] = world.build(G.LOCS[locId]));

  world.build = (loc) => {
    const L = Object.assign({}, loc.layout);
    const th = THEMES[loc.theme];
    const seed = U.hashStr(loc.id);
    const rnd = U.rng(seed);
    const terr = new Float32Array(W);
    for (let x = 0; x < W; x++) terr[x] = terrainY(L, x, seed % 1000);
    L.anchorX = L.kind === 'ice' ? L.holeX : L.shoreX;
    L.anchorY = L.waterY;
    L.fishMinX = L.kind === 'shore' ? L.shoreX + 2 : L.kind === 'pier' ? 6 : 4;
    let waterStart = 0;
    if (L.kind === 'shore') { while (waterStart < W && terr[waterStart] <= L.waterY + 1) waterStart++; waterStart = Math.max(0, waterStart - 2); }
    const sc = { id: loc.id, loc, L, th, terr, waterStart, amb: {}, t: 0 };

    // небо + фон
    const [bg, bgG] = U.canvas(W, H);
    th.paintBg(bgG, L, rnd, sc);
    sc.bg = bg;

    // вода в розрізі
    const under = U.pixbuf(W, H), tint = U.pixbuf(W, H);
    const tintRGB = th.tint;
    for (let x = 0; x < W; x++) {
      const bot = Math.round(terr[x]);
      for (let y = L.waterY; y < bot; y++) {
        const d = U.clamp((y - L.waterY) / (L.depth + 4), 0, 1) * (th.water.length - 1);
        const i = Math.floor(d), f = d - i;
        under.set(x, y, f > U.bayer(x, y) ? th.water[Math.min(i + 1, th.water.length - 1)] : th.water[i]);
        tint.set(x, y, tintRGB, Math.round(38 + 90 * U.clamp((y - L.waterY) / (L.depth + 4), 0, 1)));
      }
    }
    sc.under = under.toCanvas();
    sc.tint = tint.toCanvas();

    // земля, берег, дно
    const fgPb = U.pixbuf(W, H);
    for (let x = 0; x < W; x++) {
      const ty = Math.round(terr[x]);
      const above = ty < L.waterY;
      for (let y = ty; y < H; y++) {
        const dd = y - ty;
        let c;
        if (dd < 2) c = above ? (dd === 0 ? th.bankTop : th.bankTop2) : (dd === 0 ? th.bed : th.bed2);
        else {
          c = U.hash(x, y, 11) < 0.5 ? th.soil : th.soil2;
          if (U.hash(x >> 1, y >> 1, 12) < 0.06) c = U.shade(th.soil, 0.18);
          if (!above && dd < 5 && U.hash(x, y, 13) < 0.3) c = th.bed2;
        }
        fgPb.set(x, y, c);
      }
    }
    const [fg, fgG] = U.canvas(W, H);
    fgG.drawImage(fgPb.toCanvas(), 0, 0);
    // каміння на дні
    for (let i = 0; i < 14; i++) {
      const x = Math.floor(L.fishMinX + rnd() * (W - L.fishMinX));
      const r = 1 + Math.floor(rnd() * 3);
      const ty = terr[x];
      if (ty < L.waterY + 2) continue;
      disc(fgG, x, ty + 1, r, rnd() < 0.5 ? '#7a7a74' : '#8e8a7e');
      px(fgG, x - Math.floor(r / 2), ty + 1 - Math.floor(r / 2), '#a8a69a');
    }
    // мушлі й морська зірка (море, лагуна)
    if (loc.theme === 'sea' || loc.theme === 'lagoon') {
      for (let i = 0; i < 6; i++) {
        const x = Math.floor(140 + rnd() * 170), y = Math.round(terr[x]);
        if (i < 2) { // зірка
          const c = i ? '#ff7a3a' : '#ffb03a';
          px(fgG, x, y - 2, c); px(fgG, x - 1, y - 1, c); px(fgG, x, y - 1, c); px(fgG, x + 1, y - 1, c); px(fgG, x - 2, y, c); px(fgG, x + 2, y, c); px(fgG, x, y, c);
        } else { px(fgG, x, y - 1, '#fff0e0'); px(fgG, x + 1, y - 1, '#f0c8b0'); px(fgG, x, y, '#f0c8b0'); }
      }
    }
    if (loc.theme === 'sea') { // якір
      const ax = 220, ay = Math.round(terr[220]);
      fgG.fillStyle = '#4a4a52';
      fgG.fillRect(ax, ay - 12, 2, 12); fgG.fillRect(ax - 4, ay - 3, 10, 2); fgG.fillRect(ax - 4, ay - 5, 2, 2); fgG.fillRect(ax + 4, ay - 5, 2, 2); fgG.fillRect(ax - 2, ay - 10, 6, 1);
      disc(fgG, ax + 0.5, ay - 13, 1.5, '#4a4a52');
    }
    if (loc.theme === 'river') { // затонулий чобіт
      fgG.drawImage(G.sprites.icon('boot'), 190, Math.round(terr[196]) - 9);
    }
    th.paintFg(fgG, L, rnd, terr);
    sc.fg = fg;

    // водорості
    sc.weeds = [];
    for (let i = 0; i < 26; i++) {
      const x = Math.floor(L.fishMinX + 2 + rnd() * (W - L.fishMinX - 4));
      const base = Math.round(terr[x]);
      if (base < L.waterY + 6) continue;
      sc.weeds.push({ x, base, h: 4 + Math.floor(rnd() * Math.min(26, base - L.waterY - 4)), c: th.weeds[Math.floor(rnd() * th.weeds.length)], p: rnd() * 6 });
    }
    // латаття
    sc.lilies = [];
    if (th.amb.lily) for (const x of [150, 196, 238, 284]) sc.lilies.push({ x, flower: rnd() < 0.6 });
    // хмари
    sc.clouds = [];
    for (let i = 0; i < th.clouds; i++) sc.clouds.push({ x: rnd() * W, y: 8 + rnd() * 36, v: 1 + rnd() * 2.5, spr: cloudSprite(rnd, 18 + Math.floor(rnd() * 22), th.cloudPal) });
    // зірки
    sc.stars = [];
    if (th.amb.stars) for (let i = 0; i < 70; i++) sc.stars.push({ x: Math.floor(rnd() * W), y: Math.floor(rnd() * (L.waterY - 24)), p: rnd() * 6, b: rnd() < 0.2 });
    initAmbient(sc, rnd);

    // мініатюра для мапи
    const [th1, thG] = U.canvas(W, H);
    thG.drawImage(sc.bg, 0, 0);
    for (const c of sc.clouds) thG.drawImage(c.spr, Math.round(c.x), Math.round(c.y));
    thG.drawImage(sc.under, 0, 0);
    thG.drawImage(sc.tint, 0, 0);
    thG.drawImage(sc.fg, 0, 0);
    sc.thumb = th1;
    return sc;
  };

  /* ---------- жива природа ---------- */
  function initAmbient(sc, rnd) {
    const a = sc.th.amb, L = sc.L, amb = sc.amb;
    amb.dragon = [];
    for (let i = 0; i < (a.dragonflies || 0); i++) amb.dragon.push({ x: rnd() * W, y: L.waterY - 10 - rnd() * 20, tx: rnd() * W, ty: L.waterY - 12, t: rnd() * 3 });
    amb.butter = [];
    for (let i = 0; i < (a.butterflies || 0); i++) amb.butter.push({ x: rnd() * W, y: L.waterY - 20 - rnd() * 30, ph: rnd() * 6, c: U.pick(['#ffffff', '#ffe14d', '#ff8fc0', '#7ad0ff']), vx: (rnd() < 0.5 ? -1 : 1) * (6 + rnd() * 6) });
    amb.birds = [];
    for (let i = 0; i < (a.birds || 0); i++) amb.birds.push({ x: rnd() * W, y: 15 + rnd() * 30, v: 8 + rnd() * 8, ph: rnd() * 6 });
    amb.gulls = [];
    for (let i = 0; i < (a.gulls || 0); i++) amb.gulls.push({ x: rnd() * W, y: 20 + rnd() * 40, v: (rnd() < 0.5 ? -1 : 1) * (10 + rnd() * 10), ph: rnd() * 6 });
    amb.flies = [];
    for (let i = 0; i < (a.fireflies || 0); i++) amb.flies.push({ x: rnd() * W, y: 40 + rnd() * (L.waterY - 40), ph: rnd() * 6, vx: 0, vy: 0 });
    amb.snow = [];
    for (let i = 0; i < (a.snow || 0); i++) amb.snow.push({ x: rnd() * W, y: rnd() * H, v: 8 + rnd() * 14, ph: rnd() * 6 });
    amb.balloons = [];
    for (let i = 0; i < (a.balloons || 0); i++) amb.balloons.push(newBalloon(rnd() * H));
    amb.boat = a.boat ? { x: 140, v: 3 } : null;
    amb.jump = null;
    amb.jumpT = 8;
    amb.rain = [];
  }
  function newBalloon(y) {
    return { x: U.rand(100, 310), y: y == null ? H + 10 : y, v: U.rand(6, 12), ph: U.rand(0, 6), c: U.pick(['#ff5d8f', '#ffd23f', '#3ab0ff', '#63d471', '#b07aff', '#ff9a3a']) };
  }

  world.surfY = (sc, x, t) => {
    const L = sc.L, a = (sc.th.amb.waves || 0.8);
    return L.waterY - 1 + Math.round(Math.sin(x * 0.13 + t * 2.1) * 0.7 * a + Math.sin(x * 0.047 - t * 1.25) * 0.6 * a);
  };

  world.update = (sc, dt, t, rain) => {
    const amb = sc.amb, L = sc.L;
    for (const c of sc.clouds) { c.x += c.v * dt; if (c.x > W + 10) c.x = -c.spr.width - 10; }
    for (const d of amb.dragon) {
      d.t -= dt;
      if (d.t <= 0) { d.tx = U.rand(L.fishMinX - 30, W - 10); d.ty = L.waterY - U.rand(5, 30); d.t = U.rand(0.6, 2.2); }
      d.x += (d.tx - d.x) * Math.min(1, dt * 3);
      d.y += (d.ty - d.y) * Math.min(1, dt * 3);
    }
    for (const b of amb.butter) {
      b.ph += dt * 8;
      b.x += b.vx * dt;
      b.y += Math.sin(b.ph * 0.4) * dt * 8;
      if (b.x < -10) b.x = W + 5;
      if (b.x > W + 10) b.x = -5;
    }
    for (const b of amb.birds) { b.x += b.v * dt; b.ph += dt * 6; if (b.x > W + 20) { b.x = -20; b.y = 12 + Math.random() * 30; } }
    for (const b of amb.gulls) { b.x += b.v * dt; b.ph += dt * 5; if (b.x > W + 20) b.x = -20; if (b.x < -20) b.x = W + 20; }
    for (const f of amb.flies) {
      f.ph += dt;
      f.vx += U.rand(-20, 20) * dt; f.vy += U.rand(-20, 20) * dt;
      f.vx *= 0.97; f.vy *= 0.97;
      f.x += f.vx * dt; f.y += f.vy * dt;
      if (f.x < 0) f.vx = Math.abs(f.vx); if (f.x > W) f.vx = -Math.abs(f.vx);
      if (f.y < 30) f.vy = Math.abs(f.vy); if (f.y > L.waterY - 2) f.vy = -Math.abs(f.vy);
    }
    for (const s of amb.snow) { s.y += s.v * dt; s.x += Math.sin(t + s.ph) * dt * 6; if (s.y > H) { s.y = -2; s.x = Math.random() * W; } }
    for (let i = 0; i < amb.balloons.length; i++) { const b = amb.balloons[i]; b.y -= b.v * dt; if (b.y < -20) amb.balloons[i] = newBalloon(); }
    if (amb.boat) { amb.boat.x += amb.boat.v * dt; if (amb.boat.x > W + 30) amb.boat.x = -40; }
    // риба, що вистрибує (лише краса)
    if (sc.th.amb.jumpers) {
      amb.jumpT -= dt;
      if (!amb.jump && amb.jumpT <= 0) { amb.jump = { x: U.rand(L.fishMinX + 40, W - 20), t: 0, dir: U.chance(0.5) ? 1 : -1 }; amb.jumpT = U.rand(8, 18); G.fx.splash(amb.jump.x, L.waterY, 4); }
      if (amb.jump) { amb.jump.t += dt; if (amb.jump.t > 0.8) { G.fx.splash(amb.jump.x + amb.jump.dir * 10, L.waterY, 5); G.fx.ripple(amb.jump.x + amb.jump.dir * 10, L.waterY); amb.jump = null; } }
    }
    // дощ
    if (rain) {
      for (let i = 0; i < 6; i++) amb.rain.push({ x: Math.random() * (W + 40), y: -4, v: 160 + Math.random() * 60 });
      if (Math.random() < 0.5) G.fx.ripple(U.rand(L.fishMinX, W), L.waterY, 0.6);
    }
    for (let i = amb.rain.length - 1; i >= 0; i--) {
      const r = amb.rain[i];
      r.y += r.v * dt; r.x -= r.v * 0.25 * dt;
      if (r.y > L.waterY - 1) amb.rain.splice(i, 1);
    }
  };

  /* ---------- малювання ---------- */
  world.drawBack = (g, sc, t, rainK) => {
    const L = sc.L, amb = sc.amb;
    g.drawImage(sc.bg, 0, 0);
    for (const s of sc.stars) {
      const tw = Math.sin(t * 2 + s.p);
      if (tw > -0.3) px(g, s.x, s.y, s.b && tw > 0.6 ? '#ffffff' : '#a8b4e0');
      if (s.b && tw > 0.85) { px(g, s.x - 1, s.y, '#6a78b0'); px(g, s.x + 1, s.y, '#6a78b0'); px(g, s.x, s.y - 1, '#6a78b0'); px(g, s.x, s.y + 1, '#6a78b0'); }
    }
    for (const c of sc.clouds) g.drawImage(c.spr, Math.round(c.x), Math.round(c.y));
    for (const b of amb.birds) {
      const f = Math.sin(b.ph) > 0;
      const x = Math.round(b.x), y = Math.round(b.y);
      const c = sc.loc.theme === 'lake' ? '#2a1f3f' : '#3a4a5a';
      px(g, x, y, c); px(g, x - 1, y - (f ? 1 : 0), c); px(g, x + 1, y - (f ? 1 : 0), c); px(g, x - 2, y - (f ? 1 : -1), c); px(g, x + 2, y - (f ? 1 : -1), c);
    }
    if (amb.boat) {
      const x = Math.round(amb.boat.x), y = L.waterY - 2 + Math.round(Math.sin(t * 1.5));
      rect(g, x, y, 14, 2, '#7a4a2a'); rect(g, x + 1, y + 2, 12, 1, '#5a3420');
      for (let i = 0; i < 10; i++) rect(g, x + 6, y - 1 - i, 1 + Math.floor(i * 0.6), 1, '#ffffff');
      rect(g, x + 6, y - 12, 1, 11, '#5a3420');
    }
    if (sc.candles) for (const [cx, cy] of sc.candles) {
      const f = Math.sin(t * 12 + cx) > 0;
      px(g, cx, cy + (f ? 0 : 1), '#ffd23f'); px(g, cx + 1, cy + 1, '#ff9a1a'); if (f) px(g, cx, cy - 1, '#fff6c8');
    }
    // лампа маяка
    if (sc.loc.theme === 'sea' && Math.sin(t * 2) > 0.3) { g.save(); g.globalAlpha = 0.25; rect(g, 270, L.waterY - 42, 40, 2, '#fff6a0'); g.restore(); }
    // вода
    g.drawImage(sc.under, 0, 0);
    // сонячні промені під водою
    g.save();
    g.globalAlpha = sc.loc.theme === 'pond' ? 0.035 : 0.07;
    g.fillStyle = '#ffffff';
    const x0s = L.kind === 'ice' ? [L.holeX - 4] : [0, 1, 2, 3].map((i) => ((i * 97 + t * 5) % 400) - 40);
    for (const x0 of x0s) {
      g.beginPath();
      g.moveTo(x0, L.waterY); g.lineTo(x0 + 8, L.waterY);
      g.lineTo(x0 + 8 + 26, H); g.lineTo(x0 + 6, H);
      g.closePath(); g.fill();
    }
    g.restore();
    // водорості
    for (const w of sc.weeds) {
      for (let j = 0; j < w.h; j++) {
        const sx = Math.round(Math.sin(t * 1.3 + w.p + j * 0.35) * j * 0.12);
        px(g, w.x + sx, w.base - j, j % 4 === 0 ? U.shade(w.c, 0.15) : w.c);
        if (j % 3 === 1 && j > 2) px(g, w.x + sx + (j % 2 ? 1 : -1), w.base - j, w.c);
      }
    }
    // декоративна риба, що вистрибує
    if (amb.jump) {
      const j = amb.jump, k = j.t / 0.8;
      const fx = j.x + j.dir * 10 * k, fy = L.waterY - 4 * 12 * k * (1 - k);
      g.fillStyle = sc.loc.theme === 'lake' ? '#2a2a40' : '#4a6070';
      g.fillRect(Math.round(fx - 3), Math.round(fy), 6, 2);
      px(g, fx - j.dir * 4, fy - 1, g.fillStyle); px(g, fx - j.dir * 4, fy + 2, g.fillStyle);
    }
  };

  world.drawWaterFront = (g, sc, t) => {
    const L = sc.L, th = sc.th;
    g.drawImage(sc.tint, 0, 0);
    if (L.kind === 'ice') {
      for (let x = L.holeX - 4; x <= L.holeX + 4; x++) {
        const y = L.feetY + 2 + Math.round(Math.sin(x * 0.8 + t * 3) * 0.6);
        rect(g, x, y, 1, L.waterY + 3 - y, th.water[0]);
        px(g, x, y, th.surf);
      }
      return;
    }
    const top = th.water[0];
    for (let x = sc.waterStart; x < W; x++) {
      const y = world.surfY(sc, x, t);
      if (y < L.waterY) rect(g, x, y, 1, L.waterY - y, top);
      const sparkle = ((x * 7 + Math.floor(t * 6)) % 23) === 0;
      px(g, x, y, sparkle ? '#ffffff' : th.surf);
    }
    // місячна доріжка / сонячні відблиски
    if (sc.loc.theme === 'pond') { for (let i = 0; i < 6; i++) { const x = 256 + Math.round(Math.sin(t * 2 + i) * 4) + i % 3; rect(g, x, L.waterY + i * 2, 3 + (i % 2), 1, '#c8d8a0'); } }
    if (sc.loc.theme === 'lake') { for (let i = 0; i < 7; i++) { const w = 18 - i * 2; rect(g, 236 - w / 2 + Math.round(Math.sin(t * 2 + i) * 2), L.waterY + 1 + i * 3, w, 1, '#ffc080'); } }
    // латаття
    for (const l of sc.lilies) {
      const y = world.surfY(sc, l.x, t);
      rect(g, l.x - 4, y - 1, 9, 2, '#2f7a3a'); rect(g, l.x - 3, y - 2, 7, 1, '#3f9a48'); px(g, l.x, y - 1, '#1f5a2a');
      if (l.flower) { px(g, l.x + 1, y - 3, '#ffffff'); px(g, l.x, y - 3, '#ffb0d0'); px(g, l.x + 2, y - 3, '#ffb0d0'); px(g, l.x + 1, y - 4, '#ffb0d0'); }
    }
    if (sc.th.amb.frog && sc.lilies.length) {
      const l = sc.lilies[1];
      const y = world.surfY(sc, l.x, t) - 3;
      const blink = Math.sin(t * 0.7) > 0.97;
      rect(g, l.x - 2, y, 5, 2, '#4aa84a'); px(g, l.x - 2, y - 1, blink ? '#4aa84a' : '#e8f08a'); px(g, l.x + 2, y - 1, blink ? '#4aa84a' : '#e8f08a');
    }
  };

  world.drawFore = (g, sc) => { g.drawImage(sc.fg, 0, 0); };

  world.drawAmbientFront = (g, sc, t) => {
    const amb = sc.amb;
    for (const d of amb.dragon) {
      const x = Math.round(d.x), y = Math.round(d.y);
      rect(g, x - 2, y, 5, 1, '#2a7ad8'); px(g, x + 2, y, '#1a3a6a');
      const f = Math.sin(t * 40 + d.x) > 0;
      px(g, x - 1, y - 1 - (f ? 1 : 0), '#d8f0ff'); px(g, x + 1, y - 1 - (f ? 1 : 0), '#d8f0ff');
    }
    for (const b of amb.butter) {
      const x = Math.round(b.x), y = Math.round(b.y), f = Math.sin(b.ph) > 0;
      px(g, x, y, '#3a2a1a');
      px(g, x - 1, y - (f ? 1 : 0), b.c); px(g, x + 1, y - (f ? 1 : 0), b.c);
      if (f) { px(g, x - 1, y - 2, b.c); px(g, x + 1, y - 2, b.c); }
    }
    for (const b of amb.gulls) {
      const f = Math.sin(b.ph) > 0, x = Math.round(b.x), y = Math.round(b.y);
      rect(g, x - 1, y, 3, 1, '#ffffff');
      px(g, x - 2, y - (f ? 1 : -1), '#e8eef2'); px(g, x + 2, y - (f ? 1 : -1), '#e8eef2');
      px(g, x - 3, y - (f ? 2 : -1), '#9aa4ae'); px(g, x + 3, y - (f ? 2 : -1), '#9aa4ae');
      px(g, x + (b.v > 0 ? 2 : -2), y, '#ffb03a');
    }
    for (const f of amb.flies) {
      const a = 0.5 + 0.5 * Math.sin(f.ph * 3);
      if (a > 0.25) {
        g.save(); g.globalAlpha = a * 0.35; disc(g, f.x, f.y, 2, '#c8ff6a'); g.globalAlpha = a; px(g, f.x, f.y, '#f0ffb0'); g.restore();
      }
    }
    for (const s of amb.snow) px(g, s.x, s.y, s.v > 16 ? '#ffffff' : '#e6eef8');
    for (const b of amb.balloons) {
      const x = Math.round(b.x + Math.sin(t + b.ph) * 2), y = Math.round(b.y);
      disc(g, x, y, 3, b.c); px(g, x - 1, y - 1, '#ffffff'); px(g, x, y + 4, b.c);
      for (let k = 5; k < 12; k++) px(g, x + Math.round(Math.sin(t * 3 + k * 0.6) * 0.6), y + k, '#ffffff');
    }
    if (sc.th.amb.sparkles && Math.random() < 0.3) G.fx.sparkle(U.rand(sc.L.fishMinX, W), U.rand(sc.L.waterY - 2, sc.L.waterY + 40), '#ffffff');
    if (amb.rain.length) {
      g.fillStyle = 'rgba(200,220,255,0.6)';
      for (const r of amb.rain) { g.fillRect(Math.round(r.x), Math.round(r.y), 1, 3); }
    }
  };
})();

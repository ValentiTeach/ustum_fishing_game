/* Світ: процедурні піксельні локації, вода в розрізі, день і ніч, погода, жива природа */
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
      if (r * r - y * y < 0) continue;
      const hw = Math.floor(Math.sqrt(r * r - y * y) + 0.3);
      g.fillRect(Math.round(cx - hw), Math.round(cy + y), hw * 2 + 1, 1);
    }
  };
  world.px = px; world.rect = rect; world.disc = disc;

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
    // гілки від стовбура до крони
    for (const b of blobs) { const n2 = Math.ceil(Math.abs(b.x - x)); for (let i = 0; i <= n2; i++) px(g, x + ((b.x - x) * i) / (n2 || 1), base - th + ((b.y + b.r * 0.4 - base + th) * i) / (n2 || 1), pal.trunk); }
    for (const b of blobs) disc(g, b.x + 1, b.y + 1.5, b.r, pal.dark);
    for (const b of blobs) disc(g, b.x, b.y, b.r * 0.88, pal.mid);
    // світлий бік з дизерингом-переходом
    for (const b of blobs) {
      const R = b.r * 0.62, cx = b.x - b.r * 0.25, cy = b.y - b.r * 0.3;
      for (let yy = -Math.ceil(R); yy <= Math.ceil(R); yy++) for (let xx = -Math.ceil(R); xx <= Math.ceil(R); xx++) {
        const d = Math.hypot(xx, yy) / R;
        if (d > 1) continue;
        const X = Math.round(cx + xx), Y = Math.round(cy + yy);
        if (d < 0.55 || (d < 1 && U.bayer(X, Y) > d * 0.9)) px(g, X, Y, d < 0.3 && pal.hi ? pal.hi : pal.light);
      }
    }
    for (const b of blobs) for (let k = 0; k < b.r * 2; k++) {
      const a = rnd() * Math.PI * 2, d = rnd() * b.r;
      px(g, b.x + Math.cos(a) * d, b.y + Math.sin(a) * d, rnd() < 0.5 ? pal.dark : pal.light);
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
  function palm(g, x, base, h, lean, rnd) {
    let tx = x, ty = base;
    for (let i = 0; i < h; i++) {
      tx = x + lean * Math.pow(i / h, 2) * h * 0.35;
      ty = base - i;
      rect(g, tx - 1, ty, 3, 1, i % 3 === 0 ? '#6a4a2a' : '#8a643a');
      px(g, tx + 1, ty, '#5a3a20');
    }
    const fr = [[-1, -0.2], [-0.8, 0.3], [-0.3, 0.6], [0.3, 0.6], [0.8, 0.3], [1, -0.15]];
    for (const [dx, dy] of fr) {
      for (let k = 0; k < 14; k++) {
        const fx = tx + dx * k, fy = ty + dy * k + (k * k) / 26;
        px(g, fx, fy, k % 2 ? '#2e8a3a' : '#3ea84a');
        px(g, fx, fy + 1, '#1e6a2a');
        if (k % 3 === 1) px(g, fx, fy - 1, '#5ac25a');
      }
    }
    disc(g, tx - 1, ty + 2, 1.2, '#7a5a2a'); disc(g, tx + 2, ty + 2, 1.2, '#6a4a22');
  }
  // очерет не малюється в землю: збираємо його, щоб гойдати на вітрі
  function reed(g, x, base, h, col, head) {
    if (world._reeds) world._reeds.push({ x, base, h, col, head, p: (x * 0.37) % 6.28 });
  }
  // кадри нахилу очерету (-3…3 пікселі на верхівці)
  function reedFrames(r) {
    const fr = [];
    for (let lean = -3; lean <= 3; lean++) {
      const [c, g] = U.canvas(10, r.h + 6);
      const ox = 4;
      for (let y = 0; y < r.h; y++) {
        const k = y / r.h, dx = Math.round(lean * k * k);
        px(g, ox + dx, r.h + 5 - y, y % 5 === 0 ? U.shade(r.col, -0.15) : r.col);
        if (y > r.h * 0.35 && y % 4 === 1) px(g, ox + dx + (lean >= 0 ? 1 : -1), r.h + 5 - y - 1, U.shade(r.col, 0.15));
      }
      if (r.head) {
        const dx = lean;
        rect(g, ox + dx, 2, 2, 4, r.head); px(g, ox + dx, 2, U.shade(r.head, 0.2)); px(g, ox + dx + 1, 1, r.col); px(g, ox + dx + 1, 0, r.col);
      }
      fr.push(c);
    }
    return fr;
  }
  // кадри гойдання водоростей
  function weedFrames(w) {
    const fr = [];
    for (let i = 0; i < 8; i++) {
      const ph = (i / 8) * Math.PI * 2;
      const [c, g] = U.canvas(12, w.h + 1);
      for (let j = 0; j < w.h; j++) {
        const sx = Math.round(Math.sin(ph + j * 0.35) * j * 0.12);
        px(g, 6 + sx, w.h - j, j % 4 === 0 ? U.shade(w.c, 0.15) : w.c);
        if (j % 3 === 1 && j > 2) px(g, 6 + sx + (j % 2 ? 1 : -1), w.h - j, w.c);
      }
      fr.push(c);
    }
    return fr;
  }
  // м'яке світло: кешований спрайт кола
  const glowCache = {};
  function glowSprite(r, col) {
    const key = r + col;
    if (glowCache[key]) return glowCache[key];
    const R = Math.ceil(r * 2.2), [c, g] = U.canvas(R * 2 + 1, R * 2 + 1);
    for (let rr = R; rr > 1; rr -= 2) { g.globalAlpha = 0.06; disc(g, R, R, rr, col); }
    return (glowCache[key] = c);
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

  /* ---------- теми (лише суходіл: небо малюється динамічно) ---------- */
  const THEMES = {};

  THEMES.river = {
    sky: ['#6fbcf0', '#8ccbf4', '#acdbf6', '#cfeaf5', '#e7f4ef'],
    water: ['#5ab0d2', '#3a8cb4', '#25668c', '#174766'], tint: '#2b7aa2', surf: '#c6ecf8',
    bed: '#b8a27a', bed2: '#9e8a64', soil: '#7a5a3a', soil2: '#6a4a2e', bankTop: '#6aa84f', bankTop2: '#4f8a3a',
    gravel: ['#b9b3a3', '#9b9587', '#d6d1c4', '#878172'],
    weeds: ['#3f8a3a', '#5aaa48'], clouds: 4, cloudPal: ['#ffffff', '#d4e8f4'],
    amb: { dragonflies: 2, butterflies: 2, birds: 1, jumpers: true, fireflies: 10, ducks: 2, heron: true, schools: 2, crayfish: 1 },
    paintBg(g, L, rnd) {
      hills(g, 3, L.waterY - 26, 16, 0.012, '#a9cdb9', L.waterY);
      hills(g, 9, L.waterY - 14, 12, 0.02, '#87b89a', L.waterY);
      const pal1 = { trunk: '#4a3626', dark: '#2c5a2e', mid: '#4f8a3c', light: '#7cbc58', hi: '#a6d878' };
      const pal2 = { trunk: '#4a3626', dark: '#356a34', mid: '#5f9c46', light: '#94cc66', hi: '#bce48a' };
      for (let x = 96; x < W + 10; x += 9 + rnd() * 6) tree(g, x, L.waterY - 1, 9 + rnd() * 7, rnd() < 0.5 ? pal1 : pal2, rnd);
      rect(g, 84, L.waterY - 3, W, 3, '#5b8f3c');
      for (let x = 84; x < W; x++) if (rnd() < 0.4) px(g, x, L.waterY - 4, '#76ad4c');
      tree(g, 16, L.feetY - 4, 28, pal1, rnd);
      for (let x = -6; x < 88; x += 10 + rnd() * 6) tree(g, x, L.feetY + 2, 7 + rnd() * 5, pal2, rnd);
    },
    paintFg(g, L, rnd, terr) {
      for (let x = 0; x < L.shoreX + 4; x++) {
        const ty = Math.round(terr[x]);
        if (ty >= L.waterY) continue;
        for (let y = ty; y < ty + 4; y++) if (x > 26 && x < L.shoreX - 16) px(g, x, y, this.gravel[Math.floor(U.hash(x, y, 4) * 4)]);
      }
      for (let x = 0; x < L.shoreX - 2; x++) {
        const ty = Math.round(terr[x]);
        const tall = x < 26 || x > L.shoreX - 18;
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
    sky: ['#5a9ee0', '#7ab4ea', '#9ccaf0', '#c4def2', '#e6eef0'],
    water: ['#4f86a8', '#356a8e', '#244e70', '#163654'], tint: '#2c5a80', surf: '#d8f0f8',
    bed: '#8a7a5a', bed2: '#746648', soil: '#5a4030', soil2: '#4a3424', bankTop: '#5a8a46', bankTop2: '#466e38',
    weeds: ['#3a6a3a', '#5a8a46'], clouds: 3, cloudPal: ['#ffffff', '#d8e4ee'],
    amb: { birds: 3, jumpers: true, fireflies: 8, ducks: 2, rowboat: true, schools: 2, crayfish: 1 },
    paintBg(g, L, rnd) {
      hills(g, 21, L.waterY - 22, 14, 0.015, '#8aaab4', L.waterY);
      const pal = { trunk: '#3a2a20', dark: '#2a4a36', mid: '#365e42' };
      for (let x = 0; x < W + 6; x += 5 + rnd() * 7) pine(g, Math.round(x), L.waterY + 1, 12 + Math.floor(rnd() * 16), pal, false);
      rect(g, 0, L.waterY - 2, W, 2, '#2a4a36');
      const pal2 = { trunk: '#3a2a1e', dark: '#1e3a2a', mid: '#2a4a34' };
      for (let x = 0; x < 72; x += 6 + rnd() * 6) pine(g, Math.round(x), L.feetY + 2, 28 + Math.floor(rnd() * 24), pal2, false);
    },
    paintFg(g, L, rnd, terr) {
      for (let x = 0; x < L.shoreX - 2; x++) {
        const ty = Math.round(terr[x]);
        if (rnd() < 0.5) { const h = 1 + Math.floor(rnd() * 4); for (let k = 1; k <= h; k++) px(g, x, ty - k, k === h ? '#9ac060' : '#4f7a3a'); }
      }
      for (let x = L.shoreX - 12; x < L.shoreX + 18; x += 2 + Math.floor(rnd() * 3)) reed(g, x, Math.round(terr[x]) - 1, 12 + Math.floor(rnd() * 12), '#3e5a2e', rnd() < 0.6 ? '#6a3a1c' : null);
      // маленький поміст
      rect(g, L.heroX + 14, L.feetY, 26, 2, '#8a5a34');
      for (let x = L.heroX + 16; x < L.heroX + 40; x += 9) rect(g, x, L.feetY + 2, 2, 14, '#5a3a20');
    }
  };

  THEMES.pond = {
    sky: ['#64aee0', '#84c0ea', '#a6d2ee', '#cce4ee', '#e4f0ea'],
    water: ['#3a7466', '#2a5c52', '#1c4440', '#122e2c'], tint: '#1e5048', surf: '#b0e0d0',
    bed: '#5a5236', bed2: '#4a4228', soil: '#4a3a24', soil2: '#3a2e1c', bankTop: '#4a7a3a', bankTop2: '#3a6230',
    weeds: ['#2e6a3a', '#4a8a46'], clouds: 3, cloudPal: ['#ffffff', '#d8e6ea'],
    amb: { fireflies: 16, lily: true, frog: true, dragonflies: 3, ducks: 1, striders: 3, schools: 1, crayfish: 1 },
    paintBg(g, L, rnd) {
      hills(g, 31, L.waterY - 18, 12, 0.018, '#7aa492', L.waterY);
      const pal = { trunk: '#3a2a1e', dark: '#2a4a2e', mid: '#3e6a3a', light: '#5a8a4a' };
      for (let x = 96; x < W + 10; x += 10 + rnd() * 8) tree(g, x, L.waterY - 1, 10 + rnd() * 8, pal, rnd);
      rect(g, 0, L.waterY - 2, W, 2, '#2a4a2e');
      // плакуча верба зліва
      tree(g, 14, L.feetY - 2, 26, { trunk: '#4a3626', dark: '#3a5a2a', mid: '#5a7a3a', light: '#7a9a4a' }, rnd);
      for (let x = 0; x < 36; x += 2) { const len = 10 + Math.floor(rnd() * 18); for (let k = 0; k < len; k++) px(g, x + (k > len * 0.7 ? 1 : 0), L.feetY - 36 + k, k % 3 ? '#6a8a3a' : '#8aaa4a'); }
    },
    paintFg(g, L, rnd, terr) {
      for (let x = 0; x < L.shoreX - 2; x++) {
        const ty = Math.round(terr[x]);
        if (rnd() < 0.6) { const h = 1 + Math.floor(rnd() * 4); for (let k = 1; k <= h; k++) px(g, x, ty - k, '#4a7a3a'); }
      }
      for (let x = L.shoreX - 14; x < L.shoreX + 20; x += 2 + Math.floor(rnd() * 3)) reed(g, x, Math.round(terr[x]) - 1, 12 + Math.floor(rnd() * 14), '#3a5a2a', rnd() < 0.7 ? '#5a321a' : null);
    }
  };

  THEMES.winter = {
    sky: ['#8fbde6', '#a8cdee', '#c4dcf0', '#dde9f4', '#eef4f9'],
    water: ['#3f7a9a', '#2a5f80', '#1c4664', '#12324a'], tint: '#20587a', surf: '#d8f0ff',
    bed: '#6a7a7a', bed2: '#5a6868', soil: '#4a4a4a', soil2: '#3e3e3e', bankTop: '#f4f8fc', bankTop2: '#d8e6f2',
    weeds: ['#2a5a4a', '#3a7a5a'], clouds: 3, cloudPal: ['#ffffff', '#dfe8f2'],
    amb: { breath: true, windows: true, smoke: true, schools: 1 },
    paintBg(g, L, rnd) {
      hills(g, 41, L.feetY - 20, 18, 0.013, '#e2ebf5', L.feetY + 2, '#ffffff');
      hills(g, 47, L.feetY - 8, 10, 0.022, '#cfdeec', L.feetY + 2, '#f4f8fc');
      const pal = { trunk: '#3a2a20', dark: '#24463c', mid: '#2f5a4a' };
      for (let x = 150; x < W + 6; x += 6 + rnd() * 10) pine(g, Math.round(x), L.feetY - 4 + Math.floor(rnd() * 4), 14 + Math.floor(rnd() * 16), pal, true);
      for (let x = 0; x < 62; x += 7 + rnd() * 6) pine(g, Math.round(x), L.feetY, 22 + Math.floor(rnd() * 18), pal, true);
      const hx = 200, hy = L.feetY - 6;
      rect(g, hx, hy - 10, 18, 10, '#8a5a3a');
      for (let i = 0; i < 8; i++) rect(g, hx - 2 + i, hy - 11 - i, 22 - i * 2, 1, i < 2 ? '#ffffff' : '#a33a2a');
      rect(g, hx + 13, hy - 20, 3, 6, '#6a4a3a');
      rect(g, hx + 4, hy - 7, 4, 4, '#3a4a5a');
      rect(g, hx + 11, hy - 6, 4, 6, '#5a3a24');
      const sx = 270, sy = L.feetY - 2;
      disc(g, sx, sy - 4, 5, '#ffffff'); disc(g, sx, sy - 12, 4, '#ffffff'); disc(g, sx, sy - 18, 3, '#ffffff');
      px(g, sx - 1, sy - 19, '#222'); px(g, sx + 1, sy - 19, '#222'); px(g, sx + 2, sy - 18, '#ff8a1a'); px(g, sx + 3, sy - 18, '#ff8a1a');
      rect(g, sx - 3, sy - 22, 7, 1, '#222'); rect(g, sx - 2, sy - 25, 5, 3, '#222');
      rect(g, sx - 4, sy - 15, 9, 1, '#d8473c');
    },
    lights(L) { return [{ x: 206, y: L.feetY - 11, r: 7, c: '#ffd86a', win: [204, L.feetY - 13, 4, 4] }]; },
    paintFg(g, L, rnd) {
      const top = L.feetY, bot = L.waterY + 2;
      for (let x = 0; x < W; x++) {
        if (Math.abs(x - L.holeX) <= 4) continue;
        for (let y = top; y <= bot; y++) {
          let c;
          if (y < top + 2) c = U.hash(x, y, 2) < 0.15 ? '#dfeaf5' : '#f6f9fc';
          else if (y < top + 3) c = '#c4daea';
          else c = (y + x) % 7 === 0 ? '#c8e6f6' : y === bot ? '#7ab0cf' : '#a6cfe6';
          px(g, x, y, c);
        }
        if (rnd() < 0.05) px(g, x, top - 1, '#ffffff');
      }
      rect(g, L.holeX - 7, top - 1, 3, 2, '#e6f1fa'); rect(g, L.holeX + 5, top - 1, 3, 2, '#e6f1fa');
      const bx = L.heroX - 22;
      rect(g, bx, top - 7, 10, 7, '#3a6fd4'); rect(g, bx, top - 7, 10, 1, '#ffd23f'); rect(g, bx + 3, top - 9, 4, 2, '#2a2a2a');
      const dx = L.holeX + 14;
      rect(g, dx, top - 18, 1, 18, '#9aa0aa'); rect(g, dx - 3, top - 18, 7, 1, '#d8473c'); rect(g, dx - 2, top - 3, 5, 3, '#6a7080');
    }
  };

  THEMES.sea = {
    sky: ['#4aa8ec', '#6abcf2', '#92d0f6', '#bfe4f8', '#e2f4fa'],
    water: ['#2ea6d6', '#1f86b8', '#156694', '#0c4672'], tint: '#1878a8', surf: '#e6faff',
    bed: '#e2ca92', bed2: '#cdb47c', soil: '#b89a64', soil2: '#a48858', bankTop: '#e2ca92', bankTop2: '#cdb47c',
    weeds: ['#2a7a5a', '#c8584a'], clouds: 4, cloudPal: ['#ffffff', '#cfe6f4'],
    amb: { gulls: 3, boat: true, waves: 1.4, beacon: true, schools: 2, crabs: 2, jellies: 2, dolphins: true },
    paintBg(g, L) {
      hills(g, 61, L.waterY - 6, 8, 0.02, '#9cc8e2', L.waterY);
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
    paintFg(g, L) {
      const deck = L.feetY;
      for (const x of [10, 42, 74, 106, L.shoreX - 4]) {
        rect(g, x, deck, 4, H - deck, '#5a3a22');
        rect(g, x + 1, deck, 1, H - deck, '#6e4a2c');
        for (let y = L.waterY + 2; y < H; y += 5) px(g, x + 2, y, '#3a6a4a');
      }
      for (let x = 0; x < L.shoreX; x++) {
        rect(g, x, deck, 1, 4, x % 8 === 0 ? '#6a4428' : x % 8 < 4 ? '#a0703e' : '#946636');
        px(g, x, deck, '#c08a50');
      }
      rect(g, 0, deck + 4, L.shoreX, 1, '#3a2414');
      for (let x = 4; x < L.shoreX; x += 24) rect(g, x, deck - 9, 2, 9, '#7a5030');
      rect(g, 0, deck - 9, L.shoreX - 24, 1, '#a0703e');
      const bx = L.heroX - 24;
      rect(g, bx, deck - 6, 7, 6, '#3a8ad8'); rect(g, bx, deck - 6, 7, 1, '#5aa8f0'); rect(g, bx + 1, deck - 8, 5, 1, '#8a8a8a');
      disc(g, L.heroX - 38, deck - 2, 3, '#d8c08a'); disc(g, L.heroX - 38, deck - 2, 1, '#a08858');
    }
  };

  THEMES.lagoon = {
    sky: ['#2ea8f0', '#50bef4', '#7cd2f6', '#ade6f6', '#dcf6f2'],
    water: ['#5ee0e6', '#36c0dc', '#2490c4', '#1c5ea4'], tint: '#2ab0d0', surf: '#ffffff',
    bed: '#ffe6b8', bed2: '#f5d29c', soil: '#e8c088', soil2: '#dcb078', bankTop: '#ffeac0', bankTop2: '#f7d8a4',
    weeds: ['#ff7ab0', '#b07aff', '#ff9a4a'], clouds: 3, cloudPal: ['#ffffff', '#d6eef6'],
    amb: { butterflies: 2, sparkles: true, turtle: true, coral: true, torch: true, schools: 3, tropical: true, crabs: 1 },
    paintBg(g, L, rnd) {
      // далекі острови з вулканом
      for (let x = 150; x < W; x++) {
        const h = Math.round(L.waterY - 3 - Math.max(0, Math.sin(((x - 150) / 120) * Math.PI)) * 10 - Math.max(0, 18 - Math.abs(x - 250) * 0.9));
        rect(g, x, h, 1, L.waterY - h, '#6aa4a0');
        if (Math.abs(x - 250) < 3 && h < L.waterY - 20) px(g, x, h, '#8ab8b0');
      }
      for (let x = 160; x < 300; x += 7 + rnd() * 10) { const b = L.waterY - 6 - rnd() * 4; rect(g, x, b - 5, 1, 5, '#4a8a7a'); rect(g, x - 2, b - 6, 5, 1, '#3a7a6a'); }
      // хатинка на палях
      const hx = 230, hy = L.waterY - 2;
      for (const x of [hx, hx + 8, hx + 16]) rect(g, x, hy - 12, 2, 13, '#6a4a2a');
      rect(g, hx - 2, hy - 13, 22, 2, '#8a643a');
      rect(g, hx, hy - 21, 18, 8, '#c8955a');
      rect(g, hx + 7, hy - 19, 4, 6, '#5a3a20');
      for (let i = 0; i < 8; i++) rect(g, hx - 4 + i, hy - 22 - i, 26 - i * 2, 1, i % 2 ? '#d8b060' : '#c09848');
      // пальми позаду героя
      palm(g, 12, L.feetY + 1, 42, 1, rnd);
      palm(g, 34, L.feetY + 1, 30, -0.6, rnd);
      palm(g, 300, L.waterY - 2, 26, -1, rnd);
    },
    lights(L) { return [{ x: L.heroX - 22, y: L.feetY - 16, r: 9, c: '#ffb04a', torch: true }, { x: 239, y: L.waterY - 18, r: 6, c: '#ffd86a' }]; },
    paintFg(g, L, rnd, terr) {
      for (let x = 0; x < L.shoreX + 4; x++) {
        const ty = Math.round(terr[x]);
        if (ty >= L.waterY) continue;
        if (rnd() < 0.06) px(g, x, ty, U.pick(['#ffffff', '#f0c8b0', '#e8a888']));
      }
      // смолоскип
      const tx = L.heroX - 22;
      rect(g, tx, L.feetY - 14, 2, 14, '#6a4a2a'); rect(g, tx - 1, L.feetY - 16, 4, 3, '#3a2a1a');
      // кокоси та дошка для серфінгу
      disc(g, L.heroX - 34, L.feetY - 2, 2, '#6a4a22'); disc(g, L.heroX - 30, L.feetY - 1, 1.5, '#7a5a2a');
      const sx = L.shoreX - 16;
      for (let k = 0; k < 18; k++) rect(g, sx + Math.round(k * 0.3), L.feetY - k, k === 0 || k === 17 ? 2 : 3, 1, k === 0 || k === 17 ? '#1e6a8a' : k === 8 || k === 9 ? '#ffffff' : '#3ab0d8');
    }
  };

  // інструменти для тем з інших файлів (js/regions.js)
  world.THEMES = THEMES;
  world.kit = { hills, tree, pine, palm, reed, rect, px, disc, glowSprite, cloudSprite };

  /* ---------- «актори»: живі деталі сцени з власним оновленням і малюванням ----------
   * Шари: bg — після далекого пейзажу; surface — на поверхні води; under — під водою;
   * front — найближчий план; sky — небо після затемнення (сяйво); glow — світні цятки вночі.
   */
  function drawActors(g, sc, layer, t, env) {
    for (const a of sc.actors) if (a.layer === layer || (a.layers && a.layers.includes(layer))) a.draw(g, sc, t, env, layer);
  }
  world.drawActors = drawActors;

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
    const sc = { id: loc.id, loc, L, th, terr, waterStart, amb: {}, t: 0, lights: th.lights ? th.lights(L) : [] };

    // небо (денний градієнт) і жовтогаряче сяйво над обрієм для світанку/заходу
    const skyPb = U.pixbuf(W, H);
    skyGrad(skyPb, th.sky, 0, L.waterY + 2);
    sc.sky = skyPb.toCanvas();
    const glowPb = U.pixbuf(W, H);
    const gy0 = L.waterY - 70;
    for (let y = gy0; y < L.waterY + 2; y++) {
      const a = U.clamp((y - gy0) / 70, 0, 1);
      for (let x = 0; x < W; x++) if (a * a > U.bayer(x, y)) glowPb.set(x, y, a > 0.7 ? '#ffb070' : '#ff8a8a', Math.round(140 + 80 * a));
    }
    sc.glow = glowPb.toCanvas();

    // суходіл (прозорий фон) і лінія горизонту для зірок
    const [bg, bgG] = U.canvas(W, H);
    th.paintBg(bgG, L, rnd, sc);
    sc.bg = bg;

    // вода в розрізі
    const under = U.pixbuf(W, H), tint = U.pixbuf(W, H);
    for (let x = 0; x < W; x++) {
      const bot = Math.round(terr[x]);
      for (let y = L.waterY; y < bot; y++) {
        const d = U.clamp((y - L.waterY) / (L.depth + 4), 0, 1) * (th.water.length - 1);
        const i = Math.floor(d), f = d - i;
        under.set(x, y, f > U.bayer(x, y) ? th.water[Math.min(i + 1, th.water.length - 1)] : th.water[i]);
        tint.set(x, y, th.tint, Math.round(38 + 90 * U.clamp((y - L.waterY) / (L.depth + 4), 0, 1)));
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
        if (dd < 2) c = above ? (dd === 0 ? th.bankTop : th.bankTop2) : dd === 0 ? th.bed : th.bed2;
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
    for (let i = 0; i < 14; i++) {
      const x = Math.floor(L.fishMinX + rnd() * (W - L.fishMinX));
      const r = 1 + Math.floor(rnd() * 3), ty = terr[x];
      if (ty < L.waterY + 2) continue;
      disc(fgG, x, ty + 1, r, rnd() < 0.5 ? '#7a7a74' : '#8e8a7e');
      px(fgG, x - Math.floor(r / 2), ty + 1 - Math.floor(r / 2), '#a8a69a');
    }
    if (loc.theme === 'sea' || loc.theme === 'lagoon') {
      for (let i = 0; i < 6; i++) {
        const x = Math.floor(140 + rnd() * 170), y = Math.round(terr[x]);
        if (i < 2) { const c = i ? '#ff7a3a' : '#ffb03a'; px(fgG, x, y - 2, c); px(fgG, x - 1, y - 1, c); px(fgG, x, y - 1, c); px(fgG, x + 1, y - 1, c); px(fgG, x - 2, y, c); px(fgG, x + 2, y, c); px(fgG, x, y, c); }
        else { px(fgG, x, y - 1, '#fff0e0'); px(fgG, x + 1, y - 1, '#f0c8b0'); px(fgG, x, y, '#f0c8b0'); }
      }
    }
    if (loc.theme === 'sea') {
      const ax = 220, ay = Math.round(terr[220]);
      fgG.fillStyle = '#4a4a52';
      fgG.fillRect(ax, ay - 12, 2, 12); fgG.fillRect(ax - 4, ay - 3, 10, 2); fgG.fillRect(ax - 4, ay - 5, 2, 2); fgG.fillRect(ax + 4, ay - 5, 2, 2); fgG.fillRect(ax - 2, ay - 10, 6, 1);
      disc(fgG, ax + 0.5, ay - 13, 1.5, '#4a4a52');
    }
    if (loc.theme === 'river') fgG.drawImage(G.sprites.icon('boot'), 190, Math.round(terr[196]) - 9);
    if (loc.theme === 'river' || loc.theme === 'pond') { // затонула колода з мохом
      const lx = loc.theme === 'river' ? 236 : 210, ly = Math.round(terr[lx + 10]) - 3;
      for (let i = 0; i < 26; i++) { const y = ly + Math.round(i * 0.08); rect(fgG, lx + i, y - 2, 1, 4, i % 5 === 0 ? '#3a2a1a' : '#5a4028'); px(fgG, lx + i, y - 2, i % 3 ? '#4a7a3a' : '#6a9a4a'); }
      disc(fgG, lx + 26, ly + 2, 2, '#7a5a3a'); px(fgG, lx + 26, ly + 2, '#4a3220');
    }
    if (loc.theme === 'lake') { // уламок човна
      const bx = 226, by = Math.round(terr[236]);
      for (let i = 0; i < 24; i++) { const h = Math.round(6 - Math.abs(i - 12) * 0.35); rect(fgG, bx + i, by - h, 1, h, i % 6 === 0 ? '#3a2a1a' : '#5a3e26'); }
      rect(fgG, bx + 2, by - 7, 2, 2, '#5a3e26'); rect(fgG, bx + 11, by - 12, 1, 6, '#4a3220');
      for (let i = 0; i < 6; i++) px(fgG, bx + 4 + i * 3, by - 5, '#3e6a3a');
    }
    // корали
    if (th.amb.coral) {
      for (let i = 0; i < 10; i++) {
        const x = Math.floor(L.shoreX + 20 + rnd() * (W - L.shoreX - 24)), base = Math.round(terr[x]);
        const col = U.pick(['#ff6a8a', '#ff9a4a', '#b07aff', '#ffd23f', '#ff5a5a']);
        if (rnd() < 0.5) { // гіллястий корал
          const hgt = 6 + Math.floor(rnd() * 10);
          for (let k = 0; k < hgt; k++) { px(fgG, x, base - k, col); if (k % 3 === 2) { const s = k % 2 ? 1 : -1; for (let j = 1; j < 4; j++) px(fgG, x + s * j, base - k - j, col); } }
        } else { // мозковий корал
          disc(fgG, x, base - 1, 3, col);
          for (let k = -2; k <= 2; k++) px(fgG, x + k, base - 1 + ((k + 3) % 2), U.shade(col, -0.25));
        }
      }
    }
    world._reeds = [];
    th.paintFg(fgG, L, rnd, terr);
    sc.reeds = world._reeds.map((r) => Object.assign(r, { fr: reedFrames(r) }));
    world._reeds = null;
    sc.fg = fg;

    // горизонт: найвищий непрозорий піксель суходолу в кожній колонці (для зірок і місяця)
    sc.skyline = new Int16Array(W).fill(L.waterY);
    try {
      const d1 = bgG.getImageData(0, 0, W, H).data, d2 = fgG.getImageData(0, 0, W, H).data;
      for (let x = 0; x < W; x++) for (let y = 0; y < L.waterY; y++) {
        const i = (y * W + x) * 4 + 3;
        if (d1[i] > 0 || d2[i] > 0) { sc.skyline[x] = y; break; }
      }
    } catch (e) { /* залишаємо обрій */ }

    sc.weeds = [];
    for (let i = 0; i < 26; i++) {
      const x = Math.floor(L.fishMinX + 2 + rnd() * (W - L.fishMinX - 4));
      const base = Math.round(terr[x]);
      if (base < L.waterY + 6) continue;
      const w = { x, base, h: 4 + Math.floor(rnd() * Math.min(26, base - L.waterY - 4)), c: th.weeds[Math.floor(rnd() * th.weeds.length)], p: rnd() * 6 };
      w.fr = weedFrames(w);
      sc.weeds.push(w);
    }
    sc.lilies = [];
    if (th.amb.lily) for (const x of [150, 196, 238, 284]) sc.lilies.push({ x, flower: rnd() < 0.6 });
    sc.clouds = [];
    for (let i = 0; i < 14; i++) {
      const w = 18 + Math.floor(rnd() * 26);
      const r2 = U.rng(seed + i * 7);
      sc.clouds.push({ x: rnd() * W, y: 6 + rnd() * 40, v: 1 + rnd() * 2.5, spr: cloudSprite(r2, w, th.cloudPal), dark: cloudSprite(U.rng(seed + i * 7), w, ['#9aa2b0', '#7a8292']) });
    }
    sc.stars = [];
    for (let i = 0; i < 80; i++) sc.stars.push({ x: Math.floor(rnd() * W), y: Math.floor(rnd() * (L.waterY - 20)), p: rnd() * 6, b: rnd() < 0.2 });
    // туман: прозорість росте вдалину від героя
    const fogPb = U.pixbuf(W + 16, H);
    for (let y = 0; y < H; y++) for (let x = 0; x < W + 16; x++) {
      const vy = Math.exp(-Math.pow((y - L.waterY + 4) / 34, 2));
      const nx = U.fbm(x * 0.025 + y * 0.012, 77, 3);
      const far = U.clamp((x - 8 - L.anchorX + 10) / 200, 0.06, 1); // густішає вдалину від героя
      const a = vy * (0.35 + 0.65 * nx) * far;
      if (a > 0.06) fogPb.set(x, y, '#e6ecf0', Math.round(40 + 190 * Math.min(1, a) * (U.bayer(x, y) < 0.5 ? 1 : 0.85)));
    }
    sc.fog = fogPb.toCanvas();
    initAmbient(sc, rnd);
    sc.actors = th.actors ? th.actors(sc, U.rng(seed + 99)) : [];
    if (L.kind !== 'ice') {
      const [rc, rg] = U.canvas(W, 14);
      rg.translate(0, 14);
      rg.scale(1, -1);
      rg.drawImage(sc.bg, 0, L.waterY - 14, W, 14, 0, 0, W, 14);
      sc.refl = rc;
    }

    // мініатюра для мапи
    const [th1, thG] = U.canvas(W, H);
    thG.drawImage(sc.sky, 0, 0);
    for (let i = 0; i < th.clouds; i++) thG.drawImage(sc.clouds[i].spr, Math.round(sc.clouds[i].x), Math.round(sc.clouds[i].y));
    thG.drawImage(sc.bg, 0, 0);
    thG.drawImage(sc.under, 0, 0);
    thG.drawImage(sc.tint, 0, 0);
    thG.drawImage(sc.fg, 0, 0);
    sc.thumb = th1;
    return sc;
  };

  /* ---------- освітлення: час доби × погода ---------- */
  const LIGHT_KEYS = [[0, '#4a5890'], [0.19, '#4a5890'], [0.25, '#ffb28c'], [0.31, '#ffffff'], [0.69, '#ffffff'], [0.77, '#ff9c74'], [0.85, '#5c5c9a'], [0.9, '#4a5890'], [1, '#4a5890']];
  world.lightAt = (c) => {
    for (let i = 0; i < LIGHT_KEYS.length - 1; i++) {
      const [t0, c0] = LIGHT_KEYS[i], [t1, c1] = LIGHT_KEYS[i + 1];
      if (c >= t0 && c <= t1) return U.mix(c0, c1, (c - t0) / (t1 - t0 || 1));
    }
    return '#ffffff';
  };
  // env: { clock, wx, k, wind, light, night, twilight }
  world.env = (clock, wx, k, wind) => {
    const base = world.lightAt(clock);
    const W8 = G.WEATHER[wx] || G.WEATHER.clear;
    const wl = U.mix('#ffffff', W8.light, k);
    const a = U.hex2rgb(base), b = U.hex2rgb(wl);
    const light = U.rgb2hex((a[0] * b[0]) / 255, (a[1] * b[1]) / 255, (a[2] * b[2]) / 255);
    const lum = (0.299 * a[0] + 0.587 * a[1] + 0.114 * a[2]) / 255;
    const night = U.clamp((0.86 - lum) / 0.46, 0, 1);
    const twilight = U.clamp(1 - Math.abs(((clock < 0.5 ? 0.25 : 0.77) - clock) / 0.06), 0, 1);
    return { clock, wx, k, wind: wind || 0, light, night, twilight, W: W8 };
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
    amb.snow = []; amb.rain = []; amb.streaks = [];
    amb.boat = a.boat ? { x: 140, v: 3 } : null;
    amb.turtle = a.turtle ? { x: -20, y: L.waterY + 30, v: 6, t: 10 } : null;
    amb.jump = null;
    amb.jumpT = 8;
    amb.lightT = 5;
    amb.bolt = null;
    // качки, чапля, човен рибалки, водомірки
    amb.ducks = [];
    for (let i = 0; i < (a.ducks || 0); i++) amb.ducks.push({ x: L.anchorX + 60 + rnd() * 150, dir: rnd() < 0.5 ? -1 : 1, v: 2 + rnd() * 3, p: rnd() * 6, dive: 0, t: 4 + rnd() * 8 });
    amb.heron = a.heron ? { x: L.shoreX + 13, y: Math.round(sc.terr[L.shoreX + 13]), strike: 0, t: 6 } : null;
    amb.rowboat = a.rowboat ? { x: 200, v: 1.5 } : null;
    amb.striders = [];
    for (let i = 0; i < (a.striders || 0); i++) amb.striders.push({ x: L.anchorX + 20 + rnd() * 120, v: 0, t: rnd() * 2 });
    // зграйки мальків
    amb.schools = [];
    const cols = a.tropical ? ['#ffd23f', '#3ab0ff', '#ff7a3a', '#c070ff'] : ['#c8d4dc', '#a8b8c4'];
    for (let i = 0; i < (a.schools || 0); i++) {
      const sc0 = { x: L.fishMinX + 40 + rnd() * 160, y: L.waterY + 10 + rnd() * 30, vx: (rnd() < 0.5 ? -1 : 1) * 10, ty: 0, m: [] };
      const c = cols[i % cols.length];
      for (let k = 0; k < 6 + Math.floor(rnd() * 5); k++) sc0.m.push({ dx: (rnd() - 0.5) * 14, dy: (rnd() - 0.5) * 6, p: rnd() * 6, c });
      sc0.ty = sc0.y;
      amb.schools.push(sc0);
    }
    // раки й краби на дні, медузи
    amb.crawlers = [];
    for (let i = 0; i < (a.crayfish || 0); i++) amb.crawlers.push({ x: L.fishMinX + 60 + rnd() * 120, dir: 1, v: 2, t: 3, c: '#6a4a2a' });
    for (let i = 0; i < (a.crabs || 0); i++) amb.crawlers.push({ x: L.fishMinX + 60 + rnd() * 160, dir: 1, v: 5, t: 3, c: a.tropical ? '#ff6a3a' : '#c8582a', crab: true });
    amb.jellies = [];
    for (let i = 0; i < (a.jellies || 0); i++) amb.jellies.push({ x: 150 + rnd() * 150, y: L.waterY + 15 + rnd() * 25, p: rnd() * 6, vx: (rnd() - 0.5) * 2 });
    amb.dolphin = null;
    amb.dolT = 12;
    amb.smoke = [];
  }

  world.surfY = (sc, x, t, env) => {
    const L = sc.L;
    const a = (sc.th.amb.waves || 0.8) * (env && env.W.waves ? U.lerp(1, env.W.waves, env.k) : 1);
    return L.waterY - 1 + Math.round(Math.sin(x * 0.13 + t * 2.1) * 0.7 * a + Math.sin(x * 0.047 - t * 1.25) * 0.6 * a);
  };

  world.update = (sc, dt, t, env) => {
    const amb = sc.amb, L = sc.L, Wx = env.W, k = env.k;
    const windV = env.wind * 18;
    for (const c of sc.clouds) {
      c.x += (c.v + windV * 0.6) * dt;
      if (c.x > W + 10) c.x = -c.spr.width - 10;
      if (c.x < -c.spr.width - 12) c.x = W + 8;
    }
    for (const d of amb.dragon) {
      d.t -= dt;
      if (d.t <= 0) { d.tx = U.rand(L.fishMinX - 30, W - 10); d.ty = L.waterY - U.rand(5, 30); d.t = U.rand(0.6, 2.2); }
      d.x += (d.tx - d.x) * Math.min(1, dt * 3);
      d.y += (d.ty - d.y) * Math.min(1, dt * 3);
    }
    for (const b of amb.butter) {
      b.ph += dt * 8; b.x += (b.vx + windV) * dt; b.y += Math.sin(b.ph * 0.4) * dt * 8;
      if (b.x < -10) b.x = W + 5; if (b.x > W + 10) b.x = -5;
    }
    for (const b of amb.birds) { b.x += b.v * dt; b.ph += dt * 6; if (b.x > W + 20) { b.x = -20; b.y = 12 + Math.random() * 30; } }
    for (const b of amb.gulls) { b.x += (b.v + windV * 0.5) * dt; b.ph += dt * 5; if (b.x > W + 20) b.x = -20; if (b.x < -20) b.x = W + 20; }
    for (const f of amb.flies) {
      f.ph += dt;
      f.vx += U.rand(-20, 20) * dt; f.vy += U.rand(-20, 20) * dt;
      f.vx *= 0.97; f.vy *= 0.97;
      f.x += f.vx * dt; f.y += f.vy * dt;
      if (f.x < 0) f.vx = Math.abs(f.vx); if (f.x > W) f.vx = -Math.abs(f.vx);
      if (f.y < 30) f.vy = Math.abs(f.vy); if (f.y > L.waterY - 2) f.vy = -Math.abs(f.vy);
    }
    for (const d of amb.ducks) {
      d.t -= dt;
      if (d.dive > 0) { d.dive -= dt; if (d.dive <= 0) { d.x += d.dir * 10; G.fx.ripple(d.x, L.waterY); } }
      else {
        d.x += d.dir * d.v * dt;
        if (d.x < L.anchorX + 30 || d.x > W - 8) d.dir = -d.dir;
        if (d.t <= 0) { d.t = 6 + Math.random() * 10; if (Math.random() < 0.4) { d.dive = 2; G.fx.ripple(d.x, L.waterY); } else d.dir = Math.random() < 0.5 ? -1 : 1; }
      }
    }
    if (amb.heron) {
      const h = amb.heron;
      if (h.strike > 0) { h.strike -= dt; if (h.strike <= 0.3 && !h.splashed) { h.splashed = true; G.fx.splash(h.x + 9, L.waterY, 4); } }
      else { h.t -= dt; if (h.t <= 0) { h.strike = 0.6; h.splashed = false; h.t = 7 + Math.random() * 9; } }
    }
    if (amb.rowboat) { amb.rowboat.x += (amb.rowboat.v + env.wind * 2) * dt; if (amb.rowboat.x > W + 20) amb.rowboat.x = 150; if (amb.rowboat.x < 140) amb.rowboat.v = Math.abs(amb.rowboat.v); }
    for (const w of amb.striders) {
      w.t -= dt;
      if (w.t <= 0) { w.v = (Math.random() < 0.5 ? -1 : 1) * (20 + Math.random() * 20); w.t = 0.2 + Math.random() * 1.5; }
      w.x += w.v * dt; w.v *= Math.pow(0.02, dt);
      if (w.x < L.anchorX + 10) w.v = Math.abs(w.v); if (w.x > W - 6) w.v = -Math.abs(w.v);
    }
    for (const s of amb.schools) {
      s.x += s.vx * dt;
      if (Math.random() < dt * 0.3) s.ty = L.waterY + 8 + Math.random() * 30;
      s.y += (s.ty - s.y) * dt * 0.5;
      if (s.x < L.fishMinX + 20) s.vx = Math.abs(s.vx); if (s.x > W - 12) s.vx = -Math.abs(s.vx);
      // лякаються приманки й рибини на гачку
      const gm = G.game, th = gm.hooked || (gm.lure && gm.state === 'wait' ? gm.lure : null);
      if (th && Math.abs(th.x - s.x) < 18 && Math.abs((th.hy || th.y) - s.y) < 14) s.vx = (s.x > th.x ? 1 : -1) * 30;
      else s.vx = Math.sign(s.vx) * Math.max(8, Math.abs(s.vx) * (1 - dt));
    }
    for (const c of amb.crawlers) {
      c.t -= dt;
      if (c.t <= 0) { c.t = 2 + Math.random() * 5; c.dir = Math.random() < 0.5 ? -1 : 1; c.run = !c.crab && Math.random() < 0.25 ? 0.6 : 0; }
      const v = c.run > 0 ? -c.dir * 28 : c.dir * c.v;
      if (c.run > 0) c.run -= dt;
      c.x = U.clamp(c.x + v * dt, L.fishMinX + 20, W - 6);
    }
    for (const j of amb.jellies) { j.x += j.vx * dt + env.wind * dt; j.y += Math.sin(t * 0.8 + j.p) * dt * 2; if (j.x < 140 || j.x > W - 6) j.vx = -j.vx; }
    if (sc.th.amb.dolphins) {
      amb.dolT -= dt;
      if (!amb.dolphin && amb.dolT <= 0) { amb.dolphin = { x: U.rand(160, 260), dir: Math.random() < 0.5 ? -1 : 1, t: 0 }; amb.dolT = U.rand(14, 30); G.fx.splash(amb.dolphin.x, L.waterY, 5); }
      if (amb.dolphin) { amb.dolphin.t += dt; if (amb.dolphin.t > 1.1) { G.fx.splash(amb.dolphin.x + amb.dolphin.dir * 22, L.waterY, 6); amb.dolphin = null; } }
    }
    if (sc.th.amb.smoke) {
      if (Math.random() < dt * 4) amb.smoke.push({ x: 214, y: L.feetY - 27, r: 2, life: 1.6 });
      for (let i = amb.smoke.length - 1; i >= 0; i--) { const p = amb.smoke[i]; p.life -= dt * 0.5; p.y -= dt * 6; p.x += (env.wind * 10 + 1.5) * dt; if (p.life < 1) p.r = 3; if (p.life <= 0) amb.smoke.splice(i, 1); }
    }
    if (amb.boat) { amb.boat.x += (amb.boat.v + env.wind * 3) * dt; if (amb.boat.x > W + 30) amb.boat.x = -40; if (amb.boat.x < -45) amb.boat.x = W + 25; }
    if (amb.turtle) {
      const tu = amb.turtle;
      tu.t -= dt;
      if (tu.t <= 0) { tu.x += tu.v * dt; tu.y += Math.sin(t * 0.7) * dt * 3; if (tu.x > W + 20) { tu.x = L.shoreX; tu.y = L.waterY + U.rand(15, 40); tu.t = U.rand(15, 30); } }
    }
    if (sc.th.amb.jumpers) {
      amb.jumpT -= dt;
      if (!amb.jump && amb.jumpT <= 0) { amb.jump = { x: U.rand(L.fishMinX + 40, W - 20), t: 0, dir: U.chance(0.5) ? 1 : -1 }; amb.jumpT = U.rand(8, 18); G.fx.splash(amb.jump.x, L.waterY, 4); }
      if (amb.jump) { amb.jump.t += dt; if (amb.jump.t > 0.8) { G.fx.splash(amb.jump.x + amb.jump.dir * 10, L.waterY, 5); G.fx.ripple(amb.jump.x + amb.jump.dir * 10, L.waterY); amb.jump = null; } }
    }
    // опади
    const rainN = (Wx.rain || 0) * k;
    for (let i = 0; i < rainN * dt * 60; i++) amb.rain.push({ x: Math.random() * (W + 80) - 40, y: -4, v: 150 + Math.random() * 70 + (Wx.waves ? 40 : 0) });
    if (rainN > 0 && Math.random() < rainN * dt * 8) G.fx.ripple(U.rand(L.fishMinX, W), L.waterY, 0.6);
    for (let i = amb.rain.length - 1; i >= 0; i--) {
      const r = amb.rain[i];
      r.y += r.v * dt; r.x += (windV * 2.5 - r.v * 0.15) * dt;
      if (r.y > (r.x > sc.waterStart ? L.waterY - 1 : sc.terr[U.clamp(Math.round(r.x), 0, W - 1)])) amb.rain.splice(i, 1);
    }
    const snowN = (Wx.snow || 0) * k;
    if (amb.snow.length < snowN * 25) amb.snow.push({ x: Math.random() * W, y: -2, v: 8 + Math.random() * 14, ph: Math.random() * 6 });
    for (let i = amb.snow.length - 1; i >= 0; i--) {
      const s = amb.snow[i];
      s.y += s.v * dt; s.x += (Math.sin(t + s.ph) * 6 + windV) * dt;
      if (s.x > W) s.x -= W; if (s.x < 0) s.x += W;
      if (s.y > H) { if (amb.snow.length > snowN * 25) amb.snow.splice(i, 1); else { s.y = -2; s.x = Math.random() * W; } }
    }
    if (Math.abs(env.wind) > 0.3 && Math.random() < Math.abs(env.wind) * dt * 10) amb.streaks.push({ x: env.wind > 0 ? -20 : W + 20, y: U.rand(10, L.waterY - 10), v: windV * 6, l: U.randi(8, 18) });
    for (let i = amb.streaks.length - 1; i >= 0; i--) { const s = amb.streaks[i]; s.x += s.v * dt; if (s.x > W + 30 || s.x < -30) amb.streaks.splice(i, 1); }
    // блискавка
    if (Wx === G.WEATHER.storm && k > 0.5) {
      amb.lightT -= dt;
      if (amb.lightT <= 0) {
        amb.lightT = U.rand(4, 11);
        const x = U.rand(120, 310);
        const seg = [[x, 0]];
        let cx = x;
        for (let y = 6; y < L.waterY - 10; y += U.randi(4, 8)) { cx += U.rand(-6, 6); seg.push([cx, y]); }
        amb.bolt = { seg, t: 0.22 };
        G.fx.flash = Math.max(G.fx.flash, 0.85);
        setTimeout(() => G.audio.play('thunder'), U.rand(250, 1100));
      }
    }
    if (amb.bolt) { amb.bolt.t -= dt; if (amb.bolt.t <= 0) amb.bolt = null; }
    for (const a of sc.actors) if (a.update) a.update(sc, dt, t, env);
  };

  /* ---------- малювання ---------- */
  world.drawSky = (g, sc, t, env) => {
    const L = sc.L;
    g.drawImage(sc.sky, 0, 0);
    if (env.twilight > 0.02) { g.globalAlpha = env.twilight * 0.85; g.drawImage(sc.glow, 0, 0); g.globalAlpha = 1; }
    // сонце (за суходолом)
    const c = env.clock;
    if (c > 0.19 && c < 0.81) {
      const k = (c - 0.2) / 0.6, hy = L.waterY - 4;
      const x = 18 + k * 284, y = hy - Math.sin(Math.PI * U.clamp(k, 0, 1)) * (hy - 16);
      const low = 1 - Math.sin(Math.PI * U.clamp(k, 0, 1));
      const alpha = 1 - env.k * ((env.W.clouds || 0) > 6 ? 0.8 : 0.3);
      g.globalAlpha = U.clamp(alpha, 0.15, 1);
      disc(g, x, y, 10 + low * 4, low > 0.6 ? '#ffb070' : '#fff0b8');
      disc(g, x, y, 7 + low * 3, low > 0.6 ? '#ffd090' : '#fffbe6');
      g.globalAlpha = 1;
    }
    // хмари: у негоду їх більше і вони темніші
    const n = Math.min(sc.clouds.length, Math.round(sc.th.clouds + (env.W.clouds || 0) * env.k));
    const dark = env.wx === 'storm' || env.wx === 'rain' ? env.k : 0;
    for (let i = 0; i < n; i++) {
      const cl = sc.clouds[i];
      g.drawImage(cl.spr, Math.round(cl.x), Math.round(cl.y));
      if (dark > 0) { g.globalAlpha = dark * (env.wx === 'storm' ? 0.95 : 0.6); g.drawImage(cl.dark, Math.round(cl.x), Math.round(cl.y)); g.globalAlpha = 1; }
    }
    if (sc.amb.bolt) {
      g.fillStyle = '#ffffff';
      const s = sc.amb.bolt.seg;
      for (let i = 0; i < s.length - 1; i++) {
        const [x0, y0] = s[i], [x1, y1] = s[i + 1];
        const steps = Math.ceil(Math.abs(y1 - y0));
        for (let j = 0; j <= steps; j++) g.fillRect(Math.round(x0 + ((x1 - x0) * j) / steps), Math.round(y0 + ((y1 - y0) * j) / steps), 1, 1);
      }
    }
  };

  world.drawBack = (g, sc, t, env) => {
    const L = sc.L, amb = sc.amb;
    for (const b of amb.birds) {
      const f = Math.sin(b.ph) > 0, x = Math.round(b.x), y = Math.round(b.y), c = '#3a4a5a';
      px(g, x, y, c); px(g, x - 1, y - (f ? 1 : 0), c); px(g, x + 1, y - (f ? 1 : 0), c); px(g, x - 2, y - (f ? 1 : -1), c); px(g, x + 2, y - (f ? 1 : -1), c);
    }
    g.drawImage(sc.bg, 0, 0);
    drawActors(g, sc, 'bg', t, env);
    for (const s of amb.smoke || []) { g.globalAlpha = Math.min(0.7, s.life); rect(g, s.x, s.y, s.r, s.r, '#d8dce4'); }
    g.globalAlpha = 1;
    if (amb.rowboat) {
      const b = amb.rowboat, x = Math.round(b.x), y = L.waterY - 2 + Math.round(Math.sin(t * 1.2));
      rect(g, x, y, 12, 2, '#6a4a2a'); rect(g, x + 1, y + 2, 10, 1, '#4a3220');
      rect(g, x + 5, y - 5, 3, 5, '#3a6a9a'); rect(g, x + 5, y - 7, 3, 2, '#e8b890'); rect(g, x + 4, y - 8, 5, 1, '#d8c070');
      for (let i = 0; i < 9; i++) px(g, x + 8 + i, y - 6 - i * 0.6, '#3a2a1a');
    }
    if (amb.dolphin) {
      const d = amb.dolphin, k = d.t / 1.1, x = Math.round(d.x + d.dir * 22 * k), y = Math.round(L.waterY - 1 - Math.sin(k * Math.PI) * 10);
      rect(g, x - 4, y, 9, 2, '#5a6a7a'); rect(g, x - 3, y + 2, 7, 1, '#c8d0d8'); px(g, x + 5 * d.dir, y + 1, '#5a6a7a'); px(g, x, y - 1, '#4a5a6a'); px(g, x - 5 * d.dir, y - 1, '#4a5a6a');
    }
    if (amb.boat) {
      const x = Math.round(amb.boat.x), y = L.waterY - 2 + Math.round(Math.sin(t * 1.5) * (env.W.waves ? 1.5 : 1));
      rect(g, x, y, 14, 2, '#7a4a2a'); rect(g, x + 1, y + 2, 12, 1, '#5a3420');
      for (let i = 0; i < 10; i++) rect(g, x + 6, y - 1 - i, 1 + Math.floor(i * 0.6), 1, '#ffffff');
      rect(g, x + 6, y - 12, 1, 11, '#5a3420');
    }
    g.drawImage(sc.under, 0, 0);
    // промені під водою (вдень)
    const day = 1 - env.night;
    if (day > 0.2) {
      g.save();
      g.globalAlpha = 0.07 * day * (1 - env.k * 0.6);
      g.fillStyle = '#ffffff';
      const x0s = L.kind === 'ice' ? [L.holeX - 4] : [0, 1, 2, 3].map((i) => ((i * 97 + t * 5) % 400) - 40);
      for (const x0 of x0s) { g.beginPath(); g.moveTo(x0, L.waterY); g.lineTo(x0 + 8, L.waterY); g.lineTo(x0 + 34, H); g.lineTo(x0 + 6, H); g.closePath(); g.fill(); }
      g.restore();
    }
    const lowQ = G.Q && G.Q.low;
    // каустика: сонячні «сітки» світла, що грають під самою поверхнею
    if (!lowQ && day > 0.3 && L.kind !== 'ice') {
      const a0 = 0.16 * day * (1 - env.k * 0.7);
      g.fillStyle = '#ffffff';
      for (let y = L.waterY + 2; y < L.waterY + 18; y++) {
        const dk = 1 - (y - L.waterY) / 18;
        g.globalAlpha = a0 * dk;
        const sy = Math.sin(y * 0.5 + t * 0.9) * 1.5;
        for (let x = sc.waterStart; x < W; x++) {
          const v = Math.sin(x * 0.23 + t * 1.5 + sy) + Math.sin(x * 0.11 - t * 1.05 + y * 0.31);
          if (v > 1.5) g.fillRect(x, y, 1, 1);
        }
      }
      g.globalAlpha = 1;
    }
    for (const w of sc.weeds) {
      const i = lowQ ? 0 : Math.floor((((t * 1.3 + w.p) / (Math.PI * 2)) % 1) * 8 + 8) % 8;
      g.drawImage(w.fr[i], w.x - 6, w.base - w.h);
    }
    if (amb.turtle && amb.turtle.t <= 0) {
      const tx = Math.round(amb.turtle.x), ty = Math.round(amb.turtle.y), f = Math.sin(t * 4) > 0;
      rect(g, tx - 4, ty - 2, 8, 4, '#3a7a4a'); rect(g, tx - 3, ty - 3, 6, 1, '#4a9a5a');
      px(g, tx - 2, ty - 1, '#2a5a3a'); px(g, tx + 1, ty - 1, '#2a5a3a');
      rect(g, tx + 4, ty - 1, 3, 2, '#8ab86a'); px(g, tx + 6, ty - 1, '#121212');
      px(g, tx - 3, ty + 2 + (f ? 1 : 0), '#8ab86a'); px(g, tx + 2, ty + 2 + (f ? 0 : 1), '#8ab86a'); px(g, tx - 5, ty, '#8ab86a');
    }
    if (amb.jump) {
      const j = amb.jump, k = j.t / 0.8;
      const fx = j.x + j.dir * 10 * k, fy = L.waterY - 4 * 12 * k * (1 - k);
      g.fillStyle = '#4a6070';
      g.fillRect(Math.round(fx - 3), Math.round(fy), 6, 2);
      px(g, fx - j.dir * 4, fy - 1, '#4a6070'); px(g, fx - j.dir * 4, fy + 2, '#4a6070');
    }
  };

  world.drawWaterFront = (g, sc, t, env) => {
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
    // віддзеркалення берега й дерев на воді
    if (!(G.Q && G.Q.low) && sc.refl) {
      g.globalAlpha = 0.22 * (1 - env.k * 0.5);
      for (let i = 0; i < 14; i += 2) g.drawImage(sc.refl, 0, i, W, 2, Math.round(Math.sin(t * 2 + i * 0.7) * (1 + i * 0.08)), L.waterY + i, W, 2);
      g.globalAlpha = 1;
    }
    const top = th.water[0], ys = world._ys || (world._ys = new Int16Array(W));
    for (let x = sc.waterStart; x < W; x++) ys[x] = world.surfY(sc, x, t, env);
    g.fillStyle = top;
    for (let x = sc.waterStart; x < W; x++) if (ys[x] < L.waterY) g.fillRect(x, ys[x], 1, L.waterY - ys[x]);
    g.fillStyle = th.surf;
    for (let x = sc.waterStart; x < W; x++) g.fillRect(x, ys[x], 1, 1);
    g.fillStyle = '#ffffff';
    const ft = Math.floor(t * 6), f9 = Math.floor(t * 9), waves = env.W.waves && env.k > 0.5;
    for (let x = sc.waterStart; x < W; x++) {
      if ((x * 7 + ft) % 23 === 0) g.fillRect(x, ys[x], 1, 1);
      if (waves && (x * 13 + f9) % 37 === 0) g.fillRect(x, ys[x] - 1, 1, 1);
    }
    // водомірки
    for (const w of sc.amb.striders || []) {
      const y = ys[Math.round(U.clamp(w.x, 0, W - 1))] - 1;
      px(g, w.x, y, '#2a2a2a'); px(g, w.x - 2, y + 1, '#6a6a6a'); px(g, w.x + 2, y + 1, '#6a6a6a');
      if (w.v !== 0 && Math.sin(t * 20) > 0) { px(g, w.x - 3, y + 1, '#ffffff'); }
    }
    for (const l of sc.lilies) {
      const y = world.surfY(sc, l.x, t, env);
      rect(g, l.x - 4, y - 1, 9, 2, '#2f7a3a'); rect(g, l.x - 3, y - 2, 7, 1, '#3f9a48'); px(g, l.x, y - 1, '#1f5a2a');
      if (l.flower) { px(g, l.x + 1, y - 3, '#ffffff'); px(g, l.x, y - 3, '#ffb0d0'); px(g, l.x + 2, y - 3, '#ffb0d0'); px(g, l.x + 1, y - 4, '#ffb0d0'); }
    }
    drawActors(g, sc, 'surface', t, env);
    if (sc.th.amb.frog && sc.lilies.length) {
      const l = sc.lilies[1];
      const y = world.surfY(sc, l.x, t, env) - 3;
      const blink = Math.sin(t * 0.7) > 0.97;
      rect(g, l.x - 2, y, 5, 2, '#4aa84a'); px(g, l.x - 2, y - 1, blink ? '#4aa84a' : '#e8f08a'); px(g, l.x + 2, y - 1, blink ? '#4aa84a' : '#e8f08a');
    }
  };

  world.drawFore = (g, sc, t, env) => {
    g.drawImage(sc.fg, 0, 0);
    const lowQ = G.Q && G.Q.low, wind = env ? env.wind : 0, amb = sc.amb;
    for (const r of sc.reeds) {
      const sway = lowQ ? 0 : Math.sin(t * 1.4 + r.p) * 0.9;
      const lean = Math.round(U.clamp(sway + wind * 2.4, -3, 3));
      g.drawImage(r.fr[lean + 3], r.x - 4, r.base - r.h - 5);
    }
    if (amb.heron) drawHeron(g, amb.heron, t);
    for (const d of amb.ducks || []) drawDuck(g, d, sc, t, env);
  };
  function drawHeron(g, h, t) {
    const x = Math.round(h.x), y = Math.round(h.y);
    // ноги в мілководді
    rect(g, x, y - 9, 1, 9, '#8a8070'); rect(g, x + 2, y - 9, 1, 9, '#8a8070');
    // тулуб
    rect(g, x - 3, y - 16, 8, 6, '#9aa4b0'); rect(g, x - 4, y - 14, 3, 4, '#6a7480'); rect(g, x - 2, y - 11, 6, 1, '#7a8490');
    const strike = h.strike > 0 ? Math.sin((1 - h.strike / 0.6) * Math.PI) : 0;
    // шия і голова
    const nx = x + 4 + Math.round(strike * 5), ny = y - 24 + Math.round(strike * 12);
    for (let i = 0; i < 8; i++) px(g, x + 3 + ((nx - x - 3) * i) / 8, y - 16 + ((ny - y + 16) * i) / 8, '#dfe6ec');
    rect(g, nx - 1, ny - 1, 3, 2, '#eef2f4'); px(g, nx - 1, ny - 2, '#2a2a2a');
    rect(g, nx + 2, ny, 4, 1, '#e8b03a'); px(g, nx, ny - 1, '#121212');
  }
  function drawDuck(g, d, sc, t, env) {
    if (d.dive > 0) return;
    const sy = world.surfY(sc, Math.round(d.x), t, env);
    const x = Math.round(d.x), y = sy - 2 + (Math.sin(t * 3 + d.p) > 0.6 ? 1 : 0), f = d.dir;
    rect(g, x - 3, y, 7, 3, '#7a5a3a'); rect(g, x - 2, y + 2, 5, 1, '#5a4028'); px(g, x - 3 * f, y, '#e8e8e8');
    rect(g, x - 2 * f, y - 1, 3, 1, '#8a6a48');
    const hx = x + 3 * f;
    rect(g, hx - 1, y - 3, 2, 3, '#2e7a3a'); px(g, hx, y - 1, '#ffffff');
    px(g, hx + f, y - 2, '#e8a020'); px(g, hx + (f > 0 ? 0 : -1), y - 3, '#121212');
  }
  // Підводне життя: мальки, раки, краби, медузи
  world.drawUnderLife = (g, sc, t, env) => {
    const amb = sc.amb, vis = (x) => world.fishVis(sc, x, env);
    // завислі в товщі води частинки й планктон (повільно дрейфують, мерехтять)
    if (!(G.Q && G.Q.low) && sc.L.kind !== 'ice') {
      if (!sc.motes) { sc.motes = []; for (let i = 0; i < 28; i++) sc.motes.push({ x: sc.L.fishMinX + Math.random() * (W - sc.L.fishMinX), y: sc.L.waterY + 4 + Math.random() * sc.L.depth, p: Math.random() * 6 }); }
      const night = env.night > 0.4, sea = sc.th.amb.sparkles || sc.th.amb.waves;
      g.fillStyle = night && sea ? '#7af0ff' : '#e8f4f0';
      for (const m of sc.motes) {
        const x = m.x + Math.sin(t * 0.3 + m.p) * 6 + ((t * (1.5 + env.wind * 4) + m.p * 30) % 40) - 20, y = m.y + Math.sin(t * 0.5 + m.p * 2) * 3;
        const bot = sc.terr[U.clamp(Math.round(x), 0, W - 1)];
        if (y > bot - 2 || x < sc.L.fishMinX) continue;
        g.globalAlpha = (0.18 + 0.2 * (0.5 + 0.5 * Math.sin(t * 2 + m.p * 5))) * (night && sea ? 1.6 : 1);
        g.fillRect(Math.round(x), Math.round(y), 1, 1);
      }
      g.globalAlpha = 1;
    }
    for (const s of amb.schools || []) {
      for (const m of s.m) {
        const x = Math.round(s.x + m.dx + Math.sin(t * 2 + m.p) * 1.5), y = Math.round(s.y + m.dy + Math.cos(t * 1.7 + m.p));
        g.globalAlpha = vis(x) * 0.95;
        g.fillStyle = m.c; g.fillRect(x, y, 2, 1);
        g.fillStyle = '#ffffff'; g.fillRect(s.vx > 0 ? x + 1 : x, y, 1, 1);
      }
    }
    g.globalAlpha = 1;
    for (const c of amb.crawlers || []) {
      const x = Math.round(c.x), y = Math.round(sc.terr[U.clamp(x, 0, W - 1)]) - 2, legs = Math.sin(t * 14) > 0;
      if (c.crab) {
        rect(g, x - 2, y - 1, 5, 2, c.c); px(g, x - 1, y - 2, '#121212'); px(g, x + 1, y - 2, '#121212');
        px(g, x - 3, y - 2, c.c); px(g, x + 3, y - 2, c.c); px(g, x - 2, y + 1 - (legs ? 1 : 0), U.shade(c.c, -0.3)); px(g, x + 2, y + (legs ? 1 : 0), U.shade(c.c, -0.3));
      } else {
        const f = c.dir;
        rect(g, x - 3, y, 6, 2, c.c); px(g, x - 3 * f, y + 1, U.shade(c.c, -0.3));
        rect(g, x + 3 * f - (f < 0 ? 1 : 0), y - 1, 2, 2, U.shade(c.c, 0.1)); px(g, x + 2 * f, y - 1, '#121212');
        px(g, x + (legs ? -1 : 0), y + 2, U.shade(c.c, -0.3)); px(g, x + (legs ? 1 : 2), y + 2, U.shade(c.c, -0.3));
      }
    }
    for (const j of amb.jellies || []) {
      const x = Math.round(j.x), y = Math.round(j.y), pulse = Math.sin(t * 3 + j.p) > 0;
      g.globalAlpha = 0.75 * vis(x);
      rect(g, x - 3, y, 7, 2, '#f0c8e8'); rect(g, x - 2, y - 1, 5, 1, '#f8e0f4'); if (pulse) rect(g, x - 4, y + 1, 9, 1, '#e8b0d8');
      for (let k = -2; k <= 2; k += 2) for (let i = 2; i < 7; i++) px(g, x + k + Math.round(Math.sin(t * 2 + i + k) * 0.6), y + i, '#e8b0d8');
      g.globalAlpha = 1;
    }
    drawActors(g, sc, 'under', t, env);
  };

  world.drawAmbientFront = (g, sc, t, env) => {
    const amb = sc.amb;
    drawActors(g, sc, 'front', t, env);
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
  };

  // Після множення світла: зірки, місяць, вогники, туман, опади
  world.drawLight = (g, sc, t, env) => {
    const L = sc.L, amb = sc.amb;
    // знімок сцени до затемнення — щоб ліхтар повертав справжні кольори поруч із собою
    const n0 = env.night;
    if (n0 > 0.2 && !(G.Q && G.Q.low)) {
      if (!world._snap) world._snap = U.canvas(W, H);
      const [, sg2] = world._snap;
      sg2.clearRect(0, 0, W, H);
      sg2.drawImage(g.canvas, 0, 0);
    }
    // множимо колір сцени
    if (env.light !== '#ffffff') {
      g.globalCompositeOperation = 'multiply';
      g.fillStyle = env.light;
      g.fillRect(0, 0, W, H);
      g.globalCompositeOperation = 'source-over';
    }
    const n = env.night, clear = 1 - env.k * ((env.W.clouds || 0) > 4 ? 0.9 : env.wx === 'fog' ? 0.7 : 0);
    // зірки та місяць — лише там, де небо
    if (n > 0.15 && clear > 0.1) {
      g.globalAlpha = n * clear;
      for (const s of sc.stars) {
        if (s.y >= sc.skyline[s.x] - 1) continue;
        const tw = Math.sin(t * 2 + s.p);
        if (tw < -0.3) continue;
        g.fillStyle = s.b && tw > 0.6 ? '#ffffff' : '#a8b4e0';
        g.fillRect(s.x, s.y, 1, 1);
        if (s.b && tw > 0.85) { g.fillStyle = '#6a78b0'; g.fillRect(s.x - 1, s.y, 1, 1); g.fillRect(s.x + 1, s.y, 1, 1); }
      }
      g.globalAlpha = 1;
      const c = env.clock;
      const mk = (((c - 0.78) % 1) + 1) % 1 / 0.44;
      if (mk <= 1) {
        const hy = L.waterY - 4;
        const mx = Math.round(18 + mk * 284), my = Math.round(hy - Math.sin(Math.PI * mk) * (hy - 18));
        g.globalAlpha = U.clamp(n * 1.2, 0, 1) * clear;
        const ms = moonSprite(G.game.moonPhase ? G.game.moonPhase() : 4);
        // місяць видно лише над лінією горизонту: обрізаємо по колонках
        for (let x = 0; x < 13; x++) {
          const xx = mx - 6 + x;
          if (xx < 0 || xx >= W) continue;
          const hcut = Math.min(13, sc.skyline[xx] - (my - 6));
          if (hcut > 0) g.drawImage(ms, x, 0, 1, hcut, xx, my - 6, 1, hcut);
        }
        g.globalAlpha = 1;
      }
    }
    drawActors(g, sc, 'sky', t, env);
    // перефарбування світлом ліхтаря (реальні кольори в колі світла)
    if (n > 0.2 && G.game.L && !(G.Q && G.Q.low)) {
      const hl = sc.th.amb.torch ? { x: L.heroX - 21, y: L.feetY - 16 } : { x: G.game.L.heroX - 16, y: L.feetY - 14 };
      relight(g, hl.x, hl.y, 34, n * 0.88);
    }
    // вогні: ліхтарі, вікна, смолоскипи, маяк
    if (n > 0.2) {
      g.globalCompositeOperation = 'lighter';
      const lights = sc.lights.slice();
      if (!sc.th.amb.torch) lights.push({ x: G.game.L ? G.game.L.heroX - 18 : 40, y: L.feetY - 6, r: 14, c: '#ffb05a', lantern: true });
      for (const lt of lights) {
        const fl = lt.torch ? 0.85 + Math.sin(t * 13) * 0.1 + Math.sin(t * 7.3) * 0.05 : 1;
        const gs = glowSprite(lt.r, lt.c);
        g.globalAlpha = Math.min(1, n * fl);
        g.drawImage(gs, Math.round(lt.x - gs.width / 2), Math.round(lt.y - gs.height / 2));
        if (lt.win) { g.globalAlpha = n; rect(g, lt.win[0], lt.win[1], lt.win[2], lt.win[3], '#ffd86a'); }
      }
      if (sc.th.amb.beacon) {
        const ang = t * 1.2;
        g.globalAlpha = 0.2 * n;
        const bx = 286, by = L.waterY - 42;
        for (let i = 0; i < 70; i++) { const ex = bx + Math.cos(ang) * i * 2, ey = by + Math.sin(ang) * i * 0.3; rect(g, ex, ey, 2, 2 + i * 0.05, '#fff6a0'); }
      }
      g.globalAlpha = 1;
      g.globalCompositeOperation = 'source-over';
    }
    // ліхтарик біля героя (малюємо поверх, щоб світився)
    if (n > 0.2 && !sc.th.amb.torch && G.game.L) {
      const lx = G.game.L.heroX - 20, ly = L.feetY;
      rect(g, lx, ly - 7, 5, 6, '#2a2a2a'); rect(g, lx + 1, ly - 6, 3, 4, '#ffd86a'); rect(g, lx + 1, ly - 9, 3, 2, '#2a2a2a');
    }
    if (sc.th.amb.torch && n > 0.2) {
      const tx = L.heroX - 21, ty = L.feetY - 17, f = Math.sin(t * 15) > 0;
      px(g, tx, ty, '#ffd23f'); px(g, tx + 1, ty - (f ? 1 : 0), '#ff8a1a'); px(g, tx, ty - 1, '#ff5a1a'); px(g, tx + 1, ty + 1, '#ffe680');
    }
    // світлячки й світний планктон уночі
    if (n > 0.35) {
      for (const f of amb.flies) {
        const a = 0.5 + 0.5 * Math.sin(f.ph * 3);
        if (a > 0.25) { g.globalAlpha = a * 0.35 * n; disc(g, f.x, f.y, 2, '#c8ff6a'); g.globalAlpha = a * n; px(g, f.x, f.y, '#f0ffb0'); }
      }
      g.globalAlpha = 1;
      if (sc.th.amb.sparkles && Math.random() < 0.6) G.fx.sparkle(U.rand(L.fishMinX, W), U.rand(L.waterY + 2, L.waterY + 50), '#6af0ff');
    } else if (sc.th.amb.sparkles && Math.random() < 0.2) G.fx.sparkle(U.rand(L.fishMinX, W), U.rand(L.waterY - 2, L.waterY + 30), '#ffffff');
    drawActors(g, sc, 'glow', t, env);
    // туман
    if (env.wx === 'fog' && env.k > 0.01) {
      g.globalAlpha = env.k * 0.9;
      g.drawImage(sc.fog, Math.round(-8 + Math.sin(t * 0.25) * 8), 0);
      g.globalAlpha = 1;
    }
    // опади й вітер
    if (amb.rain.length) {
      g.fillStyle = 'rgba(200,215,240,0.55)';
      const sl = env.wind > 0.3 ? 1 : env.wind < -0.3 ? -1 : 0;
      for (const r of amb.rain) { g.fillRect(Math.round(r.x), Math.round(r.y), 1, 2); g.fillRect(Math.round(r.x) + sl, Math.round(r.y) + 2, 1, 2); }
    }
    for (const s of amb.snow) px(g, s.x, s.y, s.v > 16 ? '#ffffff' : '#e6eef8');
    if (amb.streaks.length) {
      g.fillStyle = 'rgba(255,255,255,0.35)';
      for (const s of amb.streaks) g.fillRect(Math.round(s.x), Math.round(s.y), s.l, 1);
    }
    // спалах блискавки
    if (G.fx.flash > 0) { g.fillStyle = 'rgba(235,240,255,' + (G.fx.flash * 0.55).toFixed(3) + ')'; g.fillRect(0, 0, W, H); }
  };

  // Місяць із фазою: 0 — молодик, 4 — повня. Неосвітлена частина ледь видна («попелясте світло»)
  const moonSpr = [];
  function moonSprite(phase) {
    phase = ((phase | 0) % 8 + 8) % 8;
    if (moonSpr[phase]) return moonSpr[phase];
    const [c, g] = U.canvas(13, 13);
    const k = Math.cos((phase / 8) * Math.PI * 2);
    for (let y = -6; y <= 6; y++) for (let x = -6; x <= 6; x++) {
      if (x * x + y * y > 38) continue;
      const r = Math.sqrt(Math.max(0, 38 - y * y));
      const lit = phase === 4 || (phase !== 0 && (phase < 4 ? x + 0.5 > k * r : x - 0.5 < -k * r));
      let col = '#f4eed0';
      if ((x + 2) * (x + 2) + (y + 1) * (y + 1) < 3 || (x - 2) * (x - 2) + (y - 2) * (y - 2) < 2) col = '#d8d0b0';
      if (!lit) col = '#3a4066';
      px(g, x + 6, y + 6, col);
    }
    return (moonSpr[phase] = c);
  }
  const masks = {};
  function lightMask(r) {
    if (masks[r]) return masks[r];
    const d = r * 2 + 1, pb = U.pixbuf(d, d);
    for (let y = 0; y < d; y++) for (let x = 0; x < d; x++) {
      const q = Math.hypot(x - r, y - r) / r;
      if (q >= 1) continue;
      const a = Math.pow(1 - q, 0.9);
      const lv = Math.min(1, Math.floor(a * 5 + U.bayer(x, y)) / 4); // ступінчасто, по-піксельному
      if (lv > 0) pb.set(x, y, '#ffffff', Math.round(lv * 255));
    }
    return (masks[r] = pb.toCanvas());
  }
  function relight(g, x, y, r, a) {
    if (!world._snap) return;
    if (!world._tmp) world._tmp = U.canvas(W, H);
    const [tc, tg] = world._tmp;
    tg.globalCompositeOperation = 'source-over';
    tg.clearRect(0, 0, W, H);
    tg.drawImage(world._snap[0], 0, 0);
    const m = lightMask(r);
    tg.globalCompositeOperation = 'destination-in';
    tg.drawImage(m, Math.round(x - r), Math.round(y - r));
    tg.globalCompositeOperation = 'source-over';
    g.save();
    g.setTransform(1, 0, 0, 1, 0, 0);
    g.globalAlpha = a;
    g.drawImage(tc, 0, 0);
    g.restore();
  }

  // Наскільки видно рибу в тумані (1 — повністю)
  world.fishVis = (sc, x, env) => (env.wx === 'fog' ? U.clamp(1 - env.k * U.clamp((x - sc.L.anchorX - 30) / 150, 0, 0.85), 0.15, 1) : 1);
})();

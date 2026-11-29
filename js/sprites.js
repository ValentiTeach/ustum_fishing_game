/* Піксель-арт: герой, процедурні риби, іконки */
(function () {
  'use strict';
  const G = window.G, U = G.U;
  const S = (G.sprites = {});

  S.fromMap = (rows, pal, scale = 1) => {
    const h = rows.length;
    const w = Math.max(...rows.map((r) => r.length));
    const [c, g] = U.canvas(w * scale, h * scale);
    for (let y = 0; y < h; y++) {
      for (let x = 0; x < rows[y].length; x++) {
        const ch = rows[y][x];
        if (ch === '.' || ch === ' ') continue;
        const col = pal[ch];
        if (!col) continue;
        g.fillStyle = col;
        g.fillRect(x * scale, y * scale, scale, scale);
      }
    }
    return c;
  };

  /* ================= ГЕРОЙ =================
     Хлопчик з фото: світле волосся з чубчиком, сіра футболка з принтом,
     джинсові шорти з червоним ярличком, кросівки. Ширина 16, висота 31.  */
  const HERO = [
    '.....oooooo.....',
    '...ooHHHHHHoo...',
    '..oHHLLHHHHHHo..',
    '..oHLLHHHHHHHo..',
    '.oHHHHHHHHHHhHo.',
    '.oHHHhHHHHHhHho.',
    '.ohHHSHHSHHSHho.',
    '.osSSSSSSSSSSso.',
    '.oSSWESSSSWESSo.',
    'SoSSEESSSSEESSoS',
    '.osrSSSsSSSSrso.',
    '.osSSMSSSSMSSso.',
    '..osSSMMMMSSso..',
    '...oosSSSSsoo...',
    '.....osSSso.....',
    '..ooTTTTTTTToo..',
    '.oTTTTTTTTTTTTo.',
    '.otTPPTpTTPPTto.',
    '.otTPTpppTPTTto.',
    '.otTPPTpTPPTTto.',
    '.otTPTpTpPTPTto.',
    '.otTTTTTTTTTTto.',
    '..otTTTTTTTTto..',
    '..oJJJJJJJJJJo..',
    '..oJJJJJJJJRJo..',
    '..ojJJJjjJJJjo..',
    '..oJJJJooJJJJo..',
    '...osSo..osSo...',
    '...oSSo..oSSo...',
    '..oKKKo..oKKKo..',
    '..okkKKo.okkKKo.'
  ];
  const HERO_PAL = {
    o: '#2a1c16', H: '#f1d27a', h: '#c99d3e', L: '#fff3b8',
    S: '#f6caa6', s: '#d9a27c', r: '#f2a08e', E: '#2b3a5e', W: '#ffffff', M: '#b5524a',
    T: '#adb1b8', t: '#8a8e96', P: '#5d616e', p: '#f7f7f7',
    J: '#4f7cc0', j: '#3a5f9a', R: '#d9483b', K: '#3a3a46', k: '#ececec'
  };
  const WINTER_PAL = Object.assign({}, HERO_PAL, { T: '#d8473c', t: '#a3322b', P: '#f4f4f4', p: '#ffd23f', J: '#2f3a58', j: '#232c44', R: '#2f3a58', K: '#4a2c1c', k: '#6a4430' });
  const HAT_WINTER = [
    '......oYYo......',
    '....ooBBBBoo....',
    '...oBBbBBBbBo...',
    '..oBBBBBBBBBBo..',
    '.oBbBBBbBBBbBBo.',
    '.oYYYYYYYYYYYYo.',
    '.ohYYYYYYYYYYho.'
  ];
  const HAT_PARTY = [
    '.......oo.......',
    '......oYYo......',
    '.......oo.......',
    '......oPPo......',
    '......oPYo......',
    '.....oPPPPo.....',
    '.....oYPPYo.....',
    '....oPPPPPPo....',
    '....oPYPPYPo....'
  ];
  const HAT_PAL = { o: '#2a1c16', B: '#3b6fd4', b: '#2b55a8', Y: '#ffd23f', P: '#ff5d8f', h: '#c99d3e' };
  S.HERO_W = 16;
  S.HERO_H = 31;
  S.HERO_PAD = 9; // запас зверху для шапок
  S.hero = {};
  S.buildHero = () => {
    const mk = (pal, hat) => {
      const [c, g] = U.canvas(16, S.HERO_H + S.HERO_PAD);
      g.drawImage(S.fromMap(HERO, pal), 0, S.HERO_PAD);
      if (hat === 'winter') g.drawImage(S.fromMap(HAT_WINTER, HAT_PAL), 0, S.HERO_PAD - 1);
      if (hat === 'party') g.drawImage(S.fromMap(HAT_PARTY, HAT_PAL), 0, 0);
      return c;
    };
    S.hero.base = mk(HERO_PAL);
    S.hero.winter = mk(WINTER_PAL, 'winter');
    S.hero.party = mk(HERO_PAL, 'party');
    S.heroPal = { base: HERO_PAL, winter: WINTER_PAL, party: HERO_PAL };
  };

  /* ================= РИБИ ================= */
  S.fishLen = (sp, w) => {
    const mul = (sp.lenMul || (sp.shape && sp.shape.lenMul) || 1);
    return Math.round(U.clamp((7 + 10 * Math.cbrt(w)) * mul, 7, 56));
  };
  S.fishCm = (sp, w) => Math.round((sp.lenK || 42) * Math.cbrt(w));

  const fishCache = new Map();
  S.fish = (sp, L, flip = false) => {
    L = Math.round(L);
    const key = sp.id + '|' + L + '|' + (flip ? 1 : 0);
    let c = fishCache.get(key);
    if (c) return c;
    if (flip) {
      const src = S.fish(sp, L, false);
      const [fc, fg] = U.canvas(src.width, src.height);
      fg.translate(src.width, 0);
      fg.scale(-1, 1);
      fg.drawImage(src, 0, 0);
      c = fc;
    } else if (sp.junk) {
      c = S.icon(sp.icon);
    } else {
      c = paintFish(sp, L);
    }
    fishCache.set(key, c);
    return c;
  };
  // силует для невідомих риб в альбомі
  S.silhouette = (sp, L) => {
    const key = 'sil|' + sp.id + '|' + L;
    let c = fishCache.get(key);
    if (c) return c;
    const src = S.fish(sp, L, false);
    const [sc, sg] = U.canvas(src.width, src.height);
    sg.drawImage(src, 0, 0);
    sg.globalCompositeOperation = 'source-in';
    sg.fillStyle = '#1a1630';
    sg.fillRect(0, 0, src.width, src.height);
    fishCache.set(key, sc);
    return sc;
  };

  const MULTI = ['#ff4d6d', '#ffd23f', '#3ad1ff', '#63d471', '#b07aff', '#ff9a3a'];
  const RAINBOW = ['#ff4d4d', '#ffa33a', '#ffe14d', '#59d66b', '#4db8ff', '#9a6bff'];

  function finish(buf, cw, ch, outline) {
    const out = buf.slice();
    for (let y = 0; y < ch; y++) {
      for (let x = 0; x < cw; x++) {
        if (buf[y * cw + x]) continue;
        if ((x > 0 && buf[y * cw + x - 1]) || (x < cw - 1 && buf[y * cw + x + 1]) || (y > 0 && buf[(y - 1) * cw + x]) || (y < ch - 1 && buf[(y + 1) * cw + x])) out[y * cw + x] = outline;
      }
    }
    const pb = U.pixbuf(cw, ch);
    for (let i = 0; i < out.length; i++) if (out[i]) pb.set(i % cw, (i / cw) | 0, out[i]);
    return pb.toCanvas();
  }

  function paintFish(sp, L) {
    const sh = sp.shape;
    const kind = sh.kind || 'normal';
    if (kind === 'cake') return paintCake(sp, L);
    if (kind === 'puffer') return paintPuffer(sp, L);
    L = Math.max(7, L);
    const H = Math.max(3, Math.round(L * sh.h));
    const dorsal = sh.dorsal != null ? sh.dorsal : 0.22;
    const finTop = Math.ceil(H * Math.max(dorsal, kind === 'shark' ? 0.75 : 0)) + (sh.crown ? 5 : 2);
    const finBot = Math.ceil(H * 0.4) + 2;
    const pad = 2;
    const tailFrac = kind === 'eel' ? 0.03 : sh.tail != null ? sh.tail : 0.2;
    const tailLen = Math.max(2, Math.round(L * tailFrac));
    const tailExtra = Math.max(0, Math.round((H / 2) * ((sh.tailSpread || 0.95) - 1)));
    const cw = L + pad * 2;
    const ch = H + finTop + finBot + pad * 2 + tailExtra * 2;
    const buf = new Array(cw * ch).fill(null);
    const cy = pad + finTop + tailExtra + Math.floor(H / 2);
    const set = (x, y, c) => {
      x = Math.round(x); y = Math.round(y);
      if (x >= 0 && y >= 0 && x < cw && y < ch) buf[y * cw + x] = c;
    };
    const bodyLen = L - tailLen;
    const x0 = pad + tailLen;
    const skew = sh.skew || 1, round = sh.round != null ? sh.round : 0.7;
    const prof = (u) => {
      let p;
      if (kind === 'eel') p = Math.pow(Math.sin(Math.PI * (0.04 + 0.9 * u)), 0.3);
      else if (kind === 'flat') p = Math.pow(Math.sin(Math.PI * (0.06 + 0.88 * u)), 0.55);
      else p = Math.pow(Math.sin(Math.PI * (0.1 + 0.84 * Math.pow(u, skew))), round);
      if (sh.snout && u > 0.78) p *= 1 - ((u - 0.78) / 0.22) * 0.55;
      if (kind === 'shark' && u > 0.8) p *= 1 - ((u - 0.8) / 0.2) * 0.7;
      return p;
    };
    const halfAt = [];
    for (let i = 0; i < bodyLen; i++) halfAt.push(Math.max(0.6, (prof((i + 0.5) / bodyLen) * H) / 2));
    const finC = sh.fin;
    const dcol = sh.dorsalColor || finC;

    // --- хвіст
    const tailCol = sh.tailColor || finC;
    const spreadMax = (H / 2) * (sh.tailSpread || 0.95);
    if (kind !== 'eel') {
      for (let i = 0; i < tailLen; i++) {
        const t = 1 - i / tailLen;
        let up = spreadMax * (0.2 + 0.8 * t), dn = up;
        if (kind === 'shark') { up *= 1.35; dn *= 0.55; }
        const x = pad + i;
        for (let y = Math.round(cy - up); y <= Math.round(cy + dn); y++) {
          const a = (y - cy) / (y < cy ? up : dn || 1);
          if (sh.fork && t > 0.45 && Math.abs(a) < (sh.fork * (t - 0.45)) / 0.55) continue;
          let c = tailCol;
          if ((y & 1) === 0) c = U.shade(c, -0.12);
          if (t > 0.8) c = U.shade(c, 0.12);
          set(x, y, c);
        }
      }
    }
    // --- спинний плавець
    const ds = sh.dStart != null ? sh.dStart : 0.35, de = sh.dEnd != null ? sh.dEnd : 0.72;
    for (let i = 0; i < bodyLen; i++) {
      const u = (i + 0.5) / bodyLen;
      let s0 = ds, s1 = de;
      if (kind === 'flat') { s0 = 0.06; s1 = 0.92; }
      if (u < s0 || u > s1) continue;
      const k = (u - s0) / (s1 - s0);
      let hd;
      if (kind === 'shark') hd = H * 0.75 * (k < 0.35 ? k / 0.35 : Math.pow(1 - (k - 0.35) / 0.65, 1.5));
      else if (kind === 'flat') hd = 1.5;
      else hd = H * dorsal * Math.pow(Math.sin(Math.PI * k), 0.6);
      if (sh.spiky && i % 2 === 1) hd = Math.max(0, hd - 1.5);
      const top = Math.round(cy - halfAt[i]);
      const n = Math.round(hd);
      for (let j = 1; j <= n; j++) set(x0 + i, top - j, j === n ? U.shade(dcol, 0.15) : dcol);
      if (kind === 'eel' || kind === 'flat') {
        const bot = Math.round(cy + halfAt[i]);
        for (let j = 1; j <= n; j++) set(x0 + i, bot + j, finC);
      }
    }
    // --- черевні та анальний плавці
    if (kind !== 'eel' && kind !== 'flat') {
      const fins = [[0.18, 0.34, 0.3], [0.5, 0.6, 0.26]];
      for (const [a, b, hh] of fins) {
        for (let i = 0; i < bodyLen; i++) {
          const u = (i + 0.5) / bodyLen;
          if (u < a || u > b) continue;
          const k = (u - a) / (b - a);
          const n = Math.round(H * hh * (1 - k * 0.6));
          const bot = Math.round(cy + halfAt[i]);
          for (let j = 1; j <= n; j++) set(x0 + i - Math.round(j * 0.5), bot + j, j === n ? U.shade(finC, -0.15) : finC);
        }
      }
    }
    // --- тіло
    const back = sh.back, side = sh.side, belly = sh.belly;
    for (let i = 0; i < bodyLen; i++) {
      const u = (i + 0.5) / bodyLen;
      const half = halfAt[i];
      const x = x0 + i;
      const top = Math.round(cy - half), bot = Math.round(cy + half);
      for (let y = top; y <= bot; y++) {
        const v = (y - cy) / half;
        const dith = ((x + y) & 1) === 0;
        let c;
        if (kind === 'flat') {
          c = dith && Math.abs(v) > 0.7 ? back : side;
        } else if (v < -0.42) c = back;
        else if (v < -0.22) c = dith ? back : side;
        else if (v < 0.3) c = side;
        else if (v < 0.5) c = dith ? side : belly;
        else c = belly;
        if (sh.rainbow) c = RAINBOW[U.clamp(Math.floor(((v + 1) / 2) * RAINBOW.length), 0, 5)];
        if (sh.lateral && Math.abs(v - sh.lateral.v) < sh.lateral.w) c = sh.lateral.color;
        if (sh.hstripes && v > -0.7 && v < 0.35 && Math.round(y - cy) % 2 === 0) c = U.shade(c, -0.2);
        if (sh.stripes) {
          const st = sh.stripes;
          const ph = u * st.n + (st.wavy ? Math.sin(v * 6 + u * 10) * 0.3 : 0);
          const fr = ph - Math.floor(ph);
          if (fr < st.w && v < (st.to != null ? st.to : 0.3) && u > 0.1 && u < 0.86) c = st.color;
        }
        if (sh.spots) {
          const sp2 = sh.spots;
          if (v < (sp2.to != null ? sp2.to : 0.45) && U.hash(x, y, 7) < sp2.d && u < 0.9) {
            c = sp2.color === 'multi' ? MULTI[Math.floor(U.hash(x, y, 99) * MULTI.length)] : sp2.color;
          }
        }
        if (sh.scales && v > -0.5 && v < 0.45) {
          const per = sh.bigScales ? 4 : 3;
          if ((x + ((Math.floor(y / 2)) & 1) * 2) % per === 0 && (y & 1) === 0) c = U.shade(c, sh.bigScales ? -0.16 : -0.1);
        }
        if (v < -0.8) c = U.shade(c, 0.14);
        else if (v > 0.82) c = U.shade(c, -0.14);
        // зябра
        if (kind === 'shark') {
          for (const gu of [0.7, 0.74, 0.78]) if (Math.abs(u - gu) < 0.5 / bodyLen && Math.abs(v) < 0.5) c = U.shade(c, -0.3);
        } else if (kind !== 'eel' && kind !== 'flat' && Math.abs(u - 0.74) < 0.55 / bodyLen && Math.abs(v) < 0.62) c = U.shade(c, -0.25);
        set(x, y, c);
      }
    }
    // --- грудний плавець
    if (kind !== 'eel' && L >= 14) {
      const ip = Math.round(bodyLen * 0.68);
      const py = Math.round(cy + halfAt[ip] * 0.25);
      const n = Math.max(2, Math.round(H * 0.22));
      for (let j = 0; j < n; j++) {
        set(x0 + ip - j, py + Math.round(j * 0.4), U.shade(finC, 0.1));
        if (j < n - 1) set(x0 + ip - j, py + Math.round(j * 0.4) + 1, finC);
      }
    }
    // --- око
    const ie = Math.min(bodyLen - 1, Math.round((sh.eyeU || (kind === 'flat' ? 0.8 : 0.86)) * bodyLen));
    const ex = x0 + ie;
    const ey = Math.round(cy - halfAt[ie] * (kind === 'flat' ? 0.55 : 0.32));
    const eye = sh.eye || '#121212';
    const big = L >= 40 || (sh.eyeBig && L >= 20);
    if (big) {
      set(ex, ey, eye); set(ex + 1, ey, eye); set(ex, ey + 1, eye); set(ex + 1, ey + 1, eye);
      set(ex, ey, '#ffffff');
      if (sh.eyeRing) { set(ex - 1, ey, sh.eyeRing); set(ex - 1, ey + 1, sh.eyeRing); }
    } else {
      set(ex, ey, eye);
      if (L >= 22) set(ex - 1, ey, sh.eyeRing || U.shade(side, 0.4));
    }
    if (kind === 'flat') {
      const ex2 = x0 + Math.round(bodyLen * 0.72), ey2 = Math.round(cy - halfAt[Math.round(bodyLen * 0.72)] * 0.3);
      set(ex2, ey2, eye);
    }
    // --- рот
    const nose = x0 + bodyLen - 1;
    const my = Math.round(cy + halfAt[bodyLen - 1] * 0.2 + (kind === 'shark' ? 1 : 0));
    set(nose, my, U.shade(back, -0.4));
    if (L >= 30) set(nose - 1, my, U.shade(back, -0.4));
    // --- вуса
    if (sh.whiskers) {
      const wl = sh.whiskers === 'long' ? Math.round(L * 0.28) : sh.whiskers === 'one' ? 3 : 3;
      const wc = U.shade(back, 0.15);
      for (let k = 1; k <= wl; k++) {
        set(nose - k + 1, my + 1 + Math.round(k * 0.55), wc);
        if (sh.whiskers === 'long' && k < wl - 2) set(nose - k + 2, my + 2 + Math.round(k * 0.8), wc);
      }
    }
    // --- корона (боси та Золота Рибка)
    if (sh.crown) {
      const topY = Math.round(cy - halfAt[ie]) - 1;
      const cxr = ex - 2;
      const Y = '#ffd23f', y2 = '#d89a1a';
      const rows = L >= 28 ? ['y.y.y', 'yYyYy', 'YRYBY'] : ['y.y', 'YYY'];
      for (let r = 0; r < rows.length; r++) {
        for (let k = 0; k < rows[r].length; k++) {
          const chh = rows[r][k];
          if (chh === '.') continue;
          const col = chh === 'Y' ? Y : chh === 'y' ? y2 : chh === 'R' ? '#ff3b5c' : '#3ab0ff';
          set(cxr + k, topY - rows.length + r + 1, col);
        }
      }
    }
    return finish(buf, cw, ch, U.shade(sh.back, -0.62));
  }

  function paintPuffer(sp, L) {
    const sh = sp.shape;
    L = Math.max(8, L);
    const r = Math.round(L * 0.36);
    const tail = Math.max(2, Math.round(L * 0.18));
    const cw = r * 2 + tail + 6, ch = r * 2 + 6;
    const buf = new Array(cw * ch).fill(null);
    const set = (x, y, c) => { x = Math.round(x); y = Math.round(y); if (x >= 0 && y >= 0 && x < cw && y < ch) buf[y * cw + x] = c; };
    const cx = 3 + tail + r, cy = 3 + r;
    for (let i = 0; i < tail; i++) {
      const s = 1 + Math.round((i / tail) * r * 0.5);
      for (let y = -s; y <= s; y++) set(3 + tail - 1 - i, cy + y, (y & 1) ? sh.fin : U.shade(sh.fin, -0.1));
    }
    for (let y = -r; y <= r; y++) {
      for (let x = -r; x <= r; x++) {
        if (x * x + y * y > r * r + r * 0.6) continue;
        const v = y / r;
        let c = v < -0.4 ? sh.back : v < 0.4 ? sh.side : sh.belly;
        if (U.hash(cx + x, cy + y, 3) < sh.spots.d && v < 0.4) c = sh.spots.color;
        if (v < -0.85) c = U.shade(c, 0.15);
        set(cx + x, cy + y, c);
      }
    }
    // колючки
    for (let a = 0; a < Math.PI * 2; a += Math.PI / 7) {
      set(cx + Math.cos(a) * (r + 1.5), cy + Math.sin(a) * (r + 1.5), U.shade(sh.back, -0.2));
    }
    // око та рот
    const ex = cx + Math.round(r * 0.45), ey = cy - Math.round(r * 0.3);
    set(ex, ey, '#121212'); set(ex + 1, ey, '#121212'); set(ex, ey - 1, '#ffffff'); set(ex + 1, ey + 1, '#121212');
    set(cx + r, cy + 1, '#c0402a'); set(cx + r, cy + 2, '#c0402a');
    set(cx - 2, cy + 2, sh.fin); set(cx - 1, cy + 3, sh.fin);
    return finish(buf, cw, ch, '#5a3a10');
  }

  function paintCake(sp, L) {
    L = Math.max(10, L);
    const bw = Math.round(L * 0.7), bh = Math.round(L * 0.5);
    const tail = Math.max(3, Math.round(L * 0.25));
    const cw = bw + tail + 4, ch = bh + 10;
    const buf = new Array(cw * ch).fill(null);
    const set = (x, y, c) => { x = Math.round(x); y = Math.round(y); if (x >= 0 && y >= 0 && x < cw && y < ch) buf[y * cw + x] = c; };
    const bx = 2 + tail, by = ch - 2 - bh;
    // хвіст
    for (let i = 0; i < tail; i++) {
      const s = Math.round((1 - i / tail) * bh * 0.5) + 1;
      for (let y = -s; y <= s; y++) if (!(i < tail * 0.4 && Math.abs(y) < s * 0.4)) set(2 + i, by + bh / 2 + y, (y & 1) ? '#ff8fc0' : '#ff6fa8');
    }
    // шари торта
    for (let y = 0; y < bh; y++) {
      const k = y / bh;
      for (let x = 0; x < bw; x++) {
        let c;
        if (k < 0.28) c = '#ff8fc0';
        else if (k < 0.42) c = '#fff3e0';
        else if (k < 0.62) c = '#a0643a';
        else if (k < 0.74) c = '#fff3e0';
        else c = '#8a5030';
        if (k < 0.34 && k >= 0.26 && (x % 4 === 1 || x % 4 === 2)) c = '#ff8fc0'; // підтьоки глазурі
        if (k < 0.26 && U.hash(x, y, 5) < 0.18) c = MULTI[Math.floor(U.hash(x, y, 6) * MULTI.length)];
        // закруглення кутів
        if ((x === 0 || x === bw - 1) && (y === 0 || y === bh - 1)) continue;
        set(bx + x, by + y, c);
      }
    }
    // свічка
    const sx = bx + Math.round(bw * 0.45);
    for (let y = 1; y <= 5; y++) set(sx, by - y, y % 2 ? '#3ab0ff' : '#ffffff');
    set(sx, by - 6, '#ff9a1a'); set(sx, by - 7, '#ffd23f');
    // мордочка
    const ex = bx + bw - 3, ey = by + Math.round(bh * 0.5);
    set(ex, ey, '#121212'); set(ex, ey - 1, '#ffffff');
    set(bx + bw - 1, ey + 2, '#c0402a'); set(bx + bw - 2, ey + 3, '#c0402a');
    return finish(buf, cw, ch, '#5a2a3a');
  }

  /* ================= ІКОНКИ ================= */
  const IP = { o: '#1b1020', W: '#ffffff', Y: '#ffd23f', y: '#c98a1f', G: '#5cb85c', g: '#3a8a3a', P: '#f4e2b0', R: '#e8483b', r: '#a3302a', B: '#3f6fd8', b: '#2a4a98', S: '#c8d0dc', s: '#8a94a4', K: '#3a3a46', C: '#8a5a2a', w: '#7a4a24', p: '#ff8fc0', E: '#7ad0ff' };
  const ICONS = {
    coin: [['..oooooo..', '.oYYYYYYo.', 'oYWYYYYYyo', 'oYWYyyYYyo', 'oYYYyYYYyo', 'oYYYyYYYyo', 'oYYYyyYYyo', 'oYYYYYYyyo', '.oyyyyyyo.', '..oooooo..']],
    star: [['....oo....', '...oYYo...', '...oYYo...', 'oooYYYYooo', 'oYYYYYYYYo', '.oYYYYYYo.', '..oYYYYo..', '..oYYYYo..', '.oYYooYYo.', '.ooo..ooo.']],
    map: [['oooooooooo', 'oPPGGPPGGo', 'oPGGPPGGPo', 'oGGPPGGPPo', 'oGPPRGPPGo', 'oPPGGRPGGo', 'oPGGPPRRPo', 'oGGPPGGRPo', 'oGPPGGPPGo', 'oooooooooo']],
    book: [['.oooooooo.', 'oBBBBBBBWo', 'oBYYYYBBWo', 'oBBBBBBBWo', 'oBBYYBBBWo', 'oBBBBBBBWo', 'oBBBBBBBWo', 'oBBBBBBBWo', 'obbbbbbbWo', '.oooooooo.']],
    bag: [['...oooo...', '..o....o..', '..o....o..', '.oooooooo.', 'oRRRRRRRRo', 'oRRYYYYRRo', 'oRRYRRRRRo', 'oRRYYYYRRo', 'orrrrrrrro', '.oooooooo.']],
    trophy: [['.oooooooo.', 'ooYYYYYYoo', 'oYoYWYYoYo', 'oYoYWYYoYo', '.ooYYYYoo.', '...oYYo...', '....oo....', '...oYYo...', '..oyyyyo..', '..oooooo..']],
    gear: [['....oo....', '.oo.SS.oo.', '.oSSSSSSo.', '..SSooSS..', 'oSSo..oSSo', 'oSSo..oSSo', '..SSooSS..', '.oSSSSSSo.', '.oo.SS.oo.', '....oo....']],
    music: [['.....ooo..', '.....oWWo.', '.....oWoWo', '.....oWo..', '.....oWo..', '..oooWWo..', '.oWWWWWo..', '.oWWWWWo..', '..oWWWo...', '...ooo....']],
    sound: [['....oo....', '...oWo..o.', 'oooWWo.o.o', 'oWWWWo.o.o', 'oWWWWo.o.o', 'oWWWWo.o.o', 'oooWWo.o.o', '...oWo..o.', '....oo....', '..........']],
    heart: [['..........', '.ooo..ooo.', 'oRRRooRRRo', 'oRWRRRRRRo', 'oRRRRRRRRo', '.oRRRRRRo.', '..oRRRRo..', '...oRRo...', '....oo....', '..........']],
    lock: [['...oooo...', '..oSSSSo..', '..oSooSSo.', '..oS..So..', '.oooooooo.', '.oYYYYYYo.', '.oYYooYYo.', '.oYYooYYo.', '.oyyyyyyo.', '.oooooooo.']],
    reel: [['..oooooo..', '.oSSSSSSo.', 'oSsSSSSsSo', 'oSSoooSSSo', 'oSSoKoSSSo', 'oSSoooSSoo', 'oSsSSSSsoW', '.oSSSSSSoo', '..oooooo..', '..........']],
    line: [['....oooo..', '...oWWWWo.', '..oWwwwWo.', '..oWwoowWo', '..oWwoowWo', '..oWwwwWo.', '...oWWWo..', '....ooWo..', '......Wo..', '......o...']],
    worm: [['..........', '......ooo.', '.....opppo', '.....opopo', '..oo.opo..', '.oppoopo..', 'opoopppo..', 'opo.ooo...', '.oo.......', '..........']],
    maggot: [['..........', '..........', '...oooo...', '..oWWWWo..', '.oWPWPWWo.', '.oWWWWWWo.', '..oWPWPo..', '...oooo...', '..........', '..........']],
    corn: [['....oo....', '...oYYo...', '..oYyYYo..', '..oYYyYo..', '..oYyYYo..', '..oYYyYo..', '.oGoYYoGo.', '.oGGooGGo.', '..oGGGGo..', '...oooo...']],
    shrimp: [['.o........', '..o.oooo..', '...opppRo.', '..opRppppo', '..oppRppo.', '...oppRpo.', '....oppo..', '...oppo...', '..opo.....', '..oo......']],
    twister: [['..........', '.oo.......', 'oSSo......', 'oSSoooo...', '.ooGGGGo..', '...oGGGGo.', '....ooGGo.', '......oGo.', '.....oGo..', '......o...']],
    spoon: [['....oo....', '...oWo....', '..oSSSo...', '.oSWSSSo..', '.oSWSSSo..', '.oSSSSso..', '..oSsso...', '...oRo....', '..oRoRo...', '...o.o....']],
    wobbler: [['..........', '.oooooo...', 'oYYYYYYoo.', 'oYoYYGGGGo', 'oYYYGGGGgo', '.ooooooo..', '..o..o....', '..o..o....', '.oo.oo....', '..........']],
    candy: [['..........', '.o......o.', 'opo.oo.opo', 'oppoRRoppo', 'opoRWRRopo', 'opoRRWRopo', 'oppoRRoppo', 'opo.oo.opo', '.o......o.', '..........']],
    fullscreen: [['oooo..oooo', 'oWWo..oWWo', 'oWo....oWo', 'oo......oo', '..........', '..........', 'oo......oo', 'oWo....oWo', 'oWWo..oWWo', 'oooo..oooo']],
    // сміття (12x12)
    boot: [['...oooooo...', '...oCCCCo...', '...oCwCCo...', '...oCCCCo...', '...oCCCCo...', '...oCwCCo...', '...oCCCCoo..', '..oCCCCCCCo.', '.oCCCCCCCCCo', '.oCCCCwCCCCo', '.oKKKKKKKKKo', '..ooooooooo.']],
    can: [['..oooooooo..', '.oSSSSSSSSo.', '.oRRRRRRRRo.', '.oRWWRRRRRo.', '.oRWRRRRRRo.', '.oRRRRRRRRo.', '.oWWWWWWWWo.', '.oRRRRRRRRo.', '.oRRRRRRRro.', '.orrrrrrrro.', '.oSSSSSSSSo.', '..oooooooo..']],
    bottle: [['.....oo.....', '....oCCo....', '....oEEo....', '....oEEo....', '...oEEEEo...', '..oEEPPEEo..', '..oEPPPPEo..', '..oEPPPPEo..', '..oEPPPPEo..', '..oEEPPEEo..', '..oEEEEEEo..', '...oooooo...']],
    chest: [['..oooooooo..', '.oCCCCCCCCo.', 'oCYCCCCCCYCo', 'oCYCCCCCCYCo', 'oooooYYooooo', 'oCYCCYyCCYCo', 'oCYCCCCCCYCo', 'oCYCCCCCCYCo', 'owYwwwwwwYwo', 'oooooooooooo']],
    gift: [['...oo..oo...', '..oYYooYYo..', '...oYYYYo...', 'oooooYYooooo', 'oBBBBYYBBBBo', 'oBBBBYYBBBBo', 'oooooYYooooo', '.obbbYYbbbo.', '.oBBBYYBBBo.', '.oBBBYYBBBo.', '.oBBBYYBBBo.', '.oooooooooo.']]
  };
  const iconCache = new Map();
  S.icon = (name) => {
    let c = iconCache.get(name);
    if (c) return c;
    const def = ICONS[name];
    if (!def) return S.icon('star');
    c = S.fromMap(def[0], Object.assign({}, IP, def[1] || {}));
    iconCache.set(name, c);
    return c;
  };
  const urlCache = new Map();
  S.iconURL = (name) => {
    let u = urlCache.get(name);
    if (!u) {
      u = S.icon(name).toDataURL();
      urlCache.set(name, u);
    }
    return u;
  };
  S.canvasURL = (c) => c.toDataURL();

  // Іконка вудки — діагональ з котушкою
  S.rodIcon = (rod) => {
    const key = 'rod_' + rod.id;
    let c = iconCache.get(key);
    if (c) return c;
    const [cc, g] = U.canvas(12, 12);
    const col = rod.col;
    for (let i = 0; i < 11; i++) {
      const x = 1 + i, y = 10 - i;
      let cl = i < 3 ? col.handle : col.blank;
      if (rod.rainbow && i >= 3) cl = RAINBOW[i % 6];
      if (i === 10) cl = col.tip;
      g.fillStyle = '#1b1020';
      g.fillRect(x, y + 1, 1, 1);
      g.fillStyle = cl;
      g.fillRect(x, y, 1, 1);
    }
    g.fillStyle = '#1b1020';
    g.fillRect(2, 9, 4, 3);
    g.fillStyle = col.reel;
    g.fillRect(3, 9, 2, 2);
    iconCache.set(key, cc);
    return cc;
  };
  S.rodIconURL = (rod) => {
    const key = 'rodu_' + rod.id;
    let u = urlCache.get(key);
    if (!u) { u = S.rodIcon(rod).toDataURL(); urlCache.set(key, u); }
    return u;
  };
  // Картинка риби для DOM (альбом, магазин)
  S.fishURL = (sp, L, known = true) => {
    const key = 'fu_' + sp.id + '_' + L + '_' + known;
    let u = urlCache.get(key);
    if (!u) {
      u = (known ? S.fish(sp, L) : S.silhouette(sp, L)).toDataURL();
      urlCache.set(key, u);
    }
    return u;
  };
})();

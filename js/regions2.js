/*
 * Нові краї світу — п'ять пейзажів із живими акторами:
 *   Азія: озеро Кавагуті біля Фудзі (сакура, торії у воді, пагода, коропи-прапорці коінобори);
 *   Північна Америка: Еверглейдс (кипариси з бородами моху, мангри, фламінго, ламантин, аероглісер, алігатори);
 *   Південна Америка: Галапагоси (вулкан, Скеля-Вершина, морські ігуани, морські леви, олуші, що пірнають, фрегати);
 *   Африка: мис Доброї Надії (Столова гора зі «скатертиною» хмар, маяк, пінгвіни, ламінарієві ліси, стрибок білої акули);
 *   Австралія: Какаду (червоні скелі з наскельними малюнками, термітники, паперові дерева, бризкун, гребенястий крокодил).
 * Усе процедурно, піксель за пікселем.
 */
(function () {
  'use strict';
  const G = window.G, U = G.U, W = G.W, H = G.H;
  const world = G.world, TH = world.THEMES, K = world.kit;
  const { tree, pine, palm, reed, rect, px, disc } = K;
  const hills = (g, seed, baseY, amp, col, toY, top, freq) => K.hills(g, seed, baseY, amp, freq || 0.02, col, toY, top);
  const TAU = Math.PI * 2;

  /* ================= спільні інструменти ================= */
  // дерев'яний поміст на палях (для пірсів): кольори дощок, стовпів і поруччя
  function deck(g, L, o) {
    const d = L.feetY, x1 = o.to || L.shoreX;
    for (const x of o.posts || [8, 34, 60, 86, x1 - 4]) { rect(g, x, d, 3, H - d, o.post); for (let y = d + 4; y < H; y += 7) rect(g, x, y, 3, 1, U.shade(o.post, -0.25)); rect(g, x, d + 2, 1, H - d, U.shade(o.post, 0.15)); }
    for (let x = 0; x < x1; x++) { rect(g, x, d, 1, 3, x % 6 === 0 ? U.shade(o.plank, -0.25) : x % 6 < 3 ? o.plank : U.shade(o.plank, -0.08)); px(g, x, d, U.shade(o.plank, 0.18)); }
    rect(g, 0, d + 3, x1, 1, U.shade(o.plank, -0.5));
    if (o.rail) {
      for (let x = 3; x < x1 - 2; x += o.railStep || 16) rect(g, x, d - 9, 2, 9, o.rail);
      rect(g, 0, d - 9, x1 - 2, 1, U.shade(o.rail, 0.15)); rect(g, 0, d - 5, x1 - 2, 1, o.rail);
    }
  }
  // птах, що ширяє колами (фрегат, орлан, чепура)
  function soarer(cx, cy, r, o) {
    const a = { layer: 'bg', ang: Math.random() * 6, x: cx, y: cy };
    a.update = (sc, dt) => { a.ang += dt * (o.speed || 0.25); a.x = cx + Math.cos(a.ang) * r; a.y = cy + Math.sin(a.ang * 2) * 5; };
    a.draw = (g, sc, t) => {
      const x = Math.round(a.x), y = Math.round(a.y), f = Math.sin(t * (o.flap || 2)) > 0.6 ? 1 : 0, c = o.body, d = Math.cos(a.ang) > 0 ? -1 : 1;
      rect(g, x - 1, y, 3, 2, c);
      const span = o.span || 6;
      for (let k = 1; k <= span; k++) { const lift = (k > span * 0.6 ? 1 : 0) + (k > span * 0.85 ? 1 : 0); px(g, x - 1 - k, y - lift - f, c); px(g, x + 1 + k, y - lift - f, c); }
      if (o.pouch) px(g, x + 2 * d, y + 1, o.pouch);
      if (o.head) px(g, x + 2 * d, y, o.head);
      if (o.tail) { px(g, x - 2 * d, y + 1, c); px(g, x - 3 * d, y + 2, c); px(g, x - 3 * d, y, c); }
    };
    return a;
  }
  // зграя птахів клином через небо (колпиці, гуси, фламінго)
  function flock(n, o) {
    const a = { layer: 'bg', x: -40, y: o.y || 30, t: o.delay || 3, list: [] };
    for (let i = 0; i < n; i++) a.list.push({ dx: -i * 7, dy: (i % 2 ? 1 : -1) * Math.ceil(i / 2) * 3, p: i });
    a.update = (sc, dt) => { if (a.t > 0) { a.t -= dt; return; } a.x += (o.v || 12) * dt; if (a.x > W + 60) { a.x = -50; a.y = (o.y || 30) + Math.random() * 16; a.t = U.rand(6, 16); } };
    a.draw = (g, sc, t) => {
      if (a.t > 0) return;
      for (const b of a.list) {
        const x = Math.round(a.x + b.dx), y = Math.round(a.y + b.dy), f = Math.sin(t * 6 + b.p) > 0 ? 1 : 0;
        rect(g, x - 2, y, 5, 1, o.body); px(g, x + 3, y, o.neck || o.body); px(g, x + 4, y, o.neck || o.body); px(g, x + 5, y, o.beak || o.body);
        if (o.legs) { px(g, x - 3, y, o.legs); px(g, x - 4, y, o.legs); }
        px(g, x - 1, y - 1 - f, o.wing || o.body); px(g, x, y - 1 - f, o.wing || o.body); px(g, x, y - 2 - f, o.tip || o.wing || o.body); px(g, x + 1, y - 1, o.wing || o.body);
      }
    };
    return a;
  }
  // плавучий крокодил/алігатор: над водою лише очі, ніздрі й гребінь; іноді пірнає; уночі очі світяться
  function gator(x0, o = {}) {
    const a = { layers: ['surface', 'glow'], x: x0, dir: -1, under: 0, lunge: 0, len: o.len || 22 };
    a.update = (sc, dt) => {
      if (a.under > 0) { a.under -= dt; if (a.under <= 0) { a.x = U.rand(sc.L.anchorX + 50, W - 26); G.fx.ripple(a.x, sc.L.waterY); } return; }
      if (a.lunge > 0) { a.lunge -= dt; if (a.lunge <= 0) { G.fx.splash(a.x, sc.L.waterY, 10); a.under = U.rand(6, 12); } return; }
      a.x += a.dir * (o.v || 2.5) * dt;
      if (a.x < sc.L.anchorX + 46 || a.x > W - 18) a.dir = -a.dir;
      if (Math.random() < dt * 0.03) { a.under = U.rand(8, 18); G.fx.ripple(a.x, sc.L.waterY); }
      else if (o.lunge && Math.random() < dt * 0.012) { a.lunge = 1.1; G.fx.splash(a.x, sc.L.waterY, 8); }
    };
    a.draw = (g, sc, t, env, layer) => {
      if (a.under > 0) return;
      const x = Math.round(a.x), y = world.surfY(sc, x, t, env), f = a.dir, n = a.len, col = o.col || '#3e4a2e', dark = U.shade(col, -0.3);
      if (layer === 'glow') {
        if (env.night < 0.45) return;
        g.globalAlpha = env.night; px(g, x + (n - 6) * f, y - 2, o.eyeGlow || '#ff6a2a'); px(g, x + (n - 8) * f, y - 2, o.eyeGlow || '#ff6a2a');
        g.globalAlpha = env.night * 0.3; disc(g, x + (n - 7) * f, y - 2, 3, '#ff5a1a'); g.globalAlpha = 1;
        return;
      }
      if (a.lunge > 0) { // ривок з води: голова й половина тулуба над поверхнею, паща розкрита
        const k = Math.sin((1 - a.lunge / 1.1) * Math.PI), hy = Math.round(y - 4 - k * 8);
        for (let i = 0; i < n; i++) { const yy = Math.round(U.lerp(y, hy, i / n)); rect(g, x + i * f, yy - 2, 1, 4, i % 3 ? col : dark); px(g, x + i * f, yy + 1, o.belly || '#d8d0a8'); }
        const hx = x + n * f;
        for (let i = 0; i < 8; i++) { px(g, hx + i * f, hy - 2 - Math.round(i * 0.5 * k), col); px(g, hx + i * f, hy + 1 + Math.round(i * 0.3 * k), col); if (i % 2) { px(g, hx + i * f, hy - 1 - Math.round(i * 0.5 * k), '#f4f0e0'); px(g, hx + i * f, hy + Math.round(i * 0.3 * k), '#f4f0e0'); } }
        rect(g, hx + 1 * f, hy - 1, 3 * f, 2, '#c8484a');
        px(g, hx - 1 * f, hy - 3, o.eye || '#e8d040');
        return;
      }
      // гребінь спини
      for (let i = 0; i < n - 8; i++) if (i % 2 === 0) px(g, x + i * f, y - 1 - (i % 4 === 0 ? 1 : 0), dark);
      rect(g, Math.min(x, x + (n - 1) * f), y, n, 1, col);
      // голова з очима-горбиками й ніздрями
      const ex = x + (n - 7) * f;
      rect(g, Math.min(ex, ex + 2 * f), y - 1, 3, 1, col); px(g, ex, y - 2, col); px(g, ex + 2 * f, y - 2, col);
      px(g, ex, y - 2, o.eye || '#e8d040'); px(g, ex + 2 * f, y - 2, o.eye || '#e8d040');
      rect(g, Math.min(x + (n - 4) * f, x + (n + 2) * f), y, 7, 1, col);
      px(g, x + (n + 3) * f, y - 1, col); px(g, x + (n + 3) * f, y, dark);
      if (Math.sin(t * 0.8 + x0) > 0.92) { px(g, x - 2 * f, y, '#ffffff'); px(g, x - 4 * f, y + 1, '#ffffff'); }
    };
    return a;
  }
  // пелюстки або листя, що летять за вітром (сакура, евкаліпт)
  function petals(n, cols, o = {}) {
    const a = { layer: 'front', list: [] };
    const spawn = (p, sc, top) => { p.x = top ? Math.random() * W : -4; p.y = top ? Math.random() * (sc ? sc.L.waterY : 100) : U.rand(10, 90); p.vy = U.rand(5, 11); p.ph = Math.random() * 6; p.c = U.pick(cols); p.land = 0; };
    for (let i = 0; i < n; i++) { const p = {}; spawn(p, null, true); a.list.push(p); }
    a.update = (sc, dt, t, env) => {
      for (const p of a.list) {
        if (p.land > 0) { p.land -= dt; p.x += (2 + env.wind * 6) * dt; if (p.land <= 0 || p.x > W) spawn(p, sc, false); continue; }
        p.ph += dt * 3; p.x += (8 + env.wind * 26 + Math.sin(p.ph) * 6) * dt; p.y += p.vy * dt;
        if (p.x > W + 4) spawn(p, sc, false);
        if (p.y >= sc.L.waterY - 1) { if (p.x > sc.L.anchorX && o.float !== false) { p.y = sc.L.waterY - 1; p.land = U.rand(3, 7); } else spawn(p, sc, true); }
      }
    };
    a.draw = (g) => { for (const p of a.list) { const f = Math.sin(p.ph) > 0; px(g, p.x, p.y, p.c); if (f) px(g, p.x + 1, p.y, U.shade(p.c, -0.12)); else px(g, p.x, p.y + 1, U.shade(p.c, -0.12)); } };
    return a;
  }
  // ламінарія / водорості, що гойдаються під водою (передній план, прозорість — щоб риб було видно)
  function kelp(list, cols) {
    return {
      layer: 'under',
      draw(g, sc, t, env) {
        for (const [x0, hgt, p] of list) {
          const base = Math.round(sc.terr[x0]);
          const top = Math.max(sc.L.waterY + 4, base - hgt);
          for (let y = base; y > top; y--) {
            const k = (base - y) / hgt, sw = Math.sin(t * 0.9 + p + k * 2.2) * k * 5 + env.wind * k * 4;
            const x = Math.round(x0 + sw);
            g.globalAlpha = 0.85;
            px(g, x, y, (y + Math.floor(p)) % 5 ? cols[0] : cols[1]);
            if (y % 4 === 0) { const s = (y >> 2) % 2 ? 1 : -1; px(g, x + s, y, cols[1]); px(g, x + 2 * s, y + 1, cols[2]); px(g, x + 3 * s, y + 1, cols[2]); }
            if (y % 9 === 0) px(g, x - 1, y, cols[3]); // повітряні пухирці-поплавці
          }
        }
        g.globalAlpha = 1;
      }
    };
  }

  /* ================= АЗІЯ: озеро Кавагуті під Фудзі ================= */
  function fuji(g, cx, baseY, peakY, o) {
    const span = 150;
    for (let x = cx - span; x <= cx + span; x++) {
      if (x < 0 || x >= W) continue;
      const d = Math.abs(x - cx), crater = d < 4 ? 1 : 0;
      const y = Math.round(peakY + crater + Math.pow(d, 1.32) * 0.4 + U.fbm(x * 0.09, 5, 2) * 1.5);
      if (y >= baseY) continue;
      const shadow = x > cx + 1;
      for (let yy = y; yy < baseY; yy++) {
        const k = (yy - y) / (baseY - y);
        let c = shadow ? o.shade : o.col;
        if (k > 0.55 && U.bayer(x, yy) < (k - 0.55) * 2) c = shadow ? U.shade(o.foot, -0.08) : o.foot; // ліс біля підніжжя
        px(g, x, yy, c);
      }
      // снігова шапка з «язиками» в ущелинах
      const snowTo = peakY + 26 + Math.round(Math.sin(x * 0.55) * 5 + Math.sin(x * 0.21) * 4 + U.fbm(x * 0.3, 9, 2) * 4);
      for (let yy = y; yy < Math.min(snowTo, baseY); yy++) {
        const k = (snowTo - yy) / 6;
        if (k >= 1 || U.bayer(x, yy) < k) px(g, x, yy, shadow ? o.snowShade : o.snow);
      }
    }
  }
  function pagoda(g, x, base) { // п'ятиярусна пагода
    rect(g, x - 8, base - 3, 17, 3, '#8a8a84');
    let y = base - 3;
    for (let i = 0; i < 5; i++) {
      const w = 7 - i, hgt = i === 0 ? 5 : 3;
      rect(g, x - w + 2, y - hgt, (w - 2) * 2 + 1, hgt, '#c8402a'); px(g, x, y - hgt + 1, '#3a2018');
      y -= hgt;
      rect(g, x - w - 1, y - 1, w * 2 + 3, 1, '#2e2a30'); rect(g, x - w, y - 2, w * 2 + 1, 1, '#3e3a42');
      px(g, x - w - 2, y - 2, '#2e2a30'); px(g, x + w + 2, y - 2, '#2e2a30'); // загнуті кінці даху
      y -= 2;
    }
    rect(g, x, y - 8, 1, 8, '#c8a040'); for (let k = 1; k < 8; k += 2) px(g, x - 1, y - k, '#c8a040'), px(g, x + 1, y - k, '#c8a040');
  }
  function torii(g, x0, x1, top, bottom) { // ворота-торії, що стоять просто у воді
    const red = '#e0482e', dark = '#a83020';
    rect(g, x0, top + 4, 2, bottom - top - 4, red); rect(g, x1, top + 4, 2, bottom - top - 4, red); px(g, x0 + 1, top + 6, dark); px(g, x1 + 1, top + 6, dark);
    rect(g, x0 - 3, top + 7, x1 - x0 + 8, 2, red); // нукі
    rect(g, x0 - 5, top + 2, x1 - x0 + 12, 2, red); rect(g, x0 - 6, top, x1 - x0 + 14, 2, '#2a2228'); // касагі
    px(g, x0 - 7, top - 1, '#2a2228'); px(g, x1 + 9, top - 1, '#2a2228');
    rect(g, Math.round((x0 + x1) / 2), top + 4, 2, 3, red); // табличка
  }
  function koiStreamers() { // коінобори: прапорці-коропи на жердині
    const a = { layer: 'bg' };
    a.draw = (g, sc, t, env) => {
      const x = 140, base = sc.L.waterY - 4;
      rect(g, x, base - 40, 1, 40, '#e8e0d0'); disc(g, x + 0.5, base - 41, 1.2, '#ffd23f');
      const cols = [['#2a2a3a', '#f4f4f0'], ['#e8483b', '#ffd23f'], ['#3a7ad8', '#f4f4f0']];
      for (let i = 0; i < 3; i++) {
        const y0 = base - 37 + i * 7, len = 15 - i * 2, wind = 0.6 + Math.min(1, env.wind * 3 + 0.3);
        for (let k = 0; k < len; k++) {
          const sag = Math.round((1 - wind) * k * 0.35 + Math.sin(t * 5 + k * 0.6 + i) * (k / len) * 1.4);
          const hh = k < len - 3 ? 2 : 1;
          rect(g, x + 1 + k, y0 + sag, 1, hh + (k < len - 3 ? 1 : 0), k % 3 === 0 ? U.shade(cols[i][0], 0.15) : cols[i][0]);
          if (k % 3 === 1) px(g, x + 1 + k, y0 + sag + 1, cols[i][1]);
        }
        px(g, x + 2, y0, '#ffffff'); px(g, x + 2, y0 + 1, '#121212');
      }
    };
    return a;
  }
  const sakura = { trunk: '#4a3036', dark: '#d8789a', mid: '#f0a2bc', light: '#ffc8da', hi: '#ffe6ee' };
  const sakuraFar = { trunk: '#5a4a52', dark: '#c890a8', mid: '#dca8bc', light: '#ecc4d2', hi: '#f4dae4' };
  TH.japan = {
    sky: ['#68a8e0', '#8cbce6', '#b0d0ea', '#d4e2ec', '#f6ece6'],
    water: ['#5aa8b8', '#3e8aa2', '#2a6a88', '#1c4a6a'], tint: '#2e7a98', surf: '#f2fcff',
    bed: '#8a8476', bed2: '#767064', soil: '#5a5448', soil2: '#4a463c', bankTop: '#6a9a5a', bankTop2: '#5a8a4a',
    weeds: ['#3a7a5a', '#4a8a4a'], clouds: 3, cloudPal: ['#ffffff', '#e4e8f2'],
    amb: { butterflies: 2, dragonflies: 2, fireflies: 10, schools: 2, ducks: 2, crayfish: 1, striders: 2 },
    paintBg(g, L, rnd) {
      fuji(g, 236, L.waterY - 2, L.waterY - 82, { col: '#6c7cb0', shade: '#5a6a9c', foot: '#4a6a6a', snow: '#f8faff', snowShade: '#ccd6ee' });
      hills(g, 121, L.waterY - 10, 10, '#5a8a6a', L.waterY, '#6a9a78', 0.025);
      for (let x = 122; x < W; x += 6 + rnd() * 8) tree(g, Math.round(x), L.waterY - 4, 5 + rnd() * 3, rnd() < 0.55 ? sakuraFar : { trunk: '#3a4a3a', dark: '#2e5a40', mid: '#3a6a4a', light: '#4a7a54' }, rnd);
      pagoda(g, 176, L.waterY - 5);
      tree(g, 154, L.waterY - 2, 11, sakura, rnd); tree(g, 206, L.waterY - 2, 9, sakura, rnd);
      rect(g, 120, L.waterY - 2, W - 120, 2, '#5a7a5a');
      torii(g, 282, 296, L.waterY - 30, L.waterY);
    },
    lights(L) { return [{ x: L.heroX - 22, y: L.feetY - 20, r: 9, c: '#ff8a4a' }, { x: 22, y: L.feetY - 12, r: 6, c: '#ffd86a' }, { x: 176, y: L.waterY - 10, r: 4, c: '#ffd86a' }]; },
    paintFg(g, L, rnd) {
      deck(g, L, { plank: '#8a5a36', post: '#5a3a24', rail: '#d8482e', railStep: 18 });
      // кам'яний ліхтар-торо
      const sx = 22, d = L.feetY;
      rect(g, sx - 4, d - 3, 9, 3, '#8a8a84'); rect(g, sx - 1, d - 10, 3, 7, '#9a9a94'); rect(g, sx - 3, d - 15, 7, 5, '#a8a8a0'); rect(g, sx - 1, d - 14, 3, 3, '#ffd86a');
      rect(g, sx - 5, d - 17, 11, 2, '#7a7a74'); rect(g, sx - 3, d - 18, 7, 1, '#8a8a84'); px(g, sx, d - 19, '#7a7a74');
      // японська сосна-бонсай
      const bx = 44;
      for (let i = 0; i < 18; i++) px(g, bx + Math.round(Math.sin(i * 0.35) * 3), d - i, '#4a3226'), px(g, bx + 1 + Math.round(Math.sin(i * 0.35) * 3), d - i, '#3a2418');
      for (const [x, y, r] of [[bx - 6, d - 16, 4], [bx + 5, d - 20, 5], [bx - 1, d - 24, 3.5]]) { disc(g, x, y + 1, r, '#1e3a2a'); disc(g, x, y, r * 0.85, '#2e5a3a'); rect(g, x - r + 1, y - 1, r, 1, '#4a7a4a'); }
      // паперовий ліхтарик-чочін
      const lx = L.heroX - 22;
      rect(g, lx, d - 30, 1, 6, '#3a2a1a'); rect(g, lx - 2, d - 24, 5, 7, '#e8483b'); rect(g, lx - 1, d - 25, 3, 1, '#2a2a2a'); rect(g, lx - 1, d - 17, 3, 1, '#2a2a2a');
      for (let y = d - 23; y < d - 17; y += 2) rect(g, lx - 2, y, 5, 1, '#c8302a');
      rect(g, lx - 4, d - 31, 9, 1, '#5a3a24');
    },
    actors() { return [petals(26, ['#ffc8da', '#ffb0c8', '#ffe6ee', '#ff9ab8']), koiStreamers(), soarer(210, 26, 44, { body: '#f4f4f0', head: '#e8c040', span: 5, speed: 0.2 })]; }
  };

  /* ================= ПІВНІЧНА АМЕРИКА: Еверглейдс ================= */
  function cypress(g, x, base, h, rnd) { // болотний кипарис із «бородою» іспанського моху
    for (let i = 0; i < h; i++) { const w = i < 5 ? 4 - Math.floor(i * 0.6) : 1; rect(g, x - w, base - i, w * 2 + 1, 1, i % 4 ? '#7a6a5a' : '#6a5a4a'); }
    const top = base - h;
    for (const [dx, dy, r] of [[-6, 2, 4], [5, 0, 5], [0, -3, 5], [-2, 5, 3], [8, 5, 3]]) {
      for (let k = 0; k < r * 3; k++) { const ax = x + dx + Math.round((rnd() - 0.5) * r * 2.2), ay = top + dy + Math.round((rnd() - 0.5) * r); px(g, ax, ay, rnd() < 0.5 ? '#4a6a3a' : '#5a7a44'); px(g, ax + 1, ay, '#3a5a30'); }
      px(g, x + dx, top + dy, '#6a8a4a');
    }
    for (let k = 0; k < 9; k++) { const mx = x - 8 + Math.round(rnd() * 18), my = top + 2 + Math.round(rnd() * 6), ml = 3 + Math.round(rnd() * 7); for (let j = 0; j < ml; j++) px(g, mx + (j % 3 === 2 ? 1 : 0), my + j, j % 2 ? '#a8b0a0' : '#98a090'); }
    rect(g, x - 1, top, 1, h * 0.4, '#6a5a4a');
  }
  function mangrove(g, x, base, rnd) { // мангрове дерево на дугоподібному корінні
    for (let r = -3; r <= 3; r++) { if (!r) continue; const reach = r * 4; for (let k = 0; k <= 10; k++) { const tt = k / 10; px(g, x + Math.round(reach * tt), Math.round(base - 9 + tt * tt * 9 + Math.sin(tt * Math.PI) * -3), '#5a4a3a'); } }
    rect(g, x, base - 16, 2, 8, '#5a4a3a');
    tree(g, x + 1, base - 13, 8 + rnd() * 3, { trunk: '#5a4a3a', dark: '#2a4a2a', mid: '#3a6a34', light: '#4e8a40', hi: '#6aa04e' }, rnd);
  }
  function airboat() { // аероглісер з величезним вентилятором
    const a = { layer: 'bg', x: -40, v: 34, t: 8, spray: [] };
    a.update = (sc, dt) => {
      if (a.t > 0) { a.t -= dt; return; }
      a.x += a.v * dt;
      if (Math.random() < dt * 40) a.spray.push({ x: a.x - 1, y: sc.L.waterY - 1, vx: -U.rand(10, 26), vy: -U.rand(3, 9), life: 0.6 });
      if (a.x > W + 40) { a.x = -40; a.t = U.rand(20, 40); }
      for (let i = a.spray.length - 1; i >= 0; i--) { const s = a.spray[i]; s.life -= dt; s.x += s.vx * dt; s.y += s.vy * dt; s.vy += 30 * dt; if (s.life <= 0) a.spray.splice(i, 1); }
    };
    a.draw = (g, sc, t) => {
      g.fillStyle = '#ffffff'; for (const s of a.spray) { g.globalAlpha = s.life * 1.5; g.fillRect(Math.round(s.x), Math.round(s.y), 1, 1); } g.globalAlpha = 1;
      if (a.t > 0) return;
      const x = Math.round(a.x), y = sc.L.waterY - 2;
      rect(g, x, y, 16, 2, '#d8d8d0'); rect(g, x + 1, y + 1, 15, 1, '#2a5aa8'); px(g, x + 16, y, '#d8d8d0');
      rect(g, x + 8, y - 4, 2, 4, '#3a3a3a'); rect(g, x + 7, y - 7, 4, 3, '#e8b890'); rect(g, x + 6, y - 8, 6, 1, '#c8a050');
      // клітка вентилятора
      rect(g, x + 1, y - 9, 1, 9, '#5a5a5a'); for (let k = -4; k <= 4; k++) px(g, x, y - 5 + k, '#8a8a8a');
      const spin = Math.floor(t * 30) % 2; rect(g, x, y - 5 - (spin ? 4 : 0), 1, spin ? 8 : 1, '#2a2a2a');
    };
    return a;
  }
  function flamingos(list) { // фламінго й колпиці на мілині — стоять на одній нозі, іноді пірнають головою
    const a = { layer: 'bg' };
    a.draw = (g, sc, t) => {
      for (const [x, c, p] of list) {
        const y = sc.L.waterY - 1, dip = Math.sin(t * 0.6 + p) > 0.85;
        rect(g, x, y - 8, 1, 8, '#e8708a'); px(g, x + 1, y - 5, '#e8708a'); px(g, x + 2, y - 6, '#e8708a');
        rect(g, x - 3, y - 12, 6, 4, c); rect(g, x - 4, y - 11, 2, 2, U.shade(c, -0.15)); px(g, x - 4, y - 9, '#2a2a2a');
        if (dip) { for (let k = 0; k < 6; k++) px(g, x + 3, y - 11 + k, c); px(g, x + 3, y - 4, '#2a2a2a'); px(g, x + 4, y - 4, '#f4f0e8'); }
        else { for (let k = 0; k < 8; k++) px(g, x + 2 + (k > 5 ? 1 : 0), y - 12 - k, c); rect(g, x + 3, y - 20, 3, 2, c); px(g, x + 6, y - 19, '#f4f0e8'); px(g, x + 7, y - 18, '#2a2a2a'); px(g, x + 4, y - 20, '#2a2a2a'); }
      }
    };
    return a;
  }
  function manatee() { // ламантин: виринає подихати — сіра спина й «п'ятачок»
    const a = { layer: 'surface', t: 6, x: 220, up: 0, dir: 1 };
    a.update = (sc, dt) => { a.t -= dt; if (a.up > 0) { a.up -= dt; a.x += a.dir * 2 * dt; if (a.up <= 0) G.fx.ripple(a.x, sc.L.waterY); } else if (a.t <= 0) { a.x = U.rand(sc.L.anchorX + 50, W - 30); a.dir = U.chance(0.5) ? 1 : -1; a.up = U.rand(3, 5); a.t = U.rand(14, 26); G.fx.ripple(a.x, sc.L.waterY); } };
    a.draw = (g, sc, t, env) => {
      if (a.up <= 0) return;
      const x = Math.round(a.x), y = world.surfY(sc, x, t, env), f = a.dir;
      rect(g, x - 7, y - 1, 15, 2, '#7a8284'); rect(g, x - 5, y - 2, 10, 1, '#8a9294'); px(g, x - 3, y - 1, '#6a7274'); px(g, x + 2, y - 1, '#6a7274');
      rect(g, x + 8 * f - (f < 0 ? 2 : 0), y - 2, 3, 2, '#8a9294'); px(g, x + 10 * f, y - 2, '#5a6264');
      if (Math.sin(t * 2) > 0.8) { px(g, x + 10 * f, y - 4, '#ffffff'); px(g, x + 9 * f, y - 5, '#e8f4ff'); }
    };
    return a;
  }
  TH.everglades = {
    sky: ['#58a2dc', '#78b4e2', '#9ac8e6', '#c2dcde', '#ece6c8'],
    water: ['#5e7c4c', '#48623c', '#344a2e', '#22321e'], tint: '#4a6a3a', surf: '#e8f2d0',
    bed: '#5a5236', bed2: '#4a442c', soil: '#4a4430', soil2: '#3c3826', bankTop: '#7a8a4a', bankTop2: '#6a7a40',
    weeds: ['#4a7a3a', '#6a8a3a'], clouds: 5, cloudPal: ['#ffffff', '#e2e6e0'],
    amb: { dragonflies: 3, butterflies: 2, fireflies: 18, schools: 2, crayfish: 1, jumpers: true, striders: 3, lily: true },
    paintBg(g, L, rnd) {
      hills(g, 131, L.waterY - 14, 6, '#5a7a4a', L.waterY, null, 0.03);
      // трав'яне море — пилчаста осока до обрію
      for (let x = 100; x < W; x++) { const h = 3 + Math.round(U.hash(x, 1, 71) * 4 + U.fbm(x * 0.05, 3, 2) * 3); for (let k = 0; k < h; k++) px(g, x, L.waterY - 1 - k, k === h - 1 ? '#d8c870' : (x + k) % 3 ? '#a8a050' : '#8a904a'); }
      // острівці-«гамаки» з деревами
      for (const x0 of [150, 270]) for (let k = 0; k < 4; k++) tree(g, x0 + k * 8 + Math.round(rnd() * 4), L.waterY - 5, 6 + rnd() * 3, { trunk: '#4a3a2a', dark: '#2a4a2a', mid: '#3a5a34', light: '#4a7040' }, rnd);
      palm(g, 296, L.waterY - 3, 26, -0.3, rnd);
      cypress(g, 198, L.waterY - 2, 34, rnd); cypress(g, 222, L.waterY - 2, 42, rnd); cypress(g, 246, L.waterY - 2, 30, rnd);
      mangrove(g, 134, L.waterY, rnd);
    },
    lights(L) { return [{ x: 22, y: L.feetY - 22, r: 7, c: '#ffd86a' }]; },
    paintFg(g, L, rnd) {
      deck(g, L, { plank: '#9a8a72', post: '#6a5a46', rail: '#7a6a54' });
      const d = L.feetY;
      // знак «Обережно, алігатори!»
      const sx = 30;
      rect(g, sx, d - 22, 1, 22, '#6a5a46');
      for (let k = 0; k < 6; k++) { rect(g, sx - k, d - 32 + k, k * 2 + 1, 1, '#f0c820'); rect(g, sx - k, d - 21 - k, k * 2 + 1, 1, '#f0c820'); }
      rect(g, sx - 6, d - 27, 13, 1, '#f0c820'); for (let k = 0; k <= 6; k++) { px(g, sx - k, d - 32 + k, '#2a2a2a'); px(g, sx + k, d - 32 + k, '#2a2a2a'); px(g, sx - k, d - 21 - k, '#2a2a2a'); px(g, sx + k, d - 21 - k, '#2a2a2a'); }
      rect(g, sx - 4, d - 27, 8, 1, '#2a2a2a'); px(g, sx + 4, d - 28, '#2a2a2a'); px(g, sx - 3, d - 26, '#2a2a2a'); px(g, sx + 1, d - 26, '#2a2a2a');
      // ліхтар на стовпі
      rect(g, 20, d - 26, 1, 17, '#3a3a3a'); rect(g, 19, d - 28, 3, 3, '#ffd86a'); rect(g, 18, d - 29, 5, 1, '#2a2a2a');
      // пальмочки сереноа
      for (const x of [6, 58]) for (let k = -4; k <= 4; k++) for (let j = 0; j < 6; j++) px(g, x + Math.round(k * j * 0.35), d - 2 - j + Math.round(Math.abs(k) * j * 0.08), (k + j) % 2 ? '#4a8a4a' : '#3a7a3a');
    },
    actors() {
      return [airboat(), flamingos([[164, '#f088a0', 0], [176, '#f4a0b4', 2], [262, '#e8789a', 4]]), flock(5, { body: '#f0a0b8', wing: '#e8708a', neck: '#f4c0cc', beak: '#c8a080', legs: '#e8708a', y: 24 }),
        manatee(), gator(210, { col: '#2e3628', eye: '#d8c040' }), gator(286, { col: '#343c2c', eye: '#d8c040', len: 18 })];
    }
  };

  /* ================= ПІВДЕННА АМЕРИКА: Галапагоси ================= */
  function iguana(g, x, y, f, c) { // морська ігуана гріється на камені
    rect(g, x - 5, y - 2, 10, 2, c); for (let k = -4; k <= 3; k++) if (k % 2 === 0) px(g, x + k, y - 3, U.shade(c, 0.25));
    rect(g, x + 5 * f - (f < 0 ? 2 : 0), y - 3, 3, 2, U.shade(c, 0.1)); px(g, x + 6 * f, y - 3, '#e8483b');
    for (let k = 1; k <= 6; k++) px(g, x - (5 + k) * f, y - 1 + (k > 3 ? 1 : 0), c);
    px(g, x - 3, y, c); px(g, x + 3, y, c);
  }
  function seaLions() { // морські леви: один лежить на камені, інший виринає й гавкає
    const a = { layers: ['bg', 'surface'], t: 4, x: 230, up: 0 };
    a.update = (sc, dt) => { a.t -= dt; if (a.up > 0) { a.up -= dt; if (a.up <= 0) G.fx.ripple(a.x, sc.L.waterY); } else if (a.t <= 0) { a.x = U.rand(sc.L.anchorX + 40, W - 30); a.up = U.rand(3, 6); a.t = U.rand(10, 18); G.fx.splash(a.x, sc.L.waterY, 3); } };
    a.draw = (g, sc, t, env, layer) => {
      if (layer === 'bg') {
        const x = 300, y = sc.L.waterY - 7, lift = Math.sin(t * 0.4) > 0.6 ? 1 : 0;
        rect(g, x - 8, y, 14, 3, '#8a6a4a'); rect(g, x - 6, y - 1, 10, 1, '#9a7a58'); rect(g, x + 5, y - 3 - lift, 4, 3, '#8a6a4a'); px(g, x + 8, y - 2 - lift, '#1a1a1a'); px(g, x - 9, y + 2, '#6a4a32');
        return;
      }
      if (a.up <= 0) return;
      const x = Math.round(a.x), y = world.surfY(sc, x, t, env) - 5, bark = Math.sin(t * 6) > 0.7;
      rect(g, x - 1, y, 4, 5, '#5a4a3a'); rect(g, x, y - 2, 4, 3, '#6a5442'); px(g, x + 4, y - 1, '#6a5442'); px(g, x + 2, y - 2, '#121212'); px(g, x + 1, y - 1, '#8a7a6a');
      if (bark) { px(g, x + 5, y - 2, '#ffffff'); px(g, x + 6, y - 3, '#ffffff'); }
    };
    return a;
  }
  function boobyDive() { // блакитнонога олуша пірнає «стрілою» за рибою
    const a = { layer: 'front', t: 5, k: -1, x: 220 };
    a.update = (sc, dt) => {
      a.t -= dt;
      if (a.k < 0 && a.t <= 0) { a.k = 0; a.x = U.rand(sc.L.anchorX + 50, W - 30); }
      if (a.k >= 0) { a.k += dt / 1.6; if (a.k >= 0.62 && !a.hit) { a.hit = true; G.fx.splash(a.x, sc.L.waterY, 7); } if (a.k >= 1) { a.k = -1; a.hit = false; a.t = U.rand(7, 14); } }
    };
    a.draw = (g, sc, t, env) => {
      if (a.k < 0) return;
      const x = Math.round(a.x), wy = sc.L.waterY;
      if (a.k < 0.35) { // кружляє вгорі
        const y = 30 + Math.round(Math.sin(a.k * 20) * 2), f = Math.sin(t * 8) > 0;
        rect(g, x - 1, y, 3, 1, '#f4f0e8'); for (let k = 1; k <= 4; k++) { px(g, x - 1 - k, y - (f ? 1 : 0), '#6a5a4a'); px(g, x + 1 + k, y - (f ? 1 : 0), '#6a5a4a'); }
      } else if (a.k < 0.62) { // пірнає зі складеними крилами
        const y = Math.round(U.lerp(30, wy - 2, (a.k - 0.35) / 0.27));
        rect(g, x, y - 5, 1, 5, '#f4f0e8'); px(g, x - 1, y - 4, '#6a5a4a'); px(g, x + 1, y - 4, '#6a5a4a'); px(g, x, y, '#4a6a8a'); px(g, x, y - 6, '#3aa0e8'); px(g, x + 1, y - 6, '#3aa0e8');
      } else if (a.k > 0.8) { // виринає з рибкою
        const y = world.surfY(sc, x, t, env) - 3;
        rect(g, x - 2, y, 5, 2, '#f4f0e8'); rect(g, x + 2, y - 2, 2, 2, '#8a7a6a'); px(g, x + 4, y - 1, '#5a6a7a'); px(g, x + 5, y - 1, '#c8d4dc');
      }
    };
    return a;
  }
  TH.galapagos = {
    sky: ['#3a9ae8', '#5ab0ee', '#80c6f2', '#acdcf4', '#e0f4f4'],
    water: ['#3ab8cc', '#2496b8', '#1a6e9c', '#104c78'], tint: '#1e8ab0', surf: '#ffffff',
    bed: '#e8dcc0', bed2: '#d8c8a8', soil: '#2e2a2c', soil2: '#3a3438', bankTop: '#3a3436', bankTop2: '#2a2628',
    weeds: ['#3a9a6a', '#c86a4a', '#e8b04a'], clouds: 3, cloudPal: ['#ffffff', '#e0eef4'],
    amb: { gulls: 1, waves: 1.2, schools: 3, crabs: 2, turtle: true, jellies: 1, sparkles: true },
    paintBg(g, L, rnd) {
      // щитовий вулкан Ісабели з хмаринкою на вершині
      for (let x = 100; x < W; x++) { const d = (x - 228) / 110, h = Math.round(Math.max(0, 1 - d * d) * 40 + U.fbm(x * 0.06, 13, 2) * 4); rect(g, x, L.waterY - h, 1, h, x > 232 ? '#6a7a72' : '#7a8a80'); if (h > 4 && U.hash(x, 3, 5) < 0.3) px(g, x, L.waterY - h, '#9aa69a'); }
      for (let x = 206; x < 250; x++) { const k = Math.sin(((x - 206) / 44) * Math.PI); for (let y = 0; y < k * 4; y++) px(g, x, L.waterY - 43 - y, y > k * 2.8 ? '#ffffff' : '#eef4f6'); }
      // Скеля-Вершина (острів Бартоломе) і темні лавові скелі
      for (let x = 268; x < 292; x++) { const d = Math.abs(x - 280); const h = Math.round(d < 3 ? 34 - d * 2 : Math.max(4, 26 - d * 2.2)); rect(g, x, L.waterY - h, 1, h, x > 281 ? '#4a4246' : '#5e5458'); }
      for (let x = 100; x < 186; x++) { const edge = Math.min(x - 100, 186 - x), h = Math.round(Math.min(edge * 0.6, 3 + U.fbm(x * 0.12, 17, 3) * 12)); for (let y = 0; y < h; y++) px(g, x, L.waterY - 1 - y, y === h - 1 ? '#4e4648' : U.hash(x, y, 4) < 0.15 ? '#3e383a' : '#2a2628'); }
      // скеля для морського лева
      for (let x = 286; x < 316; x++) { const h = Math.round(Math.max(0, 6 - Math.abs(x - 300) * 0.35) + U.fbm(x * 0.3, 2, 2) * 2); for (let y = 0; y < h; y++) px(g, x, L.waterY - 1 - y, y === h - 1 ? '#4e4648' : '#2e2a2c'); }
      // кактуси-опунції
      for (const x of [118, 150, 166]) { rect(g, x, L.waterY - 22, 3, 14, '#8a6a4a'); for (const [dx, dy] of [[-4, -26], [3, -28], [-1, -31], [5, -22], [-5, -20]]) { rect(g, x + dx, L.waterY + dy, 4, 3, '#4a8a4a'); px(g, x + dx + 1, L.waterY + dy, '#6aa85a'); } }
      iguana(g, 132, L.waterY - 11, 1, '#3a3a3e'); iguana(g, 158, L.waterY - 13, -1, '#4a3e3a');
      rect(g, 100, L.waterY - 1, W - 100, 1, '#f4f0e0');
    },
    lights() { return []; },
    paintFg(g, L, rnd, terr) {
      // чорна лава біля героя з вкрапленнями й крабами «Саллі Лайтфут»
      for (let x = 0; x < L.shoreX + 6; x++) { const ty = Math.round(terr[x]); if (ty >= L.waterY + 2) continue; if (rnd() < 0.3) disc(g, x, ty + 1, 1 + rnd() * 1.5, U.pick(['#2a2628', '#3e383a', '#4a4446'])); }
      for (const [x, y] of [[8, L.feetY - 10], [22, L.feetY - 6]]) { disc(g, x, y + 4, 6, '#2e2a2c'); disc(g, x - 1, y + 3, 4, '#3e383a'); px(g, x - 3, y, '#5a5456'); }
      for (const x of [L.heroX - 26, L.shoreX - 6]) { const y = Math.round(terr[x]) - 1; rect(g, x - 1, y - 1, 4, 2, '#e8402a'); px(g, x, y - 2, '#ffd23f'); px(g, x + 1, y - 2, '#3a8ae8'); px(g, x - 2, y, '#e8402a'); px(g, x + 3, y, '#e8402a'); }
      // блакитнонога олуша й ігуана поруч із героєм
      const bx = 14, by = L.feetY - 14;
      rect(g, bx - 2, by, 5, 5, '#a89880'); rect(g, bx - 1, by + 1, 4, 4, '#f4f0e8'); rect(g, bx + 1, by - 3, 3, 3, '#f4f0e8'); px(g, bx + 3, by - 2, '#121212'); rect(g, bx + 4, by - 2, 3, 1, '#6a8a9a');
      rect(g, bx - 1, by + 5, 1, 2, '#3aa0e8'); rect(g, bx + 2, by + 5, 1, 2, '#3aa0e8'); rect(g, bx - 2, by + 7, 3, 1, '#3aa0e8'); rect(g, bx + 1, by + 7, 3, 1, '#3aa0e8');
      iguana(g, L.heroX - 34, L.feetY, 1, '#3a3a3e');
    },
    actors() { return [soarer(170, 22, 54, { body: '#1e1e24', pouch: '#e8302a', span: 8, speed: 0.18, tail: true }), seaLions(), boobyDive()]; }
  };

  /* ================= АФРИКА: мис Доброї Надії ================= */
  function tableCloth() { // «скатертина» — хмара, що стікає зі Столової гори
    const a = { layer: 'bg' };
    a.draw = (g, sc, t) => {
      const y0 = sc.L.waterY - 50;
      for (let x = 150; x < 250; x++) {
        const k = (x - 150) / 100, wob = Math.sin(x * 0.3 + t * 1.2) * 1 + Math.sin(x * 0.11 - t * 0.6) * 1.5;
        const hgt = Math.round(3 + Math.sin(k * Math.PI) * 2 + wob);
        for (let y = 0; y < hgt; y++) { g.globalAlpha = 0.9; px(g, x, y0 - 1 + y, y === 0 ? '#ffffff' : '#eef2f6'); }
        const drip = Math.round(3 + Math.max(0, Math.sin(x * 0.17 + t * 0.8)) * 7);
        if (x > 236 || x < 160) for (let y = 0; y < drip; y++) if (U.bayer(x, y) < 1 - y / drip) { g.globalAlpha = 0.65; px(g, x, y0 + hgt + y, '#f4f6f8'); }
      }
      g.globalAlpha = 1;
    };
    return a;
  }
  function penguins(list) { // африканські пінгвіни: чалапають по камінню й пірнають
    const a = { layers: ['bg', 'surface'], list: list.map(([x, swim, y]) => ({ x, x0: x, swim, y: y || 7, dir: 1, t: Math.random() * 3 })) };
    a.update = (sc, dt) => { for (const p of a.list) { p.t += dt; if (p.swim) { p.x += p.dir * 5 * dt; if (p.x > W - 14 || p.x < sc.L.anchorX + 40) p.dir = -p.dir; } else if (Math.sin(p.t * 0.5) > 0.3) { p.x += p.dir * 2 * dt; if (Math.abs(p.x - p.x0) > 6) p.dir = -p.dir; } } };
    a.draw = (g, sc, t, env, layer) => {
      for (const p of a.list) {
        const x = Math.round(p.x), f = p.dir;
        if (p.swim && layer === 'surface') { const y = world.surfY(sc, x, t, env) - 2; rect(g, x - 2, y, 5, 2, '#1e1e24'); px(g, x + 3 * f, y, '#f4f4f0'); px(g, x + 3 * f, y - 1, '#1e1e24'); px(g, x + 4 * f, y - 1, '#2a2a2a'); }
        if (!p.swim && layer === 'bg') {
          const y = sc.L.waterY - p.y, step = Math.sin(p.t * 8) > 0 ? 1 : 0;
          rect(g, x - 1, y - 6, 4, 6, '#1e1e24'); rect(g, x - (f > 0 ? 0 : -1), y - 5, 2, 5, '#f4f4f0'); px(g, x + (f > 0 ? 1 : 0), y - 5, '#1e1e24');
          px(g, x + 2 * f + (f > 0 ? 1 : 0), y - 5, '#2a2a2a'); px(g, x + (f > 0 ? 1 : 0), y - 6, '#f0a0a0');
          px(g, x, y + step, '#2a2a2a'); px(g, x + 2, y + 1 - step, '#2a2a2a');
        }
      }
    };
    return a;
  }
  function whiteShark() { // велика біла акула вистрибує з води (раз у кілька хвилин) або показує плавець
    const a = { layer: 'surface', t: 12, k: -1, x: 240, dir: 1, fin: 0 };
    a.update = (sc, dt) => {
      a.t -= dt;
      if (a.fin > 0) { a.fin -= dt; a.x += a.dir * 8 * dt; if (a.x < sc.L.anchorX + 30 || a.x > W - 10) a.dir = -a.dir; }
      if (a.k < 0 && a.t <= 0) {
        a.x = U.rand(sc.L.anchorX + 70, W - 60); a.dir = U.chance(0.5) ? 1 : -1;
        if (U.chance(0.4)) { a.k = 0; G.fx.splash(a.x, sc.L.waterY, 12); } else a.fin = U.rand(4, 7);
        a.t = U.rand(18, 34);
      }
      if (a.k >= 0) { a.k += dt / 1.2; if (a.k >= 1) { G.fx.splash(a.x + a.dir * 24, sc.L.waterY, 14); G.fx.shake(1.5, 0.2); a.k = -1; } }
    };
    a.draw = (g, sc, t, env) => {
      if (a.fin > 0) {
        const x = Math.round(a.x), y = world.surfY(sc, x, t, env);
        for (let i = 0; i < 7; i++) rect(g, x + Math.round(i * 0.35) * -a.dir, y - i, Math.max(1, 4 - Math.round(i * 0.5)), 1, '#4a5660');
        if (Math.sin(t * 9) > 0) px(g, x - 3 * a.dir, y, '#ffffff');
        return;
      }
      if (a.k < 0) return;
      const k = a.k, f = a.dir, cx = a.x + f * 24 * k, cy = sc.L.waterY - Math.sin(k * Math.PI) * 22, tilt = (0.5 - k) * 1.8;
      for (let i = -14; i <= 14; i++) {
        const u = (i + 14) / 28, half = Math.round(Math.sin(u * Math.PI) * 4.5 + (u > 0.55 ? 0.8 : 0)), xx = Math.round(cx + i * f), yy = Math.round(cy - i * tilt * 0.6);
        for (let j = -half; j <= half; j++) px(g, xx, yy + j, j > 0 ? '#f4f4f2' : j === -half ? '#3a464e' : '#5a6670');
      }
      const tx = Math.round(cx - 15 * f), ty = Math.round(cy + 15 * tilt * 0.6); for (let k2 = 0; k2 < 6; k2++) { px(g, tx - Math.round(k2 * 0.6) * f, ty - k2, '#4a5660'); px(g, tx - Math.round(k2 * 0.5) * f, ty + k2 * 0.7, '#4a5660'); }
      const fx = Math.round(cx), fy = Math.round(cy - 5); for (let k2 = 0; k2 < 5; k2++) px(g, fx - Math.round(k2 * 0.4) * f, fy - k2, '#4a5660');
      const hx = Math.round(cx + 13 * f), hy = Math.round(cy - 13 * tilt * 0.6);
      rect(g, hx - (f < 0 ? 2 : 0), hy, 3, 2, '#c8484a'); px(g, hx, hy, '#ffffff'); px(g, hx + f, hy + 1, '#ffffff'); px(g, hx - 3 * f, hy - 2, '#121212');
      if (Math.random() < 0.5) G.fx.add({ k: 'drop', x: cx - 10 * f, y: cy + 3, vx: -f * U.rand(5, 20), vy: U.rand(-10, 5), g: 160, life: 0.6, c: '#ffffff' });
    };
    return a;
  }
  function lighthouseBeam(x, y) { // маяк на мисі: промінь крутиться вночі
    return {
      layer: 'glow',
      draw(g, sc, t, env) {
        const n = env.night; if (n < 0.25) return;
        const ang = t * 1.1, c = Math.cos(ang);
        g.globalCompositeOperation = 'lighter'; g.globalAlpha = 0.22 * n * Math.abs(c);
        for (let i = 0; i < 80; i++) rect(g, x + c * i * 2, y + Math.sin(ang) * i * 0.2, 2, 2 + i * 0.05, '#fff6a0');
        g.globalAlpha = n; disc(g, x, y, 2, '#fff6c0');
        g.globalAlpha = 1; g.globalCompositeOperation = 'source-over';
      }
    };
  }
  TH.cape = {
    sky: ['#4a92d8', '#6aa6e0', '#8ebce6', '#b6d2e8', '#e2ecf0'],
    water: ['#3a8c98', '#2a6c80', '#1e5066', '#14364a'], tint: '#246a7e', surf: '#f4fcff',
    bed: '#c8bca0', bed2: '#b4a88a', soil: '#5a5a5e', soil2: '#4a4a4e', bankTop: '#7a7a7a', bankTop2: '#6a6a6a',
    weeds: ['#6a5a2a', '#8a6a2a'], clouds: 4, cloudPal: ['#ffffff', '#dce4ec'],
    amb: { gulls: 3, waves: 1.6, schools: 2, crabs: 1, jellies: 1, dolphins: true },
    paintBg(g, L, rnd) {
      // Столова гора з плоскою вершиною, Голова Лева й Пік Диявола
      for (let x = 100; x < 290; x++) {
        let top;
        if (x < 132) top = L.waterY - 4 - (x - 100) * 0.9; // Пік Диявола
        else if (x < 146) top = L.waterY - 33 - (x - 132) * 1.3;
        else if (x < 242) top = L.waterY - 51 + U.fbm(x * 0.2, 3, 2) * 1.2;
        else if (x < 262) top = L.waterY - 51 + (x - 242) * 1.6;
        else top = L.waterY - 19 + (x - 262) * 0.4;
        top = Math.round(top);
        for (let y = top; y < L.waterY; y++) {
          const k = (y - top) / (L.waterY - top);
          let c = k < 0.45 ? ((x >> 1) % 3 ? '#7a8496' : '#6e788a') : k < 0.7 ? '#5e7a6a' : '#4e6a5a'; // скелі → фінбош
          if (k < 0.45 && (x % 5 === 0)) c = '#626c7e';
          px(g, x, y, c);
        }
      }
      for (let x = 262; x < 300; x++) { const d = Math.abs(x - 280), top = Math.round(L.waterY - 10 - Math.max(0, 22 - d * 1.4)); rect(g, x, top, 1, L.waterY - top, x > 281 ? '#5a6476' : '#6a7486'); }
      // будиночки Кейптауна біля підніжжя
      for (let x = 124; x < 250; x += 5 + Math.round(rnd() * 3)) { const c = U.pick(['#f4f0e6', '#e8d8b8', '#f0c8a0', '#c8dce8']); rect(g, x, L.waterY - 6, 4, 4, c); px(g, x + 1, L.waterY - 5, '#5a6a8a'); rect(g, x - 1, L.waterY - 7, 6, 1, '#b85a3a'); }
      // маяк на скелі
      const lx = 306, ly = L.waterY - 2;
      for (let x = 294; x < W; x++) { const top = Math.round(ly - 12 - (x - 294) * 0.5); rect(g, x, top, 1, ly - top + 2, '#4a4a4e'); }
      rect(g, lx - 2, ly - 34, 5, 14, '#f4f4f0'); for (let y = ly - 32; y < ly - 20; y += 4) rect(g, lx - 2, y, 5, 2, '#e8402a');
      rect(g, lx - 3, ly - 37, 7, 3, '#3a3a3e'); rect(g, lx - 1, ly - 36, 3, 2, '#ffe680'); px(g, lx, ly - 39, '#3a3a3e');
      // гранітні валуни Боулдерс-Біч, де живуть пінгвіни
      for (const [x, r] of [[146, 5], [156, 6], [164, 4]]) { disc(g, x, L.waterY - 2, r, '#8a8480'); disc(g, x - 1, L.waterY - 3, r - 1.5, '#a8a29c'); px(g, x - 2, L.waterY - r, '#c8c2bc'); }
      rect(g, 100, L.waterY - 1, W - 100, 1, '#f4ecd8');
    },
    lights(L) { return [{ x: 306, y: L.waterY - 37, r: 7, c: '#fff0a0' }, { x: L.heroX - 26, y: L.feetY - 16, r: 6, c: '#ffd86a' }]; },
    paintFg(g, L, rnd) {
      // кам'яний хвилеріз із блоків
      const d = L.feetY, x1 = L.shoreX;
      for (let x = 0; x < x1; x++) for (let y = d; y < H; y++) {
        const bx = Math.floor((x + ((y - d) >> 3) * 5) / 11), by = (y - d) >> 3;
        const edge = (x + ((y - d) >> 3) * 5) % 11 === 0 || (y - d) % 8 === 0;
        px(g, x, y, edge ? '#4a4a4e' : U.hash(bx, by, 7) < 0.5 ? '#8a8a8e' : '#7a7a7e');
      }
      for (let x = 0; x < x1; x++) px(g, x, d, '#a8a8aa');
      for (let y = d; y < H; y++) for (let k = 0; k < 2; k++) px(g, x1 - k, y, U.hash(x1, y, 3) < 0.5 ? '#3e5a3a' : '#2e4a32'); // мушлі й водорості біля води
      // кнехт із канатом, рятувальний круг, пастка для лангустів
      rect(g, 12, d - 6, 5, 6, '#3a3a3e'); rect(g, 11, d - 7, 7, 2, '#4a4a4e'); for (let k = 0; k < 8; k++) px(g, 17 + k, d - 4 + Math.round(Math.sin(k * 0.6)), '#c8a870');
      rect(g, 33, d - 18, 3, 18, '#6a5a3a'); px(g, 34, d - 15, '#3a2e1e');
      disc(g, 34, d - 9, 4.5, '#e8402a'); disc(g, 34, d - 9, 2.2, '#6a5a3a'); for (const [dx, dy] of [[-4, 0], [4, 0], [0, -4], [0, 4]]) rect(g, 34 + dx - (dx ? 0 : 1), d - 9 + dy - (dy ? 0 : 1), dx ? 1 : 3, dy ? 1 : 3, '#ffffff'); rect(g, 33, d - 9, 3, 1, '#8a8a8e');
      const tx = L.heroX - 30; rect(g, tx, d - 7, 12, 7, '#6a5a3a'); for (let x = tx; x < tx + 12; x += 2) rect(g, x, d - 7, 1, 7, '#3a2e1e'); for (let y = d - 6; y < d; y += 2) rect(g, tx, y, 12, 1, '#3a2e1e');
      rect(g, L.heroX - 26, d - 14, 1, 7, '#3a3a3a'); rect(g, L.heroX - 27, d - 17, 3, 3, '#ffd86a');
    },
    actors(sc) { return [tableCloth(), penguins([[150, false, 6], [157, false, 6], [306, false, 13], [200, true]]), whiteShark(), lighthouseBeam(306, sc.L.waterY - 37), kelp([[146, 46, 0], [168, 52, 1.3], [196, 40, 2.1], [244, 58, 0.6], [276, 44, 2.8], [300, 50, 1.9]], ['#6a5a24', '#8a7a34', '#9a8a3a', '#c8a84a'])]; }
  };

  /* ================= АВСТРАЛІЯ: Какаду ================= */
  function rockArt(g, x, y) { // наскельні малюнки в «рентгенівському» стилі: риба-баррамунді й кенгуру
    const w = '#e8cdb0', r = '#b0502a';
    rect(g, x, y, 10, 4, w); px(g, x - 1, y + 1, w); px(g, x - 1, y + 2, w); px(g, x - 2, y, w); px(g, x - 2, y + 3, w); px(g, x + 10, y + 1, w); px(g, x + 10, y + 2, w);
    for (let k = 1; k < 9; k += 2) px(g, x + k, y + 1, r), px(g, x + k, y + 2, r); px(g, x + 8, y + 1, '#2a1a10');
    const kx = x + 18, ky = y - 2;
    rect(g, kx, ky, 5, 6, w); rect(g, kx + 4, ky - 3, 2, 3, w); px(g, kx + 5, ky - 4, w); px(g, kx + 6, ky - 2, w); rect(g, kx - 4, ky + 5, 5, 1, w); rect(g, kx + 2, ky + 6, 1, 2, w); rect(g, kx + 3, ky + 7, 3, 1, w);
    for (let k = 1; k < 5; k++) px(g, kx + k, ky + 2, r);
  }
  function termiteMound(g, x, base, h) {
    for (let i = 0; i < h; i++) { const k = i / h, w = Math.round(4 * (1 - k * 0.7) + Math.sin(i * 0.9) * 0.8); rect(g, x - w, base - i, w * 2 + 1, 1, i % 3 ? '#c86a3a' : '#a85a30'); }
    for (const [dx, hh] of [[-3, h * 0.6], [3, h * 0.75]]) for (let i = 0; i < hh; i++) px(g, x + dx, base - i, '#b86034');
  }
  function paperbark(g, x, base, h, rnd) { // паперове дерево: білий кострубатий стовбур
    for (let i = 0; i < h; i++) { const xx = x + Math.round(Math.sin(i * 0.15) * 1.5); rect(g, xx, base - i, 2, 1, i % 5 === 0 ? '#c8c0b0' : '#f0ece4'); }
    tree(g, x + Math.round(Math.sin(h * 0.15) * 1.5), base - h + 6, 8 + rnd() * 3, { trunk: '#e8e4da', dark: '#4a6a4a', mid: '#6a8a5a', light: '#8aa46a', hi: '#a8b87a' }, rnd);
  }
  function archerfish() { // бризкун збиває комаху струменем води з гілки
    const a = { layer: 'front', t: 4, k: -1, x: 200 };
    a.update = (sc, dt) => { a.t -= dt; if (a.k < 0 && a.t <= 0) { a.k = 0; a.x = U.rand(170, 260); } if (a.k >= 0) { a.k += dt / 1.3; if (a.k >= 1) { a.k = -1; a.t = U.rand(6, 12); G.fx.ripple(a.x + 18, sc.L.waterY); } } };
    a.draw = (g, sc, t) => {
      const x = Math.round(a.x), wy = sc.L.waterY, bugY = wy - 26;
      // гілка над водою з комахою
      for (let k = 0; k < 30; k++) px(g, x + 6 + k, bugY - 2 + Math.round(k * 0.1), '#5a4a3a');
      for (let k = 0; k < 8; k++) px(g, x + 14 + k * 2, bugY - 3 - (k % 2), '#4a7a3a');
      if (a.k < 0) { px(g, x + 18, bugY - 3, '#2a2a2a'); px(g, x + 19, bugY - 4, '#c8e0ff'); return; }
      if (a.k < 0.4) { // струмінь
        const n = Math.round((a.k / 0.4) * 12);
        for (let i = 0; i < n; i++) { const tt = i / 12; px(g, Math.round(x + tt * 18), Math.round(wy - 2 - tt * (wy - 2 - bugY) - Math.sin(tt * Math.PI) * 4), '#e8f8ff'); }
        px(g, x + 18, bugY - 3, '#2a2a2a');
        rect(g, x - 2, wy - 1, 3, 1, '#d8d0a0'); px(g, x, wy - 2, '#2a2a2a');
      } else { // комаха падає у воду
        const k = (a.k - 0.4) / 0.6, y = Math.round(bugY - 3 + k * (wy - bugY + 2));
        px(g, x + 18, Math.min(y, wy - 1), '#2a2a2a'); if (k < 0.5) { px(g, x + 17, bugY - 1, '#e8f8ff'); px(g, x + 19, bugY, '#e8f8ff'); }
      }
    };
    return a;
  }
  function flyingFoxes() { // летючі лисиці вилітають у сутінках
    const a = { layer: 'sky', list: [] };
    for (let i = 0; i < 7; i++) a.list.push({ x: Math.random() * W, y: 18 + Math.random() * 36, v: U.rand(10, 18), ph: Math.random() * 6 });
    a.update = (sc, dt) => { for (const b of a.list) { b.x += b.v * dt; b.ph += dt * 7; if (b.x > W + 8) { b.x = -8; b.y = 18 + Math.random() * 36; } } };
    a.draw = (g, sc, t, env) => {
      const dusk = Math.max(0, 1 - Math.abs(env.night - 0.5) * 2.2); if (dusk < 0.1) return;
      g.globalAlpha = Math.min(1, dusk * 1.4);
      for (const b of a.list) { const x = Math.round(b.x), y = Math.round(b.y + Math.sin(b.ph * 0.4) * 2), f = Math.sin(b.ph) > 0 ? 1 : -1; rect(g, x - 1, y, 3, 1, '#2a1e1e'); for (let k = 1; k <= 3; k++) { px(g, x - 1 - k, y - f * (k > 1 ? 1 : 0), '#2a1e1e'); px(g, x + 1 + k, y - f * (k > 1 ? 1 : 0), '#2a1e1e'); } }
      g.globalAlpha = 1;
    };
    return a;
  }
  TH.kakadu = {
    sky: ['#3a8ee0', '#5aa4e6', '#84bce8', '#b6d4e2', '#f0e2c8'],
    water: ['#6a8a62', '#4e6c4c', '#38503a', '#243628'], tint: '#4e6e4a', surf: '#eef4d8',
    bed: '#8a6a4a', bed2: '#7a5a3e', soil: '#a85a34', soil2: '#944e2c', bankTop: '#c8a060', bankTop2: '#b88a4a',
    weeds: ['#4a7a3a', '#6a8a3a'], clouds: 3, cloudPal: ['#ffffff', '#f0e4dc'],
    amb: { dragonflies: 3, butterflies: 2, fireflies: 10, schools: 2, jumpers: true, crayfish: 1, lily: true, striders: 2 },
    paintBg(g, L, rnd) {
      // червоний пісковиковий уступ Арнем-Ленду з шарами
      for (let x = 96; x < W; x++) {
        const top = Math.round(L.waterY - 44 + U.fbm(x * 0.04, 21, 3) * 16 + (x < 140 ? (140 - x) * 0.5 : 0));
        for (let y = top; y < L.waterY; y++) {
          const layer = Math.floor((y + U.fbm(x * 0.1, 4, 2) * 3) / 4) % 3;
          let c = layer === 0 ? '#c8602e' : layer === 1 ? '#b0502a' : '#d8783a';
          if (U.hash(x >> 2, y, 9) < 0.08) c = '#8a3a20'; // тріщини
          if (y - top < 2) c = '#e8904a';
          px(g, x, y, c);
        }
      }
      rockArt(g, 180, L.waterY - 32); rockArt(g, 252, L.waterY - 26);
      // підніжжя: савана, пандануси, термітники й паперові дерева
      hills(g, 141, L.waterY - 10, 6, '#8a8a4a', L.waterY, '#a8a05a', 0.03);
      for (const [x, h] of [[128, 16], [214, 20], [296, 14]]) termiteMound(g, x, L.waterY - 3, h);
      for (const [x, h] of [[146, 30], [168, 24], [236, 34], [278, 26]]) paperbark(g, x, L.waterY - 2, h, rnd);
      for (const x of [196, 312]) palm(g, x, L.waterY - 2, 18, 0.2, rnd);
      rect(g, 96, L.waterY - 2, W - 96, 2, '#7a7a3a');
    },
    lights(L) { return [{ x: L.heroX - 30, y: L.feetY - 4, r: 10, c: '#ff8a3a', torch: false }]; },
    paintFg(g, L, rnd, terr) {
      for (let x = 0; x < L.shoreX + 4; x++) { const ty = Math.round(terr[x]); if (ty >= L.waterY) continue; if (rnd() < 0.5) { const h = 1 + Math.floor(rnd() * 4); for (let k = 1; k <= h; k++) px(g, x, ty - k, k === h ? '#d8c060' : '#a8a04a'); } }
      // табличка «Небезпечно: крокодили» і багаття
      const sx = 24, d = L.feetY;
      rect(g, sx, d - 20, 1, 20, '#6a4a2a'); rect(g, sx - 7, d - 28, 15, 9, '#f0c820'); rect(g, sx - 7, d - 28, 15, 1, '#2a2a2a'); rect(g, sx - 7, d - 20, 15, 1, '#2a2a2a');
      rect(g, sx - 5, d - 25, 10, 2, '#2a2a2a'); px(g, sx + 5, d - 26, '#2a2a2a'); px(g, sx - 3, d - 23, '#2a2a2a'); px(g, sx + 2, d - 23, '#2a2a2a'); rect(g, sx - 6, d - 22, 13, 1, '#e8402a');
      const fx = L.heroX - 30; for (let k = 0; k < 7; k++) px(g, fx - 3 + k, d - 1 - (k % 2), '#4a3020'); rect(g, fx - 2, d - 2, 5, 1, '#6a4a2a');
      for (const x of [6, 44]) termiteMound(g, x, d + 1, 22 + Math.round(rnd() * 6));
      for (let x = L.shoreX - 12; x < L.shoreX + 10; x += 3) reed(g, x, Math.round(terr[x]) - 1, 10 + Math.floor(rnd() * 8), '#5a7a2a', '#a89a4a');
    },
    actors() {
      return [gator(240, { col: '#4a4e2e', eye: '#e8c040', len: 26, lunge: true, v: 2 }), archerfish(), flyingFoxes(),
        flock(9, { body: '#2a2a2a', wing: '#f4f4f0', tip: '#2a2a2a', neck: '#2a2a2a', beak: '#c8a080', y: 26, v: 14 }),
        soarer(220, 28, 50, { body: '#2a2a2e', head: '#f4f4f0', span: 7, speed: 0.15 }),
        { layer: 'glow', draw(g, sc, t, env) { if (env.night < 0.3) return; const x = sc.L.heroX - 30, y = sc.L.feetY - 3; for (let k = 0; k < 4; k++) { const fl = Math.sin(t * 13 + k * 2) > 0 ? 1 : 0; px(g, x - 1 + k, y - fl - (k === 1 || k === 2 ? 2 : 0), k % 2 ? '#ffd23f' : '#ff7a1a'); } } }];
    }
  };
})();

/*
 * Тематичне головне меню: Різдво, осінь, весна, літо.
 * «Авто» обирає тему за календарем (з 1 грудня до 19 січня — Різдво).
 * Тема задає сцену за титулом (місце, час доби, погоду), музику, шапку героя
 * і власні прикраси: ялинку з гірляндою, сніговика, подарунки й сани в небі, листопад чи пелюстки.
 */
(function () {
  'use strict';
  const G = window.G, U = G.U, W = G.W, H = G.H;
  const S = (G.season = {});

  S.THEMES = {
    summer: { name: 'Літо', loc: 'river', clock: 0.42, wx: 'clear', k: 0, music: 'title', sub: 'піксельна рибалка' },
    christmas: { name: 'Різдво', loc: 'winter', heroX: 70, clock: 0.8, wx: 'snow', k: 0.75, music: 'xmas', sub: 'різдвяна рибалка', hat: 'santa', greet: 'Веселого Різдва й щасливого Нового року!' },
    autumn: { name: 'Осінь', loc: 'river', clock: 0.74, wx: 'cloudy', k: 0.35, music: 'title', sub: 'осіння рибалка', fall: 'leaves' },
    spring: { name: 'Весна', loc: 'lake', clock: 0.36, wx: 'clear', k: 0, music: 'title', sub: 'весняна рибалка', fall: 'petals' }
  };
  S.LIST = ['auto', 'christmas', 'autumn', 'spring', 'summer'];

  S.auto = (d = new Date()) => {
    const m = d.getMonth(), day = d.getDate();
    if (m === 11 || (m === 0 && day <= 19)) return 'christmas';
    if (m >= 8 && m <= 10) return 'autumn';
    if (m >= 2 && m <= 4) return 'spring';
    return 'summer';
  };
  S.current = () => {
    const v = (G.save && G.save.data.settings.menuTheme) || 'auto';
    return S.THEMES[v] ? v : S.auto();
  };
  S.theme = () => S.THEMES[S.current()];

  /* ---------- сцена за титулом ---------- */
  let parts = [], sleigh = null, sleighT = 3, t = 0;
  S.setupTitle = () => {
    const th = S.theme(), game = G.game;
    game.loc = G.LOCS[th.loc];
    game.sc = G.world.get(th.loc);
    game.L = game.sc.L;
    game.fishes = [];
    game.hooked = game.biter = game.lure = game.show = game.F = null;
    game.ev = { timer: 99, frenzy: 0, bossT: 99, frenzyCount: 0 };
    game.wx = { type: th.wx, k: th.k, t: 1e9, next: th.wx, wind: th.wx === 'snow' ? 0.15 : 0.1, windT: 0.1 };
    game.titleClock = th.clock;
    game.titleHeroX = th.heroX != null ? th.heroX : null;
    game.env = G.world.env(th.clock, th.wx, th.k, game.wx.wind);
    for (let i = 0; i < 7; i++) game.spawnFish(true);
    parts = [];
    sleigh = null;
    sleighT = 2.5;
  };

  S.update = (dt) => {
    const game = G.game;
    if (game.state !== 'title') return;
    t += dt;
    const th = S.theme();
    if (th.fall) {
      const max = th.fall === 'leaves' ? 26 : 34;
      if (parts.length < max && Math.random() < dt * 8) {
        const leaves = th.fall === 'leaves';
        parts.push({
          x: U.rand(-20, W), y: -4, vx: U.rand(6, 16), vy: U.rand(8, 16), ph: U.rand(0, 6), sp: U.rand(2, 4),
          c: leaves ? U.pick(['#e8842a', '#d8482a', '#f0b83a', '#b8602a', '#f2d050']) : U.pick(['#ffd0e0', '#ffffff', '#ffb8d0', '#ffe4ee']),
          big: leaves && Math.random() < 0.5
        });
      }
      for (let i = parts.length - 1; i >= 0; i--) {
        const p = parts[i];
        p.ph += dt * p.sp;
        p.x += (p.vx + Math.sin(p.ph) * 10) * dt;
        p.y += p.vy * dt;
        if (p.y > H + 4 || p.x > W + 6) parts.splice(i, 1);
      }
    }
    if (S.current() === 'christmas') {
      sleighT -= dt;
      if (!sleigh && sleighT <= 0) sleigh = { x: -70, y: U.rand(20, 34), v: U.rand(26, 34) };
      if (sleigh) {
        sleigh.x += sleigh.v * dt;
        if (Math.random() < dt * 30) G.fx.sparkle(sleigh.x + 2, sleigh.y + 4 + U.rand(-1, 1), U.pick(['#fff6a0', '#ffffff', '#ffd23f']));
        if (sleigh.x > W + 20) { sleigh = null; sleighT = U.rand(7, 12); }
      }
    }
  };

  const px = (g, x, y, c) => { g.fillStyle = c; g.fillRect(Math.round(x), Math.round(y), 1, 1); };
  const rect = (g, x, y, w, h, c) => { g.fillStyle = c; g.fillRect(Math.round(x), Math.round(y), w, h); };
  const LIGHTS = ['#ff4d4d', '#ffd23f', '#4db8ff', '#63d471', '#ff8fd0'];

  // ялинка: ярусами, зі снігом на гілках; повертає точки для лампочок
  function tree(g, x, base) {
    rect(g, x - 2, base - 6, 4, 6, '#5a3a22');
    rect(g, x - 2, base - 6, 1, 6, '#7a5232');
    const tiers = [[0, 15, 13], [9, 12, 12], [17, 9, 11], [24, 6, 9]];
    const bulbs = [];
    for (const [off, hw, h] of tiers) {
      const b0 = base - 4 - off;
      for (let r = 0; r < h; r++) {
        const w = Math.max(1, Math.round((hw * (r + 1)) / h));
        const y = b0 - h + r + 1;
        for (let k = -w; k <= w; k++) {
          const edge = Math.abs(k) >= w - 1;
          let c = (k + r) % 5 === 0 ? '#1e5a32' : '#2a7a3e';
          if (k > w * 0.3) c = '#1e5a32';
          if (edge && r === h - 1) c = '#f2f7fc';
          else if (r % 4 === 0 && k < -w * 0.2 && !edge) c = '#e6eef8';
          px(g, x + k, y, c);
        }
      }
      for (let i = 0; i < 5; i++) {
        const k = (i + 0.5) / 5, ry = b0 - Math.round(h * 0.25) + Math.round(k * 3);
        bulbs.push([x - hw * 0.8 + k * hw * 1.6, ry - Math.round(Math.sin(k * Math.PI) * 2)]);
      }
    }
    return bulbs;
  }
  function gift(g, x, y, w, h, c, rib) {
    rect(g, x - 1, y - 1, w + 2, h + 2, '#1b1020');
    rect(g, x, y, w, h, c);
    rect(g, x, y, w, 1, U.shade(c, 0.25));
    rect(g, x + (w >> 1), y, 1, h, rib);
    rect(g, x, y + (h >> 1), w, 1, rib);
    px(g, x + (w >> 1) - 1, y - 2, rib); px(g, x + (w >> 1) + 1, y - 2, rib);
  }
  const TREE_X = 24;
  // Дідух — різдвяний сніп із золотого колосся, перев'язаний стрічкою
  function didukh(g, x, base) {
    for (let i = -4; i <= 4; i++) {
      const top = base - 20 - (4 - Math.abs(i)) * 2;
      for (let y = base - 1; y > top; y--) {
        const spread = y < base - 12 ? Math.round(i * (1 + (base - 12 - y) * 0.12)) : y > base - 6 ? Math.round(i * 0.8) : Math.round(i * 0.45);
        px(g, x + spread, y, (i + y) % 3 ? '#e0b050' : '#c8902a');
      }
      const tx = x + Math.round(i * (1 + (base - 12 - top) * 0.12));
      px(g, tx, top, '#f0d070'); px(g, tx - 1, top + 1, '#f0d070'); px(g, tx + 1, top + 1, '#d8a840');
    }
    rect(g, x - 3, base - 9, 7, 2, '#d8392f');
    px(g, x - 4, base - 8, '#d8392f'); px(g, x + 4, base - 7, '#a82a22'); px(g, x + 5, base - 6, '#d8392f');
  }
  function snowman(g, x, base) {
    const ball = (cx, cy, r) => {
      for (let yy = -r; yy <= r; yy++) for (let xx = -r; xx <= r; xx++) {
        const d = xx * xx + yy * yy;
        if (d > r * r + r * 0.6) continue;
        let c = '#f4f8fc';
        if (xx + yy > r * 0.55) c = '#c8d4e4';
        if (d > (r - 1) * (r - 1) + r * 0.6) c = xx + yy > 0 ? '#9aaac0' : '#dbe4f0';
        px(g, cx + xx, cy + yy, c);
      }
    };
    ball(x, base - 6, 6);
    ball(x, base - 16, 5);
    ball(x, base - 24, 4);
    // шарф і ніс-морквинка
    rect(g, x - 4, base - 21, 9, 2, '#d8392f');
    rect(g, x + 2, base - 20, 2, 4, '#a82a22');
    px(g, x - 2, base - 25, '#1b1020'); px(g, x + 1, base - 25, '#1b1020');
    rect(g, x + 1, base - 23, 3, 1, '#ff8a2a'); px(g, x + 4, base - 23, '#e8701a');
    px(g, x - 1, base - 22, '#1b1020'); px(g, x, base - 21, '#1b1020'); px(g, x + 1, base - 22, '#1b1020');
    px(g, x, base - 15, '#1b1020'); px(g, x, base - 12, '#1b1020');
    // відро-капелюх
    rect(g, x - 4, base - 29, 8, 1, '#3a3a46'); rect(g, x - 3, base - 33, 6, 4, '#4a4a5a'); rect(g, x - 3, base - 33, 6, 1, '#6a6a7a');
    // руки-гілочки
    for (let i = 0; i < 7; i++) { px(g, x - 5 - i, base - 17 - (i >> 1), '#5a3a22'); px(g, x + 5 + i, base - 17 - (i >> 1), '#5a3a22'); }
    px(g, x - 10, base - 21, '#5a3a22'); px(g, x + 10, base - 21, '#5a3a22');
  }
  function drawSleigh(g, s) {
    const x = Math.round(s.x), y = Math.round(s.y + Math.sin(t * 3) * 2);
    // троє оленів попереду
    for (let i = 0; i < 3; i++) {
      const rx = x + 16 + i * 11, ry = y + Math.round(Math.sin(t * 6 + i) * 1);
      rect(g, rx, ry, 7, 3, '#6a4428'); rect(g, rx + 6, ry - 3, 2, 3, '#6a4428'); rect(g, rx + 7, ry - 4, 2, 2, '#7a5232');
      px(g, rx + 7, ry - 6, '#c8a070'); px(g, rx + 9, ry - 6, '#c8a070'); px(g, rx + 8, ry - 5, '#c8a070');
      const leg = Math.sin(t * 12 + i) > 0 ? 1 : 0;
      px(g, rx + 1, ry + 3, '#4a2c18'); px(g, rx + 1 + leg, ry + 4, '#4a2c18');
      px(g, rx + 5, ry + 3, '#4a2c18'); px(g, rx + 5 - leg, ry + 4, '#4a2c18');
      if (i === 2) px(g, rx + 9, ry - 3, '#ff3b3b');
      // упряж
      for (let k = 0; k < 4; k++) px(g, rx - 4 + k, ry + 1, '#ffd23f');
    }
    // сани з мішком подарунків і Святим Миколаєм
    rect(g, x, y + 1, 13, 4, '#c8282a'); rect(g, x, y + 1, 13, 1, '#e84a3a'); rect(g, x + 1, y + 3, 11, 1, '#ffd23f');
    rect(g, x - 1, y + 6, 16, 1, '#ffd23f'); px(g, x + 15, y + 5, '#ffd23f');
    rect(g, x + 1, y - 4, 5, 5, '#8a5a2a'); px(g, x + 3, y - 5, '#8a5a2a');
    rect(g, x + 7, y - 3, 4, 4, '#d8392f'); rect(g, x + 7, y - 5, 4, 2, '#f4c8a4'); rect(g, x + 7, y - 4, 4, 1, '#ffffff');
    rect(g, x + 7, y - 7, 4, 2, '#d8392f'); px(g, x + 6, y - 7, '#ffffff');
  }

  S.drawSky = (g) => {
    if (G.game.state !== 'title' || S.current() !== 'christmas') return;
    if (sleigh) drawSleigh(g, sleigh);
  };
  let bulbs = [];
  S.drawBack = (g) => {
    const game = G.game;
    if (game.state !== 'title' || S.current() !== 'christmas') return;
    const L = game.L, base = L.feetY;
    bulbs = tree(g, TREE_X, base);
    gift(g, TREE_X - 16, base - 5, 6, 5, '#d8392f', '#ffd23f');
    gift(g, TREE_X + 7, base - 6, 7, 6, '#3a6fd4', '#f4f4f4');
    gift(g, TREE_X - 7, base - 4, 5, 4, '#ffd23f', '#d8392f');
    gift(g, TREE_X + 15, base - 4, 4, 4, '#5aa65a', '#ff4d4d');
    didukh(g, 47, base);
    // гірлянда вздовж верху екрана
    for (let x = 0; x <= W; x++) {
      const seg = x % 40, y = 3 + Math.round(Math.sin((seg / 40) * Math.PI) * 5);
      px(g, x, y, '#2a3a2a');
    }
  };
  // лампочки світяться й після нічного затемнення
  S.drawGlow = (g) => {
    const game = G.game;
    if (game.state !== 'title' || S.current() !== 'christmas') return;
    const L = game.L;
    const lamp = (x, y, c, i) => {
      const on = Math.sin(t * 3 + i * 1.7) > -0.3;
      if (on) { g.globalAlpha = 0.28; g.fillStyle = c; g.fillRect(Math.round(x) - 1, Math.round(y) - 1, 3, 3); g.globalAlpha = 1; }
      px(g, x, y, on ? c : U.shade(c, -0.55));
    };
    bulbs.forEach(([x, y], i) => lamp(x, y, LIGHTS[i % LIGHTS.length], i));
    for (let i = 0, x = 4; x < W; x += 8, i++) {
      const seg = x % 40, y = 4 + Math.round(Math.sin((seg / 40) * Math.PI) * 5);
      lamp(x, y, LIGHTS[i % LIGHTS.length], i + 3);
    }
    // зірка на верхівці
    const sx = TREE_X, sy = L.feetY - 38, tw = 0.6 + 0.4 * Math.sin(t * 4);
    g.globalAlpha = 0.25 * tw; g.fillStyle = '#fff6a0'; g.fillRect(sx - 4, sy - 4, 9, 9); g.globalAlpha = 1;
    rect(g, sx - 1, sy - 1, 3, 3, '#ffd23f');
    px(g, sx, sy - 3, '#ffd23f'); px(g, sx, sy - 2, '#ffd23f'); px(g, sx, sy + 2, '#ffd23f');
    px(g, sx - 3, sy, '#ffd23f'); px(g, sx - 2, sy, '#ffd23f'); px(g, sx + 2, sy, '#ffd23f'); px(g, sx + 3, sy, '#ffd23f');
    px(g, sx, sy, '#ffffff');
  };
  S.drawFront = (g) => {
    if (G.game.state !== 'title' || !parts.length) return;
    for (const p of parts) {
      const flip = Math.sin(p.ph) > 0;
      px(g, p.x, p.y, p.c);
      if (p.big) px(g, p.x + (flip ? 1 : -1), p.y + 1, U.shade(p.c, -0.2));
      else if (flip) px(g, p.x + 1, p.y, U.shade(p.c, -0.15));
    }
  };
})();

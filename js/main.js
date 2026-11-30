/* Запуск, ігровий цикл, рендер 320×180 з цілим масштабуванням і чітким піксельним текстом поверх */
(function () {
  'use strict';
  const G = window.G, U = G.U;
  const W = G.W, H = G.H;
  const FONT = '"Tiny5", "Courier New", monospace';
  let screen, sg, buf, bg, k = 4, last = 0;

  function resize() {
    const dpr = Math.max(1, Math.min(3, window.devicePixelRatio || 1));
    const vw = window.innerWidth, vh = window.innerHeight;
    k = Math.max(1, Math.floor(Math.min((vw * dpr) / W, (vh * dpr) / H)));
    screen.width = W * k;
    screen.height = H * k;
    document.documentElement.style.setProperty('--s', k / dpr + 'px');
    sg.imageSmoothingEnabled = false;
  }

  function init() {
    G.save.load();
    screen = document.getElementById('screen');
    sg = screen.getContext('2d');
    [buf, bg] = U.canvas(W, H);
    G.buf = buf;
    G.ui.init();
    G.bindInput(screen);
    resize();
    window.addEventListener('resize', resize);
    // кирилиця Tiny5 вантажиться окремим піднабором — просимо її заздалегідь
    if (document.fonts && document.fonts.load) document.fonts.load('16px Tiny5', 'Щукаїґє АБВ abc 123').catch(() => {});
    const game = G.game;
    game.loc = G.LOCS.river;
    game.sc = G.world.get('river');
    game.L = game.sc.L;
    game.ev = { timer: 99, frenzy: 0, bossT: 99, frenzyCount: 0 };
    game.wx = { type: 'clear', k: 0, t: 999, next: 'cloudy', wind: 0.1, windT: 0.1 };
    game.env = G.world.env(G.save.data.clock, 'clear', 0, 0.1);
    for (let i = 0; i < 7; i++) game.spawnFish(true);
    game.state = 'title';
    G.ui.showTitle();
    requestAnimationFrame(loop);
  }

  function loop(now) {
    const dt = Math.min(0.05, (now - last) / 1000 || 0.016);
    last = now;
    const game = G.game;
    if (G.net) G.net.tick();
    if (!game.paused) game.update(dt);
    if (game.state === 'title') {
      for (const f of game.fishes) { f.x += f.vx * dt; if (f.x < game.L.fishMinX + 6 || f.x > W - 6) f.vx = -f.vx; f.face = f.vx >= 0 ? 1 : -1; }
    }
    if (game.sc && game.env) G.world.update(game.sc, dt, game.t, game.env);
    G.fx.update(dt);
    G.ui.tickHud(dt);
    if (G.ui.fireworks > 0 && Math.random() < dt * 2.5) { G.ui.fireworks -= 0.25; G.fx.firework(U.rand(60, 260), U.rand(20, 70)); }
    render();
    G.input.endFrame();
    requestAnimationFrame(loop);
  }

  function render() {
    const game = G.game, sc = game.sc, env = game.env;
    if (!sc || !env) return;
    const g = bg, t = game.t;
    g.save();
    const [ox, oy] = G.fx.offset();
    g.translate(ox, oy);
    G.world.drawSky(g, sc, t, env);
    G.world.drawBack(g, sc, t, env);
    game.drawFishes(g);
    G.fx.drawParts(g);
    G.world.drawWaterFront(g, sc, t, env);
    G.fx.drawRipples(g);
    G.world.drawFore(g, sc);
    game.drawHero(g);
    if (game.state !== 'title') game.drawTackle(g);
    game.drawAirFish(g);
    game.drawCatch(g);
    G.world.drawAmbientFront(g, sc, t, env);
    G.world.drawLight(g, sc, t, env);
    g.restore();

    if (game.wantPhoto) {
      const rec = game.wantPhoto;
      game.wantPhoto = null;
      const L = game.L, pw = 104, ph = 78;
      const x0 = U.clamp(L.heroX - 66, 0, W - pw), y0 = U.clamp(L.feetY - 68, 0, H - ph);
      const [pc, pg] = U.canvas(pw, ph);
      pg.drawImage(buf, x0, y0, pw, ph, 0, 0, pw, ph);
      G.ui.showTrophy(rec, pc);
    }
    sg.imageSmoothingEnabled = false;
    sg.drawImage(buf, 0, 0, W * k, H * k);
    drawHUD();
  }

  /* ---------- піксельний текст: Tiny5, розмір кратний пікселю, контур з пікселів ---------- */
  function text(str, x, y, s, col, align = 'center') {
    const u = s * k; // один піксель шрифту у фізичних пікселях
    sg.font = `${8 * u}px ${FONT}`;
    sg.textAlign = align;
    sg.textBaseline = 'middle';
    const px = Math.round((x * k) / u) * u, py = Math.round((y * k) / u) * u;
    sg.fillStyle = '#140f1f';
    for (const [dx, dy] of [[-1, 0], [1, 0], [0, -1], [0, 1], [-1, -1], [1, -1], [-1, 1], [1, 1]]) sg.fillText(str, px + dx * u, py + dy * u);
    sg.fillStyle = col;
    sg.fillText(str, px, py);
  }
  const box = (x, y, w, h, col) => { sg.fillStyle = col; sg.fillRect(Math.round(x * k), Math.round(y * k), Math.round(w * k), Math.round(h * k)); };
  const sz = (v) => (v > 3 ? (v >= 9 ? 2 : 1) : v);

  function drawHUD() {
    const game = G.game, L = game.L, fx = G.fx;
    if (!L) return;
    const { by } = game.heroGeom();
    if (game.state === 'charge') {
      const x = L.heroX - 16, y = by - 14, w = 32;
      box(x - 1, y - 1, w + 2, 6, '#140f1f');
      const p = game.power;
      box(x, y, w * p, 4, p < 0.5 ? '#63d471' : p < 0.8 ? '#ffd23f' : '#ff6a5a');
      box(x + w * p - 0.5, y - 2, 1, 8, '#ffffff');
      text('СИЛА', L.heroX, y - 6, 1, '#ffffff');
      const tx = game.castTarget(p);
      const blink = Math.sin(game.t * 14) > 0;
      box(tx - 1.5, L.waterY - 7, 3, 1, blink ? '#ffffff' : '#ffd23f');
      box(tx - 0.5, L.waterY - 6, 1, 2, blink ? '#ffffff' : '#ffd23f');
      if (Math.abs(game.wx.wind) > 0.3) text(game.wx.wind > 0 ? 'вітер >>' : '<< вітер', tx, L.waterY - 13, 1, '#cfe8ff');
    }
    if (game.state === 'wait' && game.biter && game.biter.state === 'bite') {
      const s = Math.abs(Math.sin(game.t * 16)) > 0.5 ? 3 : 2;
      text('!', L.heroX, by - 12, s, '#ffd23f');
    }
    if (game.state === 'fight' && game.hooked) {
      const f = game.hooked, T = game.tension;
      const x = W - 16, y = 50, h = 80;
      box(x - 1, y - 1, 8, h + 2, '#140f1f');
      box(x, y, 6, h * 0.14, '#ff6a5a');
      box(x, y + h * 0.14, 6, h * 0.26, '#ffd23f');
      box(x, y + h * 0.4, 6, h * 0.6, '#63d471');
      const ny = y + h * (1 - U.clamp(T, 0, 1.05) / 1.05);
      const sh = T > 0.86 ? U.rand(-0.6, 0.6) : 0;
      box(x - 4 + sh, ny - 1, 14, 2, '#ffffff');
      box(x - 5 + sh, ny - 2, 2, 4, '#ffffff');
      text('НАТЯГ', x + 3, y - 6, 1, '#ffffff');
      const bw = 70, bx = W / 2 - bw / 2, byy = 30;
      text(f.junk ? 'Щось важке…' : f.boss ? 'БОС!' : 'Сила риби', W / 2, byy - 6, 1, f.boss ? '#d38bff' : '#ffffff');
      box(bx - 1, byy - 1, bw + 2, 5, '#140f1f');
      box(bx, byy, bw * f.St, 3, f.St > 0.5 ? '#ff6a5a' : f.St > 0.2 ? '#ffd23f' : '#63d471');
      const D = Math.hypot(f.x - L.anchorX, f.y - L.anchorY);
      text(Math.round(D / 5) + ' м', W / 2, byy + 9, 1, '#cfe8ff');
      if (D > game.stats().line * 0.8) text('Волосінь закінчується!', W / 2, byy + 17, 1, '#ff8a7a');
    }
    if (game.hint && game.state !== 'title') {
      if (game.hintBig) text(game.hint, W / 2, H - 34, Math.abs(Math.sin(game.t * 10)) > 0.4 ? 3 : 2, game.hint === 'ТИСНИ!' ? '#ffd23f' : '#ff6a5a');
      else text(game.hint, W / 2 + 20, H - 26, 1, '#ffffff');
    }
    if (game.frenzy() && game.state !== 'title') text('ЖОР! ×2  ' + Math.ceil(game.ev.frenzy) + 'с', 6, 44, 1, '#ffd23f', 'left');
    // зворотний відлік змагання
    const m = game.match;
    if (m && m.phase === 'countdown') {
      const left = Math.max(0, Math.ceil((m.startAt - Date.now()) / 1000));
      box(0, H / 2 - 26, W, 44, 'rgba(20,15,31,0.55)');
      text(left > 0 ? String(left) : 'СТАРТ!', W / 2, H / 2 - 6, 4, '#ffd23f');
      text(G.net.MODES[m.mode].name + ' · ' + G.LOCS[m.loc].name, W / 2, H / 2 + 12, 1, '#ffffff');
    }
    for (const t of fx.texts) {
      sg.globalAlpha = Math.min(1, t.life / 0.4);
      text(t.str, t.x, t.y, sz(t.size), t.c);
      sg.globalAlpha = 1;
    }
    for (const b of fx.banners) {
      const age = b.max - b.life;
      sg.globalAlpha = Math.min(1, b.life / 0.4, age / 0.15);
      text(b.str, W / 2, 64, age < 0.12 ? 3 : 2, b.c);
      if (b.sub) text(b.sub, W / 2, 78, 1, '#ffffff');
      sg.globalAlpha = 1;
    }
  }

  window.addEventListener('DOMContentLoaded', init);
})();

/* Запуск, ігровий цикл, рендер у низькій роздільності + чіткий HUD поверх */
(function () {
  'use strict';
  const G = window.G, U = G.U;
  const W = G.W, H = G.H;
  let screen, sg, buf, bg, k = 4, last = 0;

  function resize() {
    const dpr = Math.max(1, Math.min(3, window.devicePixelRatio || 1));
    const vw = window.innerWidth, vh = window.innerHeight;
    // ціле масштабування у фізичних пікселях — ідеально чіткі пікселі
    k = Math.max(1, Math.floor(Math.min((vw * dpr) / W, (vh * dpr) / H)));
    if (k < 2 && Math.min(vw * dpr / W, vh * dpr / H) >= 1.5) k = 2;
    screen.width = W * k;
    screen.height = H * k;
    const css = k / dpr;
    document.documentElement.style.setProperty('--s', css + 'px');
    sg.imageSmoothingEnabled = false;
  }

  function init() {
    G.save.load();
    G.sprites.buildHero();
    screen = document.getElementById('screen');
    sg = screen.getContext('2d');
    [buf, bg] = U.canvas(W, H);
    G.buf = buf;
    G.ui.init();
    G.bindInput(screen);
    resize();
    window.addEventListener('resize', resize);
    // титульний екран на тлі річки
    const game = G.game;
    game.loc = G.LOCS.river;
    game.sc = G.world.get('river');
    game.L = game.sc.L;
    game.ev = { timer: 99, frenzy: 0, rain: 0, bossT: 99, frenzyCount: 0 };
    for (let i = 0; i < 7; i++) game.spawnFish(true);
    game.state = 'title';
    G.ui.showTitle();
    requestAnimationFrame(loop);
  }

  function loop(now) {
    const dt = Math.min(0.05, (now - last) / 1000 || 0.016);
    last = now;
    const game = G.game;
    if (!game.paused) {
      game.update(dt);
    }
    if (game.state === 'title') {
      // на титулі — святкові кульки й риби, що плавають
      for (const f of game.fishes) { f.x += f.vx * dt; if (f.x < game.L.fishMinX + 6 || f.x > W - 6) f.vx = -f.vx; f.face = f.vx >= 0 ? 1 : -1; }
      if (Math.random() < dt * 0.8) G.fx.confetti(U.rand(40, 280), -4, 6, 0.4);
    }
    if (game.sc) G.world.update(game.sc, dt, game.t, game.raining());
    G.fx.update(dt);
    if (G.ui.fireworks > 0 && Math.random() < dt * 2.5) { G.ui.fireworks -= 0.25; G.fx.firework(U.rand(60, 260), U.rand(20, 70)); }
    render();
    G.input.endFrame();
    requestAnimationFrame(loop);
  }

  function render() {
    const game = G.game, sc = game.sc;
    if (!sc) return;
    const g = bg, t = game.t;
    g.save();
    const [ox, oy] = G.fx.offset();
    g.translate(ox, oy);
    G.world.drawBack(g, sc, t);
    game.drawFishes(g);
    G.fx.drawParts(g); // бульбашки під водою
    G.world.drawWaterFront(g, sc, t);
    G.fx.drawRipples(g);
    G.world.drawFore(g, sc);
    game.drawHero(g);
    if (game.state !== 'title') game.drawTackle(g);
    game.drawAirFish(g);
    game.drawCatch(g);
    G.world.drawAmbientFront(g, sc, t);
    if (game.raining()) { g.fillStyle = 'rgba(30,40,70,0.18)'; g.fillRect(0, 0, W, H); }
    g.restore();

    // знімок для «фото улову»
    if (game.wantPhoto) {
      const rec = game.wantPhoto;
      game.wantPhoto = null;
      const L = game.L;
      const pw = 104, ph = 78;
      const x0 = U.clamp(L.heroX - 64, 0, W - pw), y0 = U.clamp(L.feetY - 62, 0, H - ph);
      const [pc, pg] = U.canvas(pw, ph);
      pg.drawImage(buf, x0, y0, pw, ph, 0, 0, pw, ph);
      G.ui.showTrophy(rec, pc);
    }

    sg.imageSmoothingEnabled = false;
    sg.drawImage(buf, 0, 0, W * k, H * k);
    drawHUD();
  }

  /* ---------- чіткий HUD у високій роздільності ---------- */
  function text(str, x, y, size, col, align = 'center', outline = true) {
    sg.font = `600 ${Math.round(size * k)}px "Pixelify Sans", "Trebuchet MS", sans-serif`;
    sg.textAlign = align;
    sg.textBaseline = 'middle';
    if (outline) {
      sg.lineJoin = 'round';
      sg.lineWidth = Math.max(2, k * 1.3);
      sg.strokeStyle = '#140f1f';
      sg.strokeText(str, x * k, y * k);
    }
    sg.fillStyle = col;
    sg.fillText(str, x * k, y * k);
  }
  function box(x, y, w, h, col) { sg.fillStyle = col; sg.fillRect(Math.round(x * k), Math.round(y * k), Math.round(w * k), Math.round(h * k)); }

  function drawHUD() {
    const game = G.game, L = game.L, fx = G.fx;
    if (!L) return;
    const { by } = game.heroGeom();
    // смужка сили закиду
    if (game.state === 'charge') {
      const x = L.heroX - 16, y = by - 16, w = 32;
      box(x - 1, y - 1, w + 2, 6, '#140f1f');
      const p = game.power;
      const c = p < 0.5 ? '#63d471' : p < 0.8 ? '#ffd23f' : '#ff6a5a';
      box(x, y, w * p, 4, c);
      box(x + w * p - 0.5, y - 2, 1, 8, '#ffffff');
      text('СИЛА', L.heroX, y - 5, 4.5, '#ffffff');
      // мітка, куди впаде приманка
      const st = game.stats();
      const minX = L.anchorX + 10, maxX = W - 6;
      const tx = minX + p * st.cast * (maxX - minX);
      const blink = Math.sin(game.t * 14) > 0;
      box(tx - 1.5, L.waterY - 7, 3, 1, blink ? '#ffffff' : '#ffd23f');
      box(tx - 0.5, L.waterY - 6, 1, 2, blink ? '#ffffff' : '#ffd23f');
    }
    // знак клювання над головою
    if (game.state === 'wait' && game.biter && game.biter.state === 'bite') {
      const s = 1 + Math.abs(Math.sin(game.t * 16)) * 0.25;
      text('!', L.heroX, by - 14, 16 * s, '#ffd23f');
    }
    // інтерфейс боротьби
    if (game.state === 'fight' && game.hooked) {
      const f = game.hooked, T = game.tension;
      const x = W - 16, y = 46, h = 80;
      box(x - 1, y - 1, 8, h + 2, '#140f1f');
      box(x, y, 6, h * 0.14, '#ff6a5a');
      box(x, y + h * 0.14, 6, h * 0.26, '#ffd23f');
      box(x, y + h * 0.4, 6, h * 0.6, '#63d471');
      const ny = y + h * (1 - U.clamp(T, 0, 1.05) / 1.05);
      const shake = T > 0.86 ? U.rand(-0.6, 0.6) : 0;
      box(x - 4 + shake, ny - 1, 14, 2, '#ffffff');
      box(x - 5 + shake, ny - 2, 2, 4, '#ffffff');
      text('НАТЯГ', x + 3, y - 6, 4.5, '#ffffff');
      // сила риби
      const bw = 70, bx = W / 2 - bw / 2, byy = 24;
      text(f.junk ? 'Щось важке…' : f.boss ? 'БОС!' : 'Сила риби', W / 2, byy - 5, 5, f.boss ? '#d38bff' : '#ffffff');
      box(bx - 1, byy - 1, bw + 2, 5, '#140f1f');
      box(bx, byy, bw * f.St, 3, f.St > 0.5 ? '#ff6a5a' : f.St > 0.2 ? '#ffd23f' : '#63d471');
      const D = Math.hypot(f.x - L.anchorX, f.y - L.anchorY);
      text(Math.round(D / 5) + ' м', W / 2, byy + 9, 4.5, '#cfe8ff');
      // попередження про кінець волосіні
      const line = game.stats().line;
      if (D > line * 0.8) text('Волосінь закінчується!', W / 2, byy + 16, 5, '#ff8a7a');
    }
    // підказка внизу
    if (game.hint && game.state !== 'title') {
      if (game.hintBig) {
        const s = 1 + Math.abs(Math.sin(game.t * 10)) * 0.12;
        text(game.hint, W / 2, H - 22, 12 * s, game.hint === 'ТИСНИ!' ? '#ffd23f' : '#ff6a5a');
      } else text(game.hint, W / 2 + 30, H - 12, 5.5, '#ffffff');
    }
    // події
    if (game.ev && game.state !== 'title') {
      let y = 30;
      if (game.frenzy()) { text('ЖОР! ×2  ' + Math.ceil(game.ev.frenzy) + 'с', 8, y, 5.5, '#ffd23f', 'left'); y += 8; }
      if (game.raining()) text('Дощ: краще клює', 8, y, 5, '#9ae6ff', 'left');
    }
    // плаваючі тексти
    for (const t of fx.texts) {
      const a = Math.min(1, t.life / 0.4);
      sg.globalAlpha = a;
      const pop = t.pop < 0.15 ? 1 + (0.15 - t.pop) * 3 : 1;
      text(t.str, t.x, t.y, t.size * pop, t.c);
      sg.globalAlpha = 1;
    }
    // великий банер
    for (const b of fx.banners) {
      const age = b.max - b.life;
      const a = Math.min(1, b.life / 0.4, age / 0.2);
      sg.globalAlpha = a;
      const s = age < 0.25 ? U.easeOutBack(age / 0.25) : 1;
      text(b.str, W / 2, 60, 13 * s, b.c);
      if (b.sub) text(b.sub, W / 2, 74, 6, '#ffffff');
      sg.globalAlpha = 1;
    }
  }

  window.addEventListener('DOMContentLoaded', init);
})();

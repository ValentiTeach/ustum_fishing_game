/* Запуск, ігровий цикл, рендер у полотно 320×180 (масштабує браузер), піксельний HUD, автоякість */
(function () {
  'use strict';
  const G = window.G, U = G.U;
  const W = G.W, H = G.H;
  let screen, g, last = 0, acc = 0, frameN = 0;

  /* ---------- якість: висока / економна (для слабких пристроїв) ---------- */
  const Q = (G.Q = { low: false, auto: true, ema: 6, slowT: 0, fastT: 0 });
  Q.apply = () => {
    const set = G.save.data.settings.quality || 'auto';
    Q.auto = set === 'auto';
    if (!Q.auto) Q.low = set === 'low';
    G.fx.maxParts = Q.low ? 160 : 600;
  };
  function measure(cost, dt) {
    Q.ema += (cost - Q.ema) * 0.05;
    if (!Q.auto) return;
    // повільно: або рендер дорогий, або браузер не встигає 50+ кадрів
    if (!Q.low && (Q.ema > 11 || dt > 0.03)) { Q.slowT += dt; if (Q.slowT > 2.5) { Q.low = true; Q.slowT = 0; Q.apply(); G.ui.toast('Економний режим', 'Гра спростила ефекти для плавності', 'gear'); } }
    else Q.slowT = Math.max(0, Q.slowT - dt * 0.5);
  }

  function resize() {
    const dpr = Math.max(1, Math.min(3, window.devicePixelRatio || 1));
    const vw = window.innerWidth, vh = window.innerHeight;
    // ціле число фізичних пікселів на ігровий піксель — ідеально рівні пікселі
    const k = Math.max(1, Math.floor(Math.min((vw * dpr) / W, (vh * dpr) / H)));
    const u = Math.max(1, Math.round(k * 0.62)); // піксель шрифту меню (теж ціле число)
    const st = document.documentElement.style;
    st.setProperty('--s', k / dpr + 'px');
    st.setProperty('--u', u / dpr + 'px');
  }

  function init() {
    G.save.load();
    Q.apply();
    screen = document.getElementById('screen');
    screen.width = W;
    screen.height = H;
    g = screen.getContext('2d', { alpha: false });
    g.imageSmoothingEnabled = false;
    G.buf = screen;
    G.ui.init();
    G.bindInput(screen);
    resize();
    window.addEventListener('resize', resize);
    const game = G.game;
    game.state = 'title';
    G.season.setupTitle();
    G.ui.showTitle();
    requestAnimationFrame(loop);
  }

  function loop(now) {
    requestAnimationFrame(loop);
    let dt = Math.min(0.05, (now - last) / 1000 || 0.016);
    last = now;
    // економний режим: малюємо ~30 кадрів на секунду, логіка — з накопиченим часом
    acc += dt;
    frameN++;
    if (Q.low && frameN % 2 === 1 && acc < 0.05) return;
    dt = Math.min(0.05, acc);
    acc = 0;
    const t0 = performance.now();
    const game = G.game;
    if (G.net) G.net.tick();
    if (G.mini) G.mini.update(dt);
    if (!game.paused) game.update(dt);
    G.season.update(dt);
    if (G.music) G.music.auto(game);
    if (game.state === 'title') {
      for (const f of game.fishes) { const mx = game.fishFit(f).minX; f.x += f.vx * dt; if (f.x < mx) f.vx = Math.abs(f.vx); if (f.x > W - 6) f.vx = -Math.abs(f.vx); f.face = f.vx >= 0 ? 1 : -1; }
    }
    if (!G.ui.pauseOpen) {
      if (game.sc && game.env) G.world.update(game.sc, dt, game.t, game.env);
      G.fx.update(dt);
    }
    G.ui.tickHud(dt);
    if (G.ui.fireworks > 0 && Math.random() < dt * 2.5) { G.ui.fireworks -= 0.25; G.fx.firework(U.rand(60, 260), U.rand(20, 70)); }
    render();
    G.input.endFrame();
    measure(performance.now() - t0, dt);
  }

  function render() {
    const game = G.game, sc = game.sc, env = game.env;
    if (!sc || !env) return;
    if (G.mini && G.mini.ownsScreen()) { G.mini.render(g); drawHUD(); return; }
    const t = game.t;
    g.save();
    const [ox, oy] = G.fx.offset();
    g.translate(ox, oy);
    G.world.drawSky(g, sc, t, env);
    G.season.drawSky(g);
    G.world.drawBack(g, sc, t, env);
    G.season.drawBack(g);
    game.drawGb(g);
    game.drawFishes(g);
    G.world.drawUnderLife(g, sc, t, env);
    G.fx.drawParts(g);
    G.world.drawWaterFront(g, sc, t, env);
    G.fx.drawRipples(g);
    G.world.drawFore(g, sc, t, env);
    if (G.mini && G.mini.active) G.mini.drawWorld(g);
    game.drawHero(g);
    if (game.state !== 'title') game.drawTackle(g);
    game.drawAirFish(g);
    game.drawGbBall(g);
    game.drawCatch(g);
    if (G.mini && G.mini.active) G.mini.drawOver(g);
    G.world.drawAmbientFront(g, sc, t, env);
    G.world.drawLight(g, sc, t, env);
    G.season.drawGlow(g);
    G.season.drawFront(g);
    g.restore();

    if (game.wantPhoto) {
      const rec = game.wantPhoto;
      game.wantPhoto = null;
      const L = game.L, pw = 104, ph = 78;
      const x0 = U.clamp(L.heroX - 66, 0, W - pw), y0 = U.clamp(L.feetY - 68, 0, H - ph);
      const [pc, pg] = U.canvas(pw, ph);
      pg.drawImage(screen, x0, y0, pw, ph, 0, 0, pw, ph);
      G.ui.showTrophy(rec, pc);
    }
    drawHUD();
  }

  /* ---------- HUD: усе піксель у піксель ---------- */
  const F = G.font;
  const text = (str, x, y, s, col, align = 'center') => F.draw(g, str, x, y, { scale: s, color: col, align });
  const box = (x, y, w, h, col) => { g.fillStyle = col; g.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h)); };
  const sz = (v) => (v > 3 ? (v >= 9 ? 2 : 1) : v);
  function bar(x, y, w, v, col, label) {
    box(x - 1, y - 1, w + 2, 5, '#140f1f');
    box(x, y, w, 3, '#2a2440');
    box(x, y, Math.round(w * U.clamp(v, 0, 1)), 3, col);
    box(x, y, Math.round(w * U.clamp(v, 0, 1)), 1, U.shade(col, 0.3));
    if (label) text(label, x - 3, y + 1, 1, '#cfd6ff', 'right');
  }

  // Манометр натягу: півколо з зонами (кешується), стрілка з інерцією
  let dialSpr = null;
  const DIAL_R = 22;
  function dial() {
    if (dialSpr) return dialSpr;
    const R = DIAL_R, [c, dg] = U.canvas(R * 2 + 5, R + 6);
    const cx = R + 2, cy = R + 2;
    for (let y = 0; y <= R + 1; y++) for (let x = -R - 2; x <= R + 2; x++) {
      const d = Math.hypot(x, R + 2 - y - 2), a = Math.atan2(R + 2 - y - 2, x);
      if (a < -0.02 || d > R + 1.5) continue;
      const k = 1 - a / Math.PI; // 0 — ліво, 1 — право
      let col = null;
      if (d > R - 0.5) col = '#140f1f';
      else if (d > R - 5) col = k < 0.16 ? '#7a7f9a' : k < 0.5 ? '#4fc45f' : k < 0.66 ? '#ffd23f' : '#ff5a4a';
      else if (d > R - 6.5) col = '#140f1f';
      else col = '#232040';
      if (col) { dg.fillStyle = col; dg.fillRect(cx + x, y, 1, 1); }
    }
    // поділки
    dg.fillStyle = '#ffffff';
    for (let i = 0; i <= 10; i++) {
      const a = Math.PI * (1 - i / 10);
      dg.fillRect(Math.round(cx + Math.cos(a) * (R - 8)), Math.round(cy - Math.sin(a) * (R - 8)), 1, 1);
    }
    dg.fillStyle = '#140f1f';
    dg.fillRect(0, R + 2, R * 2 + 5, 4);
    return (dialSpr = c);
  }
  G.tensionZone = (T) => (T < 0.2 ? 'slack' : T < 0.62 ? 'good' : T < 0.82 ? 'strong' : 'danger');

  function drawHUD() {
    const game = G.game, L = game.L, fx = G.fx;
    if (!L) return;
    const { by } = game.heroGeom();
    const mini = G.mini && G.mini.active;
    if (mini && G.mini.ownsScreen()) {
      G.mini.drawHUD(g, text, box, bar);
      for (const t of fx.texts) { g.globalAlpha = Math.min(1, t.life / 0.4); text(t.str, t.x, t.y, sz(t.size), t.c); g.globalAlpha = 1; }
      for (const b of fx.banners) { const age = b.max - b.life; g.globalAlpha = Math.min(1, b.life / 0.4, age / 0.15); text(b.str, W / 2, 66, 2, b.c); if (b.sub) text(b.sub, W / 2, 82, 1, '#ffffff'); g.globalAlpha = 1; }
      return;
    }
    // закид: сила й траєкторія
    if (game.state === 'charge') {
      const p = game.power;
      const x = L.heroX - 18, y = by - 14, w = 36;
      box(x - 1, y - 1, w + 2, 6, '#140f1f');
      for (let i = 0; i < w; i++) { const k = i / w; box(x + i, y, 1, 4, k < 0.5 ? '#3a7a46' : k < 0.8 ? '#8a7a2a' : '#8a3a30'); }
      for (let i = 0; i < w * p; i++) { const k = i / w; box(x + i, y, 1, 4, k < 0.5 ? '#63d471' : k < 0.8 ? '#ffd23f' : '#ff6a5a'); }
      box(x + w * p - 0.5, y - 2, 1, 8, '#ffffff');
      text('СИЛА', L.heroX, y - 6, 1, '#ffffff');
      const tx = game.castTarget(p), tip = game.tip, rig = game.rig();
      const ty = L.kind === 'ice' ? L.feetY + 2 : L.waterY;
      // пунктир траєкторії
      if (G.save.data.settings.trajectory !== false) for (let i = 2; i < 26; i++) {
        const k = i / 26;
        const [px, py] = game.castPath(k, tip[0], tip[1], tx, ty, p, rig.g);
        if ((i + Math.floor(game.t * 12)) % 3 !== 0) { box(px, py + 1, 1, 1, '#140f1f'); box(px, py, 1, 1, '#ffffff'); }
      }
      const blink = Math.sin(game.t * 14) > 0;
      box(tx - 2, ty - 1, 5, 1, blink ? '#ffffff' : '#ffd23f');
      box(tx, ty - 3, 1, 5, blink ? '#ffffff' : '#ffd23f');
      if (Math.abs(game.wx.wind) > 0.3) text(game.wx.wind > 0 ? 'ВІТЕР >>' : '<< ВІТЕР', tx, ty - 10, 1, '#cfe8ff');
      // вага оснастки проти тесту вудки
      const fmtG = (v) => (v < 1 ? String(v).replace('.', ',') : Math.round(v)) + '';
      const rigCol = rig.fit === 'ok' ? '#9af0a8' : '#ffb07a';
      text(fmtG(rig.g) + ' г · тест ' + fmtG(rig.lo) + '–' + fmtG(rig.hi), x + w + 5, y - 1, 1, rigCol, 'left');
      if (rig.fit !== 'ok') text(rig.fit === 'light' ? 'ЗАЛЕГКО — НЕДОЛІТ' : 'ПЕРЕВАНТАЖЕННЯ БЛАНКА', x + w + 5, y + 7, 1, '#ff8a7a', 'left');
    }
    if (game.state === 'wait' && game.biter && game.biter.state === 'bite') text('!', L.heroX, by - 14, Math.abs(Math.sin(game.t * 16)) > 0.5 ? 3 : 2, '#ffd23f');
    if (game.state === 'fight' && game.hooked && game.F) drawFightHUD(game, L);
    if (game.hint && game.state !== 'title' && !mini) {
      const inFight = game.state === 'fight';
      if (game.hintBig) text(game.hint, W / 2, inFight ? 76 : H - 34, Math.abs(Math.sin(game.t * 10)) > 0.4 ? 3 : 2, game.hint === 'ТИСНИ!' ? '#ffd23f' : '#ff6a5a');
      else text(game.hint, inFight ? W / 2 : W / 2 + 22, inFight ? 62 : H - 28, 1, '#ffffff');
    }
    if (game.frenzy() && game.state !== 'title') text('ЖОР! ×2  ' + Math.ceil(game.ev.frenzy) + 'с', 6, 46, 1, '#ffd23f', 'left');
    const m = game.match;
    if (m && m.phase === 'countdown') {
      const left = Math.max(0, Math.ceil((m.startAt - Date.now()) / 1000));
      box(0, H / 2 - 26, W, 46, 'rgba(20,15,31,0.6)');
      text(left > 0 ? String(left) : 'СТАРТ!', W / 2, H / 2 - 6, 3, '#ffd23f');
      text(G.net.MODES[m.mode].name + ' · ' + G.LOCS[m.loc].name, W / 2, H / 2 + 12, 1, '#ffffff');
    }
    if (mini) G.mini.drawHUD(g, text, box, bar);
    for (const t of fx.texts) {
      g.globalAlpha = Math.min(1, t.life / 0.4);
      // напис не виходить за краї екрана
      const hw = (F.measure(t.str) * sz(t.size)) / 2 + 2;
      text(t.str, U.clamp(t.x, hw, W - hw), t.y, sz(t.size), t.c);
      g.globalAlpha = 1;
    }
    for (const b of fx.banners) {
      const age = b.max - b.life;
      g.globalAlpha = Math.min(1, b.life / 0.4, age / 0.15);
      text(b.str, W / 2, 66, 2, b.c);
      if (b.sub) text(b.sub, W / 2, 82, 1, '#ffffff');
      g.globalAlpha = 1;
    }
  }

  function drawFightHUD(game, L) {
    const f = game.hooked, Fs = game.F, T = Fs.T;
    // риба: назва, сила, відстань
    const known = !f.junk && G.save.data.album[f.sp.id];
    const name = f.junk ? 'Щось важке…' : known ? f.sp.name : f.boss ? 'БОС!' : 'Невідома риба';
    const D = game.fightDist ? game.fightDist(f) : Math.hypot(f.x - L.anchorX, f.y - L.anchorY);
    const px = W / 2 - 52, py = 26;
    box(px - 3, py - 9, 110, 24, 'rgba(20,15,31,0.72)');
    text(name, px, py - 3, 1, f.boss ? '#d38bff' : known ? G.RARITY[f.sp.r].color : '#ffffff', 'left');
    text(Math.round(D / 5) + ' м', px + 104, py - 3, 1, '#cfe8ff', 'right');
    const stCol = f.St > 0.5 ? '#ff6a5a' : f.St > 0.2 ? '#ffd23f' : '#63d471';
    box(px - 1, py + 4, 106, 5, '#140f1f');
    box(px, py + 5, 104, 3, '#2a2440');
    box(px, py + 5, Math.round(104 * f.St), 3, stCol);
    if (D > game.stats().line * 0.8) text('Волосінь закінчується!', W / 2, py + 20, 1, '#ff8a7a');
    // манометр
    const dx = W - 52, dy = H - 30;
    box(dx - 62, dy - 10, 116, 40, 'rgba(20,15,31,0.55)');
    g.drawImage(dial(), dx, dy);
    const cx = dx + DIAL_R + 2, cy = dy + DIAL_R + 2;
    const a = Math.PI * (1 - U.clamp(T / 1.05, 0, 1));
    for (let r = 0; r < DIAL_R - 3; r++) box(cx + Math.cos(a) * r, cy - Math.sin(a) * r, 1, 1, r > DIAL_R - 9 ? '#ffffff' : '#e8e8f0');
    box(cx - 1, cy - 1, 3, 2, '#ffffff');
    const zone = G.tensionZone(T);
    const zt = { slack: ['СЛАБКО', '#b8bdd8'], good: ['ДОБРЕ', '#63d471'], strong: ['СИЛЬНО', '#ffd23f'], danger: ['РВЕТЬСЯ!', '#ff5a4a'] }[zone];
    text(zt[0], cx, dy - 4, 1, zt[1]);
    // волосінь і гачок
    text('ВОЛОСІНЬ', dx - 58, dy + 3, 1, '#cfd6ff', 'left');
    bar(dx - 58, dy + 9, 52, Fs.line, Fs.line > 0.4 ? '#6ec3f4' : '#ff6a5a');
    text('ГАЧОК', dx - 58, dy + 18, 1, '#cfd6ff', 'left');
    bar(dx - 58, dy + 24, 52, Fs.hookH, Fs.hookH > 0.4 ? '#ffb05a' : '#ff6a5a');
    // поведінка риби
    if (Fs.call && Fs.call.t > 0) {
      g.globalAlpha = Math.min(1, Fs.call.t / 0.3);
      text(Fs.call.text, W / 2, 50, 1, Fs.call.c);
      g.globalAlpha = 1;
    }
    // заплуталась у траві
    if (Fs.snag) {
      text(Fs.snag.text ? Fs.snag.text + ' ТРИМАЙ!' : 'У ТРАВІ! ТРИМАЙ, ЩОБ ВИРВАТИ', W / 2, 92, 1, '#ffd23f');
      bar(W / 2 - 30, 99, 60, Fs.snag.p, '#63d471');
    }
    // підсак
    const n = Fs.net;
    if (n) {
      const bx = W / 2 - 60, byy = 104, bw = 120;
      box(bx - 2, byy - 12, bw + 4, 22, 'rgba(20,15,31,0.75)');
      text(n.ready ? 'ПІДСАК! ТИСНИ В ЗЕЛЕНОМУ' : 'ВІДПУСТИ КНОПКУ…', W / 2, byy - 6, 1, n.ready ? '#ffffff' : '#cfd6ff');
      box(bx, byy, bw, 6, '#2a2440');
      box(bx + bw * (n.c - n.w / 2), byy, bw * n.w, 6, '#4fc45f');
      box(bx + bw * (n.c - n.w * 0.15), byy, bw * n.w * 0.3, 6, '#9af08a');
      box(bx + bw * n.pos - 1, byy - 2, 2, 10, '#ffffff');
    }
  }

  window.addEventListener('DOMContentLoaded', init);
})();

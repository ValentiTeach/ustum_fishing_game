/*
 * Міні-ігри (усі — на одну кнопку):
 *   cast  — «Влучний закид»: 10 закидів у плавучі кільця, вітер теж рахується;
 *   net   — «Сачок»: риби вистрибують з води — встигни підставити сачок, сміття не лови;
 *   worms — «Черв'яки»: лопата ходить по землі — копай там, де повзе черв'як.
 */
(function () {
  'use strict';
  const G = window.G, U = G.U;
  const W = G.W, H = G.H;
  const SV = () => G.save.data;
  const px = (g, x, y, c) => { g.fillStyle = c; g.fillRect(Math.round(x), Math.round(y), 1, 1); };
  const rect = (g, x, y, w, h, c) => { g.fillStyle = c; g.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h)); };

  const GR = 54; // рівень землі в сцені «Черв'яки»
  const mini = (G.mini = { active: null });
  mini.DEFS = {
    cast: { name: 'Влучний закид', icon: 'mg_cast', desc: '10 закидів у плавучі кільця. У яблучко — 100 очок. Зважай на вітер!' },
    net: { name: 'Сачок', icon: 'mg_net', desc: 'Риби вистрибують з води — тисни, коли вони над сачком. Сміття не лови!' },
    worms: { name: 'Черв’яки', icon: 'mg_worm', desc: 'Лопата ходить уздовж землі. Копай, коли під нею черв’як. Камені заважають.' }
  };
  mini.LIST = Object.keys(mini.DEFS);

  mini.available = (id) => {
    const gm = G.game;
    if (gm.match) return 'Не під час змагання';
    if (gm.state === 'fight' || gm.state === 'land' || gm.state === 'show') return 'Спершу витягни рибу';
    if ((id === 'cast' || id === 'net') && gm.L && gm.L.kind === 'ice') return 'Потрібна відкрита вода, не лід';
    return '';
  };
  mini.ownsScreen = () => !!(mini.active && mini.active.id === 'worms');

  mini.start = (id) => {
    if (mini.available(id)) return;
    const gm = G.game, L = gm.L;
    gm.endCast();
    gm.lockInput = id !== 'cast';
    gm.hideRod = id === 'net';
    G.input.reset();
    const st = { id, t: 0, score: 0, over: false, endT: 0, combo: 0, bull: 0, caught: 0 };
    if (id === 'cast') {
      st.casts = 10;
      st.targets = [0, 1, 2].map((i) => newTarget(L, i === 2));
    } else if (id === 'net') {
      st.time = 40; st.objs = []; st.spawnT = 1; st.swing = 0; st.miss = 0;
    } else {
      st.digs = 12; st.time = 40; st.shovel = 40; st.dir = 1; st.dig = null; st.holes = [];
      st.worms = []; for (let i = 0; i < 6; i++) st.worms.push(newWorm(i === 5));
      st.stones = []; for (let i = 0; i < 9; i++) st.stones.push({ x: U.rand(40, W - 20), y: U.rand(GR + 32, 165), r: U.randi(3, 6) });
      st.bg = soilScene();
    }
    mini.active = st;
    G.fx.banner(mini.DEFS[id].name, { sub: { cast: 'Затисни й відпусти — влуч у кільце', net: 'Тисни, коли риба над сачком', worms: 'Тисни, щоб копати' }[id], c: '#ffd23f', life: 2.2 });
    G.ui.setMiniHud(true);
  };

  function newTarget(L, moving) {
    return { x: U.rand(L.anchorX + 28, W - 16), r: 8, vx: moving ? U.rand(5, 9) * (U.chance(0.5) ? 1 : -1) : 0, hit: 0 };
  }
  function newWorm(gold) {
    return { x: U.rand(20, W - 20), y: U.rand(GR + 22, 166), vx: (U.chance(0.5) ? 1 : -1) * U.rand(8, 18) * (gold ? 2 : 1), ph: U.rand(0, 6), gold, dead: false };
  }

  // Вирішує, куди впала приманка в «Влучному закиді»
  mini.onLand = (x) => {
    const st = mini.active;
    if (!st || st.id !== 'cast') return;
    let best = null, bd = 1e9;
    for (const t of st.targets) { const d = Math.abs(x - t.x); if (d < bd) { bd = d; best = t; } }
    let pts = 0, msg = 'Мимо', col = '#cfd6ff';
    if (bd <= 2) { pts = 100; msg = 'В ЯБЛУЧКО! +100'; col = '#ffd23f'; st.bull++; SV().stats.bullseye = (SV().stats.bullseye || 0) + 1; G.audio.play('level'); }
    else if (bd <= 5) { pts = 50; msg = 'Влучно! +50'; col = '#63d471'; G.audio.play('coin'); }
    else if (bd <= 9) { pts = 20; msg = 'Близько +20'; col = '#9ae6ff'; G.audio.play('click'); }
    else G.audio.play('deny');
    st.score += pts;
    st.casts--;
    G.fx.text(msg, x, G.game.L.waterY - 16, { c: col, size: pts >= 100 ? 2 : 1, life: 1.4 });
    if (pts && best) { const i = st.targets.indexOf(best); st.targets[i] = newTarget(G.game.L, best.vx !== 0); }
    if (st.casts <= 0) { st.over = true; st.endT = 1.2; }
  };

  /* ---------- оновлення ---------- */
  mini.update = (dt) => {
    const st = mini.active;
    if (!st) return;
    st.t += dt;
    if (st.over) { st.endT -= dt; if (st.endT <= 0) finish(); return; }
    if (G.game.paused) return;
    const L = G.game.L, inp = G.input;
    if (st.id === 'cast') {
      for (const t of st.targets) { t.x += t.vx * dt; if (t.x < L.anchorX + 24 || t.x > W - 12) t.vx = -t.vx; }
    } else if (st.id === 'net') {
      st.time -= dt;
      st.spawnT -= dt;
      const prog = 1 - st.time / 40;
      if (st.spawnT <= 0) {
        st.spawnT = U.lerp(1.3, 0.55, prog) * U.rand(0.8, 1.2);
        const r = Math.random();
        const kind = r < 0.07 ? 'gold' : r < 0.25 ? 'junk' : 'fish';
        const fid = U.pick(G.game.loc.fish.filter((id) => G.FISH[id].shape && !G.FISH[id].shape.kind));
        st.objs.push({ kind, sp: kind === 'gold' ? G.FISH.zolota : G.FISH[fid] || G.FISH.okun, junk: kind === 'junk' ? U.pick(['boot', 'can']) : null, sx: U.rand(W - 70, W - 12), t: 0, dur: U.lerp(2.1, 1.3, prog) * U.rand(0.9, 1.1), h: U.rand(20, 34) });
        G.fx.splash(st.objs[st.objs.length - 1].sx, L.waterY, 6);
      }
      if (st.swing > 0) st.swing -= dt;
      if (inp.pressed && st.swing <= 0) { st.swing = 0.32; G.audio.play('swish'); }
      const zx0 = L.anchorX + 2, zx1 = L.anchorX + 22, zy0 = L.waterY - 22, zy1 = L.waterY + 1;
      for (let i = st.objs.length - 1; i >= 0; i--) {
        const o = st.objs[i];
        o.t += dt;
        const k = o.t / o.dur;
        o.x = U.lerp(o.sx, L.anchorX + 2, k);
        o.y = L.waterY - 4 * o.h * k * (1 - k);
        const inZone = o.x >= zx0 && o.x <= zx1 && o.y >= zy0 && o.y <= zy1;
        if (st.swing > 0.08 && inZone) {
          st.objs.splice(i, 1);
          if (o.kind === 'junk') { st.score = Math.max(0, st.score - 15); st.combo = 0; G.fx.text('Сміття! −15', o.x, o.y - 6, { c: '#ff8a7a', size: 1 }); G.audio.play('deny'); }
          else {
            st.combo++;
            st.caught++;
            const pts = (o.kind === 'gold' ? 40 : 10) * Math.min(4, 1 + Math.floor(st.combo / 4));
            st.score += pts;
            G.fx.text('+' + pts + (st.combo >= 4 ? ' ×' + Math.min(4, 1 + Math.floor(st.combo / 4)) : ''), o.x, o.y - 6, { c: o.kind === 'gold' ? '#ffd23f' : '#63d471', size: 1 });
            G.audio.play(o.kind === 'gold' ? 'magic' : 'coin');
            G.fx.splash(o.x, o.y, 4);
          }
          continue;
        }
        if (k >= 1) {
          st.objs.splice(i, 1);
          G.fx.splash(o.x, L.waterY, 5);
          if (o.kind !== 'junk') { st.combo = 0; st.miss++; }
        }
      }
      if (st.time <= 0) { st.over = true; st.endT = 1; }
    } else if (st.id === 'worms') {
      st.time -= dt;
      for (const w of st.worms) {
        if (w.dead) continue;
        w.x += w.vx * dt; w.ph += dt * 6;
        if (w.x < 14 || w.x > W - 14) w.vx = -w.vx;
        if (Math.random() < dt * 0.3) w.vx = -w.vx;
      }
      if (!st.dig) {
        st.shovel += st.dir * (70 + (12 - st.digs) * 4) * dt;
        if (st.shovel > W - 12) { st.shovel = W - 12; st.dir = -1; }
        if (st.shovel < 12) { st.shovel = 12; st.dir = 1; }
        if (inp.pressed && st.digs > 0) { st.dig = { x: Math.round(st.shovel), y: GR + 4, done: false, t: 0 }; st.digs--; G.audio.play('swish'); }
      } else {
        const d = st.dig;
        d.t += dt;
        if (!d.done) {
          d.y += 150 * dt;
          // камінь зупиняє лопату
          const stone = st.stones.find((s) => Math.abs(s.x - d.x) < s.r + 1 && Math.abs(s.y - d.y) < s.r);
          const worm = st.worms.find((w) => !w.dead && Math.abs(w.x - d.x) < 6 && Math.abs(w.y - d.y) < 4);
          if (worm) {
            worm.dead = true; d.done = true; d.hit = worm;
            const pts = worm.gold ? 5 : 1;
            st.caught += pts; st.score += worm.gold ? 50 : 10;
            G.fx.text(worm.gold ? 'ЗОЛОТИЙ! +5' : 'Черв’як! +1', d.x, d.y - 8, { c: worm.gold ? '#ffd23f' : '#ff9ab0', size: 1 });
            G.audio.play(worm.gold ? 'magic' : 'coin');
            setTimeout(() => { if (mini.active === st) st.worms.push(newWorm(Math.random() < 0.12)); }, 600);
          } else if (stone) { d.done = true; G.fx.text('Камінь!', d.x, d.y - 8, { c: '#cfd6ff', size: 1 }); G.audio.play('deny'); }
          else if (d.y > 168) { d.done = true; G.fx.text('Порожньо', d.x, 150, { c: '#cfd6ff', size: 1 }); }
          if (d.done) st.holes.push({ x: d.x, y: Math.round(d.y) });
        } else if (d.t > 0.45 + (d.y - GR) / 150) st.dig = null;
      }
      if ((st.digs <= 0 && !st.dig) || st.time <= 0) { st.over = true; st.endT = 1; }
    }
  };

  /* ---------- нагороди ---------- */
  function finish() {
    const st = mini.active, s = SV();
    mini.active = null;
    const gm = G.game;
    gm.lockInput = false;
    gm.hideRod = false;
    G.input.reset();
    G.ui.setMiniHud(false);
    const rec = s.mini[st.id];
    const now = Date.now();
    rec.last = rec.last.filter((x) => now - x < 10 * 60 * 1000);
    const fresh = rec.last.length < 3; // перші три гри за 10 хв — повна нагорода
    rec.last.push(now);
    const isBest = st.score > rec.best;
    rec.best = Math.max(rec.best, st.score);
    let coins = Math.round((st.id === 'worms' ? st.caught * 6 : st.score / 5) * (fresh ? 1 : 0.3));
    const lines = [];
    if (st.id === 'cast') lines.push('У яблучко: ' + st.bull);
    if (st.id === 'net') lines.push('Спіймано риб: ' + st.caught);
    if (st.id === 'worms') {
      lines.push('Черв’яків: ' + st.caught);
      if (st.caught >= 5 && fresh) { s.boosts.bite = Math.min(3600, s.boosts.bite + 120); lines.push('Жирні черв’яки: риба клює частіше 2 хв'); }
    }
    if (!fresh) lines.push('Нагорода менша: відпочинь кілька хвилин');
    s.coins += coins;
    s.stats.minis = (s.stats.minis || 0) + 1;
    if (st.id === 'net') s.stats.netBest = Math.max(s.stats.netBest || 0, st.caught);
    if (st.id === 'worms') s.stats.wormsBest = Math.max(s.stats.wormsBest || 0, st.caught);
    G.save.write();
    gm.checkAch();
    G.ui.updateHud(true);
    G.audio.play(isBest ? 'level' : 'catch');
    G.ui.showMiniResult({ id: st.id, name: mini.DEFS[st.id].name, score: st.score, best: rec.best, isBest, coins, lines });
  }
  // вихід без нагороди (у головне меню)
  mini.abort = () => {
    if (!mini.active) return;
    mini.active = null;
    G.game.lockInput = false;
    G.game.hideRod = false;
    G.ui.setMiniHud(false);
  };
  mini.quit = () => { if (mini.active) { mini.active.over = true; mini.active.endT = 0.01; } };

  /* ---------- малювання поверх світу ---------- */
  mini.drawWorld = (g) => {
    const st = mini.active;
    if (!st) return;
    const L = G.game.L, t = G.game.t;
    if (st.id === 'cast') {
      for (const tg of st.targets) {
        const y = G.world.surfY(G.game.sc, Math.round(tg.x), t, G.game.env);
        const x = Math.round(tg.x);
        for (let i = -9; i <= 9; i++) {
          const c = Math.abs(i) <= 2 ? '#ffd23f' : Math.abs(i) <= 5 ? '#ffffff' : '#ff4d4d';
          px(g, x + i, y, c);
          if (Math.abs(i) === 9 || Math.abs(i) === 5 || Math.abs(i) === 2) px(g, x + i, y - 1, c);
        }
        rect(g, x - 1, y - 4, 3, 3, '#ff4d4d'); rect(g, x, y - 12, 1, 8, '#e8e8f0'); rect(g, x + 1, y - 12, 4, 3, '#ffd23f'); px(g, x + 1, y - 10, '#c98a1f');
      }
    }
    if (st.id === 'net') {
      for (const o of st.objs) {
        if (o.x == null) continue;
        if (o.junk) { const spr = G.sprites.icon(o.junk); g.drawImage(spr, Math.round(o.x - 6), Math.round(o.y - 6)); continue; }
        const spr = G.sprites.fish(o.sp, o.kind === 'gold' ? 16 : 14, true);
        g.save(); g.translate(Math.round(o.x), Math.round(o.y));
        const k = o.t / o.dur;
        g.rotate((k - 0.5) * 1.4);
        g.drawImage(spr, -Math.round(spr.width / 2), -Math.round(spr.height / 2));
        g.restore();
        if (o.kind === 'gold' && Math.random() < 0.3) G.fx.sparkle(o.x, o.y, '#ffd23f');
      }
    }
  };
  // сачок у руках Устима
  mini.drawOver = (g) => {
    const st = mini.active;
    if (!st || st.id !== 'net') return;
    const gm = G.game, L = gm.L, { bx, by } = gm.heroGeom();
    const sw = st.swing > 0 ? Math.sin((st.swing / 0.32) * Math.PI) : 0;
    const hx = bx + 19, hy = by + 18;
    const ex = L.anchorX + 12, ey = L.waterY - 10 - sw * 10;
    for (let i = 0; i <= 30; i++) { const k = i / 30; px(g, hx + (ex - hx) * k, hy + (ey - hy) * k, '#8a5a2a'); }
    // обруч із сіткою
    for (let a = 0; a < Math.PI * 2; a += 0.35) px(g, ex + Math.cos(a) * 6, ey + Math.sin(a) * 4, '#c8c8d0');
    for (let i = -4; i <= 4; i += 2) for (let j = 0; j < 6; j++) px(g, ex + i * (1 - j / 8), ey + 3 + j, 'rgba(230,240,255,0.6)');
    g.fillStyle = 'rgba(99,212,113,0.12)';
    g.fillRect(L.anchorX + 2, L.waterY - 22, 20, 23);
  };

  /* ---------- сцена «Черв'яки» ---------- */
  function soilScene() {
    const pb = U.pixbuf(W, H);
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
      let c;
      if (y < GR) c = y < 20 ? '#7cc4f2' : y < 36 ? (U.bayer(x, y) < (y - 20) / 16 ? '#a6dcf4' : '#7cc4f2') : '#a6dcf4';
      else if (y < GR + 4) c = (x + y) % 3 ? '#5aa84a' : '#78c05a';
      else if (y < GR + 8) c = U.hash(x, y, 3) < 0.5 ? '#6a4a2a' : '#5a3e22';
      else {
        const layer = y < 100 ? ['#7a5634', '#6a4a2c'] : y < 140 ? ['#6a4428', '#5a3a22'] : ['#4e3220', '#42291a'];
        c = U.hash(x, y, 7) < 0.5 ? layer[0] : layer[1];
        if (U.hash(x >> 1, y >> 1, 9) < 0.05) c = U.shade(layer[0], 0.2);
      }
      pb.set(x, y, c);
    }
    const [cv, g] = U.canvas(W, H);
    g.drawImage(pb.toCanvas(), 0, 0);
    // травинки й корінці
    for (let x = 0; x < W; x += 2) { const h = 1 + Math.floor(U.hash(x, 1, 4) * 4); for (let k = 1; k <= h; k++) px(g, x, GR - k, k === h ? '#9ad868' : '#5aa84a'); }
    for (let i = 0; i < 14; i++) { let x = U.rand(10, W - 10), y = GR + 8; const len = U.randi(10, 30); for (let k = 0; k < len; k++) { x += U.rand(-1, 1); y += 1; px(g, x, y, '#a08060'); } }
    return cv;
  }
  mini.render = (g) => {
    const st = mini.active, t = G.game.t;
    g.drawImage(st.bg, 0, 0);
    for (const s of st.stones) { G.world.disc(g, s.x, s.y, s.r, '#8a8478'); G.world.disc(g, s.x - 1, s.y - 1, s.r * 0.5, '#a8a294'); }
    for (const h of st.holes) rect(g, h.x - 2, GR + 4, 5, h.y - GR - 4, '#2a1a10');
    for (const w of st.worms) {
      if (w.dead) continue;
      const dir = w.vx > 0 ? 1 : -1;
      for (let i = 0; i < 9; i++) {
        const x = w.x - dir * i, y = w.y + Math.round(Math.sin(w.ph + i * 0.8) * 1.2);
        px(g, x, y, w.gold ? (i % 2 ? '#ffd23f' : '#f0b020') : i === 3 ? '#e06a80' : '#ff9ab0');
      }
      if (w.gold && Math.random() < 0.2) G.fx.sparkle(w.x, w.y - 2, '#ffd23f');
    }
    // Устим на березі
    const spr = G.sprites.heroSprite(G.game.heroOpts());
    g.drawImage(spr, 4, GR - spr.height + 1);
    // лопата
    const d = st.dig, sx = d ? d.x : Math.round(st.shovel), sy = d ? Math.min(d.y, 168) - 10 : GR - 12 + Math.round(Math.sin(t * 8));
    rect(g, sx, sy - 14, 1, 14, '#8a5a2a'); rect(g, sx - 2, sy - 15, 5, 1, '#6a4422');
    rect(g, sx - 2, sy, 5, 5, '#c8ccd4'); rect(g, sx - 1, sy + 5, 3, 1, '#9aa0aa');
    if (d && d.hit) { const w = d.hit; for (let i = 0; i < 6; i++) px(g, sx - 3 + i, sy - 2 + Math.round(Math.sin(t * 20 + i)), w.gold ? '#ffd23f' : '#ff9ab0'); }
    G.fx.drawParts(g);
  };

  /* ---------- HUD міні-гри ---------- */
  mini.drawHUD = (g, text, box) => {
    const st = mini.active;
    if (!st) return;
    const y = st.id === 'worms' ? 10 : 52;
    box(W / 2 - 80, y - 7, 160, 14, 'rgba(20,15,31,0.75)');
    let info;
    if (st.id === 'cast') info = 'Закидів: ' + st.casts + '   Очки: ' + st.score;
    else if (st.id === 'net') info = 'Час: ' + Math.max(0, Math.ceil(st.time)) + '   Очки: ' + st.score + (st.combo >= 4 ? '   ×' + Math.min(4, 1 + Math.floor(st.combo / 4)) : '');
    else info = 'Копань: ' + st.digs + '   Черв’яків: ' + st.caught + '   Час: ' + Math.max(0, Math.ceil(st.time));
    text(info, W / 2, y, 1, '#ffffff');
  };
})();

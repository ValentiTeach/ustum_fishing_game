/* Ігрова логіка: закид, клювання, боротьба, улов, події, прогрес */
(function () {
  'use strict';
  const G = window.G, U = G.U;
  const W = G.W;
  const SV = () => G.save.data;

  const game = (G.game = {
    state: 'title', paused: false, t: 0,
    loc: null, sc: null, L: null,
    fishes: [], hooked: null, biter: null, lure: null,
    power: 0, chargeT: 0, castT: 0, cast: null,
    rodA: -1.0, bend: 0, crank: 0, tip: [0, 0], hand: [0, 0],
    tension: 0, overT: 0, slackT: 0, waitT: 0, idleT: 0, quietT: 0, hintCD: 0, reelTick: 0,
    ev: null, show: null, wantPhoto: null, hint: '', hintBig: false, noCompatHint: false
  });

  /* ---------- характеристики ---------- */
  game.rod = () => G.RODS[SV().rod];
  game.bait = () => G.BAITS[SV().bait];
  game.stats = () => {
    const r = game.rod(), up = SV().upgrades;
    return {
      power: r.power * (1 + 0.12 * up.line),
      reel: r.reel * (1 + 0.12 * up.reel),
      cast: r.cast, line: r.line,
      sens: r.sens * (1 + 0.1 * up.luck),
      luck: r.luck + 0.06 * up.luck
    };
  };
  game.frenzy = () => game.ev && game.ev.frenzy > 0;
  game.raining = () => game.ev && game.ev.rain > 0;
  game.heroVariant = () => (game.loc && game.loc.theme === 'winter' ? 'winter' : game.loc && game.loc.theme === 'lagoon' ? 'party' : 'base');
  const isIce = () => game.L.kind === 'ice';
  const anchor = () => [game.L.anchorX, game.L.anchorY + (isIce() ? 4 : 0)];
  const bottomAt = (x) => game.sc.terr[U.clamp(Math.round(x), 0, W - 1)];

  /* ---------- вхід у локацію ---------- */
  game.enter = (id) => {
    const loc = G.LOCS[id];
    game.loc = loc;
    game.sc = G.world.get(id);
    game.L = game.sc.L;
    game.fishes = [];
    game.hooked = game.biter = game.lure = null;
    game.state = 'idle';
    game.rodA = -1.0;
    game.tension = 0;
    game.ev = { timer: U.rand(30, 50), frenzy: 0, rain: 0, bossT: loc.boss === 'zolota' ? U.rand(15, 25) : U.rand(40, 70), frenzyCount: 0 };
    G.fx.clear();
    for (let i = 0; i < 6; i++) spawnFish(true);
    const s = SV();
    s.loc = id;
    if (!s.visited.includes(id)) s.visited.push(id);
    G.save.write();
    G.music.play(loc.music);
    G.ui.updateHud();
    G.fx.banner(loc.name, { sub: G.tpl(loc.desc), life: 2.6, c: '#ffffff' });
    checkAch();
  };

  /* ---------- риби у воді ---------- */
  function rollWeight(sp) {
    const k = Math.max(0.9, 2.3 - game.stats().luck * 2.2);
    return sp.w[0] + (sp.w[1] - sp.w[0]) * Math.pow(Math.random(), k);
  }
  function depthY(sp, x) {
    const top = game.L.waterY + 5, bot = bottomAt(x) - 3;
    return U.lerp(top, Math.max(top, bot), U.rand(sp.depth[0], sp.depth[1]));
  }
  function spawnFish(initial, sp, opts = {}) {
    const loc = game.loc, L = game.L;
    if (!sp) {
      const luck = game.stats().luck;
      const id = U.weighted(loc.fish, (id) => {
        const r = G.FISH[id].r;
        return G.RARITY[r].spawn * (r >= 2 ? 1 + luck * r : 1) * (game.frenzy() && r >= 2 ? 1.4 : 1);
      });
      sp = G.FISH[id];
    }
    const w = opts.w || rollWeight(sp);
    const len = G.sprites.fishLen(sp, w);
    let x;
    if (opts.x != null) x = opts.x;
    else if (initial) x = U.rand(L.fishMinX + 20, W - 10);
    else x = U.chance(0.7) ? W + len : U.rand(L.fishMinX + 30, W - 20);
    const spd = 6 + 6 * sp.speed;
    const f = {
      sp, w, L: len, x, y: opts.y != null ? opts.y : depthY(sp, Math.min(W - 1, x)),
      vx: (x > W ? -1 : U.chance(0.5) ? 1 : -1) * spd * U.rand(0.7, 1.2), spd,
      state: opts.state || 'wander', cd: 0, t: U.rand(0, 10), life: sp.boss ? 50 : U.rand(35, 70),
      alpha: initial || x > W ? 1 : 0, face: 1, boss: !!sp.boss, hoverT: 0
    };
    f.ty = f.y;
    f.face = f.vx >= 0 ? 1 : -1;
    game.fishes.push(f);
    return f;
  }
  game.spawnFish = spawnFish;

  function compatible() {
    const b = SV().bait;
    return game.loc.fish.filter((id) => G.FISH[id].baits.includes(b));
  }
  const lurePoint = () => {
    const l = game.lure;
    if (!l) return null;
    return l.mode === 'float' ? [l.x, l.hy] : [l.x, l.y];
  };
  const lureMoving = () => game.lure && game.t - game.lure.movedAt < 0.9;

  function updateFish(f, dt) {
    const L = game.L;
    f.t += dt;
    if (f.alpha < 1) f.alpha = Math.min(1, f.alpha + dt * 0.8);
    if (f.cd > 0) f.cd -= dt;
    const lp = game.state === 'wait' ? lurePoint() : null;
    const bait = game.bait();
    switch (f.state) {
      case 'wander': {
        f.life -= dt;
        f.x += f.vx * dt;
        if (Math.random() < dt * 0.25) f.ty = depthY(f.sp, U.clamp(f.x, 0, W - 1));
        f.y += (f.ty - f.y) * dt * 0.7 + Math.sin(f.t * 2.2) * 0.04;
        if (f.life > 0) {
          if (f.x < L.fishMinX + f.L / 2) f.vx = Math.abs(f.vx);
          if (f.x > W - f.L / 2 && f.alpha >= 1 && f.x < W + 4) f.vx = -Math.abs(f.vx);
          if (Math.random() < dt * 0.12) f.vx = -f.vx;
        }
        if (f.x > W + 40 || f.x < -40) f.dead = true;
        // інтерес до наживки
        if (lp && f.cd <= 0 && !game.biter && f.sp.baits.includes(bait.id)) {
          const d = U.dist(f.x, f.y, lp[0], lp[1]);
          const isLure = bait.type === 'lure';
          let R = 30;
          if (isLure) R *= lureMoving() ? 2.0 : 0.6;
          else R *= 1 + Math.min(game.waitT, 8) / 8;
          if (game.frenzy()) R *= 1.5;
          if (game.raining()) R *= 1.25;
          if (f.boss) R *= 1.2;
          if (d < R) {
            const rf = [0, 1, 0.8, 0.55, 0.45, 0.6][f.sp.r];
            const p = 0.9 * rf * (game.frenzy() ? 2 : 1) * (game.raining() ? 1.3 : 1);
            if (Math.random() < p * dt) f.state = 'approach';
          }
        }
        break;
      }
      case 'approach': {
        if (!lp || game.biter) { f.state = 'wander'; f.cd = 2; break; }
        const dx = lp[0] - f.x, dy = lp[1] - f.y, d = Math.hypot(dx, dy) || 1;
        const sp = f.spd * 1.4 * (game.frenzy() ? 1.4 : 1);
        f.x += (dx / d) * sp * dt;
        f.y += (dy / d) * sp * dt;
        if (Math.abs(dx) > 0.5) f.face = dx > 0 ? 1 : -1;
        if (d < 3) arrive(f);
        break;
      }
      case 'hover': {
        if (!lp) { f.state = 'wander'; break; }
        f.hoverT -= dt;
        const tx = lp[0] - f.face * (4 + f.L * 0.4), ty = lp[1] + Math.sin(f.t * 3) * 2;
        f.x += (tx - f.x) * dt * 2;
        f.y += (ty - f.y) * dt * 2;
        if (bait.type === 'lure' && lureMoving() && !game.biter && U.dist(f.x, f.y, lp[0], lp[1]) < 12 + f.L * 0.5) { strike(f); break; }
        if (f.hoverT <= 0) { f.state = 'wander'; f.cd = 4; f.vx = Math.abs(f.vx) * (U.chance(0.5) ? 1 : -1); }
        break;
      }
      case 'nibble': {
        if (!lp) { f.state = 'wander'; break; }
        f.x += (lp[0] - f.face * f.L * 0.45 - f.x) * dt * 6;
        f.y += (lp[1] - f.y) * dt * 6;
        f.nt -= dt;
        if (f.nt <= 0) {
          if (f.nibbles > 0) {
            f.nibbles--;
            f.nt = U.rand(0.5, 1.1);
            game.lure.dip = 0.25;
            game.lure.dipK = 1.5;
            G.audio.play('nibble');
            if (game.lure.mode === 'float') G.fx.ripple(game.lure.x, game.L.waterY, 0.6);
          } else bite(f);
        }
        break;
      }
      case 'bite': {
        if (!lp) { f.state = 'wander'; break; }
        f.x += (lp[0] - f.face * f.L * 0.45 - f.x) * dt * 6;
        f.y += (lp[1] - f.y) * dt * 6;
        f.window -= dt;
        if (f.window <= 0) missBite(f);
        break;
      }
      case 'flee': {
        f.x += f.vx * 3 * dt;
        f.y += (f.ty - f.y) * dt;
        f.fleeT -= dt;
        if (f.fleeT <= 0) { f.state = 'wander'; f.cd = 6; }
        if (f.x > W + 40 || f.x < -40) f.dead = true;
        break;
      }
    }
    // межі води
    const top = L.waterY + 4, bot = bottomAt(f.x) - 2 - Math.floor(f.L * (f.sp.shape ? f.sp.shape.h : 0.5) * 0.4);
    f.y = U.clamp(f.y, top, Math.max(top, bot));
    if (f.state === 'wander' || f.state === 'flee') f.face = f.vx >= 0 ? 1 : -1;
    // іскорки у босів
    if (f.boss && Math.random() < dt * 3) G.fx.sparkle(f.x + U.rand(-f.L / 2, f.L / 2), f.y + U.rand(-4, 4), f.sp.golden ? '#ffd23f' : '#e8c8ff');
    if (Math.random() < dt * 0.15) G.fx.bubble(f.x + f.face * f.L * 0.5, f.y - 1);
  }

  function arrive(f) {
    const bait = game.bait();
    if (game.biter) { f.state = 'hover'; f.hoverT = 2; return; }
    if (bait.type === 'lure') {
      if (lureMoving()) strike(f);
      else { f.state = 'hover'; f.hoverT = 2.2; }
      return;
    }
    f.state = 'nibble';
    game.biter = f;
    f.nibbles = f.boss ? U.randi(1, 3) : U.randi(0, f.sp.r >= 3 ? 3 : 2);
    f.nt = U.rand(0.4, 1.0);
  }
  function strike(f) {
    game.biter = f;
    if (G.input.down) { f.state = 'bite'; hook(f, true); return; }
    bite(f);
  }
  function bite(f) {
    game.biter = f;
    f.state = 'bite';
    const st = game.stats();
    f.window = (f.junk ? 1.4 : 1.0) * st.sens * (game.frenzy() ? 1.2 : 1) * (f.boss ? 0.9 : 1);
    G.audio.play('bite');
    if (game.lure) {
      game.lure.dip = 9;
      game.lure.dipK = 0;
      if (game.lure.mode === 'float') G.fx.splash(game.lure.x, game.L.waterY, 5);
    }
    G.fx.shake(1, 0.12);
  }
  function missBite(f) {
    game.biter = null;
    if (f.junk) { f.dead = true; if (game.lure) game.lure.dip = 0; return; }
    f.state = 'flee';
    f.fleeT = 2;
    f.vx = (f.x > anchor()[0] + 40 ? 1 : 1) * f.spd;
    f.ty = depthY(f.sp, f.x);
    if (game.lure && game.lure.mode === 'float') {
      say("Риба з'їла наживку! Закидай ще.");
      endCast();
    } else say('Не встиг підсікти!');
  }
  function spook(f) {
    game.biter = null;
    f.state = 'flee';
    f.fleeT = 2.5;
    f.vx = f.spd;
    f.ty = depthY(f.sp, f.x);
    if (game.lure) game.lure.dip = 0;
    say('Зарано! Чекай, поки поплавок пірне під воду.', true);
  }
  function say(str, tut) {
    G.fx.text(str, game.L.heroX + 4, game.L.feetY - 46, { c: tut ? '#ffe680' : '#ffffff', size: 6, life: 2.2, vy: -4 });
  }

  /* ---------- закид ---------- */
  function startCharge() {
    if (isIce()) { startCast(0.5); return; }
    game.state = 'charge';
    game.chargeT = 0;
  }
  function startCast(p) {
    const L = game.L, st = game.stats();
    game.state = 'cast';
    game.castT = 0;
    let tx;
    if (isIce()) tx = L.holeX;
    else {
      const minX = L.anchorX + 10, maxX = W - 6;
      tx = minX + p * st.cast * (maxX - minX);
    }
    game.cast = { tx, p, x0: game.tip[0], y0: game.tip[1], dur: isIce() ? 0.3 : 0.45 + p * 0.25 };
    G.audio.play('swish');
    SV().tut.cast++;
  }
  function landLure() {
    const L = game.L, bait = game.bait();
    const x = game.cast.tx;
    const mode = isIce() ? 'ice' : bait.type === 'lure' ? 'spin' : 'float';
    const depth = bottomAt(x) - L.waterY;
    game.lure = {
      x, y: isIce() ? L.waterY + 4 : L.waterY, mode, vy: 0,
      hy: L.waterY + Math.max(6, depth * 0.72), dip: 0, dipK: 0, movedAt: -9,
      stopY: mode === 'ice' && bait.type === 'bait' ? L.waterY + depth * 0.75 : bottomAt(x) - 3
    };
    game.state = 'wait';
    game.waitT = 0;
    game.quietT = 0;
    game.needRelease = G.input.down;
    game.noCompatHint = false;
    G.fx.splash(x, isIce() ? L.feetY + 2 : L.waterY, isIce() ? 4 : 8);
    G.audio.play('plop');
  }
  function endCast() {
    if (game.biter) { game.biter.state = 'wander'; game.biter.cd = 3; if (game.biter.junk) game.biter.dead = true; }
    game.biter = null;
    game.lure = null;
    game.state = 'idle';
    game.idleT = 0;
  }

  /* ---------- підсічка й боротьба ---------- */
  function hook(f, auto) {
    game.biter = null;
    const i = game.fishes.indexOf(f);
    if (i >= 0) game.fishes.splice(i, 1);
    game.state = 'fight';
    game.hooked = f;
    f.state = 'hooked';
    f.St = 1;
    f.mode = 'rest';
    f.modeT = 0.4;
    f.size = f.junk ? 0.5 : 0.65 + 0.5 * U.clamp((f.w - f.sp.w[0]) / (f.sp.w[1] - f.sp.w[0] + 1e-6), 0, 1);
    const lp = lurePoint();
    if (lp) { f.x = lp[0]; f.y = lp[1]; }
    game.tension = 0.35;
    game.overT = 0;
    game.slackT = 0;
    game.fightT = 0;
    game.lure = null;
    G.audio.play('hook');
    G.fx.shake(f.boss ? 3 : 1.5, 0.25);
    G.fx.text(auto ? 'ХАП!' : 'ПІДСІЧКА!', game.L.heroX + 10, game.L.feetY - 44, { c: '#ffd23f', size: 9 });
    SV().tut.bite++;
    for (const o of game.fishes) if (U.dist(o.x, o.y, f.x, f.y) < 40 && o.state !== 'wander') { o.state = 'flee'; o.fleeT = 2; o.vx = o.spd; o.ty = o.y; }
  }

  function nextMode(f) {
    const [ax, ay] = anchor();
    if (f.junk) { f.mode = 'rest'; f.modeT = 1; return; }
    if (f.mode === 'run' || f.mode === 'jump') {
      f.mode = 'rest';
      f.modeT = U.rand(0.7, 1.5) * (1.4 - f.St * 0.5);
      return;
    }
    const canJump = f.sp.jumper && !isIce() && f.St > 0.25 && U.chance(f.boss ? 0.35 : 0.3);
    if (canJump) {
      f.mode = 'jump';
      f.jump = { phase: 'rise', t: 0 };
      f.modeT = 5;
      f.theta = Math.atan2(f.y - ay, f.x - ax);
      return;
    }
    f.mode = 'run';
    f.modeT = U.rand(0.8, 2.0) * (0.5 + 0.5 * f.St);
    f.runK = U.rand(0.85, 1.3);
    const away = Math.atan2(f.y - ay, f.x - ax);
    f.theta = away + U.rand(-0.9, 0.9);
    if (f.boss) G.fx.shake(1.5, 0.3);
  }

  function updateFight(dt) {
    const f = game.hooked, sp = f.sp, st = game.stats(), L = game.L;
    const [ax, ay] = anchor();
    const hold = G.input.down;
    game.fightT += dt;
    f.t = (f.t || 0) + dt;
    f.modeT -= dt;
    if (f.modeT <= 0) nextMode(f);
    const tired = 0.3 + 0.7 * f.St;
    let pull = 0;
    if (f.junk) pull = 0.25;
    else if (f.mode === 'run') pull = sp.str * f.size * f.runK * tired;
    else if (f.mode === 'rest') pull = sp.str * f.size * 0.22 * tired;
    else if (f.mode === 'jump') pull = sp.str * f.size * 0.5;
    const ratio = pull / st.power;
    let Tt = hold ? 0.2 + 0.62 * ratio : 0.04 + 0.1 * ratio;
    const airborne = f.mode === 'jump' && f.jump.phase === 'air';
    if (airborne && hold) Tt += 0.85;
    game.tension += (Tt - game.tension) * Math.min(1, dt * (hold ? 5 : 3));

    // рух
    const dx = f.x - ax, dy = f.y - ay, D = Math.hypot(dx, dy) || 1;
    if (f.mode === 'jump') {
      const j = f.jump;
      if (j.phase === 'rise') {
        f.y -= 70 * dt;
        f.x += Math.cos(f.theta) * 12 * dt;
        if (f.y <= L.waterY) {
          j.phase = 'air'; j.t = 0; j.x0 = f.x; j.y0 = L.waterY;
          j.h = U.rand(12, 22) * (f.boss ? 1.2 : 1); j.dx = U.rand(-8, 16); j.dur = U.rand(0.7, 1.0);
          G.fx.splash(f.x, L.waterY, 12); G.audio.play('jump');
          G.fx.text('ВІДПУСТИ!', L.heroX + 14, L.feetY - 48, { c: '#ff6a5a', size: 8, life: 0.9 });
        }
      } else {
        j.t += dt;
        const k = Math.min(1, j.t / j.dur);
        f.x = j.x0 + j.dx * k;
        f.y = j.y0 - 4 * j.h * k * (1 - k);
        if (k >= 1) { f.y = L.waterY + 3; G.fx.splash(f.x, L.waterY, 14); G.audio.play('splash'); f.mode = 'rest'; f.modeT = U.rand(0.6, 1.2); }
      }
    } else {
      let vx = 0, vy = 0;
      if (f.mode === 'run') { vx = Math.cos(f.theta) * pull * 15; vy = Math.sin(f.theta) * pull * 15; }
      else { vx = Math.cos(f.t * 1.3) * 3; vy = Math.sin(f.t * 1.7) * 2; }
      if (hold) {
        vx *= 0.3; vy *= 0.3;
        const rs = st.reel * (1 - U.clamp(ratio * 0.45, 0, 0.75)) * (f.junk ? 0.6 : 1);
        vx -= (dx / D) * rs;
        vy -= (dy / D) * rs;
      }
      f.x += vx * dt;
      f.y += vy * dt;
      if (Math.abs(vx) > 1) f.face = vx > 0 ? 1 : -1;
      const top = L.waterY + 3, bot = bottomAt(f.x) - 2;
      f.y = U.clamp(f.y, top, Math.max(top, bot));
      f.x = U.clamp(f.x, L.fishMinX, W - 2);
    }
    // котушка
    if (hold) {
      game.crank += dt * 14;
      game.reelTick -= dt;
      if (game.reelTick <= 0) { G.audio.play('reel'); game.reelTick = 0.07; }
    }
    // витривалість
    f.St = U.clamp(f.St - (dt * (hold ? 0.035 + 0.16 * game.tension : 0.012)) / (sp.end || 1) + (!hold && f.mode === 'rest' ? 0.02 * dt : 0), 0.05, 1);
    if (Math.random() < dt * 4) G.fx.bubble(f.x, f.y - 2);
    // обрив / сход / кінець волосіні
    if (game.tension > 1) {
      game.overT += dt;
      if (Math.random() < dt * 8) G.audio.play('warn');
      if (game.overT > 0.55) return lose('break');
    } else game.overT = Math.max(0, game.overT - dt);
    if (!hold && f.mode !== 'run' && !airborne) {
      game.slackT += dt;
      if (game.slackT > (sp.slack || 3.2)) return lose('slack');
    } else game.slackT = Math.max(0, game.slackT - dt * 2);
    if (D > st.line) return lose('line');
    if (D < 7 && f.mode !== 'jump') return land();
    SV().tut.fight += dt;
  }

  function lose(why) {
    const f = game.hooked;
    game.hooked = null;
    game.state = 'idle';
    game.idleT = 0;
    const msgs = { break: 'Волосінь порвалась!', slack: 'Риба зірвалась з гачка!', line: 'Риба забрала всю волосінь!' };
    const tips = {
      break: 'Коли стрілка в червоному — відпусти кнопку!',
      slack: 'Не відпускай надовго — крути котушку!',
      line: 'Підтягуй рибу, коли вона відпочиває.'
    };
    G.fx.banner(msgs[why], { sub: tips[why], c: '#ff8a7a', life: 2.4 });
    G.audio.play(why === 'break' ? 'snap' : 'lose');
    G.fx.shake(2, 0.3);
    if (f && !f.junk) {
      f.state = 'flee'; f.fleeT = 3; f.vx = f.spd; f.ty = f.y; f.life = 10;
      game.fishes.push(f);
    }
  }

  function land() {
    const f = game.hooked;
    game.hooked = null;
    game.state = 'land';
    game.show = { t: 0, f, x0: f.x, y0: f.y };
    G.audio.play('splashBig');
    G.fx.splash(f.x, game.L.waterY, 16);
    G.fx.shake(1, 0.2);
  }

  /* ---------- улов ---------- */
  function finishCatch(f) {
    const s = SV();
    let rec;
    if (f.junk) {
      const j = f.sp;
      rec = { junk: true, sp: j, w: f.w, value: j.price, xp: j.xp, note: '' };
      s.stats.junk++;
      if (j.id === 'boot' || j.id === 'can') { s.stats.trash++; rec.note = 'Дякуємо, що прибираєш воду!'; }
      if (j.id === 'bottle') {
        const wl = G.config.wishes || [];
        rec.letter = wl.length ? wl[s.bottleIdx % wl.length] : 'З днем народження!';
        s.bottleIdx++;
        s.stats.bottles++;
      }
      if (j.id === 'chest') { rec.value = U.randi(60, 140) + s.level * 20; rec.note = 'Скарб: +' + rec.value + ' монет!'; }
      if (j.id === 'gift') {
        const cand = G.BAIT_LIST.filter((id) => !s.baits.includes(id) && G.BAITS[id].lvl <= s.level + 2 && id !== 'candy');
        if (cand.length) { const b = U.pick(cand); s.baits.push(b); rec.note = 'У подарунку — нова наживка: ' + G.BAITS[b].name + '!'; rec.value = 0; }
        else { rec.value = 120 + s.level * 15; rec.note = 'У подарунку — ' + rec.value + ' монет!'; }
      }
    } else {
      const sp = f.sp, w = f.w;
      const frac = U.clamp((w - sp.w[0]) / (sp.w[1] - sp.w[0] + 1e-6), 0, 1);
      const prev = s.album[sp.id];
      rec = {
        junk: false, sp, w, cm: G.sprites.fishCm(sp, w),
        value: Math.round(sp.price * (0.6 + 0.8 * frac) * (game.frenzy() ? 2 : 1)),
        xp: Math.round(sp.xp * (0.8 + 0.6 * frac)),
        isNew: !prev, isRecord: !!prev && w > prev.best
      };
      s.album[sp.id] = { n: (prev ? prev.n : 0) + 1, best: Math.max(prev ? prev.best : 0, w), cm: Math.max(prev ? prev.cm : 0, rec.cm) };
      s.stats.caught++;
      s.stats.maxW = Math.max(s.stats.maxW, w);
      if (sp.boss && !sp.golden) s.stats.bosses++;
      if (sp.golden) s.stats.golden++;
      if (game.frenzy()) { game.ev.frenzyCount++; s.stats.frenzyBest = Math.max(s.stats.frenzyBest, game.ev.frenzyCount); }
    }
    G.save.write();
    return rec;
  }

  game.resolveTrophy = (rec, choice) => {
    const s = SV();
    const L = game.L;
    if (rec.junk) {
      if (rec.value) addCoins(rec.value);
      addXp(rec.xp);
    } else if (choice === 'release') {
      addXp(rec.xp * 2);
      addCoins(Math.round(rec.value * 0.25));
      s.stats.released++;
      G.fx.hearts(L.anchorX, L.waterY - 4, 10);
      G.fx.splash(L.anchorX + 6, L.waterY, 8);
      G.audio.play('heart');
    } else {
      addCoins(rec.value);
      addXp(rec.xp);
      s.stats.sold++;
    }
    checkAch();
    G.save.write();
    G.ui.updateHud();
    game.state = 'idle';
    game.idleT = 0;
    game.show = null;
    game.paused = false;
    if (!rec.junk && rec.sp.golden) setTimeout(() => G.ui.showWish(), 300);
  };

  /* ---------- прогрес ---------- */
  function addCoins(n) {
    if (!n) return;
    SV().coins += n;
    G.fx.text('+' + n, game.L.heroX, game.L.feetY - 40, { c: '#ffd23f', size: 8 });
    G.audio.play('coin');
    G.ui.updateHud(true);
  }
  function addXp(n) {
    const s = SV();
    s.xp += n;
    G.fx.text('+' + n + ' XP', game.L.heroX + 20, game.L.feetY - 34, { c: '#9ae6ff', size: 6 });
    const nl = G.levelFromXp(s.xp);
    if (nl > s.level) {
      s.level = nl;
      G.audio.play('level');
      G.fx.banner('Новий рівень: ' + nl + '!', { sub: unlockText(nl), c: '#63d471', life: 3 });
      G.fx.confetti(game.L.heroX, game.L.feetY - 30, 60);
    }
    G.ui.updateHud();
  }
  function unlockText(l) {
    const items = [];
    for (const id of G.ROD_LIST) if (G.RODS[id].lvl === l) items.push(G.RODS[id].name);
    for (const id of G.BAIT_LIST) if (G.BAITS[id].lvl === l) items.push(G.BAITS[id].name);
    for (const id of G.LOC_LIST) if (G.LOCS[id].lvl === l) items.push('локація «' + G.LOCS[id].name + '»');
    return items.length ? 'Відкрито: ' + items.join(', ') : 'Ти стаєш справжнім рибалкою!';
  }
  function checkAch() {
    const s = SV();
    for (const a of G.ACH) {
      if (s.ach[a.id]) continue;
      if (a.check(s)) {
        s.ach[a.id] = Date.now();
        s.coins += a.reward;
        G.ui.toast('Досягнення: ' + a.name, '+' + a.reward + ' монет', 'trophy');
        G.audio.play('ach');
      }
    }
    G.ui.updateHud();
  }
  game.checkAch = checkAch;

  /* ---------- події: жор, дощ, боси ---------- */
  function updateEvents(dt) {
    const ev = game.ev, loc = game.loc;
    if (ev.frenzy > 0) { ev.frenzy -= dt; if (ev.frenzy <= 0) { ev.frenzyCount = 0; } }
    if (ev.rain > 0) ev.rain -= dt;
    ev.timer -= dt;
    if (ev.timer <= 0 && game.state !== 'fight') {
      ev.timer = U.rand(45, 80);
      const r = Math.random();
      if (r < 0.42) {
        ev.frenzy = 22;
        ev.frenzyCount = 0;
        G.fx.banner('ЖОР!', { sub: 'Риба клює як навіжена · монети ×2', c: '#ffd23f', life: 2.4 });
        G.audio.play('frenzy');
        for (let i = 0; i < 4; i++) spawnFish(false);
      } else if (r < 0.7 && loc.rain) {
        ev.rain = 40;
        G.fx.banner('Пішов дощ', { sub: 'У дощ риба клює краще', c: '#9ae6ff', life: 2.2 });
      }
    }
    ev.bossT -= dt;
    if (ev.bossT <= 0) {
      ev.bossT = U.rand(55, 100);
      const hasBoss = game.fishes.some((f) => f.boss) || (game.hooked && game.hooked.boss);
      if (!hasBoss) {
        let sp = null;
        if (loc.boss && U.chance(0.65)) sp = G.FISH[loc.boss];
        if (SV().rod === 'birthday' && loc.boss !== 'zolota' && U.chance(0.3)) sp = G.FISH.zolota;
        if (sp) {
          const f = spawnFish(false, sp, { x: W + 30 });
          f.vx = -Math.abs(f.vx) * 0.7;
          G.fx.banner(sp.golden ? 'Щось золоте блиснуло!' : 'Під водою щось величезне…', { sub: 'Подивись на рибу з короною!', c: sp.golden ? '#ffd23f' : '#d38bff', life: 2.6 });
          G.audio.play(sp.golden ? 'magic' : 'boss');
          G.fx.shake(2, 0.6);
        }
      }
    }
    // підтримка популяції
    const target = (game.frenzy() ? 11 : 6) + (game.raining() ? 1 : 0);
    const alive = game.fishes.filter((f) => !f.dead).length;
    if (alive < target && Math.random() < dt * 0.6) spawnFish(false);
  }

  /* ---------- головне оновлення ---------- */
  game.update = (dt) => {
    game.t += dt;
    const inp = G.input, L = game.L;
    if (!L) return;
    if (game.state === 'title') { idleRod(dt); return; }
    updateEvents(dt);
    for (const f of game.fishes) updateFish(f, dt);
    for (let i = game.fishes.length - 1; i >= 0; i--) if (game.fishes[i].dead) game.fishes.splice(i, 1);

    switch (game.state) {
      case 'idle':
        game.idleT += dt;
        idleRod(dt);
        if (inp.pressed) startCharge();
        break;
      case 'charge':
        game.chargeT += dt;
        game.power = U.tri(game.chargeT / 1.3);
        aimRod(-2.3, dt * 10);
        if (!inp.down) startCast(game.power);
        break;
      case 'cast': {
        game.castT += dt;
        const k = game.castT / 0.16;
        game.rodA = k < 1 ? U.lerp(-2.3, isIce() ? 0.55 : -0.35, U.easeOutCubic(k)) : game.rodA;
        if (game.castT >= game.cast.dur) landLure();
        break;
      }
      case 'wait': updateWait(dt); break;
      case 'fight':
        updateFight(dt);
        if (game.state === 'fight') aimRod(-0.75 - game.tension * 0.35 + Math.sin(game.t * 30) * 0.02 * game.tension, dt * 8);
        break;
      case 'land': {
        const sh = game.show;
        sh.t += dt;
        aimRod(-2.6, dt * 6);
        if (sh.t >= 0.75) {
          game.state = 'show';
          sh.t = 0;
          G.fx.confetti(L.heroX - 10, L.feetY - 30, 50);
          G.audio.play('catch');
          sh.rec = finishCatch(sh.f);
        }
        break;
      }
      case 'show': {
        const sh = game.show;
        sh.t += dt;
        aimRod(-2.6, dt * 6);
        if (sh.t >= 0.9 && !sh.photo) {
          sh.photo = true;
          game.wantPhoto = sh.rec;
        }
        break;
      }
    }
    // кінчик вудки повертається плавно
    const bt = game.state === 'fight' ? game.tension : game.biter && game.biter.state === 'bite' ? 0.35 : game.lure && game.lure.dip > 0 && game.lure.mode !== 'float' ? 0.15 : 0;
    game.bend += (bt - game.bend) * Math.min(1, dt * 10);
    updateHints(dt);
  };

  function idleRod(dt) { aimRod(-1.0 + Math.sin(game.t * 1.5) * 0.05, dt * 5); }
  function aimRod(a, k) { game.rodA += (a - game.rodA) * Math.min(1, k); }

  function updateWait(dt) {
    const inp = G.input, l = game.lure, L = game.L, st = game.stats();
    game.waitT += dt;
    aimRod(isIce() ? 0.55 : -0.45 + Math.sin(game.t * 1.2) * 0.03, dt * 6);
    if (l.dip > 0 && l.dipK > 0) { l.dipK -= dt * 6; if (l.dipK <= 0) l.dip = 0; }
    // натискання під час клювання
    if (inp.pressed && game.biter) {
      if (game.biter.state === 'bite') { hook(game.biter, false); return; }
      if (game.biter.state === 'nibble') { spook(game.biter); }
    }
    if (!inp.down) game.needRelease = false;
    const hold = inp.down && !game.needRelease;
    // ведеш приманку і відчуваєш поклівку — підсічка сама собою
    if (hold && l.mode !== 'float' && game.biter && game.biter.state === 'bite') { hook(game.biter, true); return; }
    if (hold) {
      game.reelTick -= dt;
      if (game.reelTick <= 0) { G.audio.play('reel'); game.reelTick = 0.09; }
      game.crank += dt * 10;
    }
    const [ax] = anchor();
    if (l.mode === 'float') {
      if (hold && !(game.biter && game.biter.state === 'bite')) {
        l.x -= st.reel * 0.7 * dt;
        l.movedAt = game.t;
        l.hy = L.waterY + Math.max(6, (bottomAt(l.x) - L.waterY) * 0.72);
        if (game.biter && game.biter.state === 'nibble') { game.biter.state = 'wander'; game.biter.cd = 3; game.biter = null; }
        if (game.biter && game.biter.junk) { game.biter.dead = true; game.biter = null; l.dip = 0; }
        if (l.x <= ax + 3) { endCast(); return; }
      }
    } else if (l.mode === 'spin') {
      if (hold) {
        l.x -= st.reel * 0.85 * dt;
        l.y = Math.max(L.waterY + 2, l.y - st.reel * 0.3 * dt);
        l.vy = 0;
        l.movedAt = game.t;
        if (Math.random() < dt * 6) G.fx.bubble(l.x + 2, l.y);
        if (l.x <= ax + 3) { endCast(); return; }
      } else {
        l.vy = Math.min(l.vy + 30 * dt, 14);
        l.y = Math.min(l.y + l.vy * dt, bottomAt(l.x) - 3);
      }
    } else { // ice
      // у лунці приманку не витягуємо: тримай — піднімаєш, відпусти — опускається
      if (hold) {
        l.y = Math.max(L.waterY + 4, l.y - st.reel * 0.35 * dt);
        l.vy = 0;
        l.movedAt = game.t;
      } else {
        l.vy = Math.min(l.vy + 60 * dt, 30);
        l.y = Math.min(l.y + l.vy * dt, l.stopY);
      }
      l.x = L.holeX + Math.sin(game.t * 2) * 0.3;
    }
    // допомога: щоб чекати не було нудно
    const busy = game.biter || game.fishes.some((f) => f.state === 'approach' || f.state === 'hover');
    if (busy) game.quietT = 0;
    else game.quietT += dt;
    const comp = compatible();
    const s = SV();
    if (!comp.length && game.waitT > 4 && !game.noCompatHint) {
      game.noCompatHint = true;
      G.fx.banner('Тут не клює на «' + game.bait().name + '»', { sub: 'Спробуй іншу наживку (кнопка внизу)', c: '#ffe680', life: 3 });
    }
    const lp = lurePoint();
    const firstEver = s.stats.caught === 0 && game.loc.id === 'river' && comp.includes('okun');
    if (!busy && lp && comp.length && game.quietT > (firstEver ? 2.5 : 8)) {
      game.quietT = 0;
      let sp;
      if (firstEver) sp = G.FISH.okun;
      else sp = G.FISH[U.weighted(comp.filter((id) => !G.FISH[id].boss), (id) => G.RARITY[G.FISH[id].r].spawn) || comp[0]];
      if (sp && !sp.boss) {
        const fromX = lp[0] + 70 > W ? W + 20 : lp[0] + 70;
        const f = spawnFish(false, sp, { x: fromX, y: lp[1], w: firstEver ? U.rand(0.32, 0.5) : undefined });
        f.state = 'approach';
        f.alpha = fromX > W ? 1 : 0.3;
      }
    }
    // сміття і скарби
    if (!game.biter && l && !lureMoving() && game.waitT > 3 && Math.random() < dt * 0.03) {
      const j = G.JUNK[U.weighted(Object.keys(G.JUNK), (id) => G.JUNK[id].weight)];
      const f = { junk: true, sp: j, w: U.rand(j.w[0], j.w[1]), L: 12, x: lp[0], y: lp[1], face: 1, state: 'bite', alpha: 1, spd: 0, t: 0 };
      game.fishes.push(f);
      f.hidden = true;
      bite(f);
      if (l.mode === 'float') { l.dip = 4; }
    }
  }

  /* ---------- підказки ---------- */
  function updateHints(dt) {
    const s = SV();
    let h = '', big = false;
    const st = game.state;
    if (st === 'idle') {
      if (s.tut.cast < 3 || game.idleT > 6) h = isIce() ? 'Натисни — опусти приманку в лунку' : 'Натисни й тримай — замах. Відпусти — закид!';
    } else if (st === 'charge') h = 'Відпусти, щоб закинути!';
    else if (st === 'wait') {
      const b = game.biter;
      if (b && b.state === 'bite') { h = 'ТИСНИ!'; big = true; }
      else if (b && b.state === 'nibble') h = 'Клює… чекай, поки пірне!';
      else if (s.tut.bite < 3) {
        if (game.lure.mode === 'float') h = 'Чекай, поки поплавок пірне. Тримай — підтягнути';
        else if (game.lure.mode === 'spin') h = 'Тримай — веди приманку. Хижаки люблять рух!';
        else h = 'Тримай — підняти, відпусти — опустити. Хижаки люблять рух!';
      }
    } else if (st === 'fight') {
      const f = game.hooked;
      if (game.tension > 0.86 || (f.mode === 'jump' && f.jump.phase === 'air')) { h = 'ВІДПУСТИ!'; big = true; }
      else if (game.slackT > 1.2) { h = 'ТЯГНИ!'; big = true; }
      else if (s.tut.fight < 12) h = 'Тримай — крутиш котушку. Червоне — відпускай!';
    }
    game.hint = h;
    game.hintBig = big;
  }

  /* ---------- малювання героя, вудки, волосіні ---------- */
  const px = (g, x, y, c) => { g.fillStyle = c; g.fillRect(Math.round(x), Math.round(y), 1, 1); };
  function line(g, x0, y0, x1, y1, c, th = 1) {
    const n = Math.max(1, Math.ceil(Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0))));
    g.fillStyle = c;
    for (let i = 0; i <= n; i++) { const t = i / n; g.fillRect(Math.round(x0 + (x1 - x0) * t), Math.round(y0 + (y1 - y0) * t), th, th); }
  }
  game.heroGeom = () => {
    const L = game.L, Sp = G.sprites;
    const hx0 = L.heroX - 8;
    const hy0 = L.feetY - (Sp.HERO_H + Sp.HERO_PAD);
    return { hx0, hy0, by: hy0 + Sp.HERO_PAD };
  };

  game.drawHero = (g) => {
    const L = game.L, Sp = G.sprites, rod = game.rod();
    const { hx0, hy0, by } = game.heroGeom();
    const variant = game.heroVariant();
    const pal = Sp.heroPal[variant];
    const st = game.state;
    // поза
    let hand;
    if (st === 'charge' || (st === 'cast' && game.castT < 0.12)) hand = [hx0 + 14, by + 13];
    else if (st === 'fight') hand = [hx0 + 15, by + 18];
    else if (st === 'land' || st === 'show') hand = [hx0 + 13, by + 14];
    else hand = [hx0 + 15, by + 20];
    game.hand = hand;
    // тіло
    g.drawImage(Sp.hero[variant], hx0, hy0);
    // пара з рота взимку
    if (variant === 'winter' && Math.floor(game.t * 10) % 25 === 0 && Math.random() < 0.5) G.fx.puff(hx0 + 10, by + 12);
    // вудка
    const len = isIce() ? 14 : rod.len;
    const a = game.rodA;
    const dx = Math.cos(a), dy = Math.sin(a);
    const butt = [hand[0] - dx * 4, hand[1] - dy * 4];
    const tip0 = [hand[0] + dx * len, hand[1] + dy * len];
    const b = game.bend;
    const tip = [tip0[0] - b * len * 0.12, tip0[1] + b * len * 0.45];
    const ctrl = [hand[0] + dx * len * 0.55, hand[1] + dy * len * 0.55];
    game.tip = tip;
    const N = Math.ceil(len * 2.2);
    let reelPos = null;
    for (let i = 0; i <= N; i++) {
      const t = i / N, it = 1 - t;
      const x = it * it * butt[0] + 2 * it * t * ctrl[0] + t * t * tip[0];
      const y = it * it * butt[1] + 2 * it * t * ctrl[1] + t * t * tip[1];
      let c = t < 0.26 ? rod.col.handle : rod.col.blank;
      if (rod.rainbow && t >= 0.26) c = ['#ff4d4d', '#ffa33a', '#ffe14d', '#59d66b', '#4db8ff', '#9a6bff'][Math.floor(t * 18) % 6];
      if (t > 0.95) c = rod.col.tip;
      if (Math.abs(t - 0.55) < 0.02 || Math.abs(t - 0.75) < 0.02 || Math.abs(t - 0.9) < 0.015) c = '#d8d8d8';
      px(g, x, y, c);
      if (t < 0.18) px(g, x, y + 1, U.shade(c, -0.3));
      if (Math.abs(t - 0.16) < 0.01) reelPos = [x, y];
    }
    // котушка
    if (reelPos) {
      g.fillStyle = '#1b1020';
      g.fillRect(Math.round(reelPos[0]) - 1, Math.round(reelPos[1]) + 1, 4, 4);
      g.fillStyle = rod.col.reel;
      g.fillRect(Math.round(reelPos[0]), Math.round(reelPos[1]) + 2, 2, 2);
      const ca = game.crank;
      const kx = reelPos[0] + 1 + Math.cos(ca) * 2, ky = reelPos[1] + 3 + Math.sin(ca) * 2;
      px(g, kx, ky, '#e8e8e8');
      game.reelPos = [kx, ky];
    }
    // руки
    const sleeve = pal.T, skin = pal.S;
    const arm = (sx, sy, ex, ey) => {
      const n = Math.max(1, Math.ceil(Math.hypot(ex - sx, ey - sy)));
      for (let i = 0; i <= n; i++) {
        const t = i / n;
        g.fillStyle = t < 0.35 ? sleeve : skin;
        g.fillRect(Math.round(sx + (ex - sx) * t), Math.round(sy + (ey - sy) * t), 2, 2);
      }
      g.fillStyle = skin;
      g.fillRect(Math.round(ex) - 1, Math.round(ey) - 1, 3, 3);
    };
    // права рука тримає вудку
    arm(hx0 + 13, by + 16, hand[0], hand[1]);
    // ліва рука: крутить котушку або тримає вудлище
    const leftT = st === 'fight' || (st === 'wait' && G.input.down);
    if (leftT && game.reelPos) arm(hx0 + 1, by + 16, game.reelPos[0], game.reelPos[1]);
    else if (st === 'show' || st === 'land') arm(hx0 + 1, by + 16, hx0 - 2, by + 6); // радісно піднята рука
    else arm(hx0 + 1, by + 16, hx0 + 1, by + 22);
  };

  // Волосінь, поплавок, приманка
  game.drawTackle = (g) => {
    const L = game.L, sc = game.sc, t = game.t;
    const tip = game.tip;
    const lineCol = '#eef4ff';
    const drawLine = (x1, y1, sag) => {
      const n = Math.ceil(Math.hypot(x1 - tip[0], y1 - tip[1]) * 1.2) + 1;
      const cx = (tip[0] + x1) / 2, cy = (tip[1] + y1) / 2 + sag;
      for (let i = 0; i <= n; i++) {
        const k = i / n, ik = 1 - k;
        const x = ik * ik * tip[0] + 2 * ik * k * cx + k * k * x1;
        const y = ik * ik * tip[1] + 2 * ik * k * cy + k * k * y1;
        const under = y > L.waterY + 1 && !(isIce() && Math.abs(x - L.holeX) < 5 && y < L.waterY + 2);
        g.fillStyle = under ? 'rgba(230,240,255,0.35)' : game.state === 'fight' && game.tension > 0.86 ? '#ff8a7a' : lineCol;
        g.fillRect(Math.round(x), Math.round(y), 1, 1);
      }
    };
    const st = game.state;
    if (st === 'cast') {
      const c = game.cast, k = Math.min(1, game.castT / c.dur);
      const ty = isIce() ? L.feetY + 2 : L.waterY;
      const x = U.lerp(c.x0, c.tx, k);
      const y = U.lerp(c.y0, ty, k) - Math.sin(k * Math.PI) * (isIce() ? 4 : 22 + c.p * 20);
      drawLine(x, y, 2);
      drawLureSprite(g, x, y, true);
    } else if (st === 'wait' && game.lure) {
      const l = game.lure;
      if (l.mode === 'float') {
        const sy = G.world.surfY(sc, l.x, t);
        let dip = l.dip;
        if (game.biter && game.biter.state === 'bite') dip = 5 + Math.sin(t * 30) * 1.5;
        const by = sy + dip * (l.dipK > 0 ? Math.sin(l.dipK * 6) : 1);
        drawLine(l.x, by - 3, 3);
        // поводок під водою до гачка
        g.fillStyle = 'rgba(230,240,255,0.3)';
        for (let y = by + 2; y < l.hy; y++) g.fillRect(Math.round(l.x), y, 1, 1);
        drawLureSprite(g, l.x, l.hy, false);
        drawBobber(g, l.x, by);
      } else if (l.mode === 'spin') {
        drawLine(l.x, l.y, G.input.down ? 1 : 6);
        drawLureSprite(g, l.x, l.y, false);
      } else {
        drawLine(L.holeX, L.feetY + 2, 0);
        g.fillStyle = 'rgba(230,240,255,0.4)';
        for (let y = L.waterY + 2; y < l.y; y++) g.fillRect(Math.round(l.x), y, 1, 1);
        drawLureSprite(g, l.x, l.y + (l.dip > 0 ? 1 : 0), false);
      }
    } else if (st === 'fight' && game.hooked) {
      const f = game.hooked;
      const mx = f.x + f.face * f.L * 0.45;
      if (isIce()) { drawLine(L.holeX, L.feetY + 2, 0); line(g, L.holeX, L.waterY, mx, f.y, 'rgba(230,240,255,0.5)'); }
      else drawLine(mx, f.y, (1 - game.tension) * 8);
    } else if ((st === 'land' || st === 'show') && game.show) {
      const p = game.danglePos();
      drawLine(p[0], p[1], 0);
    }
  };
  function drawBobber(g, x, y) {
    x = Math.round(x); y = Math.round(y);
    px(g, x, y - 5, '#ff3b3b');
    px(g, x, y - 4, '#ffffff');
    g.fillStyle = '#1b1020'; g.fillRect(x - 2, y - 3, 5, 5);
    g.fillStyle = '#ff3b3b'; g.fillRect(x - 1, y - 3, 3, 2);
    g.fillStyle = '#ffffff'; g.fillRect(x - 1, y - 1, 3, 2);
    px(g, x - 1, y - 3, '#ff9a9a');
  }
  function drawLureSprite(g, x, y, flying) {
    const b = SV().bait, t = game.t;
    x = Math.round(x); y = Math.round(y);
    switch (b) {
      case 'worm': px(g, x, y, '#ff8a9a'); px(g, x + 1, y + 1, '#e86a7a'); px(g, x - 1, y + 1, '#ff8a9a'); break;
      case 'maggot': px(g, x, y, '#fff6e0'); px(g, x + 1, y, '#e8dcc0'); break;
      case 'corn': px(g, x, y, '#ffd23f'); px(g, x + 1, y, '#f0b020'); break;
      case 'shrimp': px(g, x, y, '#ff9a7a'); px(g, x + 1, y, '#ff7a5a'); px(g, x - 1, y - 1, '#ff9a7a'); break;
      case 'candy': px(g, x, y, '#ff5d8f'); px(g, x + 1, y, '#ffffff'); px(g, x - 1, y, '#ff5d8f'); break;
      case 'twister': g.fillStyle = '#5cd65c'; g.fillRect(x - 1, y, 3, 2); px(g, x + 2 + (Math.sin(t * 20) > 0 ? 1 : 0), y + 1, '#3a9a3a'); px(g, x - 2, y, '#c8d0dc'); break;
      case 'spoon': g.fillStyle = Math.sin(t * 18) > 0 ? '#ffffff' : '#a8b4c4'; g.fillRect(x - 1, y - 1, 2, 3); px(g, x, y + 2, '#ff3b3b'); break;
      case 'wobbler': g.fillStyle = '#ffd23f'; g.fillRect(x - 2, y - 1, 4, 2); g.fillStyle = '#5cd65c'; g.fillRect(x, y - 1, 2, 2); px(g, x - 2, y - 1, '#121212'); break;
    }
    if (flying && Math.random() < 0.3) G.fx.sparkle(x, y, '#ffffff');
  }

  // Риба, що висить на волосіні (пози «як на фото»)
  game.danglePos = () => {
    const sh = game.show, tip = game.tip;
    if (!sh) return tip;
    if (game.state === 'land') {
      const k = U.easeOutCubic(Math.min(1, sh.t / 0.75));
      const tx = tip[0], ty = tip[1] + 6;
      return [U.lerp(sh.x0, tx, k), U.lerp(sh.y0, ty, k) - Math.sin(k * Math.PI) * 20];
    }
    return [tip[0] + Math.sin(game.t * 3) * 1.2, tip[1] + 4];
  };

  game.drawFishes = (g) => drawFishLayer(g, true);
  game.drawAirFish = (g) => {
    const h = game.hooked;
    if (h && game.state === 'fight' && h.y < game.L.waterY) drawHooked(g, h, true);
  };
  function drawFishLayer(g) {
    const L = game.L;
    for (const f of game.fishes) {
      if (f.hidden || f.junk) continue;
      const spr = G.sprites.fish(f.sp, f.L, f.face < 0);
      g.globalAlpha = f.alpha;
      g.drawImage(spr, Math.round(f.x - spr.width / 2), Math.round(f.y - spr.height / 2));
      g.globalAlpha = 1;
    }
    const h = game.hooked;
    if (h && game.state === 'fight' && h.y >= L.waterY) drawHooked(g, h, false);
  }
  function drawHooked(g, h, above) {
        if (h.junk) {
          g.globalAlpha = 0.75;
          g.drawImage(G.sprites.icon('bag'), Math.round(h.x - 5), Math.round(h.y - 5));
          g.globalAlpha = 1;
        } else {
          const spr = G.sprites.fish(h.sp, h.L, h.face < 0);
          g.save();
          const cx = Math.round(h.x), cy = Math.round(h.y);
          if (above) {
            g.translate(cx, cy);
            g.rotate(h.jump && h.jump.phase === 'air' ? (h.jump.t / h.jump.dur - 0.5) * 1.2 * (h.face < 0 ? -1 : 1) : 0);
            g.drawImage(spr, -Math.round(spr.width / 2), -Math.round(spr.height / 2));
          } else {
            const wig = Math.sin(game.t * 18) > 0 ? 1 : 0;
            g.drawImage(spr, cx - Math.round(spr.width / 2), cy - Math.round(spr.height / 2) + wig);
          }
          g.restore();
        }
  }

  game.drawCatch = (g) => {
    if (!(game.state === 'land' || game.state === 'show') || !game.show) return;
    const f = game.show.f;
    const p = game.danglePos();
    if (f.junk) {
      const spr = G.sprites.icon(f.sp.icon);
      g.drawImage(spr, Math.round(p[0] - spr.width / 2), Math.round(p[1]));
      return;
    }
    const Ld = Math.min(f.L, 34);
    const spr = G.sprites.fish(f.sp, Ld, false);
    g.save();
    g.translate(Math.round(p[0]), Math.round(p[1]));
    // голова вгору, як упійманий окунь на фото
    g.rotate(-Math.PI / 2 + Math.sin(game.t * 4) * 0.08);
    g.drawImage(spr, -spr.width + 2, -Math.round(spr.height / 2));
    g.restore();
  };
})();

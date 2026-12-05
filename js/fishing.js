/* Ігрова логіка: закид, клювання, боротьба, улов, погода й час доби, серії, кейси, замовлення, прогрес */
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
    rodA: -1.0, bend: 0, flex: 0, flexV: 0, crank: 0, tip: [0, 0], hand: [0, 0], lineSlack: 0,
    tension: 0, overT: 0, slackT: 0, waitT: 0, idleT: 0, quietT: 0, reelTick: 0,
    ev: null, show: null, wantPhoto: null, hint: '', hintBig: false, noCompatHint: false,
    wx: null, env: null, streak: 0, blinkT: 3, match: null, rng: Math.random, saveT: 0
  });

  /* ---------- характеристики ---------- */
  const fair = () => game.match && game.match.fair;
  game.rod = () => G.RODS[fair() ? G.FAIR_ROD : SV().rod];
  game.bait = () => G.BAITS[SV().bait];
  game.hasBait = (id) => fair() || id === 'worm' || (SV().bag[id] || 0) > 0;
  game.baitCount = (id) => (id === 'worm' || fair() ? Infinity : SV().bag[id] || 0);
  // Витрата наживки: природну з'їдає риба, штучну — губиш при обриві
  function useBait(why) {
    if (fair() || game.match) return;
    const s = SV(), id = s.bait;
    if (id === 'worm' || !s.bag[id]) return;
    s.bag[id]--;
    if (why === 'lost') G.fx.text('Приманку втрачено: ' + G.BAITS[id].name, game.L.heroX, game.L.feetY - 70, { c: '#ff8a7a', size: 1, life: 2 });
    if (s.bag[id] <= 0) {
      delete s.bag[id];
      s.bait = 'worm';
      G.ui.toast('Скінчилось: ' + G.BAITS[id].name, 'Наживив черв’яка. Докупи в магазині', 'bag');
    }
    G.ui.updateHud();
  }
  game.useBait = useBait;
  // Наскільки риба любить цю наживку (улюблена — удвічі частіше) і бонус вудки (нахлист, тролінг)
  game.baitK = (sp) => {
    const b = SV().bait;
    if (fair()) return 1;
    return (sp.fav.includes(b) ? 2.2 : 1) * ((game.rod().bonus && game.rod().bonus[b]) || 1);
  };
  // Скільки витримує вудка: важча риба тягне сильніше, понад удвічі — рве снасть
  game.overload = (f) => (f && !f.junk ? f.w / game.rod().maxKg : 0);
  game.rodFor = (w) => G.ROD_LIST.map((id) => G.RODS[id]).filter((r) => r.maxKg >= w).sort((a, b) => a.price - b.price)[0];
  game.boost = (k) => !fair() && SV().boosts[k] > 0;
  game.stats = () => {
    const r = game.rod(), up = fair() ? { line: 1, reel: 1, luck: 0 } : SV().upgrades;
    return {
      power: r.power * (1 + 0.12 * up.line),
      reel: r.reel * (1 + 0.12 * up.reel) * (game.boost('reel') ? 1.3 : 1),
      cast: r.cast, line: r.line,
      sens: r.sens * (1 + 0.1 * up.luck),
      luck: r.luck + 0.06 * up.luck + (game.boost('luck') ? 0.25 : 0)
    };
  };
  /*
   * Оснастка й тест вудки. Природна наживка йде на «рідній» оснастці вудки (поплавок, годівничка, грузило),
   * а штучна приманка важить скільки важить: легка мушка на морському спінінгу далеко не полетить,
   * а важкий пількер перевантажує тонкий бланк.
   */
  game.act = () => G.ROD_ACT[(game.rod().spec || {}).act] || G.ROD_ACT.mod;
  game.rig = () => {
    const r = game.rod(), sp = r.spec || { test: [1, 999], rig: 10 }, b = game.bait();
    const g = b.type === 'lure' && b.g ? b.g : sp.rig;
    const [lo, hi] = sp.test;
    let k = 1, fit = 'ok';
    if (g < lo) { k = Math.max(0.5, Math.pow(g / lo, 0.35)); fit = 'light'; }
    else if (g > hi) { k = Math.max(0.6, 1 - (g / hi - 1) * 0.25); fit = 'heavy'; }
    return { g, lo, hi, k, fit };
  };
  game.frenzy = () => game.ev && game.ev.frenzy > 0;
  // Складність (у змаганні завжди «нормальна» — для чесності)
  const DIFF = {
    easy: { name: 'Легко', window: 1.35, wear: 0.6, hook: 0.6, net: 1.3, pull: 0.85 },
    normal: { name: 'Нормально', window: 1, wear: 1, hook: 1, net: 1, pull: 1 },
    hard: { name: 'Складно', window: 0.75, wear: 1.45, hook: 1.4, net: 0.75, pull: 1.15 }
  };
  game.DIFF = DIFF;
  /*
   * Фрикціон котушки. T — натяг, за якого шпуля починає прокручуватись; reelK — наскільки «бере» котушка.
   * Слабкий: волосінь майже не рветься, але риба довго ходить і може змотати всю шпулю.
   * Тугий: котушка тягне сильно, але ривки йдуть прямо на волосінь — як було раніше.
   */
  const DRAG = {
    loose: { name: 'Слабкий', T: 0.6, reelK: 0.8 },
    medium: { name: 'Середній', T: 0.8, reelK: 1 },
    tight: { name: 'Тугий', T: 9, reelK: 1.12 }
  };
  game.DRAG = DRAG;
  game.drag = () => DRAG[game.match ? 'medium' : SV().settings.drag] || DRAG.medium;
  game.cycleDrag = () => {
    if (game.match) return false;
    const ks = Object.keys(DRAG), s = SV().settings;
    s.drag = ks[(ks.indexOf(s.drag) + 1) % ks.length] || 'medium';
    G.save.write();
    const L = game.L;
    if (L) G.fx.text('Фрикціон: ' + DRAG[s.drag].name.toLowerCase(), L.heroX + 6, L.feetY - 62, { c: '#9ae6ff', size: 1, life: 1.4 });
    G.audio.play('drag');
    return true;
  };
  game.diff = () => DIFF[game.match ? 'normal' : SV().settings.difficulty] || DIFF.normal;
  game.heroOpts = () => {
    const eq = SV().cos.equip;
    const th = game.state === 'title' && G.season ? G.season.theme() : null;
    return { shirt: eq.shirt, hat: th && th.hat ? th.hat : eq.hat, winter: !!(game.loc && game.loc.theme === 'winter') };
  };
  const isIce = () => game.L.kind === 'ice';
  const anchor = () => [game.L.anchorX, game.L.anchorY + (isIce() ? 4 : 0)];
  const bottomAt = (x) => game.sc.terr[U.clamp(Math.round(x), 0, W - 1)];
  game.phase = () => G.phaseOf(SV().clock);

  /* ---------- погода ---------- */
  function rollWeather(loc, not) {
    const r = game.rng;
    const pref = game.match ? 'auto' : SV().settings.weather;
    if (pref === 'clear') return 'clear';
    let keys = Object.keys(loc.weather).filter((k) => k !== not);
    if (pref === 'calm') keys = keys.filter((k) => !['storm', 'fog', 'wind'].includes(k));
    if (!keys.length) return 'clear';
    let tot = 0;
    for (const k of keys) tot += loc.weather[k];
    let x = r() * tot;
    for (const k of keys) { x -= loc.weather[k]; if (x <= 0) return k; }
    return keys[0];
  }
  function windFor(type) {
    const r = game.rng, sgn = r() < 0.5 ? -1 : 1;
    if (type === 'wind') return sgn * (0.6 + r() * 0.4);
    if (type === 'storm') return sgn * (0.5 + r() * 0.4);
    return sgn * r() * 0.15;
  }
  game.reweather = () => { if (game.loc && game.state !== 'title') initWeather(game.loc); };
  function initWeather(loc) {
    const r = game.rng;
    game.baro = null;
    const type = r() < 0.55 ? 'clear' : rollWeather(loc);
    if (!game.match && SV().settings.weather === 'clear') { game.wx = { type: 'clear', k: 0, t: 9999, next: 'clear', wind: 0, windT: 0 }; return; }
    game.wx = { type, k: type === 'clear' ? 0 : 1, t: 50 + r() * 50, next: rollWeather(loc, type), wind: windFor(type), windT: 0 };
    game.wx.windT = game.wx.wind;
    game.baro = { p: baroTarget(), v: 0 };
  }
  function updateWeather(dt) {
    const wx = game.wx;
    wx.t -= dt;
    if (wx.t > 4) wx.k = Math.min(1, wx.k + dt / 4);
    else wx.k = Math.max(0, wx.k - dt / 4);
    if (wx.t <= 0 && wx.k <= 0.01) {
      wx.type = wx.next;
      wx.next = rollWeather(game.loc, wx.type);
      wx.t = 45 + game.rng() * 55;
      wx.windT = windFor(wx.type);
      if (wx.type !== 'clear') G.fx.banner(G.WEATHER[wx.type].name, { sub: weatherTip(wx.type), c: '#cfe8ff', life: 2.2 });
    }
    wx.wind += (wx.windT * (wx.type === 'wind' || wx.type === 'storm' ? wx.k : 1) - wx.wind) * Math.min(1, dt * 0.5);
    updateBaro(dt);
    G.audio.amb('rain', ((G.WEATHER[wx.type].rain || 0) / 11) * wx.k * (isIce() ? 0 : 1));
    G.audio.amb('wind', Math.abs(wx.wind) * 0.9);
  }
  function weatherTip(type) {
    return {
      cloudy: 'Хижаки виходять на полювання', rain: 'У дощ клює краще', storm: 'Велика риба активна, але тягне сильніше',
      fog: 'Далеку рибу погано видно', snow: 'Зимові риби оживають', wind: 'Вітер зносить приманку'
    }[type] || '';
  }
  /* ---------- місяць і атмосферний тиск ---------- */
  // Фаза місяця змінюється щодоби (8 фаз). У повню нічна риба й хижаки жеруть активніше, у молодик — млявіше.
  const MOON = [
    { name: 'Молодик', k: 0.85 }, { name: 'Молодий місяць', k: 0.95 }, { name: 'Перша чверть', k: 1.05 }, { name: 'Прибуваючий місяць', k: 1.12 },
    { name: 'Повня', k: 1.25 }, { name: 'Спадаючий місяць', k: 1.12 }, { name: 'Остання чверть', k: 1 }, { name: 'Старий місяць', k: 0.92 }
  ];
  game.MOON = MOON;
  game.moonPhase = () => (game.match ? 4 : (SV().day || 0) % 8);
  game.moon = () => MOON[game.moonPhase()];
  function moonK(sp) {
    if (game.match) return 1;
    const ph = game.phase(), k = game.moon().k - 1;
    if (ph === 'night') return 1 + k * (sp.act === 'night' ? 1 : 0.5);
    if (ph === 'dawn' || ph === 'dusk') return 1 + k * 0.3;
    return 1;
  }
  // Тиск (мм рт. ст.): ясно — високий, гроза — низький. Перед негодою він падає заздалегідь.
  const BARO = { clear: 763, cloudy: 755, fog: 758, wind: 752, snow: 750, rain: 747, storm: 739 };
  function baroTarget() {
    const wx = game.wx;
    let p = U.lerp(758, BARO[wx.type] || 758, wx.type === 'clear' ? 1 : wx.k);
    // за ~25 с до зміни погоди барометр уже «відчуває» її
    if (wx.t < 25 && wx.next !== wx.type) p = U.lerp(p, BARO[wx.next] || 758, 1 - Math.max(0, wx.t) / 25);
    return p;
  }
  function updateBaro(dt) {
    const b = game.baro || (game.baro = { p: baroTarget(), v: 0 });
    const p0 = b.p;
    b.p += (baroTarget() - b.p) * Math.min(1, dt * 0.08);
    b.v += ((b.p - p0) / Math.max(dt, 1e-3) - b.v) * Math.min(1, dt * 1.5);
  }
  game.baroTrend = () => { const v = game.baro ? game.baro.v : 0; return v < -0.07 ? -1 : v > 0.07 ? 1 : 0; };
  // Падає тиск — риба жадібно жере перед негодою; різко росте — «прибита», клює мляво
  function baroK() {
    const tr = game.baroTrend();
    if (tr < 0) return 1.2;
    if (tr > 0) return 0.85;
    return game.baro && game.baro.p < 748 ? 0.95 : 1;
  }
  game.baroK = baroK;
  game.baroText = () => {
    const tr = game.baroTrend();
    return tr < 0 ? 'тиск падає — клює жадібно' : tr > 0 ? 'тиск росте — риба млява' : 'тиск стабільний';
  };

  // Множник клювання від часу доби, погоди, місяця й тиску
  game.activity = (sp) => {
    const ph = game.phase();
    let m = sp.act ? G.ACT[sp.act][ph] : 1;
    const wx = game.wx, Wd = G.WEATHER[wx.type];
    m *= U.lerp(1, Wd.bite, wx.k);
    if (sp.wx && sp.wx[wx.type]) m *= U.lerp(1, sp.wx[wx.type], wx.k);
    return m * moonK(sp) * baroK();
  };

  /* ---------- вхід у локацію ---------- */
  game.enter = (id, opts = {}) => {
    const loc = G.LOCS[id];
    game.loc = loc;
    game.sc = G.world.get(id);
    game.L = game.sc.L;
    game.fishes = [];
    game.hooked = game.biter = game.lure = game.show = game.F = null;
    game.titleClock = null;
    game.gbCloud = game.gbBall = null;
    game.state = 'idle';
    game.rodA = -1.0;
    game.tension = 0;
    game.rng = opts.seed != null ? U.rng(opts.seed) : Math.random;
    game.ev = { timer: 30 + game.rng() * 20, frenzy: 0, bossT: 40 + game.rng() * 30, frenzyCount: 0 };
    if (opts.clock != null) SV().clock = opts.clock;
    initWeather(loc);
    G.fx.clear();
    for (let i = 0; i < 6; i++) spawnFish(true);
    const s = SV();
    if (!game.match) {
      s.loc = id;
      if (!s.visited.includes(id)) s.visited.push(id);
      G.save.write();
    }
    G.music.play(loc.music);
    G.ui.updateHud();
    if (!opts.quiet) G.fx.banner(loc.name, { sub: G.tpl(loc.desc), life: 2.6, c: '#ffffff' });
    ensureContracts();
    checkAch();
  };

  /*
   * Рестарт рибалки: скидає будь-який «завислий» стан (снасть, боротьба, міні-гра, фото)
   * і заново заходить у поточну локацію — свіжа риба й погода. Прогрес не чіпає.
   */
  game.restart = () => {
    if (game.match) return false;
    if (G.mini && G.mini.active) G.mini.abort();
    game.biter = null;
    game.lure = null;
    game.hooked = game.F = game.show = game.wantPhoto = game.cast = null;
    game.gbBall = game.gbCloud = null;
    game.needRelease = false;
    game.lockInput = false;
    game.hideRod = false;
    game.tension = game.bend = 0;
    game.paused = false;
    G.input.reset();
    game.enter((game.loc && game.loc.id) || SV().loc || 'river', { quiet: true });
    G.fx.banner('Рестарт', { sub: 'Снасті перемотано, риба на місці. Прогрес збережено', c: '#9ae6ff', life: 2.2 });
    return true;
  };

  /* ---------- риби у воді ---------- */
  function rollWeight(sp) {
    const k = Math.max(0.9, 2.3 - game.stats().luck * 2.2);
    return sp.w[0] + (sp.w[1] - sp.w[0]) * Math.pow(Math.random(), k);
  }
  /*
   * Де може плавати риба: усе тіло разом із плавцями — між поверхнею (чи кригою) і дном
   * по всій довжині. minX — найближче до берега місце, де вона ще поміщається.
   */
  const fitCache = new Map();
  function fishFit(f) {
    if (f.fit && f.fit.sc === game.sc) return f.fit;
    const spr = G.sprites.fish(f.sp, f.L, false);
    const hh = Math.max(2, Math.ceil(spr.height / 2) - 1), hw = Math.max(2, Math.ceil(spr.width / 2) - 1);
    const key = game.sc.id + '|' + hw + '|' + hh;
    let fit = fitCache.get(key);
    if (!fit) {
      const L = game.L, terr = game.sc.terr;
      const top = L.waterY + (L.kind === 'ice' ? 3 : 1) + hh;
      const minBot = new Float32Array(W);
      for (let x = 0; x < W; x++) {
        let m = 1e9;
        for (let k = x - hw; k <= x + hw; k++) m = Math.min(m, terr[U.clamp(k, 0, W - 1)]);
        minBot[x] = m;
      }
      let minX = W - hw;
      for (let x = Math.max(L.fishMinX, hw); x < W; x++) {
        let ok = true;
        for (let k = x; k < Math.min(W, x + 12); k++) if (minBot[k] - 1 - hh < top) { ok = false; break; }
        if (ok) { minX = x; break; }
      }
      fit = { sc: game.sc, hh, hw, top, minBot, minX };
      fitCache.set(key, fit);
    }
    f.fit = fit;
    return fit;
  }
  game.fishFit = fishFit;
  const fitBot = (fit, x) => Math.max(fit.top, fit.minBot[U.clamp(Math.round(x), 0, W - 1)] - 1 - fit.hh);
  function containFish(f) {
    const fit = fishFit(f);
    if (f.x < fit.minX) f.x = fit.minX;
    f.y = U.clamp(f.y, fit.top, fitBot(fit, f.x));
    return fit;
  }
  /*
   * Відстань «до підсаку»: від якоря до риби, але по вертикалі — лише від найвищої точки,
   * куди риба фізично може піднятися (велика риба з високим тілом не може торкнутися поверхні
   * центром, тож раніше зависала на 3–4 м і підсак не з'являвся ніколи).
   */
  function fightDist(f) {
    const [ax, ay] = anchor();
    const top = f.junk ? game.L.waterY + 3 : fishFit(f).top;
    const dy = Math.max(0, f.y - Math.max(ay, top));
    return Math.hypot(f.x - ax, dy);
  }
  game.fightDist = fightDist;
  function depthY(f, x) {
    const fit = fishFit(f);
    return U.lerp(fit.top, fitBot(fit, Math.max(x, fit.minX)), U.rand(f.sp.depth[0], f.sp.depth[1]));
  }
  function spawnFish(initial, sp, opts = {}) {
    const loc = game.loc, L = game.L;
    if (!sp) {
      const luck = game.stats().luck;
      const id = U.weighted(loc.fish, (fid) => {
        const f = G.FISH[fid], r = f.r;
        return G.RARITY[r].spawn * (r >= 2 ? 1 + luck * r : 1) * (game.frenzy() && r >= 2 ? 1.4 : 1) * game.activity(f);
      });
      sp = G.FISH[id];
    }
    const w = opts.w || rollWeight(sp);
    const len = G.sprites.fishLen(sp, w);
    const spd = 6 + 6 * sp.speed;
    const f = { sp, w, L: len, x: 0, y: 0, spd, state: opts.state || 'wander', cd: 0, t: U.rand(0, 10), life: sp.boss ? 50 : U.rand(35, 70), face: 1, boss: !!sp.boss, hoverT: 0 };
    const fit = fishFit(f);
    const minX = Math.max(fit.minX, L.fishMinX + 20);
    let x;
    if (opts.x != null) x = Math.max(opts.x, fit.minX);
    else if (initial) x = U.rand(Math.min(minX, W - 10), W - 10);
    else x = U.chance(0.7) ? W + len : U.rand(Math.min(minX + 10, W - 20), W - 20);
    f.x = x;
    f.y = opts.y != null ? opts.y : depthY(f, Math.min(W - 1, x));
    f.vx = (x > W ? -1 : U.chance(0.5) ? 1 : -1) * spd * U.rand(0.7, 1.2);
    f.alpha = initial || x > W ? 1 : 0;
    containFish(f);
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
  // на голий гачок чи приманку в корчах риба не йде
  const lureLive = () => game.lure && !game.lure.bare && !game.lure.snag;

  function updateFish(f, dt) {
    const L = game.L;
    f.t += dt;
    if (f.alpha < 1) f.alpha = Math.min(1, f.alpha + dt * 0.8);
    if (f.cd > 0) f.cd -= dt;
    const lp = game.state === 'wait' && lureLive() ? lurePoint() : null;
    const bait = game.bait();
    switch (f.state) {
      case 'wander': {
        f.life -= dt;
        f.x += f.vx * dt;
        if (Math.random() < dt * 0.25) f.ty = depthY(f, U.clamp(f.x, 0, W - 1));
        f.y += (f.ty - f.y) * dt * 0.7 + Math.sin(f.t * 2.2) * 0.04;
        // до берега не підпливає ближче, ніж дозволяє глибина (навіть коли вже «йде геть»)
        if (f.x < fishFit(f).minX + 2) f.vx = Math.abs(f.vx);
        // прикормка: «своя» риба повертає до хмарки
        const cl = game.gbCloud;
        if (cl && f.life > 0 && gbMatch(f.sp, cl.kind) && Math.abs(f.x - cl.x) > 16 && Math.random() < dt * 0.8) f.vx = Math.sign(cl.x - f.x) * Math.abs(f.vx);
        if (f.life > 0) {
          if (f.x > W - f.L / 2 && f.alpha >= 1 && f.x < W + 4) f.vx = -Math.abs(f.vx);
          if (Math.random() < dt * 0.12) f.vx = -f.vx;
        } else f.vx = Math.abs(f.vx); // пора йти — пливе у відкриту воду, за край екрана
        if (f.x > W + 40 || f.x < -40) f.dead = true;
        if (lp && f.cd <= 0 && !game.biter && !G.mini.active && f.sp.baits.includes(bait.id)) {
          const d = U.dist(f.x, f.y, lp[0], lp[1]);
          const isLure = bait.type === 'lure';
          let R = 30;
          if (isLure) R *= lureMoving() ? 2.0 : 0.6;
          else R *= 1 + Math.min(game.waitT, 8) / 8;
          if (game.frenzy()) R *= 1.5;
          if (f.boss) R *= 1.2;
          const bk = game.baitK(f.sp), gk = gbK(f);
          R *= bk > 1 ? 1.3 : 1;
          if (d < R) {
            const rf = [0, 1, 0.8, 0.55, 0.45, 0.6][f.sp.r];
            const p = 0.9 * rf * (game.frenzy() ? 2 : 1) * game.activity(f.sp) * (game.boost('bite') ? 1.7 : 1) * bk * gk;
            if (Math.random() < p * dt) { f.state = 'approach'; f.apT = 0; }
          }
        }
        break;
      }
      case 'approach': {
        if (!lp || game.biter) { f.state = 'wander'; f.cd = 2; break; }
        // не дістає до наживки (мілко, корчі, надто глибоко) — не висить вічно, а пливе геть
        f.apT = (f.apT || 0) + dt;
        if (f.apT > 7) { f.state = 'wander'; f.cd = 5; f.apT = 0; break; }
        const dx = lp[0] - f.x, dy = lp[1] - f.y, d = Math.hypot(dx, dy) || 1;
        const sp = f.spd * 1.4 * (game.frenzy() ? 1.4 : 1);
        f.x += (dx / d) * sp * dt;
        f.y += (dy / d) * sp * dt;
        if (Math.abs(dx) > 0.5) f.face = dx > 0 ? 1 : -1;
        // мілко: велика риба зупиняється там, де ще поміщається, і тягнеться до наживки звідти
        const stuck = f.x <= fishFit(f).minX + 0.5 && Math.abs(f.x + f.face * f.L * 0.45 - lp[0]) < f.L * 0.6;
        if (d < 3 || (stuck && Math.abs(dy) < 4)) arrive(f);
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
            const bs = f.bs || biteStyle(f.sp);
            f.nt = bs === 'tremble' ? U.rand(0.25, 0.55) : U.rand(0.5, 1.1);
            // підйомна поклівка: поплавок трохи підскакує вгору; дрібнота — дрібно смикає
            game.lure.dip = bs === 'lift' ? -1.5 : bs === 'tremble' ? 0.8 : 0.25;
            game.lure.dipK = 1.5;
            G.audio.play('nibble');
            if (game.lure.mode === 'float') G.fx.ripple(game.lure.x, game.L.waterY, 0.6);
            if (stealBait(f, bs)) break;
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
    if (!f.junk) containFish(f);
    if (f.state === 'wander' || f.state === 'flee') f.face = f.vx >= 0 ? 1 : -1;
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
    f.bs = biteStyle(f.sp);
    f.nibbles = f.boss ? U.randi(1, 3) : f.bs === 'stab' ? 0 : f.bs === 'tremble' ? U.randi(2, 5) : U.randi(0, f.sp.r >= 3 ? 3 : 2);
    f.nt = U.rand(0.4, 1.0);
  }

  /*
   * Характер поклівки — як у справжніх риб:
   *  sink    — класика: поплавок тоне;
   *  lift    — підйом: донна риба піднімає насадку, поплавок спливає й лягає на бік (лящ, карась, линь, короп);
   *  slide   — поплавок повільно веде вбік і топить (окунь, судак, сом — хижаки на живу наживку);
   *  stab    — різко, без попередження, топить (щука, форель, швидкі риби) — підсікати миттєво;
   *  tremble — дрібне тремтіння: дрібнота смикає й об'їдає наживку (йорж, верховка, бичок).
   */
  const BITE_TXT = { sink: 'Поплавок пірнув!', lift: 'Поплавок ліг — підсікай!', slide: 'Поплавок повело вбік!', stab: 'Різко втопило!', tremble: 'Смикає й топить!' };
  function biteStyle(sp) {
    if (!sp || sp.junk) return 'sink';
    if (sp.biteStyle) return sp.biteStyle;
    if (sp._bs) return sp._bs;
    const grp = G.sprites.groupOf ? G.sprites.groupOf(sp) : null;
    const pred = sp.baits.some((b) => G.BAITS[b] && G.BAITS[b].type === 'lure');
    let bs;
    if (sp.boss) bs = 'sink';
    else if (grp === 'crust' || grp === 'turtle') bs = 'slide';
    else if (sp.w[1] <= 0.5) bs = 'tremble';
    else if (pred) bs = sp.speed >= 1.25 ? 'stab' : 'slide';
    else if (sp.depth[0] >= 0.4) bs = 'lift';
    else bs = sp.speed >= 1.3 ? 'stab' : 'sink';
    return (sp._bs = bs);
  }
  game.biteStyle = biteStyle;
  // Об'їдена наживка: дрібнота й обережна риба можуть зняти її з гачка під час «підтоплювань»
  const HARD_BAIT = ['corn', 'boili', 'perlovka'];
  function stealBait(f, bs) {
    const l = game.lure, b = game.bait();
    if (!l || b.type !== 'bait' || game.match || f.boss) return false;
    const p = ({ tremble: 0.2, lift: 0.07, sink: 0.06, slide: 0.05, stab: 0 }[bs] || 0) * (HARD_BAIT.includes(b.id) ? 0.35 : 1);
    if (Math.random() >= p) return false;
    l.bare = true;
    l.bareT = 0;
    l.dip = 0;
    useBait('eaten');
    game.biter = null;
    f.state = 'wander';
    f.cd = 6;
    return true;
  }
  function strike(f) {
    game.biter = f;
    if (G.input.down && !game.needRelease) { f.state = 'bite'; hook(f, true); return; }
    bite(f);
  }
  function bite(f) {
    game.biter = f;
    f.state = 'bite';
    const st = game.stats();
    f.bs = f.bs || biteStyle(f.sp);
    const bsK = { sink: 1, lift: 1.25, slide: 1.2, stab: 0.75, tremble: 0.9 }[f.bs] || 1;
    f.window = f.window0 = (f.junk ? 1.4 : 1.0) * st.sens * game.act().hook * (game.frenzy() ? 1.2 : 1) * (f.boss ? 0.9 : 1) * game.diff().window * (game.lure && game.lure.mode === 'float' ? bsK : 1);
    G.vib(60);
    G.audio.play('bite');
    if (game.lure) {
      game.lure.dip = 9;
      game.lure.dipK = 0;
      if (game.lure.mode === 'float') {
        G.fx.splash(game.lure.x, game.L.waterY, f.bs === 'stab' ? 8 : f.bs === 'lift' ? 2 : 5);
        if (!f.junk && SV().settings.hints) G.fx.text(BITE_TXT[f.bs] || BITE_TXT.sink, game.lure.x, game.L.waterY - 14, { c: '#ffe680', size: 1, life: 1.1, vy: -6 });
      }
    }
    G.fx.shake(1, 0.12);
  }
  function missBite(f) {
    game.biter = null;
    if (f.junk) { f.dead = true; if (game.lure) game.lure.dip = 0; return; }
    f.state = 'flee';
    f.fleeT = 2;
    f.vx = f.spd;
    f.ty = depthY(f, f.x);
    if (game.lure && game.lure.mode === 'float') { say("Риба з'їла наживку! Закидай ще."); if (game.bait().type === 'bait') useBait('eaten'); endCast(); }
    else say('Не встиг підсікти!');
  }
  function spook(f) {
    game.biter = null;
    f.state = 'flee';
    f.fleeT = 2.5;
    f.vx = f.spd;
    f.ty = depthY(f, f.x);
    if (game.lure) game.lure.dip = 0;
    say('Зарано! Чекай, поки поплавок пірне.', true);
  }
  function say(str, tut) {
    G.fx.text(str, game.L.heroX + 4, game.L.feetY - 54, { c: tut ? '#ffe680' : '#ffffff', size: 1, life: 2.2, vy: -4 });
  }

  /* ---------- закид ---------- */
  function canFish() {
    const m = game.match;
    return !m || m.phase === 'play';
  }
  function startCharge() {
    if (!canFish()) return;
    if (isIce()) { startCast(0.5); return; }
    game.state = 'charge';
    game.chargeT = 0;
  }
  game.castTarget = (p) => {
    const L = game.L, st = game.stats();
    if (isIce()) return L.holeX;
    const minX = L.anchorX + 10, maxX = W - 6;
    // вітер зносить приманку
    const rig = game.rig();
    // легку приманку вітер зносить сильніше
    const windK = U.clamp(12 / (rig.g + 4), 0.4, 2.2);
    return U.clamp(minX + p * st.cast * rig.k * (maxX - minX) + game.wx.wind * 28 * (0.4 + p) * windK, minX, maxX);
  };
  /*
   * Політ приманки: горизонтально її гальмує опір повітря (легка гальмує сильніше),
   * а вертикально — дуга, що круто падає вниз наприкінці. Те саме бачить пунктир прицілу.
   */
  game.castPath = (k, x0, y0, tx, ty, p, g) => {
    const drag = U.clamp(2.6 - Math.log(g + 1) * 0.45, 0.5, 2.4);
    const kx = (1 - Math.exp(-drag * k)) / (1 - Math.exp(-drag));
    const h = isIce() ? 4 : 20 + p * 26;
    return [U.lerp(x0, tx, kx), U.lerp(y0, ty, k) - h * 4 * kx * (1 - kx) * (1 - 0.25 * k)];
  };
  function startCast(p) {
    game.state = 'cast';
    game.castT = 0;
    const rig = game.rig(), act = game.act();
    let tx = game.castTarget(p);
    // розкид: що далі й сильніше закид, то менш точно; швидкий лад точніший
    if (!isIce()) tx = U.clamp(tx + U.rand(-1, 1) * (1.5 + 7 * p * p) * act.acc * (rig.fit === 'ok' ? 1 : 1.6), game.L.anchorX + 10, W - 6);
    // rel — мить, коли палець відпускає волосінь: доти приманка рухається разом з кінчиком
    const rel = isIce() ? 0 : 0.09;
    game.cast = { a0: game.rodA, tx, p, g: rig.g, rel, released: isIce(), x0: game.tip[0], y0: game.tip[1], dur: isIce() ? 0.3 : 0.5 + p * 0.35 + U.clamp(rig.g / 400, 0, 0.15) };
    // бланк «завантажується»: кінчик відстає від руху вперед
    if (!isIce()) game.flexV -= (1.6 + p * 2.4) * act.flex;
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
    const g = game.cast.g || 10;
    G.fx.splash(x, isIce() ? L.feetY + 2 : L.waterY, isIce() ? 4 : Math.round(U.clamp(3 + Math.sqrt(g) * 1.2, 4, 16)));
    if (!isIce()) {
      game.lineSlack = 1;
      const m = Math.round((x - L.anchorX) / 5);
      G.fx.text('Закид ' + m + ' м', x, L.waterY - 12, { c: '#cfe8ff', size: 1, life: 1.2, vy: -6 });
    }
    G.audio.play('plop');
    if (G.mini.active && G.mini.active.id === 'cast') { G.mini.onLand(x); endCast(); return; }
    spookByCast(x, game.cast.p, bait);
  }
  /*
   * Сплеск лякає рибу: що сильніший закид і важча приманка — то ширше коло, де риба тікає.
   * Найполохливіші — ті, що стоять біля поверхні. У лунці приманка опускається тихо.
   */
  function spookByCast(x, p, bait) {
    if (game.match || isIce()) return;
    const L = game.L;
    const R = 10 + 16 * p + (bait.type === 'lure' ? 6 : 0) + (game.wx.type === 'storm' || game.wx.type === 'wind' ? -6 : 0);
    let n = 0;
    for (const f of game.fishes) {
      if (f.boss || f.junk || f.state !== 'wander' || f.alpha < 1) continue;
      const shallow = 1 - U.clamp((f.y - L.waterY) / 40, 0, 1); // біля поверхні — помітніше
      const shy = (f.sp.depth[1] <= 0.6 ? 1.3 : 1) * (0.6 + 0.6 * shallow);
      if (Math.abs(f.x - x) < R * shy && Math.random() < 0.85) {
        f.state = 'flee';
        f.fleeT = U.rand(1.2, 2);
        f.vx = Math.sign(f.x - x || 1) * f.spd;
        f.ty = depthY(f, f.x);
        f.cd = 5;
        n++;
      }
    }
    if (n >= 2 && SV().settings.hints) say('Сплеск сполохав рибу — закидай м’якше');
  }
  function endCast() {
    if (game.biter) { game.biter.state = 'wander'; game.biter.cd = 3; if (game.biter.junk) game.biter.dead = true; }
    game.biter = null;
    game.lure = null;
    game.state = 'idle';
    game.idleT = 0;
  }
  game.endCast = endCast;

  /* ---------- підсічка й боротьба ---------- */
  // Стиль боротьби залежить від виду: хижаки мотають головою, донні тікають на дно
  // Акули мотають головою, крокодили роблять «смертельний оберт», черепахи й краби чіпляються за каміння,
  // восьминоги пускають чорнило, електричний вугор б'є струмом.
  const CLING = { turtle: 'ЧІПЛЯЄТЬСЯ ЗА КАМІННЯ!', ceph: 'ПРИСМОКТАВСЯ ДО КАМЕНЯ!', crust: 'ВЧЕПИВСЯ КЛЕШНЯМИ!', ray: 'ПРИСМОКТАВСЯ ДО ДНА!' };
  function fightStyle(sp) {
    if (sp.junk) return { shaker: 0, diver: 0 };
    const lure = sp.baits.some((b) => G.BAITS[b] && G.BAITS[b].type === 'lure');
    const st = { shaker: lure ? 0.7 : 0.2, diver: sp.depth[0] >= 0.5 ? 0.8 : 0.15 };
    const grp = G.sprites.groupOf ? G.sprites.groupOf(sp) : null;
    if (grp === 'shark') { st.shaker = 0.9; st.diver = 0.3; }
    else if (grp === 'croc') { st.shaker = 0.25; st.diver = 0.35; st.roll = 0.9; }
    else if (grp === 'amphib') { st.diver = 0.9; st.cling = 'ЗАЛІЗЛА ПІД КОРЧ!'; }
    else if (grp === 'turtle' || grp === 'crust' || grp === 'ceph' || (grp === 'ray' && !sp.shape.manta)) { st.diver = 0.95; st.shaker = 0.15; st.cling = CLING[grp]; }
    if (grp === 'ceph') st.ink = true;
    if (sp.zap) { st.zap = true; st.shaker = Math.max(st.shaker, 0.6); }
    return st;
  }
  function call(text, c, t) { if (game.F) game.F.call = { text, c: c || '#ffffff', t: t || 1.3 }; }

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
    f.style = fightStyle(f.sp);
    f.size = f.junk ? 0.5 : 0.65 + 0.5 * U.clamp((f.w - f.sp.w[0]) / (f.sp.w[1] - f.sp.w[0] + 1e-6), 0, 1);
    const lp = lurePoint();
    if (lp) { f.x = lp[0]; f.y = lp[1]; }
    // якість підсічки: швидка реакція — гачок сидить міцно; запізнився — ледве зачепився за губу
    let hookH = 1, hsText = auto ? 'ХАП!' : 'ПІДСІЧКА!', hsCol = '#ffd23f';
    if (!auto && !f.junk && f.window0 > 0) {
      const late = 1 - U.clamp(f.window / f.window0, 0, 1);
      if (late < 0.5) { hsText = 'ЧІТКА ПІДСІЧКА!'; hsCol = '#63d471'; }
      else if (late > 0.8) { hookH = 0.6; hsText = 'ПІЗНЯ ПІДСІЧКА'; hsCol = '#ffa35a'; }
      else hookH = 0.85;
    }
    // стан боротьби: стрілка натягу з інерцією, міцність волосіні, надійність гачка
    game.F = { T: 0.35, Tv: 0, line: 1, hookH, snag: null, net: null, netCD: 1, call: null, tired: false, misses: 0, warnT: 0, slip: false, slipT: 0, gulp: 0 };
    game.tension = 0.35;
    game.fightT = 0;
    game.lure = null;
    G.audio.play('hook');
    G.vib([40, 40, 80]);
    G.fx.shake(f.boss ? 3 : 1.5, 0.25);
    G.fx.text(hsText, game.L.heroX + 12, game.L.feetY - 54, { c: hsCol, size: 2 });
    if (hookH < 0.7) call('ГАЧОК ЛЕДВЕ ТРИМАЄТЬСЯ — НЕ ДАВАЙ СЛАБИНИ', '#ffa35a', 1.8);
    SV().tut.bite++;
    f.bait = SV().bait;
    if (!f.junk && game.bait().type === 'bait') useBait('eaten');
    if (game.overload(f) > 1.4) call('ЗАВАЖКА ДЛЯ ЦІЄЇ ВУДКИ!', '#ff6a5a', 2);
    for (const o of game.fishes) if (U.dist(o.x, o.y, f.x, f.y) < 40 && o.state !== 'wander') { o.state = 'flee'; o.fleeT = 2; o.vx = o.spd; o.ty = o.y; }
  }

  game.hookFish = hook; // для тестів і туторіалів

  function nextMode(f) {
    const [ax, ay] = anchor();
    if (f.junk) { f.mode = 'rest'; f.modeT = 1; return; }
    if (f.mode !== 'rest') {
      f.mode = 'rest';
      f.modeT = U.rand(0.7, 1.5) * (1.4 - f.St * 0.5);
      return;
    }
    const st = f.style;
    const opts = { run: 1, shake: f.St > 0.2 ? st.shaker : 0, dive: f.St > 0.25 ? st.diver : 0, jump: f.sp.jumper && !isIce() && f.St > 0.25 ? (f.boss ? 0.55 : 0.45) : 0, roll: st.roll && f.St > 0.2 ? st.roll : 0 };
    const m = U.weighted(Object.keys(opts), (k) => opts[k]);
    f.mode = m;
    f.theta = Math.atan2(f.y - ay, f.x - ax) + U.rand(-0.9, 0.9);
    if (m === 'jump') {
      f.jump = { phase: 'rise', t: 0 };
      f.modeT = 5;
      call('СТРИБОК! ВІДПУСТИ', '#ff6a5a', 1.1);
    } else if (m === 'roll') {
      f.modeT = U.rand(1.2, 2.0);
      call('СМЕРТЕЛЬНИЙ ОБЕРТ! ТРИМАЙ НАТЯГ', '#ff6a5a', 1.4);
      G.fx.shake(2, 0.4); G.vib([60, 40, 60, 40, 60]);
      G.fx.splash(f.x, game.L.waterY, 6);
    } else if (m === 'shake') {
      f.modeT = U.rand(0.9, 1.6);
      if (st.zap) { call('ЕЛЕКТРИЧНИЙ РОЗРЯД!', '#ffe14d', 1.3); G.fx.flash = Math.max(G.fx.flash || 0, 0.5); G.vib([30, 30, 30, 30, 30]); for (let i = 0; i < 8; i++) G.fx.sparkle(f.x + U.rand(-10, 10), f.y + U.rand(-6, 6), '#fff6a0'); }
      else call(G.sprites.groupOf && G.sprites.groupOf(f.sp) === 'shark' ? 'АКУЛА МОТАЄ ГОЛОВОЮ!' : 'МОТАЄ ГОЛОВОЮ — ТРИМАЙ РІВНО', '#ffd23f');
    } else if (m === 'dive') {
      f.modeT = U.rand(1.4, 2.4);
      f.theta = Math.PI / 2 + U.rand(-0.5, 0.5) * (f.x > ax ? 1 : -1);
      call('ТІКАЄ НА ДНО!', '#9ae6ff');
    } else {
      f.modeT = U.rand(0.8, 2.0) * (0.5 + 0.5 * f.St);
      f.runK = U.rand(0.85, 1.3);
      if (st.ink && f.St > 0.2 && U.chance(0.6)) { G.fx.ink(f.x, f.y, 22); call('ЧОРНИЛЬНА ХМАРА!', '#c8a0ff', 1); f.runK *= 1.15; }
      else if (f.runK > 1.12 || f.boss) call('РИВОК!', '#ff8a7a', 0.9);
      if (f.boss) G.fx.shake(1.5, 0.3);
    }
  }

  function updateFight(dt) {
    const f = game.hooked, sp = f.sp, st = game.stats(), L = game.L, Fs = game.F;
    const [ax, ay] = anchor();
    game.fightT += dt;
    f.t = (f.t || 0) + dt;
    if (Fs.call) Fs.call.t -= dt;
    if (Fs.net) return updateNet(dt);
    const hold = G.input.down;
    if (!Fs.snag) { f.modeT -= dt; if (f.modeT <= 0) nextMode(f); }
    const tired = 0.3 + 0.7 * f.St;
    const stormK = game.wx.type === 'storm' ? 1 + 0.12 * game.wx.k : 1;
    let pull;
    if (f.junk) pull = 0.25;
    else if (f.mode === 'run') pull = sp.str * f.size * f.runK * tired * stormK * game.diff().pull;
    else if (f.mode === 'shake') pull = sp.str * f.size * 0.55 * tired;
    else if (f.mode === 'dive') pull = sp.str * f.size * 0.8 * tired;
    else if (f.mode === 'jump') pull = sp.str * f.size * 0.5;
    else if (f.mode === 'roll') pull = sp.str * f.size * 0.85 * tired;
    else pull = sp.str * f.size * 0.2 * tired;
    if (Fs.snag) pull = Math.max(pull, sp.str * 0.7);
    // вудка не розрахована на таку вагу — риба тягне сильніше
    const over = game.overload(f);
    if (over > 1) pull *= Math.min(4, 1 + (over - 1) * 0.7);
    const ratio = pull / st.power;
    const airborne = f.mode === 'jump' && f.jump.phase === 'air';
    // куди «хоче» стрілка
    let target = hold ? 0.2 + 0.6 * ratio : 0.04 + 0.14 * ratio;
    // фрикціон котушки: коли риба тягне сильніше за налаштування, шпуля прокручується —
    // натяг не росте, але риба забирає волосінь і втомлюється повільніше
    const dragT = game.drag().T;
    const slip = hold && !f.junk && !Fs.snag && target > dragT;
    if (slip) target = dragT + Math.min(0.05, (target - dragT) * 0.1);
    if (slip !== Fs.slip) { Fs.slip = slip; if (slip && Fs.slipT <= 0) call('ФРИКЦІОН ТРІЩИТЬ — РИБА БЕРЕ ВОЛОСІНЬ', '#9ae6ff', 1); }
    if (slip) {
      Fs.slipT += dt;
      game.reelTick -= dt;
      if (game.reelTick <= 0) { G.audio.play('drag'); game.reelTick = 0.05; }
    } else Fs.slipT = Math.max(0, Fs.slipT - dt);
    // лад вудки: повільний бланк гасить ривки, швидкий передає їх у руки
    const shock = game.act().shock;
    if (f.mode === 'shake') target += (hold ? 0.17 : 0.08) * Math.sin(f.t * 24) * shock;
    if (f.mode === 'roll') target += (hold ? 0.14 : 0.1) * Math.sin(f.t * 14) * shock;
    if (airborne && hold) target += 0.8 * shock;
    // стрілка з інерцією (пружина з демпфером)
    Fs.Tv += ((target - Fs.T) * 60 - Fs.Tv * 10) * dt;
    Fs.T = U.clamp(Fs.T + Fs.Tv * dt, 0, 1.3);
    // прокручена шпуля «з'їдає» ривок: натяг не перескакує поріг фрикціону (окрім мотання головою, оберту й стрибка)
    if (slip && f.mode !== 'shake' && f.mode !== 'roll' && !airborne && Fs.T > dragT + 0.05) { Fs.T = dragT + 0.05; Fs.Tv = Math.min(Fs.Tv, 0); }
    const T = (game.tension = Fs.T);
    const zone = G.tensionZone(T);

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
        }
      } else {
        j.t += dt;
        const k = Math.min(1, j.t / j.dur);
        f.x = j.x0 + j.dx * k;
        f.y = j.y0 - 4 * j.h * k * (1 - k);
        if (k >= 1) { f.y = L.waterY + 3; G.fx.splash(f.x, L.waterY, 14); G.audio.play('splash'); f.mode = 'rest'; f.modeT = U.rand(0.6, 1.2); }
      }
    } else if (!Fs.snag) {
      let vx = 0, vy = 0;
      if (f.mode === 'run') { vx = Math.cos(f.theta) * pull * 15; vy = Math.sin(f.theta) * pull * 15; }
      else if (f.mode === 'dive') { vx = Math.cos(f.theta) * pull * 6; vy = pull * 14; }
      else if (f.mode === 'shake') { vx = Math.sin(f.t * 20) * 6; vy = Math.cos(f.t * 17) * 3; }
      else if (f.mode === 'roll') { vx = Math.sin(f.t * 7) * 3; vy = Math.cos(f.t * 9) * 2; if (Math.random() < dt * 10) G.fx.bubble(f.x + U.rand(-6, 6), f.y - 3); if (f.y < game.L.waterY + 8 && Math.random() < dt * 6) G.fx.splash(f.x, game.L.waterY, 3); }
      else { vx = Math.cos(f.t * 1.3) * 3; vy = Math.sin(f.t * 1.7) * 2; }
      if (hold && slip) {
        // шпуля прокручується: котушка не підмотує, риба йде, хоч і повільніше
        vx *= 0.8; vy *= 0.8;
      } else if (hold) {
        vx *= 0.3; vy *= 0.3;
        const zk = zone === 'slack' ? 0.6 : zone === 'good' ? 1 : 1.15;
        const rs = st.reel * zk * game.drag().reelK * (1 - U.clamp(ratio * 0.45, 0, 0.75)) * (f.junk ? 0.6 : 1);
        vx -= (dx / D) * rs;
        vy -= (dy / D) * rs;
      }
      // втомлена риба спливає до поверхні й «ковтає повітря» — ознака, що пора вести до підсаку
      if (Fs.tired && f.mode === 'rest' && !f.junk) {
        vy -= 11;
        const fit = fishFit(f);
        if (f.y <= fit.top + 2) {
          Fs.gulp -= dt;
          if (Fs.gulp <= 0) {
            Fs.gulp = U.rand(0.9, 1.6);
            G.fx.ripple(f.x + f.face * f.L * 0.4, L.waterY, 1);
            G.fx.bubble(f.x + f.face * f.L * 0.45, L.waterY + 1);
            if (!Fs.gulped) { Fs.gulped = true; call('КОВТНУЛА ПОВІТРЯ — ВЕДИ ДО ПІДСАКУ!', '#63d471', 1.6); }
          }
        }
      }
      f.x += vx * dt;
      f.y += vy * dt;
      if (Math.abs(vx) > 1) f.face = vx > 0 ? 1 : -1;
      if (!f.junk) containFish(f);
      else f.y = U.clamp(f.y, L.waterY + 3, Math.max(L.waterY + 3, bottomAt(f.x) - 2));
      f.x = U.clamp(f.x, L.fishMinX, W - 2);
    }
    if (hold && !slip) {
      game.crank += dt * 14;
      game.reelTick -= dt;
      if (game.reelTick <= 0) { G.audio.play('reel'); game.reelTick = 0.07; }
    } else if (slip) game.crank -= dt * 9;
    // виснаження риби: найшвидше в «доброму» і «сильному» натягу (на прокрученому фрикціоні — повільніше)
    const drain = { slack: -0.015, good: 0.1, strong: 0.14, danger: 0.17 }[zone] * (slip ? 0.7 : 1);
    f.St = U.clamp(f.St - (drain * dt) / (sp.end || 1), 0.04, 1);
    if (f.St < 0.2 && !Fs.tired && !f.junk) { Fs.tired = true; call('ВТОМИЛАСЬ! ПІДТЯГУЙ', '#63d471'); }
    if (Math.random() < dt * 4) G.fx.bubble(f.x, f.y - 2);
    // волосінь зношується в червоній зоні
    const lineK = 1 + 0.15 * (fair() ? 1 : SV().upgrades.line);
    // удвічі важча за межу вудки — снасть тріщить навіть без ривків
    if (over > 2) { Fs.line -= dt * 0.1 * (over - 2) / lineK; if (Fs.line <= 0) return lose('break'); }
    if (T > 0.82) {
      Fs.line -= (dt * (0.55 + (T - 0.82) * 3) * game.diff().wear) / lineK;
      Fs.warnT -= dt;
      if (Fs.warnT <= 0) { G.audio.play('warn'); Fs.warnT = 0.18; }
      if (Fs.line <= 0) return lose('break');
    } else Fs.line = Math.min(1, Fs.line + dt * 0.1);
    // гачок тримається гірше, коли волосінь провисла
    if (zone === 'slack' && !airborne) {
      Fs.hookH -= (dt * (f.mode === 'shake' || f.mode === 'roll' ? 0.85 : f.mode === 'rest' ? 0.28 : 0.18) * game.diff().hook) / ((sp.slack || 3.2) / 3.2);
      if (Fs.hookH <= 0) return lose('slack');
    } else Fs.hookH = Math.min(1, Fs.hookH + dt * 0.3);
    // риба заплуталась у траві на дні
    if (!Fs.snag && f.mode === 'dive' && bottomAt(f.x) - f.y < 5 + (f.style.cling ? 4 : 0) && Math.random() < dt * (f.style.cling ? 3 : 1.6)) {
      Fs.snag = { p: 0, t: 0, text: f.style.cling || null };
      if (f.style.cling) call(f.style.cling, '#ffd23f', 1.4);
      G.audio.play('warn');
    }
    if (Fs.snag) {
      const sn = Fs.snag;
      sn.t += dt;
      if (hold && T > 0.45) sn.p += dt * 0.7; else sn.p = Math.max(0, sn.p - dt * 0.25);
      if (sn.p >= 1) { Fs.snag = null; f.y -= 8; f.mode = 'rest'; f.modeT = 1; call('ВИРВАВ!', '#63d471', 1); G.fx.bubble(f.x, f.y); }
      else if (sn.t > 4.5) return lose('snag');
    }
    if (D > st.line) return lose('line');
    Fs.netCD -= dt;
    // підсак: риба біля берега (велика — там, де ще поміщається на мілині)
    const nearShore = fightDist(f) < 16 || (!f.junk && f.x <= fishFit(f).minX + 6 && f.y <= fishFit(f).top + 8);
    if (nearShore && f.mode !== 'jump' && !Fs.snag && Fs.netCD <= 0) startNet(f);
    SV().tut.fight += dt;
  }

  // Підсак: останній момент — треба вчасно підвести сачок
  function startNet(f) {
    const Fs = game.F;
    if (f.junk) return land(false);
    Fs.net = {
      pos: 0, dir: 1, t: 0, ready: !G.input.down,
      speed: 0.7 + f.sp.str * 0.08 + f.St * 0.5,
      c: U.rand(0.35, 0.65),
      w: U.clamp((0.22 + 0.26 * (1 - f.St) - (f.boss ? 0.04 : 0)) * game.diff().net, 0.12, 0.6)
    };
    G.audio.play('bite');
  }
  function updateNet(dt) {
    const f = game.hooked, Fs = game.F, n = Fs.net, L = game.L;
    const [ax] = anchor();
    n.t += dt;
    // риба б'ється біля поверхні (але не на суші)
    const fit = f.junk ? null : fishFit(f);
    f.x += (Math.max(ax + 9, fit ? fit.minX : 0) - f.x) * dt * 4;
    f.y += ((fit ? fit.top : L.waterY + 3) - f.y) * dt * 4;
    f.face = Math.sin(f.t * 9) > 0 ? 1 : -1;
    Fs.T = game.tension = 0.45 + Math.sin(f.t * 13) * 0.06;
    if (Math.random() < dt * 5) G.fx.splash(f.x, L.waterY, 2);
    if (!n.ready) { if (!G.input.down) n.ready = true; return; }
    n.pos += n.dir * n.speed * dt;
    if (n.pos > 1) { n.pos = 1; n.dir = -1; }
    if (n.pos < 0) { n.pos = 0; n.dir = 1; }
    if (G.input.pressed) {
      const off = Math.abs(n.pos - n.c);
      if (off <= n.w / 2) { Fs.net = null; return land(off <= n.w * 0.15); }
      return netMiss();
    }
    if (n.t > 7) netMiss();
  }
  function netMiss() {
    const f = game.hooked, Fs = game.F;
    Fs.net = null;
    Fs.misses++;
    Fs.netCD = 1.5;
    f.St = Math.min(1, f.St + 0.18);
    f.mode = 'run';
    f.modeT = 1.2;
    f.runK = 1.2;
    f.theta = U.rand(-0.4, 0.6);
    f.x += 14;
    Fs.hookH -= 0.22;
    G.fx.splash(f.x, game.L.waterY, 10);
    G.audio.play('splash');
    if (Fs.misses >= 3) return lose('net');
    call('МИМО! ЩЕ ' + (3 - Fs.misses) + ' СПРОБ' + (3 - Fs.misses === 1 ? 'А' : 'И'), '#ff8a7a', 1.4);
    if (Fs.hookH <= 0) lose('slack');
  }

  function lose(why) {
    const f = game.hooked;
    game.hooked = null;
    game.F = null;
    game.state = 'idle';
    game.idleT = 0;
    if (game.streak >= 3) G.fx.text('Серію перервано', game.L.heroX, game.L.feetY - 64, { c: '#ff8a7a', size: 1 });
    game.streak = 0;
    const msgs = { break: 'Волосінь порвалась!', slack: 'Риба зірвалась з гачка!', line: 'Риба забрала всю волосінь!', snag: f && f.style && f.style.cling ? 'Не відірвати — сховалась під каміння!' : 'Риба заплуталась у траві!', net: 'Риба вислизнула з підсаку!' };
    const tips = { break: 'Червона зона рве волосінь — відпускай вчасно', slack: 'Слабкий натяг — гачок вилітає. Тримай стрілку в зеленому', line: 'Підтягуй рибу, коли вона відпочиває', snag: 'Коли риба тікає на дно — тримай натяг!', net: 'Тисни, коли біла риска в зеленому' };
    let tip = tips[why];
    const over = f && !f.junk ? f.w / game.rod().maxKg : 0;
    if (over > 1.3 && (why === 'break' || why === 'line')) {
      const need = game.rodFor(f.w);
      tip = 'Риба ~' + U.fmtW(f.w) + ', а вудка тримає до ' + game.rod().maxKg + ' кг' + (need ? '. Потрібна вудка: ' + need.name : '');
    }
    if (game.bait().type === 'lure' && (why === 'break' || why === 'snag' || why === 'line')) useBait('lost');
    G.fx.banner(msgs[why], { sub: tip, c: '#ff8a7a', life: 3 });
    G.audio.play(why === 'break' ? 'snap' : 'lose');
    G.vib(200);
    G.fx.shake(2, 0.3);
    if (f && !f.junk) { f.state = 'flee'; f.fleeT = 3; f.vx = f.spd; f.ty = f.y; f.life = 10; game.fishes.push(f); }
  }

  function land(perfect) {
    const f = game.hooked;
    game.hooked = null;
    game.F = null;
    game.state = 'land';
    game.show = { t: 0, f, x0: f.x, y0: f.y, perfect: !!perfect };
    if (perfect) G.fx.text('ЧИСТО! +10%', game.L.heroX + 10, game.L.feetY - 58, { c: '#63d471', size: 1 });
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
        const nl = G.config.notes || [];
        rec.letter = nl.length ? nl[s.noteIdx % nl.length] : 'Порада: тримай натяг у зеленій зоні.';
        s.noteIdx++;
        s.stats.bottles++;
      }
      if (j.id === 'chest') { rec.value = U.randi(60, 140) + s.level * 20; rec.note = 'Скарб: +' + rec.value + ' монет!'; }
      if (j.id === 'lostcase') { const c = Math.random() < 0.8 ? 'wood' : 'silver'; rec.caseWon = c; rec.note = 'Усередині — ' + G.CASES[c].name + '!'; }
      return rec;
    }
    const sp = f.sp, w = f.w;
    const frac = U.clamp((w - sp.w[0]) / (sp.w[1] - sp.w[0] + 1e-6), 0, 1);
    const prev = s.album[sp.id];
    game.streak++;
    const streakK = 1 + Math.min(game.streak - 1, 10) * 0.05;
    rec = {
      junk: false, sp, w, cm: G.sprites.fishCm(sp, w),
      value: Math.round(sp.price * (0.6 + 0.8 * frac) * (game.frenzy() ? 2 : 1) * (game.boost('coins') ? 2 : 1) * streakK * (game.show && game.show.perfect ? 1.1 : 1)),
      xp: Math.round(sp.xp * (0.8 + 0.6 * frac)),
      isNew: !prev, isRecord: !!prev && w > prev.best, streak: game.streak,
      fav: !game.match && f.bait && sp.fav.includes(f.bait), protect: !!sp.protect
    };
    if (rec.fav) s.stats.favCatch++;
    if (w >= 100) s.stats.giants++;
    // охоронювані види не продаються: за відпущену рибу — премія від екологів
    if (rec.protect) rec.value = Math.round(sp.price * (0.4 + 0.3 * frac) * streakK);
    s.album[sp.id] = { n: (prev ? prev.n : 0) + 1, best: Math.max(prev ? prev.best : 0, w), cm: Math.max(prev ? prev.cm : 0, rec.cm) };
    s.stats.caught++;
    s.stats.maxW = Math.max(s.stats.maxW, w);
    s.stats.bestStreak = Math.max(s.stats.bestStreak, game.streak);
    if (game.phase() === 'night') s.stats.night++;
    if (game.wx.type === 'storm' && game.wx.k > 0.5) s.stats.storm++;
    if (sp.boss && !sp.golden) s.stats.bosses++;
    if (sp.golden) s.stats.golden++;
    if (game.frenzy()) { game.ev.frenzyCount++; s.stats.frenzyBest = Math.max(s.stats.frenzyBest, game.ev.frenzyCount); }
    // кейс-сюрприз
    if (!game.match) {
      let c = null;
      if (sp.golden) c = 'gold';
      else if (sp.boss) c = 'silver';
      else if (Math.random() < 0.03 + 0.02 * sp.r) c = sp.r >= 3 && Math.random() < 0.3 ? 'silver' : 'wood';
      if (c) rec.caseWon = c;
    }
    progressContracts(rec);
    G.save.write();
    return rec;
  }

  game.resolveTrophy = (rec, choice) => {
    const s = SV(), L = game.L;
    if (rec.junk) {
      if (rec.value) addCoins(rec.value);
      addXp(rec.xp);
    } else if (choice === 'release' || rec.protect) {
      addXp(rec.xp * 2);
      addCoins(rec.protect ? rec.value : Math.round(rec.value * 0.25));
      s.stats.released++;
      if (rec.protect) { s.stats.protected++; G.fx.text('Премія за охорону природи', L.heroX, L.feetY - 70, { c: '#63d471', size: 1, life: 2.4 }); }
      progressContracts(rec, 'release');
      G.fx.hearts(L.anchorX, L.waterY - 4, 10);
      G.fx.splash(L.anchorX + 6, L.waterY, 8);
      G.audio.play('heart');
    } else {
      addCoins(rec.value);
      addXp(rec.xp);
      s.stats.sold++;
    }
    if (rec.caseWon) giveCase(rec.caseWon);
    checkAch();
    G.save.write();
    G.ui.updateHud();
    game.state = 'idle';
    game.idleT = 0;
    game.show = null;
    game.paused = false;
    if (!rec.junk && rec.sp.golden) setTimeout(() => G.ui.showLegend(), 300);
  };

  // У змаганні — без фото: швидко продаємо, щоб не гаяти час
  function quickResolve(rec) {
    const L = game.L;
    G.fx.text((rec.junk ? rec.sp.name : rec.sp.name + ' · ' + U.fmtW(rec.w)), L.heroX + 6, L.feetY - 60, { c: rec.junk ? '#cfd8e0' : G.RARITY[rec.sp.r].color, size: 1, life: 1.8 });
    if (!rec.junk && G.net) G.net.onCatch(rec);
    game.state = 'idle';
    game.idleT = 0;
    game.show = null;
  }

  /* ---------- прогрес ---------- */
  function addCoins(n) {
    if (!n) return;
    SV().coins += n;
    G.fx.text('+' + n, game.L.heroX, game.L.feetY - 50, { c: '#ffd23f', size: 2 });
    G.audio.play('coin');
    G.ui.updateHud(true);
  }
  game.addCoins = addCoins;
  function addXp(n) {
    const s = SV();
    s.xp += n;
    G.fx.text('+' + n + ' XP', game.L.heroX + 24, game.L.feetY - 42, { c: '#9ae6ff', size: 1 });
    const nl = G.levelFromXp(s.xp);
    if (nl > s.level) {
      for (let l = s.level + 1; l <= nl; l++) giveCase(l % 3 === 0 ? 'silver' : 'wood', true);
      s.level = nl;
      G.audio.play('level');
      G.fx.banner('Новий рівень: ' + nl + '!', { sub: unlockText(nl), c: '#63d471', life: 3 });
      G.fx.confetti(game.L.heroX, game.L.feetY - 30, 50);
    }
    G.ui.updateHud();
  }
  function unlockText(l) {
    const items = [];
    for (const id of G.ROD_LIST) if (G.RODS[id].lvl === l) items.push(G.RODS[id].name);
    for (const id of G.BAIT_LIST) if (G.BAITS[id].lvl === l) items.push(G.BAITS[id].name);
    for (const id of G.LOC_LIST) if (G.LOCS[id].lvl === l) items.push('«' + G.LOCS[id].name + '»');
    return (items.length ? 'Відкрито: ' + items.join(', ') + ' · ' : '') + 'Нагорода: кейс';
  }
  function giveCase(type, silent) {
    SV().cases[type]++;
    if (!silent) G.ui.toast('Отримано кейс!', G.CASES[type].name, G.CASES[type].icon);
    G.audio.play('caseOpen');
    G.ui.updateHud();
  }
  game.giveCase = giveCase;
  function checkAch() {
    const s = SV();
    for (const a of G.ACH) {
      if (s.ach[a.id] || !a.check(s)) continue;
      s.ach[a.id] = Date.now();
      s.coins += a.reward;
      if (a.case) s.cases[a.case]++;
      G.ui.toast('Досягнення: ' + a.name, '+' + a.reward + ' монет' + (a.case ? ' і ' + G.CASES[a.case].name.toLowerCase() : ''), 'trophy');
      G.audio.play('ach');
    }
    G.ui.updateHud();
  }
  game.checkAch = checkAch;

  /* ---------- замовлення ---------- */
  function genContract() {
    const s = SV();
    const r = Math.random;
    const loc = G.LOCS[U.pick(s.locs)];
    const pool = loc.fish.filter((id) => G.FISH[id].r <= 2 || (G.FISH[id].r === 3 && r() < 0.3));
    const type = U.pick(['species', 'species', 'loc', 'weight', 'night', 'weather', 'release']);
    const id = Math.random().toString(36).slice(2, 8);
    if (type === 'species' && pool.length) {
      const sp = G.FISH[U.pick(pool)];
      const need = sp.r === 1 ? U.randi(3, 5) : sp.r === 2 ? U.randi(2, 3) : 1;
      return { id, type, target: sp.id, need, have: 0, text: 'Впіймай ' + need + ' × ' + sp.name + ' («' + loc.name + '»)', reward: { coins: 35 * need * sp.r + 30, case: sp.r >= 2 ? 'wood' : null } };
    }
    if (type === 'weight') {
      const sp = G.FISH[U.pick(pool.length ? pool : loc.fish)];
      const X = Math.max(0.2, Math.round((sp.w[0] + (sp.w[1] - sp.w[0]) * 0.4) * 2) / 2);
      return { id, type, target: X, need: 1, have: 0, text: 'Впіймай рибу важчу за ' + U.fmtW(X), reward: { coins: Math.min(600, 100 + Math.round(X * 25)), case: 'wood' } };
    }
    if (type === 'night') { const need = U.randi(2, 4); return { id, type, need, have: 0, text: 'Впіймай ' + need + ' риби вночі', reward: { coins: 60 * need, case: 'wood' } }; }
    if (type === 'weather') {
      const wx = U.pick(['rain', 'cloudy', 'wind', 'fog']);
      const need = U.randi(2, 3);
      return { id, type, target: wx, need, have: 0, text: 'Впіймай ' + need + ' риби, коли ' + { rain: 'йде дощ', cloudy: 'хмарно', wind: 'дме вітер', fog: 'туман' }[wx], reward: { coins: 70 * need, case: 'wood' } };
    }
    if (type === 'release') { const need = 3; return { id, type, need, have: 0, text: 'Відпусти ' + need + ' риби назад у воду', reward: { coins: 150, case: null } }; }
    const need = U.randi(4, 7);
    return { id, type: 'loc', target: loc.id, need, have: 0, text: 'Впіймай ' + need + ' риб у «' + loc.name + '»', reward: { coins: 25 * need, case: null } };
  }
  function ensureContracts() {
    const s = SV();
    while (s.contracts.length < 3) s.contracts.push(genContract());
  }
  game.ensureContracts = ensureContracts;
  function progressContracts(rec, kind) {
    if (game.match) return;
    const s = SV();
    for (const c of s.contracts) {
      if (c.have >= c.need) continue;
      let ok = false;
      if (kind === 'release') ok = c.type === 'release';
      else if (!rec.junk) {
        if (c.type === 'species') ok = rec.sp.id === c.target;
        else if (c.type === 'loc') ok = game.loc.id === c.target;
        else if (c.type === 'weight') ok = rec.w >= c.target;
        else if (c.type === 'night') ok = game.phase() === 'night';
        else if (c.type === 'weather') ok = game.wx.type === c.target && game.wx.k > 0.4;
      }
      if (ok) {
        c.have++;
        if (c.have >= c.need) { G.ui.toast('Замовлення виконано!', c.text, 'list'); G.audio.play('ach'); }
      }
    }
  }
  game.claimContract = (id) => {
    const s = SV();
    const i = s.contracts.findIndex((c) => c.id === id);
    if (i < 0) return;
    const c = s.contracts[i];
    if (c.have < c.need) return;
    s.contracts.splice(i, 1);
    s.coins += c.reward.coins;
    if (c.reward.case) s.cases[c.reward.case]++;
    s.stats.contracts++;
    ensureContracts();
    checkAch();
    G.audio.play('buy');
    G.save.write();
  };
  game.skipContract = (id) => {
    const s = SV();
    const i = s.contracts.findIndex((c) => c.id === id);
    if (i < 0 || s.coins < 30) return false;
    s.coins -= 30;
    s.contracts.splice(i, 1, genContract());
    G.save.write();
    return true;
  };

  /* ---------- прикормка ---------- */
  // Солодка — для мирної риби (рослинні й природні наживки), чам — для морських хижаків
  const SEA_THEMES = ['sea', 'fjord', 'ocean', 'lagoon', 'galapagos', 'cape'];
  function gbMatch(sp, kind) {
    const cats = G.GROUNDBAIT[kind].for;
    return sp.fav.concat(sp.baits.slice(0, 2)).some((b) => G.BAITS[b] && cats.includes(G.BAITS[b].cat));
  }
  function gbK(f) {
    const cl = game.gbCloud;
    if (!cl || cl.land > 0 || !gbMatch(f.sp, cl.kind)) return 1;
    return Math.abs(f.x - cl.x) < 60 ? 1.8 : 1.15;
  }
  game.gbKind = () => {
    const s = SV(), sea = SEA_THEMES.includes(game.loc.theme);
    const pref = sea ? 'chum' : 'sweet', alt = sea ? 'sweet' : 'chum';
    return s.gb[pref] > 0 ? pref : s.gb[alt] > 0 ? alt : null;
  };
  game.throwGb = () => {
    const s = SV(), kind = game.gbKind();
    if (!kind || game.match || game.gbBall || !(game.state === 'idle' || game.state === 'wait')) return false;
    s.gb[kind]--;
    s.stats.groundbait++;
    const L = game.L;
    const x = game.lure ? game.lure.x : isIce() ? L.holeX : game.castTarget(0.55);
    game.gbBall = { x0: L.heroX + 6, y0: L.feetY - 30, x, t: 0, dur: isIce() ? 0.35 : 0.7, kind };
    G.audio.play('swish');
    G.save.write();
    G.ui.updateHud();
    return true;
  };
  function updateGb(dt) {
    const b = game.gbBall, L = game.L;
    if (b) {
      b.t += dt;
      if (b.t >= b.dur) {
        game.gbBall = null;
        G.fx.splash(b.x, isIce() ? L.feetY + 2 : L.waterY, 7);
        G.audio.play('plop');
        game.gbCloud = { x: b.x, t: 60, kind: b.kind, land: 0, parts: [] };
        G.fx.text(G.GROUNDBAIT[b.kind].name + ': риба збирається!', L.heroX + 10, L.feetY - 62, { c: '#ffd86a', size: 1, life: 2.2 });
        game.checkAch();
        for (let i = 0; i < 3; i++) {
          const pool = game.loc.fish.filter((id) => gbMatch(G.FISH[id], b.kind));
          if (pool.length) spawnFish(false, G.FISH[U.pick(pool)]);
        }
      }
    }
    const c = game.gbCloud;
    if (c) {
      c.t -= dt;
      if (Math.random() < dt * 14 && c.t > 3) c.parts.push({ x: c.x + U.rand(-8, 8), y: L.waterY + 2, vy: U.rand(4, 10), vx: U.rand(-2, 2) + game.wx.wind * 2, life: U.rand(3, 6) });
      for (let i = c.parts.length - 1; i >= 0; i--) {
        const p = c.parts[i];
        p.life -= dt; p.y += p.vy * dt; p.x += p.vx * dt;
        if (p.life <= 0 || p.y > bottomAt(p.x) - 1) c.parts.splice(i, 1);
      }
      if (c.t <= 0) game.gbCloud = null;
    }
  }
  game.drawGb = (g) => {
    const c = game.gbCloud;
    if (c) {
      g.globalAlpha = Math.min(1, c.t / 4) * 0.85;
      for (const p of c.parts) { g.fillStyle = c.kind === 'chum' ? '#c87a6a' : '#c8a060'; g.fillRect(Math.round(p.x), Math.round(p.y), 1, 1); }
      g.globalAlpha = 1;
    }
  };
  game.drawGbBall = (g) => {
    const b = game.gbBall;
    if (!b) return;
    const k = Math.min(1, b.t / b.dur), L = game.L;
    const x = U.lerp(b.x0, b.x, k), y = U.lerp(b.y0, isIce() ? L.feetY : L.waterY, k) - Math.sin(k * Math.PI) * (isIce() ? 6 : 26);
    g.fillStyle = b.kind === 'chum' ? '#a85a4a' : '#b8903a';
    g.fillRect(Math.round(x) - 1, Math.round(y) - 1, 3, 3);
    g.fillStyle = '#ffffff'; g.fillRect(Math.round(x) - 1, Math.round(y) - 1, 1, 1);
  };

  /* ---------- події: жор і боси ---------- */
  function updateEvents(dt) {
    const ev = game.ev, loc = game.loc;
    if (ev.frenzy > 0) { ev.frenzy -= dt; if (ev.frenzy <= 0) ev.frenzyCount = 0; }
    ev.timer -= dt;
    if (ev.timer <= 0 && game.state !== 'fight') {
      ev.timer = 45 + game.rng() * 35;
      if (game.rng() < 0.42) {
        ev.frenzy = 22;
        ev.frenzyCount = 0;
        G.fx.banner('ЖОР!', { sub: 'Риба клює як навіжена · монети ×2', c: '#ffd23f', life: 2.4 });
        G.audio.play('frenzy');
        for (let i = 0; i < 4; i++) spawnFish(false);
      }
    }
    ev.bossT -= dt;
    if (ev.bossT <= 0) {
      ev.bossT = 55 + game.rng() * 45;
      const hasBoss = game.fishes.some((f) => f.boss) || (game.hooked && game.hooked.boss);
      if (!hasBoss) {
        let sp = null;
        if (loc.boss && game.rng() < (loc.boss === 'zolota' ? 0.35 : 0.65) * (G.FISH[loc.boss].act ? G.ACT[G.FISH[loc.boss].act][game.phase()] : 1)) sp = G.FISH[loc.boss];
        if (game.rod().id === 'rainbow' && loc.boss !== 'zolota' && game.rng() < 0.3) sp = G.FISH.zolota;
        if (sp) {
          const f = spawnFish(false, sp, { x: W + 30 });
          f.vx = -Math.abs(f.vx) * 0.7;
          G.fx.banner(sp.golden ? 'Щось золоте блиснуло!' : 'Під водою щось величезне…', { sub: 'Шукай рибу з короною!', c: sp.golden ? '#ffd23f' : '#d38bff', life: 2.6 });
          G.audio.play(sp.golden ? 'magic' : 'boss');
          G.fx.shake(2, 0.6);
        }
      }
    }
    const target = (game.frenzy() ? 11 : 6) + (game.wx.type === 'rain' || game.wx.type === 'storm' ? 1 : 0) + (game.gbCloud ? 3 : 0);
    const alive = game.fishes.filter((f) => !f.dead).length;
    if (alive < target && Math.random() < dt * 0.6) spawnFish(false);
  }

  /* ---------- головне оновлення ---------- */
  game.update = (dt) => {
    game.t += dt;
    const inp = G.input, L = game.L, s = SV();
    if (!L) return;
    // годинник і погода йдуть завжди
    const dayLen = game.match ? G.DAY_LEN : s.settings.dayLen;
    if (dayLen > 0) {
      const c = s.clock + dt / dayLen;
      if (c >= 1 && !game.match) { s.day = (s.day || 0) + 1; G.fx.banner('Новий день', { sub: 'Місяць: ' + game.moon().name.toLowerCase(), c: '#cfe8ff', life: 2.2 }); }
      s.clock = c % 1;
    }
    if (game.wx) updateWeather(dt);
    const clk = game.state === 'title' && game.titleClock != null ? game.titleClock : s.clock;
    game.env = G.world.env(clk, game.wx ? game.wx.type : 'clear', game.wx ? game.wx.k : 0, game.wx ? game.wx.wind : 0);
    game.blinkT -= dt;
    if (game.blinkT < -0.13) game.blinkT = U.rand(2.5, 5);
    if (game.state === 'title') { idleRod(dt); return; }
    for (const k in s.boosts) if (s.boosts[k] > 0) s.boosts[k] = Math.max(0, s.boosts[k] - dt);
    game.saveT += dt;
    if (game.saveT > 10) { game.saveT = 0; G.save.write(); }
    updateEvents(dt);
    updateGb(dt);
    for (const f of game.fishes) updateFish(f, dt);
    for (let i = game.fishes.length - 1; i >= 0; i--) if (game.fishes[i].dead) game.fishes.splice(i, 1);

    switch (game.state) {
      case 'idle':
        game.idleT += dt;
        idleRod(dt);
        if (inp.pressed && !game.lockInput) startCharge();
        break;
      case 'charge':
        game.chargeT += dt;
        game.power = U.tri(game.chargeT / 1.3);
        // плавний замах назад: що більша сила, то далі за спину
        aimRod(-1.9 - 0.55 * game.power, dt * 10);
        game.flex += ((-0.1 - 0.25 * game.power) - game.flex) * Math.min(1, dt * 8);
        if (!inp.down) startCast(game.power);
        break;
      case 'cast': {
        game.castT += dt;
        const c = game.cast, k = game.castT / 0.16;
        game.rodA = k < 1 ? U.lerp(c.a0 != null ? c.a0 : -2.3, isIce() ? 0.55 : -0.35, U.easeOutCubic(k)) : game.rodA;
        if (!c.released && game.castT >= c.rel) {
          // відпустив волосінь: приманка злітає з кінчика, а бланк розпрямляється й тремтить
          c.released = true; c.x0 = game.tip[0]; c.y0 = game.tip[1]; c.ft = 0;
          game.flexV += (2.2 + c.p * 2) * game.act().flex;
        }
        if (c.released) { c.ft = (c.ft || 0) + dt; game.crank += dt * 40; }
        if (c.released && c.ft >= c.dur) landLure();
        break;
      }
      case 'wait':
        if (!game.lure) { endCast(); break; } // запобіжник від «зависання» без снасті
        updateWait(dt);
        break;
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
          sh.rec = finishCatch(sh.f);
          if (game.match) { quickResolve(sh.rec); break; }
          G.fx.confetti(L.heroX - 10, L.feetY - 34, 40);
          G.audio.play('catch');
          G.music.jingle(sh.f.boss ? 'boss' : 'catch');
        }
        break;
      }
      case 'show': {
        const sh = game.show;
        sh.t += dt;
        aimRod(-2.6, dt * 6);
        if (sh.t >= 0.9 && !sh.photo) {
          sh.photo = true;
          if (SV().settings.autoSell) {
            // швидкий режим: без фото, риба продається сама
            const rec = sh.rec;
            G.fx.text(rec.sp.name + (rec.junk ? '' : ' · ' + U.fmtW(rec.w)), L.heroX + 6, L.feetY - 62, { c: rec.junk ? '#cfd8e0' : G.RARITY[rec.sp.r].color, size: 1, life: 1.8 });
            if (rec.letter) G.ui.toast('Записка в пляшці', rec.letter, 'bottle');
            game.resolveTrophy(rec, rec.protect ? 'release' : 'sell');
          } else game.wantPhoto = sh.rec;
        }
        break;
      }
    }
    const bt = game.state === 'fight' ? game.tension : game.lure && game.lure.snag ? 0.55 : game.biter && game.biter.state === 'bite' ? 0.35 : game.lure && game.lure.dip > 0 && game.lure.mode !== 'float' ? 0.15 : 0;
    game.bend += (bt - game.bend) * Math.min(1, dt * 10);
    // пружність бланка: швидкий лад тремтить частіше й швидше заспокоюється
    const act = game.act(), w = 26 + 18 * act.tip;
    game.flexV += (-game.flex * w * w * 0.08 - game.flexV * (3.6 + act.tip * 2.2)) * dt;
    game.flex = U.clamp(game.flex + game.flexV * dt, -0.9, 0.9);
    if (game.lineSlack > 0) game.lineSlack = Math.max(0, game.lineSlack - dt * (G.input.down ? 3 : 0.9));
    updateHints();
  };

  function idleRod(dt) { aimRod(-1.0 + Math.sin(game.t * 1.5) * 0.05, dt * 5); }
  function aimRod(a, k) { game.rodA += (a - game.rodA) * Math.min(1, k); }

  function updateWait(dt) {
    const inp = G.input, l = game.lure, L = game.L, st = game.stats();
    game.waitT += dt;
    aimRod(isIce() ? 0.55 : -0.45 + Math.sin(game.t * 1.2) * 0.03, dt * 6);
    if (l.dip !== 0 && l.dipK > 0) { l.dipK -= dt * 6; if (l.dipK <= 0) l.dip = 0; }
    // запобіжник: «клювальник», який уже не клює (зник, утік, став звичайною рибою), не блокує снасть
    const b0 = game.biter;
    if (b0 && (b0.dead || (b0.state !== 'nibble' && b0.state !== 'bite') || (!b0.junk && !game.fishes.includes(b0)))) { game.biter = null; l.dip = 0; }
    if (l.snag) return updateLureSnag(dt, l);
    if (l.bare) l.bareT = (l.bareT || 0) + dt;
    if (inp.pressed && game.biter) {
      if (game.biter.state === 'bite') { hook(game.biter, false); return; }
      if (game.biter.state === 'nibble') spook(game.biter);
    }
    if (!inp.down) game.needRelease = false;
    const hold = inp.down && !game.needRelease;
    if (hold && l.mode !== 'float' && game.biter && game.biter.state === 'bite') { hook(game.biter, true); return; }
    if (hold) {
      game.reelTick -= dt;
      if (game.reelTick <= 0) { G.audio.play('reel'); game.reelTick = 0.09; }
      game.crank += dt * 10;
    }
    const [ax] = anchor();
    // снасть витягнуто до берега — закид завершено (порожній гачок рибалка помічає одразу)
    const retrieved = () => {
      if (l.bare) say('Гачок порожній — наживку об’їли!', true);
      endCast();
    };
    if (l.mode === 'float') {
      // вітер зносить поплавок, але не «прибиває» до берега: раніше межа ax+6 щокадру повертала
      // поплавок назад, і підмотати його до кінця було неможливо — він застрягав біля берега
      if (!game.biter) l.x = Math.min(W - 4, Math.max(Math.min(l.x, ax + 6), l.x + game.wx.wind * 2.2 * dt));
      // поклівка «веде вбік»: риба тягне поплавок у відкриту воду
      if (game.biter && game.biter.state === 'bite' && game.biter.bs === 'slide') l.x = Math.min(W - 4, l.x + 7 * dt);
      if (hold && !(game.biter && game.biter.state === 'bite')) {
        l.x -= st.reel * 0.7 * dt;
        l.movedAt = game.t;
        if (game.biter && game.biter.state === 'nibble') { game.biter.state = 'wander'; game.biter.cd = 3; game.biter = null; }
        if (game.biter && game.biter.junk) { game.biter.dead = true; game.biter = null; l.dip = 0; }
        if (l.x <= ax + 7) { retrieved(); return; }
      }
      // гачок висить на 72% глибини, але ніколи не нижче дна
      const bot = bottomAt(l.x);
      l.hy = Math.max(L.waterY + 2, Math.min(bot - 2, L.waterY + Math.max(6, (bot - L.waterY) * 0.72)));
    } else if (l.mode === 'spin') {
      if (hold) {
        l.x -= st.reel * 0.85 * dt;
        l.y = Math.max(L.waterY + 2, l.y - st.reel * 0.3 * dt);
        l.vy = 0;
        l.movedAt = game.t;
        if (Math.random() < dt * 6) G.fx.bubble(l.x + 2, l.y);
        if (l.x <= ax + 3) { retrieved(); return; }
        // приманка, що волочиться по дну, може зачепитися за корч чи камінь
        if (bottomAt(l.x) - l.y < 4.5 && !game.biter && !game.match && Math.random() < dt * 0.05) { startSnag(l); return; }
      } else {
        l.vy = Math.min(l.vy + 30 * dt, 14);
        l.y = Math.min(l.y + l.vy * dt, bottomAt(l.x) - 3);
      }
    } else {
      if (hold) {
        l.y = Math.max(L.waterY + 4, l.y - st.reel * 0.35 * dt);
        l.vy = 0;
        l.movedAt = game.t;
        // підняв приманку до самої лунки й тримаєш — витягуєш снасть (раніше з лунки її не можна було дістати)
        l.topT = l.y <= L.waterY + 4.5 ? (l.topT || 0) + dt : 0;
        if (l.topT > 0.6 && !(game.biter && game.biter.state === 'bite')) { retrieved(); return; }
      } else {
        l.topT = 0;
        l.vy = Math.min(l.vy + 60 * dt, 30);
        l.y = Math.min(l.y + l.vy * dt, l.stopY);
      }
      l.x = L.holeX + Math.sin(game.t * 2) * 0.3;
    }
    const busy = game.biter || game.fishes.some((f) => f.state === 'approach' || f.state === 'hover');
    if (busy) game.quietT = 0;
    else game.quietT += dt;
    const comp = compatible();
    const s = SV();
    if (!comp.length && game.waitT > 4 && !game.noCompatHint) {
      game.noCompatHint = true;
      G.fx.banner('Тут не клює на «' + game.bait().name + '»', { sub: 'Зміни наживку (кнопка внизу)', c: '#ffe680', life: 3 });
    }
    const lp = lurePoint();
    const firstEver = s.stats.caught === 0 && game.loc.id === 'river' && comp.includes('okun') && !game.match;
    const assistAt = firstEver ? 2.5 : game.boost('bite') ? 5 : 8;
    if (!busy && lp && comp.length && game.quietT > assistAt && !G.mini.active) {
      game.quietT = 0;
      let sp;
      if (firstEver) sp = G.FISH.okun;
      else sp = G.FISH[U.weighted(comp.filter((id) => !G.FISH[id].boss), (id) => G.RARITY[G.FISH[id].r].spawn * game.activity(G.FISH[id]) * game.baitK(G.FISH[id])) || comp[0]];
      if (sp && !sp.boss) {
        const fromX = lp[0] + 70 > W ? W + 20 : lp[0] + 70;
        const f = spawnFish(false, sp, { x: fromX, y: lp[1], w: firstEver ? U.rand(0.32, 0.5) : undefined });
        f.state = 'approach';
        f.alpha = fromX > W ? 1 : 0.3;
      }
    }
    if (!game.biter && l && !lureMoving() && game.waitT > 3 && Math.random() < dt * 0.03 && !game.match) {
      const j = G.JUNK[U.weighted(Object.keys(G.JUNK), (id) => G.JUNK[id].weight)];
      const f = { junk: true, sp: j, w: U.rand(j.w[0], j.w[1]), L: 12, x: lp[0], y: lp[1], face: 1, state: 'bite', alpha: 1, spd: 0, t: 0, hidden: true };
      game.fishes.push(f);
      bite(f);
      if (l.mode === 'float') l.dip = 4;
    }
  }

  /* ---------- зачеп: приманка застрягла в корчах ---------- */
  // Як у житті: тягнути з силою — рвати волосінь; треба смикати короткими ривками
  function startSnag(l) {
    l.snag = { t: 0, holdT: 0, tries: 0 };
    l.vy = 0;
    game.needRelease = G.input.down;
    G.audio.play('warn');
    G.vib(80);
    G.fx.text('ЗАЧЕП!', game.L.heroX + 10, game.L.feetY - 56, { c: '#ffd23f', size: 2 });
  }
  function updateLureSnag(dt, l) {
    const inp = G.input, sn = l.snag;
    sn.t += dt;
    if (!inp.down) game.needRelease = false;
    const hold = inp.down && !game.needRelease;
    game.bend += (0.55 - game.bend) * Math.min(1, dt * 8);
    if (inp.pressed && !game.needRelease) {
      sn.tries++;
      game.crank += 1.5;
      G.audio.play('reel');
      G.fx.bubble(l.x, l.y - 1);
      G.fx.shake(0.6, 0.1);
      if (Math.random() < 0.3 + 0.12 * sn.tries) {
        l.snag = null;
        l.y -= 4;
        l.movedAt = game.t;
        G.fx.text('Відчепив!', game.L.heroX + 10, game.L.feetY - 56, { c: '#63d471', size: 1 });
        G.audio.play('plop');
        return;
      }
    }
    sn.holdT = hold ? sn.holdT + dt : Math.max(0, sn.holdT - dt * 2);
    if (sn.holdT > 1.6 || sn.t > 14) {
      // волосінь не витримала: приманка лишилась на дні
      useBait('lost');
      G.fx.banner('Обрив на зачепі', { sub: 'Не тягни з силою — смикай короткими натисканнями', c: '#ff8a7a', life: 2.6 });
      G.audio.play('snap');
      G.vib(150);
      endCast();
    }
  }

  /* ---------- підказки ---------- */
  function updateHints() {
    const s = SV();
    let h = '', big = false;
    const st = game.state;
    if (game.match && game.match.phase === 'countdown') { game.hint = ''; return; }
    if (st === 'idle') {
      if (s.tut.cast < 3 || game.idleT > 6) h = isIce() ? 'Натисни — опусти приманку в лунку' : 'Затисни й тримай — замах. Відпусти — закид!';
    } else if (st === 'charge') h = Math.abs(game.wx.wind) > 0.4 ? 'Відпусти! Вітер зносить приманку ' + (game.wx.wind > 0 ? 'вправо' : 'вліво') : 'Відпусти, щоб закинути!';
    else if (st === 'wait') {
      const b = game.biter, l = game.lure;
      if (l && l.snag) { h = 'ЗАЧЕП! Смикай короткими натисканнями'; big = false; }
      else if (b && b.state === 'bite') { h = 'ТИСНИ!'; big = true; }
      else if (b && b.state === 'nibble') h = b.bs === 'lift' ? 'Поплавок підіймається… чекай, поки ляже!' : b.bs === 'tremble' ? 'Дрібнота смикає… чекай, поки втопить' : 'Клює… чекай, поки пірне!';
      else if (l && l.bare && l.bareT > 9) h = 'Давно тихо… може, наживку об’їли? Підмотай і перевір';
      else if (s.tut.bite < 3) {
        if (game.lure.mode === 'float') h = 'Чекай, поки поплавок пірне. Тримай — підтягнути';
        else if (game.lure.mode === 'spin') h = 'Тримай — веди приманку. Хижаки люблять рух!';
        else h = 'Тримай — підняти, відпусти — опустити';
      }
    } else if (st === 'fight') {
      const f = game.hooked, Fs = game.F;
      if (!Fs || Fs.net || Fs.snag) h = '';
      else if (Fs.T > 0.82 || (f.mode === 'jump' && f.jump.phase === 'air')) { h = 'ВІДПУСТИ!'; big = true; }
      else if (Fs.T < 0.2 && Fs.hookH < 0.6) { h = 'ТЯГНИ!'; big = true; }
      else if (Fs.slip && Math.hypot(f.x - game.L.anchorX, f.y - game.L.anchorY) > game.stats().line * 0.7) h = 'Шпуля пустіє! Затягни фрикціон (кнопка внизу)';
      else if (s.tut.fight < 15) h = 'Тримай стрілку в зеленому';
    }
    if (!s.settings.hints && !big) h = '';
    game.hint = h;
    game.hintBig = big;
  }

  /* ---------- малювання героя, вудки, волосіні ---------- */
  const px = (g, x, y, c) => { g.fillStyle = c; g.fillRect(Math.round(x), Math.round(y), 1, 1); };
  function line(g, x0, y0, x1, y1, c) {
    const n = Math.max(1, Math.ceil(Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0))));
    g.fillStyle = c;
    for (let i = 0; i <= n; i++) { const t = i / n; g.fillRect(Math.round(x0 + (x1 - x0) * t), Math.round(y0 + (y1 - y0) * t), 1, 1); }
  }
  game.heroGeom = () => {
    const L = game.L, Sp = G.sprites;
    const hx0 = (game.state === 'title' && game.titleHeroX != null ? game.titleHeroX : L.heroX) - 12;
    const hy0 = L.feetY - (Sp.HERO_H + Sp.HERO_PAD);
    return { hx0, hy0, by: hy0 + Sp.HERO_PAD, bx: hx0 + Sp.HERO_OX };
  };

  game.drawHero = (g) => {
    const Sp = G.sprites, rod = game.rod();
    const { hx0, hy0, by, bx } = game.heroGeom();
    const opts = game.heroOpts();
    const pal = Sp.heroPal(opts);
    const st = game.state;
    let hand;
    if (st === 'charge' || (st === 'cast' && game.castT < 0.12)) hand = [bx + 18, by + 14];
    else if (st === 'fight') hand = [bx + 20, by + 21];
    else if (st === 'land' || st === 'show') hand = [bx + 17, by + 15];
    else hand = [bx + 20, by + 23];
    game.hand = hand;
    g.drawImage(Sp.heroSprite(opts), hx0, hy0);
    // моргання
    if (game.blinkT < 0) {
      g.fillStyle = pal.skin; g.fillRect(bx + 5, by + 8, 2, 2); g.fillRect(bx + 12, by + 8, 2, 2);
      g.fillStyle = pal.lash; g.fillRect(bx + 5, by + 9, 2, 1); g.fillRect(bx + 12, by + 9, 2, 1);
    }
    if (opts.winter && Math.floor(game.t * 10) % 25 === 0 && Math.random() < 0.5) G.fx.puff(bx + 14, by + 12);
    // вудка: бланк звужується до кінчика, гнеться згідно з ладом, має кільця й котушку свого типу
    const spec = rod.spec || { rings: 4, reel: 'spin' }, act = game.act();
    const len = isIce() ? 16 : rod.len, a = game.rodA;
    const B = game.bend * 1.15 + game.flex; // сумарний згин бланка (радіани на кінчику)
    const s0 = act.tip * 0.8; // звідки починає гнутись: швидкий лад — лише кінчик
    const total = len + 5, N = game.hideRod ? 0 : Math.ceil(total * 1.6);
    const pts = [];
    let cx = hand[0] - Math.cos(a) * 5, cy = hand[1] - Math.sin(a) * 5;
    for (let i = 0; i <= N; i++) {
      const t = i / Math.max(1, N);
      const u = t > s0 ? (t - s0) / (1 - s0) : 0;
      const ang = a + B * Math.pow(u, 2.2);
      pts.push({ x: cx, y: cy, t, ang });
      cx += Math.cos(ang) * (total / Math.max(1, N));
      cy += Math.sin(ang) * (total / Math.max(1, N));
    }
    const at = (t) => pts[Math.min(pts.length - 1, Math.round(t * N))];
    const nrm = (p, d) => [p.x - Math.sin(p.ang) * d, p.y + Math.cos(p.ang) * d]; // d>0 — «низ» бланка
    game.tip = N ? [pts[N].x, pts[N].y] : [hand[0], hand[1]];
    game.reelPos = null;
    let grip = null;
    if (N) {
      const H0 = 0.2; // руків'я з корком
      // кільця: густіше біля кінчика, як на справжньому бланку
      const rings = [];
      const nr = isIce() ? 3 : spec.rings || 4;
      for (let i = 1; i <= nr; i++) rings.push(0.3 + 0.68 * Math.pow(i / nr, 0.85));
      const reelT = spec.reel === 'fly' ? 0.03 : spec.reel === 'inert' ? 0.1 : 0.15;
      const side = spec.reel === 'multi' ? -1 : 1; // мультиплікатор стоїть зверху бланка
      // волосінь від шпулі крізь кільця до кінчика (тонка й напівпрозора)
      const lp = [nrm(at(reelT), side * 3)];
      for (const rt of rings) lp.push(nrm(at(rt), side * (rt < 0.6 ? 2 : 1)));
      lp.push(game.tip);
      g.fillStyle = 'rgba(238,244,255,0.55)';
      for (let i = 0; i < lp.length - 1; i++) {
        const [x0, y0] = lp[i], [x1, y1] = lp[i + 1], n = Math.ceil(Math.hypot(x1 - x0, y1 - y0));
        for (let k = 1; k <= n; k++) g.fillRect(Math.round(x0 + ((x1 - x0) * k) / n), Math.round(y0 + ((y1 - y0) * k) / n), 1, 1);
      }
      // бланк
      for (const p of pts) {
        const t = p.t;
        let c = t < H0 ? rod.col.handle : rod.col.blank;
        if (rod.rainbow && t >= H0) c = ['#ff4d4d', '#ffa33a', '#ffe14d', '#59d66b', '#4db8ff', '#9a6bff'][Math.floor(t * 18) % 6];
        if (t < H0 && Math.floor(t * 40) % 2) c = U.shade(c, -0.14); // корок/EVA
        if (Math.abs(t - reelT) < 0.035 && t < H0 + 0.02) c = '#c8ccd4'; // котушкотримач
        if (t > 0.96) c = rod.col.tip;
        px(g, p.x, p.y, c);
        if (t < 0.34) { const q = nrm(p, 1); px(g, q[0], q[1], U.shade(c, -0.3)); } // товща комлева частина
      }
      for (const rt of rings) { const q = nrm(at(rt), side * (rt < 0.6 ? 2 : 1)); px(g, q[0], q[1], spec.roller && rt > 0.9 ? '#ffd23f' : '#e0e4ea'); }
      // котушка
      const rp = at(reelT), kAng = game.crank;
      const body = nrm(rp, side * 3);
      const bx0 = Math.round(body[0]), by0 = Math.round(body[1]);
      const dark = '#1b1020', rc = rod.col.reel;
      if (spec.reel === 'spin') {
        const st0 = nrm(rp, side * 1.5); px(g, st0[0], st0[1], '#8a8e98');
        g.fillStyle = dark; g.fillRect(bx0 - 2, by0 - 1, 5, 4);
        g.fillStyle = rc; g.fillRect(bx0 - 1, by0, 3, 2);
        g.fillStyle = '#e8e8f0'; g.fillRect(bx0 + 1, by0, 1, 2); // шпуля
      } else if (spec.reel === 'multi') {
        g.fillStyle = dark; g.fillRect(bx0 - 2, by0 - 2, 6, 4);
        g.fillStyle = rc; g.fillRect(bx0 - 1, by0 - 1, 4, 2);
        g.fillStyle = '#e8e8f0'; g.fillRect(bx0, by0 - 1, 2, 1);
      } else {
        // кругла котушка: нахлистова чи інерційна «Дніпро»
        const r = spec.reel === 'fly' ? 2 : 3;
        g.fillStyle = dark; g.fillRect(bx0 - r, by0 - r + 1, r * 2 + 1, r * 2 - 1); g.fillRect(bx0 - r + 1, by0 - r, r * 2 - 1, r * 2 + 1);
        g.fillStyle = rc; g.fillRect(bx0 - r + 1, by0 - r + 1, r * 2 - 1, r * 2 - 1);
        px(g, bx0, by0, '#e8e8f0');
      }
      const kr = spec.reel === 'inert' ? 2.5 : 2;
      const kx = bx0 + Math.cos(kAng) * kr + (spec.reel === 'spin' ? 1 : 0), ky = by0 + Math.sin(kAng) * kr;
      px(g, kx, ky, '#f4f4f4');
      game.reelPos = [kx, ky];
      grip = nrm(at(0.05), 0);
      // під час замаху вудка йде за спиною: голову малюємо поверх бланка
      if (st === 'charge' || (st === 'cast' && game.castT < 0.06)) {
        const hs = Sp.heroSprite(opts), hh = Sp.HERO_PAD + 14;
        g.drawImage(hs, 0, 0, hs.width, hh, hx0, hy0, hs.width, hh);
      }
    }
    // руки: рукав із манжетою, передпліччя з тінню, кисть — спершу м'який контур, потім заливка
    const arm = (sx, sy, ex, ey) => {
      const n = Math.max(1, Math.ceil(Math.hypot(ex - sx, ey - sy)));
      const pts = [];
      for (let i = 0; i <= n; i++) { const t = i / n; pts.push([Math.round(sx + (ex - sx) * t), Math.round(sy + (ey - sy) * t), t]); }
      const hx = Math.round(ex), hy = Math.round(ey);
      g.fillStyle = pal.outline;
      for (const [x, y, t] of pts) if (t >= 0.32) g.fillRect(x - 1, y - 1, 4, 4);
      g.fillRect(hx - 2, hy - 2, 5, 5);
      for (const [x, y, t] of pts) {
        if (t < 0.32) {
          g.fillStyle = pal.sleeve; g.fillRect(x, y, 3, 3);
          g.fillStyle = pal.sleeveShade; g.fillRect(x, y + 2, 3, 1);
          if (t > 0.24) { g.fillStyle = pal.cuff; g.fillRect(x, y, 3, 1); }
        } else {
          g.fillStyle = pal.skin; g.fillRect(x, y, 2, 2);
          g.fillStyle = pal.skinShade; g.fillRect(x, y + 1, 1, 1);
        }
      }
      g.fillStyle = pal.skin; g.fillRect(hx - 1, hy - 1, 3, 3);
      g.fillStyle = pal.skinLight; g.fillRect(hx - 1, hy - 1, 1, 1);
      g.fillStyle = pal.skinShade; g.fillRect(hx - 1, hy + 1, 3, 1);
    };
    arm(bx + 16, by + 16, hand[0], hand[1]);
    const reeling = st === 'fight' || (st === 'wait' && G.input.down);
    const netting = st === 'fight' && game.F && game.F.net && game.hooked;
    if (netting) {
      // лівою рукою підводить сачок під рибу
      const L = game.L, f = game.hooked, ex = f.x - 2, ey = L.waterY + 1;
      arm(bx + 1, by + 16, bx - 1, by + 22);
      g.fillStyle = '#8a5a2a';
      const hx = bx - 1, hy = by + 22, n = Math.ceil(Math.hypot(ex - hx, ey - hy));
      for (let i = 0; i <= n; i++) g.fillRect(Math.round(hx + ((ex - hx) * i) / n), Math.round(hy + ((ey - hy) * i) / n), 1, 1);
      g.fillStyle = '#c8c8d0';
      for (let a = 0; a < Math.PI * 2; a += 0.4) g.fillRect(Math.round(ex + Math.cos(a) * 5), Math.round(ey + Math.sin(a) * 3), 1, 1);
    } else if (game.hideRod) arm(bx + 1, by + 16, bx + 17, by + 19);
    else if (reeling && game.reelPos) arm(bx + 1, by + 16, game.reelPos[0], game.reelPos[1]);
    else if (st === 'show' || st === 'land') arm(bx + 1, by + 16, bx - 3, by + 7);
    else if (grip && st !== 'charge') arm(bx + 1, by + 16, grip[0], grip[1]);
    else arm(bx + 1, by + 16, bx, by + 24);
  };

  game.drawTackle = (g) => {
    const L = game.L, sc = game.sc, t = game.t, env = game.env;
    const tip = game.tip;
    const drawLine = (x1, y1, sag) => {
      const n = Math.ceil(Math.hypot(x1 - tip[0], y1 - tip[1]) * 1.2) + 1;
      const cx = (tip[0] + x1) / 2 + game.wx.wind * 4, cy = (tip[1] + y1) / 2 + sag;
      for (let i = 0; i <= n; i++) {
        const k = i / n, ik = 1 - k;
        const x = ik * ik * tip[0] + 2 * ik * k * cx + k * k * x1;
        const y = ik * ik * tip[1] + 2 * ik * k * cy + k * k * y1;
        const under = y > L.waterY + 1 && !(isIce() && Math.abs(x - L.holeX) < 5 && y < L.waterY + 2);
        g.fillStyle = under ? 'rgba(230,240,255,0.35)' : game.state === 'fight' && game.tension > 0.86 ? '#ff8a7a' : '#eef4ff';
        g.fillRect(Math.round(x), Math.round(y), 1, 1);
      }
    };
    const st = game.state;
    if (st === 'cast') {
      const c = game.cast;
      const ty = isIce() ? L.feetY + 2 : L.waterY;
      let x, y;
      if (!c.released) { x = tip[0]; y = tip[1] + 3; drawLine(x, y, 0); }
      else {
        const k = Math.min(1, c.ft / c.dur);
        [x, y] = game.castPath(k, c.x0, c.y0, c.tx, ty, c.p, c.g);
        // волосінь сходить зі шпулі петлями й провисає тим більше, чим далі полетіла приманка
        drawLine(x, y, 2 + k * (6 + c.p * 10));
      }
      drawLureSprite(g, x, y, true);
    } else if (st === 'wait' && game.lure) {
      const l = game.lure;
      if (l.mode === 'float') {
        const sy = G.world.surfY(sc, l.x, t, env);
        let dip = l.dip, flat = false;
        const b = game.biter;
        if (b && b.state === 'bite') {
          // кожен вид клює по-своєму (див. biteStyle)
          const bs = b.bs || 'sink', k = 1 - U.clamp(b.window / (b.window0 || 1), 0, 1);
          if (bs === 'lift') { dip = k < 0.25 ? -2 : -1; flat = k >= 0.25; }
          else if (bs === 'stab') dip = 7 + Math.sin(t * 40) * 0.6;
          else if (bs === 'slide') dip = 2 + k * 3 + Math.sin(t * 12) * 0.5;
          else if (bs === 'tremble') dip = 3 + Math.sin(t * 45) * 2;
          else dip = 5 + Math.sin(t * 30) * 1.5;
        }
        const by = sy + dip * (l.dipK > 0 ? Math.sin(l.dipK * 6) : 1);
        drawLine(l.x, by - 3, 3 + game.lineSlack * 14);
        g.fillStyle = 'rgba(230,240,255,0.3)';
        for (let y = by + 2; y < l.hy; y++) g.fillRect(Math.round(l.x), y, 1, 1);
        drawLureSprite(g, l.x, l.hy, false);
        if (flat) {
          // поплавок ліг на воду: повертаємо спрайт на 90° (піксель у піксель)
          g.save();
          g.translate(Math.round(l.x), Math.round(sy) - 1);
          g.rotate(Math.PI / 2);
          G.sprites.drawBobber(g, 0, 0, SV().cos.equip.bobber, t);
          g.restore();
        } else G.sprites.drawBobber(g, l.x, by, SV().cos.equip.bobber, t);
      } else if (l.mode === 'spin') {
        drawLine(l.x, l.y, (G.input.down ? 1 : 6) + game.lineSlack * 14);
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
  function drawLureSprite(g, x, y, flying) {
    const b = SV().bait, t = game.t;
    x = Math.round(x); y = Math.round(y);
    // голий гачок: наживку об'їли
    if (!flying && game.lure && game.lure.bare) { px(g, x, y - 1, '#c8d0dc'); px(g, x, y, '#c8d0dc'); px(g, x + 1, y + 1, '#8a94a4'); px(g, x + 2, y, '#c8d0dc'); return; }
    switch (b) {
      case 'worm': px(g, x, y, '#ff8a9a'); px(g, x + 1, y + 1, '#e86a7a'); px(g, x - 1, y + 1, '#ff8a9a'); break;
      case 'maggot': px(g, x, y, '#fff6e0'); px(g, x + 1, y, '#e8dcc0'); break;
      case 'corn': px(g, x, y, '#ffd23f'); px(g, x + 1, y, '#f0b020'); break;
      case 'shrimp': px(g, x, y, '#ff9a7a'); px(g, x + 1, y, '#ff7a5a'); px(g, x - 1, y - 1, '#ff9a7a'); break;
      case 'squid': px(g, x, y, '#f4e8f0'); px(g, x + 1, y, '#e8c8d8'); px(g, x - 1, y + 1, '#d8a8c0'); break;
      case 'twister': g.fillStyle = '#5cd65c'; g.fillRect(x - 1, y, 3, 2); px(g, x + 2 + (Math.sin(t * 20) > 0 ? 1 : 0), y + 1, '#3a9a3a'); px(g, x - 2, y, '#c8d0dc'); break;
      case 'spoon': g.fillStyle = Math.sin(t * 18) > 0 ? '#ffffff' : '#a8b4c4'; g.fillRect(x - 1, y - 1, 2, 3); px(g, x, y + 2, '#ff3b3b'); break;
      case 'wobbler': g.fillStyle = '#ffd23f'; g.fillRect(x - 2, y - 1, 4, 2); g.fillStyle = '#5cd65c'; g.fillRect(x, y - 1, 2, 2); px(g, x - 2, y - 1, '#121212'); break;
      case 'vertushka': px(g, x, y, '#c8d0dc'); px(g, x + 1, y, '#c8d0dc'); px(g, x - 1 + (Math.sin(t * 30) > 0 ? 0 : 1), y - 1, Math.sin(t * 30) > 0 ? '#ffffff' : '#ffd23f'); px(g, x - 1, y, '#e8483b'); break;
      case 'vibro': g.fillStyle = '#ff9a3a'; g.fillRect(x - 1, y, 3, 1); px(g, x - 2, y + (Math.sin(t * 22) > 0 ? 0 : 1), '#c85a1a'); px(g, x + 1, y - 1, '#c8c8d0'); px(g, x + 2, y, '#c8c8d0'); break;
      case 'mushka': px(g, x, y, '#8a5a2a'); px(g, x - 1, y - 1, '#ffb03a'); px(g, x - 1, y + 1, '#ffb03a'); px(g, x + 1, y, '#3a2a1a'); break;
      case 'popper': g.fillStyle = '#ffffff'; g.fillRect(x - 2, y - 1, 4, 2); px(g, x + 2, y - 1, '#e8483b'); px(g, x + 2, y, '#e8483b'); break;
      case 'zhabka': g.fillStyle = '#4aa84a'; g.fillRect(x - 1, y - 1, 3, 2); px(g, x - 1, y - 2, '#e8f08a'); px(g, x + 1, y - 2, '#e8f08a'); px(g, x - 2, y + (Math.sin(t * 16) > 0 ? 0 : 1), '#3a8a3a'); break;
      case 'pilker': g.fillStyle = '#d8dce4'; g.fillRect(x - 1, y - 2, 2, 4); px(g, x, y + 2, '#e8483b'); px(g, x - 1, y - 2, '#ffffff'); break;
      case 'troll': g.fillStyle = '#3ab0ff'; g.fillRect(x - 1, y - 1, 3, 2); for (let i = 0; i < 3; i++) px(g, x - 2 - i, y - 1 + i + (Math.sin(t * 20 + i) > 0 ? 0 : 1) - 1, '#ff4dd2'); break;
      case 'zhyvets': case 'sardina': case 'trophy': {
        const n = b === 'trophy' ? 5 : b === 'sardina' ? 4 : 3, c = G.BAITS[b].col;
        g.fillStyle = c[0]; g.fillRect(x - n + 2, y, n, 1); px(g, x - n + 1, y + (Math.sin(t * 12) > 0 ? 0 : 1) - (b === 'zhyvets' ? 0 : 1), c[1]); px(g, x + 1, y, '#121212'); break;
      }
      case 'ikra': px(g, x, y, '#ff5a2a'); px(g, x + 1, y, '#ff9a3a'); px(g, x, y + 1, '#ff9a3a'); break;
      case 'boili': px(g, x, y, '#d8a040'); px(g, x + 1, y, '#b07a20'); px(g, x, y + 1, '#b07a20'); px(g, x + 1, y + 1, '#d8a040'); break;
      default: { const c = (G.BAITS[b] && G.BAITS[b].col) || ['#ff8a9a', '#e86a7a']; px(g, x, y, c[0]); px(g, x + 1, y, c[1]); px(g, x, y + 1, c[1]); }
    }
    if (flying && Math.random() < 0.3) G.fx.sparkle(x, y, '#ffffff');
  }

  game.danglePos = () => {
    const sh = game.show, tip = game.tip;
    if (!sh) return tip;
    if (game.state === 'land') {
      const k = U.easeOutCubic(Math.min(1, sh.t / 0.75));
      return [U.lerp(sh.x0, tip[0], k), U.lerp(sh.y0, tip[1] + 6, k) - Math.sin(k * Math.PI) * 20];
    }
    return [tip[0] + Math.sin(game.t * 3) * 1.2, tip[1] + 4];
  };

  // Анімація плавання: кадри з хвилею по тілу (швидше, коли риба поспішає) і плавний розворот
  const SWIM_RATE = { wander: 5, approach: 7, hover: 3, nibble: 4, bite: 10, flee: 13, hooked: 14 };
  function frameOf(f, rate) {
    if (f.aph == null) f.aph = Math.random() * 4;
    return Math.floor((game.t + f.aph) * rate);
  }
  function drawSwimmer(g, f, rate, dy) {
    const lowQ = G.Q && G.Q.low;
    if (f.drawFace == null) f.drawFace = f.face;
    if (f.face !== f.drawFace && f.turnAt == null) { f.turnAt = game.t; f.turnFrom = f.drawFace; }
    let face = f.face, sx = 1;
    if (f.turnAt != null) {
      const k = (game.t - f.turnAt) / 0.22;
      if (k >= 1 || lowQ) { f.turnAt = null; f.drawFace = f.face; }
      else { face = k < 0.5 ? f.turnFrom : f.face; sx = Math.max(0.15, Math.abs(1 - 2 * k)); }
    }
    const spr = lowQ ? G.sprites.fish(f.sp, f.L, face < 0) : G.sprites.fishFrame(f.sp, f.L, face < 0, frameOf(f, rate));
    const cx = Math.round(f.x), cy = Math.round(f.y + (dy || 0));
    if (sx === 1) g.drawImage(spr, cx - Math.round(spr.width / 2), cy - Math.round(spr.height / 2));
    else {
      const w = Math.max(1, Math.round(spr.width * sx));
      g.drawImage(spr, 0, 0, spr.width, spr.height, cx - Math.round(w / 2), cy - Math.round(spr.height / 2), w, spr.height);
    }
  }
  game.drawFishes = (g) => {
    const L = game.L, env = game.env;
    for (const f of game.fishes) {
      if (f.hidden || f.junk) continue;
      g.globalAlpha = f.alpha * G.world.fishVis(game.sc, f.x, env);
      drawSwimmer(g, f, SWIM_RATE[f.state] || 5, 0);
      g.globalAlpha = 1;
    }
    const h = game.hooked;
    if (h && game.state === 'fight' && h.y >= L.waterY) drawHooked(g, h, false);
  };
  game.drawAirFish = (g) => {
    const h = game.hooked;
    if (h && game.state === 'fight' && h.y < game.L.waterY) drawHooked(g, h, true);
  };
  function drawHooked(g, h, above) {
    if (h.junk) {
      g.globalAlpha = 0.6;
      g.fillStyle = '#1a2430';
      g.fillRect(Math.round(h.x - 4), Math.round(h.y - 3), 8, 6);
      g.globalAlpha = 1;
      return;
    }
    const cx = Math.round(h.x), cy = Math.round(h.y);
    const rate = h.mode === 'rest' ? 6 : h.mode === 'jump' ? 16 : SWIM_RATE.hooked;
    g.save();
    if (above) {
      const spr = G.sprites.fishFrame(h.sp, h.L, h.face < 0, frameOf(h, rate));
      g.translate(cx, cy);
      g.rotate(h.jump && h.jump.phase === 'air' ? (h.jump.t / h.jump.dur - 0.5) * 1.2 * (h.face < 0 ? -1 : 1) : 0);
      g.drawImage(spr, -Math.round(spr.width / 2), -Math.round(spr.height / 2));
    } else if (h.mode === 'roll') {
      // смертельний оберт: тіло крутиться навколо своєї осі — видно то спину, то черево
      const spr = G.sprites.fishFrame(h.sp, h.L, h.face < 0, frameOf(h, 8));
      const c = Math.cos(game.t * 14), sy = Math.sign(c || 1) * Math.max(0.2, Math.abs(c));
      g.translate(cx, cy);
      g.scale(1, sy);
      g.drawImage(spr, -Math.round(spr.width / 2), -Math.round(spr.height / 2));
    } else if (game.F && game.F.tired && h.mode === 'rest' && !game.F.net) {
      // втомлена риба задирає голову до поверхні й ковтає повітря
      const spr = G.sprites.fishFrame(h.sp, h.L, h.face < 0, frameOf(h, 3));
      g.translate(cx, cy);
      g.rotate(-0.35 * (h.face < 0 ? -1 : 1) + Math.sin(game.t * 2) * 0.05);
      g.drawImage(spr, -Math.round(spr.width / 2), -Math.round(spr.height / 2));
    } else {
      const wig = h.mode === 'shake' ? (Math.sin(game.t * 18) > 0 ? 1 : 0) : 0;
      drawSwimmer(g, h, rate, wig);
    }
    g.restore();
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
    const spr = G.Q && G.Q.low ? G.sprites.fish(f.sp, Math.min(f.L, 36), false) : G.sprites.fishFrame(f.sp, Math.min(f.L, 36), false, Math.floor(game.t * 7));
    g.save();
    g.translate(Math.round(p[0]), Math.round(p[1]));
    g.rotate(-Math.PI / 2 + Math.sin(game.t * 4) * 0.08);
    g.drawImage(spr, -spr.width + 2, -Math.round(spr.height / 2));
    g.restore();
  };
})();

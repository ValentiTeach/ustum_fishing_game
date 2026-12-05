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
     Устим у реалістичніших пропорціях: світле волосся з чубчиком, обличчя з тінями,
     футболка з принтом, джинсові шорти з червоним ярличком, кросівки.
     Тіло 20x41, полотно 24x47 (зверху й з боків — місце для шапок). Руки малюються окремо. */
  const HERO = [
    '.......xxxxxx.......',
    '.....xxHLLLHHxx.....',
    '....xHLLLHHHHHHx....',
    '...xHLLHHHHHHHHhx...',
    '..xHHLHHHHhHHHHHhx..',
    '..xhHHHhHHHhHHHhhx..',
    '..xhhSHhSSHhSShhdx..',
    '..xdSSbbSSSSbbSSdx..',
    '.qSsSKKSSSSSKKSSsq..',
    '.qssSWISSSSSWISSsq..',
    '..qsScSSSSSnSScSq...',
    '...qsSSMSSSSMSsq....',
    '...qsSSSMMMMSSsq....',
    '....qqsSSmSSsqq.....',
    '......qsssssq.......',
    '....ooTTuSSuTToo....',
    '...oTTTTTTuuTTTTo...',
    '..oTTTTTTTTTTTTTto..',
    '..otTTPTTPPPTTTTto..',
    '..otTTTPPPPpPPTTto..',
    '..otTTPTTPPPTTTTto..',
    '..otTTTTTTTTTTTTto..',
    '..otTTTpTpTpTpTTto..',
    '..otTTTTTTTTTTTtto..',
    '..otuuTTTTTTTTuuto..',
    '..ojjkjjjgjjjkjjjo..',
    '..oJgJJJJgJJJJRJgo..',
    '..okJgJJJgJJJJJgjo..',
    '..ojJJJJJoJJJJJJjo..',
    '..oggggggo.ogggggo..',
    '...okkkko...okkkko..',
    '....qSsq....qSsq....',
    '....qSsq....qSsq....',
    '....qSSq....qSSq....',
    '....qSsq....qSsq....',
    '....qSsq....qSsq....',
    '....oaao....oaao....',
    '....oQQo....oQQo....',
    '...oNQNNo..oNQNNo...',
    '...oNzNNNo.oNzNNNo..',
    '...owwwwwo.owwwwwo..'
  ];
  // Кольори: o — загальний контур, x — контур волосся, q — контур шкіри (вибіркові контури м'якші за чорний)
  const BASE_PAL = {
    o: '#2a1a14', x: '#6a4614', q: '#8a4a34', H: '#e6c066', h: '#b98c3a', L: '#fff0b8', d: '#8a6428', b: '#a8782a',
    S: '#f4c8a4', s: '#d99c78', n: '#d08a6a', c: '#f2a28c', K: '#2a2238', I: '#4a78c8', W: '#fbf8f4', M: '#a8443c', m: '#e8a088',
    J: '#4d79bb', j: '#3b5f99', k: '#2c4878', g: '#86a8dc', R: '#d34a3c',
    a: '#d84a3c', Q: '#f2f2f2', N: '#3a3a52', z: '#ff8a3a', w: '#e8e8e8'
  };
  const WINTER_LEGS = { J: '#2f3a58', j: '#232c44', k: '#1a2034', g: '#3a4a6a', R: '#2f3a58', Q: '#5a3a24', a: '#5a3a24', N: '#4a2c1c', z: '#6a4430', w: '#2a1a10' };
  // Одяг: кольори для T t u (тканина) і P p (принт) або функція-візерунок
  const SHIRTS = {
    grey: { T: '#aeb2b9', t: '#8b8f97', u: '#6e727a', P: '#555a66', p: '#f0f0f0' },
    blue: { T: '#4f86d6', t: '#3a68ad', u: '#2b4f86', P: '#dfe9ff', p: '#ffd23f' },
    green: { T: '#5aa65a', t: '#438843', u: '#316a31', P: '#e8f4d0', p: '#ffffff' },
    yellow: { T: '#f2c84a', t: '#d0a632', u: '#a8821e', P: '#7a4a1a', p: '#ffffff' },
    gold: { T: '#ffd23f', t: '#e0a820', u: '#b07a10', P: '#fff4b0', p: '#ffffff' },
    jacket: { T: '#d8473c', t: '#a3322b', u: '#7a241f', P: '#f4f4f4', p: '#ffd23f' },
    stripes: (ch, x, y) => { const b = y % 2 ? '#2a4a9a' : '#f2f2f2'; return ch === 't' || ch === 'u' ? U.shade(b, -0.18) : b; },
    plaid: (ch, x, y) => { const a = ((x >> 1) + (y >> 1)) % 2, l = x % 4 === 0 || y % 4 === 0; const b = l ? '#1e1a1a' : a ? '#c8362c' : '#9a2a24'; return ch === 't' || ch === 'u' ? U.shade(b, -0.2) : b; },
    camo: (ch, x, y) => { const c = ['#5a6a3a', '#3e4a2a', '#7a7a4a', '#2e3420'][Math.floor(U.hash(x >> 1, y >> 1, 5) * 4)]; return ch === 'u' ? U.shade(c, -0.2) : c; },
    vyshyvanka: { T: '#f6f4ee', t: '#d8d2c4', u: '#b4ac9c', P: '#c8282a', p: '#1a1a1a' }
  };
  S.shirtBase = (id) => { const s = SHIRTS[id] || SHIRTS.grey; return typeof s === 'function' ? s('T', 3, 2) : s.T; };
  const HP = { o: '#2a1a14', C: '#d8392f', c: '#a82a22', V: '#9a241e', P: '#c8b98a', p: '#7a6a4a', R: '#c8282a', w: '#ffffff', U: '#6a4a30', u: '#4f3622', F: '#ece2d0', f: '#c8bca8', Y: '#e8c878', y: '#c8a050', W: '#f4f4f4', K: '#1e2230', B: '#3ab0ff', G: '#ffd23f', g: '#d89a1a', r: '#ff3b5c' };
  const HATS = {
    cap_red: { y: 4, pal: {}, rows: ['........oooooo..........', '......ooCCCCCCoo........', '.....oCCCCCCCCCCo.......', '....oCCCCCcCCCCCCo......', '....oCCCCCCCCCCCCCo.....', '....occcccccccccccoooo..', '....ooooooooooooooVVVVo.', '..................oooo..'] },
    cap_blue: { y: 4, pal: { C: '#3a6fd4', c: '#2a52a0', V: '#22448a' }, rows: null },
    panama: { y: 3, pal: {}, rows: ['........oooooooo........', '.......oPPPPPPPPo.......', '......oPPPPPPPPPPo......', '.....oPPPPPPPPPPPPo.....', '.....oppppppppppppo.....', '...ooPPPPPPPPPPPPPPoo...', '..oPPPPPPPPPPPPPPPPPPo..', '...oooooooooooooooooo...'] },
    bandana: { y: 4, pal: {}, rows: ['........oooooooo........', '......ooRRRRRRRRoo......', '.....oRRwRRRRwRRRRo.....', '....oRRRRRRwRRRRRRRo....', '..ooRRoRRRRRRRRRRRRo....', '.oRRo.oooooooooooooo....', '..oo....................'] },
    ushanka: { y: 3, pal: {}, rows: ['........oooooooo........', '......ooUUUUUUUUoo......', '.....oUUUuUUUUuUUUo.....', '....oUUUUUUUUUUUUUUo....', '...oFFFFFFFFFFFFFFFFo...', '...oFfFFFfFFFFfFFFfFo...', '...oFFo..........oFFo...', '...oFFo..........oFFo...', '...oFfo..........oFfo...', '...oFFo..........oFFo...', '...oFFo..........oFFo...', '....oo............oo....'] },
    straw: { y: 4, pal: { R: '#b8322a' }, rows: ['.........oooooo.........', '........oYYYYYYo........', '.......oYyYYYYyYo.......', '.......oRRRRRRRRo.......', '.oooooYYYYYYYYYYYYooooo.', 'oYYyYYYYYyYYYYYyYYYYyYYo', '.oooooooooooooooooooooo.'] },
    captain: { y: 4, pal: {}, rows: ['.......oooooooooo.......', '......oWWWWWWWWWWo......', '.....oWWWWWGWWWWWWo.....', '.....oWWWWGGGWWWWWo.....', '.....oKKKKKKKKKKKKo.....', '.....ooooooooooooKKKo...', '................oooo....'] },
    santa: { y: 2, pal: { f: '#d8dce4' }, rows: ['...................oWWo.', '..........oooooooooWWWWo', '........ooCCCCCCCcoWWo..', '.......oCCCCCCCCCco.oo..', '......oCCCCCCcCCCCo.....', '.....oCCCCCCCCCCCCCo....', '...oWWWWWWWWWWWWWWWWo...', '...oWfWWWfWWWWfWWWfWo...', '....oooooooooooooooo....'] },
    crown: { y: 3, pal: {}, rows: ['.......G...G...G........', '......oGo.oGo.oGo.......', '......oGGoGrGoGGo.......', '......oGGGGGGGGGo.......', '......oGBGGrGGBGo.......', '......oggggggggggo......'.slice(0, 24), '.......oooooooooo.......'] }
  };
  HATS.cap_blue.rows = HATS.cap_red.rows;
  S.HERO_W = 24;
  S.HERO_H = 41;
  S.HERO_PAD = 6;
  S.HERO_OX = 2;
  const heroCache = new Map();
  // opts: { shirt, hat, winter }
  S.heroSprite = (opts) => {
    const winter = !!opts.winter;
    const shirtId = winter ? 'jacket' : opts.shirt || 'grey';
    let hat = opts.hat || 'none';
    if (winter && hat === 'none') hat = 'ushanka';
    const key = shirtId + '|' + hat + '|' + winter;
    let c = heroCache.get(key);
    if (c) return c;
    const [cc, g] = U.canvas(S.HERO_W, S.HERO_H + S.HERO_PAD);
    const pal = Object.assign({}, BASE_PAL, winter ? WINTER_LEGS : {});
    const shirt = SHIRTS[shirtId] || SHIRTS.grey;
    for (let y = 0; y < HERO.length; y++) {
      for (let x = 0; x < HERO[y].length; x++) {
        let ch = HERO[y][x];
        if (ch === '.') continue;
        if (winter && y >= 31 && y <= 37 && (ch === 'S' || ch === 's')) ch = ch === 'S' ? 'J' : 'j';
        if (winter && y >= 31 && ch === 'q') ch = 'o';
        let col;
        if ('TtuPp'.includes(ch)) {
          if (typeof shirt === 'function') col = 'Pp'.includes(ch) ? shirt('T', x, y) : shirt(ch, x, y);
          else col = shirt[ch];
        } else col = pal[ch];
        if (!col) continue;
        g.fillStyle = col;
        g.fillRect(x + S.HERO_OX, y + S.HERO_PAD, 1, 1);
      }
    }
    const h = HATS[hat];
    if (h) g.drawImage(S.fromMap(h.rows, Object.assign({}, HP, h.pal)), 0, h.y);
    heroCache.set(key, cc);
    return cc;
  };
  S.heroPal = (opts) => {
    const winter = !!opts.winter;
    const sl = winter ? SHIRTS.jacket.T : S.shirtBase(opts.shirt);
    return {
      skin: BASE_PAL.S, skinShade: BASE_PAL.s, skinLight: '#ffdcc0', lash: BASE_PAL.q, outline: 'rgba(122,58,40,0.75)',
      sleeve: sl, sleeveShade: U.shade(sl, -0.2), cuff: U.shade(sl, -0.32)
    };
  };
  // Мініатюри косметики для гардероба
  S.cosmeticIcon = (slot, id) => {
    const key = 'cos|' + slot + '|' + id;
    let c = iconCache.get(key);
    if (c) return c;
    if (slot === 'bobber') {
      const [bc, bg] = U.canvas(12, 14);
      S.drawBobber(bg, 6, 11, id, 0);
      c = bc;
    } else {
      const spr = S.heroSprite(slot === 'hat' ? { hat: id === 'none' ? 'none' : id } : { shirt: id });
      const [hc, hg] = U.canvas(24, slot === 'hat' ? 22 : 20);
      hg.drawImage(spr, 0, slot === 'hat' ? 0 : -18);
      c = hc;
    }
    iconCache.set(key, c);
    return c;
  };
  S.cosmeticURL = (slot, id) => S.cosmeticIcon(slot, id).toDataURL();
  // Поплавці різних видів
  S.drawBobber = (g, x, y, skin, t) => {
    x = Math.round(x); y = Math.round(y);
    const P = (px, py, c) => { g.fillStyle = c; g.fillRect(px, py, 1, 1); };
    if (skin === 'duck') {
      g.fillStyle = '#1b1020'; g.fillRect(x - 3, y - 4, 7, 5); g.fillRect(x - 1, y - 7, 4, 4);
      g.fillStyle = '#ffd23f'; g.fillRect(x - 2, y - 3, 5, 3); g.fillRect(x, y - 6, 2, 3);
      P(x + 2, y - 5, '#ff8a1a'); P(x + 3, y - 5, '#ff8a1a'); P(x + 1, y - 6, '#1b1020'); P(x - 2, y - 3, '#fff2a0');
      return;
    }
    const top = { classic: '#ff3b3b', green: '#3ac05a', star: '#ffd23f', gold: '#ffd23f' }[skin] || '#ff3b3b';
    const bot = { classic: '#ffffff', green: '#ffffff', star: '#3a6fd4', gold: '#e0a820' }[skin] || '#ffffff';
    P(x, y - 6, top); P(x, y - 5, '#ffffff'); P(x, y - 4, top);
    g.fillStyle = '#1b1020'; g.fillRect(x - 2, y - 3, 5, 5);
    g.fillStyle = top; g.fillRect(x - 1, y - 3, 3, 2);
    g.fillStyle = bot; g.fillRect(x - 1, y - 1, 3, 2);
    P(x - 1, y - 3, U.shade(top, 0.4));
    if (skin === 'star') { P(x, y - 7, '#ffd23f'); P(x - 1, y - 6, '#ffd23f'); P(x + 1, y - 6, '#ffd23f'); }
    if (skin === 'gold' && Math.sin((t || 0) * 6) > 0.6) P(x + 1, y - 3, '#ffffff');
  };

  /* ================= РИБИ ================= */
  S.fishLen = (sp, w) => {
    const mul = (sp.lenMul || (sp.shape && sp.shape.lenMul) || 1);
    return Math.round(U.clamp((7 + 10 * Math.cbrt(w)) * mul, 7, sp.giant ? 78 : 56));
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

  /*
   * Анімація плавання. Кожен кадр — той самий спрайт, «вигнутий» хвилею, що біжить від голови до хвоста:
   * у риби коливається хвостова половина, у вугра й крокодила — усе тіло, у ската — «крила».
   * Художники нових істот (js/creatures.js) малюють кадри самі: черепаха гребе ластами, восьминіг ворушить щупальцями.
   *   S.PAINTERS[kind] = { paint(sp, L, frame), anim: 'custom' | 'tail' | 'body' | 'none' }
   */
  S.PAINTERS = {};
  S.FRAMES = 4;
  const ANIM_OF = { normal: 'tail', shark: 'tail', sturgeon: 'tail', eel: 'body', flat: 'flat', ray: 'wing', puffer: 'fin' };
  function bendFrame(src, style, fr) {
    const w = src.width, h = src.height;
    if (style === 'none') return src;
    const ph = (fr / S.FRAMES) * Math.PI * 2;
    let A, env, lam;
    if (style === 'body') { A = Math.max(1, Math.round(h * 0.12)); lam = Math.max(10, w * 0.55); env = (x) => 0.45 + 0.55 * (1 - x / w); }
    else if (style === 'flat') { A = 1; lam = Math.max(12, w * 0.9); env = (x) => 0.6 + 0.4 * (1 - x / w); }
    else if (style === 'wing') { A = 1; lam = Math.max(8, w * 0.7); env = () => 1; }
    else if (style === 'fin') { A = 1; lam = 999; env = (x) => (x < w * 0.3 ? 1 : 0); }
    else { const hinge = w * 0.58; A = Math.max(1, Math.round(h * 0.09)); lam = Math.max(12, w * 0.8); env = (x) => Math.pow(U.clamp((hinge - x) / hinge, 0, 1), 1.3); }
    const [c, g] = U.canvas(w, h + A * 2);
    for (let x = 0; x < w; x++) {
      const dy = Math.round(A * env(x) * Math.sin(ph + (x / lam) * Math.PI * 2));
      g.drawImage(src, x, 0, 1, h, x, A + dy, 1, h);
    }
    return c;
  }
  // Кадр анімації: fr — будь-яке ціле число (береться за модулем), flip — дзеркально (голова ліворуч)
  S.fishFrame = (sp, L, flip, fr) => {
    if (sp.junk) return S.fish(sp, L, flip);
    L = Math.round(L);
    fr = ((fr % S.FRAMES) + S.FRAMES) % S.FRAMES;
    const key = 'a|' + sp.id + '|' + L + '|' + (flip ? 1 : 0) + '|' + fr;
    let c = fishCache.get(key);
    if (c) return c;
    if (flip) {
      const src = S.fishFrame(sp, L, false, fr);
      const [fc, fg] = U.canvas(src.width, src.height);
      fg.translate(src.width, 0); fg.scale(-1, 1); fg.drawImage(src, 0, 0);
      c = fc;
    } else {
      const kind = (sp.shape && sp.shape.kind) || 'normal', P = S.PAINTERS[kind];
      if (P && P.anim === 'custom') c = P.paint(sp, L, fr);
      else if (P) c = bendFrame(P.paint(sp, L, fr), P.anim || 'tail', fr);
      else c = bendFrame(S.fish(sp, L, false), sp.shape.anim || ANIM_OF[kind] || 'tail', fr);
    }
    // кеш кадрів не росте безмежно: найстаріші кадри викидаємо (Map пам'ятає порядок додавання)
    if (fishCache.size > 2400) { let n = 600; for (const k of fishCache.keys()) { if (k[0] === 'a') fishCache.delete(k); if (--n <= 0) break; } }
    fishCache.set(key, c);
    return c;
  };
  // Група істоти для альбому й фото: акули, черепахи, крокодили, молюски, раки
  S.GROUPS = { shark: 'Акула', ray: 'Скат', turtle: 'Черепаха', croc: 'Крокодил', amphib: 'Земноводне', ceph: 'Головоногий молюск', crust: 'Ракоподібне' };
  S.groupOf = (sp) => {
    if (!sp || sp.junk || !sp.shape) return null;
    if (sp.group) return sp.group;
    const k = sp.shape.kind;
    if (k === 'shark') return 'shark';
    if (k === 'ray') return 'ray';
    if (k === 'turtle') return 'turtle';
    if (k === 'croc') return sp.shape.sub === 'salamander' ? 'amphib' : 'croc';
    if (k === 'octopus' || k === 'squid') return 'ceph';
    if (k === 'crab' || k === 'lobster') return 'crust';
    return null;
  };

  const MULTI = ['#ff4d6d', '#ffd23f', '#3ad1ff', '#63d471', '#b07aff', '#ff9a3a'];
  const RAINBOW = ['#ff4d4d', '#ffa33a', '#ffe14d', '#59d66b', '#4db8ff', '#9a6bff'];

  S.finish = (buf, cw, ch, outline) => finish(buf, cw, ch, outline);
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
    if (kind === 'ray') return paintRay(sp, L);
    if (kind === 'puffer') return paintPuffer(sp, L);
    if (S.PAINTERS[kind]) return S.PAINTERS[kind].paint(sp, L, 0);
    L = Math.max(7, L);
    const H = Math.max(3, Math.round(L * sh.h));
    const dorsal = sh.dorsal != null ? sh.dorsal : 0.22;
    const wingUp = sh.wings ? Math.ceil(L * 0.28) : 0;
    const finTop = Math.max(Math.ceil(H * Math.max(dorsal, kind === 'shark' ? 0.75 : 0)) + (sh.crown ? 5 : 2), wingUp - Math.floor(H / 2) + 2, sh.hammer ? Math.ceil(H * 0.95) + 2 : 0);
    const sturg = kind === 'sturgeon';
    const finBot = Math.ceil(H * Math.max(0.4, sh.anal || 0)) + 2;
    const pad = 2;
    const tailFrac = kind === 'eel' ? 0.03 : sh.tail != null ? sh.tail : 0.2;
    const tailLen = Math.max(2, Math.round(L * tailFrac));
    const tailExtra = Math.max(0, Math.round((H / 2) * ((sh.tailSpread || 0.95) - 1)));
    // спис марліна, «хобот», гачкувата щелепа виходять за довжину тіла
    const ext = (sh.bill ? Math.round(L * sh.bill) : 0) + (sh.saw ? Math.round(L * sh.saw) : 0) + (sh.trunk ? 3 : 0) + (sh.hookJaw ? 1 : 0) + (sh.hammer ? 2 : 0);
    const cw = L + pad * 2 + ext;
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
      if ((kind === 'shark' || sturg) && u > 0.8) p *= 1 - ((u - 0.8) / 0.2) * (sturg ? 0.85 : 0.7);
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
        if (kind === 'shark' || sturg) { up *= 1.35; dn *= 0.55; }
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
    const ds = sh.dStart != null ? sh.dStart : sturg ? 0.12 : 0.35, de = sh.dEnd != null ? sh.dEnd : sturg ? 0.26 : 0.72;
    for (let i = 0; i < bodyLen; i++) {
      const u = (i + 0.5) / bodyLen;
      let s0 = ds, s1 = de;
      if (kind === 'flat') { s0 = 0.06; s1 = 0.92; }
      if (u < s0 || u > s1) continue;
      const k = (u - s0) / (s1 - s0);
      let hd;
      if (kind === 'shark') hd = H * 0.75 * (k < 0.35 ? k / 0.35 : Math.pow(1 - (k - 0.35) / 0.65, 1.5));
      else if (kind === 'flat') hd = 1.5;
      else if (sh.sail) hd = H * dorsal * Math.pow(Math.sin(Math.PI * Math.min(1, k * 0.85 + 0.1)), 0.35) * (0.7 + 0.3 * k);
      else hd = H * (sturg ? 0.3 : dorsal) * Math.pow(Math.sin(Math.PI * k), 0.6);
      if (sh.spiky && i % 2 === 1) hd = Math.max(0, hd - 1.5);
      const top = Math.round(cy - halfAt[i]);
      const n = Math.round(hd);
      for (let j = 1; j <= n; j++) {
        let c = j === n ? U.shade(dcol, 0.15) : dcol;
        if (sh.sail) { c = j % 2 ? dcol : U.shade(dcol, 0.25); if (U.hash(x0 + i, j, 31) < 0.14) c = U.hash(i, j, 32) < 0.5 ? '#ff6a5a' : '#6ac0ff'; }
        set(x0 + i, top - j, c);
      }
      if (sh.anal) {
        const bot = Math.round(cy + halfAt[i]);
        const na = Math.round(H * sh.anal * Math.pow(Math.sin(Math.PI * k), 0.6));
        for (let j = 1; j <= na; j++) set(x0 + i - Math.round(j * 0.3), bot + j, j === na ? U.shade(finC, 0.15) : finC);
      }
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
          for (let j = 1; j <= n; j++) set(x0 + i - Math.round(j * 0.5), bot + j, j === n ? sh.finEdge || U.shade(finC, -0.15) : finC);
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
        } else if (sh.sharpBelly) {
          // чітка межа «спина — черево», як у великої білої акули
          const edge = 0.12 + Math.sin(u * 9) * 0.08;
          c = v < -0.45 ? back : v < edge ? side : belly;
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
          if (fr < st.w && v < (st.to != null ? st.to : 0.3) && u > 0.1 && u < 0.86) c = st.edge && (fr < 0.25 / st.n * 0.6 || fr > st.w - 0.25 / st.n * 0.6) ? st.edge : st.color;
        }
        if (sh.patches) { // великі плями, як у коропів кої: блоки з кроком cs
          const cs = Math.max(2, Math.round(L / 9));
          for (const pt of sh.patches) if (v < (pt.to != null ? pt.to : 0.6) && U.hash(Math.floor((x + pt.s) / cs), Math.floor((y + pt.s) / Math.max(2, cs - 1)), 113 + pt.s) < pt.th) c = pt.c;
        }
        if (sh.spots) {
          const sp2 = sh.spots;
          if (v < (sp2.to != null ? sp2.to : 0.45) && U.hash(x, y, 7) < sp2.d && u < 0.9) {
            c = sp2.color === 'multi' ? MULTI[Math.floor(U.hash(x, y, 99) * MULTI.length)] : sp2.color;
          }
        }
        if (sh.grid && v < 0.35 && u > 0.08 && u < 0.92) { // китова акула: білі цятки й смужки «шахівницею»
          const gx = Math.round(u * bodyLen), gy = Math.round(v * half);
          if (gx % 4 === 0 && (gy & 1) === 0) c = sh.grid; else if (u < 0.6 && gx % 4 === 2 && Math.abs(gy) % 4 === 1) c = sh.grid;
        }
        if (sh.headColor && u > 0.8 && v < 0.55) c = dith && u < 0.83 ? c : sh.headColor;
        if (sh.rearColor && u < 0.42 && v > -0.75 && U.hash(x, y, 41) < (0.42 - u) / 0.3) c = sh.rearColor;
        if (sh.hlines && u > 0.08 && u < 0.84 && (Math.abs(v + 0.4) < 0.09 || Math.abs(v + 0.05) < 0.09 || Math.abs(v - 0.3) < 0.08)) c = sh.hlines;
        if (sh.blotch && Math.hypot((u - 0.68) * bodyLen, v * half) < Math.max(1, H * 0.12)) c = sh.blotch;
        if (sh.ocelli && v > 0.35 && v < 0.75 && u < 0.62 && u > 0.08 && Math.round(u * bodyLen) % 5 === 0) c = '#1a1a1a';
        if (sh.scales && v > -0.5 && v < 0.45) {
          const per = sh.bigScales ? 4 : 3;
          if ((x + ((Math.floor(y / 2)) & 1) * 2) % per === 0 && (y & 1) === 0) c = U.shade(c, sh.bigScales ? -0.16 : -0.1);
        }
        if (v < -0.8) c = U.shade(c, 0.14);
        else if (v > 0.82) c = U.shade(c, -0.14);
        // відблиск уздовж спини: тіло виглядає об'ємним
        else if (L >= 16 && kind !== 'flat' && Math.abs(v + 0.6) < 0.09 && u > 0.2 && u < 0.86 && ((x + y) & 1)) c = U.shade(c, sh.sheen != null ? sh.sheen : 0.2);
        // зябра
        if (kind === 'shark') {
          for (const gu of [0.7, 0.74, 0.78]) if (Math.abs(u - gu) < 0.5 / bodyLen && Math.abs(v) < 0.5) c = U.shade(c, -0.3);
        } else if (kind !== 'eel' && kind !== 'flat' && Math.abs(u - 0.74) < 0.55 / bodyLen && Math.abs(v) < 0.62) c = U.shade(c, -0.25);
        set(x, y, c);
      }
    }
    // --- «павине око» біля хвоста
    if (sh.ocellus) {
      const ox = x0 + Math.max(1, Math.round(bodyLen * 0.05)), r = Math.max(1, Math.round(H * 0.16));
      for (let yy = -r - 1; yy <= r + 1; yy++) for (let xx = -r - 1; xx <= r + 1; xx++) {
        const d = Math.hypot(xx, yy);
        if (d <= r) set(ox + xx, cy + yy, '#1a1a1a'); else if (d <= r + 1.1) set(ox + xx, cy + yy, '#ff8a2a');
      }
    }
    // --- «крила» летючої риби (великі грудні плавці)
    if (sh.wings) {
      const ip = Math.round(bodyLen * 0.7), wl = Math.round(bodyLen * 0.55);
      for (let j = 0; j < wl; j++) {
        const up = Math.round(j * 0.5) + 1;
        for (let k = 0; k <= up; k++) set(x0 + ip - j, cy - 1 - k, k === up ? U.shade(finC, 0.35) : (j + k) % 3 ? finC : U.shade(finC, 0.2));
      }
    }
    // --- кістяні щитки й вусики осетрових
    if (sturg) {
      for (let i = 2; i < bodyLen - 3; i += 3) {
        set(x0 + i, Math.round(cy - halfAt[i] * 0.85), '#efe6cc');
        set(x0 + i + 1, Math.round(cy + halfAt[i] * 0.2), '#d8ceb4');
      }
      const nx = x0 + bodyLen - 4, ny = Math.round(cy + halfAt[bodyLen - 4] * 0.6);
      set(nx, ny + 1, '#c8b890'); set(nx - 2, ny + 1, '#c8b890'); set(nx, ny + 2, '#c8b890'); set(nx - 2, ny + 2, '#c8b890');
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
    const my = sh.upMouth ? Math.round(cy - halfAt[bodyLen - 1] * 0.5) : Math.round(cy + halfAt[bodyLen - 1] * 0.2 + (kind === 'shark' ? 1 : 0));
    set(nose, my, U.shade(back, -0.4));
    if (L >= 30) set(nose - 1, my, U.shade(back, -0.4));
    if (sh.upMouth) { set(nose, my - 1, U.shade(back, -0.2)); set(nose - 1, my + 1, U.shade(back, -0.4)); }
    // --- зуби хижаків
    if (sh.teeth && L >= 14) for (let k = 1; k <= Math.max(2, Math.round(L / 14)); k++) { set(nose - k * 2 + 1, my - 1, '#ffffff'); set(nose - k * 2, my + 1, '#f4f4ec'); }
    // --- спис марліна
    if (sh.bill) {
      const bl = Math.round(L * sh.bill), by = Math.round(cy - halfAt[bodyLen - 1] * 0.15);
      for (let k = 1; k <= bl; k++) { set(nose + k, by, k < bl - 1 ? U.shade(back, -0.1) : U.shade(back, 0.2)); if (k < bl * 0.4) set(nose + k, by + 1, U.shade(back, 0.15)); }
      set(nose + 1, my + 1, U.shade(back, -0.4));
    }
    // --- молот: голова-«крило» з очима на кінцях
    if (sh.hammer) {
      const hx0 = nose - Math.max(3, Math.round(bodyLen * 0.09)), hh2 = Math.round(H * 0.9), lo2 = Math.round(H * 0.5);
      for (let k = hx0; k <= nose + 1; k++) {
        const tk = (k - hx0) / Math.max(1, nose + 1 - hx0), top = Math.round(cy - hh2 * (0.55 + 0.45 * Math.min(1, tk * 1.6))), bot = Math.round(cy + lo2 * (0.7 + 0.3 * tk));
        for (let y = top; y <= bot; y++) {
          const vv = (y - cy) / hh2;
          set(k, y, y === top ? U.shade(back, 0.18) : vv < -0.25 ? back : vv < 0.15 ? side : belly);
        }
      }
      set(nose, cy - hh2 + 1, '#121212'); set(nose - 1, cy - hh2 + 1, '#121212'); set(nose, cy - hh2 + 2, '#f4f4f0');
      set(nose, cy + lo2 - 1, U.shade(side, -0.35));
    }
    // --- пила риби-пилоноса: довгий ріст із зубцями
    if (sh.saw) {
      const sl = Math.round(L * sh.saw), sy = Math.round(cy + halfAt[bodyLen - 1] * 0.1);
      for (let k = 1; k <= sl; k++) {
        set(nose + k, sy, U.shade(back, 0.15)); set(nose + k, sy + 1, U.shade(belly, -0.1));
        if (k % 3 === 0 && k < sl) { set(nose + k, sy - 1, '#f4f0e0'); set(nose + k, sy + 2, '#f4f0e0'); }
      }
    }
    // --- «хобот» риби-слона
    if (sh.trunk) { const tc = U.shade(back, 0.1); set(nose + 1, my, tc); set(nose + 2, my + 1, tc); set(nose + 3, my + 2, tc); set(nose + 3, my + 3, U.shade(tc, -0.2)); }
    // --- гачкувата щелепа лосося на нересті
    if (sh.hookJaw) { set(nose + 1, my - 1, U.shade(sh.headColor || back, -0.2)); set(nose + 1, my, U.shade(sh.headColor || back, -0.3)); set(nose, my + 1, '#f0e0d0'); }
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

  // Скат: вигляд згори — ромбоподібне «крило» і довгий хвіст з шипом
  function paintRay(sp, L) {
    const sh = sp.shape;
    L = Math.max(12, L);
    const bw = Math.round(L * 0.62), bh = Math.round(L * 0.52);
    const tail = L - bw;
    const cw = L + 4 + (sh.manta ? Math.round(bh * 0.1) + 1 : 0), ch = bh + 4;
    const buf = new Array(cw * ch).fill(null);
    const set = (x, y, c) => { x = Math.round(x); y = Math.round(y); if (x >= 0 && y >= 0 && x < cw && y < ch) buf[y * cw + x] = c; };
    const x0 = 2 + tail, cy = 2 + Math.floor(bh / 2);
    for (let i = 0; i < bw; i++) {
      const u = i / (bw - 1);
      const half = (bh / 2) * (u < 0.55 ? Math.pow(u / 0.55, 0.8) : Math.pow((1 - u) / 0.45, 0.9)) + 0.6;
      for (let y = Math.round(cy - half); y <= Math.round(cy + half); y++) {
        const v = (y - cy) / half;
        let c = Math.abs(v) > 0.75 ? sh.back : sh.side;
        if (sh.ringSpots) { // скат-моторо: помаранчеві «очка» в темній облямівці
          const gx = (x0 + i) % 6, gy = (y + ((x0 + i) / 6 | 0) * 3) % 6;
          if (Math.abs(v) < 0.8 && u > 0.08 && u < 0.92) { if (gx === 2 && gy === 2) c = sh.ringSpots[0]; else if (Math.abs(gx - 2) + Math.abs(gy - 2) === 1) c = sh.ringSpots[1]; }
        } else if (U.hash(x0 + i, y, 9) < sh.spots.d && Math.abs(v) < 0.8) c = sh.spots.color;
        if (sh.manta && Math.abs(v) > 0.22 && Math.abs(v) < 0.62 && Math.abs(u - 0.62 - (Math.abs(v) - 0.4) * 0.35) < 0.07) c = U.mix ? U.mix(sh.back, sh.belly, 0.55) : sh.belly; // світлі «плечові» плями манти
        if (v < -0.8) c = U.shade(c, 0.1);
        else if (Math.abs(v + 0.45) < 0.1 && ((i + y) & 1)) c = U.shade(c, 0.12);
        set(x0 + i, y, c);
      }
    }
    if (sh.manta) { // головні плавці-«роги» манти
      const hx = x0 + bw - 1;
      for (let k = 0; k < Math.max(2, Math.round(bh * 0.18)); k++) { set(hx + 1 + (k >> 1), cy - 2 - k, sh.back); set(hx + 1 + (k >> 1), cy + 2 + k, sh.back); }
    }
    for (let i = 0; i < tail; i++) set(2 + i, cy, i % 3 ? sh.fin : U.shade(sh.fin, -0.2));
    set(2 + Math.round(tail * 0.6), cy - 1, '#e8e0d0');
    const ex = x0 + Math.round(bw * 0.72);
    set(ex, cy - 2, '#121212'); set(ex, cy + 2, '#121212');
    return finish(buf, cw, ch, U.shade(sh.back, -0.6));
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
    fullscreen: [['oooo..oooo', 'oWWo..oWWo', 'oWo....oWo', 'oo......oo', '..........', '..........', 'oo......oo', 'oWo....oWo', 'oWWo..oWWo', 'oooo..oooo']],
    // погода
    w_sun: [['....y.....', '.y..y..y..', '..oYYYo...', '.oYWYYYo..', 'yoYYYYYoy.', '.oYYYYyo..', '..oYYyo...', '.y..y..y..', '....y.....', '..........'], { y: '#ffe680' }],
    w_moon: [['...oooo...', '..oYYYYo..', '.oYYYoo...', '.oYYo.....', '.oYYo.....', '.oYYo.....', '.oYYYoo...', '..oYYYYo..', '...oooo...', '..........'], { Y: '#f4eec8' }],
    w_cloud: [['..........', '...ooo....', '..oWWWoo..', '.oWWWWWWo.', 'oWWWWWWWWo', 'oWWWWWWWSo', '.oSSSSSSo.', '..oooooo..', '..........', '..........']],
    w_rain: [['...ooo....', '..oWWWoo..', '.oWWWWWWo.', 'oWWWWWWWWo', 'oSSSSSSSSo', '.oooooooo.', '..E..E..E.', '.E..E..E..', '..E..E....', '..........']],
    w_storm: [['...ooo....', '..oSSSoo..', '.oSSSSSSo.', 'oSSSSSSSSo', 'ossssYssso', '.ooooYYoo.', '....YY....', '...YY.....', '....Y.....', '...Y......']],
    w_fog: [['..........', '.SSSSSSS..', '..........', '...SSSSSSS', '..........', 'SSSSSSS...', '..........', '..SSSSSSSS', '..........', '..........']],
    w_snow: [['....W.....', '.W..W..W..', '..W.W.W...', '...WWW....', 'WWWWWWWWW.', '...WWW....', '..W.W.W...', '.W..W..W..', '....W.....', '..........']],
    w_wind: [['..........', '......oo..', 'WWWWWWW.o.', '.......o..', '.WWWWWWWW.', '..........', 'WWWWWW.o..', '......o...', '..........', '..........']],
    // кейси (12x9)
    case_wood: [['.oooooooooo.', 'oCCwCCCCwCCo', 'oCCwCCCCwCCo', 'oooooYYooooo', 'oCCwCYyCwCCo', 'oCCwCCCCwCCo', 'oCCwCCCCwCCo', 'owwwwwwwwwwo', 'oooooooooooo'], { C: '#a8682f', w: '#7a4a24' }],
    case_silver: [['.oooooooooo.', 'oCCwCCCCwCCo', 'oCCwCCCCwCCo', 'oooooYYooooo', 'oCCwCYyCwCCo', 'oCCwCCCCwCCo', 'oCCwCCCCwCCo', 'owwwwwwwwwwo', 'oooooooooooo'], { C: '#c4ccd8', w: '#7a8494', Y: '#4da3ff', y: '#2a6ad0' }],
    case_gold: [['.oooooooooo.', 'oCCwCCCCwCCo', 'oCCwCCCCwCCo', 'oooooYYooooo', 'oCCwCYyCwCCo', 'oCCwCCCCwCCo', 'oCCwCCCCwCCo', 'owwwwwwwwwwo', 'oooooooooooo'], { C: '#f2c94c', w: '#b8781a', Y: '#ff5d8f', y: '#c23a68' }],
    // бусти
    b_luck: [['....oo....', '...oWWo...', '....oo....', '...oGGo...', '..oGGGGo..', '.oGWGGGGo.', '.oGGGGGGo.', '.oGGGGgGo.', '..oggggo..', '...oooo...']],
    b_coins: [['..oooooo..', '.oYYYYYYo.', 'oYWYYYYYyo', 'oYWoYYoYyo', 'oYYYooYYyo', 'oYYYooYYyo', 'oYYoYYoYyo', 'oYYYYYYyyo', '.oyyyyyyo.', '..oooooo..']],
    b_reel: [['..oooooo..', '.oSSSSSSo.', 'oSsSSSSsSo', 'oSSoooSSSo', 'oSSoKoSSSo', 'oSSoooSSoo', 'oSsSSSSsoY', '.oSSSSSSoY', '..oooooo..', '..........']],
    b_bite: [['..........', '.oooooooo.', 'oRRRooBBBo', 'oRRo..oBBo', 'oRRo..oBBo', 'oRRo..oBBo', 'oWWo..oWWo', 'oWWo..oWWo', '.oo....oo.', '..........']],
    flag: [['oo........', 'oRRRRRoo..', 'oRWWRRRRo.', 'oRRWRRRRo.', 'oRRRRRRoo.', 'oRRoooo...', 'oo........', 'oo........', 'oo........', 'oo........']],
    list: [['.oooooooo.', 'oPPPPPPPPo', 'oPKKKKKPPo', 'oPPPPPPPPo', 'oPKKKKPPPo', 'oPPPPPPPPo', 'oPKKKKKKPo', 'oPPPPPPPPo', 'oPPPPPPPPo', '.oooooooo.'], { K: '#6a5a4a' }],
    hanger: [['....oo....', '...o..o...', '......o...', '.....o....', '....o.....', '...oWWo...', '..oWWWWo..', '.oWWWWWWo.', 'oWWWWWWWWo', 'oooooooooo']],
    // наживки й приманки
    bt_motyl: [['..........', '.oo....oo.', 'oRRo..oRRo', 'oRo..oRro.', '.oRooRRo..', '..oRRRo...', '..oRro.oo.', '.oRo..oRRo', 'oRo....oRo', '.o......o.']],
    bt_perlovka: [['..........', '..........', '....oo....', '...oPPo...', '..oPPoPo..', '.oPoPPoPo.', 'oPPoPoPPPo', 'oPoPPPoPPo', '.oooooooo.', '..........']],
    bt_tisto: [['..........', '...oooo...', '..oPPPPo..', '.oPWPPPPo.', '.oPPPPyPo.', '.oPPyPPPo.', '.oPPPPPyo.', '..oyPPyo..', '...oooo...', '..........']],
    bt_vertushka: [['.oo.......', 'oSSo......', 'oSWSo.....', '.oSSo.....', '..oooo....', '...oKKo...', '....oRRo..', '.....oKKo.', '......oo.o', '.......ooo']],
    bt_vibro: [['..........', '......ooo.', 'oo.ooooSSo', 'oOoOOOOSWo', '.oOOOOOSSo', 'oOoQQQQSSo', 'oo.ooooooo', '.......o..', '.......o.o', '.......ooo'], { O: '#ff9a3a', Q: '#c85a1a' }],
    bt_boili: [['..........', '.oooo.....', 'oDDdDo....', 'oDWDDdo...', 'oDDDDdoooo', '.oddddoDDo', '.oooooDWDo', '.....oDDdo', '......oooo', '..........'], { D: '#d8a040', d: '#a8701a' }],
    bt_zhyvets: [['..........', '..........', '.oo..oooo.', 'oSSooSSSSo', '.oSSSSSWKo', 'oSSoossSSo', '.oo..oooo.', '..........', '..........', '..........']],
    bt_mushka: [['.....oo...', '....oYYo..', '...oYwYo..', '..oCCCo...', '.oCCCo....', '.oCwo.....', '..oo..o...', '....o.o...', '....ooo...', '..........']],
    bt_nereis: [['..........', '.oo.......', 'oRro......', '.oRRo.....', '..orRo....', '...oRrooo.', '....oRrRro', '.....ooRo.', '.......o..', '..........']],
    bt_pechinka: [['..........', '...ooooo..', '..orrrrRo.', '.orRrrrrRo', '.orrrRrrro', '.orrrrrRro', '..orRrrro.', '...ooooo..', '..........', '..........']],
    squid: [['....oo....', '...oWWo...', '..oWWWWo..', '..oWpWWo..', '..oWWpWo..', '..oKWWKo..', '..oWWWWo..', '.oWoWoWoo.', 'oWo.Wo.oWo', '.o..o...o.']],
    bt_pilker: [['....oo....', '...oSWo...', '...oSSo...', '...oSWo...', '...oSSo...', '...oSSo...', '...oRRo...', '....oo....', '..o.oo.o..', '..ooo.ooo.']],
    bt_sardina: [['..........', '.oo.......', 'oBBoooooo.', '.oBBBBBBWo', '.oSSSSSSKo', 'oSSoooooo.', '.oo.......', '..........', '..........', '..........']],
    bt_zhabka: [['..........', '.oo....oo.', 'oYGo..oGYo', '.oGGGGGGo.', 'oGGGGGGGGo', 'oGYGGGGYGo', '.oGGGGGGo.', 'oGo.oo.oGo', 'oo......oo', '..........']],
    bt_popper: [['..........', '..........', '.ooooooo..', 'oWWWWWWWoo', 'oWWWKWWRRo', 'oSSSSSSRRo', '.ooooooooo', '..o...o...', '.ooo.ooo..', '..........']],
    bt_trophy: [['.......ooo', '........oo', '.ooooooooo', 'oBBBBBBBWo', 'oSSSSSSSKo', 'oSSSSSSSSo', '.ooooooooo', '.oo.....o.', 'oSo....oo.', '.o.....o..']],
    bt_ikra: [['..oo......', '.oQOo.oo..', '.oOOooQOo.', '..oo.oOOo.', '...oo.oo..', '..oQOo.oo.', '..oOOooQOo', '...oo.oOOo', '.......oo.', '..........'], { O: '#ff6a2a', Q: '#ffc04a' }],
    bt_troll: [['...oooo...', '..oBBBBo..', '..oBWBBo..', '..oBBBBo..', '..oppppo..', '.oppppppo.', '.opopopop.', 'opo.p.opo.', 'p.p.p.p.p.', '..........']],
    bt_krab: [['..........', '.oo....oo.', 'oRo....oRo', 'oRRo..oRRo', '.ooooooooo', 'oRRRRRRRRo', 'oRWKRRKWRo', '.oRRRRRRo.', 'o.o.oo.o.o', '..........'], { R: '#e8603a' }],
    bt_myaso: [['..........', '...oooo...', '..oRRRRo..', '.oRRWRRRo.', 'oRRRRRrRRo', 'oRrRRRRRWo', 'oRRRRrRRWo', '.oRRRRRWo.', '..ooooooo.', '..........'], { R: '#c83a3a', r: '#8a1a1a', W: '#f4e0d0' }],
    bt_kryl: [['..........', '.o.o......', '..o.o.....', '.oPPPPo...', 'oPWKPPPPo.', '.oPPPPPPPo', '..o.o.oPPo', '.......oPo', '........o.', '..........'], { P: '#ff8a6a' }],
    bt_frukty: [['....g.....', '...ogo....', '..oRRRo...', '.oRWRRRo..', '.oRRRRro..', '..orrro.oo', '...ooo.oYo', '......oYyo', '.......oo.', '..........']],
    gb_sweet: [['..........', '...oooo...', '..oYyYYo..', '.oyYYyYyo.', '.oYyYYYYo.', '.oYYyYyYo.', '..oyYYyo..', '...oooo...', '.y.....y..', '....y.....']],
    gb_chum: [['..........', '..oooooo..', '.orRrRrRo.', '.oSSSSSSo.', '.oSWSSSSo.', '..oSSSSo..', '..oSSSSo..', '..oSSSSo..', '...oooo...', '..........']],
    passport: [['.oooooooo.', 'obbbbbbbbo', 'obbYYYYbbo', 'obYbYYbYbo', 'obYYYYYYbo', 'obYbYYbYbo', 'obbYYYYbbo', 'obbbbbbbbo', 'obbYYYYbbo', '.oooooooo.']],
    globe: [['...oooo...', '..oBGGBo..', '.oBBGGBBo.', 'oGGBBBGGBo', 'oBGGBBBGGo', 'oBBGGBBBBo', 'oBBBGGBBBo', '.oBBGGBBo.', '..oBBBBo..', '...oooo...']],
    mg_quiz: [['.oooooooo.', 'oWWWWWWWWo', 'oWWBBBBWWo', 'oWBWWWWBWo', 'oWWWWWBWWo', 'oWWWWBWWWo', 'oWWWWWWWWo', 'oWWWWBWWWo', '.ooooooooo', '..oo......']],
    mg_sonar: [['oooooooooo', 'oKKKKKKKKo', 'oKGGGGGGKo', 'oKKGGGGKKo', 'oKKKGGKKKo', 'oKYKKKKKKo', 'oKKKKKGKKo', 'oKKKKKKKKo', 'oooooooooo', '...oooo...']],
    mg_gulls: [['..........', '.oo....oo.', 'oWWo..oWWo', '.oWWooWWo.', '..oWWWWoYo', '...oWWWWo.', '....oooo..', '..........', 'oBBBBBBBBo', 'oooooooooo']],
    chat: [['..........', '.oooooooo.', 'oWWWWWWWWo', 'oWWWWWWWWo', 'oWoWoWoWWo', 'oWWWWWWWWo', '.oooWWoooo', '...oWo....', '...oo.....', '..........']],
    users: [['..oo...oo.', '.oSSo.oSSo', '.oSSo.oSSo', '..oo...oo.', '.oBBo.oRRo', 'oBBBBoRRRo', 'oBBBBoRRRo', 'oBBBBoRRRo', '..........', '..........'], { S: '#f2c4a0' }],
    restart: [['...oooo.o.', '.ooWWWWoWo', 'oWWooooWWo', 'oWo...oWWo', 'oWo..ooooo', 'oWo.......', 'oWo....oo.', '.oWo..oWo.', '..oWWWWo..', '...oooo...'], { W: '#9ae6ff' }],
    pause: [['..........', '.oooo.oooo', '.oWWo.oWWo', '.oWWo.oWWo', '.oWWo.oWWo', '.oWWo.oWWo', '.oWWo.oWWo', '.oWWo.oWWo', '.oooo.oooo', '..........']],
    // міні-ігри
    joy: [['..........', '.oooooooo.', 'oKKKKKKKKo', 'oKWKKKRKKo', 'oWWWKRKRKo', 'oKWKKKRKKo', 'oKKKKKKKKo', '.oo....oo.', '..........', '..........'], { K: '#4a4a5e' }],
    mg_cast: [['oooooooooo', 'o........o', 'o.RRRRRR.o', 'o.RWWWWR.o', 'o.RWYYWR.o', 'o.RWYYWR.o', 'o.RWWWWR.o', 'o.RRRRRR.o', 'o........o', 'oooooooooo'], { '.': null }],
    mg_net: [['.oooo.....', 'oSSSSo....', 'oS.S.So...', 'oSS.SSo...', 'oS.S.So...', '.oSSSSo...', '..oooCo...', '.....oCo..', '......oCo.', '.......oo.'], { S: '#c8ccd8', C: '#8a5a2a' }],
    mg_worm: [['..........', '.....ooo..', '....oPPPo.', '....oPoPo.', '.oo.oPo...', 'oPPooPo...', 'oPoPPPo...', 'oPo.ooo...', 'CCCCCCCCCC', 'cccccccccc'], { P: '#ff9ab0', C: '#5aa84a', c: '#6a4a2a' }],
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
    // котушка свого типу: безінерційна знизу, мультиплікатор зверху, кругла — на п'ятці
    const kind = (rod.spec && rod.spec.reel) || 'spin';
    g.fillStyle = '#1b1020';
    if (kind === 'multi') { g.fillRect(2, 6, 4, 3); g.fillStyle = col.reel; g.fillRect(3, 6, 2, 2); }
    else if (kind === 'fly' || kind === 'inert') { g.fillRect(0, 8, 4, 4); g.fillStyle = col.reel; g.fillRect(1, 9, 2, 2); }
    else { g.fillRect(3, 9, 4, 3); g.fillStyle = col.reel; g.fillRect(4, 10, 2, 1); g.fillStyle = '#e8e8f0'; g.fillRect(6, 10, 1, 1); }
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

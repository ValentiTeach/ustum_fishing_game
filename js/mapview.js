/*
 * Піксельна мапа світу й мапа України.
 *  - Обриси суходолу — з Natural Earth (js/worldmap.js), розфарбовані за природними зонами:
 *    криги, тундра, тайга, ліси, степи, пустелі, джунглі. Україна — у кольорах прапора.
 *  - Справжня межа дня й ночі за поточним часом (сонце рухається разом із реальним годинником).
 *  - Мітки локацій, вибір місця, переліт літачком, відстань у кілометрах.
 *  - Паспорт рибалки: штампи регіонів, де ти вже порибалив.
 */
(function () {
  'use strict';
  const G = window.G, U = G.U;
  const SV = () => G.save.data;

  function decode(M) {
    const m = new Uint8Array(M.w * M.h);
    let i = 0;
    for (const row of M.rows.split('|')) for (const run of row.split(',')) { const v = +run[0], n = parseInt(run.slice(1), 36); m.fill(v, i, i + n); i += n; }
    return m;
  }
  const VIEWS = { world: G.WMAP, ua: G.UAMAP };
  const masks = {};
  const maskOf = (k) => masks[k] || (masks[k] = decode(VIEWS[k]));
  const toXY = (V, ll) => [((ll[1] - V.lon0) / (V.lon1 - V.lon0)) * V.w, ((V.lat0 - ll[0]) / (V.lat0 - V.lat1)) * V.h];
  const toLL = (V, x, y) => [V.lat0 - ((y + 0.5) / V.h) * (V.lat0 - V.lat1), V.lon0 + ((x + 0.5) / V.w) * (V.lon1 - V.lon0)];
  // відстань по поверхні Землі (км)
  G.distKm = (a, b) => {
    const r = Math.PI / 180, dLa = (b[0] - a[0]) * r, dLo = (b[1] - a[1]) * r;
    const h = Math.sin(dLa / 2) ** 2 + Math.cos(a[0] * r) * Math.cos(b[0] * r) * Math.sin(dLo / 2) ** 2;
    return Math.round(12742 * Math.asin(Math.sqrt(h)));
  };

  /* ---------- природні зони ---------- */
  const inBox = (lat, lon, la0, la1, lo0, lo1) => lat >= la0 && lat <= la1 && lon >= lo0 && lon <= lo1;
  const DESERTS = [[15, 32, -17, 35], [12, 31, 35, 60], [-32, -20, 117, 145], [37, 46, 88, 112], [-28, -19, 15, 25], [28, 37, -118, -104], [24, 32, 60, 72], [-26, -18, -71, -68]];
  function biome(lat0, lon0) {
    // межі природних зон трохи «розмиті» шумом, щоб не було прямокутників
    const lat = lat0 + (U.fbm(lon0 * 0.11 + lat0 * 0.53, 11, 2) - 0.5) * 7, lon = lon0 + (U.fbm(lat0 * 0.13 + lon0 * 0.41, 23, 2) - 0.5) * 9;
    const a = Math.abs(lat);
    if (lat < -60 || (lat > 59 && lon > -75 && lon < -12) || lat > 74) return ['#eef4f8', '#d8e2ea'];
    if (a > 63) return ['#a8b4a0', '#94a08c'];
    if (a > 52) return ['#3e6e50', '#4a7a5a'];
    for (const b of DESERTS) if (inBox(lat, lon, b[0], b[1], b[2], b[3])) return ['#e8cf94', '#d8bc80'];
    if (a < 11 && !(lon > 35 && lon < 52)) return ['#2a7034', '#347a3a'];
    if ((lat > -20 && lat < 17 && lon > -18 && lon < 50) || (lat > -25 && lat < -10 && lon > -60 && lon < -40)) return ['#a8b25a', '#98a24a'];
    if (lat > 44 && lat < 52 && lon > 30 && lon < 80) return ['#b8c46a', '#a8b45a']; // степи
    return ['#5a9e48', '#4e9040'];
  }

  /* ---------- статична основа мапи ---------- */
  const bases = {};
  function base(k) {
    if (bases[k]) return bases[k];
    const V = VIEWS[k], m = maskOf(k), w = V.w, h = V.h;
    const pb = U.pixbuf(w, h);
    const at = (x, y) => (x < 0 || y < 0 || x >= w || y >= h ? 0 : m[y * w + x]);
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      const v = m[y * w + x], [lat, lon] = toLL(V, x, y);
      const d = U.hash(x, y, 17) < 0.5;
      let c;
      if (!v) {
        const coast = at(x - 1, y) || at(x + 1, y) || at(x, y - 1) || at(x, y + 1);
        const near = coast || at(x - 2, y) || at(x + 2, y) || at(x, y - 2) || at(x, y + 2);
        c = coast ? '#5aa0dc' : near ? (d ? '#4a8ccc' : '#3e7ec0') : (k === 'world' && (x + y * 3) % 30 === 0 ? '#3a74b8' : d && U.hash(x >> 2, y >> 2, 4) < 0.3 ? '#2e66aa' : '#2a5ea2');
      } else if (v === 2) {
        // Україна в кольорах прапора: синє небо над жовтою пшеницею
        const V2 = VIEWS[k], midLat = k === 'world' ? 48.6 : 48.2;
        c = lat > midLat ? (d ? '#3a6fd8' : '#4a7ee4') : (d ? '#ffd23f' : '#f6c832');
        if (k === 'ua' && (!at(x - 1, y) || !at(x + 1, y) || !at(x, y - 1) || !at(x, y + 1) || at(x - 1, y) === 1 || at(x + 1, y) === 1 || at(x, y - 1) === 1 || at(x, y + 1) === 1)) c = '#1e3e8a';
        void V2;
      } else {
        const b = k === 'ua' ? ['#9ab09a', '#8aa48a'] : biome(lat, lon);
        c = d ? b[0] : b[1];
        if (!at(x - 1, y) || !at(x + 1, y) || !at(x, y - 1) || !at(x, y + 1)) c = U.shade(c, -0.18);
      }
      // меридіани й паралелі
      if (k === 'world' && !v && (Math.abs(((lon + 180) % 30) - 0) < 0.6 || Math.abs(lat % 30) < 0.6) && (x + y) % 2 === 0) c = '#4a80c4';
      pb.set(x, y, c);
    }
    const [cv, g] = U.canvas(w, h);
    g.drawImage(pb.toCanvas(), 0, 0);
    if (k === 'ua') {
      // річки України: Дніпро, Десна, Дунай, Дністер
      const rivers = [
        [[51.6, 30.6], [51.0, 30.5], [50.45, 30.55], [49.9, 31.2], [49.6, 32.1], [49.07, 33.4], [48.65, 34.3], [48.45, 35.05], [47.85, 35.15], [47.57, 34.4], [47.1, 33.7], [46.63, 32.6], [46.52, 31.95]],
        [[52.3, 33.2], [51.9, 32.6], [51.5, 31.3], [51.0, 30.9], [50.55, 30.6]],
        [[45.55, 28.2], [45.35, 28.8], [45.4, 29.6], [45.3, 29.8]],
        [[49.6, 23.2], [49.25, 24.6], [48.6, 26.5], [48.4, 27.8], [47.6, 28.9], [46.8, 29.6], [46.35, 30.1]]
      ];
      g.fillStyle = '#2a64c0';
      for (const r of rivers) for (let i = 0; i < r.length - 1; i++) {
        const [x0, y0] = toXY(V, r[i]), [x1, y1] = toXY(V, r[i + 1]);
        const n = Math.ceil(Math.hypot(x1 - x0, y1 - y0));
        for (let j = 0; j <= n; j++) g.fillRect(Math.round(x0 + ((x1 - x0) * j) / n), Math.round(y0 + ((y1 - y0) * j) / n), 1, 1);
      }
      // міста
      for (const [nm, ll, al] of [['Київ', [50.45, 30.52], 'left'], ['Львів', [49.84, 24.03], 'left'], ['Харків', [49.99, 36.23], 'center'], ['Одеса', [46.48, 30.73], 'right'], ['Дніпро', [48.46, 35.05], 'left']]) {
        const [x, y] = toXY(V, ll);
        g.fillStyle = '#1a1a2a'; g.fillRect(Math.round(x) - 1, Math.round(y) - 1, 3, 3);
        g.fillStyle = '#ffffff'; g.fillRect(Math.round(x), Math.round(y), 1, 1);
        const tx = al === 'left' ? Math.round(x) + 3 : al === 'right' ? Math.round(x) - 3 : Math.round(x);
        G.font.draw(g, nm, tx, Math.round(y) - (al === 'center' ? 12 : 4), { scale: 1, color: '#1a1a2a', align: al, outline: '#ffffff' });
      }
      G.font.draw(g, 'Чорне море', toXY(V, [44.3, 31.5])[0], toXY(V, [44.3, 31.5])[1] - 4, { scale: 1, color: '#cfe6ff', align: 'center' });
    }
    return (bases[k] = cv);
  }

  /* ---------- ніч за реальним часом ---------- */
  function nightMask(k) {
    const now = new Date(), V = VIEWS[k];
    const doy = Math.floor((now - new Date(now.getUTCFullYear(), 0, 0)) / 864e5);
    const dec = 23.44 * Math.sin(((2 * Math.PI) / 365) * (doy - 81)) * (Math.PI / 180);
    const subLon = (12 - (now.getUTCHours() + now.getUTCMinutes() / 60)) * 15;
    const [c, g] = U.canvas(V.w, V.h);
    g.fillStyle = '#0a1030';
    for (let y = 0; y < V.h; y++) for (let x = 0; x < V.w; x++) {
      const [lat, lon] = toLL(V, x, y);
      const la = lat * (Math.PI / 180), ha = (lon - subLon) * (Math.PI / 180);
      const cz = Math.sin(la) * Math.sin(dec) + Math.cos(la) * Math.cos(dec) * Math.cos(ha);
      const k2 = cz < -0.1 ? 1 : cz < 0.05 ? (0.05 - cz) / 0.15 : 0;
      if (k2 > 0 && U.bayer(x, y) < k2 * 0.9) g.fillRect(x, y, 1, 1);
    }
    return { c, at: Date.now() };
  }
  const nights = {};

  /* ---------- малювання та анімація ---------- */
  const mv = (G.mapView = { anim: null });
  const PLANE = ['..o....', '.ooo..o', 'ooooooo', '.ooo..o', '..o....'];
  function drawPlane(g, x, y, dir) {
    for (let r = 0; r < 5; r++) for (let c = 0; c < 7; c++) {
      if (PLANE[r][c] !== 'o') continue;
      g.fillStyle = r === 2 ? '#ffffff' : '#c8d0dc';
      g.fillRect(Math.round(x + (dir > 0 ? c - 3 : 3 - c)), Math.round(y + r - 2), 1, 1);
    }
    g.fillStyle = '#e8483b'; g.fillRect(Math.round(x + (dir > 0 ? -3 : 3)), Math.round(y - 1), 1, 1);
  }
  const clouds = [];
  for (let i = 0; i < 9; i++) clouds.push({ x: Math.random() * 300, y: 8 + Math.random() * 90, w: 5 + Math.floor(Math.random() * 7), v: 1 + Math.random() * 2 });

  mv.mount = () => {
    const cv = document.getElementById('wmapC');
    if (!cv) return;
    const k = cv.dataset.view;
    const g = cv.getContext('2d');
    g.imageSmoothingEnabled = false;
    if (!nights[k] || Date.now() - nights[k].at > 60000) nights[k] = nightMask(k);
    let last = performance.now();
    const loop = (now) => {
      if (!cv.isConnected) return;
      const dt = Math.min(0.05, (now - last) / 1000); last = now;
      const V = VIEWS[k], t = now / 1000;
      g.drawImage(base(k), 0, 0);
      g.globalAlpha = 0.42; g.drawImage(nights[k].c, 0, 0); g.globalAlpha = 1;
      // відблиски на воді
      const m = maskOf(k);
      g.fillStyle = '#9ad0ff';
      for (let i = 0; i < 40; i++) {
        const x = Math.floor(U.hash(i, Math.floor(t * 0.7 + i * 0.13), 5) * V.w), y = Math.floor(U.hash(i, 3 + Math.floor(t * 0.7 + i * 0.13), 6) * V.h);
        if (!m[y * V.w + x]) g.fillRect(x, y, 1, 1);
      }
      if (k === 'world') {
        g.fillStyle = 'rgba(255,255,255,0.75)';
        for (const c of clouds) { c.x += c.v * dt; if (c.x > V.w + 10) c.x = -12; g.fillRect(Math.round(c.x), Math.round(c.y), c.w, 1); g.fillRect(Math.round(c.x) + 1, Math.round(c.y) - 1, c.w - 3, 1); }
      }
      // переліт
      const a = mv.anim;
      if (a && a.view === k) {
        a.t += dt;
        const p = Math.min(1, a.t / a.dur);
        const e = U.easeInOut ? U.easeInOut(p) : p * p * (3 - 2 * p);
        const bend = Math.min(26, Math.hypot(a.x1 - a.x0, a.y1 - a.y0) * 0.25);
        const px = U.lerp(a.x0, a.x1, e), py = U.lerp(a.y0, a.y1, e) - Math.sin(e * Math.PI) * bend;
        g.fillStyle = '#ffffff';
        for (let j = 0; j < 30; j++) {
          const q = (e * j) / 30;
          if (j % 2) continue;
          g.fillRect(Math.round(U.lerp(a.x0, a.x1, q)), Math.round(U.lerp(a.y0, a.y1, q) - Math.sin(q * Math.PI) * bend), 1, 1);
        }
        drawPlane(g, px, py, a.x1 >= a.x0 ? 1 : -1);
        if (p >= 1 && !a.done) { a.done = true; setTimeout(a.cb, 250); }
      }
      requestAnimationFrame(loop);
    };
    requestAnimationFrame(loop);
  };

  // Переліт на мапі, потім — вхід у локацію
  mv.fly = (to, cb) => {
    const cv = document.getElementById('wmapC');
    const from = G.game.loc;
    if (!cv || !from) return cb();
    const k = cv.dataset.view, V = VIEWS[k];
    const [x0, y0] = toXY(V, from.ll), [x1, y1] = toXY(V, G.LOCS[to].ll);
    const km = G.distKm(from.ll, G.LOCS[to].ll);
    mv.anim = { view: k, x0, y0, x1, y1, t: 0, dur: U.clamp(0.8 + km / 9000, 0.9, 2.2), cb, done: false };
    G.audio.play('swish');
    const info = document.getElementById('flyInfo');
    if (info) info.textContent = 'Переліт: ' + U.fmtN(km) + ' км…';
  };

  /* ---------- розмітка екрана ---------- */
  const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const img = (src, cls) => `<img class="pix ${cls || ''}" src="${src}" alt="">`;
  const ico = (n) => G.sprites.iconURL(n);
  mv.pins = (k) => {
    const V = VIEWS[k], s = SV(), here = G.game.loc && G.game.loc.id;
    const ids = G.LOC_LIST.filter((id) => (k === 'ua' ? G.LOCS[id].region === 'ua' : true));
    return ids.map((id) => {
      const l = G.LOCS[id], [x, y] = toXY(V, l.ll);
      const own = s.locs.includes(id), locked = l.lvl > s.level;
      const st = id === here ? 'here' : own ? 'own' : locked ? 'locked' : 'open';
      return `<button class="pin ${st} ${G.ui.mapSel === id ? 'sel' : ''}" style="left:${((x / V.w) * 100).toFixed(2)}%;top:${((y / V.h) * 100).toFixed(2)}%;--rc:${G.REGIONS[l.region].color}" data-act="mapSel" data-id="${id}" title="${esc(l.name)}" aria-label="${esc(l.name)}"><i></i></button>`;
    }).join('');
  };
  mv.info = (id) => {
    const s = SV(), l = G.LOCS[id], gm = G.game;
    const sc = G.world.get(id);
    if (!sc.thumbURL) sc.thumbURL = sc.thumb.toDataURL();
    const own = s.locs.includes(id), here = gm.loc && gm.loc.id === id, locked = l.lvl > s.level;
    const all = l.fish.concat(l.boss ? [l.boss] : []);
    const got = all.filter((f) => s.album[f]).length;
    const km = gm.loc ? G.distKm(gm.loc.ll, l.ll) : 0;
    const favB = Array.from(new Set(all.flatMap((f) => G.FISH[f].fav))).slice(0, 6);
    const big = all.map((f) => G.FISH[f]).sort((a, b) => b.w[1] - a.w[1])[0];
    let action;
    if (here) action = '<span class="tag">Ти тут</span>';
    else if (own) action = `<button class="btn green" data-act="goto" data-id="${id}">${km > 1500 ? 'Летіти' : 'Їхати'}</button>`;
    else if (locked) action = `<span class="need">${img(ico('lock'))}Рівень ${l.lvl}</span>`;
    else action = `<button class="btn" data-act="buyLoc" data-id="${id}" ${s.coins < l.price ? 'disabled' : ''}>${img(ico('coin'))}Путівка ${U.fmtN(l.price)}</button>`;
    return `<img class="thumb" src="${sc.thumbURL}" alt="${esc(l.name)}">
      <div class="nm">${esc(l.name)}</div>
      <div class="place" style="color:${G.REGIONS[l.region].color}">${esc(l.place)} · ${esc(G.REGIONS[l.region].name)}</div>
      <div class="ds">${esc(G.tpl(l.desc))}</div>
      <div class="fishrow">${all.map((f) => img(G.sprites.fishURL(G.FISH[f], 18, !!s.album[f]), 'fi')).join('')}</div>
      <div class="ds">Риби: <b>${got}/${all.length}</b> · найбільша — ${esc(big.name.toLowerCase())} до ${esc(U.fmtW(big.w[1]))}${big.w[1] > 250 ? ' (потрібна вудка «Титан» чи «Марлін»)' : ''}</div>
      <div class="baitrow">${favB.map((b) => `<img class="pix" src="${G.ui.baitIcon(b)}" title="${esc(G.BAITS[b].name)}" alt="${esc(G.BAITS[b].name)}">`).join('')}</div>
      <div class="row"><span class="ds" id="flyInfo">${km && !here ? 'Відстань: ' + U.fmtN(km) + ' км' : ''}</span>${action}</div>`;
  };
  mv.passport = () => {
    const s = SV();
    const stamps = G.REGION_LIST.map((r, i) => {
      const R = G.REGIONS[r], locs = G.LOC_LIST.filter((id) => G.LOCS[id].region === r);
      const vis = locs.filter((id) => s.visited.includes(id)).length;
      const fish = Array.from(new Set(locs.flatMap((id) => G.LOCS[id].fish.concat(G.LOCS[id].boss ? [G.LOCS[id].boss] : []))));
      const got = fish.filter((f) => s.album[f]).length;
      return `<div class="stamp ${vis ? 'on' : ''}" style="--sc:${R.stamp};--rot:${((i * 37) % 13) - 6}deg"><b>${esc(R.name)}</b><span>${vis ? 'Порибалив' : 'Ще не був'}</span><small>Місць ${vis}/${locs.length} · риб ${got}/${fish.length}</small></div>`;
    }).join('');
    const n = G.REGION_LIST.filter((r) => G.LOC_LIST.some((id) => G.LOCS[id].region === r && s.visited.includes(id))).length;
    return `<div class="passport"><div class="pp-head">${img(ico('passport'))}<div><b>Паспорт рибалки · ${esc(G.heroName())}</b><span>Штампів: ${n} з ${G.REGION_LIST.length}. Збери всі — і отримаєш досягнення «Навколо світу».</span></div></div><div class="stamps">${stamps}</div></div>`;
  };
  mv.screen = (tab) => {
    if (tab === 'passport') return mv.passport();
    const k = tab === 'ua' ? 'ua' : 'world', V = VIEWS[k];
    const sel = G.ui.mapSel && G.LOCS[G.ui.mapSel] && (k === 'world' || G.LOCS[G.ui.mapSel].region === 'ua') ? G.ui.mapSel : G.game.loc.id;
    G.ui.mapSel = sel;
    const legend = '<span class="lg"><i class="here"></i>ти тут</span><span class="lg"><i class="own"></i>відкрито</span><span class="lg"><i class="open"></i>можна купити</span><span class="lg"><i class="locked"></i>замкнено</span>';
    return `<div class="mapgrid"><div><div class="wmap-wrap" style="aspect-ratio:${V.w}/${V.h}"><canvas id="wmapC" class="pix" data-view="${k}" width="${V.w}" height="${V.h}"></canvas>${mv.pins(k)}</div>
      <div class="maplegend">${legend}${k === 'world' ? '<span class="lg">тінь — де зараз ніч</span>' : ''}</div></div>
      <div class="locinfo">${mv.info(sel)}</div></div>`;
  };
})();

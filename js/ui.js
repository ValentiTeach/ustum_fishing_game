/* Інтерфейс: HUD, магазин, мапа, альбом, нагороди, фото улову, титульний екран */
(function () {
  'use strict';
  const G = window.G, U = G.U;
  const SV = () => G.save.data;
  const $ = (s, r = document) => r.querySelector(s);
  const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const ui = (G.ui = { screen: null, tab: null, albumSel: null, trophyRec: null });
  const ico = (n) => G.sprites.iconURL(n);
  const coinImg = () => `<img class="pix" src="${ico('coin')}" alt="">`;
  const BAIT_ICON = { worm: 'worm', maggot: 'maggot', corn: 'corn', shrimp: 'shrimp', twister: 'twister', spoon: 'spoon', wobbler: 'wobbler', candy: 'candy' };

  ui.init = () => {
    const stage = $('#stage');
    stage.insertAdjacentHTML('beforeend', `
      <div id="hud" hidden>
        <div class="hud-top">
          <div class="hud-left">
            <div class="chip coins px-box" id="hCoins"><img class="ico pix" src="${ico('coin')}" alt=""><span id="coinsV">0</span></div>
            <div class="chip px-box" title="Рівень"><span class="lvl-badge" id="lvV">1</span><span class="xpbar"><i id="xpFill" style="width:0"></i></span></div>
            <div class="chip loc-chip px-box" id="locName"></div>
          </div>
          <div class="hud-right">
            <button class="ibtn px-box" data-open="map" title="Мапа" aria-label="Мапа"><img class="pix" src="${ico('map')}" alt=""></button>
            <button class="ibtn px-box" data-open="album" title="Альбом риб" aria-label="Альбом риб"><img class="pix" src="${ico('book')}" alt=""></button>
            <button class="ibtn px-box" data-open="shop" title="Магазин" aria-label="Магазин"><img class="pix" src="${ico('bag')}" alt=""><i class="dot" id="shopDot" hidden></i></button>
            <button class="ibtn px-box" data-open="ach" title="Нагороди" aria-label="Нагороди"><img class="pix" src="${ico('trophy')}" alt=""></button>
            <button class="ibtn px-box" data-open="settings" title="Налаштування" aria-label="Налаштування"><img class="pix" src="${ico('gear')}" alt=""></button>
          </div>
        </div>
        <div class="hud-bottom">
          <button class="chip gear-chip px-box" data-open="gear" title="Змінити вудку чи наживку">
            <img class="ico pix" id="rodIco" alt=""><span id="rodName"></span><span class="sep">·</span>
            <img class="ico pix" id="baitIco" alt=""><span id="baitName"></span>
          </button>
        </div>
      </div>
      <div id="toasts" aria-live="polite"></div>
      <div id="modal" class="overlay" hidden>
        <div class="panel px-box" role="dialog" aria-modal="true" aria-labelledby="mTitle">
          <header><h2 id="mTitle"></h2><div class="wallet" id="mWallet"></div><button class="xbtn px-box" id="mClose" aria-label="Закрити">X</button></header>
          <nav class="tabs" id="mTabs"></nav>
          <div class="mbody" id="mBody"></div>
        </div>
      </div>
      <div id="trophy" class="overlay" hidden></div>
      <div id="wish" class="overlay" hidden></div>
      <div id="title" class="overlay" hidden></div>
    `);
    document.body.insertAdjacentHTML('beforeend', '<div id="rotate" hidden>Поверни телефон горизонтально — так гратиметься краще</div>');

    stage.addEventListener('click', (e) => {
      const b = e.target.closest('button');
      if (!b) return;
      if (b.dataset.open) { G.audio.init(); G.audio.play('click'); ui.open(b.dataset.open); }
      if (b.dataset.tab) { G.audio.play('click'); ui.tab = b.dataset.tab; ui.render(); }
      if (b.dataset.act) ui.act(b.dataset.act, b.dataset.id, b);
      b.blur();
    });
    $('#mClose').addEventListener('click', () => ui.close());
    $('#modal').addEventListener('pointerdown', (e) => { if (e.target.id === 'modal') ui.close(); });
    window.addEventListener('keydown', (e) => { if (e.code === 'Escape' && !$('#modal').hidden) ui.close(); });
    const chk = () => { $('#rotate').hidden = !(window.innerHeight > window.innerWidth * 1.1 && window.innerWidth < 900); };
    window.addEventListener('resize', chk);
    chk();
  };

  ui.blocking = () => !$('#modal').hidden || !$('#trophy').hidden || !$('#wish').hidden || !$('#title').hidden;

  /* ---------- HUD ---------- */
  ui.updateHud = (bump) => {
    const s = SV();
    if (!s || !$('#coinsV')) return;
    $('#coinsV').textContent = U.fmtN(s.coins);
    if (bump) { const c = $('#hCoins'); c.classList.remove('bump'); void c.offsetWidth; c.classList.add('bump'); }
    $('#lvV').textContent = s.level;
    const a = G.LEVELS[s.level], b = G.LEVELS[Math.min(G.MAX_LEVEL, s.level + 1)];
    $('#xpFill').style.width = (s.level >= G.MAX_LEVEL ? 100 : U.clamp(((s.xp - a) / (b - a)) * 100, 0, 100)) + '%';
    if (G.game.loc) $('#locName').textContent = G.game.loc.name;
    const rod = G.RODS[s.rod], bait = G.BAITS[s.bait];
    $('#rodIco').src = G.sprites.rodIconURL(rod);
    $('#rodName').textContent = rod.name;
    $('#baitIco').src = ico(BAIT_ICON[bait.id]);
    $('#baitName').textContent = bait.name;
    // крапка на магазині, коли є що купити
    const can = G.ROD_LIST.some((id) => !s.rods.includes(id) && G.RODS[id].lvl <= s.level && G.RODS[id].price <= s.coins) ||
      G.BAIT_LIST.some((id) => !s.baits.includes(id) && G.BAITS[id].lvl <= s.level && G.BAITS[id].price <= s.coins);
    $('#shopDot').hidden = !can;
  };

  ui.toast = (title, sub, icon) => {
    const el = document.createElement('div');
    el.className = 'toast px-box';
    el.innerHTML = `<img class="pix" src="${ico(icon || 'star')}" alt=""><div><b>${esc(title)}</b><span>${esc(sub || '')}</span></div>`;
    $('#toasts').appendChild(el);
    setTimeout(() => el.remove(), 3300);
  };

  /* ---------- модальні вікна ---------- */
  const SCREENS = {
    shop: { title: 'Магазин', tabs: [['rods', 'Вудки'], ['baits', 'Наживки'], ['ups', 'Покращення']] },
    gear: { title: 'Спорядження', tabs: [['baits', 'Наживка'], ['rods', 'Вудка']] },
    map: { title: 'Куди підемо рибалити?', tabs: null },
    album: { title: 'Альбом риб', tabs: null },
    ach: { title: 'Нагороди', tabs: null },
    settings: { title: 'Налаштування', tabs: null }
  };
  ui.open = (screen, tab) => {
    if (!$('#trophy').hidden || !$('#wish').hidden) return;
    const gs = G.game.state;
    if (gs === 'fight' || gs === 'land' || gs === 'show') { G.audio.play('deny'); G.fx.text('Спершу витягни рибу!', G.game.L.heroX, G.game.L.feetY - 40, { c: '#ffe680', size: 6 }); return; }
    ui.screen = screen;
    const def = SCREENS[screen];
    ui.tab = tab || (def.tabs ? def.tabs[0][0] : null);
    if (screen === 'album') ui.tab = ui.tab || G.game.loc.id;
    G.game.paused = true;
    G.input.reset();
    $('#modal').hidden = false;
    ui.render();
  };
  ui.close = () => {
    $('#modal').hidden = true;
    ui.screen = null;
    G.game.paused = false;
    G.input.reset();
    ui.updateHud();
  };

  ui.render = () => {
    const s = SV(), def = SCREENS[ui.screen];
    $('#mTitle').textContent = def.title;
    $('#mWallet').innerHTML = `${coinImg()}<span>${U.fmtN(s.coins)}</span>`;
    let tabs = def.tabs;
    if (ui.screen === 'album') tabs = G.LOC_LIST.map((id) => [id, G.LOCS[id].name]);
    $('#mTabs').innerHTML = tabs ? tabs.map(([id, nm]) => `<button class="tab px-box" data-tab="${id}" aria-selected="${ui.tab === id}">${esc(nm)}</button>`).join('') : '';
    $('#mTabs').hidden = !tabs;
    const body = $('#mBody');
    const scroll = body.scrollTop;
    body.innerHTML = ui['r_' + ui.screen]();
    body.scrollTop = scroll;
  };

  const bar = (v, max) => `<span class="sbar"><i style="width:${Math.round(U.clamp(v / max, 0, 1) * 100)}%"></i></span>`;
  const lockTag = (lvl) => `<span class="need"><img class="pix" src="${ico('lock')}" alt="">Рівень ${lvl}</span>`;

  function rodCard(id, mode) {
    const s = SV(), r = G.RODS[id];
    const own = s.rods.includes(id), on = s.rod === id, locked = r.lvl > s.level;
    let action;
    if (on) action = '<span class="tag">У руках</span>';
    else if (own) action = `<button class="btn green px-box" data-act="equipRod" data-id="${id}">Взяти</button>`;
    else if (mode === 'gear') return '';
    else if (locked) action = lockTag(r.lvl);
    else action = `<button class="btn px-box" data-act="buyRod" data-id="${id}" ${s.coins < r.price ? 'disabled' : ''}>${coinImg()}${U.fmtN(r.price)}</button>`;
    return `<div class="card px-box ${on ? 'on' : ''} ${locked && !own ? 'locked' : ''}">
      <div class="ic"><img class="pix" src="${G.sprites.rodIconURL(r)}" alt=""></div>
      <div><div class="nm">${esc(r.name)}</div><div class="ds">${esc(r.desc)}</div></div>
      <div class="stats">
        <span>Міцність</span>${bar(r.power, 4.2)}
        <span>Котушка</span>${bar(r.reel, 40)}
        <span>Закид</span>${bar(r.cast, 1)}
        <span>Чуйність</span>${bar(r.sens, 1.5)}
      </div>
      <div class="row"><span class="ds">Волосінь: ${Math.round(r.line / 5)} м</span>${action}</div>
    </div>`;
  }
  function baitCard(id, mode) {
    const s = SV(), b = G.BAITS[id];
    const own = s.baits.includes(id), on = s.bait === id, locked = b.lvl > s.level;
    let action;
    if (on) action = '<span class="tag">На гачку</span>';
    else if (own) action = `<button class="btn green px-box" data-act="equipBait" data-id="${id}">Взяти</button>`;
    else if (mode === 'gear') return '';
    else if (locked) action = lockTag(b.lvl);
    else action = `<button class="btn px-box" data-act="buyBait" data-id="${id}" ${s.coins < b.price ? 'disabled' : ''}>${coinImg()}${U.fmtN(b.price)}</button>`;
    const fans = G.FISH_LIST.filter((fid) => G.FISH[fid].baits.includes(id) && s.album[fid] && !G.FISH[fid].golden).map((fid) => G.FISH[fid].name);
    return `<div class="card px-box ${on ? 'on' : ''} ${locked && !own ? 'locked' : ''}">
      <div class="ic"><img class="pix" src="${ico(BAIT_ICON[id])}" alt=""></div>
      <div><div class="nm">${esc(b.name)}</div><div class="ds">${esc(b.desc)}</div></div>
      <div class="row"><span class="ds">${b.type === 'lure' ? 'Приманка: веди її, тримаючи кнопку' : 'Наживка з поплавком'}${fans.length ? '<br>Клюють: ' + esc(fans.slice(0, 4).join(', ')) + (fans.length > 4 ? '…' : '') : ''}</span>${action}</div>
    </div>`;
  }

  ui.r_shop = () => {
    const s = SV();
    if (ui.tab === 'rods') return `<div class="list">${G.ROD_LIST.map((id) => rodCard(id)).join('')}</div>`;
    if (ui.tab === 'baits') return `<div class="list">${G.BAIT_LIST.map((id) => baitCard(id)).join('')}</div>`;
    return `<div class="list">${Object.keys(G.UPGRADES).map((id) => {
      const u = G.UPGRADES[id], lv = s.upgrades[id], max = u.prices.length;
      const price = u.prices[lv];
      const pips = `<span class="pips">${u.prices.map((_, i) => `<i class="${i < lv ? 'on' : ''}"></i>`).join('')}</span>`;
      const action = lv >= max ? '<span class="tag">Максимум!</span>' : `<button class="btn px-box" data-act="buyUp" data-id="${id}" ${s.coins < price ? 'disabled' : ''}>${coinImg()}${U.fmtN(price)}</button>`;
      return `<div class="card px-box"><div class="ic"><img class="pix" src="${ico(u.icon)}" alt=""></div>
        <div><div class="nm">${esc(u.name)}</div><div class="ds">${esc(u.desc)}</div></div>
        <div class="row">${pips}${action}</div></div>`;
    }).join('')}</div>`;
  };
  ui.r_gear = () => {
    if (ui.tab === 'rods') return `<div class="list">${G.ROD_LIST.map((id) => rodCard(id, 'gear')).join('')}</div>`;
    const comp = G.BAIT_LIST.filter((id) => G.game.loc.fish.some((fid) => G.FISH[fid].baits.includes(id)));
    return `<p class="help" style="margin-bottom:calc(var(--s)*2)">Тут, у «${esc(G.game.loc.name)}», клює на: <b>${esc(comp.map((id) => G.BAITS[id].name).join(', '))}</b>. Нові наживки — у магазині.</p>
      <div class="list">${G.BAIT_LIST.map((id) => baitCard(id, 'gear')).join('')}</div>
      <p style="margin-top:calc(var(--s)*3)"><button class="btn px-box" data-act="toShop"><img class="pix" src="${ico('bag')}" alt="">До магазину</button></p>`;
  };

  ui.r_map = () => {
    const s = SV();
    return `<div class="maps">${G.LOC_LIST.map((id) => {
      const l = G.LOCS[id];
      const own = s.locs.includes(id), here = G.game.loc.id === id, locked = l.lvl > s.level;
      const sc = G.world.get(id);
      if (!sc.thumbURL) sc.thumbURL = sc.thumb.toDataURL();
      const all = l.fish.concat(l.boss ? [l.boss] : []);
      const got = all.filter((f) => s.album[f]).length;
      let action;
      if (here) action = '<span class="tag">Ти тут</span>';
      else if (own) action = `<button class="btn green px-box" data-act="goto" data-id="${id}">Іти</button>`;
      else if (locked) action = lockTag(l.lvl);
      else action = `<button class="btn px-box" data-act="buyLoc" data-id="${id}" ${s.coins < l.price ? 'disabled' : ''}>${coinImg()}${U.fmtN(l.price)}</button>`;
      return `<div class="mapc px-box ${here ? 'on' : ''} ${!own ? 'locked' : ''}">
        <img class="thumb" src="${sc.thumbURL}" alt="${esc(l.name)}">
        <div class="nm">${esc(l.name)}</div>
        <div class="ds">${esc(G.tpl(l.desc))}</div>
        <div class="row"><span class="prog">Риби: ${got}/${all.length}</span>${action}</div>
      </div>`;
    }).join('')}</div>`;
  };

  ui.r_album = () => {
    const s = SV(), loc = G.LOCS[ui.tab];
    const ids = loc.fish.concat(loc.boss ? [loc.boss] : []);
    if (!ui.albumSel || !ids.includes(ui.albumSel)) ui.albumSel = ids[0];
    const total = G.FISH_LIST.length, got = G.FISH_LIST.filter((id) => s.album[id]).length;
    const cells = ids.map((id) => {
      const sp = G.FISH[id], rec = s.album[id];
      return `<button class="fcell px-box" data-act="albumSel" data-id="${id}" aria-pressed="${ui.albumSel === id}">
        <span class="fimg"><img src="${G.sprites.fishURL(sp, sp.boss ? 30 : 24, !!rec)}" alt=""></span>
        <span class="rar" style="background:${G.RARITY[sp.r].color}"></span>
        <span class="nm">${rec ? esc(sp.name) : '???'}</span>
      </button>`;
    }).join('');
    const sp = G.FISH[ui.albumSel], rec = s.album[ui.albumSel];
    const baits = sp.baits.filter((b) => b !== 'candy' || sp.id !== 'zolota');
    let detail;
    if (rec) {
      detail = `<div class="big"><img src="${G.sprites.fishURL(sp, 44, true)}" alt=""></div>
        <h3>${esc(sp.name)}</h3>
        <div class="stars" style="color:${G.RARITY[sp.r].color}">${'★'.repeat(sp.r)}<span style="opacity:.25">${'★'.repeat(5 - sp.r)}</span> ${esc(G.RARITY[sp.r].name)}</div>
        <p>${esc(G.tpl(sp.fact))}</p>
        <dl class="kv"><dt>Впіймано</dt><dd>${rec.n}</dd><dt>Рекорд</dt><dd>${U.fmtW(rec.best)} · ${rec.cm} см</dd></dl>
        <div class="baitrow">${baits.slice(0, 6).map((b) => `<img class="pix" src="${ico(BAIT_ICON[b])}" title="${esc(G.BAITS[b].name)}" alt="${esc(G.BAITS[b].name)}">`).join('')}</div>`;
    } else {
      const hint = sp.golden ? 'З’являється в Чарівній лагуні. Любить цукерки.' : sp.boss ? 'Бос! З’являється рідко, коронована тінь під водою. Любить: ' + G.BAITS[baits[0]].name + '.' : 'Підказка: любить ' + G.BAITS[baits[0]].name.toLowerCase() + '.';
      detail = `<div class="big"><img src="${G.sprites.fishURL(sp, 44, false)}" alt=""></div>
        <h3>???</h3>
        <div class="stars" style="color:${G.RARITY[sp.r].color}">${'★'.repeat(sp.r)}<span style="opacity:.25">${'★'.repeat(5 - sp.r)}</span> ${esc(G.RARITY[sp.r].name)}</div>
        <p>${esc(hint)}</p>`;
    }
    return `<div class="album"><div class="fgrid">${cells}</div><div class="fdetail px-box">${detail}<div class="complete">Колекція: ${got} з ${total}</div></div></div>`;
  };

  ui.r_ach = () => {
    const s = SV();
    const done = G.ACH.filter((a) => s.ach[a.id]).length;
    return `<p class="help" style="margin-bottom:calc(var(--s)*2)">Отримано ${done} з ${G.ACH.length}. За кожну нагороду — монети.</p><div class="achs">${G.ACH.map((a) => {
      const d = !!s.ach[a.id];
      return `<div class="ach px-box ${d ? 'done' : 'off'}"><img class="pix" src="${ico('trophy')}" alt=""><div><div class="nm">${esc(a.name)}</div><div class="ds">${esc(a.desc)}</div></div><div class="rw">${d ? 'Є!' : '+' + U.fmtN(a.reward)}</div></div>`;
    }).join('')}</div>`;
  };

  ui.r_settings = () => {
    const st = SV().settings;
    return `<div class="setts">
      <div class="setrow px-box"><div><b>Музика</b><div class="ds">Мелодії для кожної локації</div></div><button class="btn ${st.music ? 'green' : 'alt'} px-box" data-act="toggle" data-id="music">${st.music ? 'Увімкнено' : 'Вимкнено'}</button></div>
      <div class="setrow px-box"><div><b>Звуки</b><div class="ds">Сплески, котушка, клювання</div></div><button class="btn ${st.sfx ? 'green' : 'alt'} px-box" data-act="toggle" data-id="sfx">${st.sfx ? 'Увімкнено' : 'Вимкнено'}</button></div>
      <div class="setrow px-box"><div><b>На весь екран</b><div class="ds">Якщо браузер дозволяє</div></div><button class="btn alt px-box" data-act="fullscreen"><img class="pix" src="${ico('fullscreen')}" alt="">Розгорнути</button></div>
      <p class="help"><b>Як грати.</b> Усе робиться однією кнопкою: мишка, дотик, пробіл або Enter. <b>Затисни</b> — замах, <b>відпусти</b> — закид (стеж за смужкою сили). Коли поплавок <b>пірне</b> — тисни! Під час боротьби <b>тримай</b>, щоб крутити котушку, і <b>відпускай</b>, коли стрілка в червоному або риба стрибає. Приманки (твістер, блешня, воблер) треба вести, тримаючи кнопку.</p>
      <div class="setrow px-box"><div><b>Почати спочатку</b><div class="ds">Стерти весь прогрес</div></div><button class="btn danger px-box" data-act="reset">${ui.confirmReset ? 'Точно стерти?' : 'Скинути'}</button></div>
    </div>`;
  };

  ui.act = (act, id, el) => {
    const s = SV();
    const ok = () => { G.audio.play('buy'); G.save.write(); ui.updateHud(true); ui.render(); };
    const no = () => G.audio.play('deny');
    switch (act) {
      case 'buyRod': { const r = G.RODS[id]; if (s.coins >= r.price && r.lvl <= s.level) { s.coins -= r.price; s.rods.push(id); s.rod = id; ui.toast('Нова вудка!', r.name, 'star'); ok(); } else no(); break; }
      case 'equipRod': s.rod = id; ok(); break;
      case 'buyBait': { const b = G.BAITS[id]; if (s.coins >= b.price && b.lvl <= s.level) { s.coins -= b.price; s.baits.push(id); s.bait = id; ui.toast('Нова наживка!', b.name, BAIT_ICON[id]); ok(); } else no(); break; }
      case 'equipBait':
        s.bait = id;
        if (G.game.state === 'wait') { G.game.lure = null; G.game.biter = null; G.game.state = 'idle'; }
        ok();
        break;
      case 'buyUp': { const u = G.UPGRADES[id], lv = s.upgrades[id]; const p = u.prices[lv]; if (p && s.coins >= p) { s.coins -= p; s.upgrades[id]++; ok(); } else no(); break; }
      case 'buyLoc': { const l = G.LOCS[id]; if (s.coins >= l.price && l.lvl <= s.level) { s.coins -= l.price; s.locs.push(id); ok(); ui.toast('Нове місце!', l.name, 'map'); } else no(); break; }
      case 'goto': G.audio.play('click'); ui.close(); G.game.enter(id); break;
      case 'toShop': G.audio.play('click'); ui.open('shop', 'baits'); break;
      case 'albumSel': ui.albumSel = id; G.audio.play('click'); ui.render(); break;
      case 'toggle': s.settings[id] = !s.settings[id]; G.audio.applySettings(); G.save.write(); ui.render(); break;
      case 'fullscreen': {
        const el2 = document.documentElement;
        try { const p = el2.requestFullscreen ? el2.requestFullscreen() : el2.webkitRequestFullscreen && el2.webkitRequestFullscreen(); if (p && p.catch) p.catch(() => ui.toast('Не вийшло', 'Браузер не дозволяє повний екран', 'gear')); } catch (e) { ui.toast('Не вийшло', 'Браузер не дозволяє повний екран', 'gear'); }
        break;
      }
      case 'reset':
        if (!ui.confirmReset) { ui.confirmReset = true; ui.render(); setTimeout(() => { ui.confirmReset = false; if (ui.screen === 'settings') ui.render(); }, 4000); }
        else { ui.confirmReset = false; G.save.reset(); ui.close(); G.game.enter('river'); ui.toast('Прогрес скинуто', 'Почнімо з початку!', 'star'); }
        break;
      case 'sell': case 'release': case 'take': ui.closeTrophy(act); break;
      case 'wishOk': ui.closeWish(); break;
      case 'start': ui.startGame(); break;
    }
  };

  /* ---------- фото улову ---------- */
  ui.showTrophy = (rec, photo) => {
    ui.trophyRec = rec;
    G.game.paused = true;
    G.input.reset();
    const el = $('#trophy');
    const sp = rec.sp;
    let badges = '';
    if (!rec.junk) {
      if (rec.isNew) badges += '<span class="badge new px-box">НОВИЙ ВИД!</span>';
      if (rec.isRecord) badges += '<span class="badge rec px-box">РЕКОРД!</span>';
      if (sp.boss) badges += `<span class="badge boss px-box">${sp.golden ? 'ЛЕГЕНДА' : 'БОС'}</span>`;
      if (G.game.frenzy()) badges += '<span class="badge px-box">ЖОР ×2</span>';
    }
    const date = new Date().toLocaleDateString('uk-UA', { day: 'numeric', month: 'long' });
    let info;
    if (rec.junk) {
      info = `<div class="badges"></div><h3>${esc(sp.name)}</h3>
        ${rec.letter ? `<div class="letter px-box">«${esc(rec.letter)}»<small>— лист у пляшці</small></div>` : `<p>${esc(rec.note || sp.fact)}</p>`}
        <dl class="tstats"><dt>Досвід</dt><dd>+${rec.xp} XP</dd>${rec.value ? `<dt>Монети</dt><dd>+${rec.value}</dd>` : ''}</dl>
        <div class="tbtns"><button class="btn green px-box" data-act="take">Забрати</button></div>`;
    } else {
      info = `<div class="badges">${badges}</div>
        <h3 style="color:${G.RARITY[sp.r].color}">${esc(sp.name)}</h3>
        <div class="stars">${'★'.repeat(sp.r)}<span style="opacity:.25">${'★'.repeat(5 - sp.r)}</span></div>
        <dl class="tstats"><dt>Вага</dt><dt>Довжина</dt><dd>${U.fmtW(rec.w)}</dd><dd>${rec.cm} см</dd></dl>
        <p>${esc(G.tpl(sp.fact))}</p>
        <div class="tbtns">
          <button class="btn px-box" data-act="sell">${coinImg()}Продати +${rec.value}</button>
          <button class="btn pink px-box" data-act="release"><img class="pix" src="${ico('heart')}" alt="">Відпустити · ×2 XP</button>
        </div>`;
    }
    el.innerHTML = `<div class="tcard px-box"><div class="polaroid"><canvas class="pix" width="${photo.width}" height="${photo.height}"></canvas><div class="cap">${esc(G.heroName())} · ${esc(date)}</div><div class="flash"></div></div><div class="tinfo">${info}</div></div>`;
    el.querySelector('canvas').getContext('2d').drawImage(photo, 0, 0);
    el.hidden = false;
    G.audio.play(rec.junk && rec.letter ? 'magic' : 'coin');
  };
  ui.closeTrophy = (choice) => {
    const rec = ui.trophyRec;
    if (!rec) return;
    ui.trophyRec = null;
    $('#trophy').hidden = true;
    $('#trophy').innerHTML = '';
    G.input.reset();
    G.game.resolveTrophy(rec, choice);
  };

  /* ---------- Золота Рибка ---------- */
  ui.showWish = () => {
    const el = $('#wish');
    const voc = G.config.heroNameVocative || G.heroName();
    el.innerHTML = `<div class="w-wrap">
      <img src="${G.sprites.fishURL(G.FISH.zolota, 48, true)}" alt="Золота Рибка">
      <h2>Бажання збулося!</h2>
      <p>${esc(voc)}, ${esc(G.config.finalWish || 'з днем народження!')}</p>
      <button class="btn px-box" data-act="wishOk">Дякую, Золота Рибко!</button>
    </div>`;
    el.hidden = false;
    G.game.paused = true;
    G.audio.play('magic');
    ui.fireworks = 6;
  };
  ui.closeWish = () => {
    $('#wish').hidden = true;
    G.game.paused = false;
    G.input.reset();
    G.fx.confettiRain(120);
  };

  /* ---------- титульний екран ---------- */
  ui.showTitle = () => {
    const s = SV();
    const voc = G.config.heroNameVocative || G.heroName();
    const age = G.config.age;
    const started = s.stats.caught > 0;
    $('#title').innerHTML = `<div class="t-wrap">
      <div class="t-sub px-box">З днем народження, ${esc(voc)}!</div>
      <h1 class="t-title">${esc(G.heroName())}<span>і Золота Рибка</span></h1>
      ${age ? `<div class="t-age">Тобі вже <b>${esc(age)}</b>!</div>` : ''}
      <div class="t-btns"><button class="btn px-box" data-act="start">${started ? 'Продовжити' : 'Грати'}</button></div>
      <div class="t-hint">Одна кнопка: мишка, дотик або пробіл</div>
    </div>`;
    $('#title').hidden = false;
  };
  ui.startGame = () => {
    G.audio.init();
    G.audio.play('magic');
    $('#title').hidden = true;
    $('#hud').hidden = false;
    G.input.reset();
    const s = SV();
    G.game.enter(s.loc || 'river');
    if (s.stats.caught === 0) {
      G.music.play('bday', G.LOCS[s.loc].music);
      G.fx.confettiRain(100);
      G.fx.banner('З днем народження!', { sub: 'Впіймай свого першого окуня', c: '#ff8fc0', life: 3.2 });
    }
    ui.updateHud();
  };
})();

/* Інтерфейс: HUD, магазин, мапа, альбом, інвентар і кейси, завдання, змагання, фото улову */
(function () {
  'use strict';
  const G = window.G, U = G.U;
  const SV = () => G.save.data;
  const $ = (s, r = document) => r.querySelector(s);
  const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const ui = (G.ui = { screen: null, tab: null, albumSel: null, trophyRec: null, fireworks: 0 });
  const ico = (n) => G.sprites.iconURL(n);
  const img = (src, cls = '') => `<img class="pix ${cls}" src="${src}" alt="">`;
  const coinImg = () => img(ico('coin'));
  const BAIT_ICON = { worm: 'worm', maggot: 'maggot', corn: 'corn', shrimp: 'shrimp', squid: 'squid', twister: 'twister', spoon: 'spoon', wobbler: 'wobbler' };
  ui.baitIcon = (id) => ico(BAIT_ICON[id] || 'bt_' + id);

  ui.init = () => {
    const stage = $('#stage');
    stage.insertAdjacentHTML('beforeend', `
      <div id="hud" hidden>
        <div class="hud-top">
          <div class="hud-col">
            <div class="hud-row">
              <div class="chip coins" id="hCoins">${img(ico('coin'), 'ico')}<span id="coinsV">0</span></div>
              <div class="chip" title="Рівень"><span class="lvl-badge" id="lvV">1</span><span class="xpbar"><i id="xpFill"></i></span></div>
              <div class="chip dim" id="locName"></div>
            </div>
            <div class="hud-row">
              <div class="chip dim" id="wxChip" title="Погода і час доби">${img(ico('w_sun'), 'ico')}<span id="wxName"></span><span class="sep">·</span><span id="clockV"></span></div>
              <div class="chip streak" id="streakChip" hidden></div>
              <div class="chip dim" id="boostChip" hidden></div>
            </div>
          </div>
          <div class="hud-right">
            <button class="ibtn" data-act="pause" title="Пауза (Esc або P)" aria-label="Пауза">${img(ico('pause'))}</button>
            <button class="ibtn" data-open="map" title="Мапа" aria-label="Мапа">${img(ico('map'))}</button>
            <button class="ibtn" data-open="album" title="Альбом улову" aria-label="Альбом улову">${img(ico('book'))}</button>
            <button class="ibtn" data-open="guide" title="Довідник риб: хто на що клює" aria-label="Довідник риб">${img(ico('guide'))}</button>
            <button class="ibtn" data-open="shop" title="Магазин" aria-label="Магазин">${img(ico('bag'))}<i class="dot" id="shopDot" hidden></i></button>
            <button class="ibtn" data-open="inv" title="Інвентар і кейси" aria-label="Інвентар і кейси">${img(ico('case_wood'))}<i class="dot" id="invDot" hidden></i></button>
            <button class="ibtn" data-open="tasks" title="Завдання" aria-label="Завдання">${img(ico('list'))}<i class="dot" id="taskDot" hidden></i></button>
            <button class="ibtn" data-open="mini" title="Міні-ігри" aria-label="Міні-ігри">${img(ico('joy'))}</button>
            <button class="ibtn" data-open="net" title="Змагання" aria-label="Змагання">${img(ico('flag'))}</button>
            <button class="ibtn" id="reactBtn" data-act="reactOpen" title="Швидкі фрази для друзів" aria-label="Швидкі фрази" hidden>${img(ico('chat'))}</button>
            <button class="ibtn" data-open="settings" title="Налаштування" aria-label="Налаштування">${img(ico('gear'))}</button>
          </div>
        </div>
        <div id="mpPanel" class="mp-panel" hidden></div>
        <div id="reactBar" class="react-bar" hidden></div>
        <div id="feed" aria-live="polite"></div>
        <div class="hud-bottom">
          <button class="chip gear-chip" data-open="gear" title="Змінити вудку чи наживку">
            ${img('', 'ico" id="rodIco')}<span id="rodName"></span><span class="sep">·</span>${img('', 'ico" id="baitIco')}<span id="baitName"></span>
          </button>
          <button class="chip gear-chip gb-chip" id="gbBtn" data-act="throwGb" hidden>${img(ico('gb_sweet'), 'ico')}<span>Прикормка ×<b id="gbCnt">0</b></span></button>
          <button class="chip gear-chip" id="miniExit" data-act="miniExit" hidden>Вийти з міні-гри</button>
        </div>
      </div>
      <div id="toasts" aria-live="polite"></div>
      <div id="modal" class="overlay" hidden>
        <div class="panel" role="dialog" aria-modal="true" aria-labelledby="mTitle">
          <header><h2 id="mTitle"></h2><div class="wallet" id="mWallet"></div><button class="xbtn" id="mClose" aria-label="Закрити">X</button></header>
          <nav class="tabs" id="mTabs"></nav>
          <div class="mbody" id="mBody"></div>
        </div>
      </div>
      <div id="trophy" class="overlay" hidden></div>
      <div id="caseOv" class="overlay" hidden></div>
      <div id="legend" class="overlay" hidden></div>
      <div id="results" class="overlay" hidden></div>
      <div id="pauseOv" class="overlay" hidden></div>
      <div id="quizOv" class="overlay" hidden></div>
      <div id="title" class="overlay" hidden></div>
    `);
    document.body.insertAdjacentHTML('beforeend', '<div id="rotate" hidden>Поверни телефон горизонтально — так гратиметься краще</div>');

    stage.addEventListener('click', (e) => {
      const b = e.target.closest('button');
      if (!b) return;
      if (b.dataset.open) { G.audio.init(); G.audio.play('click'); ui.open(b.dataset.open); }
      if (b.dataset.tab) { G.audio.play('click'); ui.tab = b.dataset.tab; ui.render(); }
      if (b.dataset.act) ui.act(b.dataset.act, b.dataset.id, b);
      if (!b.closest('form')) b.blur();
    });
    stage.addEventListener('submit', (e) => { e.preventDefault(); const f = e.target; if (f.dataset.act) ui.act(f.dataset.act, null, f); });
    $('#mClose').addEventListener('click', () => ui.close());
    $('#modal').addEventListener('pointerdown', (e) => { if (e.target.id === 'modal') ui.close(); });
    window.addEventListener('keydown', (e) => {
      if (e.target && e.target.tagName === 'INPUT') return;
      if (e.code === 'Escape' && !$('#modal').hidden) { ui.close(); return; }
      if (e.code === 'Escape' || e.code === 'KeyP') { if (ui.pauseOpen) ui.resume(); else ui.pause(); }
    });
    // ховаємо вкладку чи згортаємо додаток — гра стає на паузу
    document.addEventListener('visibilitychange', () => { if (document.hidden) ui.pause(true); });
    // повзунки гучності
    stage.addEventListener('input', (e) => {
      const el = e.target;
      if (el.tagName === 'INPUT' && el.type !== 'range') el.dataset.dirty = '1';
      if (el.id === 'guideQ') { ui.guide.q = el.value; ui.guideFilter(); return; }
      if (!el.dataset || !el.dataset.set) return;
      const s = SV().settings, v = U.clamp(+el.value / 100, 0, 1);
      s[el.dataset.set] = v;
      const lab = $('#' + el.id + '_v');
      if (lab) lab.textContent = Math.round(v * 100) + '%';
      G.audio.applySettings();
    });
    stage.addEventListener('change', (e) => { if (e.target.dataset && e.target.dataset.set) { G.save.write(); G.audio.play('click'); } });
    const chk = () => { $('#rotate').hidden = !(window.innerHeight > window.innerWidth * 1.1 && window.innerWidth < 900); };
    window.addEventListener('resize', chk);
    chk();
    if (G.save.tampered) setTimeout(() => ui.toast('Збереження змінено вручну', 'Монети й кейси скинуто, прогрес лишився', 'lock'), 1500);
  };

  ui.blocking = () => ['#modal', '#trophy', '#caseOv', '#legend', '#results', '#title', '#pauseOv', '#quizOv'].some((s) => !$(s).hidden);
  ui.closeAll = () => {
    for (const s of ['#modal', '#trophy', '#caseOv', '#legend', '#results']) $(s).hidden = true;
    ui.screen = null;
    G.game.paused = false;
    G.input.reset();
  };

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
    const rod = G.game.rod(), bait = G.BAITS[s.bait];
    $('#rodIco').src = G.sprites.rodIconURL(rod);
    $('#rodName').textContent = rod.name;
    $('#baitIco').src = ui.baitIcon(bait.id);
    $('#baitName').textContent = bait.name;
    const can = G.ROD_LIST.some((id) => !s.rods.includes(id) && G.RODS[id].lvl <= s.level && G.RODS[id].price <= s.coins) ||
      (s.bait !== 'worm' && (s.bag[s.bait] || 0) <= 3 && G.BAITS[s.bait].price <= s.coins);
    const bc = G.game.baitCount(s.bait);
    $('#baitName').textContent = bait.name + (bc !== Infinity ? ' ×' + bc : '');
    const gk = G.game.loc && G.game.gbKind();
    $('#gbBtn').hidden = !!G.game.match || G.mini.active != null || !(s.gb.sweet + s.gb.chum > 0);
    $('#gbCnt').textContent = gk ? s.gb[gk] : 0;
    $('#gbBtn').title = gk ? G.GROUNDBAIT[gk].name + ': кинути у воду' : 'Прикормка';
    $('#shopDot').hidden = !can;
    $('#invDot').hidden = !G.CASE_LIST.some((k) => s.cases[k] > 0);
    $('#taskDot').hidden = !s.contracts.some((c) => c.have >= c.need);
  };
  // Дрібні оновлення раз на кадр-два (погода, годинник, серія, змагання)
  let lastWx = '', hudT = 0;
  ui.tickHud = (dt) => {
    hudT -= dt;
    if (hudT > 0 || !G.game.wx) return;
    hudT = 0.25;
    const s = SV(), gm = G.game;
    const night = G.phaseOf(s.clock) === 'night';
    const wxKey = gm.wx.type + night;
    if (wxKey !== lastWx) {
      lastWx = wxKey;
      const Wd = G.WEATHER[gm.wx.type];
      $('#wxChip img').src = ico(gm.wx.type === 'clear' && night ? 'w_moon' : Wd.icon);
      $('#wxName').textContent = gm.wx.type === 'clear' && night ? 'Ясна ніч' : Wd.name;
      $('#wxChip').title = 'Зараз: ' + Wd.name + ' · Далі: ' + G.WEATHER[gm.wx.next].name;
    }
    $('#clockV').textContent = G.clockText(s.clock) + ' ' + G.PHASES[G.phaseOf(s.clock)].toLowerCase();
    const sk = $('#streakChip');
    if (gm.streak >= 2) { sk.hidden = false; sk.textContent = 'Серія ×' + gm.streak + ' · +' + Math.min(gm.streak - 1, 10) * 5 + '%'; } else sk.hidden = true;
    const bc = $('#boostChip');
    const act = Object.keys(G.BOOSTS).filter((k) => s.boosts[k] > 0);
    if (act.length && !(gm.match && gm.match.fair)) {
      bc.hidden = false;
      bc.innerHTML = act.map((k) => img(ico(G.BOOSTS[k].icon), 'ico') + '<span>' + Math.ceil(s.boosts[k] / 60) + 'хв</span>').join(' ');
    } else bc.hidden = true;
    ui.updateMatchHud();
  };
  ui.updateMatchHud = () => {
    const p = $('#mpPanel'), m = G.net && G.net.match;
    const inRoom = !!(G.net && G.net.room);
    $('#reactBtn').hidden = !inRoom;
    if (!inRoom && !$('#reactBar').hidden) ui.toggleReact(false);
    if (!m) { p.hidden = true; return; }
    p.hidden = false;
    const rows = G.net.standings().slice(0, 6);
    const rem = m.phase === 'countdown' ? m.dur : G.net.remaining();
    const mm = Math.floor(rem / 60), ss = Math.floor(rem % 60);
    const val = (r) => (m.mode === 'weight' ? U.fmtW(r.g / 1000) : m.mode === 'biggest' ? U.fmtW(r.b / 1000) : r.n + (m.mode === 'target' ? '/' + m.target : ' риб'));
    const ci = connInfo();
    p.innerHTML = `<div class="mp-head"><span>${esc(G.net.MODES[m.mode].name)}</span><b>${mm}:${String(ss).padStart(2, '0')}</b></div>` +
      rows.map((r, i) => `<div class="mp-row ${r.isMe ? 'me' : ''} ${r.ok ? '' : 'bad'} ${r.away ? 'away' : ''}"><span>${i + 1}. ${esc(r.nick)}${r.ok ? '' : ' ⚠'}${r.away ? ' …' : ''}</span><b>${esc(val(r))}</b></div>`).join('') +
      `<div class="mp-conn ${ci.cls}"><i></i>${esc(ci.txt)}</div>`;
  };

  ui.toast = (title, sub, icon) => {
    const el = document.createElement('div');
    el.className = 'toast';
    el.innerHTML = `${img(ico(icon || 'star'))}<div><b>${esc(title)}</b><span>${esc(sub || '')}</span></div>`;
    $('#toasts').appendChild(el);
    while ($('#toasts').children.length > 3) $('#toasts').firstChild.remove();
    setTimeout(() => el.remove(), 3300);
  };

  // Стрічка подій кімнати: улови друзів, реакції, хто прийшов і пішов
  ui.feed = (text, kind) => {
    const box = $('#feed');
    if (!box) return;
    const el = document.createElement('div');
    el.className = 'feed-i ' + (kind || '');
    el.textContent = text;
    box.appendChild(el);
    while (box.children.length > 4) box.firstChild.remove();
    setTimeout(() => el.remove(), 4600);
    if (kind === 'catch' || kind === 'react') G.audio.play('pop');
  };
  const reactButtons = () => Object.keys(G.net.REACT).map((k) => `<button class="btn alt" data-act="react" data-id="${k}">${esc(G.net.REACT[k])}</button>`).join('');
  ui.toggleReact = (on) => {
    const bar = $('#reactBar');
    bar.hidden = on === undefined ? !bar.hidden : !on;
    if (!bar.hidden) bar.innerHTML = reactButtons();
  };
  const connInfo = () => {
    const N = G.net, st = N.status();
    if (st === 'reconnecting') return { cls: 'warn', txt: 'перепідключення…' };
    if (st === 'lost') return { cls: 'bad', txt: 'немає зв’язку' };
    if (N.kind !== 'ws') return { cls: 'ok', txt: 'на зв’язку' };
    const ms = N.ping();
    return { cls: ms > 250 ? 'warn' : 'ok', txt: ms ? ms + ' мс' : 'на зв’язку' };
  };

  /* ---------- модальні вікна ---------- */
  const SCREENS = {
    shop: { title: 'Магазин', tabs: [['baits', 'Наживки'], ['rods', 'Вудки'], ['gb', 'Прикормка'], ['ups', 'Покращення'], ['cases', 'Кейси']] },
    gear: { title: 'Спорядження', tabs: [['baits', 'Наживка'], ['rods', 'Вудка']] },
    map: { title: 'Карта світу', tabs: [['ua', 'Україна'], ['world', 'Світ'], ['passport', 'Паспорт рибалки']] },
    album: { title: 'Альбом улову', tabs: null },
    guide: { title: 'Довідник риб', tabs: [['fish', 'Риби'], ['baits', 'Наживки'], ['rules', 'Як клює']] },
    inv: { title: 'Інвентар', tabs: [['cases', 'Кейси'], ['wardrobe', 'Гардероб'], ['boosts', 'Бусти']] },
    tasks: { title: 'Завдання', tabs: [['orders', 'Замовлення'], ['ach', 'Досягнення']] },
    net: { title: 'Змагання', tabs: null },
    mini: { title: 'Міні-ігри', tabs: null },
    settings: { title: 'Налаштування', tabs: [['game', 'Гра'], ['sound', 'Звук'], ['view', 'Графіка'], ['other', 'Інше']] }
  };
  const MATCH_LOCKED = ['shop', 'map', 'inv'];
  ui.open = (screen, tab) => {
    if (!$('#trophy').hidden || !$('#caseOv').hidden || !$('#legend').hidden) return;
    const gs = G.game.state;
    if (gs === 'fight' || gs === 'land' || gs === 'show') { G.audio.play('deny'); G.fx.text('Спершу витягни рибу!', G.game.L.heroX, G.game.L.feetY - 54, { c: '#ffe680', size: 1 }); return; }
    if (ui.pauseOpen && screen !== 'settings') return;
    if (G.mini.active && screen !== 'settings') { G.audio.play('deny'); G.fx.text('Спершу заверши міні-гру', G.W / 2, 100, { c: '#ffe680', size: 1 }); return; }
    if (G.game.match && MATCH_LOCKED.includes(screen)) { G.audio.play('deny'); G.fx.text('Під час змагання недоступно', G.game.L.heroX, G.game.L.feetY - 54, { c: '#ffe680', size: 1 }); return; }
    ui.screen = screen;
    const def = SCREENS[screen];
    ui.tab = tab || (def.tabs ? def.tabs[0][0] : null);
    if (screen === 'map' && !tab) { ui.tab = G.game.loc.region === 'ua' ? 'ua' : 'world'; ui.mapSel = G.game.loc.id; }
    if (screen === 'album') ui.tab = tab || G.game.loc.id;
    if (!G.game.match) G.game.paused = true;
    G.input.reset();
    $('#modal').hidden = false;
    if (screen === 'net' && G.net && !G.net.detected) G.net.detect().then(() => ui.screen === 'net' && ui.render());
    ui.render();
  };
  ui.close = () => {
    $('#modal').hidden = true;
    ui.screen = null;
    G.game.paused = !!ui.pauseOpen;
    if (ui.pauseOpen) ui.renderPause();
    G.input.reset();
    ui.updateHud();
  };
  ui.render = () => {
    const s = SV(), def = SCREENS[ui.screen];
    if (!def) return;
    $('#mTitle').textContent = def.title;
    $('#mWallet').innerHTML = `${coinImg()}<span>${U.fmtN(s.coins)}</span>`;
    let tabs = def.tabs;
    if (ui.screen === 'album') tabs = G.LOC_LIST.map((id) => [id, G.LOCS[id].name]);
    $('#mTabs').innerHTML = tabs ? tabs.map(([id, nm]) => `<button class="tab" data-tab="${id}" aria-selected="${ui.tab === id}">${esc(nm)}</button>`).join('') : '';
    $('#mTabs').hidden = !tabs;
    const body = $('#mBody');
    const scroll = body.scrollTop;
    const active = document.activeElement && document.activeElement.id;
    // те, що гравець уже набрав (нік, код), не губиться, коли список гравців оновлюється
    const typed = {};
    body.querySelectorAll('input[id]').forEach((el) => { if (el.type !== 'range' && el.dataset.dirty) typed[el.id] = el.value; });
    body.innerHTML = ui['r_' + ui.screen]();
    for (const id in typed) { const el = $('#' + id); if (el) { el.value = typed[id]; el.dataset.dirty = '1'; } }
    if (ui.screen === 'map' && G.mapView) G.mapView.mount();
    body.scrollTop = scroll;
    if (active && $('#' + active)) $('#' + active).focus();
  };
  ui.renderNet = () => { if (ui.screen === 'net') ui.render(); };

  const bar = (v, max) => `<span class="sbar"><i style="width:${Math.round(U.clamp(v / max, 0, 1) * 100)}%"></i></span>`;
  const lockTag = (lvl) => `<span class="need">${img(ico('lock'))}Рівень ${lvl}</span>`;
  const tierTag = (t) => `<span class="tier" style="color:${G.TIERS[t].color}">${esc(G.TIERS[t].name)}</span>`;

  function rodCard(id, mode) {
    const s = SV(), r = G.RODS[id];
    const own = s.rods.includes(id), on = s.rod === id, locked = r.lvl > s.level;
    let action;
    if (on) action = '<span class="tag">У руках</span>';
    else if (own) action = `<button class="btn green" data-act="equipRod" data-id="${id}">Взяти</button>`;
    else if (mode === 'gear') return '';
    else if (locked) action = lockTag(r.lvl);
    else action = `<button class="btn" data-act="buyRod" data-id="${id}" ${s.coins < r.price ? 'disabled' : ''}>${coinImg()}${U.fmtN(r.price)}</button>`;
    return `<div class="card ${on ? 'on' : ''} ${locked && !own ? 'locked' : ''}">
      <div class="ic">${img(G.sprites.rodIconURL(r))}</div>
      <div class="ct"><div class="nm">${esc(r.name)}</div><div class="ds">${esc(r.desc)}</div></div>
      <div class="stats"><span>Міцність</span>${bar(r.power, 7.5)}<span>Котушка</span>${bar(r.reel, 48)}<span>Закид</span>${bar(r.cast, 1)}<span>Чуйність</span>${bar(r.sens, 1.5)}</div>
      <div class="row"><span class="ds">Витримує до <b>${U.fmtN(r.maxKg)} кг</b> · волосінь ${Math.round(r.line / 5)} м${r.bonus ? '<br>Бонус: ' + Object.keys(r.bonus).map((b) => esc(G.BAITS[b].name.toLowerCase()) + ' ×' + r.bonus[b]).join(', ') : ''}</span>${action}</div>
    </div>`;
  }
  // Знижка дня: одна наживка щодня дешевша на 30%
  ui.deal = () => {
    const s = SV(), d = new Date();
    const pool = G.BAIT_LIST.filter((id) => id !== 'worm' && G.BAITS[id].lvl <= s.level);
    if (!pool.length) return null;
    const k = d.getFullYear() * 400 + d.getMonth() * 32 + d.getDate();
    return { bait: pool[Math.floor(U.hash(k, 7, 3) * pool.length)], pct: 30 };
  };
  ui.baitPrice = (id, packs) => {
    const b = G.BAITS[id], deal = ui.deal();
    let p = b.price * packs * (packs >= 5 ? 0.9 : 1);
    if (deal && deal.bait === id) p *= 1 - deal.pct / 100;
    return Math.round(p);
  };
  const fanList = (id) => {
    const s = SV(), fans = G.baitFans(id);
    const known = fans.filter((f) => s.album[f]).map((f) => G.FISH[f].name);
    const unknown = fans.length - known.length;
    return known.slice(0, 5).join(', ') + (known.length > 5 ? '…' : '') + (unknown ? (known.length ? ' і ' : '') + unknown + ' ' + (unknown === 1 ? 'невідома' : 'невідомих') : '');
  };
  function baitCard(id, mode) {
    const s = SV(), b = G.BAITS[id], gm = G.game;
    const cnt = gm.baitCount(id), own = cnt > 0, on = s.bait === id, locked = b.lvl > s.level;
    const deal = ui.deal(), isDeal = deal && deal.bait === id;
    const hereFav = gm.loc && gm.loc.fish.concat(gm.loc.boss ? [gm.loc.boss] : []).some((fid) => G.FISH[fid].fav.includes(id));
    const hereAny = gm.loc && gm.loc.fish.some((fid) => G.FISH[fid].baits.includes(id));
    if (mode === 'gear' && !own) return '';
    let action;
    if (mode === 'gear') action = on ? '<span class="tag">На гачку</span>' : `<button class="btn green" data-act="equipBait" data-id="${id}">Взяти</button>`;
    else if (id === 'worm') action = '<span class="tag">Копаєш сам</span>';
    else if (locked) action = lockTag(b.lvl);
    else {
      const p1 = ui.baitPrice(id, 1), p5 = ui.baitPrice(id, 5);
      action = `<span class="buy2"><button class="btn" data-act="buyBait" data-id="${id}:1" ${s.coins < p1 ? 'disabled' : ''}>${coinImg()}${U.fmtN(p1)}</button><button class="btn alt" data-act="buyBait" data-id="${id}:5" title="5 пачок зі знижкою 10%" ${s.coins < p5 ? 'disabled' : ''}>×5 · ${U.fmtN(p5)}</button></span>`;
    }
    const fl = fanList(id);
    const kind = b.type === 'lure' ? 'Штучна: служить довго, губиться при обриві' : id === 'worm' ? 'Природна: завжди під рукою' : 'Природна: з’їдається, коли риба клює';
    return `<div class="card bait ${on ? 'on' : ''} ${locked && !own ? 'locked' : ''} ${isDeal ? 'deal' : ''}">
      <div class="ic">${img(ui.baitIcon(id))}${isDeal ? '<span class="dealtag">−' + deal.pct + '%</span>' : ''}</div>
      <div class="ct"><div class="nm">${esc(b.name)} ${hereFav ? '<span class="tag small hot">тут найкраща</span>' : hereAny ? '<span class="tag small">тут клює</span>' : ''}</div>
        <div class="ds">${esc(b.desc)}</div>
        ${fl ? `<div class="ds fav">Найкраще для: ${esc(fl)}</div>` : ''}</div>
      <div class="row"><span class="ds">${esc(kind)}<br>${id === 'worm' ? 'У сумці: ∞' : 'У сумці: <b>' + (own ? cnt : 0) + '</b>' + (b.pack ? ' · у пачці ' + b.pack + ' шт.' : '')}</span>${action}</div>
    </div>`;
  }
  ui.r_shop = () => {
    const s = SV();
    if (ui.tab === 'rods') return `<div class="list">${G.ROD_LIST.map((id) => rodCard(id)).join('')}</div>`;
    if (ui.tab === 'baits') {
      const cat = ui.shopCat || 'here', gm = G.game;
      const cats = [['here', 'Для «' + gm.loc.name + '»']].concat(Object.keys(G.BAIT_CATS).map((k) => [k, G.BAIT_CATS[k]])).concat([['all', 'Усі']]);
      const list = G.BAIT_LIST.filter((id) => cat === 'all' || (cat === 'here' ? gm.loc.fish.concat(gm.loc.boss ? [gm.loc.boss] : []).some((fid) => G.FISH[fid].baits.includes(id)) : G.BAITS[id].cat === cat));
      const deal = ui.deal();
      return `<div class="seg">${cats.map(([k, n]) => `<button class="tab" data-act="shopCat" data-id="${k}" aria-selected="${cat === k}">${esc(n)}</button>`).join('')}</div>
        ${deal ? `<p class="help deal-line">${img(ui.baitIcon(deal.bait), 'mini')} Знижка дня: <b>${esc(G.BAITS[deal.bait].name)}</b> −${deal.pct}%. П’ять пачок разом — ще −10%.</p>` : ''}
        <div class="list">${list.map((id) => baitCard(id)).join('') || '<p class="help">Тут нічого немає.</p>'}</div>`;
    }
    if (ui.tab === 'gb') return `<p class="help">Прикормку кидають у воду кнопкою «Прикормка» внизу екрана. Хмаринка тримається хвилину: «своя» риба збирається поруч і клює частіше.</p><div class="list">${Object.keys(G.GROUNDBAIT).map((k) => {
      const g2 = G.GROUNDBAIT[k], locked = g2.lvl > s.level;
      const act = locked ? lockTag(g2.lvl) : `<button class="btn" data-act="buyGb" data-id="${k}" ${s.coins < g2.price ? 'disabled' : ''}>${coinImg()}${U.fmtN(g2.price)}</button>`;
      return `<div class="card ${locked ? 'locked' : ''}"><div class="ic">${img(ico(g2.icon))}</div><div class="ct"><div class="nm">${esc(g2.name)}</div><div class="ds">${esc(g2.desc)}</div></div><div class="row"><span class="ds">У сумці: <b>${s.gb[k]}</b> · у пачці ${g2.pack} кулі</span>${act}</div></div>`;
    }).join('')}</div>`;
    if (ui.tab === 'cases') return `<p class="help">У кейсах — монети, бусти, наживки й одяг для Устима. Кейси також випадають за улов, рівні, замовлення й змагання.</p><div class="list three">${G.CASE_LIST.map((k) => {
      const c = G.CASES[k];
      return `<div class="card casecard"><div class="ic big">${img(ico(c.icon))}</div><div class="ct"><div class="nm">${esc(c.name)}</div><div class="ds">${oddsText(c)}</div></div>
        <div class="row"><span class="ds">У тебе: ${s.cases[k]}</span><button class="btn" data-act="buyCase" data-id="${k}" ${s.coins < c.price ? 'disabled' : ''}>${coinImg()}${U.fmtN(c.price)}</button></div></div>`;
    }).join('')}</div>`;
    return `<div class="list">${Object.keys(G.UPGRADES).map((id) => {
      const u = G.UPGRADES[id], lv = s.upgrades[id], max = u.prices.length, price = u.prices[lv];
      const pips = `<span class="pips">${u.prices.map((_, i) => `<i class="${i < lv ? 'on' : ''}"></i>`).join('')}</span>`;
      const action = lv >= max ? '<span class="tag">Максимум!</span>' : `<button class="btn" data-act="buyUp" data-id="${id}" ${s.coins < price ? 'disabled' : ''}>${coinImg()}${U.fmtN(price)}</button>`;
      return `<div class="card"><div class="ic">${img(ico(u.icon))}</div><div class="ct"><div class="nm">${esc(u.name)}</div><div class="ds">${esc(u.desc)}</div></div><div class="row">${pips}${action}</div></div>`;
    }).join('')}</div>`;
  };
  const oddsText = (c) => Object.keys(c.odds).filter((t) => c.odds[t] > 0).map((t) => `<span style="color:${G.TIERS[t].color}">${G.TIERS[t].name} ${c.odds[t]}%</span>`).join(' · ');
  ui.r_gear = () => {
    if (ui.tab === 'rods') {
      if (G.game.match && G.game.match.fair) return `<p class="help">Рівні умови: у змаганні всі ловлять однією вудкою — «${esc(G.RODS[G.FAIR_ROD].name)}».</p>`;
      return `<div class="list">${G.ROD_LIST.map((id) => rodCard(id, 'gear')).join('')}</div>`;
    }
    const loc = G.game.loc, all = loc.fish.concat(loc.boss ? [loc.boss] : []);
    const comp = G.BAIT_LIST.filter((id) => loc.fish.some((fid) => G.FISH[fid].baits.includes(id)));
    const fav = G.BAIT_LIST.filter((id) => all.some((fid) => G.FISH[fid].fav.includes(id)));
    return `<p class="help">У «${esc(loc.name)}» клює на: <b>${esc(comp.map((id) => G.BAITS[id].name).join(', '))}</b>.<br>Найкраще: <b>${esc(fav.map((id) => G.BAITS[id].name).join(', '))}</b>.</p>
      <div class="list">${G.BAIT_LIST.map((id) => baitCard(id, 'gear')).join('')}</div>
      <p class="mt">${G.game.match ? '' : `<button class="btn" data-act="toShop">${img(ico('bag'))}До магазину</button> `}<button class="btn alt" data-act="guideHere">${img(ico('guide'))}Хто тут на що клює</button></p>`;
  };

  ui.r_map = () => G.mapView.screen(ui.tab);

  ui.r_album = () => {
    const s = SV(), loc = G.LOCS[ui.tab];
    const ids = loc.fish.concat(loc.boss ? [loc.boss] : []);
    if (!ui.albumSel || !ids.includes(ui.albumSel)) ui.albumSel = ids[0];
    const total = G.FISH_LIST.length, got = G.FISH_LIST.filter((id) => s.album[id]).length;
    const cells = ids.map((id) => {
      const sp = G.FISH[id], rec = s.album[id];
      return `<button class="fcell" data-act="albumSel" data-id="${id}" aria-pressed="${ui.albumSel === id}">
        <span class="fimg">${img(G.sprites.fishURL(sp, sp.boss ? 30 : 24, !!rec))}</span>
        <span class="rar" style="background:${G.RARITY[sp.r].color}"></span>
        <span class="nm">${rec ? esc(sp.name) : '???'}</span></button>`;
    }).join('');
    const sp = G.FISH[ui.albumSel], rec = s.album[ui.albumSel];
    const grp = G.sprites.groupOf(sp);
    const stars = `<div class="stars" style="color:${G.RARITY[sp.r].color}">${'★'.repeat(sp.r)}<span class="off">${'★'.repeat(5 - sp.r)}</span> ${esc(G.RARITY[sp.r].name)}</div>` +
      (grp ? `<div class="gtag g-${grp}">${esc(G.sprites.GROUPS[grp])}</div>` : '');
    const habits = [];
    if (sp.act) habits.push('Активна ' + G.ACT[sp.act].name);
    if (sp.wx) habits.push('Любить: ' + Object.keys(sp.wx).map((k) => G.WEATHER[k].name.toLowerCase()).join(', '));
    const favTxt = sp.fav.length ? 'Найкраща наживка: ' + sp.fav.map((b) => G.BAITS[b].name.toLowerCase()).join(', ') : '';
    const where = G.LOC_LIST.filter((l) => G.LOCS[l].fish.includes(sp.id) || G.LOCS[l].boss === sp.id).map((l) => G.LOCS[l].place);
    const extra = (sp.redbook ? '<p class="redbook">Червона книга України — тільки відпустити</p>' : sp.protect ? '<p class="redbook">Вид під охороною — тільки відпустити</p>' : '') +
      (where.length ? `<p class="habit">Де: ${esc(where.join('; '))}</p>` : '');
    let detail;
    if (rec) {
      detail = `<div class="big">${img(G.sprites.fishURL(sp, 44, true))}</div><h3>${esc(sp.name)}</h3>${stars}<p>${esc(G.tpl(sp.fact))}</p>
        ${habits.length ? `<p class="habit">${esc(habits.join(' · '))}</p>` : ''}
        ${favTxt ? `<p class="habit">${esc(favTxt)}</p>` : ''}${extra}
        <dl class="kv"><dt>Впіймано</dt><dd>${rec.n}</dd><dt>Рекорд</dt><dd>${U.fmtW(rec.best)} · ${rec.cm} см</dd></dl>
        <div class="baitrow">${sp.baits.slice(0, 8).map((b) => `<img class="pix" src="${ui.baitIcon(b)}" title="${esc(G.BAITS[b].name)}" alt="${esc(G.BAITS[b].name)}">`).join('')}</div>`;
    } else {
      const fb = G.BAITS[sp.fav[0] || sp.baits[0]].name.toLowerCase();
      const need = G.game.rodFor ? G.game.rodFor(sp.w[1] * 0.75) : null;
      const big = sp.w[1] >= 100 && need ? ' Важить до ' + U.fmtW(sp.w[1]) + ' — знадобиться вудка «' + need.name + '».' : '';
      const hint = sp.golden ? 'Мешкає в Кораловій лагуні. Клює зрідка — будь уважним.' : sp.boss ? 'Бос! Коронована тінь з’являється рідко. Найкраще бере: ' + fb + '.' + big : 'Підказка: найкраще бере ' + fb + '.' + big;
      detail = `<div class="big">${img(G.sprites.fishURL(sp, 44, false))}</div><h3>???</h3>${stars}<p>${esc(hint)}</p>${habits.length ? `<p class="habit">${esc(habits.join(' · '))}</p>` : ''}${extra}`;
    }
    const toGuide = rec ? `<button class="btn alt" data-act="guideOpen" data-id="${sp.id}">${img(ico('guide'))}На що клює</button>` : '';
    return `<div class="album"><div class="fgrid">${cells}</div><div class="fdetail">${detail}${toGuide}<div class="complete">Колекція: ${got} з ${total}</div></div></div>`;
  };

  /* ---------- довідник риб: на які наживки клює, звички, де живе ---------- */
  ui.guide = { sel: null, place: 'here', kind: 'all', bait: null, q: '' };
  const isLure = (b) => G.BAITS[b].type === 'lure';
  const favFirst = (sp, list) => list.filter((b) => sp.fav.includes(b)).concat(list.filter((b) => !sp.fav.includes(b)));
  const fishWhere = (id) => G.LOC_LIST.filter((l) => G.LOCS[l].fish.includes(id) || G.LOCS[l].boss === id);
  const depthText = (d) => (d[0] >= 0.6 ? 'біля дна' : d[1] <= 0.5 ? 'біля поверхні' : d[0] <= 0.2 && d[1] >= 0.85 ? 'від поверхні до дна' : 'у товщі води');
  const kindsN = (n) => n + ' ' + (n % 10 === 1 && n % 100 !== 11 ? 'вид' : n % 10 >= 2 && n % 10 <= 4 && (n % 100 < 12 || n % 100 > 14) ? 'види' : 'видів');
  const multK = (k) => '×' + String(k).replace('.', ',');
  const guideList = () => {
    const g = ui.guide, loc = G.game.loc;
    return G.FISH_LIST.filter((id) => {
      const sp = G.FISH[id], lures = sp.baits.filter(isLure).length;
      if (g.bait && !sp.baits.includes(g.bait)) return false;
      if (g.place === 'here' && !(loc.fish.includes(id) || loc.boss === id)) return false;
      if (g.place !== 'here' && g.place !== 'all' && !fishWhere(id).some((l) => G.LOCS[l].region === g.place)) return false;
      if (g.kind === 'lure' && !lures) return false;
      if (g.kind === 'bait' && lures) return false;
      return true;
    });
  };
  const guideMatch = (name) => !ui.guide.q.trim() || name.toLowerCase().includes(ui.guide.q.trim().toLowerCase());
  // пошук за назвою: ховаємо зайві клітинки, не перемальовуючи вікно (щоб не губився фокус)
  ui.guideFilter = () => {
    let shown = 0;
    document.querySelectorAll('#mBody .gcell').forEach((c) => { const ok = guideMatch(c.dataset.name); c.hidden = !ok; shown += ok; });
    const e = $('#guideEmpty');
    if (e) e.hidden = shown > 0;
  };
  function guideBaitList(sp, list, title, none) {
    const rows = favFirst(sp, list).map((b) => `<li class="${sp.fav.includes(b) ? 'fav' : ''}">${img(ui.baitIcon(b))}<span>${esc(G.BAITS[b].name)}${sp.fav.includes(b) ? ' ★' : ''}</span></li>`).join('');
    return `<div class="gb-h">${esc(title)}</div>` + (rows ? `<ul class="gbl">${rows}</ul>` : `<p class="gnone">${esc(none)}</p>`);
  }
  function guideDetail(sp) {
    const s = SV(), rec = s.album[sp.id];
    const grp = G.sprites.groupOf(sp);
    const nat = sp.baits.filter((b) => !isLure(b)), art = sp.baits.filter(isLure);
    const bonus = G.ROD_LIST.map((r) => G.RODS[r]).filter((r) => r.bonus).flatMap((r) => Object.keys(r.bonus).filter((b) => sp.baits.includes(b)).map((b) => `«${r.name}»: ${G.BAITS[b].name.toLowerCase()} ${multK(r.bonus[b])}`));
    const rod = G.game.rodFor(sp.w[1] * 0.75);
    const where = fishWhere(sp.id).map((l) => G.LOCS[l].name + ' (' + G.LOCS[l].place + ')');
    const kv = [['Вага', U.fmtW(sp.w[0]) + ' – ' + U.fmtW(sp.w[1])], ['Тримається', depthText(sp.depth)]];
    if (sp.act) kv.push(['Активна', G.ACT[sp.act].name]);
    if (sp.wx) kv.push(['Любить', Object.keys(sp.wx).map((k) => G.WEATHER[k].name.toLowerCase()).join(', ')]);
    if (rod) kv.push(['Вудка', '«' + rod.name + '» або міцніша']);
    const tip = !art.length ? 'Тільки природна наживка: блешні й воблери ця риба ігнорує.'
      : !nat.length ? 'Хижак, що бере тільки штучні приманки. Веди приманку — тримай кнопку!'
      : 'Бере і природні наживки, і штучні приманки.';
    return `<div class="big">${img(G.sprites.fishURL(sp, 44, true))}</div><h3>${esc(sp.name)}</h3>
      <div class="stars" style="color:${G.RARITY[sp.r].color}">${'★'.repeat(sp.r)}<span class="off">${'★'.repeat(5 - sp.r)}</span> ${esc(G.RARITY[sp.r].name)}</div>
      ${grp ? `<div class="gtag g-${grp}">${esc(G.sprites.GROUPS[grp])}</div>` : ''}
      <p class="gstat ${rec ? 'got' : ''}">${rec ? 'У колекції: впіймано ' + rec.n + ' · рекорд ' + esc(U.fmtW(rec.best)) : 'Ще не впіймано'}</p>
      <h4 class="sub">Клює тільки на</h4>
      ${guideBaitList(sp, nat, 'Природні наживки', 'Природну наживку не бере')}
      ${guideBaitList(sp, art, 'Штучні приманки', 'На штучні приманки не клює')}
      <p class="habit">${esc(tip)}</p>
      ${sp.fav.length ? `<p class="gfav">★ улюблена: клює в ${String(G.FAV_BITE).replace('.', ',')} раза частіше</p>` : ''}
      ${bonus.map((t) => `<p class="gfav">${esc(t)}</p>`).join('')}
      <h4 class="sub">Звички</h4>
      <dl class="kv">${kv.map(([k, v]) => `<dt>${esc(k)}</dt><dd>${esc(v)}</dd>`).join('')}</dl>
      ${where.length ? `<p class="habit">Де: ${esc(where.join('; '))}</p>` : ''}
      ${sp.redbook ? '<p class="redbook">Червона книга України — тільки відпустити</p>' : sp.protect ? '<p class="redbook">Вид під охороною — тільки відпустити</p>' : ''}
      ${sp.fact ? `<p>${esc(G.tpl(sp.fact))}</p>` : ''}`;
  }
  function guideBaitCard(id) {
    const b = G.BAITS[id], fans = G.FISH_LIST.filter((f) => G.FISH[f].baits.includes(id));
    const favs = G.baitFans(id).map((f) => G.FISH[f].name);
    const kind = isLure(id) ? 'Штучна: не з’їдається, губиться при обриві. Працює в русі' : id === 'worm' ? 'Природна: копаєш сам, завжди є' : 'Природна: риба з’їдає її під час клювання';
    return `<div class="card bait">
      <div class="ic">${img(ui.baitIcon(id))}</div>
      <div class="ct"><div class="nm">${esc(b.name)}</div><div class="ds">${esc(b.desc)}</div><div class="ds">${esc(kind)}</div>
        ${favs.length ? `<div class="ds fav">★ Улюблена для: ${esc(favs.slice(0, 6).join(', '))}${favs.length > 6 ? ' і ще ' + (favs.length - 6) : ''}</div>` : ''}</div>
      <div class="row"><span class="ds">Клює <b>${kindsN(fans.length)}</b> · з рівня ${b.lvl}</span><button class="btn alt" data-act="guideBait" data-id="${id}">Хто клює</button></div>
    </div>`;
  }
  ui.r_guide = () => {
    const g = ui.guide, s = SV();
    if (ui.tab === 'baits') {
      const sec = (lure) => G.BAIT_LIST.filter((id) => isLure(id) === lure).map(guideBaitCard).join('');
      return `<p class="help">Кожна риба клює <b>тільки на свої наживки</b>. Натисни «Хто клює», щоб побачити всіх риб, яким підходить наживка.</p>
        <h4 class="sub">Природні наживки</h4><div class="list">${sec(false)}</div>
        <h4 class="sub">Штучні приманки</h4><div class="list">${sec(true)}</div>`;
    }
    if (ui.tab === 'rules') {
      const fl = G.RODS.flyrod.bonus.mushka, tr = G.RODS.troll.bonus.troll;
      const rules = [
        ['guide', 'Тільки свої наживки', 'Кожна риба клює лише на певні наживки. Якщо наживка не підходить — риба пропливе повз. Коли в цьому місці твою наживку не бере ніхто, гра підкаже: «Тут не клює».'],
        ['worm', 'Природні наживки', 'Черв’як, опариш, живець, креветка, кальмар… Риба з’їдає наживку під час клювання — одна штука на кожне клювання. Природна наживка може лежати нерухомо: запах поволі розходиться, тож що довше вона лежить, то з більшої відстані підпливає риба.'],
        ['spoon', 'Штучні приманки', 'Блешні, твістер, воблер, мушка, поппер… Не з’їдаються, але губляться, коли риба обриває волосінь чи приманка чіпляється. Працюють тільки в русі: тримай кнопку, щоб вести приманку, — тоді хижак помітить її здалеку. Нерухома приманка рибу майже не цікавить.'],
        ['star', 'Улюблена наживка ★', `Улюблена наживка — клює в ${String(G.FAV_BITE).replace('.', ',')} раза частіше. 15 риб на улюблену наживку — досягнення «Знавець наживок».`],
        ['reel', 'Вудка допомагає', `«${G.RODS.flyrod.name}»: мушка ${multK(fl)}. «${G.RODS.troll.name}»: тролінговий «октопус» ${multK(tr)}.`],
        ['gb_sweet', 'Прикормка', `«${G.GROUNDBAIT.sweet.name}» збирає мирну рибу, що любить природні й рослинні наживки. «${G.GROUNDBAIT.chum.name}» — морських хижаків і тих, хто бере штучні приманки.`],
        ['flag', 'Змагання на рівних', 'У змаганнях «на рівних» усі мають однакову вудку й будь-яку наживку, а улюблена наживка не дає переваги.']
      ];
      return `<div class="rules">${rules.map(([ic, t, d]) => `<div class="rule">${img(ico(ic))}<div><div class="nm">${esc(t)}</div><div class="ds">${esc(d)}</div></div></div>`).join('')}</div>
        <p class="mt"><button class="btn" data-act="guideTab" data-id="fish">${img(ico('guide'))}До списку риб</button></p>`;
    }
    const list = guideList();
    if (!g.sel || !list.includes(g.sel)) g.sel = list[0] || null;
    const places = [['here', 'Тут'], ['all', 'Усі']].concat(G.REGION_LIST.map((r) => [r, G.REGIONS[r].name]));
    const kinds = [['all', 'Будь-яка наживка'], ['lure', 'Бере штучні'], ['bait', 'Лише природні']];
    const seg = (act, opts, cur) => `<div class="seg">${opts.map(([k, n]) => `<button class="tab" data-act="${act}" data-id="${k}" aria-selected="${cur === k}">${esc(n)}</button>`).join('')}</div>`;
    const cells = list.map((id) => {
      const sp = G.FISH[id], rec = s.album[id], bs = favFirst(sp, sp.baits).slice(0, 4);
      return `<button class="fcell gcell" data-act="guideSel" data-id="${id}" data-name="${esc(sp.name.toLowerCase())}" aria-pressed="${g.sel === id}" ${guideMatch(sp.name) ? '' : 'hidden'}>
        <span class="fimg">${img(G.sprites.fishURL(sp, sp.boss ? 30 : 24, true))}</span>
        <span class="rar" style="background:${G.RARITY[sp.r].color}"></span>
        <span class="nm">${esc(sp.name)}</span>
        <span class="gbaits">${bs.map((b) => img(ui.baitIcon(b))).join('')}</span>
        ${rec ? '<span class="got" title="Уже в колекції">★</span>' : ''}</button>`;
    }).join('');
    const baitChip = g.bait ? `<div class="gchip">${img(ui.baitIcon(g.bait))}<span>Клює на «${esc(G.BAITS[g.bait].name)}»: ${kindsN(list.length)}</span><button class="btn alt" data-act="guideBaitOff">Скинути</button></div>` : '';
    return `<div class="guidewrap"><div class="gfilters"><input id="guideQ" type="search" maxlength="24" autocomplete="off" placeholder="Пошук риби" aria-label="Пошук риби за назвою" value="${esc(g.q)}">${seg('guideKind', kinds, g.kind)}</div>
      ${seg('guidePlace', places, g.place)}${baitChip}
      <div class="album guide"><div class="fgrid">${cells}<p class="help" id="guideEmpty" ${list.some((id) => guideMatch(G.FISH[id].name)) ? 'hidden' : ''}>Нікого не знайдено. Зміни фільтр.</p></div>
      <div class="fdetail">${g.sel ? guideDetail(G.FISH[g.sel]) : '<p>Обери рибу зліва.</p>'}</div></div></div>`;
  };

  /* ---------- інвентар: кейси, гардероб, бусти ---------- */
  ui.r_inv = () => {
    const s = SV();
    if (ui.tab === 'wardrobe') {
      return Object.keys(G.COSMETICS).map((slot) => `<h4 class="sub">${esc(G.SLOT_NAMES[slot])}</h4><div class="wgrid">${Object.keys(G.COSMETICS[slot]).map((id) => {
        const c = G.COSMETICS[slot][id], own = s.cos.owned[slot].includes(id), on = s.cos.equip[slot] === id;
        return `<button class="wcell ${on ? 'on' : ''} ${own ? '' : 'locked'}" data-act="${own ? 'equipCos' : 'noCos'}" data-id="${slot}:${id}" title="${esc(c.name)}">
          <span class="wimg">${img(G.sprites.cosmeticURL(slot, id))}</span><span class="nm">${own ? esc(c.name) : '???'}</span>${tierTag(c.tier)}</button>`;
      }).join('')}</div>`).join('') + '<p class="help mt">Нові речі випадають з кейсів.</p>';
    }
    if (ui.tab === 'boosts') {
      return `<div class="list">${Object.keys(G.BOOSTS).map((k) => {
        const b = G.BOOSTS[k], left = s.boosts[k];
        return `<div class="card ${left > 0 ? 'on' : ''}"><div class="ic">${img(ico(b.icon))}</div><div class="ct"><div class="nm">${esc(b.name)}</div><div class="ds">${esc(b.desc)}</div></div>
          <div class="row"><span class="ds">${left > 0 ? 'Діє ще ' + Math.ceil(left / 60) + ' хв' : 'Неактивний — випадає з кейсів'}</span></div></div>`;
      }).join('')}</div>`;
    }
    return `<div class="list three">${G.CASE_LIST.map((k) => {
      const c = G.CASES[k];
      return `<div class="card casecard ${s.cases[k] ? 'on' : ''}"><div class="ic big">${img(ico(c.icon))}</div><div class="ct"><div class="nm">${esc(c.name)} × ${s.cases[k]}</div><div class="ds">${oddsText(c)}</div></div>
        <div class="row"><button class="btn ${s.cases[k] ? 'green' : 'alt'}" data-act="openCase" data-id="${k}" ${s.cases[k] ? '' : 'disabled'}>Відкрити</button></div></div>`;
    }).join('')}</div><p class="help mt">Дублікат одягу перетворюється на монети.</p>`;
  };

  /* ---------- завдання ---------- */
  ui.r_tasks = () => {
    const s = SV();
    if (ui.tab === 'ach') {
      const done = G.ACH.filter((a) => s.ach[a.id]).length;
      return `<p class="help">Отримано ${done} з ${G.ACH.length}.</p><div class="achs">${G.ACH.map((a) => {
        const d = !!s.ach[a.id];
        return `<div class="ach ${d ? 'done' : 'off'}">${img(ico('trophy'))}<div><div class="nm">${esc(a.name)}</div><div class="ds">${esc(a.desc)}</div></div><div class="rw">${d ? 'Є!' : '+' + U.fmtN(a.reward) + (a.case ? ' ' + img(ico(G.CASES[a.case].icon), 'mini') : '')}</div></div>`;
      }).join('')}</div>`;
    }
    G.game.ensureContracts();
    return `<p class="help">Замовлення від рибного ринку. Виконай — забери нагороду. Невдале можна замінити за 30 монет.</p><div class="orders">${s.contracts.map((c) => {
      const ready = c.have >= c.need;
      return `<div class="order ${ready ? 'on' : ''}">${img(ico('list'))}<div class="ct"><div class="nm">${esc(c.text)}</div>
        <div class="prog"><span class="sbar"><i style="width:${Math.round((Math.min(c.have, c.need) / c.need) * 100)}%"></i></span><span>${Math.min(c.have, c.need)}/${c.need}</span></div></div>
        <div class="rw">${coinImg()}${c.reward.coins}${c.reward.case ? ' + ' + img(ico(G.CASES[c.reward.case].icon), 'mini') : ''}</div>
        ${ready ? `<button class="btn green" data-act="claim" data-id="${esc(c.id)}">Забрати</button>` : `<button class="btn alt" data-act="skip" data-id="${esc(c.id)}">Замінити</button>`}</div>`;
    }).join('')}</div>`;
  };

  /* ---------- змагання ---------- */
  ui.r_net = () => {
    const N = G.net, s = SV();
    if (!N.detected) return '<p class="help">Перевіряю зв’язок…</p>';
    const nickForm = `<form class="frm" data-act="saveNick"><label for="nickIn">Твій нік</label><input id="nickIn" maxlength="14" autocomplete="off" value="${esc(s.nick || N.myNick())}"><button class="btn alt" type="submit">Зберегти</button></form>`;
    if (!N.kind) {
      return `<p class="help">Змагання працюють між кількома пристроями, тому потрібен спільний «майданчик». Зараз гра відкрита як файл, без нього.</p>
        <ol class="steps"><li>На комп’ютері в теці гри двічі клацни <code>start-server.bat</code> (Windows) чи <code>start-server.command</code> (Mac). На Linux або Android у Termux: <code>./start-server.sh</code></li><li>Наведи камеру телефона на QR-код у вікні сервера або відкрий адресу, яку він покаже (напр. <code>http://192.168.0.5:8080</code>). Усі пристрої — в одній Wi-Fi.</li><li>Один гравець створює кімнату й показує свій QR-код, решта сканують його або обирають кімнату зі списку.</li></ol>
        <p class="help">Або грай в онлайн-версії гри на claude.ai — там кімнати працюють без сервера.</p>`;
    }
    const via = N.kind === 'room' ? 'Онлайн-кімнати claude.ai' : 'Сервер змагань';
    if (!N.room) {
      return `<p class="help">${esc(via)}: на зв’язку. Створи кімнату й назви код друзям — або введи код друга.</p>${nickForm}
        <div class="netrow"><button class="btn green big" data-act="netCreate">${img(ico('flag'))}Створити кімнату</button>
        <form class="frm" data-act="netJoin"><label for="codeIn">Код кімнати</label><input id="codeIn" maxlength="5" autocomplete="off" autocapitalize="none" placeholder="напр. k7mq"><button class="btn" type="submit">Увійти</button></form></div>
        ${N.err ? `<p class="err">${esc(N.err)}</p>` : ''}
        ${N.kind === 'ws' ? `<h3 class="sub">Кімнати в цій Wi-Fi</h3><div id="roomList" class="room-list">${ui.roomListHtml()}</div>` : ''}
        <p class="help small">Безпека: нік фільтрується, результати перевіряються (неможлива вага чи темп позначаються ⚠)${N.kind === 'ws' ? ', сервер додатково обмежує частоту й розмір повідомлень' : ''}.</p>`;
    }
    const peers = N.peers(), host = N.host(), amHost = N.amHost(), me = N.me();
    const busy = host && host.presence.st === 'play';
    const list = peers.map((p) => `<div class="pl ${p.isMe ? 'me' : ''} ${p.away ? 'away' : ''}">${img(ico(p === host ? 'trophy' : 'users'), 'mini')}<span>${esc(N.nickOf(p))}${p.isMe ? ' (ти)' : ''}</span><b class="${p.away ? '' : p.presence.ready || p === host ? 'ok' : ''}">${p.away ? 'немає зв’язку' : p === host ? 'хост' : p.presence.ready ? 'готовий' : 'чекає'}</b></div>`).join('');
    const ci = connInfo();
    // QR-запрошення: друг наводить камеру — і одразу потрапляє в цю кімнату
    let qr = '';
    if (N.kind === 'ws') {
      const ready = ui.qr && ui.qr.code === N.code;
      qr = `<div class="invite"><img id="qrImg" class="qr" alt="QR-код запрошення" ${ready ? `src="${ui.qr.src}"` : 'hidden'}><div><b>Запроси друзів</b><span>Наведи камеру телефона на код або відкрий:</span><code id="invUrl">${ready ? esc(ui.qr.url) : '…'}</code></div></div>`;
      if (!ready) ui.loadQr();
    }
    const cfg = ui.netCfg || (ui.netCfg = { mode: 'count', dur: 180, target: 5, loc: G.game.loc ? G.game.loc.id : 'river', fair: true });
    const hostControls = amHost ? `<div class="hostcfg">
        <div class="seg">${Object.keys(N.MODES).map((k) => `<button class="tab" data-act="cfgMode" data-id="${k}" aria-selected="${cfg.mode === k}">${esc(N.MODES[k].name)}</button>`).join('')}</div>
        <p class="help small">${esc(N.MODES[cfg.mode].desc)}</p>
        <div class="seg">${cfg.mode === 'target' ? [3, 5, 10].map((v) => `<button class="tab" data-act="cfgTarget" data-id="${v}" aria-selected="${cfg.target === v}">${v} риб</button>`).join('') : [120, 180, 300].map((v) => `<button class="tab" data-act="cfgDur" data-id="${v}" aria-selected="${cfg.dur === v}">${v / 60} хв</button>`).join('')}</div>
        <div class="seg">${G.LOC_LIST.map((id) => `<button class="tab" data-act="cfgLoc" data-id="${id}" aria-selected="${cfg.loc === id}">${esc(G.LOCS[id].name)}</button>`).join('')}</div>
        <div class="seg"><button class="tab" data-act="cfgFair" aria-selected="${cfg.fair}">Рівні умови: ${cfg.fair ? 'так' : 'ні'}</button></div>
        <button class="btn green big" data-act="netStart">${img(ico('flag'))}Почати змагання</button>
        ${peers.length < 2 ? '<p class="help small">Поки ти сам у кімнаті — можна почати й так, або дочекатися друзів.</p>' : ''}
      </div>` : `<div class="hostcfg"><p class="help">${busy ? 'Змагання вже йде — дочекайся наступного раунду.' : 'Хост обирає правила і запускає змагання.'}</p>
        <button class="btn ${me && me.presence.ready ? 'alt' : 'green'} big" data-act="netReady">${me && me.presence.ready ? 'Не готовий' : 'Я готовий!'}</button></div>`;
    return `<div class="lobby"><div class="lobby-l">
        <div class="code">Код кімнати<b>${esc(N.code.toUpperCase())}</b><button class="btn alt" data-act="copyCode">Копіювати</button></div>
        ${qr}
        <div class="players">${list}</div>
        <div class="conn ${ci.cls}"><i></i>Зв’язок: ${esc(ci.txt)}</div>
        <button class="btn danger" data-act="netLeave">Вийти з кімнати</button>
        ${N.err ? `<p class="err">${esc(N.err)}</p>` : ''}
      </div><div class="lobby-r">${hostControls}<div class="reacts"><span class="help small">Швидкі фрази:</span>${reactButtons()}</div>${nickForm}</div></div>`;
  };
  ui.roomListHtml = () => {
    const N = G.net;
    if (!N.rooms.length) return '<p class="help small">Поки немає відкритих кімнат. Створи свою — і вона з’явиться тут у друзів.</p>';
    return N.rooms.map((r) => `<div class="pl room"><span>${esc(r.code.toUpperCase())} · ${esc(r.host)}</span><b>${r.n}/${r.max}${r.play ? ' · йде гра' : ''}</b><button class="btn" data-act="joinRoom" data-id="${esc(r.code)}" ${r.n >= r.max ? 'disabled' : ''}>Увійти</button></div>`).join('');
  };
  ui.loadQr = () => {
    const N = G.net, code = N.code;
    if (ui.qrBusy === code) return;
    ui.qrBusy = code;
    N.inviteUrl().then((url) => N.qr(url).then((src) => {
      ui.qrBusy = null;
      if (!src || N.code !== code) return;
      ui.qr = { code, url, src };
      const el = $('#qrImg');
      if (el) { el.src = src; el.hidden = false; }
      const u = $('#invUrl');
      if (u) u.textContent = url;
    }));
  };
  // поки відкрито лобі без кімнати — оновлюємо список кімнат (лише сам список, щоб не збивати введення)
  setInterval(() => {
    const N = G.net;
    if (ui.screen !== 'net' || !N || N.kind !== 'ws' || N.room || document.hidden) return;
    const before = JSON.stringify(N.rooms);
    N.fetchRooms().then(() => { const el = $('#roomList'); if (el && JSON.stringify(N.rooms) !== before) el.innerHTML = ui.roomListHtml(); });
  }, 2000);

  ui.r_mini = () => {
    const s = SV();
    return `<p class="help">Відпочинь від риболовлі. Усі міні-ігри — на одну кнопку. Перші три гри за 10 хвилин дають повну нагороду.</p><div class="list three">${G.mini.LIST.map((id) => {
      const d = G.mini.DEFS[id], why = G.mini.available(id);
      return `<div class="card casecard"><div class="ic big">${img(ico(d.icon))}</div><div class="ct"><div class="nm">${esc(d.name)}</div><div class="ds">${esc(d.desc)}</div></div>
        <div class="row"><span class="ds">Рекорд: ${U.fmtN(s.mini[id].best)}</span>${why ? `<span class="need">${esc(why)}</span>` : `<button class="btn green" data-act="miniPlay" data-id="${id}">Грати</button>`}</div></div>`;
    }).join('')}</div>`;
  };
  /* ---------- Вікторина рибалки ---------- */
  ui.showQuiz = (st) => {
    const el = $('#quizOv'), q = st.qs[st.qi];
    if (!q) return;
    const done = st.answered != null, ok = done && st.answered === q.ans;
    const cls = (i) => (!done ? '' : i === q.ans ? 'green' : i === st.answered ? 'danger' : 'alt');
    el.innerHTML = `<div class="quiz"><div class="qhead"><span>Питання ${st.qi + 1} з ${st.qs.length}</span><b>Очки: ${st.score}</b></div>
      <span class="sbar qbar"><i id="qBar" style="width:${Math.round((Math.max(0, st.qt) / 12) * 100)}%"></i></span>
      <div class="qbody">${q.sp ? `<div class="qfish">${img(G.sprites.fishURL(q.sp, 44, true))}</div>` : ''}<p class="qtext">${esc(q.text)}</p></div>
      <div class="qopts">${q.opts.map((o, i) => `<button class="btn ${cls(i)}" data-act="quizAns" data-id="${i}" ${done ? 'disabled' : ''}>${i + 1}. ${esc(o)}</button>`).join('')}</div>
      ${done ? `<p class="qres ${ok ? 'ok' : 'bad'}">${ok ? 'Правильно!' : (st.answered < 0 ? 'Час вийшов! ' : 'Ні! ') + 'Відповідь: ' + esc(q.opts[q.ans])}${q.hint ? ' (' + esc(q.hint) + ')' : ''}</p>` : '<p class="qres">Тисни відповідь або клавіші 1–4</p>'}
      <button class="btn alt small" data-act="miniExit">Вийти</button></div>`;
    el.hidden = false;
  };
  ui.quizTick = (st) => { const b = $('#qBar'); if (b) b.style.width = Math.round((Math.max(0, st.qt) / 12) * 100) + '%'; };
  ui.hideQuiz = () => { const el = $('#quizOv'); el.hidden = true; el.innerHTML = ''; };
  document.addEventListener('keydown', (e) => {
    if ($('#quizOv') && !$('#quizOv').hidden && /^[1-4]$/.test(e.key)) { e.preventDefault(); G.mini.quizAnswer(+e.key - 1); }
  });
  ui.setMiniHud = (on) => { $('#miniExit').hidden = !on; $('.gear-chip').hidden = on; if (on) $('#gbBtn').hidden = true; else ui.updateHud(); $('.hud-top').style.visibility = on && G.mini.ownsScreen() ? 'hidden' : ''; };
  ui.showMiniResult = (r) => {
    ui.lastMini = r.id;
    const el = $('#results');
    el.innerHTML = `<div class="res-box"><h2>${esc(r.name)}</h2>
      <div class="bigscore">${U.fmtN(r.score)}<small>очок</small></div>
      ${r.isBest ? '<span class="badge rec">НОВИЙ РЕКОРД!</span>' : `<p class="help">Рекорд: ${U.fmtN(r.best)}</p>`}
      ${r.lines.map((l) => `<p class="help">${esc(l)}</p>`).join('')}
      <p class="prize">${coinImg()}+${U.fmtN(r.coins)} монет</p>
      <div class="tbtns center"><button class="btn green" data-act="miniAgain">Ще раз</button><button class="btn alt" data-act="resClose">Готово</button></div></div>`;
    el.hidden = false;
    G.game.paused = true;
  };

  /* ---------- налаштування ---------- */
  const setRow = (title, desc, ctrl) => `<div class="setrow"><div class="ct"><b>${title}</b>${desc ? `<div class="ds">${desc}</div>` : ''}</div>${ctrl}</div>`;
  const tog = (key) => { const v = SV().settings[key]; return `<button class="btn ${v ? 'green' : 'alt'}" data-act="setTog" data-id="${key}">${v ? 'Так' : 'Ні'}</button>`; };
  const seg = (key, opts) => { const v = SV().settings[key]; return `<div class="seg">${opts.map(([k, n]) => `<button class="tab" data-act="setVal" data-id="${key}:${k}" aria-selected="${String(v) === String(k)}">${n}</button>`).join('')}</div>`; };
  const slider = (key) => { const v = Math.round((SV().settings[key] == null ? 0.8 : SV().settings[key]) * 100); return `<div class="slider"><input type="range" id="set_${key}" min="0" max="100" step="5" value="${v}" data-set="${key}" aria-label="Гучність"><span id="set_${key}_v">${v}%</span></div>`; };
  ui.r_settings = () => {
    const st = SV().settings, s = SV();
    const matchNote = G.game.match ? '<p class="help">Під час змагання діють стандартні правила: складність «Нормально», звичайна доба й погода.</p>' : '';
    if (ui.tab === 'sound') {
      return `<div class="setts">
        ${setRow('Музика', 'Мелодії для кожної локації', tog('music'))}
        ${setRow('Гучність музики', '', slider('musicVol'))}
        ${setRow('Звуки', 'Сплески, котушка, дощ, грім', tog('sfx'))}
        ${setRow('Гучність звуків', '', slider('sfxVol'))}
        ${setRow('Вібрація', 'Телефон вібрує, коли клює і коли рветься волосінь', tog('vibrate'))}
      </div>`;
    }
    if (ui.tab === 'view') {
      const q = st.quality || 'auto';
      return `<div class="setts">
        <div class="setrow"><div class="ct"><b>Якість графіки</b><div class="ds">${G.Q && G.Q.low ? 'Зараз: економна' : 'Зараз: висока'}. «Авто» сама вмикає економну на слабких пристроях</div></div><div class="seg">${[['auto', 'Авто'], ['high', 'Висока'], ['low', 'Економна']].map(([k, n]) => `<button class="tab" data-act="quality" data-id="${k}" aria-selected="${q === k}">${n}</button>`).join('')}</div></div>
        ${setRow('Трясіння екрана', 'Під час підсічки, стрибків і боротьби з босом', tog('shake'))}
        ${setRow('Траєкторія закиду', 'Пунктир і хрестик, куди впаде приманка', tog('trajectory'))}
        ${setRow('Підказки', 'Навчальні написи внизу екрана (важливі «ТИСНИ!» лишаються)', tog('hints'))}
        ${setRow('На весь екран', 'Якщо браузер дозволяє', `<button class="btn alt" data-act="fullscreen">${img(ico('fullscreen'))}Розгорнути</button>`)}
      </div>`;
    }
    if (ui.tab === 'other') {
      return `<div class="setts">
        <p class="help"><b>Як грати.</b> Усе робиться однією кнопкою: мишка, дотик, пробіл або Enter. <b>Затисни</b> — замах, <b>відпусти</b> — закид. Коли поплавок <b>пірне</b> — тисни! Під час боротьби тримай стрілку манометра в <b>зеленому</b>: тримаєш кнопку — натяг росте, відпускаєш — слабшає. Наприкінці тисни, коли риска підсаку в зеленому. <b>Esc</b> або <b>P</b> — пауза.</p>
        <p class="help"><b>Погода й час.</b> Кожна риба має улюблений час доби й погоду — дивись в альбомі. Вітер зносить приманку, у тумані далеку рибу погано видно, у грозу великі риби активніші.</p>
        ${setRow('Почати спочатку', 'Стерти весь прогрес', `<button class="btn danger" data-act="reset">${ui.confirmReset ? 'Точно стерти?' : 'Скинути'}</button>`)}
      </div>`;
    }
    const D = G.game.DIFF[st.difficulty] || G.game.DIFF.normal;
    const diffDesc = { easy: 'Довше клює, волосінь міцніша, гачок надійніший, ширший підсак', normal: 'Збалансована риболовля', hard: 'Коротке клювання, риба сильніша, волосінь рветься швидше' }[st.difficulty];
    return `<div class="setts">${matchNote}
      <form class="setrow" data-act="saveHero"><div class="ct"><b>Ім’я героя</b><div class="ds">Видно на титулі та на фото улову</div></div><div class="frm"><input id="heroIn" maxlength="14" autocomplete="off" value="${esc(s.heroName || G.heroName())}"><button class="btn alt" type="submit">Зберегти</button></div></form>
      ${setRow('Складність', esc(D.name) + ': ' + esc(diffDesc), seg('difficulty', [['easy', 'Легко'], ['normal', 'Нормально'], ['hard', 'Складно']]))}
      ${setRow('Тривалість доби', 'Як швидко минає день і ніч', seg('dayLen', [[180, '3 хв'], [360, '6 хв'], [720, '12 хв'], [0, 'Стоп']]))}
      ${setRow('Час доби зараз', 'Перемотати годинник', `<div class="seg">${[['0.25', 'Світанок'], ['0.45', 'День'], ['0.76', 'Захід'], ['0.95', 'Ніч']].map(([k, n]) => `<button class="tab" data-act="setClock" data-id="${k}">${n}</button>`).join('')}</div>`)}
      ${setRow('Погода', 'Змінна — будь-яка; спокійна — без грози, туману й вітру', seg('weather', [['auto', 'Змінна'], ['calm', 'Спокійна'], ['clear', 'Завжди ясно']]))}
      ${setRow('Швидкий улов', 'Без фото: риба продається сама, не зупиняючи гру', tog('autoSell'))}
    </div>`;
  };

  /* ---------- пауза ---------- */
  ui.pauseOpen = false;
  ui.pause = (auto) => {
    if (ui.pauseOpen || $('#hud').hidden) return;
    if (['#modal', '#trophy', '#caseOv', '#legend', '#results'].some((s) => !$(s).hidden)) return;
    if (G.game.match) { if (!auto) ui.toast('Пауза недоступна', 'Змагання триває для всіх гравців', 'flag'); return; }
    ui.pauseOpen = true;
    G.game.paused = true;
    G.input.reset();
    try { if (G.audio.ctx) G.audio.ctx.suspend(); } catch (e) { /* ок */ }
    ui.renderPause();
    $('#pauseOv').hidden = false;
  };
  ui.renderPause = () => {
    const s = SV(), gm = G.game;
    const wx = gm.wx ? G.WEATHER[gm.wx.type].name : '';
    $('#pauseOv').innerHTML = `<div class="res-box pause-box"><h2>Пауза</h2>
      <p class="help">${esc(gm.loc ? gm.loc.name : '')} · ${esc(G.clockText(s.clock))} · ${esc(wx)}${G.mini.active ? ' · міні-гра «' + esc(G.mini.DEFS[G.mini.active.id].name) + '»' : ''}</p>
      <div class="pause-btns">
        <button class="btn green big" data-act="resume">Продовжити</button>
        <button class="btn alt" data-act="pauseSettings">${img(ico('gear'))}Налаштування</button>
        <button class="btn alt" data-act="pauseHelp">${img(ico('book'))}Як грати</button>
        <button class="btn alt" data-act="toTitle">Головне меню</button>
      </div>
      <p class="help small">Esc або P — продовжити. Прогрес зберігається автоматично.</p></div>`;
  };
  ui.resume = () => {
    if (!ui.pauseOpen) return;
    ui.pauseOpen = false;
    $('#pauseOv').hidden = true;
    G.game.paused = !$('#modal').hidden;
    G.input.reset();
    try { if (G.audio.ctx) G.audio.ctx.resume(); } catch (e) { /* ок */ }
  };
  ui.toTitle = () => {
    ui.resume();
    if (G.mini.active) G.mini.abort();
    const gm = G.game;
    gm.endCast();
    gm.hooked = null; gm.F = null; gm.show = null;
    gm.state = 'title';
    G.save.write();
    $('#hud').hidden = true;
    ui.showTitle();
  };

  /* ---------- дії ---------- */
  ui.act = (act, id, el) => {
    const s = SV(), N = G.net;
    const ok = () => { G.audio.play('buy'); G.save.write(); ui.updateHud(true); ui.render(); };
    const no = () => G.audio.play('deny');
    switch (act) {
      case 'buyRod': { const r = G.RODS[id]; if (r && s.coins >= r.price && r.lvl <= s.level && !s.rods.includes(id)) { s.coins -= r.price; s.rods.push(id); s.rod = id; ui.toast('Нова вудка!', r.name, 'star'); ok(); } else no(); break; }
      case 'equipRod': if (s.rods.includes(id)) { s.rod = id; ok(); } break;
      case 'buyBait': {
        const [bid, nStr] = String(id).split(':'), packs = nStr === '5' ? 5 : 1, b = G.BAITS[bid];
        const price = b ? ui.baitPrice(bid, packs) : Infinity;
        if (b && bid !== 'worm' && s.coins >= price && b.lvl <= s.level) {
          s.coins -= price;
          s.bag[bid] = Math.min(9999, (s.bag[bid] || 0) + b.pack * packs);
          if (s.bait === 'worm' && G.game.state !== 'fight') s.bait = bid;
          ui.toast('Куплено: ' + b.name, '+' + b.pack * packs + ' шт. · у сумці ' + s.bag[bid], 'bt_' + bid);
          ok();
        } else no();
        break;
      }
      case 'buyGb': { const g2 = G.GROUNDBAIT[id]; if (g2 && s.coins >= g2.price && g2.lvl <= s.level) { s.coins -= g2.price; s.gb[id] += g2.pack; ui.toast('Куплено', g2.name + ' × ' + g2.pack, g2.icon); ok(); } else no(); break; }
      case 'shopCat': ui.shopCat = id; G.audio.play('click'); ui.render(); break;
      case 'throwGb': if (!G.game.throwGb()) { if (!G.game.gbKind()) ui.open('shop', 'gb'); else no(); } break;
      case 'equipBait':
        if (!G.game.hasBait(id)) return no();
        s.bait = id;
        if (G.game.state === 'wait') G.game.endCast();
        ok();
        break;
      case 'buyUp': { const u = G.UPGRADES[id]; const p = u && u.prices[s.upgrades[id]]; if (p && s.coins >= p) { s.coins -= p; s.upgrades[id]++; ok(); } else no(); break; }
      case 'buyLoc': { const l = G.LOCS[id]; if (l && s.coins >= l.price && l.lvl <= s.level && !s.locs.includes(id)) { s.coins -= l.price; s.locs.push(id); ok(); ui.toast('Нове місце!', l.name, 'map'); } else no(); break; }
      case 'buyCase': { const c = G.CASES[id]; if (c && s.coins >= c.price) { s.coins -= c.price; s.cases[id]++; ok(); ui.toast('Куплено', c.name, c.icon); } else no(); break; }
      case 'goto':
        if (s.locs.includes(id) && !(G.mapView.anim && !G.mapView.anim.done)) {
          G.audio.play('click');
          const go = () => { G.mapView.anim = null; ui.close(); G.game.enter(id); };
          if (ui.screen === 'map') G.mapView.fly(id, go); else go();
        }
        break;
      case 'mapSel': ui.mapSel = id; G.audio.play('click'); ui.render(); break;
      case 'albumSel': ui.albumSel = id; G.audio.play('click'); ui.render(); break;
      case 'guideSel': ui.guide.sel = id; G.audio.play('click'); ui.render(); break;
      case 'guidePlace': ui.guide.place = id; G.audio.play('click'); ui.render(); break;
      case 'guideKind': ui.guide.kind = id; G.audio.play('click'); ui.render(); break;
      case 'guideTab': ui.tab = id; G.audio.play('click'); ui.render(); break;
      case 'guideBait': Object.assign(ui.guide, { bait: id, place: 'all', kind: 'all', q: '', sel: null }); ui.tab = 'fish'; G.audio.play('click'); ui.render(); $('#mBody').scrollTop = 0; break;
      case 'guideBaitOff': ui.guide.bait = null; G.audio.play('click'); ui.render(); break;
      case 'guideOpen': Object.assign(ui.guide, { sel: id, place: 'all', kind: 'all', bait: null, q: '' }); ui.open('guide', 'fish'); break;
      case 'guideHere': Object.assign(ui.guide, { sel: null, place: 'here', kind: 'all', bait: null, q: '' }); ui.open('guide', 'fish'); break;
      case 'toShop': ui.open('shop', 'baits'); break;
      case 'openCase': if (s.cases[id] > 0) ui.openCase(id); else no(); break;
      case 'equipCos': { const [slot, cid] = id.split(':'); if (s.cos.owned[slot] && s.cos.owned[slot].includes(cid)) { s.cos.equip[slot] = cid; ok(); } break; }
      case 'noCos': no(); G.fx.text('Знайди в кейсі!', G.game.L.heroX, G.game.L.feetY - 54, { c: '#ffe680', size: 1 }); break;
      case 'claim': G.game.claimContract(id); ui.updateHud(true); ui.render(); break;
      case 'skip': if (G.game.skipContract(id)) ok(); else no(); break;
      case 'toggle': s.settings[id] = !s.settings[id]; G.audio.applySettings(); G.save.write(); ui.render(); break;
      case 'setTog': s.settings[id] = !s.settings[id]; G.audio.applySettings(); G.save.write(); G.audio.play('click'); ui.render(); break;
      case 'setVal': {
        const [k, v] = id.split(':');
        s.settings[k] = k === 'dayLen' ? +v : v;
        if (k === 'weather') G.game.reweather();
        G.save.write(); G.audio.play('click'); ui.render(); ui.updateHud();
        break;
      }
      case 'setClock': s.clock = +id; G.save.write(); G.audio.play('click'); G.fx.text('Час: ' + G.clockText(s.clock), G.W / 2, 100, { c: '#ffffff', size: 1 }); break;
      case 'saveHero': { const n = G.sec.cleanNick($('#heroIn').value); s.heroName = n && n !== G.config.heroName ? n : ''; G.save.write(); $('#heroIn').value = G.heroName(); ui.toast('Ім’я збережено', G.heroName(), 'users'); break; }
      case 'pause': ui.pause(); break;
      case 'resume': ui.resume(); break;
      case 'pauseSettings': ui.open('settings', 'game'); break;
      case 'pauseHelp': ui.open('settings', 'other'); break;
      case 'toTitle': ui.toTitle(); break;
      case 'quality': s.settings.quality = id; if (id !== 'auto') G.Q.low = id === 'low'; else G.Q.low = false; G.Q.apply(); G.save.write(); ui.render(); break;
      case 'miniPlay': ui.close(); G.mini.start(id); break;
      case 'miniExit': G.mini.quit(); break;
      case 'quizAns': G.mini.quizAnswer(+id); break;
      case 'miniAgain': $('#results').hidden = true; G.game.paused = false; G.mini.start(ui.lastMini); break;
      case 'fullscreen': {
        const d = document.documentElement;
        try { const p = d.requestFullscreen ? d.requestFullscreen() : d.webkitRequestFullscreen && d.webkitRequestFullscreen(); if (p && p.catch) p.catch(() => ui.toast('Не вийшло', 'Браузер не дозволяє повний екран', 'gear')); } catch (e) { ui.toast('Не вийшло', 'Браузер не дозволяє повний екран', 'gear'); }
        break;
      }
      case 'reset':
        if (!ui.confirmReset) { ui.confirmReset = true; ui.render(); setTimeout(() => { ui.confirmReset = false; if (ui.screen === 'settings') ui.render(); }, 4000); }
        else { ui.confirmReset = false; G.save.reset(); ui.close(); G.game.enter('river'); ui.toast('Прогрес скинуто', 'Почнімо з початку!', 'star'); }
        break;
      // змагання
      case 'saveNick': { const v = $('#nickIn').value; const n = N.setNick(v); if (n) { $('#nickIn').value = n; ui.toast('Нік збережено', n, 'users'); } else no(); break; }
      case 'netCreate': N.create().then(() => ui.render()).catch((e) => { N.err = e.message; ui.render(); }); break;
      case 'netJoin': N.join($('#codeIn').value).then(() => ui.render()).catch((e) => { N.err = e.message; ui.render(); }); break;
      case 'netLeave': N.leave().then(() => ui.render()); break;
      case 'netReady': { const me = N.me(); N.setReady(!(me && me.presence.ready)); setTimeout(() => ui.render(), 50); break; }
      case 'netStart': N.start(ui.netCfg); break;
      case 'joinRoom': N.join(id).then(() => ui.render()).catch((e) => { N.err = e.message; ui.render(); }); break;
      case 'reactOpen': G.audio.play('click'); ui.toggleReact(); break;
      case 'react': if (N.react(id)) { G.audio.play('pop'); ui.toggleReact(false); } else no(); break;
      case 'startInvite': {
        const code = N.invite;
        ui.startGame(false);
        setTimeout(() => {
          ui.open('net');
          const go = () => N.join(code).then(() => { try { history.replaceState(null, '', location.pathname); } catch (e) { /* ок */ } ui.render(); }).catch((e) => { N.err = e.message; ui.render(); });
          N.detect().then(go);
        }, 250);
        break;
      }
      case 'cfgMode': ui.netCfg.mode = id; ui.render(); break;
      case 'cfgDur': ui.netCfg.dur = +id; ui.render(); break;
      case 'cfgTarget': ui.netCfg.target = +id; ui.render(); break;
      case 'cfgLoc': ui.netCfg.loc = id; ui.render(); break;
      case 'cfgFair': ui.netCfg.fair = !ui.netCfg.fair; ui.render(); break;
      case 'copyCode': {
        const code = (N.code || '').toUpperCase();
        try { navigator.clipboard.writeText(code).then(() => ui.toast('Скопійовано', code, 'list'), () => ui.toast('Код кімнати', code, 'list')); } catch (e) { ui.toast('Код кімнати', code, 'list'); }
        break;
      }
      case 'resLobby': $('#results').hidden = true; G.game.paused = false; ui.open('net'); break;
      case 'resClose': $('#results').hidden = true; G.game.paused = false; break;
      // оверлеї
      case 'sell': case 'release': case 'take': ui.closeTrophy(act); break;
      case 'caseTake': ui.closeCase(); break;
      case 'legendOk': ui.closeLegend(); break;
      case 'start': ui.startGame(false); break;
      case 'startNet': ui.startGame(true); break;
    }
  };

  /* ---------- фото улову ---------- */
  ui.showTrophy = (rec, photo) => {
    ui.trophyRec = rec;
    G.game.paused = true;
    G.input.reset();
    const el = $('#trophy'), sp = rec.sp;
    let badges = '';
    if (!rec.junk) {
      if (rec.isNew) badges += '<span class="badge new">НОВИЙ ВИД!</span>';
      if (rec.isRecord) badges += '<span class="badge rec">РЕКОРД!</span>';
      if (sp.boss) badges += `<span class="badge boss">${sp.golden ? 'ЛЕГЕНДА' : 'БОС'}</span>`;
      if (rec.w >= 1000) badges += '<span class="badge boss">ПОНАД ТОННУ!</span>';
      if (sp.redbook) badges += '<span class="badge red">ЧЕРВОНА КНИГА</span>';
      const grp = G.sprites.groupOf(sp);
      if (grp) badges += `<span class="badge grp g-${grp}">${esc(G.sprites.GROUPS[grp].toUpperCase())}</span>`;
      if (G.game.frenzy()) badges += '<span class="badge">ЖОР ×2</span>';
      if (rec.streak >= 3) badges += `<span class="badge streak">СЕРІЯ ×${rec.streak}</span>`;
    }
    if (rec.caseWon) badges += `<span class="badge case">+ ${esc(G.CASES[rec.caseWon].name.toUpperCase())}</span>`;
    const date = new Date().toLocaleDateString('uk-UA', { day: 'numeric', month: 'long' });
    let info;
    if (rec.junk) {
      info = `<div class="badges">${badges}</div><h3>${esc(sp.name)}</h3>
        ${rec.letter ? `<div class="letter">«${esc(rec.letter)}»<small>— записка в пляшці</small></div>` : `<p>${esc(rec.note || sp.fact)}</p>`}
        <dl class="tstats"><dt>Досвід</dt><dt>${rec.value ? 'Монети' : ''}</dt><dd>+${rec.xp} XP</dd><dd>${rec.value ? '+' + rec.value : ''}</dd></dl>
        <div class="tbtns"><button class="btn green" data-act="take">Забрати</button></div>`;
    } else {
      info = `<div class="badges">${badges}</div>
        <h3 style="color:${G.RARITY[sp.r].color}">${esc(sp.name)}</h3>
        <div class="stars">${'★'.repeat(sp.r)}<span class="off">${'★'.repeat(5 - sp.r)}</span></div>
        <dl class="tstats"><dt>Вага</dt><dt>Довжина</dt><dd>${U.fmtW(rec.w)}</dd><dd>${rec.cm} см</dd></dl>
        <p>${esc(G.tpl(sp.fact))}</p>
        ${rec.fav ? '<p class="favnote">Впіймано на улюблену наживку!</p>' : ''}
        ${rec.protect ? `<p class="redbook">${sp.redbook ? 'Червона книга України' : 'Вид під охороною'}: продавати не можна. За відпущену рибу — премія екологів.</p>
        <div class="tbtns"><button class="btn pink" data-act="release">${img(ico('heart'))}Відпустити · +${rec.value} і ×2 XP</button></div>` :
        `<div class="tbtns"><button class="btn" data-act="sell">${coinImg()}Продати +${rec.value}</button><button class="btn pink" data-act="release">${img(ico('heart'))}Відпустити · ×2 XP</button></div>`}`;
    }
    el.innerHTML = `<div class="tcard"><div class="polaroid"><canvas class="pix" width="${photo.width}" height="${photo.height}"></canvas><div class="cap">${esc(G.heroName())} · ${esc(date)}</div><div class="flash"></div></div><div class="tinfo">${info}</div></div>`;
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

  /* ---------- кейси: рулетка ---------- */
  function rollItem(caseId) {
    const c = G.CASES[caseId], s = SV();
    const tier = U.weighted(Object.keys(c.odds), (t) => c.odds[t]);
    let pool = G.ITEMS.filter((it) => it.tier === tier && !(it.kind === 'bait' && G.BAITS[it.bait].lvl > s.level + 2));
    if (!pool.length) pool = G.ITEMS.filter((it) => it.tier === tier);
    return U.pick(pool);
  }
  function itemIcon(it) {
    if (it.kind === 'coins') return ico('coin');
    if (it.kind === 'boost') return ico(G.BOOSTS[it.boost].icon);
    if (it.kind === 'bait') return ui.baitIcon(it.bait);
    if (it.kind === 'gb') return ico(G.GROUNDBAIT[it.gb].icon);
    return G.sprites.cosmeticURL(it.slot, it.cid);
  }
  const itemCard = (it) => `<div class="icard" style="--tc:${G.TIERS[it.tier].color}">${img(itemIcon(it))}<span>${esc(G.itemName(it))}</span></div>`;
  ui.openCase = (caseId) => {
    const s = SV();
    s.cases[caseId]--;
    s.stats.casesOpened++;
    const win = rollItem(caseId);
    const strip = [];
    for (let i = 0; i < 44; i++) strip.push(i === 36 ? win : rollItem(caseId));
    G.save.write();
    ui.caseWin = win;
    const el = $('#caseOv');
    el.innerHTML = `<div class="case-box"><h2>${esc(G.CASES[caseId].name)}</h2>
      <div class="reel-win"><div class="reel-strip">${strip.map(itemCard).join('')}</div><div class="reel-mark"></div></div>
      <div class="case-res" aria-live="polite"></div><div class="tbtns center"><button class="btn green" data-act="caseTake" disabled>Забрати</button></div></div>`;
    el.hidden = false;
    G.game.paused = true;
    G.audio.play('caseOpen');
    const stripEl = el.querySelector('.reel-strip'), winEl = el.querySelector('.reel-win');
    const card = stripEl.children[0];
    const cw = card.getBoundingClientRect().width + parseFloat(getComputedStyle(stripEl).columnGap || 0);
    const target = 36 * cw + cw / 2 - winEl.clientWidth / 2 + U.rand(-cw * 0.35, cw * 0.35);
    const reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const dur = reduce ? 0.3 : 5.2;
    requestAnimationFrame(() => {
      stripEl.style.transition = `transform ${dur}s cubic-bezier(.1,.72,.12,1)`;
      stripEl.style.transform = `translateX(${-target}px)`;
    });
    let lastIdx = -1;
    const t0 = performance.now();
    const tick = () => {
      if (el.hidden) return;
      const m = new DOMMatrix(getComputedStyle(stripEl).transform);
      const idx = Math.floor((-m.m41 + winEl.clientWidth / 2) / cw);
      if (idx !== lastIdx) { lastIdx = idx; G.audio.play('tick'); }
      if (performance.now() - t0 < dur * 1000 + 60) requestAnimationFrame(tick);
      else revealCase();
    };
    requestAnimationFrame(tick);
  };
  function revealCase() {
    const it = ui.caseWin, s = SV(), el = $('#caseOv');
    if (!it || !el.querySelector('.case-res')) return;
    let note = '';
    if (it.kind === 'coins') s.coins += it.amount;
    else if (it.kind === 'boost') { s.boosts[it.boost] = Math.min(3600, s.boosts[it.boost] + it.dur); note = 'Буст активовано!'; }
    else if (it.kind === 'bait') { s.bag[it.bait] = Math.min(9999, (s.bag[it.bait] || 0) + it.amount); note = 'У сумці: ' + s.bag[it.bait]; }
    else if (it.kind === 'gb') { s.gb[it.gb] += it.amount; note = 'Кнопка «Прикормка» внизу екрана'; }
    else if (it.kind === 'cosmetic') {
      const owned = s.cos.owned[it.slot];
      if (owned.includes(it.cid)) { const r = G.TIERS[it.tier].refund; s.coins += r; note = 'Дублікат — +' + r + ' монет'; }
      else { owned.push(it.cid); s.cos.equip[it.slot] = it.cid; note = 'Вже на Устимі!'; }
    }
    G.save.write();
    G.game.checkAch();
    ui.updateHud(true);
    el.querySelector('.case-res').innerHTML = `<div class="win" style="--tc:${G.TIERS[it.tier].color}">${img(itemIcon(it))}<div><b>${esc(G.itemName(it))}</b><span>${esc(G.TIERS[it.tier].name)}${note ? ' · ' + esc(note) : ''}</span></div></div>`;
    el.querySelector('[data-act=caseTake]').disabled = false;
    G.audio.play(it.tier === 'legendary' || it.tier === 'epic' ? 'legend' : 'reveal');
    if (it.tier === 'legendary') ui.fireworks = 3;
    ui.caseWin = null;
  }
  ui.closeCase = () => {
    $('#caseOv').hidden = true;
    $('#caseOv').innerHTML = '';
    G.game.paused = !$('#modal').hidden;
    G.input.reset();
    if (ui.screen) ui.render();
  };

  /* ---------- Золота Рибка ---------- */
  ui.showLegend = () => {
    const el = $('#legend');
    el.innerHTML = `<div class="w-wrap">
      ${img(G.sprites.fishURL(G.FISH.zolota, 48, true))}
      <h2>Казка збулася!</h2>
      <p>${esc(G.heroName())} упіймав саму Золоту Рибку! Вона дарує золотий кейс і обіцяє, що удача тепер завжди буде поруч.</p>
      <button class="btn" data-act="legendOk">Дякую, Золота Рибко!</button></div>`;
    el.hidden = false;
    G.game.paused = true;
    G.game.giveCase('gold', true);
    G.audio.play('legend');
    ui.fireworks = 6;
  };
  ui.closeLegend = () => { $('#legend').hidden = true; G.game.paused = false; G.input.reset(); G.fx.confettiRain(100); };

  /* ---------- результати змагання ---------- */
  ui.showResults = (res) => {
    const m = res.m, el = $('#results');
    const val = (r) => (m.mode === 'weight' ? U.fmtW(r.g / 1000) : m.mode === 'biggest' ? U.fmtW(r.b / 1000) : r.n + ' риб · ' + U.fmtW(r.g / 1000));
    el.innerHTML = `<div class="res-box"><h2>${res.won ? 'Перемога!' : res.place ? res.place + '-е місце' : 'Змагання завершено'}</h2>
      <p class="help">${esc(G.net.MODES[m.mode].name)} · ${esc(G.LOCS[m.loc].name)}</p>
      <div class="podium">${res.rows.map((r, i) => `<div class="pr ${r.isMe ? 'me' : ''} ${r.ok ? '' : 'bad'}"><span class="place">${r.ok ? i + 1 : '⚠'}</span><span class="nm">${esc(r.nick)}${r.isMe ? ' (ти)' : ''}</span><b>${esc(val(r))}</b>${r.ok ? '' : `<small>${esc(r.why || 'не перевірено')}</small>`}</div>`).join('')}</div>
      <p class="prize">${img(ico(G.CASES[res.prize].icon))}Нагорода: ${esc(G.CASES[res.prize].name)}</p>
      <div class="tbtns center"><button class="btn green" data-act="resLobby">До кімнати</button><button class="btn alt" data-act="resClose">Рибалити далі</button></div></div>`;
    el.hidden = false;
    G.game.paused = true;
    if (res.won) ui.fireworks = 5;
  };

  /* ---------- титульний екран ---------- */
  ui.showTitle = () => {
    const started = SV().stats.caught > 0;
    $('#title').innerHTML = `<div class="t-wrap">
      <h1 class="t-title">${esc(G.heroName())}<span>і Золота Рибка</span></h1>
      <div class="t-sub">піксельна рибалка</div>
      ${G.net && G.net.invite ? `<div class="t-invite">Тебе запросили в кімнату <b>${esc(G.net.invite.toUpperCase())}</b></div>` : ''}
      <div class="t-btns">${G.net && G.net.invite ? `<button class="btn green big" data-act="startInvite">${img(ico('users'))}Приєднатися</button>` : ''}<button class="btn big" data-act="start">${started ? 'Продовжити' : 'Грати'}</button><button class="btn alt big" data-act="startNet">${img(ico('flag'))}Змагання</button></div>
      <div class="t-hint">Одна кнопка: мишка, дотик або пробіл</div></div>`;
    $('#title').hidden = false;
  };
  ui.startGame = (toNet) => {
    G.audio.init();
    G.audio.play('magic');
    $('#title').hidden = true;
    $('#hud').hidden = false;
    G.input.reset();
    const s = SV();
    G.game.enter(s.loc || 'river');
    if (s.stats.caught === 0) G.fx.banner('Тиха річка', { sub: 'Впіймай свого першого окуня', c: '#ffffff', life: 3 });
    ui.updateHud();
    if (toNet) setTimeout(() => ui.open('net'), 200);
  };
})();

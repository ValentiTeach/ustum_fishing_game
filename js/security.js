/*
 * Часткова система безпеки.
 *  1. Підпис збереження: правка localStorage вручну виявляється, а монети/кейси скидаються.
 *  2. Санітизація збереження: типи, межі, тільки відомі id, рівень рахується з досвіду.
 *  3. Нікнейми: без керівних символів і HTML, обмеження довжини, фільтр образ.
 *  4. Перевірка результатів суперників у змаганні: неможливі темпи й ваги позначаються.
 * Це захист від випадкового чи «дитячого» читерства, а не від дослідника з DevTools:
 * усе, що виконується в браузері, у принципі можна змінити. Тому сервер змагань
 * (server/server.js) перевіряє результати ще раз на своєму боці.
 */
(function () {
  'use strict';
  const G = window.G, U = G.U;
  const SEC = (G.sec = {});

  /* ---------- хеш і підпис ---------- */
  // Два незалежні 32-бітні FNV-подібні хеші → 64-бітний підпис у hex
  function h32(str, seed) {
    let h = seed >>> 0;
    for (let i = 0; i < str.length; i++) {
      h ^= str.charCodeAt(i);
      h = Math.imul(h, 16777619);
      h ^= h >>> 13;
    }
    h = Math.imul(h ^ (h >>> 16), 2246822507);
    h = Math.imul(h ^ (h >>> 13), 3266489909);
    return (h ^ (h >>> 16)) >>> 0;
  }
  SEC.hash = (str) => h32(str, 2166136261).toString(16).padStart(8, '0') + h32(str, 0x9e3779b9).toString(16).padStart(8, '0');

  // Ключ пристрою: випадковий, зберігається окремо від сейву
  const DK = 'ustym-fishing-dk';
  function deviceKey() {
    let k = null;
    try { k = localStorage.getItem(DK); } catch (e) { /* немає сховища */ }
    if (!k || !/^[0-9a-f]{32}$/.test(k)) {
      const a = new Uint8Array(16);
      (window.crypto || {}).getRandomValues ? crypto.getRandomValues(a) : a.forEach((_, i) => (a[i] = Math.random() * 256));
      k = Array.from(a, (b) => b.toString(16).padStart(2, '0')).join('');
      try { localStorage.setItem(DK, k); } catch (e) { /* ок */ }
    }
    return k;
  }
  const PEPPER = 'ustym:pixel-fishing:v2';
  SEC.sign = (json) => SEC.hash(PEPPER + '|' + deviceKey() + '|' + json);
  SEC.pack = (data) => {
    const json = JSON.stringify(data);
    return JSON.stringify({ d: json, s: SEC.sign(json) });
  };
  // Повертає { data, tampered }
  SEC.unpack = (raw) => {
    if (!raw) return { data: null, tampered: false };
    let wrap;
    try { wrap = JSON.parse(raw); } catch (e) { return { data: null, tampered: true }; }
    if (wrap && typeof wrap.d === 'string' && typeof wrap.s === 'string') {
      let data = null;
      try { data = JSON.parse(wrap.d); } catch (e) { return { data: null, tampered: true }; }
      return { data, tampered: SEC.sign(wrap.d) !== wrap.s };
    }
    // старий формат без підпису — приймаємо один раз і підписуємо
    return { data: wrap, tampered: false, legacy: true };
  };

  /* ---------- санітизація збереження ---------- */
  const num = (v, min, max, def) => (typeof v === 'number' && isFinite(v) ? U.clamp(v, min, max) : def);
  const int = (v, min, max, def) => Math.round(num(v, min, max, def));
  const ids = (arr, dict, must) => {
    const out = Array.isArray(arr) ? arr.filter((x) => typeof x === 'string' && Object.prototype.hasOwnProperty.call(dict, x)) : [];
    for (const m of must || []) if (!out.includes(m)) out.unshift(m);
    return Array.from(new Set(out));
  };
  SEC.sanitize = (d, def) => {
    const s = def;
    if (!d || typeof d !== 'object') return s;
    s.coins = int(d.coins, 0, 9999999, s.coins);
    s.xp = int(d.xp, 0, 999999, 0);
    s.level = G.levelFromXp(s.xp); // рівень не можна «намалювати» — лише заробити досвідом
    s.rods = ids(d.rods, G.RODS, ['bamboo']);
    s.rod = s.rods.includes(d.rod) ? d.rod : s.rods[0];
    // сумка з наживками: лише відомі наживки й розумні кількості
    if (d.bag && typeof d.bag === 'object') {
      for (const id of G.BAIT_LIST) if (id !== 'worm' && d.bag[id] != null) { const n = int(d.bag[id], 0, 9999, 0); if (n > 0) s.bag[id] = n; }
    } else if (Array.isArray(d.baits)) {
      // старе збереження: куплені назавжди наживки перетворюємо на добрий запас
      for (const id of ids(d.baits, G.BAITS, [])) if (id !== 'worm') s.bag[id] = G.BAITS[id].type === 'lure' ? 5 : 60;
    }
    s.bait = d.bait === 'worm' || s.bag[d.bait] > 0 ? d.bait : 'worm';
    if (d.gb && typeof d.gb === 'object') for (const k in G.GROUNDBAIT) s.gb[k] = int(d.gb[k], 0, 999, 0);
    s.locs = ids(d.locs, G.LOCS, ['river']);
    s.loc = s.locs.includes(d.loc) ? d.loc : 'river';
    s.visited = ids(d.visited, G.LOCS, ['river']);
    if (d.upgrades && typeof d.upgrades === 'object') for (const k in s.upgrades) s.upgrades[k] = int(d.upgrades[k], 0, G.UPGRADES[k].prices.length, 0);
    if (d.album && typeof d.album === 'object') {
      for (const id of G.FISH_LIST) {
        const a = d.album[id];
        if (!a || typeof a !== 'object') continue;
        const sp = G.FISH[id];
        s.album[id] = { n: int(a.n, 1, 99999, 1), best: num(a.best, sp.w[0], sp.w[1], sp.w[0]), cm: int(a.cm, 1, 999, 1) };
      }
    }
    if (d.ach && typeof d.ach === 'object') for (const a of G.ACH) if (d.ach[a.id]) s.ach[a.id] = int(d.ach[a.id], 1, 9e15, 1);
    if (d.stats && typeof d.stats === 'object') for (const k in s.stats) s.stats[k] = num(d.stats[k], 0, 1e7, 0);
    if (d.tut && typeof d.tut === 'object') for (const k in s.tut) s.tut[k] = num(d.tut[k], 0, 1e6, 0);
    if (d.settings && typeof d.settings === 'object') {
      s.settings.music = d.settings.music !== false;
      s.settings.sfx = d.settings.sfx !== false;
      s.settings.quality = ['auto', 'high', 'low'].includes(d.settings.quality) ? d.settings.quality : 'auto';
      s.settings.musicVol = num(d.settings.musicVol, 0, 1, 0.8);
      s.settings.sfxVol = num(d.settings.sfxVol, 0, 1, 0.8);
      for (const k of ['shake', 'hints', 'trajectory', 'vibrate']) s.settings[k] = d.settings[k] !== false;
      s.settings.autoSell = d.settings.autoSell === true;
      s.settings.menuTheme = ['auto', 'christmas', 'autumn', 'spring', 'summer'].includes(d.settings.menuTheme) ? d.settings.menuTheme : 'auto';
      s.settings.difficulty = ['easy', 'normal', 'hard'].includes(d.settings.difficulty) ? d.settings.difficulty : 'normal';
      s.settings.dayLen = [0, 180, 360, 720].includes(d.settings.dayLen) ? d.settings.dayLen : 360;
      s.settings.weather = ['auto', 'calm', 'clear'].includes(d.settings.weather) ? d.settings.weather : 'auto';
      s.settings.drag = ['loose', 'medium', 'tight'].includes(d.settings.drag) ? d.settings.drag : 'medium';
    }
    if (d.mini && typeof d.mini === 'object') for (const k in s.mini) {
      const m = d.mini[k];
      if (!m || typeof m !== 'object') continue;
      s.mini[k].best = int(m.best, 0, 99999, 0);
      s.mini[k].last = Array.isArray(m.last) ? m.last.filter((x) => typeof x === 'number' && isFinite(x)).slice(-10) : [];
    }
    s.noteIdx = int(d.noteIdx, 0, 1e6, 0);
    s.clock = num(d.clock, 0, 0.9999, s.clock);
    s.day = int(d.day, 0, 1e6, 0);
    // косметика
    if (d.cos && typeof d.cos === 'object') {
      for (const slot in G.COSMETICS) {
        const owned = ids(d.cos.owned && d.cos.owned[slot], G.COSMETICS[slot], s.cos.owned[slot]);
        s.cos.owned[slot] = owned;
        const eq = d.cos.equip && d.cos.equip[slot];
        s.cos.equip[slot] = owned.includes(eq) ? eq : owned[0];
      }
    }
    if (d.cases && typeof d.cases === 'object') for (const k of G.CASE_LIST) s.cases[k] = int(d.cases[k], 0, 999, 0);
    if (d.boosts && typeof d.boosts === 'object') for (const k in G.BOOSTS) s.boosts[k] = num(d.boosts[k], 0, 3600, 0);
    if (Array.isArray(d.contracts)) s.contracts = d.contracts.filter(SEC.validContract).slice(0, 3);
    if (d.mp && typeof d.mp === 'object') { s.mp.played = int(d.mp.played, 0, 1e6, 0); s.mp.wins = int(d.mp.wins, 0, 1e6, 0); }
    s.nick = SEC.cleanNick(d.nick) || '';
    s.heroName = SEC.cleanNick(d.heroName) || '';
    return s;
  };
  SEC.validContract = (c) =>
    c && typeof c === 'object' && typeof c.type === 'string' && typeof c.text === 'string' && c.text.length < 120 &&
    typeof c.need === 'number' && c.need > 0 && c.need < 100 && typeof c.have === 'number' && c.have >= 0 &&
    c.reward && typeof c.reward.coins === 'number' && c.reward.coins >= 0 && c.reward.coins < 5000 &&
    (!c.reward.case || G.CASES[c.reward.case]);

  // Дії при виявленні підробки: прогрес лишається, «валюта» скидається
  SEC.penalize = (s) => {
    s.coins = Math.min(s.coins, 100);
    for (const k in s.cases) s.cases[k] = 0;
    for (const k in s.boosts) s.boosts[k] = 0;
    return s;
  };

  /* ---------- нікнейми ---------- */
  const BAD = ['дурень', 'дурак', 'ідіот', 'идиот', 'лох', 'тупий', 'тупой', 'fuck', 'shit', 'хуй', 'пізд', 'пизд', 'бля', 'сука'];
  SEC.cleanNick = (v) => {
    if (typeof v !== 'string') return '';
    let n = v.normalize('NFC')
      .replace(/[\u0000-\u001f\u007f-\u009f​-‏‪-‮⁠-⁯﻿]/g, '')
      .replace(/[<>&"'`\\/{}[\]]/g, '')
      .replace(/\s+/g, ' ')
      .trim()
      .slice(0, 14);
    const low = n.toLowerCase();
    if (BAD.some((b) => low.includes(b))) n = 'Рибалка';
    return n;
  };
  SEC.randomNick = () => U.pick(['Окунь', 'Щука', 'Сом', 'Карась', 'Короп', 'Йорж', 'Судак', 'Лящ']) + '-' + U.randi(10, 99);

  // Код кімнати: 4 символи без схожих (0/O, 1/I)
  const CODE_CH = 'abcdefghjkmnpqrstuvwxyz23456789';
  SEC.newCode = () => {
    const a = new Uint8Array(5);
    if (window.crypto && crypto.getRandomValues) crypto.getRandomValues(a); else a.forEach((_, i) => (a[i] = Math.random() * 256));
    return Array.from(a, (b) => CODE_CH[b % CODE_CH.length]).join('');
  };
  SEC.cleanCode = (v) => String(v || '').toLowerCase().replace(/[^a-z0-9]/g, '').slice(0, 5);

  /* ---------- перевірка результатів суперника ---------- */
  // sc: {n, g, b} — кількість, загальна вага (г), найбільша (г). elapsed — секунд від старту.
  SEC.checkScore = (sc, elapsed, locId) => {
    if (!sc || typeof sc !== 'object') return { ok: true, n: 0, g: 0, b: 0 };
    const n = int(sc.n, 0, 999, 0), g = int(sc.g, 0, 1e7, 0), b = int(sc.b, 0, 1e6, 0);
    const maxW = (locId && G.LOCS[locId] ? G.locMaxW(locId) : 200) * 1000;
    const why = [];
    if (n > Math.floor(Math.max(0, elapsed) / 3) + 1) why.push('занадто швидко');
    if (b > maxW + 1) why.push('неможлива вага');
    if (g > n * maxW + 1 || b > g + 1) why.push('рахунок не сходиться');
    return { ok: why.length === 0, n, g, b, why: why.join(', ') };
  };
})();

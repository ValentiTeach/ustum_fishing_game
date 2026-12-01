/* Дані гри: риби, вудки, наживки, локації, погода, кейси, косметика, досягнення */
(function () {
  'use strict';
  const G = window.G;

  G.RARITY = [
    null,
    { name: 'Звичайна', color: '#e9e4d4', spawn: 40 },
    { name: 'Незвичайна', color: '#63d471', spawn: 20 },
    { name: 'Рідкісна', color: '#5ab0ff', spawn: 9 },
    { name: 'Бос', color: '#d38bff', spawn: 0 },
    { name: 'Легендарна', color: '#ffd23f', spawn: 0 }
  ];

  /* Погода. bite — загальний множник клювання; light — множник освітлення */
  G.WEATHER = {
    clear: { name: 'Ясно', icon: 'w_sun', bite: 1, light: '#ffffff' },
    cloudy: { name: 'Хмарно', icon: 'w_cloud', bite: 1.1, light: '#d6dbe4', clouds: 9 },
    rain: { name: 'Дощ', icon: 'w_rain', bite: 1.25, light: '#b6bfcf', clouds: 10, rain: 5 },
    storm: { name: 'Гроза', icon: 'w_storm', bite: 1.4, light: '#8d95aa', clouds: 12, rain: 11, waves: 2.2, wind: 0.8 },
    fog: { name: 'Туман', icon: 'w_fog', bite: 1.15, light: '#e4e6ea', fog: true },
    snow: { name: 'Сніг', icon: 'w_snow', bite: 1.05, light: '#dde5ee', clouds: 6, snow: 3 },
    wind: { name: 'Вітер', icon: 'w_wind', bite: 0.95, light: '#f4f4f4', clouds: 5, wind: 1, waves: 1.6 }
  };
  // Час доби: 0..1, повний день триває DAY_LEN секунд
  G.DAY_LEN = 360;
  G.PHASES = { night: 'Ніч', dawn: 'Світанок', day: 'День', dusk: 'Захід' };
  G.phaseOf = (c) => (c < 0.2 || c >= 0.86 ? 'night' : c < 0.3 ? 'dawn' : c < 0.72 ? 'day' : 'dusk');
  G.clockText = (c) => {
    const m = Math.floor(((c * 24 + 0) % 24) * 60);
    return String(Math.floor(m / 60)).padStart(2, '0') + ':' + String(Math.floor((m % 60) / 10) * 10).padStart(2, '0');
  };
  // Активність риби за часом доби
  G.ACT = {
    day: { name: 'вдень', day: 1.35, dawn: 1, dusk: 1, night: 0.4 },
    night: { name: 'вночі', day: 0.35, dawn: 1.1, dusk: 1.1, night: 1.7 },
    twilight: { name: 'на світанку й заході', day: 0.8, dawn: 1.9, dusk: 1.9, night: 0.9 }
  };

  /*
   * Риби. shape — параметри процедурного піксель-художника (sprites.js).
   * act — коли активна; wx — улюблена погода (множники клювання).
   */
  const F = {
    /* ---------- Тиха річка ---------- */
    okun: { name: 'Окунь', r: 1, w: [0.08, 1.4], str: 1.0, end: 1.0, baits: ['worm', 'maggot', 'twister', 'spoon'], depth: [0.25, 0.9], speed: 1, price: 14, xp: 8, lenK: 40, act: 'day',
      fact: 'Смугастий розбійник з колючим плавцем. Ходить зграями й жадібно хапає приманку.',
      shape: { h: 0.34, back: '#3d5a24', side: '#b9b048', belly: '#f0e6c0', fin: '#e5582a', dorsalColor: '#6d6b38', stripes: { n: 6, w: 0.32, color: '#2a3a16', to: 0.45 }, dorsal: 0.32, spiky: true, eyeRing: '#f3c040', skew: 1.25, fork: 0.35 } },
    plitka: { name: 'Плітка', r: 1, w: [0.05, 0.7], str: 0.8, end: 0.8, baits: ['worm', 'maggot', 'corn'], depth: [0.1, 0.7], speed: 1.1, price: 10, xp: 6, lenK: 42,
      fact: 'Срібляста рибка з червоними очима. Плаває великими зграями.',
      shape: { h: 0.3, back: '#3b5670', side: '#c9d3dc', belly: '#f6f8f8', fin: '#d8503c', eyeRing: '#d83a2a', scales: true, fork: 0.6 } },
    yalets: { name: 'Ялець', r: 1, w: [0.04, 0.4], str: 0.7, end: 0.7, baits: ['maggot', 'worm'], depth: [0, 0.4], speed: 1.4, price: 9, xp: 5, lenK: 44, act: 'day', wx: { rain: 1.3 },
      fact: 'Стрімка рибка швидких річок. Ловить комах просто з поверхні.',
      shape: { h: 0.24, back: '#41566a', side: '#d0d8de', belly: '#fbfbfb', fin: '#c8c8a8', scales: true, fork: 0.7 } },
    yorzh: { name: 'Йорж', r: 1, w: [0.02, 0.18], str: 0.6, end: 0.6, baits: ['worm', 'maggot'], depth: [0.6, 1], speed: 0.8, price: 6, xp: 5, lenK: 38,
      fact: 'Маленький, колючий і слизький. Бери обережно!',
      shape: { h: 0.3, back: '#5a5434', side: '#9c9056', belly: '#d8cfa0', fin: '#8a7d4a', spots: { color: '#33301c', d: 0.22 }, spiky: true, dorsal: 0.36, eyeBig: true, skew: 0.9 } },
    chervonop: { name: 'Червоноперка', r: 2, w: [0.1, 0.9], str: 0.9, end: 0.9, baits: ['corn', 'maggot', 'worm'], depth: [0, 0.5], speed: 1.1, price: 18, xp: 12, lenK: 40, act: 'day',
      fact: 'Має яскраво-червоні плавці. Любить сонце і зарості очерету.',
      shape: { h: 0.36, back: '#4c5a2c', side: '#dcc46a', belly: '#f8eecc', fin: '#ec3228', scales: true, fork: 0.5 } },
    pidust: { name: 'Підуст', r: 2, w: [0.3, 1.6], str: 1.2, end: 1.1, baits: ['maggot', 'worm'], depth: [0.7, 1], speed: 1, price: 26, xp: 13, lenK: 42, wx: { cloudy: 1.3 },
      fact: 'Об’їдає водорості з каменів своїми твердими губами.',
      shape: { h: 0.26, back: '#34404a', side: '#a8b0b4', belly: '#e8eaea', fin: '#c25a3a', scales: true, fork: 0.6, skew: 0.9 } },
    holaven: { name: 'Голавль', r: 2, w: [0.3, 3], str: 1.4, end: 1.2, baits: ['worm', 'corn', 'wobbler'], depth: [0, 0.5], speed: 1.2, price: 30, xp: 15, lenK: 44, act: 'twilight',
      fact: 'Хитрий і обережний. Любить жуків, що падають у воду.',
      shape: { h: 0.27, back: '#2e3b3e', side: '#b6bcb0', belly: '#eceee6', fin: '#c86a3c', scales: true, round: 0.5, fork: 0.4 } },
    shchuka: { name: 'Щука', r: 3, w: [1, 9], str: 2.0, end: 1.4, jumper: true, baits: ['spoon', 'wobbler', 'twister'], depth: [0.2, 0.8], speed: 1.3, price: 60, xp: 30, lenK: 55, lenMul: 1.15, act: 'day', wx: { cloudy: 1.5, wind: 1.3 },
      fact: 'Зубаста хижачка-засідниця. Найкраще клює в похмуру погоду.',
      shape: { h: 0.18, tail: 0.14, back: '#32482a', side: '#7c9a48', belly: '#e8ecc8', fin: '#b8742c', spots: { color: '#d9e39a', d: 0.16, to: 0.35 }, snout: true, dorsal: 0.26, dStart: 0.12, dEnd: 0.3, round: 0.45, fork: 0.25 } },
    lyashch: { name: 'Лящ', r: 2, w: [0.5, 4.5], str: 1.3, end: 1.3, baits: ['worm', 'maggot', 'corn'], depth: [0.55, 1], speed: 0.8, price: 32, xp: 14, lenK: 38, act: 'night',
      fact: 'Високий і плаский, як тарілка. Ходить зграями по дну.',
      shape: { h: 0.46, back: '#4a4230', side: '#a88f5a', belly: '#e0d0a8', fin: '#5a5040', scales: true, fork: 0.7, skew: 1.3 } },
    sterlyad: { name: 'Стерлядь', r: 3, w: [0.6, 5], str: 1.8, end: 1.8, baits: ['worm'], depth: [0.85, 1], speed: 0.9, price: 85, xp: 34, lenK: 60, lenMul: 1.25, act: 'night', wx: { storm: 1.6, rain: 1.3 },
      fact: 'Родичка осетра з довгим носом і кістяними щитками на боках. Давня, як динозаври!',
      shape: { kind: 'sturgeon', h: 0.15, back: '#4a4a3a', side: '#8a8670', belly: '#e8dcc0', fin: '#6a6450', tail: 0.2 } },
    koroleva: { name: 'Щука-Королева', r: 4, boss: true, w: [12, 20], str: 3.2, end: 2.2, jumper: true, baits: ['spoon', 'wobbler', 'twister'], depth: [0.3, 0.8], speed: 1, price: 900, xp: 160, lenK: 58, lenMul: 1.15, slack: 2.8, wx: { cloudy: 1.5, storm: 1.5 },
      fact: 'Найстаріша щука річки. Кажуть, їй сто років і вона носить корону!',
      shape: { h: 0.19, tail: 0.14, back: '#1f3a2a', side: '#5c8a4a', belly: '#e0e8c0', fin: '#c0502a', spots: { color: '#e6f0a0', d: 0.2, to: 0.35 }, snout: true, dorsal: 0.26, dStart: 0.12, dEnd: 0.3, round: 0.45, fork: 0.25, crown: true } },

    /* ---------- Лісове озеро ---------- */
    karas: { name: 'Карась', r: 1, w: [0.1, 1.6], str: 0.9, end: 1.0, baits: ['worm', 'corn', 'maggot'], depth: [0.4, 1], speed: 0.8, price: 12, xp: 7, lenK: 36,
      fact: 'Золотистий і дуже живучий. Любить тихі теплі водойми.',
      shape: { h: 0.46, back: '#5a4a1c', side: '#d6a93a', belly: '#f3dc90', fin: '#9a6a2a', scales: true, round: 0.6, fork: 0.3 } },
    korop: { name: 'Короп', r: 2, w: [1, 12], str: 2.0, end: 1.8, baits: ['corn', 'worm'], depth: [0.5, 1], speed: 0.9, price: 45, xp: 18, lenK: 40, act: 'twilight',
      fact: 'Сильний велетень ставків. Найкраще клює на світанку.',
      shape: { h: 0.36, back: '#4a3a1a', side: '#b88a3a', belly: '#ecd290', fin: '#7a4a2a', scales: true, bigScales: true, whiskers: 'short', fork: 0.5, skew: 1.15 } },
    lyn: { name: 'Линь', r: 2, w: [0.3, 3], str: 1.2, end: 1.4, baits: ['worm', 'maggot'], depth: [0.6, 1], speed: 0.7, price: 34, xp: 15, lenK: 40, act: 'twilight', wx: { rain: 1.3 },
      fact: 'Зеленкуватий, з червоними очима і дуже слизький.',
      shape: { h: 0.33, back: '#2c3a1a', side: '#6c7a32', belly: '#c8c27a', fin: '#3c4a22', eyeRing: '#e03a2a', fork: 0 } },
    tovstolob: { name: 'Товстолобик', r: 2, w: [2, 14], str: 2.1, end: 1.6, jumper: true, baits: ['corn'], depth: [0, 0.4], speed: 1, price: 50, xp: 20, lenK: 44, act: 'day',
      fact: 'Великоголовий срібний велетень. Фільтрує воду, як пилосос.',
      shape: { h: 0.3, back: '#5a6a72', side: '#c4ccd0', belly: '#f4f6f6', fin: '#8a9498', scales: true, skew: 0.7, round: 0.6, fork: 0.5, eyeU: 0.92 } },
    amur: { name: 'Білий амур', r: 3, w: [2, 16], str: 2.4, end: 1.8, jumper: true, baits: ['corn'], depth: [0, 0.5], speed: 1.1, price: 70, xp: 32, lenK: 46, act: 'day',
      fact: 'Їсть водорості, як корова траву. І дуже високо стрибає!',
      shape: { h: 0.25, back: '#4a5236', side: '#b4b89a', belly: '#eceadc', fin: '#6a6a4a', scales: true, bigScales: true, fork: 0.45 } },
    sudak: { name: 'Судак', r: 3, w: [0.8, 7], str: 1.8, end: 1.4, baits: ['twister', 'wobbler', 'spoon'], depth: [0.5, 1], speed: 1.2, price: 65, xp: 30, lenK: 50, act: 'night', wx: { fog: 1.4, cloudy: 1.2 },
      fact: 'Має великі «скляні» очі й чудово бачить у темряві.',
      shape: { h: 0.22, back: '#3c4a44', side: '#9aa69a', belly: '#e8ece4', fin: '#7a8070', stripes: { n: 7, w: 0.28, color: '#2a3430', to: 0.15 }, spiky: true, dorsal: 0.3, eyeBig: true, eye: '#d8e0c0', fork: 0.5 } },
    zkorop: { name: 'Золотий Короп', r: 4, boss: true, w: [14, 28], str: 3.0, end: 2.6, baits: ['corn'], depth: [0.5, 1], speed: 0.8, price: 1100, xp: 170, lenK: 40, slack: 2.8, act: 'twilight',
      fact: 'Легендарний короп озера. Кожна його луска блищить, як монетка!',
      shape: { h: 0.37, back: '#a86a10', side: '#f2c040', belly: '#fff0b0', fin: '#e08a20', scales: true, bigScales: true, whiskers: 'short', fork: 0.5, skew: 1.15, crown: true } },

    /* ---------- Старий ставок ---------- */
    verkhovka: { name: 'Верховка', r: 1, w: [0.01, 0.06], str: 0.5, end: 0.5, baits: ['maggot', 'worm'], depth: [0, 0.3], speed: 1.5, price: 5, xp: 4, lenK: 40,
      fact: 'Крихітна рибка, що тримається під самою поверхнею.',
      shape: { h: 0.24, back: '#4a6270', side: '#d6dee2', belly: '#fbfbfb', fin: '#b8b8a0', lateral: { v: 0.05, w: 0.1, color: '#8ab0c0' }, fork: 0.6 } },
    rotan: { name: 'Ротан', r: 1, w: [0.05, 0.35], str: 0.7, end: 0.8, baits: ['worm', 'maggot'], depth: [0.4, 1], speed: 0.8, price: 8, xp: 6, lenK: 36,
      fact: 'Ротан-головешка: маленький, але з величезним ротом!',
      shape: { h: 0.32, back: '#2a2a1e', side: '#5a5432', belly: '#9a8e60', fin: '#3a3424', spots: { color: '#18180e', d: 0.25 }, skew: 0.8, round: 0.55, fork: 0 } },
    vuhor: { name: 'Вугор', r: 3, w: [0.4, 3], str: 1.6, end: 2.0, baits: ['worm', 'shrimp'], depth: [0.7, 1], speed: 1, price: 70, xp: 30, lenK: 75, lenMul: 1.5, act: 'night', wx: { storm: 1.7, rain: 1.3 },
      fact: 'Схожий на змію, але це риба! Подорожує тисячі кілометрів до моря.',
      shape: { kind: 'eel', h: 0.09, back: '#2a2c1a', side: '#6a6232', belly: '#c8bc7a', fin: '#4a4426', dorsal: 0.12, dStart: 0.3, dEnd: 0.98 } },
    som: { name: 'Сом', r: 3, w: [3, 30], str: 2.6, end: 2.4, baits: ['worm', 'wobbler', 'shrimp'], depth: [0.7, 1], speed: 0.8, price: 80, xp: 35, lenK: 55, lenMul: 1.2, act: 'night', wx: { storm: 1.8 },
      fact: 'Нічний велетень з довгими вусами. Вдень спить у глибокій ямі.',
      shape: { h: 0.2, back: '#2e3026', side: '#5a5c48', belly: '#c8c4b0', fin: '#3a3a2e', spots: { color: '#23251c', d: 0.3, to: 0.2 }, whiskers: 'long', dorsal: 0.12, dStart: 0.45, dEnd: 0.55, skew: 0.7, round: 0.55, fork: 0, tail: 0.12 } },
    carsom: { name: 'Цар-Сом', r: 4, boss: true, w: [40, 90], str: 3.8, end: 3.0, baits: ['worm', 'wobbler'], depth: [0.75, 1], speed: 0.7, price: 1500, xp: 200, lenK: 55, lenMul: 1.2, slack: 2.6, act: 'night', wx: { storm: 2 },
      fact: 'Володар ставка. Виходить на полювання вночі, коли гримить гроза.',
      shape: { h: 0.21, back: '#1c1e18', side: '#454838', belly: '#b8b4a0', fin: '#2a2a22', spots: { color: '#121410', d: 0.3, to: 0.2 }, whiskers: 'long', dorsal: 0.12, dStart: 0.45, dEnd: 0.55, skew: 0.7, round: 0.55, fork: 0, tail: 0.12, crown: true } },

    /* ---------- Зимова ополонка ---------- */
    syh: { name: 'Сиг', r: 2, w: [0.3, 3], str: 1.3, end: 1.2, baits: ['maggot', 'twister'], depth: [0.3, 0.8], speed: 1.1, price: 36, xp: 16, lenK: 44, act: 'day',
      fact: 'Срібляста північна риба з маленьким ротом. Любить крижану воду.',
      shape: { h: 0.26, back: '#46586a', side: '#d0d8e0', belly: '#fafcfc', fin: '#9aa4ae', scales: true, fork: 0.6, skew: 1.1 } },
    kharius: { name: 'Харіус', r: 3, w: [0.3, 2.5], str: 1.5, end: 1.2, jumper: true, baits: ['maggot', 'twister', 'spoon'], depth: [0, 0.6], speed: 1.3, price: 75, xp: 32, lenK: 44, act: 'day', wx: { snow: 1.4 },
      fact: 'На спині — величезний різнокольоровий плавець, як вітрило!',
      shape: { h: 0.24, back: '#3e4a5a', side: '#a8b0bc', belly: '#ecece8', fin: '#8a6aa0', sail: true, dorsal: 0.65, dStart: 0.3, dEnd: 0.72, dorsalColor: '#7a4a8a', spots: { color: '#2a2a3a', d: 0.08, to: 0 }, fork: 0.5 } },
    nalym: { name: 'Налим', r: 3, w: [0.5, 4], str: 1.4, end: 1.6, baits: ['worm', 'maggot'], depth: [0.7, 1], speed: 0.8, price: 55, xp: 26, lenK: 55, lenMul: 1.2, act: 'night', wx: { snow: 1.5, storm: 1.3 },
      fact: 'Єдиний родич тріски в наших річках. Найактивніший узимку вночі.',
      shape: { h: 0.18, back: '#3a3a22', side: '#7a7040', belly: '#d8d0a0', fin: '#5a5430', spots: { color: '#2a2a16', d: 0.32, to: 0.3 }, whiskers: 'one', dorsal: 0.14, dStart: 0.15, dEnd: 0.62, skew: 0.8, fork: 0, tail: 0.12 } },
    forel: { name: 'Форель', r: 2, w: [0.4, 5], str: 1.6, end: 1.3, jumper: true, baits: ['spoon', 'twister', 'worm', 'maggot'], depth: [0, 0.7], speed: 1.3, price: 50, xp: 22, lenK: 46, act: 'twilight', wx: { cloudy: 1.2 },
      fact: 'Любить холодну чисту воду. На боках — веселкова смужка!',
      shape: { h: 0.26, back: '#3a5240', side: '#b8c0a0', belly: '#f0ece0', fin: '#8a9a7a', lateral: { v: 0.05, w: 0.18, color: '#e47a8a' }, spots: { color: '#2a3020', d: 0.12, to: 0.2 }, fork: 0.35 } },
    taimen: { name: 'Крижаний Таймень', r: 4, boss: true, w: [20, 45], str: 3.4, end: 2.6, jumper: true, baits: ['spoon', 'wobbler'], depth: [0.3, 0.9], speed: 1, price: 1300, xp: 185, lenK: 52, lenMul: 1.1, slack: 2.8, wx: { snow: 1.6 },
      fact: 'Північний велетень, що приплив крижаними річками. Хвіст — червоний, як вогонь!',
      shape: { h: 0.22, back: '#4a3a32', side: '#a88068', belly: '#ecd8c8', fin: '#d0402a', tailColor: '#e0402a', spots: { color: '#2a1a14', d: 0.14, to: 0.3 }, fork: 0.3, crown: true } },

    /* ---------- Морський пірс ---------- */
    bychok: { name: 'Бичок', r: 1, w: [0.05, 0.45], str: 0.8, end: 0.8, baits: ['worm', 'shrimp'], depth: [0.8, 1], speed: 0.8, price: 9, xp: 6, lenK: 36,
      fact: 'Головатий бичок — улюбленець чорноморських рибалок!',
      shape: { h: 0.28, back: '#4a3a26', side: '#8a7046', belly: '#d8c8a0', fin: '#6a5434', spots: { color: '#2e2416', d: 0.3 }, skew: 0.7, round: 0.55, fork: 0 } },
    skumbriya: { name: 'Скумбрія', r: 1, w: [0.2, 1.5], str: 1.2, end: 1.0, jumper: true, baits: ['spoon', 'shrimp', 'twister'], depth: [0, 0.5], speed: 1.5, price: 20, xp: 10, lenK: 48, act: 'day', wx: { wind: 1.3 },
      fact: 'Швидка, як торпеда! На спині — хвилясті смужки.',
      shape: { h: 0.2, back: '#1f5a6a', side: '#a8c8d0', belly: '#f4f8f8', fin: '#5a8a90', stripes: { n: 9, w: 0.35, color: '#0f2a34', to: -0.25, wavy: true }, fork: 0.9, tail: 0.2 } },
    stavryda: { name: 'Ставрида', r: 1, w: [0.1, 0.6], str: 1.0, end: 0.9, baits: ['shrimp', 'spoon'], depth: [0.1, 0.6], speed: 1.3, price: 14, xp: 8, lenK: 44,
      fact: 'Срібляста морська рибка, що плаває великими зграями.',
      shape: { h: 0.25, back: '#3a6a80', side: '#c8d8e0', belly: '#fafcfc', fin: '#e8d070', lateral: { v: 0.0, w: 0.1, color: '#8aa6b4' }, fork: 0.85 } },
    barabulya: { name: 'Барабуля', r: 2, w: [0.05, 0.4], str: 0.9, end: 0.9, baits: ['shrimp', 'worm'], depth: [0.8, 1], speed: 1, price: 28, xp: 13, lenK: 36, act: 'day',
      fact: 'Рожева рибка з вусиками: ними вона мацає пісок, шукаючи їжу.',
      shape: { h: 0.27, back: '#c0503a', side: '#f0a08a', belly: '#fde8dc', fin: '#f0c060', lateral: { v: -0.05, w: 0.08, color: '#f8d070' }, whiskers: 'short', fork: 0.6, skew: 0.85 } },
    pelenhas: { name: 'Піленгас', r: 2, w: [0.5, 4], str: 1.5, end: 1.3, jumper: true, baits: ['shrimp', 'corn'], depth: [0, 0.5], speed: 1.2, price: 34, xp: 15, lenK: 46, wx: { wind: 1.2 },
      fact: 'Далекосхідний родич кефалі, що оселився в Чорному морі.',
      shape: { h: 0.22, back: '#3e4a52', side: '#aab4ba', belly: '#eef0f2', fin: '#c8a060', hstripes: true, fork: 0.55 } },
    kefal: { name: 'Кефаль', r: 2, w: [0.4, 3], str: 1.5, end: 1.3, jumper: true, baits: ['shrimp', 'corn'], depth: [0, 0.4], speed: 1.3, price: 30, xp: 14, lenK: 46, act: 'day',
      fact: 'Вміє вистрибувати з води, рятуючись від дельфінів!',
      shape: { h: 0.23, back: '#4a5a66', side: '#b4bec4', belly: '#eef0f2', fin: '#7a8a94', hstripes: true, fork: 0.6 } },
    lufar: { name: 'Луфар', r: 3, w: [0.8, 6], str: 2.2, end: 1.5, jumper: true, baits: ['spoon', 'wobbler'], depth: [0, 0.6], speed: 1.6, price: 80, xp: 33, lenK: 50, act: 'twilight', wx: { wind: 1.5, storm: 1.3 },
      fact: 'Зубастий морський розбійник. Полює зграями, як вовки.',
      shape: { h: 0.24, back: '#2a5a7a', side: '#9ab8c8', belly: '#f0f4f6', fin: '#3a6a8a', fork: 0.8, skew: 1.1, dorsal: 0.24 } },
    drakon: { name: 'Морський дракончик', r: 3, w: [0.1, 0.5], str: 1.2, end: 1.0, baits: ['shrimp', 'twister'], depth: [0.85, 1], speed: 0.9, price: 70, xp: 28, lenK: 40, act: 'night',
      fact: 'Ховається в піску. Колючки на спині отруйні — бери тільки в рукавицях!',
      shape: { h: 0.22, back: '#8a7a4a', side: '#d8c88a', belly: '#f4ecd0', fin: '#2a2a2a', dorsalColor: '#1a1a1a', spiky: true, dorsal: 0.4, dStart: 0.55, dEnd: 0.75, stripes: { n: 8, w: 0.2, color: '#5a6a8a', to: 0.1 }, fork: 0, skew: 0.9 } },
    kambala: { name: 'Камбала', r: 3, w: [0.5, 6], str: 1.7, end: 1.6, baits: ['shrimp', 'worm'], depth: [0.92, 1], speed: 0.6, price: 60, xp: 28, lenK: 38, lenMul: 0.9,
      fact: 'Пласка, як млинець! Обидва ока — на одному боці.',
      shape: { kind: 'flat', h: 0.55, back: '#6a5a40', side: '#8a7a58', belly: '#8a7a58', fin: '#a08c66', spots: { color: '#c8b890', d: 0.12, to: 1 }, fork: 0, tail: 0.1 } },
    skat: { name: 'Скат-хвостокол', r: 3, w: [2, 12], str: 2.3, end: 2.2, baits: ['shrimp'], depth: [0.9, 1], speed: 0.7, price: 95, xp: 38, lenK: 50, lenMul: 1.2, act: 'night', wx: { storm: 1.4 },
      fact: 'Ширяє над дном, наче підводний птах. Хвіст має гострий шип.',
      shape: { kind: 'ray', h: 0.5, back: '#5a5248', side: '#7a7060', belly: '#e8e0d0', fin: '#4a443a', spots: { color: '#9a907a', d: 0.1 } } },
    katran: { name: 'Катран', r: 3, w: [3, 14], str: 2.6, end: 2.0, baits: ['shrimp', 'wobbler'], depth: [0.4, 1], speed: 1.2, price: 90, xp: 36, lenK: 55, lenMul: 1.15, act: 'night',
      fact: 'Маленька чорноморська акула. Для людей зовсім не страшна!',
      shape: { kind: 'shark', h: 0.17, back: '#5a6670', side: '#8a96a0', belly: '#eef0f2', fin: '#5a6670', spots: { color: '#e8eef2', d: 0.06, to: -0.2 }, tail: 0.22, dStart: 0.42, dEnd: 0.6 } },
    tunets: { name: 'Великий Тунець', r: 4, boss: true, w: [60, 160], str: 4.2, end: 3.0, jumper: true, baits: ['wobbler', 'shrimp'], depth: [0.1, 0.7], speed: 1.4, price: 2000, xp: 240, lenK: 50, slack: 2.6, wx: { wind: 1.5, storm: 1.4 },
      fact: 'Тунець плаває зі швидкістю автомобіля! Справжній морський силач.',
      shape: { h: 0.3, back: '#1a2a5a', side: '#7a8ab0', belly: '#f0f2f8', fin: '#f2c94c', fork: 1, tail: 0.2, dorsal: 0.3, dStart: 0.45, dEnd: 0.6, crown: true } },

    /* ---------- Коралова лагуна ---------- */
    kloun: { name: 'Риба-клоун', r: 1, w: [0.05, 0.25], str: 0.8, end: 0.8, baits: ['shrimp', 'squid'], depth: [0.4, 1], speed: 0.9, price: 22, xp: 10, lenK: 30, lenMul: 0.9, act: 'day',
      fact: 'Живе серед актиній, які жалять усіх, крім неї.',
      shape: { h: 0.4, back: '#e8641a', side: '#ff8a2a', belly: '#ffb05a', fin: '#f07020', stripes: { n: 3, w: 0.16, color: '#ffffff', to: 1, edge: '#1a1a1a' }, fork: 0, round: 0.6 } },
    khirurh: { name: 'Синій хірург', r: 2, w: [0.2, 1.2], str: 1.1, end: 1.0, baits: ['shrimp', 'squid'], depth: [0.2, 0.8], speed: 1.2, price: 40, xp: 18, lenK: 34, act: 'day',
      fact: 'Яскраво-синя з жовтим хвостом. Біля хвоста має гострий «скальпель».',
      shape: { h: 0.44, back: '#1a3aa8', side: '#2a6ae8', belly: '#5a9af8', fin: '#1a2a7a', tailColor: '#ffd23f', stripes: { n: 1, w: 0.5, color: '#101a4a', to: -0.2 }, fork: 0.3, round: 0.6 } },
    papuha: { name: 'Риба-папуга', r: 2, w: [0.5, 4], str: 1.4, end: 1.3, baits: ['shrimp', 'corn'], depth: [0.3, 0.9], speed: 1, price: 46, xp: 20, lenK: 40, act: 'day',
      fact: 'Гризе корали дзьобом і перетворює їх на білий пісок пляжів.',
      shape: { h: 0.36, back: '#1a9a7a', side: '#3ad0a0', belly: '#9af0d0', fin: '#ff6aa8', scales: true, bigScales: true, spots: { color: '#ff8ac0', d: 0.08 }, fork: 0.3 } },
    kulka: { name: 'Риба-кулька', r: 2, w: [0.3, 2], str: 1.0, end: 1.0, baits: ['shrimp', 'squid'], depth: [0.2, 0.9], speed: 0.7, price: 45, xp: 20, lenK: 30, lenMul: 0.8,
      fact: 'Коли злякається — надувається, як повітряна кулька!',
      shape: { kind: 'puffer', h: 0.8, back: '#e0b040', side: '#ffd86a', belly: '#fff4c8', fin: '#ff9a3a', spots: { color: '#b07a20', d: 0.18 } } },
    veselka: { name: 'Веселкова рибка', r: 2, w: [0.2, 2], str: 1.1, end: 1.0, baits: ['squid', 'shrimp'], depth: [0, 0.7], speed: 1.2, price: 50, xp: 22, lenK: 40, wx: { rain: 1.5 },
      fact: 'Після дощу переливається всіма кольорами веселки.',
      shape: { h: 0.32, back: '#ff4d6d', side: '#ffe14d', belly: '#ffffff', fin: '#9a6bff', rainbow: true, fork: 0.6 } },
    anhel: { name: 'Риба-ангел', r: 3, w: [0.3, 1.8], str: 1.3, end: 1.2, baits: ['squid', 'shrimp'], depth: [0.3, 0.9], speed: 0.9, price: 85, xp: 34, lenK: 30, act: 'twilight',
      fact: 'Висока й тонка, з довгими плавцями-вуалями. Найкрасивіша на рифі.',
      shape: { h: 0.62, back: '#1a2a7a', side: '#ffd23f', belly: '#fff0a0', fin: '#2a6ae8', stripes: { n: 4, w: 0.25, color: '#1a2a7a', to: 1 }, dorsal: 0.45, anal: 0.45, fork: 0, round: 0.55 } },
    murena: { name: 'Мурена', r: 3, w: [1, 8], str: 2.2, end: 2.2, baits: ['squid', 'shrimp'], depth: [0.8, 1], speed: 0.9, price: 90, xp: 36, lenK: 70, lenMul: 1.5, act: 'night',
      fact: 'Ховається в норах рифу й позіхає, показуючи зуби. Так вона дихає!',
      shape: { kind: 'eel', h: 0.11, back: '#3a4a1a', side: '#7a8a2a', belly: '#c8c86a', fin: '#5a6a20', spots: { color: '#f0e070', d: 0.25, to: 1 }, dorsal: 0.14, dStart: 0.2, dEnd: 0.98 } },
    zolota: { name: 'Золота Рибка', r: 5, boss: true, golden: true, w: [0.4, 1], str: 1.8, end: 1.4, baits: G_ALL_BAITS(), depth: [0.1, 0.7], speed: 1.1, price: 3000, xp: 400, lenK: 36, lenMul: 1.6, slack: 3.4,
      fact: 'Та сама, з казки! Кажуть, хто її впіймає — тому щастить усе життя.',
      shape: { h: 0.36, back: '#ff8a00', side: '#ffc21a', belly: '#fff2a8', fin: '#ffb020', tailColor: '#ffcf4a', tail: 0.36, tailSpread: 1.5, fork: 0.5, scales: true, crown: true, dorsal: 0.4 } }
  };
  function G_ALL_BAITS() { return ['worm', 'maggot', 'corn', 'shrimp', 'squid', 'twister', 'spoon', 'wobbler']; }
  for (const id in F) F[id].id = id;
  G.FISH = F;
  G.FISH_LIST = Object.keys(F);

  /* Улов-несподіванка: клює, коли наживку довго ніхто не чіпає */
  G.JUNK = {
    boot: { id: 'boot', junk: true, name: 'Старий чобіт', weight: 30, w: [0.6, 1.2], icon: 'boot', price: 3, xp: 4, fact: 'Хтось загубив чобіт. Дякуємо, що очищаєш воду!' },
    can: { id: 'can', junk: true, name: 'Бляшанка', weight: 25, w: [0.05, 0.2], icon: 'can', price: 2, xp: 3, fact: 'Сміттю не місце у воді. Ти справжній захисник природи!' },
    bottle: { id: 'bottle', junk: true, name: 'Пляшка із запискою', weight: 22, w: [0.3, 0.5], icon: 'bottle', price: 10, xp: 10, fact: 'Всередині — записка від іншого рибалки.' },
    chest: { id: 'chest', junk: true, name: 'Скриня зі скарбом', weight: 10, w: [3, 6], icon: 'chest', price: 0, xp: 25, fact: 'Справжній скарб! Монети так і блищать.' },
    lostcase: { id: 'lostcase', junk: true, name: 'Загублений кейс', weight: 13, w: [1, 2], icon: 'case_wood', price: 0, xp: 15, fact: 'Хтось упустив кейс у воду. Тепер він твій!' }
  };

  G.RODS = {
    bamboo: { name: 'Бамбукова вудочка', price: 0, lvl: 1, power: 1.0, reel: 20, cast: 0.55, line: 150, sens: 1.0, luck: 0, len: 26,
      col: { blank: '#d8b85a', handle: '#8a5a2a', reel: '#7a7a7a', tip: '#f0e0a0' }, desc: 'Перша вудка кожного рибалки. Легка і надійна.' },
    orange: { name: 'Помаранчевий спінінг', price: 200, lvl: 2, power: 1.5, reel: 26, cast: 0.75, line: 190, sens: 1.1, luck: 0.05, len: 28,
      col: { blank: '#22222a', handle: '#3a3a44', reel: '#ff7a1a', tip: '#ff7a1a' }, desc: 'Чорний спінінг з помаранчевою котушкою. Улюблений у Устима.' },
    feeder: { name: 'Карбоновий фідер', price: 700, lvl: 4, power: 2.2, reel: 30, cast: 0.9, line: 230, sens: 1.25, luck: 0.1, len: 30,
      col: { blank: '#3a4a6a', handle: '#c9a46a', reel: '#c0c8d8', tip: '#ffe14d' }, desc: 'Чутливий кінчик помічає навіть найобережніше клювання.' },
    sea: { name: 'Морський богатир', price: 1800, lvl: 6, power: 3.2, reel: 34, cast: 1.0, line: 280, sens: 1.15, luck: 0.12, len: 30,
      col: { blank: '#e8e8f0', handle: '#2a3a7a', reel: '#ffd23f', tip: '#ff4d4d' }, desc: 'Витримає навіть акулу! Для найбільших риб.' },
    rainbow: { name: 'Райдужна вудка', price: 4000, lvl: 8, power: 4.2, reel: 40, cast: 1.0, line: 320, sens: 1.5, luck: 0.3, len: 31, rainbow: true,
      col: { blank: '#ff6fa8', handle: '#ffd23f', reel: '#7a5cff', tip: '#ffffff' }, desc: 'Легендарна вудка. З нею Золота Рибка може клюнути будь-де.' }
  };
  for (const id in G.RODS) G.RODS[id].id = id;
  G.ROD_LIST = Object.keys(G.RODS);
  G.FAIR_ROD = 'feeder'; // однакова вудка для чесних змагань

  G.BAITS = {
    worm: { name: "Черв'як", type: 'bait', price: 0, lvl: 1, desc: 'Улюблена їжа майже всіх прісноводних риб.' },
    maggot: { name: 'Опариш', type: 'bait', price: 40, lvl: 1, desc: 'Дрібні риби його просто обожнюють.' },
    corn: { name: 'Кукурудза', type: 'bait', price: 80, lvl: 2, desc: 'Солодка приманка для коропа, карася й амура.' },
    twister: { name: 'Твістер', type: 'lure', price: 100, lvl: 2, desc: 'Гумова рибка з хвостиком. Тримай кнопку — і вона «пливе».' },
    spoon: { name: 'Блешня', type: 'lure', price: 220, lvl: 3, desc: 'Блищить під водою. Щуки не можуть встояти!' },
    shrimp: { name: 'Креветка', type: 'bait', price: 150, lvl: 5, desc: 'Делікатес для морських мешканців і вугрів.' },
    wobbler: { name: 'Воблер', type: 'lure', price: 400, lvl: 5, desc: 'Схожий на справжню рибку. Для великих хижаків.' },
    squid: { name: 'Кальмар', type: 'bait', price: 300, lvl: 7, desc: 'Шматочки кальмара — найкраща наживка для мешканців рифу.' }
  };
  for (const id in G.BAITS) G.BAITS[id].id = id;
  G.BAIT_LIST = Object.keys(G.BAITS);

  G.UPGRADES = {
    line: { name: 'Міцна волосінь', desc: '+12% міцності за рівень — риба рідше рве волосінь', prices: [150, 450, 1100], icon: 'line' },
    reel: { name: 'Швидка котушка', desc: '+12% швидкості підтягування за рівень', prices: [150, 450, 1100], icon: 'reel' },
    luck: { name: 'Щасливий гачок', desc: 'Більше рідкісних риб і довше клювання', prices: [200, 600, 1500], icon: 'star' }
  };

  G.LOCS = {
    river: { name: 'Тиха річка', lvl: 1, price: 0, music: 'river', theme: 'river',
      desc: 'Рідна річка з гравійним берегом. Тут {name} упіймав свого першого окуня.',
      weather: { clear: 4, cloudy: 3, rain: 2, storm: 1, fog: 1, wind: 2 },
      fish: ['okun', 'plitka', 'yalets', 'yorzh', 'chervonop', 'pidust', 'holaven', 'shchuka', 'lyashch', 'sterlyad'], boss: 'koroleva',
      layout: { kind: 'shore', shoreX: 92, waterY: 106, feetY: 102, heroX: 58, depth: 64 } },
    lake: { name: 'Лісове озеро', lvl: 2, price: 100, music: 'lake', theme: 'lake',
      desc: 'Тихе озеро серед сосен. На світанку тут клюють коропи.',
      weather: { clear: 4, cloudy: 3, rain: 2, storm: 1, fog: 2, wind: 1 },
      fish: ['karas', 'okun', 'korop', 'lyn', 'tovstolob', 'amur', 'sudak', 'shchuka'], boss: 'zkorop',
      layout: { kind: 'shore', shoreX: 94, waterY: 108, feetY: 104, heroX: 60, depth: 62 } },
    pond: { name: 'Старий ставок', lvl: 3, price: 250, music: 'pond', theme: 'pond',
      desc: 'Латаття, верба і загадкові нічні велетні.',
      weather: { clear: 3, cloudy: 3, rain: 2, storm: 1.5, fog: 2 },
      fish: ['verkhovka', 'rotan', 'karas', 'lyn', 'vuhor', 'som'], boss: 'carsom',
      layout: { kind: 'shore', shoreX: 88, waterY: 108, feetY: 104, heroX: 54, depth: 58 } },
    winter: { name: 'Зимова ополонка', lvl: 5, price: 500, music: 'winter', theme: 'winter',
      desc: 'Підлідна риболовля! Приманка йде просто вниз, у лунку.',
      weather: { clear: 3, cloudy: 3, snow: 4, wind: 2, fog: 1 },
      fish: ['okun', 'plitka', 'syh', 'forel', 'kharius', 'nalym', 'sudak', 'shchuka'], boss: 'taimen',
      layout: { kind: 'ice', holeX: 124, waterY: 106, feetY: 100, heroX: 100, depth: 64 } },
    sea: { name: 'Морський пірс', lvl: 6, price: 900, music: 'sea', theme: 'sea',
      desc: 'Солоний вітер, чайки і справжні морські силачі.',
      weather: { clear: 4, cloudy: 2, wind: 3, rain: 1, storm: 1.5 },
      fish: ['bychok', 'skumbriya', 'stavryda', 'barabulya', 'kefal', 'pelenhas', 'lufar', 'drakon', 'kambala', 'skat', 'katran'], boss: 'tunets',
      layout: { kind: 'pier', shoreX: 132, waterY: 114, feetY: 90, heroX: 104, depth: 58 } },
    lagoon: { name: 'Коралова лагуна', lvl: 7, price: 1200, music: 'lagoon', theme: 'lagoon',
      desc: 'Теплий риф з пальмами. Тут живе сама Золота Рибка.',
      weather: { clear: 5, cloudy: 2, rain: 2, wind: 1 },
      fish: ['kloun', 'khirurh', 'papuha', 'kulka', 'veselka', 'anhel', 'murena'], boss: 'zolota',
      layout: { kind: 'shore', shoreX: 92, waterY: 106, feetY: 102, heroX: 58, depth: 62 } }
  };
  for (const id in G.LOCS) G.LOCS[id].id = id;
  G.LOC_LIST = Object.keys(G.LOCS);

  // Найбільша можлива вага в локації (для перевірки результатів змагань)
  G.locMaxW = (locId) => Math.max(...G.LOCS[locId].fish.concat(G.LOCS[locId].boss ? [G.LOCS[locId].boss] : []).map((id) => G.FISH[id].w[1]), G.FISH.zolota.w[1]);

  G.LEVELS = [0, 0, 40, 110, 220, 380, 600, 900, 1300, 1800, 2400, 3100, 3900, 4800, 5800, 7000];
  G.MAX_LEVEL = G.LEVELS.length - 1;
  G.levelFromXp = (xp) => {
    let l = 1;
    while (l < G.MAX_LEVEL && xp >= G.LEVELS[l + 1]) l++;
    return l;
  };

  /* ---------- Косметика ---------- */
  G.TIERS = {
    common: { name: 'Звичайний', color: '#c8cede', refund: 40 },
    rare: { name: 'Рідкісний', color: '#4da3ff', refund: 120 },
    epic: { name: 'Епічний', color: '#c070ff', refund: 350 },
    legendary: { name: 'Легендарний', color: '#ffc23a', refund: 1000 }
  };
  G.COSMETICS = {
    hat: {
      none: { name: 'Без шапки', tier: 'common' },
      cap_red: { name: 'Червона кепка', tier: 'common' },
      cap_blue: { name: 'Синя кепка', tier: 'common' },
      panama: { name: 'Панама рибалки', tier: 'rare' },
      bandana: { name: 'Піратська бандана', tier: 'rare' },
      ushanka: { name: 'Шапка-вушанка', tier: 'rare' },
      straw: { name: 'Солом’яний бриль', tier: 'epic' },
      captain: { name: 'Кашкет капітана', tier: 'epic' },
      crown: { name: 'Корона короля річки', tier: 'legendary' }
    },
    shirt: {
      grey: { name: 'Сіра футболка', tier: 'common' },
      blue: { name: 'Синя футболка', tier: 'common' },
      green: { name: 'Зелена футболка', tier: 'common' },
      yellow: { name: 'Жовта футболка', tier: 'common' },
      stripes: { name: 'Тільняшка', tier: 'rare' },
      plaid: { name: 'Картата сорочка', tier: 'rare' },
      camo: { name: 'Камуфляж', tier: 'epic' },
      vyshyvanka: { name: 'Вишиванка', tier: 'epic' },
      gold: { name: 'Золота футболка', tier: 'legendary' }
    },
    bobber: {
      classic: { name: 'Класичний поплавок', tier: 'common' },
      green: { name: 'Зелений поплавок', tier: 'common' },
      star: { name: 'Поплавок-зірка', tier: 'rare' },
      gold: { name: 'Золотий поплавок', tier: 'epic' },
      duck: { name: 'Поплавок-каченя', tier: 'legendary' }
    }
  };
  G.SLOT_NAMES = { hat: 'Шапки', shirt: 'Одяг', bobber: 'Поплавці' };

  /* ---------- Бусти ---------- */
  G.BOOSTS = {
    luck: { name: 'Зілля удачі', desc: 'Більше рідкісних і великих риб', icon: 'b_luck' },
    coins: { name: 'Монети ×2', desc: 'Подвійна ціна за рибу', icon: 'b_coins' },
    reel: { name: 'Турбо-котушка', desc: 'Котушка крутиться на 30% швидше', icon: 'b_reel' },
    bite: { name: 'Приманка-магніт', desc: 'Риба клює набагато частіше', icon: 'b_bite' }
  };

  /* ---------- Кейси ---------- */
  G.CASES = {
    wood: { name: 'Дерев’яний кейс', price: 150, icon: 'case_wood', odds: { common: 70, rare: 25, epic: 5, legendary: 0 } },
    silver: { name: 'Срібний кейс', price: 450, icon: 'case_silver', odds: { common: 38, rare: 42, epic: 17, legendary: 3 } },
    gold: { name: 'Золотий кейс', price: 1200, icon: 'case_gold', odds: { common: 8, rare: 40, epic: 39, legendary: 13 } }
  };
  G.CASE_LIST = Object.keys(G.CASES);
  // Вміст кейсів
  const items = [
    { id: 'c50', kind: 'coins', amount: 50, tier: 'common' },
    { id: 'c120', kind: 'coins', amount: 120, tier: 'common' },
    { id: 'c300', kind: 'coins', amount: 300, tier: 'rare' },
    { id: 'c800', kind: 'coins', amount: 800, tier: 'epic' },
    { id: 'c2500', kind: 'coins', amount: 2500, tier: 'legendary' },
    { id: 'b_reel', kind: 'boost', boost: 'reel', dur: 180, tier: 'common' },
    { id: 'b_luck', kind: 'boost', boost: 'luck', dur: 180, tier: 'rare' },
    { id: 'b_coins', kind: 'boost', boost: 'coins', dur: 180, tier: 'rare' },
    { id: 'b_bite', kind: 'boost', boost: 'bite', dur: 240, tier: 'epic' },
    { id: 'bt_spoon', kind: 'bait', bait: 'spoon', tier: 'rare' },
    { id: 'bt_wobbler', kind: 'bait', bait: 'wobbler', tier: 'epic' }
  ];
  for (const slot in G.COSMETICS) for (const id in G.COSMETICS[slot]) {
    const c = G.COSMETICS[slot][id];
    if (['none', 'grey', 'classic'].includes(id)) continue;
    items.push({ id: slot + ':' + id, kind: 'cosmetic', slot, cid: id, tier: c.tier });
  }
  G.ITEMS = items;
  G.itemName = (it) => {
    if (it.kind === 'coins') return it.amount + ' монет';
    if (it.kind === 'boost') return G.BOOSTS[it.boost].name + ' · ' + Math.round(it.dur / 60) + ' хв';
    if (it.kind === 'bait') return 'Наживка: ' + G.BAITS[it.bait].name;
    if (it.kind === 'cosmetic') return G.COSMETICS[it.slot][it.cid].name;
    return '?';
  };

  /* ---------- Досягнення ---------- */
  const BOSSES = ['koroleva', 'zkorop', 'carsom', 'taimen', 'tunets'];
  G.ACH = [
    { id: 'first', name: 'Перший улов', desc: 'Впіймай свою першу рибу', reward: 20, check: (s) => s.stats.caught >= 1 },
    { id: 'photo', name: 'Як на фото!', desc: 'Впіймай окуня важчого за 300 г', reward: 60, check: (s) => ((s.album.okun && s.album.okun.best) || 0) >= 0.3 },
    { id: 'ten', name: 'Десяточка', desc: 'Впіймай 10 риб', reward: 60, check: (s) => s.stats.caught >= 10 },
    { id: 'fifty', name: 'Справжній рибалка', desc: 'Впіймай 50 риб', reward: 300, case: 'silver', check: (s) => s.stats.caught >= 50 },
    { id: 'hundred', name: 'Майстер вудки', desc: 'Впіймай 100 риб', reward: 800, case: 'gold', check: (s) => s.stats.caught >= 100 },
    { id: 'release', name: 'Добре серце', desc: 'Відпусти 5 риб назад у воду', reward: 80, check: (s) => s.stats.released >= 5 },
    { id: 'pike', name: 'Зубата красуня', desc: 'Впіймай щуку', reward: 100, check: (s) => !!s.album.shchuka },
    { id: 'night', name: 'Нічна зміна', desc: 'Впіймай 5 риб уночі', reward: 120, check: (s) => s.stats.night >= 5 },
    { id: 'storm', name: 'Гроза — не завада', desc: 'Впіймай рибу під час грози', reward: 120, check: (s) => s.stats.storm >= 1 },
    { id: 'streak', name: 'Без промаху', desc: 'Зроби серію з 10 риб поспіль', reward: 250, case: 'silver', check: (s) => s.stats.bestStreak >= 10 },
    { id: 'big', name: 'Важковаговик', desc: 'Впіймай рибу важчу за 10 кг', reward: 250, check: (s) => s.stats.maxW >= 10 },
    { id: 'boss', name: 'Переможець боса', desc: 'Впіймай будь-якого боса', reward: 300, case: 'silver', check: (s) => s.stats.bosses >= 1 },
    { id: 'allboss', name: 'Володар глибин', desc: 'Впіймай усіх п’ятьох босів', reward: 2000, case: 'gold', check: (s) => BOSSES.every((id) => s.album[id]) },
    { id: 'bottles', name: 'Листоноша', desc: 'Знайди 3 пляшки із записками', reward: 150, check: (s) => s.stats.bottles >= 3 },
    { id: 'clean', name: 'Чиста вода', desc: 'Вилови 5 одиниць сміття', reward: 100, check: (s) => s.stats.trash >= 5 },
    { id: 'cases', name: 'Щасливчик', desc: 'Відкрий 10 кейсів', reward: 200, check: (s) => s.stats.casesOpened >= 10 },
    { id: 'orders', name: 'Постачальник', desc: 'Виконай 10 замовлень', reward: 300, case: 'silver', check: (s) => s.stats.contracts >= 10 },
    { id: 'col10', name: 'Колекціонер', desc: 'Впіймай 10 різних видів', reward: 200, check: (s) => G.FISH_LIST.filter((id) => s.album[id]).length >= 10 },
    { id: 'col30', name: 'Знавець риб', desc: 'Впіймай 30 різних видів', reward: 800, case: 'gold', check: (s) => G.FISH_LIST.filter((id) => s.album[id]).length >= 30 },
    { id: 'colall', name: 'Енциклопедист', desc: 'Впіймай усі види риб', reward: 5000, case: 'gold', check: (s) => G.FISH_LIST.every((id) => s.album[id]) },
    { id: 'travel', name: 'Мандрівник', desc: 'Порибаль у всіх шести місцях', reward: 300, check: (s) => s.visited.length >= G.LOC_LIST.length },
    { id: 'frenzy', name: 'Жор!', desc: 'Впіймай 3 риби під час одного жору', reward: 150, check: (s) => s.stats.frenzyBest >= 3 },
    { id: 'golden', name: 'Казка збулася', desc: 'Впіймай Золоту Рибку', reward: 1000, case: 'gold', check: (s) => !!s.album.zolota },
    { id: 'match', name: 'Суперник', desc: 'Зіграй у змаганні', reward: 100, check: (s) => s.mp.played >= 1 },
    { id: 'champ', name: 'Чемпіон', desc: 'Виграй змагання', reward: 500, case: 'gold', check: (s) => s.mp.wins >= 1 },
    { id: 'bullseye', name: 'Снайпер', desc: 'Влуч у яблучко 5 разів у «Влучному закиді»', reward: 200, check: (s) => s.stats.bullseye >= 5 },
    { id: 'netpro', name: 'Спритний сачок', desc: 'Спіймай 25 риб за одну гру «Сачок»', reward: 250, case: 'silver', check: (s) => s.stats.netBest >= 25 },
    { id: 'digger', name: 'Землекоп', desc: 'Викопай 8 черв’яків за одну гру', reward: 150, check: (s) => s.stats.wormsBest >= 8 },
    { id: 'minis', name: 'Майстер дозвілля', desc: 'Зіграй у міні-ігри 10 разів', reward: 200, check: (s) => s.stats.minis >= 10 },
    { id: 'rich', name: 'Скарбничка', desc: 'Назбирай 1000 монет', reward: 100, check: (s) => s.coins >= 1000 }
  ];
})();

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
      shape: { h: 0.36, back: '#ff8a00', side: '#ffc21a', belly: '#fff2a8', fin: '#ffb020', tailColor: '#ffcf4a', tail: 0.36, tailSpread: 1.5, fork: 0.5, scales: true, crown: true, dorsal: 0.4 } },

    /* ================= УКРАЇНА: Карпати (Черемош) ================= */
    marena: { name: 'Марена', r: 2, w: [0.3, 4], str: 1.5, end: 1.4, baits: ['worm', 'motyl', 'tisto', 'maggot'], fav: ['worm', 'tisto'], depth: [0.75, 1], speed: 1, price: 34, xp: 16, lenK: 44, act: 'twilight',
      fact: 'Мешканка швидких гірських річок. Має чотири вусики й риється в камінцях на дні.',
      shape: { h: 0.22, back: '#5a5032', side: '#b8a070', belly: '#ece0c0', fin: '#c86a3a', whiskers: 'short', spots: { color: '#4a4026', d: 0.08, to: -0.1 }, skew: 0.8, round: 0.5, snout: true, fork: 0.5 } },
    forelr: { name: 'Райдужна форель', r: 2, w: [0.5, 6], str: 1.7, end: 1.4, jumper: true, baits: ['mushka', 'vertushka', 'ikra', 'maggot', 'motyl', 'worm'], fav: ['mushka', 'ikra'], depth: [0, 0.7], speed: 1.3, price: 55, xp: 24, lenK: 46, act: 'twilight', wx: { cloudy: 1.3, rain: 1.2 },
      fact: 'Родом із річок Аляски, тепер живе і в Карпатах. Уздовж боку — рожева «веселка».',
      shape: { h: 0.26, back: '#4a6046', side: '#c8ccb0', belly: '#f4f0e4', fin: '#9aa080', lateral: { v: 0.02, w: 0.24, color: '#e8708a' }, spots: { color: '#2a3020', d: 0.16, to: 0.05 }, fork: 0.3 } },
    holovatytsia: { name: 'Головатиця', r: 4, boss: true, protect: true, redbook: true, w: [12, 40], str: 3.4, end: 2.6, jumper: true, baits: ['zhyvets', 'wobbler', 'vertushka'], fav: ['zhyvets'], depth: [0.3, 0.9], speed: 1.1, price: 2400, xp: 380, lenK: 50, lenMul: 1.1, slack: 2.8, wx: { rain: 1.5, fog: 1.4 },
      fact: 'Дунайський лосось — найбільша риба гірських річок України. Занесена до Червоної книги: тільки сфотографувати й відпустити!',
      shape: { h: 0.21, back: '#5a4036', side: '#c89a84', belly: '#f2e0d4', fin: '#b0604a', tailColor: '#c8584a', spots: { color: '#3a2418', d: 0.13, to: 0.3 }, fork: 0.25, crown: true } },

    /* ================= УКРАЇНА: Дельта Дунаю ================= */
    sazan: { name: 'Сазан', r: 2, w: [1, 18], str: 2.2, end: 2.0, baits: ['boili', 'corn', 'perlovka', 'tisto', 'worm'], fav: ['boili', 'corn'], depth: [0.5, 1], speed: 1, price: 60, xp: 24, lenK: 42, act: 'twilight',
      fact: 'Дикий предок коропа: стрункіший, бронзовий і набагато сильніший.',
      shape: { h: 0.31, back: '#4a3818', side: '#c09040', belly: '#f0d890', fin: '#8a5a28', scales: true, bigScales: true, whiskers: 'short', fork: 0.45, skew: 1.1 } },
    chekhonya: { name: 'Чехоня', r: 1, w: [0.2, 1.2], str: 1.0, end: 0.9, jumper: true, baits: ['maggot', 'mushka', 'vertushka', 'motyl'], fav: ['mushka', 'maggot'], depth: [0, 0.4], speed: 1.5, price: 16, xp: 9, lenK: 46, act: 'day',
      fact: 'Пряма спина, вигнуте черевце й рот, повернутий угору, — схожа на шаблю!',
      shape: { h: 0.2, back: '#4a5a66', side: '#d4dce2', belly: '#ffffff', fin: '#c8a0a0', skew: 1.5, round: 0.6, upMouth: true, fork: 0.75 } },
    oseledets: { name: 'Дунайський оселедець', r: 1, w: [0.15, 0.6], str: 1.0, end: 0.9, baits: ['vertushka', 'mushka', 'twister'], fav: ['vertushka'], depth: [0, 0.5], speed: 1.5, price: 14, xp: 8, lenK: 48, wx: { wind: 1.3 },
      fact: 'Навесні тисячі оселедців заходять з моря в Дунай на нерест — тоді його ловлять усі Вилкове.',
      shape: { h: 0.24, back: '#2a5a6a', side: '#c8d8e0', belly: '#fafcfc', fin: '#9ab0b8', lateral: { v: -0.3, w: 0.06, color: '#7a9aa8' }, fork: 0.85 } },
    vyrezub: { name: 'Вирезуб', r: 3, protect: true, redbook: true, w: [0.8, 5], str: 1.6, end: 1.5, baits: ['perlovka', 'tisto', 'worm'], fav: ['perlovka'], depth: [0.5, 1], speed: 1, price: 140, xp: 60, lenK: 44,
      fact: 'Рідкісний родич плітки, якого майже не лишилось. Червона книга України — тільки відпустити!',
      shape: { h: 0.27, back: '#2e3a42', side: '#a8b4b8', belly: '#eceeee', fin: '#d8703a', scales: true, fork: 0.55 } },
    biluha: { name: 'Білуга', r: 4, boss: true, giant: true, protect: true, redbook: true, w: [700, 1500], str: 5.6, end: 4.2, baits: ['trophy', 'zhyvets'], fav: ['trophy'], depth: [0.6, 1], speed: 0.7, price: 6000, xp: 900, lenK: 42, lenMul: 1.4, slack: 2.4, act: 'night', wx: { storm: 1.5, rain: 1.3 },
      fact: 'Найбільша прісноводна риба Європи: до півтори тонни й до 100 років життя! Під охороною — лише фото й назад у Дунай.',
      shape: { kind: 'sturgeon', h: 0.17, back: '#4a5058', side: '#8a929a', belly: '#ece8e0', fin: '#5a6068', tail: 0.2, crown: true } },

    /* ================= ЄВРОПА: Норвезький фіорд ================= */
    triska: { name: 'Тріска', r: 1, w: [1, 25], str: 1.8, end: 1.6, baits: ['pilker', 'squid', 'sardina', 'nereis'], fav: ['pilker'], depth: [0.5, 1], speed: 0.9, price: 30, xp: 14, lenK: 40,
      fact: 'Головна риба Норвегії. Її сушать на дерев’яних рамах — так виходить стокфіш.',
      shape: { h: 0.24, back: '#6a6440', side: '#b8ae80', belly: '#f0ead0', fin: '#8a8058', spots: { color: '#5a5230', d: 0.12, to: 0.2 }, lateral: { v: -0.12, w: 0.06, color: '#efe6c4' }, whiskers: 'one', fork: 0, skew: 0.9 } },
    saida: { name: 'Сайда', r: 1, w: [1, 15], str: 2.0, end: 1.5, baits: ['pilker', 'sardina', 'twister'], fav: ['pilker'], depth: [0.2, 0.8], speed: 1.3, price: 26, xp: 12, lenK: 42, wx: { wind: 1.3 },
      fact: 'Швидка зграйна риба фіордів. Хапає пількер, щойно він торкнеться дна.',
      shape: { h: 0.23, back: '#2e3a34', side: '#9aa6a0', belly: '#e6ecea', fin: '#4a5650', lateral: { v: -0.1, w: 0.05, color: '#d8e0dc' }, fork: 0.5 } },
    pikshya: { name: 'Пікша', r: 2, w: [0.5, 6], str: 1.4, end: 1.3, baits: ['nereis', 'squid', 'pilker'], fav: ['nereis'], depth: [0.6, 1], speed: 1, price: 40, xp: 18, lenK: 40,
      fact: 'Родичка тріски з чорною бічною лінією й темною плямою — «відбитком пальця святого Петра».',
      shape: { h: 0.24, back: '#4a4a52', side: '#b4b4bc', belly: '#f0f0f2', fin: '#5a5a62', lateral: { v: -0.2, w: 0.05, color: '#1a1a22' }, blotch: '#1a1a22', whiskers: 'one', fork: 0.2 } },
    zubatka: { name: 'Зубатка', r: 3, w: [3, 18], str: 2.4, end: 2.4, baits: ['squid', 'sardina', 'pilker'], fav: ['squid'], depth: [0.8, 1], speed: 0.8, price: 110, xp: 44, lenK: 50, lenMul: 1.25,
      fact: 'Морський вовк: розгризає мушлі й крабів потужними іклами. На вигляд грізна, а живе тихо.',
      shape: { h: 0.16, back: '#4a5a6a', side: '#8a98a4', belly: '#d8dee4', fin: '#5a6a78', stripes: { n: 9, w: 0.25, color: '#2a3440', to: 0.4 }, dorsal: 0.12, dStart: 0.08, dEnd: 0.9, teeth: true, round: 0.4, fork: 0 } },
    morokun: { name: 'Морський окунь', r: 2, w: [0.5, 6], str: 1.5, end: 1.4, baits: ['squid', 'pilker', 'sardina'], fav: ['squid'], depth: [0.6, 1], speed: 0.9, price: 48, xp: 20, lenK: 38,
      fact: 'Яскраво-червоний мешканець глибин. Живе понад 60 років!',
      shape: { h: 0.32, back: '#c8381a', side: '#f06a3a', belly: '#ffc8a8', fin: '#d84a2a', spiky: true, dorsal: 0.32, eyeBig: true, skew: 1.2, fork: 0.2 } },
    paltus: { name: 'Атлантичний палтус', r: 3, w: [20, 250], str: 3.6, end: 3.0, baits: ['sardina', 'squid', 'pilker'], fav: ['sardina'], depth: [0.9, 1], speed: 0.7, price: 600, xp: 120, lenK: 40, lenMul: 0.95,
      fact: 'Найбільша камбала світу. Лежить на дні, а очі в неї обидва на одному боці.',
      shape: { kind: 'flat', h: 0.5, back: '#4a4436', side: '#6a6250', belly: '#6a6250', fin: '#7a7058', spots: { color: '#3a3428', d: 0.1, to: 1 }, fork: 0.3, tail: 0.12 } },
    hrenshark: { name: 'Гренландська акула', r: 4, boss: true, giant: true, protect: true, w: [600, 1300], str: 5.2, end: 3.8, baits: ['trophy', 'sardina'], fav: ['trophy'], depth: [0.7, 1], speed: 0.55, price: 5000, xp: 800, lenK: 50, lenMul: 1.3, slack: 2.4, act: 'night', wx: { snow: 1.5, fog: 1.4 },
      fact: 'Найдовговічніша хребетна тварина Землі: живе до 400 років! Плаває повільніше за людину. Тільки відпустити.',
      shape: { kind: 'shark', h: 0.19, back: '#4a463e', side: '#6a645a', belly: '#9a948a', fin: '#4a463e', spots: { color: '#3a3630', d: 0.06, to: 0.4 }, tail: 0.18, dStart: 0.4, dEnd: 0.5, dorsal: 0.3, crown: true } },

    /* ================= АФРИКА: озеро Насер, Ніл ================= */
    tilapia: { name: 'Тиляпія', r: 1, w: [0.3, 3], str: 1.1, end: 1.1, baits: ['tisto', 'worm', 'corn', 'perlovka'], fav: ['tisto'], depth: [0.2, 0.8], speed: 1, price: 18, xp: 10, lenK: 34, act: 'day',
      fact: 'Улюблена риба Єгипту ще з часів фараонів. Мама-тиляпія виношує мальків у роті!',
      shape: { h: 0.42, back: '#4a5a4a', side: '#9aa88a', belly: '#e4e8d4', fin: '#a85a4a', stripes: { n: 7, w: 0.25, color: '#6a7a64', to: 0.2 }, spiky: true, dorsal: 0.3, dStart: 0.25, dEnd: 0.85, round: 0.6, fork: 0 } },
    nilokun: { name: 'Нільський окунь', r: 3, w: [5, 90], str: 3.0, end: 2.4, baits: ['zhyvets', 'wobbler', 'vibro'], fav: ['zhyvets'], depth: [0.3, 1], speed: 1, price: 220, xp: 70, lenK: 34, lenMul: 1.1, act: 'twilight',
      fact: 'Велетенський хижак Нілу. Його очі світяться в темряві жовтим, як у кота.',
      shape: { h: 0.3, back: '#5a6064', side: '#b8c0c4', belly: '#eef0f0', fin: '#7a8084', spiky: true, dorsal: 0.32, dStart: 0.35, dEnd: 0.8, eye: '#f0d040', eyeBig: true, skew: 1.35, round: 0.55, fork: 0 } },
    tygrova: { name: 'Тигрова риба', r: 3, w: [2, 15], str: 2.6, end: 1.8, jumper: true, baits: ['popper', 'wobbler', 'vertushka', 'sardina'], fav: ['popper'], depth: [0, 0.6], speed: 1.6, price: 160, xp: 56, lenK: 44, act: 'day', wx: { wind: 1.3 },
      fact: 'Зуби назовні, як у тигра! Може вистрибнути з води й схопити птаха на льоту.',
      shape: { h: 0.27, back: '#4a5a5a', side: '#d0d8d8', belly: '#ffffff', fin: '#e8582a', tailColor: '#e83a2a', hlines: '#2a2a2a', teeth: true, fork: 0.7 } },
    klarias: { name: 'Кларієвий сом', r: 2, w: [1, 20], str: 2.0, end: 2.2, baits: ['pechinka', 'worm', 'zhyvets'], fav: ['pechinka'], depth: [0.7, 1], speed: 0.8, price: 50, xp: 22, lenK: 56, lenMul: 1.25, act: 'night', wx: { rain: 1.4 },
      fact: 'Може повзти по суші від калюжі до калюжі й дихати повітрям!',
      shape: { h: 0.14, back: '#3a3a34', side: '#6a6a5a', belly: '#c8c4b0', fin: '#4a4a40', spots: { color: '#2a2a24', d: 0.25, to: 0.3 }, whiskers: 'long', dorsal: 0.12, dStart: 0.12, dEnd: 0.88, anal: 0.12, round: 0.45, fork: 0, tail: 0.1 } },
    slonyk: { name: 'Риба-слон', r: 2, w: [0.2, 2], str: 1.0, end: 1.0, baits: ['worm', 'motyl'], fav: ['motyl'], depth: [0.7, 1], speed: 0.9, price: 70, xp: 30, lenK: 36, act: 'night',
      fact: 'Має «хобот» і сама виробляє слабку електрику, щоб шукати їжу в темряві.',
      shape: { h: 0.26, back: '#4a3a2a', side: '#8a6a4a', belly: '#d8c0a0', fin: '#6a4a30', trunk: true, dorsal: 0.16, dStart: 0.08, dEnd: 0.3, anal: 0.16, fork: 0.6 } },
    bahrus: { name: 'Байад', r: 2, w: [1, 12], str: 1.9, end: 1.8, baits: ['zhyvets', 'pechinka', 'sardina'], fav: ['zhyvets'], depth: [0.6, 1], speed: 1, price: 54, xp: 24, lenK: 48,
      fact: 'Нільський сом із вусами довшими за голову та гострими шипами на плавцях.',
      shape: { h: 0.19, back: '#5a646a', side: '#a8b0b4', belly: '#eceeee', fin: '#6a747a', whiskers: 'long', dorsal: 0.3, dStart: 0.55, dEnd: 0.65, round: 0.5, fork: 0.7 } },
    nilvelet: { name: 'Нільський Велетень', r: 4, boss: true, w: [120, 230], str: 4.6, end: 3.4, baits: ['zhyvets', 'wobbler'], fav: ['zhyvets'], depth: [0.4, 1], speed: 0.9, price: 3500, xp: 520, lenK: 34, lenMul: 1.15, slack: 2.6, act: 'twilight', wx: { wind: 1.3 },
      fact: 'Старий нільський окунь вагою з холодильник. Кажуть, він пам’ятає ще кораблі фараонів!',
      shape: { h: 0.31, back: '#6a6448', side: '#d8d0a8', belly: '#f4f0dc', fin: '#8a8058', spiky: true, dorsal: 0.32, dStart: 0.35, dEnd: 0.8, eye: '#f0d040', eyeBig: true, skew: 1.35, round: 0.55, fork: 0, crown: true } },

    /* ================= АЗІЯ: Меконг ================= */
    zmieholov: { name: 'Змієголов', r: 2, w: [0.8, 8], str: 2.0, end: 1.9, baits: ['zhabka', 'zhyvets', 'wobbler'], fav: ['zhabka'], depth: [0, 0.6], speed: 1.1, price: 52, xp: 24, lenK: 50, lenMul: 1.15, act: 'day', wx: { rain: 1.3 },
      fact: 'Голова як у змії, дихає повітрям і може тиждень прожити в мулі без води.',
      shape: { h: 0.17, back: '#3a4430', side: '#7a8460', belly: '#d8d8b8', fin: '#4a5038', spots: { color: '#22281a', d: 0.22, to: 0.4 }, dorsal: 0.16, dStart: 0.06, dEnd: 0.85, anal: 0.14, round: 0.45, fork: 0 } },
    gurami: { name: 'Гурамі', r: 1, w: [0.2, 2], str: 1.0, end: 1.0, baits: ['tisto', 'perlovka', 'worm'], fav: ['tisto'], depth: [0, 0.6], speed: 0.9, price: 20, xp: 10, lenK: 32,
      fact: 'Будує гнізда з бульбашок на поверхні води, а довгі плавці-вусики працюють як руки.',
      shape: { h: 0.46, back: '#7a7a96', side: '#c8c0d4', belly: '#f4eef4', fin: '#9a8aa8', blotch: '#3a3048', dorsal: 0.25, anal: 0.3, round: 0.65, fork: 0.1 } },
    pangasius: { name: 'Пангасіус', r: 2, w: [2, 25], str: 2.2, end: 2.0, baits: ['tisto', 'boili', 'pechinka'], fav: ['tisto'], depth: [0.3, 0.9], speed: 1.2, price: 64, xp: 26, lenK: 46,
      fact: 'Сріблястий сом, схожий на акулу. Його люблять у Таїланді й Камбоджі.',
      shape: { h: 0.22, back: '#3a4048', side: '#9aa4ac', belly: '#eef0f2', fin: '#5a6068', whiskers: 'short', dorsal: 0.32, dStart: 0.55, dEnd: 0.68, fork: 0.8, tail: 0.18 } },
    nozhyk: { name: 'Риба-ніж', r: 2, w: [0.5, 5], str: 1.5, end: 1.4, baits: ['zhyvets', 'worm', 'vibro'], fav: ['zhyvets'], depth: [0.3, 0.9], speed: 1, price: 58, xp: 26, lenK: 40, act: 'night',
      fact: 'Пливе, хвилюючи довгим плавцем на животі, — вміє навіть задкувати!',
      shape: { h: 0.3, back: '#6a6a5a', side: '#b8b8a4', belly: '#e8e6d8', fin: '#8a8a78', skew: 0.55, round: 0.6, anal: 0.28, dorsal: 0.1, dStart: 0.55, dEnd: 0.62, ocelli: true, tail: 0.05, fork: 0 } },
    siamkorop: { name: 'Сіамський короп', r: 3, w: [10, 120], str: 3.4, end: 2.8, baits: ['tisto', 'boili', 'frukty'], fav: ['tisto'], depth: [0.5, 1], speed: 0.8, price: 320, xp: 90, lenK: 40, act: 'twilight',
      fact: 'Найбільший короп світу! Може важити як дорослий чоловік, а живиться водоростями.',
      shape: { h: 0.33, back: '#4a5058', side: '#a8b0b4', belly: '#e8eae8', fin: '#6a7078', scales: true, bigScales: true, skew: 0.9, round: 0.6, fork: 0.5, eyeU: 0.9 } },
    mekongsom: { name: 'Гігантський меконгський сом', r: 3, giant: true, protect: true, w: [60, 300], str: 4.4, end: 3.4, baits: ['tisto', 'frukty'], fav: ['tisto'], depth: [0.5, 1], speed: 0.9, price: 1200, xp: 220, lenK: 42, lenMul: 1.25, act: 'night',
      fact: 'Сом без зубів і вусів, що їсть водорості, — і важить як ведмідь! Майже зник, тому тільки відпустити.',
      shape: { h: 0.22, back: '#4a5058', side: '#8a9298', belly: '#dcdcd8', fin: '#5a6068', dorsal: 0.3, dStart: 0.58, dEnd: 0.68, fork: 0.6, tail: 0.17, eyeU: 0.95 } },
    skatvelet: { name: 'Велетенський прісноводний скат', r: 4, boss: true, giant: true, protect: true, w: [250, 600], str: 5.0, end: 3.8, baits: ['trophy', 'nereis'], fav: ['trophy'], depth: [0.9, 1], speed: 0.7, price: 4500, xp: 700, lenK: 55, lenMul: 1.2, slack: 2.6, act: 'night',
      fact: 'Найбільша прісноводна риба світу: 600 кг і хвіст з отруйним шипом. Ховається в піску на дні Меконгу.',
      shape: { kind: 'ray', h: 0.5, back: '#5a4a3a', side: '#7a6a54', belly: '#e8e0d0', fin: '#4a3e30', spots: { color: '#4a3c2c', d: 0.08 }, crown: true } },

    /* ================= АВСТРАЛІЯ: відкритий океан біля Кернса ================= */
    letucha: { name: 'Летюча риба', r: 1, w: [0.1, 0.6], str: 0.9, end: 0.8, jumper: true, baits: ['shrimp', 'mushka'], fav: ['shrimp'], depth: [0, 0.3], speed: 1.6, price: 22, xp: 12, lenK: 40, act: 'day',
      fact: 'Розправляє плавці-крила й летить над хвилями до 200 метрів!',
      shape: { h: 0.2, back: '#1a4a8a', side: '#8ab4d8', belly: '#f4f8fc', fin: '#5a8ac0', wings: true, fork: 0.9, tail: 0.22 } },
    mahi: { name: 'Махі-махі', r: 2, w: [3, 25], str: 2.4, end: 1.8, jumper: true, baits: ['troll', 'sardina', 'popper', 'squid'], fav: ['troll'], depth: [0, 0.4], speed: 1.5, price: 90, xp: 34, lenK: 46, act: 'day',
      fact: 'Найяскравіша риба океану: золота, зелена й синя. Після вилову за хвилину змінює кольори.',
      shape: { h: 0.27, back: '#1a8a6a', side: '#e8d040', belly: '#fff4a0', fin: '#2a7ad8', spots: { color: '#2a6ad8', d: 0.1, to: 0.2 }, dorsal: 0.24, dStart: 0.12, dEnd: 0.98, anal: 0.15, skew: 0.45, round: 0.5, fork: 0.9, tail: 0.2 } },
    tunzh: { name: 'Жовтоперий тунець', r: 2, w: [10, 80], str: 3.2, end: 2.2, baits: ['sardina', 'troll', 'squid'], fav: ['sardina'], depth: [0.1, 0.7], speed: 1.6, price: 180, xp: 50, lenK: 46,
      fact: 'Довгі серпоподібні жовті плавці роблять його швидким, як торпеда.',
      shape: { h: 0.3, back: '#1a2a5a', side: '#9aa8c8', belly: '#f2f4fa', fin: '#ffd23f', dorsalColor: '#ffd23f', lateral: { v: -0.1, w: 0.07, color: '#e8c840' }, dorsal: 0.5, dStart: 0.42, dEnd: 0.58, anal: 0.45, fork: 1, tail: 0.2 } },
    wahoo: { name: 'Ваху', r: 3, w: [8, 50], str: 3.0, end: 2.0, baits: ['troll', 'wobbler'], fav: ['troll'], depth: [0, 0.5], speed: 1.9, price: 260, xp: 70, lenK: 50, lenMul: 1.25,
      fact: 'Одна з найшвидших риб світу — до 78 км/год! Має гострі, як бритва, зуби.',
      shape: { h: 0.14, back: '#1a3a7a', side: '#7aa0c8', belly: '#eef2f8', fin: '#2a4a8a', stripes: { n: 16, w: 0.35, color: '#1a3a7a', to: 0.3 }, snout: true, teeth: true, dorsal: 0.14, dStart: 0.3, dEnd: 0.85, fork: 0.9, tail: 0.15 } },
    barakuda: { name: 'Барракуда', r: 2, w: [2, 25], str: 2.4, end: 1.8, baits: ['wobbler', 'popper', 'sardina'], fav: ['wobbler'], depth: [0, 0.6], speed: 1.6, price: 80, xp: 32, lenK: 52, lenMul: 1.2, act: 'day',
      fact: 'Підводна стріла з іклами. Цікава й допитлива — часто пливе слідом за дайверами.',
      shape: { h: 0.14, back: '#4a5a66', side: '#c0ccd4', belly: '#f8fafa', fin: '#5a6a76', stripes: { n: 18, w: 0.3, color: '#5a6a76', to: -0.2 }, spots: { color: '#1a1a22', d: 0.04, to: 0.6 }, snout: true, teeth: true, dorsal: 0.2, dStart: 0.3, dEnd: 0.42, fork: 0.6 } },
    karanks: { name: 'Гігантський каранкс', r: 3, w: [10, 70], str: 3.6, end: 2.6, baits: ['popper', 'troll', 'sardina'], fav: ['popper'], depth: [0, 0.7], speed: 1.4, price: 300, xp: 80, lenK: 38,
      fact: 'Король рифів: полює зграями й навіть вистрибує на берег за птахами. Найсильніша риба своєї ваги.',
      shape: { h: 0.38, back: '#3a4048', side: '#9aa0a8', belly: '#e4e6ea', fin: '#2a3038', dorsal: 0.3, dStart: 0.25, dEnd: 0.55, anal: 0.25, skew: 1.5, round: 0.5, fork: 1, tail: 0.22 } },
    marlin: { name: 'Чорний марлін', r: 4, boss: true, giant: true, protect: true, w: [250, 700], str: 5.6, end: 3.4, jumper: true, baits: ['troll', 'sardina'], fav: ['troll'], depth: [0, 0.6], speed: 1.5, price: 5000, xp: 760, lenK: 55, lenMul: 1.35, slack: 2.4, wx: { wind: 1.4 },
      fact: 'Біля Кернса ловлять найбільших марлінів світу. Спортсмени завжди відпускають їх живими.',
      shape: { h: 0.22, back: '#14205a', side: '#7a90c0', belly: '#f4f6fa', fin: '#2a3a7a', stripes: { n: 10, w: 0.18, color: '#b8d0f0', to: 0.3 }, bill: 0.24, dorsal: 0.5, dStart: 0.55, dEnd: 0.75, fork: 1, tail: 0.2, tailSpread: 1.4, crown: true } },

    /* ================= ПІВНІЧНА АМЕРИКА: Аляска, річка Кенай ================= */
    nerka: { name: 'Нерка', r: 2, w: [1.5, 6], str: 1.9, end: 1.6, jumper: true, baits: ['mushka', 'ikra', 'vertushka'], fav: ['mushka'], depth: [0.2, 0.8], speed: 1.3, price: 70, xp: 28, lenK: 46,
      fact: 'На нерест стає яскраво-червоною із зеленою головою і пливе вгору річкою тисячі кілометрів.',
      shape: { h: 0.26, back: '#a01a1a', side: '#e0402a', belly: '#f0a080', fin: '#3a5a3a', headColor: '#3a6a3a', hookJaw: true, fork: 0.3 } },
    kyzhuch: { name: 'Кижуч', r: 2, w: [2, 10], str: 2.2, end: 1.7, jumper: true, baits: ['vertushka', 'ikra', 'mushka'], fav: ['vertushka'], depth: [0, 0.7], speed: 1.4, price: 84, xp: 32, lenK: 46, act: 'twilight', wx: { rain: 1.4 },
      fact: 'Сріблястий лосось-акробат: на гачку стрибає й крутиться над водою.',
      shape: { h: 0.26, back: '#2a4a5a', side: '#c0ccd4', belly: '#f6f8f8', fin: '#4a6070', lateral: { v: 0.15, w: 0.2, color: '#d88a8a' }, spots: { color: '#1a2a34', d: 0.12, to: -0.4 }, fork: 0.35 } },
    malma: { name: 'Мальма', r: 2, w: [0.5, 5], str: 1.6, end: 1.4, baits: ['ikra', 'mushka', 'worm'], fav: ['ikra'], depth: [0.4, 1], speed: 1.2, price: 62, xp: 26, lenK: 44,
      fact: 'Голець з рожевими цятками. Ходить слідом за лососями й підбирає їхню ікру.',
      shape: { h: 0.24, back: '#3a4a3a', side: '#8a9a7a', belly: '#f0d8c0', fin: '#d8603a', spots: { color: '#f08a9a', d: 0.12, to: 0.3 }, finEdge: '#ffffff', fork: 0.25 } },
    korollosos: { name: 'Король-лосось', r: 4, boss: true, w: [18, 45], str: 3.6, end: 2.8, jumper: true, baits: ['ikra', 'vertushka', 'wobbler'], fav: ['ikra'], depth: [0.3, 1], speed: 1.2, price: 2600, xp: 400, lenK: 46, lenMul: 1.1, slack: 2.8, wx: { rain: 1.4, fog: 1.3 },
      fact: 'Чавича — найбільший лосось. Рекорд річки Кенай — 44 кг! За ним приходять і рибалки, і ведмеді.',
      shape: { h: 0.27, back: '#2a3a44', side: '#b0bcc0', belly: '#f4f6f4', fin: '#3a4a50', spots: { color: '#14202a', d: 0.16, to: -0.2 }, fork: 0.3, crown: true } },

    /* ================= ПІВДЕННА АМЕРИКА: Амазонка ================= */
    pirania: { name: 'Піранья', r: 1, w: [0.2, 1.5], str: 1.2, end: 1.0, baits: ['pechinka', 'sardina', 'zhyvets'], fav: ['pechinka'], depth: [0.2, 0.9], speed: 1.4, price: 24, xp: 12, lenK: 26, lenMul: 0.95,
      fact: 'Не така страшна, як у кіно: людей майже не чіпає, а сама ховається від дельфінів.',
      shape: { h: 0.52, back: '#5a6064', side: '#a8b0b4', belly: '#e8402a', fin: '#c83a2a', spots: { color: '#c8ccd0', d: 0.12, to: 0 }, teeth: true, round: 0.6, fork: 0.3 } },
    pavlin: { name: 'Павиний окунь', r: 2, w: [1, 12], str: 2.4, end: 1.8, jumper: true, baits: ['popper', 'wobbler', 'zhabka'], fav: ['popper'], depth: [0, 0.6], speed: 1.3, price: 90, xp: 34, lenK: 40, act: 'day',
      fact: 'Тукунаре: на хвості — «павине око», щоб збити з пантелику хижаків.',
      shape: { h: 0.3, back: '#5a6a2a', side: '#e8d040', belly: '#f8ecb0', fin: '#e8682a', stripes: { n: 3, w: 0.14, color: '#2a2a1a', to: 0.3 }, ocellus: true, eye: '#c8281a', eyeBig: true, spiky: true, dorsal: 0.26, fork: 0.1 } },
    arovana: { name: 'Арована', r: 3, w: [1, 6], str: 1.9, end: 1.5, jumper: true, baits: ['zhabka', 'mushka', 'popper'], fav: ['zhabka'], depth: [0, 0.3], speed: 1.2, price: 180, xp: 60, lenK: 52, lenMul: 1.15, act: 'day',
      fact: 'Мавпа-риба: вистрибує на два метри й хапає жуків і павуків просто з гілок!',
      shape: { h: 0.2, back: '#7a8a7a', side: '#dce4dc', belly: '#f6faf6', fin: '#9aa89a', scales: true, bigScales: true, upMouth: true, whiskers: 'short', dorsal: 0.25, dStart: 0.03, dEnd: 0.25, anal: 0.25, fork: 0, tail: 0.1 } },
    tambaki: { name: 'Тамбакі', r: 2, w: [3, 30], str: 2.4, end: 2.2, baits: ['frukty', 'tisto', 'corn'], fav: ['frukty'], depth: [0.3, 0.9], speed: 1, price: 96, xp: 34, lenK: 36,
      fact: 'Має зуби, як у людини! Під час повені запливає в ліс і розгризає фрукти, що падають у воду.',
      shape: { h: 0.48, back: '#2a2a2a', side: '#6a6a5a', belly: '#e8d070', fin: '#3a3a30', round: 0.65, fork: 0.3 } },
    chervonokh: { name: 'Червонохвостий сом', r: 3, w: [8, 50], str: 3.0, end: 2.6, baits: ['pechinka', 'zhyvets', 'sardina'], fav: ['pechinka'], depth: [0.7, 1], speed: 0.8, price: 240, xp: 70, lenK: 48, lenMul: 1.15, act: 'night',
      fact: 'Широка плеската голова, біла смуга й вогняно-червоний хвіст. Ковтає здобич цілою.',
      shape: { h: 0.22, back: '#3a3a3a', side: '#5a5a56', belly: '#f4f0e4', fin: '#4a4a46', tailColor: '#e8402a', dorsalColor: '#e8402a', lateral: { v: 0.3, w: 0.12, color: '#f0ece0' }, whiskers: 'long', dorsal: 0.3, dStart: 0.55, dEnd: 0.65, skew: 0.65, round: 0.5, fork: 0.4 } },
    arapaima: { name: 'Арапайма', r: 4, boss: true, w: [100, 220], str: 4.4, end: 3.2, jumper: true, baits: ['zhyvets', 'wobbler'], fav: ['zhyvets'], depth: [0, 0.7], speed: 0.9, price: 3800, xp: 560, lenK: 42, lenMul: 1.3, slack: 2.6, wx: { rain: 1.4, storm: 1.3 },
      fact: 'Піраруку — велетень Амазонки з лускою, твердою як броня. Кожні 15 хвилин підпливає ковтнути повітря.',
      shape: { h: 0.19, back: '#3a4430', side: '#8a9070', belly: '#e8e0c8', fin: '#7a3a2a', rearColor: '#c8382a', scales: true, bigScales: true, dorsal: 0.25, dStart: 0.05, dEnd: 0.28, anal: 0.22, fork: 0, tail: 0.1, crown: true } },

    /* ================= НОВІ МЕШКАНЦІ СТАРИХ МІСЦЬ ================= */
    // Україна
    rak: { name: 'Широкопалий рак', r: 2, protect: true, redbook: true, w: [0.03, 0.25], str: 0.9, end: 1.2, baits: ['worm', 'pechinka', 'motyl'], fav: ['pechinka'], depth: [0.9, 1], speed: 0.6, price: 60, xp: 22, lenK: 28, act: 'night',
      fact: 'Справжній річковий лицар у панцирі! Живе лише в найчистішій воді. Червона книга України — тільки відпустити.',
      shape: { kind: 'lobster', claws: true, body: '#5a4a2a', band: '#3a3020', leg: '#6a5a34', antenna: '#7a6a44' } },
    bolotna: { name: 'Болотна черепаха', r: 3, protect: true, redbook: true, w: [0.3, 1.5], str: 1.0, end: 1.6, baits: ['worm', 'motyl', 'pechinka', 'zhyvets'], fav: ['worm'], depth: [0.3, 1], speed: 0.6, price: 120, xp: 45, lenK: 18, act: 'day',
      fact: 'Єдина черепаха України. Гріється на корчах, а взимку спить у мулі. Червона книга — сфотографуй і відпусти!',
      shape: { kind: 'turtle', sub: 'pond', shell: '#2e3426', shell2: '#1e2218', dots: '#e8d040', skin: '#2a2e24', skinSpots: '#e8d040', belly: '#c8b860' } },
    kalkan: { name: 'Калкан', r: 3, w: [1, 12], str: 2.0, end: 2.0, baits: ['sardina', 'zhyvets', 'nereis'], fav: ['zhyvets'], depth: [0.92, 1], speed: 0.6, price: 120, xp: 44, lenK: 34, lenMul: 0.95, act: 'twilight',
      fact: 'Чорноморська камбала-велетень з кістяними «ґудзиками» на шкурі. Королева одеського рибного ринку!',
      shape: { kind: 'flat', h: 0.72, back: '#5a4a34', side: '#7a6a4c', belly: '#7a6a4c', fin: '#8a7a5a', spots: { color: '#3a2e1e', d: 0.14, to: 1 }, fork: 0, tail: 0.1 } },
    // Коралова лагуна
    bissa: { name: 'Черепаха-бісса', r: 3, protect: true, w: [20, 80], str: 2.2, end: 2.6, baits: ['squid', 'shrimp'], fav: ['squid'], depth: [0.2, 0.9], speed: 0.8, price: 380, xp: 90, lenK: 20, act: 'day',
      fact: 'Дзьоб як у папуги, а панцир — бурштинова мозаїка. Їсть губки на рифі. Вид під загрозою: тільки фото й назад у море!',
      shape: { kind: 'turtle', sub: 'sea', shell: '#7a4a1a', shell2: '#4a2a10', streaks: '#d8a040', skin: '#6a5a3a', skinSpots: '#e8d8a8', belly: '#f0e0a0' } },
    vosmynih: { name: 'Восьминіг', r: 2, w: [0.5, 10], str: 1.6, end: 2.4, baits: ['shrimp', 'squid', 'krab'], fav: ['krab'], depth: [0.75, 1], speed: 0.8, price: 90, xp: 34, lenK: 45, act: 'night',
      fact: 'Три серця, блакитна кров і вісім рук, що самі «думають». Змінює колір за мить і ховається в чорнильній хмарі!',
      shape: { kind: 'octopus', body: '#c86a4a', body2: '#8a3a2a', spots: '#e8a080', sucker: '#f4d0c0' } },
    langust: { name: 'Лангуст', r: 2, w: [0.5, 4], str: 1.2, end: 1.6, baits: ['squid', 'sardina', 'shrimp'], fav: ['sardina'], depth: [0.85, 1], speed: 0.6, price: 110, xp: 30, lenK: 30, act: 'night',
      fact: 'Омар без клешень, зате з довжелезними колючими вусами. Тріскотить ними, коли сердиться.',
      shape: { kind: 'lobster', body: '#c86a3a', band: '#8a3a2a', spots: '#f0e0b0', antenna: '#d8a070', leg: '#e8a060' } },
    chornopera: { name: 'Чорнопера рифова акула', r: 3, w: [5, 25], str: 2.4, end: 2.0, baits: ['sardina', 'squid', 'myaso'], fav: ['sardina'], depth: [0.1, 0.8], speed: 1.4, price: 160, xp: 52, lenK: 58, lenMul: 1.1, act: 'twilight',
      fact: 'Кінчики плавців наче вмочені в чорнило. Патрулює мілини рифу й зовсім не цікавиться людьми.',
      shape: { kind: 'shark', h: 0.17, back: '#8a8a7a', side: '#a8a898', belly: '#f4f4f0', fin: '#8a8a7a', dorsalColor: '#2a2a2e', tailColor: '#4a4a44', tail: 0.22, dStart: 0.42, dEnd: 0.58, sharpBelly: true } },
    // Відкритий океан
    tyhrakula: { name: 'Тигрова акула', r: 3, w: [80, 600], str: 3.8, end: 2.8, baits: ['myaso', 'sardina', 'squid'], fav: ['myaso'], depth: [0.2, 1], speed: 1.1, price: 900, xp: 160, lenK: 53, lenMul: 1.2, giant: true, act: 'night', wx: { storm: 1.4 },
      fact: 'Смуги, як у тигра, і шлунок, що перетравить навіть бляшанку. Справжній «сміттяр океану».',
      shape: { kind: 'shark', h: 0.2, back: '#5a6460', side: '#8a948e', belly: '#eef0ec', fin: '#5a6460', stripes: { n: 12, w: 0.3, color: '#3a4440', to: -0.1 }, tail: 0.2, dStart: 0.42, dEnd: 0.58, sharpBelly: true } },
    mako: { name: 'Акула мако', r: 3, protect: true, jumper: true, w: [30, 300], str: 3.6, end: 2.2, baits: ['troll', 'sardina', 'myaso'], fav: ['sardina'], depth: [0, 0.6], speed: 1.9, price: 700, xp: 140, lenK: 57, lenMul: 1.15, act: 'day', wx: { wind: 1.3 },
      fact: 'Найшвидша акула світу — до 70 км/год. На гачку вистрибує на 6 метрів у повітря! Вид під загрозою: відпусти.',
      shape: { kind: 'shark', h: 0.18, back: '#2a4a9a', side: '#4a6ab8', belly: '#f8f8fc', fin: '#2a4a9a', tail: 0.24, tailSpread: 1.25, dStart: 0.44, dEnd: 0.56, sharpBelly: true, sheen: 0.3 } },
    mech: { name: 'Риба-меч', r: 3, jumper: true, w: [40, 400], str: 3.8, end: 2.6, baits: ['squid', 'troll', 'sardina'], fav: ['squid'], depth: [0.2, 1], speed: 1.6, price: 820, xp: 150, lenK: 60, lenMul: 1.3, act: 'night',
      fact: 'Меч — це видовжена верхня щелепа: нею риба б’є здобич. Підігріває очі й мозок, щоб краще бачити в холодній глибині.',
      shape: { h: 0.19, back: '#3a3a5a', side: '#8a8aa8', belly: '#e8e8f0', fin: '#4a4a6a', bill: 0.3, dorsal: 0.55, dStart: 0.6, dEnd: 0.72, anal: 0.2, fork: 1, tail: 0.2, tailSpread: 1.3 } },
    // Норвезький фіорд
    kamkrab: { name: 'Камчатський краб', r: 2, w: [1, 12], str: 1.6, end: 2.2, baits: ['sardina', 'squid', 'krab'], fav: ['sardina'], depth: [0.9, 1], speed: 0.5, price: 140, xp: 40, lenK: 70, lenMul: 1.1,
      fact: 'Колючий велетень з ногами на півтора метри. Колись прийшов у Норвегію з далекого Баренцевого моря.',
      shape: { kind: 'crab', spiny: true, shell: '#b8402a', shell2: '#7a2a1a', leg: '#c85a3a', claw: '#c85a3a' } },
    kalmar: { name: 'Гігантський кальмар', r: 3, w: [40, 275], str: 3.2, end: 3.0, baits: ['sardina', 'squid'], fav: ['sardina'], depth: [0.85, 1], speed: 1.0, price: 950, xp: 170, lenK: 170, act: 'night', wx: { fog: 1.4, storm: 1.3 },
      fact: 'Легендарний «кракен»! Очі завбільшки з тарілку — найбільші у світі тварин. Живе в темряві глибин.',
      shape: { kind: 'squid', sub: 'giant', body: '#c8504a', fin: '#d86a5a', spots: '#8a2a2a', eye: '#f4f0e0' } },
    // Ніл
    nilcroc: { name: 'Нільський крокодил', r: 3, protect: true, giant: true, w: [150, 750], str: 4.6, end: 3.4, baits: ['myaso', 'zhyvets', 'pechinka'], fav: ['myaso'], depth: [0, 0.45], speed: 0.8, price: 2200, xp: 320, lenK: 55, lenMul: 1.25, act: 'twilight',
      fact: 'Живе вже 200 мільйонів років — бачив динозаврів! Мама-крокодилиця носить малят у пащі, як у колисці. Тільки фото — і відпусти!',
      shape: { kind: 'croc', sub: 'nile', back: '#4a5a2a', side: '#7a8a4a', belly: '#e8e0b0', scute: '#3a4620', eye: '#e8d040' } },
    trionix: { name: 'Нільська м’якотіла черепаха', r: 2, protect: true, w: [5, 40], str: 1.8, end: 2.2, baits: ['zhyvets', 'pechinka', 'worm'], fav: ['pechinka'], depth: [0.5, 1], speed: 0.8, price: 200, xp: 60, lenK: 24, act: 'night',
      fact: 'Панцир у неї м’який, наче шкіра, а ніс — справжній «хоботок»-трубка, щоб дихати з-під піску.',
      shape: { kind: 'turtle', sub: 'soft', shell: '#6a7a4a', shell2: '#4a5a30', dots: '#4a5a30', skin: '#7a8a5a', skinSpots: '#e8e8c0', belly: '#f0f0e0' } },
    // Меконг
    siamcroc: { name: 'Сіамський крокодил', r: 3, protect: true, w: [40, 350], str: 3.6, end: 2.8, baits: ['myaso', 'zhyvets', 'pechinka'], fav: ['myaso'], depth: [0, 0.45], speed: 0.8, price: 1600, xp: 260, lenK: 50, lenMul: 1.2, act: 'night',
      fact: 'Один із найрідкісніших крокодилів світу: у дикій природі лишилося кілька сотень. Тільки сфотографувати!',
      shape: { kind: 'croc', sub: 'nile', back: '#5a6a4a', side: '#8a9a6a', belly: '#ece8c8', scute: '#3e4a30', eye: '#d8b030' } },
    // Амазонка
    kaiman: { name: 'Чорний кайман', r: 3, protect: true, w: [80, 400], str: 4.0, end: 3.0, baits: ['myaso', 'zhyvets', 'pechinka'], fav: ['myaso'], depth: [0, 0.4], speed: 0.8, price: 1800, xp: 280, lenK: 55, lenMul: 1.2, act: 'night',
      fact: 'Найбільший хижак Амазонки. Уночі його очі світяться в променях ліхтаря, як помаранчеві вуглинки.',
      shape: { kind: 'croc', sub: 'caiman', back: '#1e2220', side: '#2e3430', belly: '#d8d8c8', scute: '#141614', eye: '#e8a030' } },
    matamata: { name: 'Матамата', r: 2, protect: true, w: [4, 18], str: 1.4, end: 2.0, baits: ['zhyvets', 'worm'], fav: ['zhyvets'], depth: [0.7, 1], speed: 0.5, price: 220, xp: 64, lenK: 22, act: 'night',
      fact: 'Схожа на купу опалого листя! Лежить на дні й раптово відкриває пащу — риба сама засмоктується всередину.',
      shape: { kind: 'turtle', sub: 'mata', shell: '#5a4a3a', skin: '#7a6a4a', skinSpots: '#a89878', belly: '#d8c8a0' } },
    elvuhor: { name: 'Електричний вугор', r: 2, zap: true, w: [3, 20], str: 2.0, end: 2.2, baits: ['zhyvets', 'pechinka', 'worm'], fav: ['zhyvets'], depth: [0.6, 1], speed: 0.9, price: 120, xp: 40, lenK: 70, lenMul: 1.5, act: 'night',
      fact: 'Б’є струмом до 600 вольт! А насправді це навіть не вугор, а родич сома, що дихає повітрям.',
      shape: { kind: 'eel', h: 0.1, back: '#2a2a24', side: '#3a3a30', belly: '#e88a3a', fin: '#4a4030', dorsal: 0.05, dStart: 0.9, dEnd: 0.98 } },
    motoro: { name: 'Скат-моторо', r: 2, w: [2, 15], str: 1.8, end: 2.0, baits: ['worm', 'zhyvets', 'shrimp'], fav: ['worm'], depth: [0.9, 1], speed: 0.7, price: 130, xp: 42, lenK: 40, act: 'night',
      fact: 'Прісноводний скат у помаранчевий «горошок». Ховається в піску на дні й має отруйний шип на хвості.',
      shape: { kind: 'ray', h: 0.5, back: '#4a3a2a', side: '#5a4a32', belly: '#e0d0b0', fin: '#3a2a1a', spots: { color: '#000000', d: 0 }, ringSpots: ['#ffa030', '#2a1a10'] } },

    /* ================= ПІВНІЧНА АМЕРИКА: Еверглейдс, Флорида ================= */
    bass: { name: 'Великоротий окунь', r: 1, w: [0.3, 5], str: 1.5, end: 1.2, jumper: true, baits: ['zhabka', 'popper', 'twister', 'wobbler', 'worm'], fav: ['zhabka'], depth: [0, 0.6], speed: 1.2, price: 30, xp: 14, lenK: 40, act: 'twilight',
      fact: 'Найпопулярніша риба Америки! Рот такий великий, що вміщує жабу чи навіть маленьку качку.',
      shape: { h: 0.3, back: '#3a5a2a', side: '#8aa85a', belly: '#eeeec8', fin: '#5a7a3a', lateral: { v: 0.0, w: 0.13, color: '#2a4a1a' }, spiky: true, dorsal: 0.28, skew: 1.2, round: 0.55, fork: 0.15, eyeRing: '#e8c040' } },
    bluegill: { name: 'Синьожаберний сонячник', r: 1, w: [0.05, 0.6], str: 0.8, end: 0.8, baits: ['worm', 'maggot', 'mushka'], fav: ['worm'], depth: [0.1, 0.7], speed: 1, price: 12, xp: 6, lenK: 30, act: 'day',
      fact: 'Кругленька рибка з синьою «вушкою» на зябрах і помаранчевим животиком. Улюблена здобич юних рибалок.',
      shape: { h: 0.5, back: '#3a4a5a', side: '#8a9a6a', belly: '#f0a040', fin: '#4a5a5a', blotch: '#1a2a5a', stripes: { n: 6, w: 0.22, color: '#5a6a5a', to: 0.2 }, spiky: true, round: 0.65, fork: 0.2 } },
    tarpon: { name: 'Тарпон', r: 3, jumper: true, w: [10, 110], str: 3.4, end: 2.2, baits: ['zhyvets', 'popper', 'krab', 'shrimp'], fav: ['krab'], depth: [0, 0.6], speed: 1.4, price: 380, xp: 95, lenK: 50, lenMul: 1.15, act: 'twilight', wx: { storm: 1.3 },
      fact: '«Срібний король»: луска завбільшки з долоню й шалені стрибки. Може дихати повітрям, ковтаючи його з поверхні.',
      shape: { h: 0.26, back: '#3a5a7a', side: '#d8e0e8', belly: '#ffffff', fin: '#8a9ab0', scales: true, bigScales: true, upMouth: true, dorsal: 0.3, dStart: 0.4, dEnd: 0.55, fork: 0.85, tail: 0.2, sheen: 0.3 } },
    snook: { name: 'Снук', r: 2, w: [1, 20], str: 2.0, end: 1.6, baits: ['zhyvets', 'shrimp', 'wobbler'], fav: ['shrimp'], depth: [0.1, 0.8], speed: 1.3, price: 70, xp: 26, lenK: 46, act: 'night',
      fact: 'Мешкає серед коріння мангрів. Чорна «стрілка» вздовж боку — його візитівка.',
      shape: { h: 0.22, back: '#4a5a4a', side: '#d0d4c0', belly: '#f8f8f0', fin: '#e8d050', lateral: { v: 0.0, w: 0.07, color: '#1a1a1a' }, snout: true, upMouth: true, dorsal: 0.3, dStart: 0.3, dEnd: 0.65, spiky: true, fork: 0.4 } },
    gar: { name: 'Панцирник-алігатор', r: 3, w: [10, 140], str: 3.2, end: 2.8, baits: ['myaso', 'zhyvets', 'pechinka'], fav: ['zhyvets'], depth: [0, 0.6], speed: 1.0, price: 420, xp: 100, lenK: 58, lenMul: 1.35, act: 'day',
      fact: 'Риба-динозавр: луска тверда, як черепиця, морда як у крокодила і два ряди зубів. Живе на Землі 100 мільйонів років.',
      shape: { h: 0.13, back: '#4a5a3a', side: '#8a9a6a', belly: '#e8e8c8', fin: '#6a5a3a', spots: { color: '#2a3a1a', d: 0.14, to: 0.8 }, scales: true, bigScales: true, bill: 0.12, teeth: true, dorsal: 0.25, dStart: 0.05, dEnd: 0.14, anal: 0.25, fork: 0, tail: 0.12 } },
    hryfova: { name: 'Грифова черепаха', r: 3, protect: true, w: [10, 100], str: 3.0, end: 3.2, baits: ['zhyvets', 'myaso', 'pechinka'], fav: ['zhyvets'], depth: [0.75, 1], speed: 0.5, price: 600, xp: 120, lenK: 22, act: 'night',
      fact: 'Лежить на дні з відкритою пащею й ворушить язиком-«черв’ячком» — так приманює рибу. Важить як дорослий чоловік!',
      shape: { kind: 'turtle', sub: 'snap', shell: '#4a4a34', shell2: '#2e2e20', skin: '#5a5a44', belly: '#c8b890' } },
    bulshark: { name: 'Бича акула', r: 3, w: [50, 230], str: 3.6, end: 2.6, baits: ['myaso', 'zhyvets', 'sardina'], fav: ['myaso'], depth: [0.2, 1], speed: 1.1, price: 560, xp: 120, lenK: 55, lenMul: 1.1, act: 'twilight', wx: { rain: 1.3 },
      fact: 'Єдина акула, що живе і в морі, і в прісних річках — запливає за тисячі кілометрів угору течією!',
      shape: { kind: 'shark', h: 0.23, back: '#6a7068', side: '#8a9088', belly: '#f0f0ea', fin: '#6a7068', tail: 0.2, dStart: 0.42, dEnd: 0.58, sharpBelly: true } },
    alihator: { name: 'Король Боліт', r: 4, boss: true, protect: true, w: [250, 450], str: 4.8, end: 3.6, baits: ['myaso', 'zhyvets'], fav: ['myaso'], depth: [0, 0.4], speed: 0.8, price: 4200, xp: 620, lenK: 55, lenMul: 1.25, slack: 2.5, act: 'night', wx: { storm: 1.5, rain: 1.3 },
      fact: 'Старий американський алігатор, господар Еверглейдсу. Морда широка, як лопата, а реве він так, що вода «танцює»!',
      shape: { kind: 'croc', sub: 'gator', back: '#2a2e24', side: '#3e4232', belly: '#d8d4b8', scute: '#1e2218', eye: '#d8c040', crown: true } },

    /* ================= ПІВДЕННА АМЕРИКА: Галапагоські острови ================= */
    bakalao: { name: 'Галапагоський групер', r: 1, w: [1, 25], str: 2.0, end: 1.8, baits: ['sardina', 'squid', 'krab'], fav: ['krab'], depth: [0.6, 1], speed: 0.8, price: 50, xp: 20, lenK: 40, act: 'day',
      fact: 'Товстий і поважний мешканець скель. Цікавий: підпливає роздивитися дайверів зблизька.',
      shape: { h: 0.32, back: '#5a4a3a', side: '#8a7a5a', belly: '#e8dcc0', fin: '#6a5a44', spots: { color: '#c8b890', d: 0.12, to: 0.4 }, eyeBig: true, spiky: true, round: 0.6, fork: 0 } },
    sardgal: { name: 'Морський карась-зебра', r: 1, w: [0.2, 2], str: 1.0, end: 1.0, baits: ['shrimp', 'krab', 'squid'], fav: ['shrimp'], depth: [0.3, 0.9], speed: 1.1, price: 18, xp: 9, lenK: 34, act: 'day',
      fact: 'Ходить величезними зграями біля чорних вулканічних скель. Смугастий, наче зебра.',
      shape: { h: 0.42, back: '#3a4a5a', side: '#c8d0d0', belly: '#f4f4f0', fin: '#e8d050', stripes: { n: 6, w: 0.2, color: '#1a2430', to: 0.6 }, round: 0.6, fork: 0.6 } },
    molot: { name: 'Риба-молот', r: 3, protect: true, w: [30, 160], str: 3.2, end: 2.4, baits: ['squid', 'sardina', 'myaso'], fav: ['squid'], depth: [0.2, 0.9], speed: 1.2, price: 700, xp: 140, lenK: 66, lenMul: 1.1, act: 'day',
      fact: 'Очі на кінцях «молота» бачать на 360 градусів. Біля Галапагосів збираються в зграї по сотні акул! Вид під загрозою.',
      shape: { kind: 'shark', h: 0.17, back: '#6a7480', side: '#8a94a0', belly: '#f0f2f4', fin: '#6a7480', hammer: true, tail: 0.22, dStart: 0.44, dEnd: 0.56, dorsal: 0.3, sharpBelly: true } },
    zelchery: { name: 'Зелена черепаха', r: 3, protect: true, w: [60, 230], str: 3.0, end: 3.2, baits: ['frukty', 'squid', 'kryl'], fav: ['frukty'], depth: [0.1, 0.8], speed: 0.7, price: 650, xp: 130, lenK: 20, act: 'day',
      fact: 'Зелена не панцирем, а жиром — бо їсть морську траву. Повертається відкладати яйця на той самий пляж, де народилася.',
      shape: { kind: 'turtle', sub: 'sea', shell: '#5a5a2a', shell2: '#3a3a1a', streaks: '#8a7a3a', skin: '#6a6a4a', skinSpots: '#c8c8a0', belly: '#f0e8c8' } },
    manta: { name: 'Велетенська манта', r: 3, protect: true, giant: true, w: [300, 1300], str: 4.4, end: 3.6, jumper: true, baits: ['kryl', 'shrimp'], fav: ['kryl'], depth: [0, 0.7], speed: 1.0, price: 2600, xp: 360, lenK: 55, lenMul: 1.1, act: 'day',
      fact: 'Ширяє, як підводний птах, з «крилами» до 7 метрів. Має найбільший мозок серед риб і впізнає себе в дзеркалі!',
      shape: { kind: 'ray', manta: true, h: 0.5, back: '#1a1e2a', side: '#2a2e3a', belly: '#e8ecf0', fin: '#1a1e2a', spots: { color: '#3a3e4a', d: 0.02 } } },
    molamola: { name: 'Риба-місяць', r: 3, protect: true, giant: true, w: [150, 1000], str: 3.0, end: 3.4, baits: ['squid', 'kryl'], fav: ['squid'], depth: [0, 0.6], speed: 0.5, price: 1900, xp: 300, lenK: 30, act: 'day',
      fact: 'Найважча костиста риба світу. Схожа на велетенську голову без хвоста й любить «засмагати» на боці біля поверхні.',
      shape: { kind: 'mola', back: '#6a7480', side: '#a8b0b8', belly: '#e8ecf0', fin: '#7a8490', spots: '#c8d0d8' } },
    kytakula: { name: 'Китова акула', r: 4, boss: true, protect: true, giant: true, w: [1200, 2000], str: 5.4, end: 4.4, baits: ['kryl', 'shrimp'], fav: ['kryl'], depth: [0, 0.6], speed: 0.6, price: 7500, xp: 1000, lenK: 95, lenMul: 1.3, slack: 2.4, act: 'day',
      fact: 'Найбільша риба на планеті, а їсть лише крихітний планктон! Візерунок білих цяток у кожної свій, як відбиток пальця.',
      shape: { kind: 'shark', h: 0.21, back: '#2e4a6a', side: '#3e5a7a', belly: '#e8eef2', fin: '#2e4a6a', grid: '#e8f0f4', tail: 0.2, dStart: 0.5, dEnd: 0.62, dorsal: 0.35, crown: true } },

    /* ================= АФРИКА: мис Доброї Надії ================= */
    snoek: { name: 'Снук-баракута', r: 1, w: [1, 7], str: 1.8, end: 1.3, baits: ['sardina', 'spoon', 'pilker'], fav: ['sardina'], depth: [0, 0.6], speed: 1.6, price: 26, xp: 12, lenK: 50, lenMul: 1.2, act: 'day', wx: { wind: 1.3 },
      fact: 'Довга срібна «шабля» з гострими зубами. Копчений снук — улюблена страва Кейптауна.',
      shape: { h: 0.12, back: '#2a3a4a', side: '#a8b4c0', belly: '#f0f4f8', fin: '#3a4a5a', snout: true, teeth: true, dorsal: 0.18, dStart: 0.15, dEnd: 0.9, fork: 0.7, tail: 0.12 } },
    kabeljou: { name: 'Кабелью', r: 2, w: [1, 30], str: 2.2, end: 1.8, baits: ['sardina', 'squid', 'zhyvets'], fav: ['squid'], depth: [0.4, 1], speed: 1.0, price: 70, xp: 26, lenK: 44, act: 'night',
      fact: 'Бронзовий горбань, що «бурчить» під водою — гуде плавальним міхуром, щоб покликати друзів.',
      shape: { h: 0.25, back: '#6a6a5a', side: '#c8c0a8', belly: '#f4f0e4', fin: '#8a7a5a', scales: true, lateral: { v: -0.2, w: 0.05, color: '#e8d8a8' }, dorsal: 0.28, dStart: 0.3, dEnd: 0.75, fork: 0.1 } },
    zhovtokhvist: { name: 'Жовтохвіст', r: 2, jumper: true, w: [3, 20], str: 2.6, end: 1.8, baits: ['popper', 'sardina', 'pilker'], fav: ['popper'], depth: [0, 0.6], speed: 1.6, price: 90, xp: 32, lenK: 48, act: 'day',
      fact: 'Мчить зграями за сардинами й б’є приманку з розгону. Хвіст яскраво-жовтий, як прапорець.',
      shape: { h: 0.24, back: '#2a4a6a', side: '#c8d0d8', belly: '#f8fafa', fin: '#e8c840', tailColor: '#f0d040', lateral: { v: 0.05, w: 0.08, color: '#f0d040' }, fork: 0.9, tail: 0.2, sheen: 0.28 } },
    haljoen: { name: 'Гальюн', r: 2, w: [0.5, 6], str: 1.8, end: 1.6, baits: ['krab', 'nereis', 'shrimp'], fav: ['krab'], depth: [0.3, 0.9], speed: 1.0, price: 80, xp: 30, lenK: 36, act: 'day', wx: { wind: 1.4, storm: 1.3 },
      fact: 'Національна риба ПАР! Любить бурхливий прибій біля скель — у шторм клює найкраще.',
      shape: { h: 0.48, back: '#2a3a4a', side: '#4a5a6a', belly: '#8a9aa8', fin: '#2a3440', stripes: { n: 6, w: 0.25, color: '#1a2430', to: 0.8 }, spiky: true, dorsal: 0.3, dStart: 0.2, dEnd: 0.8, round: 0.6, fork: 0.1 } },
    kapkreef: { name: 'Капський лангуст', r: 2, w: [0.4, 3], str: 1.2, end: 1.6, baits: ['sardina', 'squid'], fav: ['sardina'], depth: [0.85, 1], speed: 0.6, price: 100, xp: 30, lenK: 30, act: 'night',
      fact: 'Холодноводний лангуст із водоростевих лісів Кейпу. Кейптаунці називають його просто «кріф».',
      shape: { kind: 'lobster', body: '#a83a2a', band: '#6a2018', spots: '#e8c0a0', antenna: '#c8604a', leg: '#c85a3a' } },
    pizhama: { name: 'Акула-піжама', r: 2, w: [1, 8], str: 1.6, end: 1.8, baits: ['squid', 'sardina', 'krab'], fav: ['squid'], depth: [0.8, 1], speed: 0.8, price: 90, xp: 32, lenK: 50, act: 'night',
      fact: 'Маленька смугаста акула, що вдень спить у печерах. Коли злякається — згортається бубликом і ховає голову під хвіст!',
      shape: { kind: 'shark', h: 0.15, back: '#4a4a3a', side: '#c8b890', belly: '#ece4d0', fin: '#5a5a48', hlines: '#2a2a1a', tail: 0.2, dStart: 0.3, dEnd: 0.42, dorsal: 0.2 } },
    bilaakula: { name: 'Велика біла акула', r: 4, boss: true, protect: true, giant: true, w: [600, 1800], str: 5.6, end: 4.0, jumper: true, baits: ['myaso', 'sardina', 'trophy'], fav: ['myaso'], depth: [0, 0.8], speed: 1.1, price: 7000, xp: 950, lenK: 49, lenMul: 1.2, slack: 2.4, wx: { fog: 1.3, wind: 1.3 },
      fact: 'Наймогутніша хижа риба планети. Біля Кейпу вистрибує з води цілком, полюючи на тюленів! Під охороною — лише фото.',
      shape: { kind: 'shark', h: 0.24, back: '#5a6670', side: '#7a8690', belly: '#f6f6f4', fin: '#5a6670', tail: 0.2, tailSpread: 1.15, dStart: 0.44, dEnd: 0.58, dorsal: 0.32, sharpBelly: true, teeth: true, crown: true } },

    /* ================= АВСТРАЛІЯ: Какаду, Північна Австралія ================= */
    barramundi: { name: 'Баррамунді', r: 2, jumper: true, w: [1, 40], str: 2.6, end: 2.0, baits: ['wobbler', 'zhyvets', 'popper'], fav: ['wobbler'], depth: [0, 0.7], speed: 1.2, price: 110, xp: 38, lenK: 42, act: 'twilight', wx: { rain: 1.4, storm: 1.3 },
      fact: 'Легенда Австралії! Очі вночі світяться червоним, а всі великі баррамунді колись були… хлопчиками: з віком вони стають мамами.',
      shape: { h: 0.28, back: '#4a5a5a', side: '#c8d0d0', belly: '#f4f6f4', fin: '#6a7470', eye: '#f0602a', eyeBig: true, eyeRing: '#c83a1a', scales: true, spiky: true, dorsal: 0.3, skew: 1.35, round: 0.55, fork: 0 } },
    saratoga: { name: 'Саратога', r: 2, jumper: true, w: [0.5, 4], str: 1.6, end: 1.4, baits: ['mushka', 'popper', 'zhabka'], fav: ['mushka'], depth: [0, 0.35], speed: 1.2, price: 80, xp: 30, lenK: 48, lenMul: 1.1, act: 'day',
      fact: 'Австралійська родичка арован із перлинною лускою в червоних цятках. Ловить комах просто з поверхні.',
      shape: { h: 0.22, back: '#5a5a3a', side: '#c8c0a0', belly: '#f4f0e4', fin: '#8a7a4a', spots: { color: '#e85a3a', d: 0.1, to: 0.4 }, scales: true, bigScales: true, upMouth: true, dorsal: 0.25, dStart: 0.03, dEnd: 0.2, anal: 0.25, fork: 0, tail: 0.1 } },
    bryzkun: { name: 'Риба-бризкун', r: 1, w: [0.05, 0.6], str: 0.8, end: 0.8, baits: ['mushka', 'maggot', 'worm'], fav: ['mushka'], depth: [0, 0.3], speed: 1.1, price: 26, xp: 12, lenK: 30, act: 'day',
      fact: 'Справжній снайпер! Збиває комах із листя струменем води з рота — і майже не промахується.',
      shape: { h: 0.4, back: '#6a6a4a', side: '#e8e0b0', belly: '#fffbe8', fin: '#2a2a2a', stripes: { n: 5, w: 0.2, color: '#1a1a1a', to: 0.15 }, eyeBig: true, upMouth: true, dorsal: 0.25, dStart: 0.12, dEnd: 0.3, round: 0.6, fork: 0 } },
    mangjack: { name: 'Мангровий джек', r: 2, w: [0.5, 6], str: 2.2, end: 1.6, baits: ['zhyvets', 'wobbler', 'krab'], fav: ['krab'], depth: [0.2, 0.9], speed: 1.3, price: 80, xp: 30, lenK: 40, act: 'night',
      fact: 'Червоний розбійник мангрів: хапає приманку й одразу тягне в коріння. Хто не встиг — лишився без снасті!',
      shape: { h: 0.32, back: '#8a3a2a', side: '#c85a3a', belly: '#f0b890', fin: '#a83a2a', scales: true, spiky: true, dorsal: 0.3, skew: 1.2, fork: 0.15, teeth: true } },
    pylonis: { name: 'Риба-пилоніс', r: 3, protect: true, giant: true, w: [100, 600], str: 4.2, end: 3.4, baits: ['zhyvets', 'myaso', 'sardina'], fav: ['zhyvets'], depth: [0.7, 1], speed: 0.8, price: 2400, xp: 330, lenK: 77, lenMul: 1.25, act: 'night',
      fact: 'Скат-пилоніс: його «пила» відчуває серцебиття риб, захованих у мулі. Один із найрідкісніших мешканців Землі.',
      group: 'ray', shape: { kind: 'shark', h: 0.15, back: '#7a6a4a', side: '#a8987a', belly: '#f0e8d8', fin: '#7a6a4a', saw: 0.24, tail: 0.18, dStart: 0.4, dEnd: 0.52, dorsal: 0.3 } },
    svynonis: { name: 'Свинорила черепаха', r: 2, protect: true, w: [5, 22], str: 1.6, end: 2.0, baits: ['frukty', 'worm', 'shrimp'], fav: ['frukty'], depth: [0.2, 0.9], speed: 0.8, price: 240, xp: 70, lenK: 24, act: 'day',
      fact: 'Ніс-п’ятачок і ласти, як у морської черепахи, хоча живе в річках. Обожнює плоди, що падають у воду.',
      shape: { kind: 'turtle', sub: 'soft', shell: '#8a8a7a', shell2: '#6a6a5a', skin: '#9a9a8a', skinSpots: '#c8c8b8', belly: '#f0f0e8' } },
    hrebkroc: { name: 'Гребенястий крокодил', r: 4, boss: true, protect: true, giant: true, w: [500, 1000], str: 5.8, end: 4.2, baits: ['myaso', 'zhyvets'], fav: ['myaso'], depth: [0, 0.45], speed: 0.8, price: 7200, xp: 980, lenK: 55, lenMul: 1.3, slack: 2.4, act: 'night', wx: { storm: 1.4, rain: 1.3 },
      fact: 'Найбільша рептилія планети — до тонни й 6 метрів! Плаває і в річках, і в морі за сотні кілометрів. Тільки фото з безпечної відстані!',
      shape: { kind: 'croc', sub: 'salt', back: '#5a5a32', side: '#8a8a4a', belly: '#f0e8c0', scute: '#3a3a20', dots: '#2a2a1a', eye: '#e8c040', crown: true } },

    /* ================= АЗІЯ: озеро Кавагуті біля Фудзі ================= */
    koi: { name: 'Кої кохаку', r: 1, w: [0.5, 8], str: 1.4, end: 1.4, baits: ['tisto', 'corn', 'boili'], fav: ['tisto'], depth: [0, 0.6], speed: 0.8, price: 40, xp: 16, lenK: 40, act: 'day',
      fact: 'Білий короп із червоними плямами, як прапор Японії. Кої живуть понад 100 років і впізнають того, хто їх годує.',
      shape: { h: 0.32, back: '#f4f0ec', side: '#ffffff', belly: '#fff8f0', fin: '#f4ece8', patches: [{ c: '#e83a2a', th: 0.45, s: 3 }], scales: true, whiskers: 'short', tailSpread: 1.25, fork: 0.4, skew: 1.1 } },
    koishowa: { name: 'Кої шова', r: 2, w: [0.5, 9], str: 1.5, end: 1.4, baits: ['tisto', 'corn', 'boili'], fav: ['boili'], depth: [0, 0.6], speed: 0.8, price: 70, xp: 26, lenK: 40, act: 'twilight',
      fact: 'Триколірний кої: чорний, червоний і білий. На японських виставках за такого дають ціну, як за автомобіль!',
      shape: { h: 0.33, back: '#1a1a1e', side: '#f4f0ec', belly: '#fff8f0', fin: '#2a2a2e', patches: [{ c: '#e8402a', th: 0.38, s: 5 }, { c: '#1a1a1e', th: 0.3, s: 11 }], scales: true, whiskers: 'short', tailSpread: 1.25, fork: 0.4, skew: 1.1 } },
    ayu: { name: 'Аю', r: 1, w: [0.05, 0.4], str: 0.9, end: 0.8, baits: ['mushka', 'maggot', 'motyl'], fav: ['mushka'], depth: [0, 0.5], speed: 1.4, price: 22, xp: 10, lenK: 44, act: 'day',
      fact: '«Солодка рибка» пахне кавуном! Її ловлять навіть із прирученими птахами-бакланами.',
      shape: { h: 0.22, back: '#5a6a4a', side: '#c8ccb0', belly: '#f4f4ec', fin: '#d8c060', blotch: '#f0d040', fork: 0.6 } },
    yamame: { name: 'Ямаме', r: 2, jumper: true, w: [0.1, 1.5], str: 1.3, end: 1.1, baits: ['mushka', 'vertushka', 'ikra'], fav: ['vertushka'], depth: [0, 0.6], speed: 1.3, price: 50, xp: 22, lenK: 44, act: 'twilight', wx: { rain: 1.3 },
      fact: 'Гірська форель із темними «відбитками пальців» на боках. Вважається найвродливішою рибою Японії.',
      shape: { h: 0.25, back: '#4a5a4a', side: '#c8c8b0', belly: '#f4f0ec', fin: '#a8a088', stripes: { n: 8, w: 0.32, color: '#5a6a8a', to: 0.3 }, spots: { color: '#2a3020', d: 0.1, to: -0.3 }, lateral: { v: 0.1, w: 0.06, color: '#f0a0a0' }, fork: 0.3 } },
    unagi: { name: 'Японський вугор', r: 2, w: [0.2, 2], str: 1.4, end: 1.8, baits: ['worm', 'pechinka', 'zhyvets'], fav: ['worm'], depth: [0.7, 1], speed: 1, price: 80, xp: 30, lenK: 75, lenMul: 1.5, act: 'night', wx: { rain: 1.5, storm: 1.4 },
      fact: 'Народжується в океані біля Маріанської западини й пропливає 3000 км до японських озер.',
      shape: { kind: 'eel', h: 0.09, back: '#2a2e2a', side: '#4a4e3a', belly: '#e8e0c0', fin: '#3a3e2e', dorsal: 0.12, dStart: 0.35, dEnd: 0.98 } },
    namazu: { name: 'Японський сом', r: 2, w: [0.5, 6], str: 1.8, end: 1.8, baits: ['worm', 'zhabka', 'pechinka'], fav: ['zhabka'], depth: [0.6, 1], speed: 0.8, price: 60, xp: 26, lenK: 50, lenMul: 1.15, act: 'night', wx: { storm: 1.6 },
      fact: 'За японською легендою, велетенський сом під землею вимахує хвостом — і стаються землетруси!',
      shape: { h: 0.19, back: '#4a4232', side: '#7a6e52', belly: '#e0d8c0', fin: '#4a4232', spots: { color: '#2e281c', d: 0.2, to: 0.3 }, whiskers: 'long', dorsal: 0.12, dStart: 0.5, dEnd: 0.56, anal: 0.12, round: 0.5, fork: 0, tail: 0.1 } },
    salamandra: { name: 'Велетенська саламандра', r: 3, protect: true, w: [5, 25], str: 2.0, end: 2.6, baits: ['zhyvets', 'worm', 'pechinka'], fav: ['zhyvets'], depth: [0.75, 1], speed: 0.5, price: 520, xp: 110, lenK: 52, act: 'night', wx: { rain: 1.5 },
      fact: 'Земноводне завдовжки з людину! Дихає шкірою, бачить погано, а живе понад 80 років. Природна пам’ятка Японії — тільки відпустити.',
      shape: { kind: 'croc', sub: 'salamander', back: '#4a3e2e', side: '#5e4e38', belly: '#7a6a50', eye: '#1a1a1a' } },
    drakonkoi: { name: 'Дракон-кої', r: 4, boss: true, w: [20, 45], str: 3.4, end: 2.8, jumper: true, baits: ['boili', 'tisto', 'corn'], fav: ['boili'], depth: [0.1, 0.7], speed: 1.0, price: 4000, xp: 600, lenK: 40, lenMul: 1.2, slack: 2.8, act: 'twilight', wx: { rain: 1.4, fog: 1.4 },
      fact: 'Легенда каже: кої, що здолає водоспад, стає драконом. Цей майже встиг — уже мав золоту луску й драконячі вуса!',
      shape: { h: 0.32, back: '#d88a10', side: '#ffc840', belly: '#fff0b0', fin: '#ff9a2a', tailColor: '#ffb030', patches: [{ c: '#e83a2a', th: 0.3, s: 7 }], scales: true, bigScales: true, whiskers: 'long', tail: 0.3, tailSpread: 1.6, dorsal: 0.35, fork: 0.5, crown: true, sheen: 0.35 } }
  };
  function G_ALL_BAITS() { return ['worm', 'maggot', 'motyl', 'perlovka', 'tisto', 'corn', 'boili', 'shrimp', 'nereis', 'squid', 'twister', 'vertushka', 'spoon', 'vibro', 'wobbler', 'mushka']; }

  /*
   * Яка наживка підходить старим знайомим і яка — найкраща (fav: клює вдвічі частіше).
   * Перелік як у справжніх рибалок: окунь — на обертову блешню, лящ — на перловку, сом — на жабку.
   */
  const PREF = {
    okun: ['worm maggot motyl twister vibro vertushka spoon zhyvets', 'vertushka worm'],
    plitka: ['maggot worm perlovka tisto motyl corn', 'perlovka maggot'],
    yalets: ['maggot mushka worm motyl', 'mushka'],
    yorzh: ['worm motyl maggot', 'motyl'],
    chervonop: ['tisto corn maggot perlovka worm', 'tisto'],
    pidust: ['maggot motyl worm tisto', 'motyl'],
    holaven: ['worm corn mushka wobbler vertushka', 'mushka'],
    shchuka: ['zhyvets spoon wobbler twister vibro zhabka', 'zhyvets spoon'],
    lyashch: ['worm maggot motyl perlovka corn', 'perlovka motyl'],
    sterlyad: ['worm motyl', 'worm'],
    koroleva: ['zhyvets spoon wobbler twister', 'zhyvets'],
    karas: ['worm corn maggot tisto perlovka motyl', 'tisto'],
    korop: ['corn boili tisto worm perlovka', 'boili corn'],
    lyn: ['worm maggot motyl tisto', 'worm'],
    tovstolob: ['tisto corn', 'tisto'],
    amur: ['corn boili tisto', 'corn'],
    sudak: ['vibro twister wobbler spoon zhyvets', 'vibro zhyvets'],
    zkorop: ['corn boili', 'boili'],
    verkhovka: ['maggot motyl tisto', 'maggot'],
    rotan: ['worm motyl maggot', 'motyl'],
    vuhor: ['worm shrimp zhyvets pechinka', 'worm'],
    som: ['worm wobbler shrimp zhyvets pechinka zhabka', 'zhabka pechinka'],
    carsom: ['worm wobbler zhyvets pechinka', 'zhyvets'],
    syh: ['maggot twister motyl mushka', 'motyl'],
    kharius: ['maggot twister spoon mushka vertushka', 'mushka'],
    nalym: ['worm maggot motyl zhyvets pechinka', 'zhyvets'],
    forel: ['spoon twister worm maggot mushka vertushka ikra', 'vertushka mushka'],
    taimen: ['spoon wobbler zhyvets', 'wobbler'],
    bychok: ['worm shrimp nereis', 'nereis'],
    skumbriya: ['spoon shrimp twister mushka', 'spoon'],
    stavryda: ['shrimp spoon mushka', 'mushka'],
    barabulya: ['shrimp worm nereis', 'nereis'],
    pelenhas: ['shrimp corn tisto nereis', 'tisto'],
    kefal: ['shrimp corn tisto nereis', 'tisto'],
    lufar: ['spoon wobbler popper sardina', 'popper'],
    drakon: ['shrimp twister nereis', 'nereis'],
    kambala: ['shrimp worm nereis', 'nereis'],
    skat: ['shrimp sardina squid', 'sardina'],
    katran: ['shrimp wobbler sardina squid', 'sardina'],
    tunets: ['wobbler shrimp troll sardina', 'sardina'],
    kloun: ['shrimp squid', 'shrimp'],
    khirurh: ['shrimp squid tisto', 'tisto'],
    papuha: ['shrimp corn tisto', 'tisto'],
    kulka: ['shrimp squid', 'squid'],
    veselka: ['squid shrimp mushka', 'squid'],
    anhel: ['squid shrimp', 'shrimp'],
    murena: ['squid shrimp sardina', 'squid']
  };
  for (const id in PREF) { F[id].baits = PREF[id][0].split(' '); F[id].fav = PREF[id][1].split(' '); }
  // стерлядь — у Червоній книзі України: тільки відпустити
  F.sterlyad.protect = true; F.sterlyad.redbook = true;
  F.sterlyad.fact = 'Родичка осетра з довгим носом і кістяними щитками. Червона книга України: сфотографуй і відпусти!';
  for (const id in F) { F[id].id = id; if (!F[id].fav) F[id].fav = []; }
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

  /*
   * Вудки. maxKg — вага, яку витримує вудка: важча риба тягне сильніше, а понад удвічі —
   * просто ламає снасть. Для велетнів (понад пів тонни) потрібен спецспінінг «Титан».
   * bonus — наживки, з якими ця вудка працює краще (нахлист і мушки, тролінг).
   */
  G.RODS = {
    bamboo: { name: 'Бамбукова вудочка', price: 0, lvl: 1, power: 1.0, reel: 20, cast: 0.55, line: 150, sens: 1.0, luck: 0, len: 30, maxKg: 10,
      col: { blank: '#d8b85a', handle: '#8a5a2a', reel: '#7a7a7a', tip: '#f0e0a0' }, spec: { m: 3.0, test: [3, 15], act: 'slow', mat: 'Бамбук, 3 колінця', rings: 5, reel: 'inert', reelName: 'Інерційна котушка «Дніпро»', gear: 1, lineName: 'Моно 0,25 мм', drag: 2, gr: 320, rig: 6 },
      desc: 'Перша вудка кожного рибалки. Легка і надійна.' },
    orange: { name: 'Помаранчевий спінінг', price: 200, lvl: 2, power: 1.5, reel: 26, cast: 0.75, line: 190, sens: 1.1, luck: 0.05, len: 26, maxKg: 25,
      col: { blank: '#22222a', handle: '#3a3a44', reel: '#ff7a1a', tip: '#ff7a1a' }, spec: { m: 2.4, test: [5, 25], act: 'fast', mat: 'Карбон IM6', rings: 7, reel: 'spin', reelName: 'Безінерційна 2500', gear: 5.2, lineName: 'Моно 0,28 мм', drag: 4, gr: 165, rig: 10 },
      desc: 'Чорний спінінг з помаранчевою котушкою. Улюблений у Устима.' },
    feeder: { name: 'Карбоновий фідер', price: 700, lvl: 4, power: 2.2, reel: 30, cast: 0.9, line: 230, sens: 1.25, luck: 0.1, len: 34, maxKg: 60,
      col: { blank: '#3a4a6a', handle: '#c9a46a', reel: '#c0c8d8', tip: '#ffe14d' }, spec: { m: 3.6, test: [20, 80], act: 'mod', mat: 'Карбон IM7', rings: 11, reel: 'spin', reelName: 'Безінерційна 4000 з байтранером', gear: 4.8, lineName: 'Моно 0,25 мм + шок-лідер', drag: 8, gr: 240, rig: 40 },
      desc: 'Чутливий кінчик помічає навіть найобережніше клювання.' },
    flyrod: { name: 'Нахлистове вудлище', price: 900, lvl: 4, power: 1.8, reel: 28, cast: 0.85, line: 200, sens: 1.45, luck: 0.08, len: 29, maxKg: 20, bonus: { mushka: 1.6 },
      col: { blank: '#6a3a2a', handle: '#e0c898', reel: '#2a2a2a', tip: '#ffb03a' }, spec: { m: 2.7, test: [0.5, 6], act: 'slow', mat: 'Графіт, клас #5', rings: 10, reel: 'fly', reelName: 'Нахлистова котушка 1:1', gear: 1, lineName: 'Шнур WF5F + повідець 0,16 мм', drag: 3, gr: 95, rig: 2 },
      desc: 'Довге легке вудлище для ловлі на мушку. Форель, харіус і лососі клюють помітно частіше.' },
    sea: { name: 'Морський богатир', price: 1800, lvl: 6, power: 3.2, reel: 34, cast: 1.0, line: 280, sens: 1.15, luck: 0.12, len: 25, maxKg: 250,
      col: { blank: '#e8e8f0', handle: '#2a3a7a', reel: '#ffd23f', tip: '#ff4d4d' }, spec: { m: 2.1, test: [50, 200], act: 'mod', mat: 'Скловолокно', rings: 6, reel: 'multi', reelName: 'Мультиплікатор 30', gear: 4.2, lineName: 'Шнур PE 4.0 (50 lb)', drag: 15, gr: 420, rig: 100 },
      desc: 'Витримає навіть акулу! Для найбільших риб.' },
    rainbow: { name: 'Райдужна вудка', price: 4000, lvl: 8, power: 4.2, reel: 40, cast: 1.0, line: 320, sens: 1.5, luck: 0.3, len: 28, rainbow: true, maxKg: 300,
      col: { blank: '#ff6fa8', handle: '#ffd23f', reel: '#7a5cff', tip: '#ffffff' }, spec: { m: 2.7, test: [10, 60], act: 'fast', mat: 'Карбон IM10', rings: 9, reel: 'spin', reelName: 'Безінерційна 5000', gear: 6.2, lineName: 'Шнур PE 1.5 (25 lb)', drag: 18, gr: 190, rig: 25 },
      desc: 'Легендарна вудка. З нею Золота Рибка може клюнути будь-де.' },
    troll: { name: 'Тролінговий «Марлін»', price: 9000, lvl: 12, power: 5.6, reel: 44, cast: 1.0, line: 360, sens: 1.2, luck: 0.15, len: 23, maxKg: 800, bonus: { troll: 1.4 },
      col: { blank: '#1a2a5a', handle: '#8a8a8a', reel: '#e8e8f0', tip: '#ff4d4d' }, spec: { m: 1.8, test: [100, 400], act: 'slow', mat: 'Скловолокно E-glass', rings: 6, roller: true, reel: 'multi', reelName: 'Мультиплікатор 50W', gear: 3.8, lineName: 'Шнур PE 8.0 (80 lb)', drag: 25, gr: 780, rig: 150 },
      desc: 'Потужна снасть для відкритого океану: тунці, ваху й марліни до 800 кг.' },
    titan: { name: 'Трофейний спінінг «Титан»', price: 16000, lvl: 15, power: 7.5, reel: 48, cast: 1.0, line: 380, sens: 1.25, luck: 0.2, len: 25, maxKg: 2000,
      col: { blank: '#2a2a30', handle: '#c87a2a', reel: '#ffd23f', tip: '#ffd23f' }, spec: { m: 2.1, test: [150, 600], act: 'mod', mat: 'Композит карбон/скло', rings: 8, roller: true, reel: 'multi', reelName: 'Двошвидкісний мультиплікатор 80W', gear: 6.0, gear2: 2.4, lineName: 'Шнур PE 12 (130 lb)', drag: 40, gr: 1150, rig: 300 },
      desc: 'Спеціалізований спінінг для велетнів понад тонну: білуга, гренландська акула. Котушка тягне, як лебідка.' }
  };
  for (const id in G.RODS) G.RODS[id].id = id;
  G.ROD_LIST = Object.keys(G.RODS);
  // Лад вудки: де згинається бланк і як він поводиться
  G.ROD_ACT = {
    fast: { name: 'Швидкий', tip: 0.7, hook: 1.12, shock: 1.15, acc: 0.75, flex: 1.1, desc: 'гнеться лише кінчик: точна підсічка й закид' },
    mod: { name: 'Середній', tip: 0.45, hook: 1.0, shock: 0.95, acc: 1.0, flex: 1.0, desc: 'гнеться верхня половина: універсальний' },
    slow: { name: 'Повільний', tip: 0.15, hook: 0.9, shock: 0.75, acc: 1.25, flex: 0.85, desc: 'гнеться весь бланк: гасить ривки, але підсічка запізнюється' }
  };
  G.REEL_TYPES = { inert: 'Інерційна', spin: 'Безінерційна', multi: 'Мультиплікаторна', fly: 'Нахлистова' };
  G.FAIR_ROD = 'feeder'; // однакова вудка для чесних змагань

  /*
   * Наживки й приманки. Купуються пачками (pack — скільки штук у пачці).
   *   bait — природна: з'їдається, коли риба клює; lure — штучна: служить довго, але губиться при обриві.
   *   cat — розділ магазину; col — кольори для малювання на гачку.
   */
  G.BAIT_CATS = { natural: 'Природні', plant: 'Рослинні', lure: 'Штучні приманки', sea: 'Морські', big: 'Трофейні' };
  G.BAITS = {
    worm: { name: "Черв'як", type: 'bait', cat: 'natural', price: 0, pack: 0, lvl: 1, col: ['#ff8a9a', '#e86a7a'], desc: 'Улюблена їжа майже всіх прісноводних риб. Копаєш сам — тому їх завжди вдосталь.' },
    maggot: { name: 'Опариш', type: 'bait', cat: 'natural', price: 30, pack: 25, lvl: 1, col: ['#fff6e0', '#e8dcc0'], desc: 'Личинки мухи. Плітка, ялець і дрібна риба їх просто обожнюють.' },
    perlovka: { name: 'Перловка', type: 'bait', cat: 'plant', price: 20, pack: 30, lvl: 1, col: ['#f4ead0', '#d8c8a0'], desc: 'Розпарена перлова крупа — класика на ляща й плітку.' },
    tisto: { name: 'Тісто з анісом', type: 'bait', cat: 'plant', price: 25, pack: 25, lvl: 1, col: ['#f0d8a0', '#d8b878'], desc: 'Ароматне тісто. Карась, тиляпія, кефаль і навіть велетенський меконгський сом.' },
    motyl: { name: 'Мотиль', type: 'bait', cat: 'natural', price: 45, pack: 25, lvl: 2, col: ['#d82a3a', '#a81a2a'], desc: 'Червоні личинки комара. Найкраще взимку й для обережної риби.' },
    corn: { name: 'Кукурудза', type: 'bait', cat: 'plant', price: 35, pack: 30, lvl: 2, col: ['#ffd23f', '#f0b020'], desc: 'Солодка наживка для коропа, сазана й амура.' },
    vertushka: { name: 'Обертова блешня', type: 'lure', g: 60, g: 5, cat: 'lure', price: 70, pack: 2, lvl: 2, col: ['#e8e8f0', '#ffd23f'], desc: 'Пелюстка крутиться й блищить. Окунь, форель, голавль, лосось.' },
    twister: { name: 'Твістер', type: 'lure', g: 7, cat: 'lure', price: 60, pack: 3, lvl: 2, col: ['#5cd65c', '#3a9a3a'], desc: 'Гумова рибка з хвостиком. Тримай кнопку — і вона «пливе».' },
    spoon: { name: 'Коливальна блешня', type: 'lure', g: 18, cat: 'lure', price: 90, pack: 2, lvl: 3, col: ['#ffffff', '#a8b4c4'], desc: 'Важка блискуча пластина. Щуки не можуть встояти!' },
    vibro: { name: 'Віброхвіст на джигу', type: 'lure', g: 14, cat: 'lure', price: 80, pack: 3, lvl: 3, col: ['#ff9a3a', '#c85a1a'], desc: 'Стрибає по дну, як поранена рибка. Головна приманка на судака.' },
    boili: { name: 'Бойли', type: 'bait', cat: 'plant', price: 90, pack: 20, lvl: 4, col: ['#d8a040', '#b07a20'], desc: 'Тверді ароматні кульки для великого коропа — його не з’їсть дрібнота.' },
    zhyvets: { name: 'Живець', type: 'bait', cat: 'natural', price: 90, pack: 10, lvl: 4, col: ['#c8d0d8', '#8a98a4'], desc: 'Маленька жива рибка. Щука, судак, нільський окунь і арапайма.' },
    mushka: { name: 'Мушка', type: 'lure', g: 1, cat: 'lure', price: 80, pack: 4, lvl: 4, col: ['#8a5a2a', '#ffb03a'], desc: 'Пір’їнки на гачку, схожі на комаху. Найкраща з нахлистовим вудлищем.' },
    wobbler: { name: 'Воблер', type: 'lure', g: 12, cat: 'lure', price: 160, pack: 1, lvl: 5, col: ['#ffd23f', '#5cd65c'], desc: 'Схожий на справжню рибку. Для великих хижаків.' },
    shrimp: { name: 'Креветка', type: 'bait', cat: 'sea', price: 70, pack: 20, lvl: 5, col: ['#ff9a7a', '#ff7a5a'], desc: 'Делікатес для морських мешканців.' },
    nereis: { name: 'Морський черв’як', type: 'bait', cat: 'sea', price: 60, pack: 20, lvl: 5, col: ['#c86a5a', '#8a3a3a'], desc: 'Нереїс — чорноморська класика на бичка, барабулю й камбалу.' },
    pechinka: { name: 'Куряча печінка', type: 'bait', cat: 'natural', price: 70, pack: 15, lvl: 6, col: ['#8a2a2a', '#6a1a1a'], desc: 'Пахне так, що соми й піраньї припливають здалеку.' },
    squid: { name: 'Кальмар', type: 'bait', cat: 'sea', price: 120, pack: 12, lvl: 7, col: ['#f4e8f0', '#d8a8c0'], desc: 'Шматочки кальмара: риф, тріска, зубатка.' },
    pilker: { name: 'Пількер', type: 'lure', g: 120, cat: 'sea', price: 180, pack: 1, lvl: 8, col: ['#d8dce4', '#e8483b'], desc: 'Важка морська приманка для глибин фіордів. Тріска й сайда її обожнюють.' },
    sardina: { name: 'Сардина', type: 'bait', cat: 'sea', price: 160, pack: 10, lvl: 8, col: ['#a8c0d0', '#5a7a90'], desc: 'Ціла рибка на гаку: палтус, тунець, акули.' },
    zhabka: { name: 'Жабка-незачіпляйка', type: 'lure', g: 15, cat: 'lure', price: 170, pack: 1, lvl: 8, col: ['#4aa84a', '#e8f08a'], desc: 'Гумова жабка, що ковзає по лататтю. Змієголов, сом, арована.' },
    popper: { name: 'Поппер', type: 'lure', g: 20, cat: 'lure', price: 200, pack: 1, lvl: 9, col: ['#ffffff', '#e8483b'], desc: 'Чмокає по поверхні. Каранкс, павиний окунь, тигрова риба б’ють з розгону.' },
    trophy: { name: 'Трофейна наживка', type: 'bait', cat: 'big', price: 600, pack: 3, lvl: 9, col: ['#8aa0b0', '#4a5a68'], desc: 'Цілий оселедець на величезному гаку. Лише для велетнів: білуга, гренландська акула, скат.' },
    ikra: { name: 'Лососева ікра', type: 'bait', cat: 'natural', price: 140, pack: 20, lvl: 12, col: ['#ff5a2a', '#ff9a3a'], desc: 'Помаранчеві ікринки — найкраще на лососів і гольців Аляски.' },
    troll: { name: 'Тролінговий «октопус»', type: 'lure', cat: 'big', price: 450, pack: 1, lvl: 13, col: ['#ff4dd2', '#3ab0ff'], desc: 'Яскрава спідничка, яку тягнуть за човном. Марлін, тунець, махі-махі.' },
    frukty: { name: 'Плоди й насіння', type: 'bait', cat: 'plant', price: 160, pack: 15, lvl: 14, col: ['#8a4a2a', '#c8a040'], desc: 'Амазонські риби під час повені їдять фрукти, що падають з дерев!' },
    krab: { name: 'Крабик', type: 'bait', cat: 'sea', price: 110, pack: 12, lvl: 7, col: ['#e8603a', '#a83a1a'], desc: 'Маленький живий краб. Восьминоги, тарпони, групери й мангрові джеки не встоять!' },
    myaso: { name: 'Шматок м’яса', type: 'bait', cat: 'big', price: 380, pack: 4, lvl: 10, col: ['#c83a3a', '#f0d0c0'], desc: 'Великий шмат на сталевому повідку. Для акул і крокодилів — тільки з міцною снастю!' },
    kryl: { name: 'Криль', type: 'bait', cat: 'sea', price: 220, pack: 15, lvl: 12, col: ['#ff8a6a', '#ffd0b0'], desc: 'Крихітні рожеві рачки. Ними харчуються манти, черепахи й навіть найбільша риба світу — китова акула.' }
  };
  for (const id in G.BAITS) G.BAITS[id].id = id;
  G.BAIT_LIST = Object.keys(G.BAITS);
  // Які риби найкраще беруть цю наживку (для магазину й підказок)
  G.baitFans = (bid) => G.FISH_LIST.filter((id) => G.FISH[id].fav.includes(bid));

  /* Прикормка: кидаєш у воду — риба збирається, клює частіше */
  G.GROUNDBAIT = {
    sweet: { name: 'Солодка прикормка', price: 60, pack: 5, lvl: 2, icon: 'gb_sweet', desc: 'Кулі з макухи й кукурудзи. Мирна риба збирається й клює частіше 60 секунд.', for: ['plant', 'natural'] },
    chum: { name: 'Морський чам', price: 90, pack: 5, lvl: 6, icon: 'gb_chum', desc: 'Подрібнена сардина. Приваблює морських хижаків і акул.', for: ['sea', 'big', 'lure'] }
  };

  G.UPGRADES = {
    line: { name: 'Міцна волосінь', desc: '+12% міцності за рівень — риба рідше рве волосінь', prices: [150, 450, 1100], icon: 'line' },
    reel: { name: 'Швидка котушка', desc: '+12% швидкості підтягування за рівень', prices: [150, 450, 1100], icon: 'reel' },
    luck: { name: 'Щасливий гачок', desc: 'Більше рідкісних риб і довше клювання', prices: [200, 600, 1500], icon: 'star' }
  };

  /* Регіони світу (ll — центр на мапі: широта, довгота) */
  G.REGIONS = {
    ua: { name: 'Україна', short: 'UA', color: '#ffd23f', stamp: '#3a6fd8', ll: [49, 31] },
    eu: { name: 'Європа', short: 'EU', color: '#7ad0ff', stamp: '#2a6ad8', ll: [62, 12] },
    af: { name: 'Африка', short: 'AF', color: '#ffb36b', stamp: '#c86a1a', ll: [10, 22] },
    as: { name: 'Азія', short: 'AS', color: '#ff8a8a', stamp: '#c8283a', ll: [30, 95] },
    au: { name: 'Австралія', short: 'AU', color: '#ffd86a', stamp: '#c89a1a', ll: [-24, 134] },
    na: { name: 'Північна Америка', short: 'NA', color: '#9ae6b4', stamp: '#2a8a4a', ll: [48, -100] },
    sa: { name: 'Південна Америка', short: 'SA', color: '#c8a0ff', stamp: '#7a3ac8', ll: [-12, -60] }
  };
  G.REGION_LIST = Object.keys(G.REGIONS);

  /*
   * Локації. region і ll — для піксельної мапи світу; place — справжнє місце.
   * layout.kind: shore — берег зі схилом, pier — поміст над глибокою водою, ice — лунка в кризі.
   */
  G.LOCS = {
    river: { name: 'Тиха річка', place: 'Десна, Чернігівщина', region: 'ua', ll: [51.5, 31.3], lvl: 1, price: 0, music: 'river', theme: 'river',
      desc: 'Рідна річка з гравійним берегом. Тут {name} упіймав свого першого окуня.',
      weather: { clear: 4, cloudy: 3, rain: 2, storm: 1, fog: 1, wind: 2 },
      fish: ['okun', 'plitka', 'yalets', 'yorzh', 'chervonop', 'pidust', 'holaven', 'rak', 'shchuka', 'lyashch', 'sterlyad'], boss: 'koroleva',
      layout: { kind: 'shore', shoreX: 92, waterY: 106, feetY: 102, heroX: 58, depth: 64 } },
    lake: { name: 'Лісове озеро', place: 'Шацькі озера, Волинь', region: 'ua', ll: [51.5, 23.9], lvl: 2, price: 100, music: 'lake', theme: 'lake',
      desc: 'Прозоре озеро серед соснових лісів Полісся. На світанку тут клюють коропи.',
      weather: { clear: 4, cloudy: 3, rain: 2, storm: 1, fog: 2, wind: 1 },
      fish: ['karas', 'okun', 'korop', 'lyn', 'rak', 'tovstolob', 'amur', 'sudak', 'shchuka'], boss: 'zkorop',
      layout: { kind: 'shore', shoreX: 94, waterY: 108, feetY: 104, heroX: 60, depth: 62 } },
    pond: { name: 'Старий ставок', place: 'Полтавщина', region: 'ua', ll: [49.6, 34.5], lvl: 3, price: 250, music: 'pond', theme: 'pond',
      desc: 'Латаття, верба над водою, біла хата неподалік і загадкові нічні велетні.',
      weather: { clear: 3, cloudy: 3, rain: 2, storm: 1.5, fog: 2 },
      fish: ['verkhovka', 'rotan', 'karas', 'lyn', 'vuhor', 'bolotna', 'som'], boss: 'carsom',
      layout: { kind: 'shore', shoreX: 88, waterY: 108, feetY: 104, heroX: 54, depth: 58 } },
    carpaty: { name: 'Гірська річка', place: 'Черемош, Карпати', region: 'ua', ll: [48.1, 24.9], lvl: 4, price: 400, music: 'carpaty', theme: 'carpaty',
      desc: 'Прозорий швидкий Черемош між смереками. Тут живе червонокнижна головатиця.',
      weather: { clear: 3, cloudy: 3, rain: 2, fog: 2, storm: 1 },
      fish: ['forel', 'forelr', 'kharius', 'marena', 'holaven', 'yalets', 'pidust', 'nalym'], boss: 'holovatytsia',
      layout: { kind: 'shore', shoreX: 90, waterY: 110, feetY: 104, heroX: 56, depth: 52 } },
    winter: { name: 'Зимова ополонка', place: 'Київське море', region: 'ua', ll: [50.9, 30.4], lvl: 5, price: 500, music: 'winter', theme: 'winter',
      desc: 'Підлідна риболовля! Приманка йде просто вниз, у лунку.',
      weather: { clear: 3, cloudy: 3, snow: 4, wind: 2, fog: 1 },
      fish: ['okun', 'plitka', 'syh', 'forel', 'kharius', 'nalym', 'sudak', 'shchuka'], boss: 'taimen',
      layout: { kind: 'ice', holeX: 124, waterY: 106, feetY: 100, heroX: 100, depth: 64 } },
    sea: { name: 'Морський пірс', place: 'Одеса, Чорне море', region: 'ua', ll: [46.5, 30.7], lvl: 6, price: 900, music: 'sea', theme: 'sea',
      desc: 'Солоний вітер, чайки, маяк і справжні чорноморські силачі.',
      weather: { clear: 4, cloudy: 2, wind: 3, rain: 1, storm: 1.5 },
      fish: ['bychok', 'skumbriya', 'stavryda', 'barabulya', 'kefal', 'pelenhas', 'lufar', 'drakon', 'kambala', 'kalkan', 'skat', 'katran'], boss: 'tunets',
      layout: { kind: 'pier', shoreX: 132, waterY: 114, feetY: 90, heroX: 104, depth: 58 } },
    lagoon: { name: 'Коралова лагуна', place: 'Великий бар’єрний риф, Австралія', region: 'au', ll: [-16.9, 146], lvl: 7, price: 1200, music: 'lagoon', theme: 'lagoon',
      desc: 'Найбільший кораловий риф планети. Тут живе сама Золота Рибка.',
      weather: { clear: 5, cloudy: 2, rain: 2, wind: 1 },
      fish: ['kloun', 'khirurh', 'papuha', 'kulka', 'veselka', 'anhel', 'langust', 'vosmynih', 'murena', 'chornopera', 'bissa'], boss: 'zolota',
      layout: { kind: 'shore', shoreX: 92, waterY: 106, feetY: 102, heroX: 58, depth: 62 } },
    fjord: { name: 'Норвезький фіорд', place: 'Лофотенські острови, Норвегія', region: 'eu', ll: [68.2, 14.5], lvl: 8, price: 2000, music: 'fjord', theme: 'fjord',
      desc: 'Скелі до неба, червоні рибальські хатки й північне сяйво. У глибині живе акула, старша за піраміди Європи.',
      weather: { clear: 2, cloudy: 4, rain: 3, fog: 2, wind: 3, snow: 1, storm: 1 },
      fish: ['triska', 'saida', 'pikshya', 'zubatka', 'morokun', 'skumbriya', 'kamkrab', 'paltus', 'kalmar'], boss: 'hrenshark',
      layout: { kind: 'pier', shoreX: 122, waterY: 112, feetY: 92, heroX: 96, depth: 64 } },
    japan: { name: 'Озеро біля Фудзі', place: 'Кавагуті, Японія', region: 'as', ll: [35.5, 138.75], lvl: 9, price: 2800, music: 'japan', theme: 'japan',
      desc: 'Сніжна вершина Фудзі, червоні ворота торії просто у воді й пелюстки сакури, що падають на воду. Тут живуть кої — і легендарний Дракон-кої.',
      weather: { clear: 4, cloudy: 2, rain: 2, fog: 2, wind: 1 },
      fish: ['koi', 'ayu', 'yamame', 'koishowa', 'unagi', 'namazu', 'salamandra'], boss: 'drakonkoi',
      layout: { kind: 'pier', shoreX: 118, waterY: 112, feetY: 94, heroX: 92, depth: 60 } },
    danube: { name: 'Дельта Дунаю', place: 'Вилкове, Одещина', region: 'ua', ll: [45.4, 29.6], lvl: 9, price: 2500, music: 'danube', theme: 'danube',
      desc: 'Українська Венеція: канали замість вулиць, рожеві пелікани й велетенська білуга.',
      weather: { clear: 4, cloudy: 2, wind: 2, rain: 1, storm: 1, fog: 1 },
      fish: ['sazan', 'chekhonya', 'oseledets', 'vyrezub', 'sudak', 'som', 'sterlyad', 'lyashch', 'shchuka', 'bolotna'], boss: 'biluha',
      layout: { kind: 'shore', shoreX: 96, waterY: 108, feetY: 103, heroX: 60, depth: 66 } },
    nile: { name: 'Ніл', place: 'Озеро Насер, Єгипет', region: 'af', ll: [22.8, 32.6], lvl: 10, price: 3200, music: 'nile', theme: 'nile',
      desc: 'Пустеля, пальми, стародавній храм і крокодили. Тут водиться нільський окунь завбільшки з людину.',
      weather: { clear: 8, wind: 2, cloudy: 1 },
      fish: ['tilapia', 'nilokun', 'tygrova', 'klarias', 'slonyk', 'bahrus', 'trionix', 'nilcroc'], boss: 'nilvelet',
      layout: { kind: 'shore', shoreX: 92, waterY: 108, feetY: 103, heroX: 58, depth: 60 } },
    mekong: { name: 'Меконг', place: 'Камбоджа', region: 'as', ll: [12.5, 105.9], lvl: 11, price: 3800, music: 'mekong', theme: 'mekong',
      desc: 'Хатки на палях, золоті пагоди й човни з довгим хвостом. На дні ховається найбільша прісноводна риба світу.',
      weather: { clear: 3, cloudy: 2, rain: 4, storm: 2, fog: 1 },
      fish: ['zmieholov', 'gurami', 'pangasius', 'nozhyk', 'siamkorop', 'mekongsom', 'siamcroc'], boss: 'skatvelet',
      layout: { kind: 'pier', shoreX: 116, waterY: 112, feetY: 96, heroX: 90, depth: 62 } },
    alaska: { name: 'Аляска', place: 'Річка Кенай, США', region: 'na', ll: [60.5, -151], lvl: 12, price: 4200, music: 'alaska', theme: 'alaska',
      desc: 'Снігові гори, ялини й лососі, що йдуть на нерест. Обережно: ведмеді теж прийшли порибалити!',
      weather: { clear: 2, cloudy: 3, rain: 3, fog: 2, snow: 1, wind: 1 },
      fish: ['nerka', 'kyzhuch', 'forelr', 'kharius', 'malma'], boss: 'korollosos',
      layout: { kind: 'shore', shoreX: 94, waterY: 108, feetY: 103, heroX: 58, depth: 56 } },
    ocean: { name: 'Відкритий океан', place: 'Кернс, Коралове море', region: 'au', ll: [-15.5, 147.8], lvl: 13, price: 5000, music: 'ocean', theme: 'ocean',
      desc: 'Риболовля з човна у відкритому океані: летючі риби, кити й марліни вагою з малолітражку.',
      weather: { clear: 5, wind: 3, cloudy: 2, rain: 1, storm: 1 },
      fish: ['letucha', 'mahi', 'tunzh', 'wahoo', 'barakuda', 'karanks', 'mech', 'mako', 'tyhrakula'], boss: 'marlin',
      layout: { kind: 'pier', boat: true, shoreX: 118, waterY: 112, feetY: 98, heroX: 74, depth: 66 } },
    amazon: { name: 'Амазонка', place: 'Манаус, Бразилія', region: 'sa', ll: [-3.1, -60], lvl: 14, price: 5500, music: 'amazon', theme: 'amazon',
      desc: 'Найповноводніша річка Землі: джунглі, тукани, рожеві дельфіни, латаття завбільшки зі стіл і арапайма.',
      weather: { clear: 3, cloudy: 2, rain: 4, storm: 2, fog: 2 },
      fish: ['pirania', 'pavlin', 'arovana', 'tambaki', 'chervonokh', 'motoro', 'elvuhor', 'matamata', 'kaiman'], boss: 'arapaima',
      layout: { kind: 'shore', shoreX: 90, waterY: 110, feetY: 104, heroX: 56, depth: 62 } },
    everglades: { name: 'Еверглейдс', place: 'Флорида, США', region: 'na', ll: [25.3, -80.9], lvl: 15, price: 6200, music: 'everglades', theme: 'everglades',
      desc: 'Безкрає «трав’яне море»: мангри, кипариси з бородами моху, рожеві фламінго й ламантини. Із води дивляться жовті очі алігаторів…',
      weather: { clear: 3, cloudy: 2, rain: 3, storm: 2, fog: 2 },
      fish: ['bluegill', 'bass', 'snook', 'tarpon', 'gar', 'hryfova', 'bulshark'], boss: 'alihator',
      layout: { kind: 'pier', shoreX: 120, waterY: 112, feetY: 96, heroX: 92, depth: 58 } },
    galapagos: { name: 'Галапагоси', place: 'Острів Ісабела, Еквадор', region: 'sa', ll: [-0.7, -90.3], lvl: 16, price: 7000, music: 'galapagos', theme: 'galapagos',
      desc: 'Чорні вулканічні скелі, морські ігуани, морські леви й блакитноногі олуші. Тут Дарвін придумав теорію еволюції, а в синій глибині пливе китова акула.',
      weather: { clear: 5, cloudy: 2, wind: 2, rain: 1 },
      fish: ['sardgal', 'bakalao', 'zelchery', 'molot', 'molamola', 'manta'], boss: 'kytakula',
      layout: { kind: 'shore', shoreX: 96, waterY: 108, feetY: 101, heroX: 60, depth: 66 } },
    cape: { name: 'Мис Доброї Надії', place: 'Кейптаун, ПАР', region: 'af', ll: [-34.36, 18.47], lvl: 17, price: 8000, music: 'cape', theme: 'cape',
      desc: 'Край Африки, де зустрічаються два океани. Столова гора, маяк на скелі, пінгвіни на пляжі й ліси ламінарії, де полює велика біла акула.',
      weather: { clear: 3, cloudy: 2, wind: 4, fog: 2, rain: 1, storm: 1 },
      fish: ['snoek', 'kabeljou', 'zhovtokhvist', 'haljoen', 'kapkreef', 'pizhama', 'vosmynih', 'mako'], boss: 'bilaakula',
      layout: { kind: 'pier', shoreX: 118, waterY: 112, feetY: 96, heroX: 90, depth: 66 } },
    kakadu: { name: 'Какаду', place: 'Річка Алігатор, Австралія', region: 'au', ll: [-12.4, 132.4], lvl: 18, price: 9000, music: 'kakadu', theme: 'kakadu',
      desc: 'Червоні скелі з наскельними малюнками, термітники вищі за людину й паперові дерева. Річкою править гребенястий крокодил — найбільша рептилія Землі.',
      weather: { clear: 4, cloudy: 1, rain: 2, storm: 2, wind: 1 },
      fish: ['bryzkun', 'saratoga', 'mangjack', 'barramundi', 'svynonis', 'bulshark', 'pylonis'], boss: 'hrebkroc',
      layout: { kind: 'shore', shoreX: 92, waterY: 110, feetY: 104, heroX: 58, depth: 60 } }
  };
  for (const id in G.LOCS) G.LOCS[id].id = id;
  G.LOC_LIST = Object.keys(G.LOCS);

  // Найбільша можлива вага в локації (для перевірки результатів змагань)
  G.locMaxW = (locId) => Math.max(...G.LOCS[locId].fish.concat(G.LOCS[locId].boss ? [G.LOCS[locId].boss] : []).map((id) => G.FISH[id].w[1]), G.FISH.zolota.w[1]);

  G.LEVELS = [0, 0, 40, 110, 220, 380, 600, 900, 1300, 1800, 2400, 3100, 3900, 4800, 5800, 7000, 8400, 10000, 11800, 13800, 16000];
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
    { id: 'bt_maggot', kind: 'bait', bait: 'maggot', amount: 25, tier: 'common' },
    { id: 'bt_motyl', kind: 'bait', bait: 'motyl', amount: 25, tier: 'common' },
    { id: 'bt_zhyvets', kind: 'bait', bait: 'zhyvets', amount: 10, tier: 'common' },
    { id: 'bt_spoon', kind: 'bait', bait: 'spoon', amount: 3, tier: 'rare' },
    { id: 'bt_mushka', kind: 'bait', bait: 'mushka', amount: 6, tier: 'rare' },
    { id: 'bt_squid', kind: 'bait', bait: 'squid', amount: 12, tier: 'rare' },
    { id: 'bt_wobbler', kind: 'bait', bait: 'wobbler', amount: 3, tier: 'epic' },
    { id: 'bt_popper', kind: 'bait', bait: 'popper', amount: 2, tier: 'epic' },
    { id: 'bt_trophy', kind: 'bait', bait: 'trophy', amount: 2, tier: 'legendary' },
    { id: 'gb_sweet', kind: 'gb', gb: 'sweet', amount: 5, tier: 'common' },
    { id: 'gb_chum', kind: 'gb', gb: 'chum', amount: 5, tier: 'rare' }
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
    if (it.kind === 'bait') return G.BAITS[it.bait].name + ' × ' + it.amount;
    if (it.kind === 'gb') return G.GROUNDBAIT[it.gb].name + ' × ' + it.amount;
    if (it.kind === 'cosmetic') return G.COSMETICS[it.slot][it.cid].name;
    return '?';
  };

  /* ---------- Досягнення ---------- */
  const BOSSES = G.FISH_LIST.filter((id) => G.FISH[id].boss && !G.FISH[id].golden);
  const UA = G.LOC_LIST.filter((id) => G.LOCS[id].region === 'ua');
  // Групи істот для досягнень (працює і на сервері — без спрайтів)
  const kindOf = (id) => (G.FISH[id].shape && G.FISH[id].shape.kind) || 'normal';
  const grp = (id) => G.FISH[id].group || ({ shark: 'shark', turtle: 'turtle', croc: (G.FISH[id].shape.sub === 'salamander' ? 'amphib' : 'croc'), octopus: 'ceph', squid: 'ceph' })[kindOf(id)];
  const caughtOf = (s, g) => G.FISH_LIST.filter((id) => s.album[id] && grp(id) === g).length;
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
    { id: 'allboss', name: 'Володар глибин', desc: 'Впіймай усіх босів світу (' + BOSSES.length + ')', reward: 6000, case: 'gold', check: (s) => BOSSES.every((id) => s.album[id]) },
    { id: 'bottles', name: 'Листоноша', desc: 'Знайди 3 пляшки із записками', reward: 150, check: (s) => s.stats.bottles >= 3 },
    { id: 'clean', name: 'Чиста вода', desc: 'Вилови 5 одиниць сміття', reward: 100, check: (s) => s.stats.trash >= 5 },
    { id: 'cases', name: 'Щасливчик', desc: 'Відкрий 10 кейсів', reward: 200, check: (s) => s.stats.casesOpened >= 10 },
    { id: 'orders', name: 'Постачальник', desc: 'Виконай 10 замовлень', reward: 300, case: 'silver', check: (s) => s.stats.contracts >= 10 },
    { id: 'col10', name: 'Колекціонер', desc: 'Впіймай 10 різних видів', reward: 200, check: (s) => G.FISH_LIST.filter((id) => s.album[id]).length >= 10 },
    { id: 'col30', name: 'Знавець риб', desc: 'Впіймай 30 різних видів', reward: 800, case: 'gold', check: (s) => G.FISH_LIST.filter((id) => s.album[id]).length >= 30 },
    { id: 'colall', name: 'Енциклопедист', desc: 'Впіймай усі види риб', reward: 5000, case: 'gold', check: (s) => G.FISH_LIST.every((id) => s.album[id]) },
    { id: 'ukraine', name: 'Моя Україна', desc: 'Порибаль в усіх ' + UA.length + ' місцях України', reward: 600, case: 'silver', check: (s) => UA.every((id) => s.visited.includes(id)) },
    { id: 'passport', name: 'Навколо світу', desc: 'Збери штампи всіх 7 регіонів у паспорт рибалки', reward: 2500, case: 'gold', check: (s) => G.REGION_LIST.every((r) => s.visited.some((id) => G.LOCS[id].region === r)) },
    { id: 'travel', name: 'Мандрівник', desc: 'Порибаль у всіх ' + G.LOC_LIST.length + ' місцях світу', reward: 3000, case: 'gold', check: (s) => s.visited.length >= G.LOC_LIST.length },
    { id: 'tonna', name: 'Тонна!', desc: 'Впіймай рибу важчу за 1000 кг', reward: 4000, case: 'gold', check: (s) => s.stats.maxW >= 1000 },
    { id: 'centner', name: 'Центнер', desc: 'Впіймай рибу важчу за 100 кг', reward: 800, case: 'silver', check: (s) => s.stats.maxW >= 100 },
    { id: 'redbook', name: 'Охоронець природи', desc: 'Відпусти 3 риби з Червоної книги чи під охороною', reward: 500, case: 'silver', check: (s) => s.stats.protected >= 3 },
    { id: 'croc', name: 'Крокодилячий Данді', desc: 'Впіймай (і відпусти!) будь-якого крокодила', reward: 1200, case: 'gold', check: (s) => caughtOf(s, 'croc') >= 1 },
    { id: 'turtles', name: 'Друг черепах', desc: 'Сфотографуй 3 різні види черепах', reward: 600, case: 'silver', check: (s) => caughtOf(s, 'turtle') >= 3 },
    { id: 'sharks', name: 'Повелитель акул', desc: 'Впіймай 5 різних видів акул', reward: 1500, case: 'gold', check: (s) => caughtOf(s, 'shark') >= 5 },
    { id: 'kraken', name: 'Восьмирукий', desc: 'Впіймай восьминога або кальмара', reward: 300, case: 'silver', check: (s) => caughtOf(s, 'ceph') >= 1 },
    { id: 'favbait', name: 'Знавець наживок', desc: 'Впіймай 15 риб на їхню улюблену наживку', reward: 300, check: (s) => s.stats.favCatch >= 15 },
    { id: 'feeder', name: 'Годувальник', desc: 'Закинь прикормку 5 разів', reward: 150, check: (s) => s.stats.groundbait >= 5 },
    { id: 'quiz', name: 'Ерудит', desc: 'Дай 10 правильних відповідей у «Вікторині рибалки»', reward: 300, check: (s) => s.stats.quizBest >= 10 },
    { id: 'sonar', name: 'Капітан ехолота', desc: 'Набери 400 очок в «Ехолоті»', reward: 250, check: (s) => s.stats.sonarBest >= 400 },
    { id: 'gulls', name: 'Гроза чайок', desc: 'Не віддай чайкам жодної риби за гру', reward: 250, check: (s) => s.stats.gullsPerfect >= 1 },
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

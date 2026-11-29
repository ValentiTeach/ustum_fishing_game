/* Дані гри: риби, вудки, наживки, локації, досягнення */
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

  /*
   * Риби. shape — параметри процедурного піксельного художника (див. sprites.js).
   * w: [мін, макс] кг; str — сила; end — витривалість; depth — улюблена глибина (0 поверхня … 1 дно)
   */
  const F = {
    /* ---------- Тиха річка ---------- */
    okun: {
      name: 'Окунь', r: 1, w: [0.08, 1.4], str: 1.0, end: 1.0, baits: ['worm', 'maggot', 'twister', 'spoon'],
      depth: [0.25, 0.9], speed: 1, price: 14, xp: 8, lenK: 40,
      fact: 'Смугастий розбійник з колючим плавцем. Саме такого {name} впіймав на фото!',
      shape: { h: 0.34, back: '#3d5a24', side: '#b9b048', belly: '#f0e6c0', fin: '#e5582a', dorsalColor: '#6d6b38', stripes: { n: 6, w: 0.32, color: '#2a3a16', to: 0.45 }, dorsal: 0.32, spiky: true, eyeRing: '#f3c040', skew: 1.25, fork: 0.35 }
    },
    plitka: {
      name: 'Плітка', r: 1, w: [0.05, 0.7], str: 0.8, end: 0.8, baits: ['worm', 'maggot', 'corn'],
      depth: [0.1, 0.7], speed: 1.1, price: 10, xp: 6, lenK: 42,
      fact: 'Срібляста рибка з червоними очима. Плаває великими зграями.',
      shape: { h: 0.3, back: '#3b5670', side: '#c9d3dc', belly: '#f6f8f8', fin: '#d8503c', eyeRing: '#d83a2a', scales: true, fork: 0.6 }
    },
    yorzh: {
      name: 'Йорж', r: 1, w: [0.02, 0.18], str: 0.6, end: 0.6, baits: ['worm', 'maggot'],
      depth: [0.6, 1], speed: 0.8, price: 6, xp: 5, lenK: 38,
      fact: 'Маленький, колючий і слизький. Бери обережно!',
      shape: { h: 0.3, back: '#5a5434', side: '#9c9056', belly: '#d8cfa0', fin: '#8a7d4a', spots: { color: '#33301c', d: 0.22 }, spiky: true, dorsal: 0.36, eyeBig: true, skew: 0.9 }
    },
    chervonop: {
      name: 'Червоноперка', r: 2, w: [0.1, 0.9], str: 0.9, end: 0.9, baits: ['corn', 'maggot', 'worm'],
      depth: [0, 0.5], speed: 1.1, price: 18, xp: 12, lenK: 40,
      fact: 'Має яскраво-червоні плавці, наче у святковому вбранні.',
      shape: { h: 0.36, back: '#4c5a2c', side: '#dcc46a', belly: '#f8eecc', fin: '#ec3228', scales: true, fork: 0.5 }
    },
    holaven: {
      name: 'Голавль', r: 2, w: [0.3, 3], str: 1.4, end: 1.2, baits: ['worm', 'corn', 'wobbler'],
      depth: [0, 0.5], speed: 1.2, price: 30, xp: 15, lenK: 44,
      fact: 'Хитрий і обережний. Любить жуків, що падають у воду.',
      shape: { h: 0.27, back: '#2e3b3e', side: '#b6bcb0', belly: '#eceee6', fin: '#c86a3c', scales: true, round: 0.5, fork: 0.4 }
    },
    shchuka: {
      name: 'Щука', r: 3, w: [1, 9], str: 2.0, end: 1.4, jumper: true, baits: ['spoon', 'wobbler', 'twister'],
      depth: [0.2, 0.8], speed: 1.3, price: 60, xp: 30, lenK: 55, lenMul: 1.15,
      fact: 'Зубаста хижачка-засідниця. Вміє вистрибувати з води!',
      shape: { h: 0.18, tail: 0.14, back: '#32482a', side: '#7c9a48', belly: '#e8ecc8', fin: '#b8742c', spots: { color: '#d9e39a', d: 0.16, to: 0.35 }, snout: true, dorsal: 0.26, dStart: 0.12, dEnd: 0.3, round: 0.45, fork: 0.25 }
    },
    lyashch: {
      name: 'Лящ', r: 2, w: [0.5, 4.5], str: 1.3, end: 1.3, baits: ['worm', 'maggot', 'corn'],
      depth: [0.55, 1], speed: 0.8, price: 32, xp: 14, lenK: 38,
      fact: 'Високий і плаский, як тарілка. Ходить зграями по дну.',
      shape: { h: 0.46, back: '#4a4230', side: '#a88f5a', belly: '#e0d0a8', fin: '#5a5040', scales: true, fork: 0.7, skew: 1.3 }
    },
    koroleva: {
      name: 'Щука-Королева', r: 4, boss: true, w: [12, 20], str: 3.2, end: 2.2, jumper: true, baits: ['spoon', 'wobbler', 'twister'],
      depth: [0.3, 0.8], speed: 1, price: 900, xp: 160, lenK: 58, lenMul: 1.15, slack: 2.8,
      fact: 'Найстаріша щука річки. Кажуть, їй сто років і вона носить корону!',
      shape: { h: 0.19, tail: 0.14, back: '#1f3a2a', side: '#5c8a4a', belly: '#e0e8c0', fin: '#c0502a', spots: { color: '#e6f0a0', d: 0.2, to: 0.35 }, snout: true, dorsal: 0.26, dStart: 0.12, dEnd: 0.3, round: 0.45, fork: 0.25, crown: true }
    },

    /* ---------- Лісове озеро ---------- */
    karas: {
      name: 'Карась', r: 1, w: [0.1, 1.6], str: 0.9, end: 1.0, baits: ['worm', 'corn', 'maggot'],
      depth: [0.4, 1], speed: 0.8, price: 12, xp: 7, lenK: 36,
      fact: 'Золотистий і дуже живучий. Любить тихі теплі водойми.',
      shape: { h: 0.46, back: '#5a4a1c', side: '#d6a93a', belly: '#f3dc90', fin: '#9a6a2a', scales: true, round: 0.6, fork: 0.3 }
    },
    korop: {
      name: 'Короп', r: 2, w: [1, 12], str: 2.0, end: 1.8, baits: ['corn', 'worm'],
      depth: [0.5, 1], speed: 0.9, price: 45, xp: 18, lenK: 40,
      fact: 'Сильний велетень ставків. Має вусики біля рота!',
      shape: { h: 0.36, back: '#4a3a1a', side: '#b88a3a', belly: '#ecd290', fin: '#7a4a2a', scales: true, bigScales: true, whiskers: 'short', fork: 0.5, skew: 1.15 }
    },
    lyn: {
      name: 'Линь', r: 2, w: [0.3, 3], str: 1.2, end: 1.4, baits: ['worm', 'maggot'],
      depth: [0.6, 1], speed: 0.7, price: 34, xp: 15, lenK: 40,
      fact: 'Зеленкуватий, з червоними очима і дуже слизький.',
      shape: { h: 0.33, back: '#2c3a1a', side: '#6c7a32', belly: '#c8c27a', fin: '#3c4a22', eyeRing: '#e03a2a', fork: 0 }
    },
    amur: {
      name: 'Білий амур', r: 3, w: [2, 16], str: 2.4, end: 1.8, jumper: true, baits: ['corn'],
      depth: [0, 0.5], speed: 1.1, price: 70, xp: 32, lenK: 46,
      fact: 'Їсть водорості, як корова траву. І дуже високо стрибає!',
      shape: { h: 0.25, back: '#4a5236', side: '#b4b89a', belly: '#eceadc', fin: '#6a6a4a', scales: true, bigScales: true, fork: 0.45 }
    },
    sudak: {
      name: 'Судак', r: 3, w: [0.8, 7], str: 1.8, end: 1.4, baits: ['twister', 'wobbler', 'spoon'],
      depth: [0.5, 1], speed: 1.2, price: 65, xp: 30, lenK: 50,
      fact: 'Має великі «скляні» очі й чудово бачить у темряві!',
      shape: { h: 0.22, back: '#3c4a44', side: '#9aa69a', belly: '#e8ece4', fin: '#7a8070', stripes: { n: 7, w: 0.28, color: '#2a3430', to: 0.15 }, spiky: true, dorsal: 0.3, eyeBig: true, eye: '#d8e0c0', fork: 0.5 }
    },
    zkorop: {
      name: 'Золотий Короп', r: 4, boss: true, w: [14, 28], str: 3.0, end: 2.6, baits: ['corn'],
      depth: [0.5, 1], speed: 0.8, price: 1100, xp: 170, lenK: 40, slack: 2.8,
      fact: 'Легендарний короп озера. Кожна його луска блищить, як монетка!',
      shape: { h: 0.37, back: '#a86a10', side: '#f2c040', belly: '#fff0b0', fin: '#e08a20', scales: true, bigScales: true, whiskers: 'short', fork: 0.5, skew: 1.15, crown: true }
    },

    /* ---------- Нічний ставок ---------- */
    rotan: {
      name: 'Ротан', r: 1, w: [0.05, 0.35], str: 0.7, end: 0.8, baits: ['worm', 'maggot'],
      depth: [0.4, 1], speed: 0.8, price: 8, xp: 6, lenK: 36,
      fact: 'Ротан-головешка: маленький, але з величезним ротом!',
      shape: { h: 0.32, back: '#2a2a1e', side: '#5a5432', belly: '#9a8e60', fin: '#3a3424', spots: { color: '#18180e', d: 0.25 }, skew: 0.8, round: 0.55, fork: 0 }
    },
    vuhor: {
      name: 'Вугор', r: 3, w: [0.4, 3], str: 1.6, end: 2.0, baits: ['worm', 'shrimp'],
      depth: [0.7, 1], speed: 1, price: 70, xp: 30, lenK: 75, lenMul: 1.5,
      fact: 'Схожий на змію, але це риба! Подорожує тисячі кілометрів.',
      shape: { kind: 'eel', h: 0.09, back: '#2a2c1a', side: '#6a6232', belly: '#c8bc7a', fin: '#4a4426', dorsal: 0.12, dStart: 0.3, dEnd: 0.98 }
    },
    som: {
      name: 'Сом', r: 3, w: [3, 30], str: 2.6, end: 2.4, baits: ['worm', 'wobbler', 'shrimp'],
      depth: [0.7, 1], speed: 0.8, price: 80, xp: 35, lenK: 55, lenMul: 1.2,
      fact: 'Нічний велетень з довгими вусами. Вдень спить у глибокій ямі.',
      shape: { h: 0.2, back: '#2e3026', side: '#5a5c48', belly: '#c8c4b0', fin: '#3a3a2e', spots: { color: '#23251c', d: 0.3, to: 0.2 }, whiskers: 'long', dorsal: 0.12, dStart: 0.45, dEnd: 0.55, skew: 0.7, round: 0.55, fork: 0, tail: 0.12 }
    },
    carsom: {
      name: 'Цар-Сом', r: 4, boss: true, w: [40, 90], str: 3.8, end: 3.0, baits: ['worm', 'wobbler'],
      depth: [0.75, 1], speed: 0.7, price: 1500, xp: 200, lenK: 55, lenMul: 1.2, slack: 2.6,
      fact: 'Володар нічного ставка. Його вуса довші за вудку!',
      shape: { h: 0.21, back: '#1c1e18', side: '#454838', belly: '#b8b4a0', fin: '#2a2a22', spots: { color: '#121410', d: 0.3, to: 0.2 }, whiskers: 'long', dorsal: 0.12, dStart: 0.45, dEnd: 0.55, skew: 0.7, round: 0.55, fork: 0, tail: 0.12, crown: true }
    },

    /* ---------- Зимова ополонка ---------- */
    nalym: {
      name: 'Налим', r: 3, w: [0.5, 4], str: 1.4, end: 1.6, baits: ['worm', 'maggot'],
      depth: [0.7, 1], speed: 0.8, price: 55, xp: 26, lenK: 55, lenMul: 1.2,
      fact: 'Єдиний родич тріски в наших річках. Найактивніший узимку!',
      shape: { h: 0.18, back: '#3a3a22', side: '#7a7040', belly: '#d8d0a0', fin: '#5a5430', spots: { color: '#2a2a16', d: 0.32, to: 0.3 }, whiskers: 'one', dorsal: 0.14, dStart: 0.15, dEnd: 0.62, skew: 0.8, fork: 0, tail: 0.12 }
    },
    forel: {
      name: 'Форель', r: 2, w: [0.4, 5], str: 1.6, end: 1.3, jumper: true, baits: ['spoon', 'twister', 'worm', 'maggot'],
      depth: [0, 0.7], speed: 1.3, price: 50, xp: 22, lenK: 46,
      fact: 'Любить холодну чисту воду. На боках — веселкова смужка!',
      shape: { h: 0.26, back: '#3a5240', side: '#b8c0a0', belly: '#f0ece0', fin: '#8a9a7a', lateral: { v: 0.05, w: 0.18, color: '#e47a8a' }, spots: { color: '#2a3020', d: 0.12, to: 0.2 }, fork: 0.35 }
    },
    taimen: {
      name: 'Крижаний Таймень', r: 4, boss: true, w: [20, 45], str: 3.4, end: 2.6, jumper: true, baits: ['spoon', 'wobbler'],
      depth: [0.3, 0.9], speed: 1, price: 1300, xp: 185, lenK: 52, lenMul: 1.1, slack: 2.8,
      fact: 'Північний велетень, що приплив крижаними річками. Хвіст — червоний, як вогонь!',
      shape: { h: 0.22, back: '#4a3a32', side: '#a88068', belly: '#ecd8c8', fin: '#d0402a', tailColor: '#e0402a', spots: { color: '#2a1a14', d: 0.14, to: 0.3 }, fork: 0.3, crown: true }
    },

    /* ---------- Морський пірс ---------- */
    bychok: {
      name: 'Бичок', r: 1, w: [0.05, 0.45], str: 0.8, end: 0.8, baits: ['worm', 'shrimp'],
      depth: [0.8, 1], speed: 0.8, price: 9, xp: 6, lenK: 36,
      fact: 'Головатий бичок — улюбленець чорноморських рибалок!',
      shape: { h: 0.28, back: '#4a3a26', side: '#8a7046', belly: '#d8c8a0', fin: '#6a5434', spots: { color: '#2e2416', d: 0.3 }, skew: 0.7, round: 0.55, fork: 0 }
    },
    skumbriya: {
      name: 'Скумбрія', r: 1, w: [0.2, 1.5], str: 1.2, end: 1.0, jumper: true, baits: ['spoon', 'shrimp', 'twister'],
      depth: [0, 0.5], speed: 1.5, price: 20, xp: 10, lenK: 48,
      fact: 'Швидка, як торпеда! На спині — хвилясті смужки.',
      shape: { h: 0.2, back: '#1f5a6a', side: '#a8c8d0', belly: '#f4f8f8', fin: '#5a8a90', stripes: { n: 9, w: 0.35, color: '#0f2a34', to: -0.25, wavy: true }, fork: 0.9, tail: 0.2 }
    },
    stavryda: {
      name: 'Ставрида', r: 1, w: [0.1, 0.6], str: 1.0, end: 0.9, baits: ['shrimp', 'spoon'],
      depth: [0.1, 0.6], speed: 1.3, price: 14, xp: 8, lenK: 44,
      fact: 'Срібляста морська рибка, що плаває великими зграями.',
      shape: { h: 0.25, back: '#3a6a80', side: '#c8d8e0', belly: '#fafcfc', fin: '#e8d070', lateral: { v: 0.0, w: 0.1, color: '#8aa6b4' }, fork: 0.85 }
    },
    kefal: {
      name: 'Кефаль', r: 2, w: [0.4, 3], str: 1.5, end: 1.3, jumper: true, baits: ['shrimp', 'corn'],
      depth: [0, 0.4], speed: 1.3, price: 30, xp: 14, lenK: 46,
      fact: 'Вміє вистрибувати з води, рятуючись від дельфінів!',
      shape: { h: 0.23, back: '#4a5a66', side: '#b4bec4', belly: '#eef0f2', fin: '#7a8a94', hstripes: true, fork: 0.6 }
    },
    kambala: {
      name: 'Камбала', r: 3, w: [0.5, 6], str: 1.7, end: 1.6, baits: ['shrimp', 'worm'],
      depth: [0.92, 1], speed: 0.6, price: 60, xp: 28, lenK: 38, lenMul: 0.9,
      fact: 'Пласка, як млинець! Обидва ока — на одному боці.',
      shape: { kind: 'flat', h: 0.55, back: '#6a5a40', side: '#8a7a58', belly: '#8a7a58', fin: '#a08c66', spots: { color: '#c8b890', d: 0.12, to: 1 }, fork: 0, tail: 0.1 }
    },
    katran: {
      name: 'Катран', r: 3, w: [3, 14], str: 2.6, end: 2.0, baits: ['shrimp', 'wobbler'],
      depth: [0.4, 1], speed: 1.2, price: 90, xp: 36, lenK: 55, lenMul: 1.15,
      fact: 'Маленька чорноморська акула. Для людей зовсім не страшна!',
      shape: { kind: 'shark', h: 0.17, back: '#5a6670', side: '#8a96a0', belly: '#eef0f2', fin: '#5a6670', spots: { color: '#e8eef2', d: 0.06, to: -0.2 }, tail: 0.22, dStart: 0.42, dEnd: 0.6 }
    },
    tunets: {
      name: 'Великий Тунець', r: 4, boss: true, w: [60, 160], str: 4.2, end: 3.0, jumper: true, baits: ['wobbler', 'shrimp'],
      depth: [0.1, 0.7], speed: 1.4, price: 2000, xp: 240, lenK: 50, slack: 2.6,
      fact: 'Тунець плаває зі швидкістю автомобіля! Справжній морський силач.',
      shape: { h: 0.3, back: '#1a2a5a', side: '#7a8ab0', belly: '#f0f2f8', fin: '#f2c94c', fork: 1, tail: 0.2, dorsal: 0.3, dStart: 0.45, dEnd: 0.6, crown: true }
    },

    /* ---------- Чарівна лагуна ---------- */
    veselka: {
      name: 'Веселкова рибка', r: 2, w: [0.2, 2], str: 1.1, end: 1.0, baits: ['candy', 'worm'],
      depth: [0, 0.7], speed: 1.2, price: 50, xp: 22, lenK: 40,
      fact: 'Переливається всіма кольорами веселки. Кажуть, приносить удачу!',
      shape: { h: 0.32, back: '#ff4d6d', side: '#ffe14d', belly: '#ffffff', fin: '#9a6bff', rainbow: true, fork: 0.6 }
    },
    kulka: {
      name: 'Риба-Кулька', r: 2, w: [0.3, 2], str: 1.0, end: 1.0, baits: ['candy', 'shrimp'],
      depth: [0.2, 0.9], speed: 0.7, price: 45, xp: 20, lenK: 30, lenMul: 0.8,
      fact: 'Коли злякається — надувається, як повітряна кулька!',
      shape: { kind: 'puffer', h: 0.8, back: '#e0b040', side: '#ffd86a', belly: '#fff4c8', fin: '#ff9a3a', spots: { color: '#b07a20', d: 0.18 } }
    },
    tort: {
      name: 'Риба-Торт', r: 2, w: [1, 3], str: 1.2, end: 1.2, baits: ['candy'],
      depth: [0.3, 1], speed: 0.8, price: 60, xp: 25, lenK: 30, lenMul: 0.95,
      fact: 'Найсолодша риба у світі! Зі свічкою на спині — бо в когось сьогодні свято.',
      shape: { kind: 'cake', h: 0.6, back: '#ff8fc0', side: '#fff3e0', belly: '#a0643a', fin: '#ff8fc0' }
    },
    konfeti: {
      name: 'Конфетті-окунь', r: 3, w: [0.3, 2], str: 1.5, end: 1.3, baits: ['candy', 'twister'],
      depth: [0.2, 0.9], speed: 1.2, price: 80, xp: 30, lenK: 40,
      fact: 'Кожна цятка — іншого кольору. Наче святкове конфетті!',
      shape: { h: 0.34, back: '#4a3a8a', side: '#f0eaff', belly: '#ffffff', fin: '#ff5d8f', spots: { color: 'multi', d: 0.22, to: 0.6 }, dorsal: 0.32, spiky: true, skew: 1.25, fork: 0.35 }
    },
    zolota: {
      name: 'Золота Рибка', r: 5, boss: true, golden: true, w: [0.4, 1], str: 1.8, end: 1.4, baits: ['candy', 'worm', 'maggot', 'corn', 'shrimp', 'twister', 'spoon', 'wobbler'],
      depth: [0.1, 0.7], speed: 1.1, price: 3000, xp: 400, lenK: 36, lenMul: 1.6, slack: 3.4,
      fact: 'Та сама, з казки! Хто її впіймає — тому збуваються бажання.',
      shape: { h: 0.36, back: '#ff8a00', side: '#ffc21a', belly: '#fff2a8', fin: '#ffb020', tailColor: '#ffcf4a', tail: 0.36, tailSpread: 1.5, fork: 0.5, scales: true, crown: true, dorsal: 0.4 }
    }
  };
  for (const id in F) F[id].id = id;
  G.FISH = F;
  G.FISH_LIST = Object.keys(F);

  /* Сміття і скарби: клює, коли довго ніхто не чіпає наживку */
  G.JUNK = {
    boot: { id: 'boot', junk: true, name: 'Старий чобіт', weight: 30, w: [0.6, 1.2], icon: 'boot', price: 3, xp: 4, fact: 'Хтось загубив чобіт. Дякуємо, що очищаєш воду!' },
    can: { id: 'can', junk: true, name: 'Бляшанка', weight: 25, w: [0.05, 0.2], icon: 'can', price: 2, xp: 3, fact: 'Сміттю не місце у воді. Ти справжній захисник природи!' },
    bottle: { id: 'bottle', junk: true, name: 'Пляшка з листом', weight: 25, w: [0.3, 0.5], icon: 'bottle', price: 10, xp: 10, fact: 'Всередині — лист! Хтось написав тобі побажання.' },
    chest: { id: 'chest', junk: true, name: 'Скриня зі скарбом', weight: 10, w: [3, 6], icon: 'chest', price: 0, xp: 25, fact: 'Справжній скарб! Монети так і блищать.' },
    gift: { id: 'gift', junk: true, name: 'Подарунок', weight: 10, w: [0.5, 1.5], icon: 'gift', price: 0, xp: 20, fact: 'Хтось залишив подарунок для іменинника!' }
  };

  G.RODS = {
    bamboo: { name: 'Бамбукова вудочка', price: 0, lvl: 1, power: 1.0, reel: 20, cast: 0.55, line: 150, sens: 1.0, luck: 0, len: 22,
      col: { blank: '#d8b85a', handle: '#8a5a2a', reel: '#7a7a7a', tip: '#f0e0a0' }, desc: 'Перша вудка кожного рибалки. Легка і надійна.' },
    orange: { name: 'Помаранчевий спінінг', price: 200, lvl: 2, power: 1.5, reel: 26, cast: 0.75, line: 190, sens: 1.1, luck: 0.05, len: 24,
      col: { blank: '#22222a', handle: '#3a3a44', reel: '#ff7a1a', tip: '#ff7a1a' }, desc: 'Той самий, що на фото: чорний, з помаранчевою котушкою.' },
    feeder: { name: 'Карбоновий фідер', price: 700, lvl: 4, power: 2.2, reel: 30, cast: 0.9, line: 230, sens: 1.25, luck: 0.1, len: 26,
      col: { blank: '#3a4a6a', handle: '#c9a46a', reel: '#c0c8d8', tip: '#ffe14d' }, desc: 'Чутливий кінчик помічає навіть найобережніше клювання.' },
    sea: { name: 'Морський богатир', price: 1800, lvl: 6, power: 3.2, reel: 34, cast: 1.0, line: 280, sens: 1.15, luck: 0.12, len: 26,
      col: { blank: '#e8e8f0', handle: '#2a3a7a', reel: '#ffd23f', tip: '#ff4d4d' }, desc: 'Витримає навіть акулу! Для найбільших риб.' },
    birthday: { name: 'Іменинна вудка', price: 4000, lvl: 8, power: 4.2, reel: 40, cast: 1.0, line: 320, sens: 1.5, luck: 0.3, len: 27, rainbow: true,
      col: { blank: '#ff6fa8', handle: '#ffd23f', reel: '#7a5cff', tip: '#ffffff' }, desc: 'Чарівна веселкова вудка. З нею Золота Рибка може клюнути будь-де!' }
  };
  for (const id in G.RODS) G.RODS[id].id = id;
  G.ROD_LIST = Object.keys(G.RODS);

  G.BAITS = {
    worm: { name: "Черв'як", type: 'bait', price: 0, lvl: 1, desc: 'Улюблена їжа майже всіх річкових риб.' },
    maggot: { name: 'Опариш', type: 'bait', price: 40, lvl: 1, desc: 'Дрібні риби його просто обожнюють.' },
    corn: { name: 'Кукурудза', type: 'bait', price: 80, lvl: 2, desc: 'Солодка приманка для коропа, карася й амура.' },
    twister: { name: 'Твістер', type: 'lure', price: 100, lvl: 2, desc: 'Гумова рибка з хвостиком. Тримай кнопку — і вона «пливе».' },
    spoon: { name: 'Блешня', type: 'lure', price: 220, lvl: 3, desc: 'Блищить під водою. Щуки не можуть встояти!' },
    shrimp: { name: 'Креветка', type: 'bait', price: 150, lvl: 5, desc: 'Делікатес для морських мешканців і вугрів.' },
    wobbler: { name: 'Воблер', type: 'lure', price: 400, lvl: 5, desc: 'Схожий на справжню рибку. Для великих хижаків.' },
    candy: { name: 'Чарівна цукерка', type: 'bait', price: 300, lvl: 7, desc: 'Святкова приманка для мешканців Чарівної лагуни.' }
  };
  for (const id in G.BAITS) G.BAITS[id].id = id;
  G.BAIT_LIST = Object.keys(G.BAITS);

  G.UPGRADES = {
    line: { name: 'Міцна волосінь', desc: '+12% міцності за рівень — риба рідше рве волосінь', prices: [150, 450, 1100], icon: 'line' },
    reel: { name: 'Швидка котушка', desc: '+12% швидкості підтягування за рівень', prices: [150, 450, 1100], icon: 'reel' },
    luck: { name: 'Щасливий гачок', desc: 'Більше рідкісних риб і довше клювання', prices: [200, 600, 1500], icon: 'star' }
  };

  G.LOCS = {
    river: { name: 'Тиха річка', lvl: 1, price: 0, music: 'river', theme: 'river', rain: true,
      desc: 'Рідна річка, де {name} упіймав свого першого окуня.',
      fish: ['okun', 'plitka', 'yorzh', 'chervonop', 'holaven', 'shchuka', 'lyashch'], boss: 'koroleva',
      layout: { kind: 'shore', shoreX: 88, waterY: 106, feetY: 102, heroX: 58, depth: 64 } },
    lake: { name: 'Лісове озеро', lvl: 2, price: 100, music: 'lake', theme: 'lake', rain: true,
      desc: 'Тихе озеро серед сосен. На заході сонця тут клюють коропи.',
      fish: ['karas', 'okun', 'korop', 'lyn', 'amur', 'sudak', 'shchuka'], boss: 'zkorop',
      layout: { kind: 'shore', shoreX: 90, waterY: 108, feetY: 104, heroX: 60, depth: 62 } },
    pond: { name: 'Нічний ставок', lvl: 3, price: 250, music: 'pond', theme: 'pond', rain: false,
      desc: 'Світлячки, місяць і загадкові нічні велетні.',
      fish: ['rotan', 'karas', 'lyn', 'vuhor', 'som'], boss: 'carsom',
      layout: { kind: 'shore', shoreX: 84, waterY: 108, feetY: 104, heroX: 54, depth: 58 } },
    winter: { name: 'Зимова ополонка', lvl: 5, price: 500, music: 'winter', theme: 'winter', rain: false,
      desc: 'Підлідна риболовля! Приманка йде просто вниз, у лунку.',
      fish: ['okun', 'plitka', 'forel', 'nalym', 'sudak', 'shchuka'], boss: 'taimen',
      layout: { kind: 'ice', holeX: 120, waterY: 106, feetY: 100, heroX: 98, depth: 64 } },
    sea: { name: 'Морський пірс', lvl: 6, price: 900, music: 'sea', theme: 'sea', rain: true,
      desc: 'Солоний вітер, чайки і справжні морські силачі.',
      fish: ['bychok', 'skumbriya', 'stavryda', 'kefal', 'kambala', 'katran'], boss: 'tunets',
      layout: { kind: 'pier', shoreX: 128, waterY: 114, feetY: 90, heroX: 102, depth: 58 } },
    lagoon: { name: 'Чарівна лагуна', lvl: 7, price: 1200, music: 'lagoon', theme: 'lagoon', rain: false,
      desc: 'Святкова лагуна, де живе сама Золота Рибка!',
      fish: ['veselka', 'kulka', 'tort', 'konfeti'], boss: 'zolota',
      layout: { kind: 'shore', shoreX: 88, waterY: 106, feetY: 102, heroX: 58, depth: 62 } }
  };
  for (const id in G.LOCS) G.LOCS[id].id = id;
  G.LOC_LIST = Object.keys(G.LOCS);

  // Набрані XP для кожного рівня
  G.LEVELS = [0, 0, 40, 110, 220, 380, 600, 900, 1300, 1800, 2400, 3100, 3900, 4800, 5800, 7000];
  G.MAX_LEVEL = G.LEVELS.length - 1;
  G.levelFromXp = (xp) => {
    let l = 1;
    while (l < G.MAX_LEVEL && xp >= G.LEVELS[l + 1]) l++;
    return l;
  };

  const BOSSES = ['koroleva', 'zkorop', 'carsom', 'taimen', 'tunets'];
  G.ACH = [
    { id: 'first', name: 'Перший улов', desc: 'Впіймай свою першу рибу', reward: 20, check: (s) => s.stats.caught >= 1 },
    { id: 'photo', name: 'Як на фото!', desc: 'Впіймай окуня важчого за 300 г', reward: 60, check: (s) => ((s.album.okun && s.album.okun.best) || 0) >= 0.3 },
    { id: 'ten', name: 'Десяточка', desc: 'Впіймай 10 риб', reward: 60, check: (s) => s.stats.caught >= 10 },
    { id: 'fifty', name: 'Справжній рибалка', desc: 'Впіймай 50 риб', reward: 300, check: (s) => s.stats.caught >= 50 },
    { id: 'hundred', name: 'Майстер вудки', desc: 'Впіймай 100 риб', reward: 800, check: (s) => s.stats.caught >= 100 },
    { id: 'release', name: 'Добре серце', desc: 'Відпусти 5 риб назад у воду', reward: 80, check: (s) => s.stats.released >= 5 },
    { id: 'pike', name: 'Зубата красуня', desc: 'Впіймай щуку', reward: 100, check: (s) => !!s.album.shchuka },
    { id: 'big', name: 'Важковаговик', desc: 'Впіймай рибу важчу за 10 кг', reward: 250, check: (s) => s.stats.maxW >= 10 },
    { id: 'boss', name: 'Переможець боса', desc: 'Впіймай будь-якого боса', reward: 300, check: (s) => s.stats.bosses >= 1 },
    { id: 'allboss', name: 'Володар глибин', desc: 'Впіймай усіх п’ятьох босів', reward: 2000, check: (s) => BOSSES.every((id) => s.album[id]) },
    { id: 'bottles', name: 'Листоноша', desc: 'Знайди 3 пляшки з листами', reward: 150, check: (s) => s.stats.bottles >= 3 },
    { id: 'clean', name: 'Чиста вода', desc: 'Вилови 5 одиниць сміття', reward: 100, check: (s) => s.stats.trash >= 5 },
    { id: 'col10', name: 'Колекціонер', desc: 'Впіймай 10 різних видів', reward: 200, check: (s) => G.FISH_LIST.filter((id) => s.album[id]).length >= 10 },
    { id: 'colall', name: 'Енциклопедист', desc: 'Впіймай усі види риб', reward: 5000, check: (s) => G.FISH_LIST.every((id) => s.album[id]) },
    { id: 'travel', name: 'Мандрівник', desc: 'Порибаль у всіх шести місцях', reward: 300, check: (s) => s.visited.length >= G.LOC_LIST.length },
    { id: 'frenzy', name: 'Жор!', desc: 'Впіймай 3 риби під час одного жору', reward: 150, check: (s) => s.stats.frenzyBest >= 3 },
    { id: 'golden', name: 'Бажання збулося', desc: 'Впіймай Золоту Рибку', reward: 1000, check: (s) => !!s.album.zolota },
    { id: 'rich', name: 'Скарбничка', desc: 'Назбирай 1000 монет', reward: 100, check: (s) => s.coins >= 1000 }
  ];
})();

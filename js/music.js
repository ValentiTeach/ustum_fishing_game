/*
 * Музика: динамічний чіптюн-рушій.
 *  - Кожна тема має структуру A–A′–B (приспів)–A″ на 16 тактів: мотив, варіація, приспів вище й з другим голосом.
 *  - Вкладення (шари): мелодія, другий голос, бас, арпеджіо, барабани (бочка, малий, тарілки), бубонці.
 *  - Тембри: імпульсні хвилі зі шпаруватістю 12,5/25/50% (як у старих консолях), трикутник, «стил-драм».
 *  - Адаптивність: шари плавно підсилюються чи стихають залежно від того, що відбувається в грі
 *    (очікування клювання — тихіше; боротьба — енергійніше й швидше; бос і жор — окремі теми).
 *  - Фанфари на улов, перемогу й поразку з короткочасним «приглушенням» основної теми.
 * Усе синтезується Web Audio, без жодного аудіофайлу.
 */
(function () {
  'use strict';
  const G = window.G, U = G.U, A = G.audio;
  const mtof = (m) => 440 * Math.pow(2, (m - 69) / 12);
  // лади: гуцульський (український дорійський з підвищеним IV ступенем), хіджаз (Близький Схід), пентатоніка (Азія)
  const SC = { major: [0, 2, 4, 5, 7, 9, 11], mixo: [0, 2, 4, 5, 7, 9, 10], dorian: [0, 2, 3, 5, 7, 9, 10], minor: [0, 2, 3, 5, 7, 8, 10], hutsul: [0, 2, 3, 6, 7, 9, 10], hijaz: [0, 1, 4, 5, 7, 8, 10], penta: [0, 2, 4, 7, 9] };
  const deg = (sc, d) => { const n = sc.length, o = Math.floor(d / n); return sc[((d % n) + n) % n] + 12 * o; };

  /* ---------- композиція ---------- */
  // ритми мелодії на такт: [початок, тривалість] у шістнадцятих
  const RHY = [
    [[0, 2], [2, 2], [4, 4], [8, 2], [10, 2], [12, 4]],
    [[0, 3], [3, 1], [4, 2], [6, 2], [8, 4], [12, 2], [14, 2]],
    [[0, 2], [2, 1], [3, 3], [6, 2], [8, 2], [10, 2], [12, 4]],
    [[0, 1], [1, 1], [2, 2], [4, 2], [6, 2], [8, 3], [11, 1], [12, 4]],
    [[0, 2], [3, 2], [6, 2], [8, 2], [10, 2], [12, 2], [14, 2]],
    [[0, 4], [4, 2], [6, 2], [8, 4], [12, 4]]
  ];
  // мелодичні «контури»: ступені гами відносно основи акорду
  const CON = [[0, 2, 4, 2, 1, 0, 2], [4, 2, 0, 2, 4, 7, 4], [0, 1, 2, 4, 2, 1, 0, -1], [2, 4, 5, 4, 2, 0, 2], [0, 4, 2, 5, 4, 2, 1], [7, 4, 2, 4, 0, 2, 4]];

  function blank(steps) { return { lead: new Array(steps).fill(null), harm: new Array(steps).fill(null), bass: new Array(steps).fill(null), kick: new Float32Array(steps), snare: new Float32Array(steps), hat: new Float32Array(steps), ohat: new Float32Array(steps), bell: new Float32Array(steps) }; }

  function compose(o) {
    const r = U.rng(o.seed);
    const sc = SC[o.mode || 'major'];
    const bars = 16, steps = bars * 16;
    const s = Object.assign(blank(steps), { bpm: o.bpm, swing: o.swing || 0, steps, chords: [], sc, key: o.key, o });
    const rA = RHY[o.rhyA != null ? o.rhyA : Math.floor(r() * RHY.length)];
    const rB = RHY[o.rhyB != null ? o.rhyB : Math.floor(r() * RHY.length)];
    const cA = CON[o.conA != null ? o.conA : Math.floor(r() * CON.length)];
    const cB = CON[o.conB != null ? o.conB : Math.floor(r() * CON.length)];
    const form = ['A', 'A2', 'B', 'A3'];
    for (let bar = 0; bar < bars; bar++) {
      const sec = form[bar >> 2], inB = sec === 'B';
      const prog = inB ? o.progB : o.progA;
      const ch = prog[bar % 4];
      s.chords[bar] = ch;
      const rhy = inB ? rB : rA, con = inB ? cB : cA;
      const end = bar % 4 === 3;
      rhy.forEach(([on, len], i) => {
        if (end && on > 8) return; // каденція: довга нота наприкінці фрази
        let d = ch + con[(i + (sec === 'A2' && bar % 4 >= 2 ? 2 : 0)) % con.length] + (inB ? 2 : 0);
        if (sec === 'A3' && bar % 4 === 2) d += 1;
        put(s, bar * 16 + on, o.key + deg(sc, d), len, on % 4 === 0 ? 1 : 0.8, inB || sec === 'A3' ? o.key + deg(sc, d - 2) : null);
      });
      if (end) {
        const d = bar === 11 ? ch + 4 : ch + (bar === 7 ? 2 : 0);
        put(s, bar * 16 + 8, o.key + deg(sc, d + (inB ? 2 : 0)), 8, 1, o.key + deg(sc, d - 2 + (inB ? 2 : 0)));
      }
      // бас
      let root = o.key - 24 + deg(sc, ch);
      while (root > 52) root -= 12;
      while (root < 36) root += 12;
      const fifth = root + 7, B = bar * 16;
      switch (o.bass) {
        case 'walk': [[0, root], [4, fifth], [8, root + 12], [12, fifth]].forEach(([p, m]) => (s.bass[B + p] = [m, 3])); break;
        case 'calypso': [[0, root, 3], [3, fifth, 3], [6, root + 12, 2], [8, root, 3], [11, fifth, 3], [14, root + 4, 2]].forEach(([p, m, l]) => (s.bass[B + p] = [m, l])); break;
        case 'polka': [[0, root], [4, fifth - 12], [8, root], [12, fifth - 12]].forEach(([p, m]) => (s.bass[B + p] = [m, 2])); break;
        case 'drive': for (let k = 0; k < 16; k += 2) s.bass[B + k] = [k % 8 === 6 ? root + 12 : root, 1]; break;
        default: for (let k = 0; k < 16; k += 2) s.bass[B + k] = [k % 4 === 2 ? root + 12 : root, 2];
      }
      // барабани
      const D = o.drums || 'pop', big = inB || sec === 'A3';
      const hit = (arr, p, v) => (arr[B + p] = Math.max(arr[B + p], v));
      if (D === 'disco') { [0, 4, 8, 12].forEach((p) => hit(s.kick, p, 1)); [4, 12].forEach((p) => hit(s.snare, p, 1)); [2, 6, 10, 14].forEach((p) => hit(s.ohat, p, 0.7)); for (let k = 0; k < 16; k += 2) hit(s.hat, k, 0.5); }
      else if (D === 'calypso') { [0, 6, 8, 14].forEach((p) => hit(s.kick, p, 0.9)); [4, 12].forEach((p) => hit(s.snare, p, 0.7)); for (let k = 0; k < 16; k++) hit(s.hat, k, k % 4 === 3 ? 0.7 : 0.35); }
      else if (D === 'polka') { [0, 8].forEach((p) => hit(s.kick, p, 1)); [4, 12].forEach((p) => hit(s.snare, p, 0.8)); }
      else if (D === 'fight') { [0, 3, 8, 10].forEach((p) => hit(s.kick, p, 1)); [4, 12].forEach((p) => hit(s.snare, p, 1)); for (let k = 0; k < 16; k++) hit(s.hat, k, k % 2 ? 0.35 : 0.6); }
      else { [0, 8].forEach((p) => hit(s.kick, p, 1)); if (big) hit(s.kick, 10, 0.8); [4, 12].forEach((p) => hit(s.snare, p, 1)); for (let k = 0; k < 16; k += 2) hit(s.hat, k, 0.55); if (big) hit(s.ohat, 14, 0.7); }
      if (o.bells) for (let k = 0; k < 16; k += 2) hit(s.bell, k, k % 4 === 0 ? 0.8 : 0.5);
      // збивка в кінці фраз
      if (bar === 7 || bar === 15) [12, 13, 14, 15].forEach((p, i) => hit(s.snare, p, 0.5 + i * 0.15));
    }
    return s;
  }
  function put(s, i, m, len, vel, harm) {
    if (i < 0 || i >= s.steps) return;
    s.lead[i] = [m, len, vel];
    if (harm != null) s.harm[i] = [harm, len, vel * 0.8];
  }

  // Титульна тема — написана нота за нотою (оригінальна мелодія), C-dur
  function titleSong() {
    const s = Object.assign(blank(128), { bpm: 124, swing: 0, steps: 128, chords: [0, 4, 5, 3, 0, 4, 3, 4], sc: SC.major, key: 72, o: { arp: 'up' } });
    const N = { C5: 72, D5: 74, E5: 76, F5: 77, G5: 79, A5: 81, B5: 83, C6: 84, D6: 86 };
    const mel = [
      ['E5', 0, 2], ['G5', 2, 2], ['C6', 4, 4], ['B5', 8, 2], ['G5', 10, 2], ['E5', 12, 4],
      ['D5', 16, 2], ['G5', 18, 2], ['B5', 20, 4], ['A5', 24, 2], ['G5', 26, 2], ['D5', 28, 4],
      ['C5', 32, 2], ['E5', 34, 2], ['A5', 36, 4], ['G5', 40, 2], ['E5', 42, 2], ['C5', 44, 2], ['E5', 46, 2],
      ['F5', 48, 3], ['A5', 51, 1], ['C6', 52, 4], ['A5', 56, 2], ['F5', 58, 2], ['G5', 60, 4],
      ['E5', 64, 2], ['G5', 66, 2], ['C6', 68, 4], ['D6', 72, 2], ['C6', 74, 2], ['G5', 76, 4],
      ['B5', 80, 2], ['D6', 82, 2], ['G5', 84, 4], ['A5', 88, 2], ['B5', 90, 2], ['D6', 92, 4],
      ['C6', 96, 3], ['A5', 99, 1], ['F5', 100, 4], ['G5', 104, 2], ['A5', 106, 2], ['C6', 108, 4],
      ['B5', 112, 2], ['D6', 114, 2], ['G5', 116, 2], ['B5', 118, 2], ['C6', 120, 8]
    ];
    for (const [n, p, l] of mel) put(s, p, N[n], l, p % 4 === 0 ? 1 : 0.8, p >= 64 ? N[n] - (n === 'C6' || n === 'F5' ? 4 : 3) : null);
    const roots = [48, 43, 45, 41, 48, 43, 41, 43];
    for (let bar = 0; bar < 8; bar++) {
      for (let k = 0; k < 16; k += 2) s.bass[bar * 16 + k] = [k % 4 === 2 ? roots[bar] + 12 : roots[bar], 2];
      [0, 8].forEach((p) => (s.kick[bar * 16 + p] = 1));
      [4, 12].forEach((p) => (s.snare[bar * 16 + p] = 1));
      for (let k = 0; k < 16; k += 2) s.hat[bar * 16 + k] = 0.55;
      if (bar >= 4) s.ohat[bar * 16 + 14] = 0.7;
    }
    [12, 13, 14, 15].forEach((p, i) => (s.snare[112 + p] = 0.5 + i * 0.15));
    return s;
  }

  // «Щедрик» Миколи Леонтовича (1916, суспільне надбання) — тема різдвяного меню, соль мінор, розмір 3/8
  function xmasSong() {
    const bars = 16, steps = bars * 6;
    const s = Object.assign(blank(steps), { bpm: 112, swing: 0, steps, chords: [0, 0, 0, 0, 0, 0], sc: SC.minor, key: 67, o: { arp: 'tri' } });
    const N = { F4: 65, G4: 67, A4: 69, Bb4: 70, C5: 72, D5: 74, Eb5: 75, F5: 77, G5: 79 };
    const osti = (a, b, c, d) => [[a, 0, 2], [b, 2, 1], [a, 3, 1], [d || c, 4, 2]];
    const bar = [];
    for (let i = 0; i < 8; i++) bar.push(osti('Bb4', 'A4', 'G4'));
    for (let i = 0; i < 4; i++) bar.push(osti('D5', 'C5', 'Bb4'));
    bar.push([['G5', 0, 1], ['G5', 1, 1], ['G5', 2, 1], ['G5', 3, 1], ['F5', 4, 1], ['Eb5', 5, 1]]);
    bar.push([['D5', 0, 2], ['D5', 2, 1], ['D5', 3, 1], ['C5', 4, 1], ['Bb4', 5, 1]]);
    bar.push([['C5', 0, 2], ['C5', 2, 1], ['C5', 3, 1], ['Bb4', 4, 1], ['A4', 5, 1]]);
    bar.push([['G4', 0, 6]]);
    bar.forEach((notes, b) => {
      for (const [n, p, l] of notes) put(s, b * 6 + p, N[n], l, p === 0 ? 1 : 0.8, b >= 4 && b < 8 ? N[n] - 12 : b >= 8 && b < 12 ? N[n] - 3 - (n === 'D5' ? 1 : 0) : null);
      s.bass[b * 6] = [b >= 12 && b < 15 ? [39, 46, 50][b - 12] : 43, 6];
      s.bell[b * 6] = 0.8; s.bell[b * 6 + 3] = 0.45;
      if (b >= 4) s.kick[b * 6] = 0.7;
    });
    return s;
  }

  // Теми (складаються один раз, коли знадобляться)
  const DEF = {
    title: { gain: 1.05, make: titleSong, lead: 'p25', arp: 'p12' },
    xmas: { gain: 1.1, make: xmasSong, lead: 'p25', arp: 'tri' },
    river: { seed: 11, key: 72, mode: 'major', bpm: 128, progA: [0, 4, 5, 3], progB: [3, 4, 0, 5], rhyA: 0, rhyB: 5, conA: 0, conB: 3, bass: 'bounce', drums: 'pop', lead: 'p25', arp: 'p12' },
    lake: { gain: 1.05, seed: 23, key: 67, mode: 'major', bpm: 118, swing: 0.18, progA: [0, 5, 3, 4], progB: [3, 0, 4, 4], rhyA: 2, rhyB: 1, conA: 2, conB: 1, bass: 'walk', drums: 'pop', lead: 'tri', arp: 'p25' },
    pond: { gain: 1.1, seed: 37, key: 65, mode: 'mixo', bpm: 112, swing: 0.22, progA: [0, 6, 3, 0], progB: [3, 6, 0, 4], rhyA: 3, rhyB: 0, conA: 4, conB: 5, bass: 'bounce', drums: 'pop', lead: 'p12', arp: 'tri' },
    winter: { seed: 41, key: 74, mode: 'major', bpm: 134, progA: [0, 3, 4, 0], progB: [5, 3, 4, 4], rhyA: 1, rhyB: 5, conA: 1, conB: 0, bass: 'polka', drums: 'polka', bells: true, lead: 'p25', arp: 'p12' },
    sea: { seed: 53, key: 69, mode: 'major', bpm: 140, swing: 0.3, progA: [0, 3, 4, 0], progB: [3, 0, 4, 0], rhyA: 0, rhyB: 2, conA: 3, conB: 2, bass: 'walk', drums: 'pop', lead: 'p50', arp: 'p25' },
    lagoon: { gain: 1.1, seed: 67, key: 76, mode: 'major', bpm: 120, progA: [0, 3, 4, 3], progB: [0, 5, 3, 4], rhyA: 4, rhyB: 3, conA: 5, conB: 4, bass: 'calypso', drums: 'calypso', lead: 'steel', arp: 'tri' },
    fight: { seed: 71, key: 69, mode: 'major', bpm: 150, progA: [5, 3, 0, 4], progB: [3, 4, 5, 5], rhyA: 3, rhyB: 4, conA: 2, conB: 4, bass: 'drive', drums: 'fight', lead: 'p50', arp: 'p12' },
    boss: { gain: 0.95, seed: 83, key: 62, mode: 'minor', bpm: 156, progA: [0, 5, 6, 4], progB: [5, 6, 0, 4], rhyA: 3, rhyB: 1, conA: 1, conB: 3, bass: 'drive', drums: 'fight', lead: 'p25', arp: 'p50' },
    mini: { seed: 97, key: 72, mode: 'major', bpm: 160, progA: [0, 4, 5, 3], progB: [3, 4, 2, 5], rhyA: 4, rhyB: 3, conA: 0, conB: 5, bass: 'bounce', drums: 'disco', lead: 'p12', arp: 'p25' },
    match: { seed: 109, key: 67, mode: 'major', bpm: 146, progA: [0, 3, 4, 4], progB: [5, 3, 0, 4], rhyA: 1, rhyB: 4, conA: 3, conB: 1, bass: 'drive', drums: 'disco', lead: 'p25', arp: 'p12' },
    // регіони світу
    carpaty: { seed: 131, key: 69, mode: 'hutsul', bpm: 138, progA: [0, 3, 4, 0], progB: [3, 0, 4, 0], rhyA: 1, rhyB: 3, conA: 1, conB: 3, bass: 'polka', drums: 'polka', lead: 'p25', arp: 'p12' },
    danube: { seed: 137, key: 67, mode: 'mixo', bpm: 122, swing: 0.15, progA: [0, 3, 6, 0], progB: [3, 4, 0, 4], rhyA: 0, rhyB: 2, conA: 3, conB: 0, bass: 'walk', drums: 'pop', lead: 'tri', arp: 'p25' },
    fjord: { gain: 1.05, seed: 149, key: 64, mode: 'dorian', bpm: 118, swing: 0.2, progA: [0, 6, 3, 4], progB: [3, 4, 0, 0], rhyA: 5, rhyB: 1, conA: 2, conB: 5, bass: 'walk', drums: 'pop', bells: true, lead: 'p50', arp: 'tri' },
    nile: { seed: 157, key: 64, mode: 'hijaz', bpm: 116, progA: [0, 1, 0, 6], progB: [3, 1, 0, 0], rhyA: 3, rhyB: 4, conA: 0, conB: 2, bass: 'calypso', drums: 'calypso', lead: 'p12', arp: 'p25' },
    mekong: { seed: 163, key: 70, mode: 'penta', bpm: 108, swing: 0.1, progA: [0, 3, 1, 0], progB: [2, 3, 0, 4], rhyA: 5, rhyB: 0, conA: 4, conB: 1, bass: 'bounce', drums: 'pop', lead: 'steel', arp: 'tri' },
    ocean: { seed: 173, key: 72, mode: 'major', bpm: 144, swing: 0.25, progA: [0, 4, 5, 3], progB: [3, 0, 4, 4], rhyA: 4, rhyB: 0, conA: 1, conB: 3, bass: 'drive', drums: 'disco', lead: 'p25', arp: 'p12' },
    alaska: { seed: 179, key: 67, mode: 'major', bpm: 126, progA: [0, 3, 0, 4], progB: [3, 0, 4, 0], rhyA: 2, rhyB: 5, conA: 0, conB: 4, bass: 'walk', drums: 'pop', lead: 'tri', arp: 'p25' },
    amazon: { seed: 191, key: 74, mode: 'major', bpm: 150, progA: [0, 4, 3, 4], progB: [5, 3, 0, 4], rhyA: 3, rhyB: 4, conA: 5, conB: 2, bass: 'calypso', drums: 'calypso', lead: 'steel', arp: 'p12' },
    // нові краї
    japan: { gain: 1.05, seed: 199, key: 69, mode: 'penta', bpm: 100, swing: 0.05, progA: [0, 2, 3, 0], progB: [3, 4, 2, 0], rhyA: 5, rhyB: 2, conA: 2, conB: 4, bass: 'walk', drums: 'pop', bells: true, lead: 'tri', arp: 'p12' },
    everglades: { gain: 1.05, seed: 211, key: 65, mode: 'mixo', bpm: 112, swing: 0.32, progA: [0, 3, 0, 4], progB: [3, 3, 0, 4], rhyA: 2, rhyB: 3, conA: 4, conB: 1, bass: 'walk', drums: 'pop', lead: 'p50', arp: 'tri' },
    galapagos: { gain: 1.1, seed: 223, key: 74, mode: 'major', bpm: 132, swing: 0.12, progA: [0, 4, 3, 4], progB: [5, 3, 4, 0], rhyA: 4, rhyB: 1, conA: 3, conB: 5, bass: 'calypso', drums: 'calypso', lead: 'steel', arp: 'p25' },
    cape: { seed: 229, key: 67, mode: 'major', bpm: 136, swing: 0.2, progA: [0, 3, 4, 3], progB: [0, 5, 3, 4], rhyA: 1, rhyB: 4, conA: 5, conB: 0, bass: 'bounce', drums: 'disco', lead: 'p25', arp: 'steel' },
    kakadu: { gain: 1.05, seed: 241, key: 62, mode: 'dorian', bpm: 104, swing: 0.15, progA: [0, 6, 0, 3], progB: [3, 6, 4, 0], rhyA: 3, rhyB: 5, conA: 1, conB: 2, bass: 'walk', drums: 'calypso', lead: 'p12', arp: 'tri' }
  };
  const songs = {};
  const getSong = (id) => songs[id] || (songs[id] = DEF[id].make ? DEF[id].make() : compose(DEF[id]));

  /* ---------- інструменти ---------- */
  const waves = {};
  function pulse(ctx, duty) {
    const n = 40, re = new Float32Array(n), im = new Float32Array(n);
    for (let k = 1; k < n; k++) re[k] = (2 / (k * Math.PI)) * Math.sin(k * Math.PI * duty);
    return ctx.createPeriodicWave(re, im);
  }
  function wave(ctx, kind) {
    if (waves[kind]) return waves[kind];
    if (kind === 'p12') waves[kind] = pulse(ctx, 0.125);
    else if (kind === 'p25') waves[kind] = pulse(ctx, 0.25);
    else if (kind === 'p50') waves[kind] = pulse(ctx, 0.5);
    return waves[kind];
  }
  function note(bus, kind, m, t, dur, vol, vib) {
    const c = A.ctx;
    const f = mtof(m);
    const g = c.createGain();
    g.connect(bus);
    const end = t + dur;
    if (kind === 'steel') {
      // стил-драм: два синуси з неспівмірними обертонами й швидким затуханням
      [[1, 1], [2.02, 0.35], [3.01, 0.12]].forEach(([mul, a]) => {
        const o = c.createOscillator(); o.type = 'sine'; o.frequency.value = f * mul;
        const og = c.createGain(); og.gain.value = a; o.connect(og); og.connect(g);
        o.start(t); o.stop(t + Math.max(dur, 0.5) + 0.05);
      });
      g.gain.setValueAtTime(0.0001, t);
      g.gain.exponentialRampToValueAtTime(vol * 0.6, t + 0.005);
      g.gain.exponentialRampToValueAtTime(0.0001, t + Math.max(dur, 0.5));
      return;
    }
    const o = c.createOscillator();
    if (kind === 'tri') o.type = 'triangle'; else o.setPeriodicWave(wave(c, kind));
    o.frequency.setValueAtTime(f, t);
    if (vib && dur > 0.28) {
      const l = c.createOscillator(), lg = c.createGain();
      l.frequency.value = 5.5; lg.gain.setValueAtTime(0, t); lg.gain.linearRampToValueAtTime(f * 0.012, t + 0.2);
      l.connect(lg); lg.connect(o.frequency); l.start(t); l.stop(end + 0.05);
    }
    o.connect(g);
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(vol, t + 0.006);
    g.gain.exponentialRampToValueAtTime(vol * 0.6, t + Math.min(0.09, dur * 0.5));
    g.gain.setValueAtTime(vol * 0.6, Math.max(t + 0.01, end - 0.04));
    g.gain.exponentialRampToValueAtTime(0.0001, end);
    o.start(t);
    o.stop(end + 0.02);
  }
  function drum(bus, kind, t, v) {
    const c = A.ctx;
    if (kind === 'kick') {
      const o = c.createOscillator(), g = c.createGain();
      o.type = 'sine';
      o.frequency.setValueAtTime(150, t); o.frequency.exponentialRampToValueAtTime(42, t + 0.12);
      g.gain.setValueAtTime(v * 0.9, t); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.2);
      o.connect(g); g.connect(bus); o.start(t); o.stop(t + 0.22);
      return;
    }
    const src = c.createBufferSource();
    src.buffer = A.noiseBuf;
    const f = c.createBiquadFilter(), g = c.createGain();
    let len;
    if (kind === 'snare') { f.type = 'bandpass'; f.frequency.value = 1900; f.Q.value = 0.7; len = 0.13; g.gain.setValueAtTime(v * 0.55, t); }
    else if (kind === 'ohat') { f.type = 'highpass'; f.frequency.value = 6500; len = 0.14; g.gain.setValueAtTime(v * 0.22, t); }
    else if (kind === 'bell') { f.type = 'bandpass'; f.frequency.value = 8200; f.Q.value = 6; len = 0.09; g.gain.setValueAtTime(v * 0.5, t); }
    else { f.type = 'highpass'; f.frequency.value = 7500; len = 0.035; g.gain.setValueAtTime(v * 0.2, t); }
    g.gain.exponentialRampToValueAtTime(0.0001, t + len);
    src.connect(f); f.connect(g); g.connect(bus);
    src.start(t, Math.random() * 0.5); src.stop(t + len + 0.02);
    if (kind === 'snare') { const o = c.createOscillator(), og = c.createGain(); o.type = 'triangle'; o.frequency.setValueAtTime(190, t); o.frequency.exponentialRampToValueAtTime(120, t + 0.06); og.gain.setValueAtTime(v * 0.3, t); og.gain.exponentialRampToValueAtTime(0.0001, t + 0.07); o.connect(og); og.connect(bus); o.start(t); o.stop(t + 0.08); }
    if (kind === 'bell') { const o = c.createOscillator(), og = c.createGain(); o.type = 'triangle'; o.frequency.value = 2637; og.gain.setValueAtTime(v * 0.08, t); og.gain.exponentialRampToValueAtTime(0.0001, t + 0.18); o.connect(og); og.connect(bus); o.start(t); o.stop(t + 0.2); }
  }

  /* ---------- рушій ---------- */
  const LAYERS = ['lead', 'harm', 'bass', 'arp', 'drums'];
  // рівні інтенсивності → гучність шарів
  const LEVEL = [
    { lead: 0.8, harm: 0, bass: 0.85, arp: 0, drums: 0.35, tempo: 1 },
    { lead: 1, harm: 0.55, bass: 1, arp: 0.45, drums: 0.8, tempo: 1 },
    { lead: 1, harm: 0.8, bass: 1.1, arp: 0.8, drums: 1, tempo: 1.06 },
    { lead: 1.05, harm: 1, bass: 1.15, arp: 1, drums: 1.1, tempo: 1.12 }
  ];
  const VOL = { lead: 0.11, harm: 0.06, bass: 0.16, arp: 0.045, drums: 0.5 };

  const M = (G.music = {
    cur: null, pending: null, pos: {}, song: null, def: null, step: 0, nextT: 0, timer: null, bus: null,
    level: 1, tempo: 1, night: false, mix: { lead: 1, harm: 0.55, bass: 1, arp: 0.45, drums: 0.8 },
    setup() {
      if (this.bus || !A.ctx) return;
      const c = A.ctx;
      this.out = c.createGain();
      this.sg = c.createGain(); // гучність конкретної теми (вирівнювання між темами)
      this.out.connect(this.sg);
      this.sg.connect(A.mus);
      // ехо для мелодії (три шістнадцятих), робить звук «просторішим»
      this.delay = c.createDelay(1);
      this.fb = c.createGain(); this.fb.gain.value = 0.28;
      this.wet = c.createGain(); this.wet.gain.value = 0.22;
      this.delay.connect(this.fb); this.fb.connect(this.delay); this.delay.connect(this.wet); this.wet.connect(this.out);
      this.bus = {};
      for (const k of LAYERS) { const g = c.createGain(); g.gain.value = this.mix[k] * VOL[k]; g.connect(this.out); this.bus[k] = g; }
      this.bus.lead.connect(this.delay);
    },
    play(id) {
      if (!DEF[id]) id = 'river';
      if (this.cur === id && !this.pending) return;
      if (this.pending === id) return;
      if (!this.cur || !this.song) { this.cur = id; this.song = getSong(id); this.def = DEF[id]; this.step = 0; this.songGain(); }
      else this.pending = id; // перемикаємо на початку наступного такту
      this.kick();
    },
    songGain() {
      if (this.sg) this.sg.gain.setTargetAtTime(this.def.gain || 1, A.ctx.currentTime, 0.05);
    },
    kick() {
      if (!A.ctx || !this.cur) return;
      this.setup();
      this.songGain();
      if (!this.timer) { this.nextT = A.ctx.currentTime + 0.08; this.timer = setInterval(() => this.tick(), 25); }
    },
    // рівень 0..3 і нічний режим (плавно)
    setMood(level, night) {
      level = U.clamp(level, 0, 3);
      if (level === this.level && night === this.night) return;
      this.level = level; this.night = night;
      const lo = LEVEL[Math.floor(level)], hi = LEVEL[Math.ceil(level)], k = level - Math.floor(level);
      for (const l of LAYERS) {
        let v = U.lerp(lo[l], hi[l], k);
        if (night && (l === 'drums' || l === 'arp')) v *= 0.6;
        this.mix[l] = v;
        if (this.bus) this.bus[l].gain.setTargetAtTime(v * VOL[l], A.ctx.currentTime, 0.4);
      }
      this.tempo = U.lerp(lo.tempo, hi.tempo, k);
    },
    // фанфари (основна тема на мить стихає)
    jingle(kind) {
      const c = A.ctx;
      if (!c || !G.save.data.settings.music) return;
      this.setup();
      const t = c.currentTime + 0.03;
      const seq = {
        catch: [[72, 0, 0.1], [76, 0.1, 0.1], [79, 0.2, 0.1], [84, 0.3, 0.5], [79, 0.3, 0.5], [76, 0.3, 0.5]],
        boss: [[67, 0, 0.12], [72, 0.12, 0.12], [76, 0.24, 0.12], [79, 0.36, 0.12], [84, 0.5, 0.18], [79, 0.68, 0.1], [84, 0.8, 0.7], [88, 0.8, 0.7], [91, 0.8, 0.7]],
        win: [[72, 0, 0.15], [72, 0.15, 0.15], [72, 0.3, 0.15], [76, 0.45, 0.5], [74, 0.95, 0.15], [77, 1.1, 0.15], [79, 1.25, 0.9], [84, 1.25, 0.9]],
        lose: [[71, 0, 0.18], [70, 0.2, 0.18], [69, 0.4, 0.18], [68, 0.6, 0.5]]
      }[kind];
      if (!seq) return;
      let end = 0;
      for (const [m, at, d] of seq) { note(A.sfx, kind === 'lose' ? 'tri' : 'p25', m, t + at, d, kind === 'lose' ? 0.12 : 0.1, true); end = Math.max(end, at + d); }
      if (this.out) {
        this.out.gain.cancelScheduledValues(t);
        this.out.gain.setTargetAtTime(0.25, t, 0.05);
        this.out.gain.setTargetAtTime(1, t + end, 0.3);
      }
    },
    tick() {
      const c = A.ctx;
      if (!c || !this.song) return;
      if (c.state !== 'running') return;
      // музику вимкнено — нічого не плануємо (економимо процесор), лише тримаємо такт
      if (!G.save.data.settings.music) { this.nextT = c.currentTime + 0.05; return; }
      if (this.nextT < c.currentTime - 0.3) this.nextT = c.currentTime + 0.05;
      let guard = 0;
      while (this.nextT < c.currentTime + 0.12 && guard++ < 24) {
        // перемикання теми — на межі такту (а на бій чи боса — вже з половини такту)
        const fast = this.pending === 'fight' || this.pending === 'boss';
        if (this.pending && this.step % (fast ? 8 : 16) === 0) {
          this.pos[this.cur] = this.step - (this.step % 16);
          this.cur = this.pending; this.pending = null; this.song = getSong(this.cur); this.def = DEF[this.cur];
          // тема локації продовжується з того місця, де її перервали
          this.step = fast ? 0 : (this.pos[this.cur] || 0) % this.song.steps;
          this.songGain();
        }
        const s = this.song, d = this.def, i = this.step % s.steps;
        const six = 60 / (s.bpm * this.tempo) / 4;
        const t = this.nextT + (i % 2 ? s.swing * six : 0);
        const mix = this.mix, b = this.bus;
        const ln = s.lead[i];
        if (ln && mix.lead > 0.05) note(b.lead, d.lead, ln[0], t, Math.max(0.07, six * ln[1] * 0.92), ln[2], true);
        const hn = s.harm[i];
        if (hn && mix.harm > 0.05) note(b.harm, d.lead === 'steel' ? 'tri' : 'p50', hn[0], t, Math.max(0.07, six * hn[1] * 0.9), hn[2], false);
        const bn = s.bass[i];
        if (bn && mix.bass > 0.05) note(b.bass, 'tri', bn[0], t, six * bn[1] * 0.95, 1, false);
        if (mix.arp > 0.05) {
          // арпеджіо шістнадцятими по нотах поточного акорду
          const ch = s.chords[Math.floor(i / 16) % s.chords.length];
          const tones = [0, 2, 4, 7];
          const dd = ch + tones[i % 4 === 3 ? 3 : i % 4];
          note(b.arp, d.arp || 'p12', s.key - 12 + deg(s.sc, dd) + (Math.floor(i / 4) % 2 ? 12 : 0), t, six * 0.8, 0.9, false);
        }
        if (mix.drums > 0.05) {
          if (s.kick[i]) drum(b.drums, 'kick', t, s.kick[i]);
          if (s.snare[i]) drum(b.drums, 'snare', t, s.snare[i]);
          if (s.hat[i]) drum(b.drums, 'hat', t, s.hat[i]);
          if (s.ohat[i]) drum(b.drums, 'ohat', t, s.ohat[i]);
          if (s.bell[i]) drum(b.drums, 'bell', t, s.bell[i]);
        }
        this.nextT += six;
        this.step = (this.step + 1) % s.steps;
      }
    },
    // Що зараз грає — вирішує сам ігровий стан
    auto(game) {
      if (!A.ctx) return;
      let id, lvl = 1;
      const night = !!(game.env && game.env.night > 0.5);
      if (game.state === 'title') id = G.season ? G.season.theme().music : 'title';
      else if (G.mini && G.mini.active) { id = 'mini'; lvl = 2; }
      else if (game.match) { id = 'match'; lvl = game.match.phase === 'countdown' ? 1 : 2; }
      else if (game.state === 'fight' && game.hooked && game.hooked.boss) { id = 'boss'; lvl = 3; }
      else if (game.state === 'fight') { id = 'fight'; lvl = game.F && game.F.T > 0.62 ? 2.6 : 2; }
      else {
        id = game.loc ? game.loc.music : 'river';
        lvl = game.state === 'wait' ? (game.biter ? 1.4 : 0.6) : 1;
        if (game.frenzy && game.frenzy()) lvl = 3;
      }
      this.play(id);
      this.setMood(Math.round(lvl * 5) / 5, night);
    }
  });
})();

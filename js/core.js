/* Ядро: утиліти, кольори, ввід, звук, музика, збереження */
(function () {
  'use strict';
  const G = (window.G = window.G || {});
  G.W = 320;
  G.H = 180;
  G.config = window.GAME_CONFIG || {};
  G.heroName = () => (G.save && G.save.data && G.save.data.heroName) || G.config.heroName || 'Рибалка';
  G.vib = (ms) => { try { if (G.save.data.settings.vibrate && navigator.vibrate) navigator.vibrate(ms); } catch (e) { /* немає вібрації */ } };
  G.tpl = (s) => String(s).replace(/\{name\}/g, G.heroName());

  /* ---------------- Утиліти ---------------- */
  const U = (G.U = {});
  U.clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
  U.lerp = (a, b, t) => a + (b - a) * t;
  U.rand = (a = 0, b = 1) => a + Math.random() * (b - a);
  U.randi = (a, b) => Math.floor(a + Math.random() * (b - a + 1));
  U.pick = (arr) => arr[Math.floor(Math.random() * arr.length)];
  U.chance = (p) => Math.random() < p;
  U.dist = (ax, ay, bx, by) => Math.hypot(bx - ax, by - ay);
  U.smooth = (t) => {
    t = U.clamp(t, 0, 1);
    return t * t * (3 - 2 * t);
  };
  U.easeOutCubic = (t) => 1 - Math.pow(1 - t, 3);
  U.easeOutBack = (t) => {
    const c1 = 1.70158, c3 = c1 + 1;
    return 1 + c3 * Math.pow(t - 1, 3) + c1 * Math.pow(t - 1, 2);
  };
  U.tri = (t) => {
    const f = t - Math.floor(t);
    return f < 0.5 ? f * 2 : 2 - f * 2;
  };
  U.weighted = (items, wf) => {
    let tot = 0;
    for (const it of items) tot += Math.max(0, wf(it));
    if (tot <= 0) return null;
    let r = Math.random() * tot;
    for (const it of items) {
      r -= Math.max(0, wf(it));
      if (r <= 0) return it;
    }
    return items[items.length - 1];
  };
  U.rng = (seed) => {
    let a = seed >>> 0;
    return () => {
      a |= 0;
      a = (a + 0x6d2b79f5) | 0;
      let t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  };
  U.hashStr = (s) => {
    let h = 2166136261;
    for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619);
    return h >>> 0;
  };
  U.hash = (x, y, s = 0) => {
    let h = (Math.imul(x | 0, 374761393) + Math.imul(y | 0, 668265263) + Math.imul(s | 0, 982451653)) | 0;
    h = Math.imul(h ^ (h >>> 13), 1274126177);
    h = h ^ (h >>> 16);
    return (h >>> 0) / 4294967296;
  };
  U.noise1 = (x, s = 0) => {
    const i = Math.floor(x), f = x - i;
    return U.lerp(U.hash(i, 0, s), U.hash(i + 1, 0, s), U.smooth(f));
  };
  U.fbm = (x, s = 0, o = 3) => {
    let v = 0, a = 0.5, f = 1, n = 0;
    for (let i = 0; i < o; i++) {
      v += U.noise1(x * f, s + i * 17) * a;
      n += a;
      a *= 0.5;
      f *= 2;
    }
    return v / n;
  };
  // Матриця Байєра 4x4 — класичний ретро-дизеринг
  const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];
  U.bayer = (x, y) => (BAYER[(y & 3) * 4 + (x & 3)] + 0.5) / 16;

  /* ---------------- Кольори ---------------- */
  const hexCache = new Map();
  U.hex2rgb = (h) => {
    let c = hexCache.get(h);
    if (c) return c;
    let s = h.replace('#', '');
    if (s.length === 3) s = s.split('').map((ch) => ch + ch).join('');
    const n = parseInt(s, 16);
    c = [(n >> 16) & 255, (n >> 8) & 255, n & 255];
    hexCache.set(h, c);
    return c;
  };
  U.rgb2hex = (r, g, b) =>
    '#' + [r, g, b].map((v) => U.clamp(Math.round(v), 0, 255).toString(16).padStart(2, '0')).join('');
  const mixCache = new Map();
  U.mix = (a, b, t) => {
    const key = a + b + t.toFixed(3);
    let r = mixCache.get(key);
    if (r) return r;
    const A = U.hex2rgb(a), B = U.hex2rgb(b);
    r = U.rgb2hex(A[0] + (B[0] - A[0]) * t, A[1] + (B[1] - A[1]) * t, A[2] + (B[2] - A[2]) * t);
    mixCache.set(key, r);
    return r;
  };
  U.shade = (c, amt) => (amt >= 0 ? U.mix(c, '#ffffff', amt) : U.mix(c, '#000000', -amt));
  U.rgba = (hex, a) => {
    const c = U.hex2rgb(hex);
    return `rgba(${c[0]},${c[1]},${c[2]},${a})`;
  };

  U.fmtW = (w) =>
    w < 1 ? Math.round(w * 1000) + ' г' : (w < 10 ? w.toFixed(2) : w.toFixed(1)).replace('.', ',') + ' кг';
  U.fmtN = (n) => String(Math.round(n)).replace(/\B(?=(\d{3})+(?!\d))/g, ' ');

  U.canvas = (w, h) => {
    const c = document.createElement('canvas');
    c.width = Math.max(1, w | 0);
    c.height = Math.max(1, h | 0);
    const g = c.getContext('2d');
    g.imageSmoothingEnabled = false;
    return [c, g];
  };

  // Буфер пікселів — швидке малювання по одному пікселю
  U.pixbuf = (w, h) => {
    const data = new Uint8ClampedArray(w * h * 4);
    return {
      w, h, data,
      set(x, y, col, a = 255) {
        x |= 0; y |= 0;
        if (x < 0 || y < 0 || x >= w || y >= h || !col) return;
        const c = U.hex2rgb(col);
        const i = (y * w + x) * 4;
        data[i] = c[0]; data[i + 1] = c[1]; data[i + 2] = c[2]; data[i + 3] = a;
      },
      toCanvas() {
        const [c, g] = U.canvas(w, h);
        g.putImageData(new ImageData(data, w, h), 0, 0);
        return c;
      }
    };
  };

  /* ---------------- Ввід: одна кнопка ---------------- */
  const input = (G.input = { down: false, pressed: false, released: false, downT: 0 });
  function press() {
    if (input.down) return;
    input.down = true;
    input.pressed = true;
    input.downT = performance.now();
    G.audio.init();
  }
  function release() {
    if (!input.down) return;
    input.down = false;
    input.released = true;
  }
  G.bindInput = (el) => {
    el.addEventListener('pointerdown', (e) => {
      if (e.button !== undefined && e.button > 0) return;
      e.preventDefault();
      press();
    });
    window.addEventListener('pointerup', release);
    window.addEventListener('pointercancel', release);
    window.addEventListener('blur', release);
    window.addEventListener('keydown', (e) => {
      if (e.code !== 'Space' && e.code !== 'Enter' && e.code !== 'ArrowDown') return;
      if (G.ui && G.ui.blocking()) return;
      e.preventDefault();
      if (e.repeat) return;
      press();
    });
    window.addEventListener('keyup', (e) => {
      if (e.code === 'Space' || e.code === 'Enter' || e.code === 'ArrowDown') release();
    });
  };
  input.endFrame = () => {
    input.pressed = false;
    input.released = false;
  };
  input.reset = () => {
    input.down = input.pressed = input.released = false;
  };

  /* ---------------- Звук (синтез 8-біт) ---------------- */
  const A = (G.audio = {
    ctx: null, master: null, sfx: null, mus: null, noiseBuf: null,
    init() {
      if (this.ctx) {
        if (this.ctx.state === 'suspended') this.ctx.resume();
        return;
      }
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return;
      try {
        this.ctx = new AC();
      } catch (e) {
        return;
      }
      const c = this.ctx;
      this.master = c.createGain();
      this.master.gain.value = 0.9;
      this.master.connect(c.destination);
      this.sfx = c.createGain();
      this.sfx.connect(this.master);
      this.mus = c.createGain();
      this.mus.connect(this.master);
      const len = c.sampleRate;
      this.noiseBuf = c.createBuffer(1, len, c.sampleRate);
      const d = this.noiseBuf.getChannelData(0);
      for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
      this.applySettings();
      G.music.kick();
    },
    applySettings() {
      if (!this.ctx) return;
      const s = G.save && G.save.data ? G.save.data.settings : { sfx: true, music: true };
      this.sfx.gain.value = s.sfx ? 0.5 * (s.sfxVol == null ? 0.8 : s.sfxVol) : 0;
      this.mus.gain.value = s.music ? 0.25 * (s.musicVol == null ? 0.8 : s.musicVol) : 0;
    },
    tone(f, dur, o = {}) {
      const c = this.ctx;
      if (!c) return;
      const t0 = c.currentTime + (o.delay || 0);
      const osc = c.createOscillator();
      const g = c.createGain();
      osc.type = o.type || 'square';
      osc.frequency.setValueAtTime(f, t0);
      if (o.to) osc.frequency.exponentialRampToValueAtTime(Math.max(20, o.to), t0 + dur);
      const v = o.vol == null ? 0.25 : o.vol;
      g.gain.setValueAtTime(0.0001, t0);
      g.gain.exponentialRampToValueAtTime(v, t0 + (o.attack || 0.005));
      g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
      osc.connect(g);
      g.connect(o.bus || this.sfx);
      osc.start(t0);
      osc.stop(t0 + dur + 0.02);
    },
    noise(dur, o = {}) {
      const c = this.ctx;
      if (!c) return;
      const t0 = c.currentTime + (o.delay || 0);
      const src = c.createBufferSource();
      src.buffer = this.noiseBuf;
      const f = c.createBiquadFilter();
      f.type = o.ftype || 'lowpass';
      f.frequency.setValueAtTime(o.f0 || 3000, t0);
      if (o.f1) f.frequency.exponentialRampToValueAtTime(o.f1, t0 + dur);
      f.Q.value = o.q || 0.8;
      const g = c.createGain();
      const v = o.vol == null ? 0.3 : o.vol;
      g.gain.setValueAtTime(0.0001, t0);
      g.gain.exponentialRampToValueAtTime(v, t0 + (o.attack || 0.01));
      g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
      src.connect(f);
      f.connect(g);
      g.connect(o.bus || this.sfx);
      src.start(t0, Math.random() * 0.5);
      src.stop(t0 + dur + 0.05);
    },
    // Фоновий шум погоди: дощ і вітер (неперервні петлі з плавною гучністю)
    amb(kind, level) {
      const c = this.ctx;
      if (!c) return;
      this.loops = this.loops || {};
      let L = this.loops[kind];
      if (!L) {
        const src = c.createBufferSource();
        src.buffer = this.noiseBuf;
        src.loop = true;
        const f = c.createBiquadFilter();
        f.type = kind === 'rain' ? 'highpass' : 'bandpass';
        f.frequency.value = kind === 'rain' ? 1800 : 350;
        f.Q.value = kind === 'rain' ? 0.5 : 0.7;
        const g = c.createGain();
        g.gain.value = 0;
        src.connect(f); f.connect(g); g.connect(this.sfx);
        src.start();
        L = this.loops[kind] = { g, f, v: 0 };
      }
      const v = U.clamp(level, 0, 1) * (kind === 'rain' ? 0.22 : 0.18);
      if (Math.abs(v - L.v) > 0.005) { L.v = v; L.g.gain.setTargetAtTime(v, c.currentTime, 0.6); }
      if (kind === 'wind') L.f.frequency.setTargetAtTime(250 + Math.sin(c.currentTime * 0.7) * 120 + level * 150, c.currentTime, 0.5);
    },
    play(name) {
      if (!this.ctx) return;
      const n = (m) => 440 * Math.pow(2, (m - 69) / 12);
      switch (name) {
        case 'click': this.tone(880, 0.05, { vol: 0.12 }); this.tone(1320, 0.04, { vol: 0.08, delay: 0.03 }); break;
        case 'swish': this.noise(0.28, { f0: 600, f1: 4000, ftype: 'bandpass', q: 2, vol: 0.25 }); break;
        case 'splash': this.noise(0.35, { f0: 2500, f1: 300, vol: 0.35 }); this.tone(220, 0.12, { type: 'sine', to: 90, vol: 0.15 }); break;
        case 'splashBig': this.noise(0.6, { f0: 3000, f1: 200, vol: 0.45 }); this.tone(160, 0.25, { type: 'sine', to: 60, vol: 0.25 }); break;
        case 'plop': this.tone(500, 0.08, { type: 'sine', to: 900, vol: 0.18 }); break;
        case 'nibble': this.tone(1400, 0.03, { vol: 0.07 }); break;
        case 'bite': this.tone(n(76), 0.08, { vol: 0.2 }); this.tone(n(83), 0.12, { vol: 0.2, delay: 0.08 }); break;
        case 'hook': this.tone(n(64), 0.06, { vol: 0.2 }); this.tone(n(71), 0.06, { vol: 0.2, delay: 0.05 }); this.tone(n(76), 0.12, { vol: 0.2, delay: 0.1 }); break;
        case 'reel': this.tone(1800 + Math.random() * 300, 0.02, { vol: 0.04, type: 'triangle' }); break;
        case 'warn': this.tone(1046, 0.07, { vol: 0.12, type: 'sawtooth' }); break;
        case 'snap': this.noise(0.15, { f0: 6000, ftype: 'highpass', vol: 0.4 }); this.tone(600, 0.4, { type: 'sawtooth', to: 80, vol: 0.18 }); break;
        case 'lose': [67, 63, 60, 55].forEach((m, i) => this.tone(n(m), 0.16, { vol: 0.15, delay: i * 0.12, type: 'triangle' })); break;
        case 'catch': [60, 64, 67, 72, 76, 79, 84].forEach((m, i) => this.tone(n(m), 0.14, { vol: 0.16, delay: i * 0.07 })); break;
        case 'coin': this.tone(n(83), 0.07, { vol: 0.14 }); this.tone(n(88), 0.18, { vol: 0.14, delay: 0.07 }); break;
        case 'heart': [72, 76, 79].forEach((m, i) => this.tone(n(m), 0.2, { vol: 0.12, delay: i * 0.09, type: 'triangle' })); break;
        case 'level': [60, 64, 67, 72, 67, 72, 76, 84].forEach((m, i) => this.tone(n(m), 0.13, { vol: 0.15, delay: i * 0.08 })); break;
        case 'ach': [79, 84, 88, 91].forEach((m, i) => this.tone(n(m), 0.12, { vol: 0.12, delay: i * 0.06, type: 'triangle' })); break;
        case 'boss': this.tone(55, 1.2, { type: 'sawtooth', vol: 0.2, to: 40 }); this.noise(1.0, { f0: 200, vol: 0.2 }); break;
        case 'jump': this.noise(0.25, { f0: 4000, f1: 800, vol: 0.25 }); break;
        case 'buy': [72, 79, 84].forEach((m, i) => this.tone(n(m), 0.1, { vol: 0.14, delay: i * 0.06 })); break;
        case 'deny': this.tone(180, 0.18, { type: 'sawtooth', vol: 0.12 }); break;
        case 'frenzy': [60, 62, 64, 67, 69, 72].forEach((m, i) => this.tone(n(m + 12), 0.08, { vol: 0.12, delay: i * 0.05 })); break;
        case 'magic': [84, 88, 91, 96, 91, 96, 100].forEach((m, i) => this.tone(n(m), 0.2, { vol: 0.09, delay: i * 0.09, type: 'triangle' })); break;
        case 'pop': this.tone(300, 0.06, { type: 'square', to: 900, vol: 0.12 }); break;
        case 'thunder': this.noise(2.2, { f0: 400, f1: 60, vol: 0.55, attack: 0.05 }); this.tone(45, 1.6, { type: 'sawtooth', vol: 0.12, to: 30 }); break;
        case 'tick': this.tone(1600, 0.025, { vol: 0.08, type: 'square' }); break;
        case 'caseOpen': this.noise(0.4, { f0: 800, f1: 3000, ftype: 'bandpass', q: 3, vol: 0.2 }); [60, 67, 72].forEach((m, i) => this.tone(n(m), 0.12, { vol: 0.12, delay: 0.1 + i * 0.07 })); break;
        case 'reveal': [72, 76, 79, 84, 88].forEach((m, i) => this.tone(n(m), 0.18, { vol: 0.14, delay: i * 0.06, type: 'triangle' })); break;
        case 'legend': [72, 76, 79, 84, 79, 84, 88, 91, 96].forEach((m, i) => this.tone(n(m), 0.22, { vol: 0.13, delay: i * 0.08 })); break;
        case 'count': this.tone(660, 0.12, { vol: 0.15 }); break;
        case 'go': this.tone(990, 0.35, { vol: 0.18 }); this.tone(1320, 0.35, { vol: 0.1, delay: 0.05 }); break;
      }
    }
  });

  /* ---------------- Музика: простий секвенсор ---------------- */
  const SCALES = { major: [0, 2, 4, 5, 7, 9, 11], minor: [0, 2, 3, 5, 7, 8, 10], penta: [0, 2, 4, 7, 9], mpenta: [0, 3, 5, 7, 10] };
  function makeSong(seed, root, scale, bpm, prog, opt = {}) {
    const r = U.rng(seed);
    const sc = SCALES[scale];
    const steps = 16 * prog.length; // 16 шістнадцятих на такт
    const lead = new Array(steps).fill(null);
    const bass = new Array(steps).fill(null);
    const hat = new Array(steps).fill(0);
    let cur = 2;
    for (let bar = 0; bar < prog.length; bar++) {
      const chordDeg = prog[bar];
      for (let s = 0; s < 16; s++) {
        const i = bar * 16 + s;
        if (s % 2 === 0) hat[i] = s % 4 === 0 ? 0.6 : 0.3;
        if (s === 0 || s === 8) bass[i] = [root - 24 + sc[chordDeg % sc.length] + (chordDeg >= sc.length ? 12 : 0), 6];
        if (s === 12 && r() < 0.6) bass[i] = [root - 12 + sc[chordDeg % sc.length], 3];
        const strong = s % 4 === 0;
        if (s % 2 === 1 && r() < (opt.busy || 0.25)) continue;
        if (r() < (strong ? 0.85 : 0.45)) {
          if (strong) cur = chordDeg + [0, 2, 4][Math.floor(r() * 3)];
          else cur += [-1, 1, 1, -1, 2, -2][Math.floor(r() * 6)];
          cur = U.clamp(cur, 0, sc.length * 2);
          const oct = Math.floor(cur / sc.length);
          lead[i] = [root + sc[cur % sc.length] + oct * 12, strong ? 3 : 2];
        }
      }
    }
    return { bpm, steps, lead, bass, hat, wave: opt.wave || 'square', bassWave: opt.bassWave || 'triangle' };
  }
  function songFromNotes(bpm, notes, bassNotes, opt = {}) {
    let steps = 0;
    for (const [, len] of notes) steps += len;
    const lead = new Array(steps).fill(null);
    const bass = new Array(steps).fill(null);
    const hat = new Array(steps).fill(0);
    let p = 0;
    for (const [m, len] of notes) {
      if (m) lead[p] = [m, len];
      p += len;
    }
    p = 0;
    for (const [m, len] of bassNotes) {
      if (p >= steps) break;
      if (m) bass[p] = [m, len];
      p += len;
    }
    for (let i = 0; i < steps; i += 6) hat[i] = 0.3;
    return { bpm, steps, lead, bass, hat, wave: opt.wave || 'square', bassWave: 'triangle', loop: opt.loop !== false };
  }
  const M = (G.music = {
    songs: {
      river: makeSong(11, 72, 'major', 112, [0, 4, 5, 3, 0, 4, 3, 4]),
      lake: makeSong(23, 69, 'penta', 92, [0, 3, 1, 4, 0, 3, 4, 4], { busy: 0.5, wave: 'triangle' }),
      pond: makeSong(37, 69, 'minor', 84, [0, 5, 3, 4, 0, 5, 6, 4], { busy: 0.55, wave: 'triangle' }),
      winter: makeSong(41, 76, 'major', 100, [0, 3, 4, 0, 5, 3, 4, 4], { wave: 'triangle' }),
      sea: makeSong(53, 74, 'major', 124, [0, 0, 4, 4, 3, 3, 4, 0]),
      lagoon: makeSong(67, 74, 'major', 104, [0, 3, 4, 0, 5, 3, 4, 4], { busy: 0.45, wave: 'triangle' })
    },
    cur: null, next: null, step: 0, nextT: 0, timer: null,
    play(id, then) {
      if (this.cur === id && !then) return;
      this.cur = id;
      this.next = then || null;
      this.step = 0;
      this.kick();
    },
    kick() {
      if (!A.ctx || !this.cur) return;
      this.nextT = A.ctx.currentTime + 0.08;
      if (!this.timer) this.timer = setInterval(() => this.tick(), 30);
    },
    tick() {
      const c = A.ctx;
      if (!c || !this.cur) return;
      if (this.nextT < c.currentTime - 0.5) this.nextT = c.currentTime + 0.05;
      let song = this.songs[this.cur];
      let guard = 0;
      while (this.nextT < c.currentTime + 0.15 && guard++ < 32) {
        const sixteenth = 60 / song.bpm / 4;
        const i = this.step;
        const ln = song.lead[i];
        if (ln) A.tone(440 * Math.pow(2, (ln[0] - 69) / 12), Math.max(0.08, sixteenth * ln[1] * 0.9), { type: song.wave, vol: 0.16, bus: A.mus, delay: this.nextT - c.currentTime });
        const bn = song.bass[i];
        if (bn) A.tone(440 * Math.pow(2, (bn[0] - 69) / 12), sixteenth * bn[1] * 0.95, { type: song.bassWave, vol: 0.22, bus: A.mus, delay: this.nextT - c.currentTime });
        if (song.hat[i]) A.noise(0.04, { f0: 7000, ftype: 'highpass', vol: 0.05 * song.hat[i], bus: A.mus, delay: this.nextT - c.currentTime });
        this.nextT += sixteenth;
        this.step++;
        if (this.step >= song.steps) {
          this.step = 0;
          if (song.loop === false && this.next) {
            this.cur = this.next;
            this.next = null;
            song = this.songs[this.cur];
          }
        }
      }
    }
  });

  /* ---------------- Збереження (підписане, див. security.js) ---------------- */
  const KEY = 'ustym-fishing-save-v2';
  const OLD_KEY = 'ustym-fishing-save-v1';
  G.save = {
    data: null,
    tampered: false,
    defaults() {
      return {
        v: 2, coins: 50, xp: 0, level: 1,
        rods: ['bamboo'], rod: 'bamboo',
        baits: ['worm'], bait: 'worm',
        upgrades: { line: 0, reel: 0, luck: 0 },
        locs: ['river'], loc: 'river', visited: ['river'],
        album: {}, ach: {},
        stats: { caught: 0, released: 0, sold: 0, bosses: 0, bottles: 0, trash: 0, maxW: 0, frenzyBest: 0, golden: 0, junk: 0, night: 0, storm: 0, bestStreak: 0, casesOpened: 0, contracts: 0, bullseye: 0, minis: 0, netBest: 0, wormsBest: 0 },
        tut: { cast: 0, bite: 0, fight: 0 },
        settings: { music: true, sfx: true, musicVol: 0.8, sfxVol: 0.8, quality: 'auto', shake: true, hints: true, difficulty: 'normal', dayLen: 360, weather: 'auto', autoSell: false, trajectory: true, vibrate: true },
        heroName: '',
        mini: { cast: { best: 0, last: [] }, net: { best: 0, last: [] }, worms: { best: 0, last: [] } },
        noteIdx: 0, clock: 0.32,
        cos: { owned: { hat: ['none'], shirt: ['grey'], bobber: ['classic'] }, equip: { hat: 'none', shirt: 'grey', bobber: 'classic' } },
        cases: { wood: 1, silver: 0, gold: 0 },
        boosts: { luck: 0, coins: 0, reel: 0, bite: 0 },
        contracts: [],
        mp: { played: 0, wins: 0 },
        nick: ''
      };
    },
    load() {
      let raw = null;
      try { raw = localStorage.getItem(KEY) || localStorage.getItem(OLD_KEY); } catch (e) { raw = null; }
      const r = G.sec.unpack(raw);
      let d = G.sec.sanitize(r.data, this.defaults());
      if (r.tampered) { d = G.sec.penalize(d); this.tampered = true; }
      this.data = d;
      this.write();
      return d;
    },
    write() {
      try { localStorage.setItem(KEY, G.sec.pack(this.data)); } catch (e) { /* приватний режим — гра працює без збереження */ }
    },
    reset() {
      this.data = this.defaults();
      try { localStorage.removeItem(OLD_KEY); } catch (e) { /* ок */ }
      this.write();
    }
  };
})();

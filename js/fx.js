/* Ефекти: бризки, кола на воді, бульбашки, конфеті, іскри, сердечка, тексти, трясіння */
(function () {
  'use strict';
  const G = window.G, U = G.U;
  const fx = (G.fx = { parts: [], ripples: [], texts: [], banners: [], shakeT: 0, shakeA: 0, flash: 0 });
  const CONF = ['#ff5d8f', '#ffd23f', '#3ab0ff', '#63d471', '#b07aff', '#ff9a3a', '#ffffff'];

  fx.clear = () => { fx.parts.length = 0; fx.ripples.length = 0; fx.texts.length = 0; fx.banners.length = 0; };
  fx.add = (p) => { if (fx.parts.length < (fx.maxParts || 600)) fx.parts.push(p); };

  fx.splash = (x, y, n = 10, col) => {
    for (let i = 0; i < n; i++) fx.add({ x: x + U.rand(-2, 2), y, vx: U.rand(-28, 28), vy: U.rand(-60, -20), g: 160, life: U.rand(0.4, 0.8), c: col || (U.chance(0.5) ? '#ffffff' : '#bfe8f7'), k: 'drop' });
    fx.ripple(x, y);
  };
  fx.ripple = (x, y, s = 1) => { if (fx.ripples.length < 40) fx.ripples.push({ x, y, r: 1, life: 0.9 * s, max: 0.9 * s }); };
  fx.bubble = (x, y) => fx.add({ x, y, vx: 0, vy: U.rand(-14, -8), g: 0, life: U.rand(0.8, 2), c: '#d8f4ff', k: 'bubble', ph: U.rand(0, 6) });
  fx.confetti = (x, y, n = 40, spread = 1) => {
    for (let i = 0; i < n; i++) fx.add({ x, y, vx: U.rand(-70, 70) * spread, vy: U.rand(-110, -30), g: 90, drag: 0.98, life: U.rand(1.2, 2.4), c: U.pick(CONF), k: 'conf', ph: U.rand(0, 6) });
  };
  fx.confettiRain = (n = 80) => { for (let i = 0; i < n; i++) fx.add({ x: U.rand(0, G.W), y: U.rand(-40, -2), vx: U.rand(-10, 10), vy: U.rand(10, 40), g: 30, drag: 0.99, life: U.rand(2.5, 4.5), c: U.pick(CONF), k: 'conf', ph: U.rand(0, 6) }); };
  fx.sparkle = (x, y, c = '#fff6c8') => fx.add({ x, y, vx: 0, vy: -4, g: 0, life: U.rand(0.3, 0.7), c, k: 'spark' });
  fx.hearts = (x, y, n = 6) => { for (let i = 0; i < n; i++) fx.add({ x: x + U.rand(-6, 6), y: y + U.rand(-4, 4), vx: U.rand(-6, 6), vy: U.rand(-26, -14), g: 0, life: U.rand(1, 1.6), c: '#ff5d8f', k: 'heart' }); };
  fx.firework = (x, y) => {
    const c = U.pick(CONF);
    for (let i = 0; i < 36; i++) { const a = (i / 36) * Math.PI * 2, s = U.rand(40, 70); fx.add({ x, y, vx: Math.cos(a) * s, vy: Math.sin(a) * s, g: 40, drag: 0.96, life: U.rand(0.8, 1.4), c, k: 'spark2' }); }
    G.audio.play('pop');
  };
  // чорнильна хмара восьминога чи кальмара: темні клуби, що повільно розпливаються
  fx.ink = (x, y, n = 16) => { for (let i = 0; i < n; i++) fx.add({ x: x + U.rand(-3, 3), y: y + U.rand(-2, 2), vx: U.rand(-16, 16), vy: U.rand(-10, 8), g: 0, drag: 0.93, life: U.rand(1.2, 2.2), max: 2.2, c: U.pick(['#1a1424', '#24182e', '#120e18']), k: 'ink' }); };
  fx.puff = (x, y) => fx.add({ x, y, vx: U.rand(4, 8), vy: U.rand(-6, -3), g: 0, life: 1.1, c: '#ffffff', k: 'puff' });

  // Плаваючий текст (у координатах гри, малюється у високій роздільності)
  fx.text = (str, x, y, o = {}) => fx.texts.push({ str, x, y, vy: o.vy == null ? -14 : o.vy, life: o.life || 1.3, max: o.life || 1.3, c: o.c || '#ffffff', size: o.size || 7, pop: 0 });
  // Великий напис по центру
  fx.banner = (str, o = {}) => { fx.banners.length = 0; fx.banners.push({ str, sub: o.sub || '', life: o.life || 1.8, max: o.life || 1.8, c: o.c || '#ffd23f' }); };
  fx.shake = (a, t) => {
    if (G.save && G.save.data && G.save.data.settings.shake === false) return; fx.shakeA = Math.max(fx.shakeA, a); fx.shakeT = Math.max(fx.shakeT, t); };

  fx.update = (dt) => {
    for (let i = fx.parts.length - 1; i >= 0; i--) {
      const p = fx.parts[i];
      p.life -= dt;
      if (p.life <= 0) { fx.parts.splice(i, 1); continue; }
      p.vy += (p.g || 0) * dt;
      if (p.drag) { p.vx *= p.drag; p.vy *= p.drag; }
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      if (p.k === 'bubble') { p.x += Math.sin((p.ph += dt * 5)) * 0.15; const sc = G.game.sc; if (sc && p.y < sc.L.waterY + 1) p.life = 0; }
      if (p.k === 'drop') { const sc = G.game.sc; if (sc && p.vy > 0 && p.y > sc.L.waterY && p.x > sc.L.fishMinX - 10) p.life = 0; }
    }
    for (let i = fx.ripples.length - 1; i >= 0; i--) { const r = fx.ripples[i]; r.life -= dt; r.r += dt * 14; if (r.life <= 0) fx.ripples.splice(i, 1); }
    for (let i = fx.texts.length - 1; i >= 0; i--) { const t = fx.texts[i]; t.life -= dt; t.pop += dt; t.y += t.vy * dt; t.vy *= 0.96; if (t.life <= 0) fx.texts.splice(i, 1); }
    for (let i = fx.banners.length - 1; i >= 0; i--) { const b = fx.banners[i]; b.life -= dt; if (b.life <= 0) fx.banners.splice(i, 1); }
    if (fx.shakeT > 0) { fx.shakeT -= dt; if (fx.shakeT <= 0) fx.shakeA = 0; }
    if (fx.flash > 0) fx.flash = Math.max(0, fx.flash - dt * 2.5);
  };
  fx.offset = () => (fx.shakeT > 0 ? [Math.round(U.rand(-fx.shakeA, fx.shakeA)), Math.round(U.rand(-fx.shakeA, fx.shakeA))] : [0, 0]);

  fx.drawRipples = (g) => {
    for (const r of fx.ripples) {
      const a = r.life / r.max;
      g.fillStyle = U.rgba('#ffffff', 0.7 * a);
      const w = Math.round(r.r);
      g.fillRect(Math.round(r.x - w - 1), Math.round(r.y), 2, 1);
      g.fillRect(Math.round(r.x + w), Math.round(r.y), 2, 1);
    }
  };
  fx.drawParts = (g) => {
    for (const p of fx.parts) {
      const x = Math.round(p.x), y = Math.round(p.y);
      switch (p.k) {
        case 'conf': {
          const f = Math.sin((p.ph += 0.2)) > 0;
          g.fillStyle = p.c;
          g.fillRect(x, y, f ? 2 : 1, f ? 1 : 2);
          break;
        }
        case 'spark': {
          g.fillStyle = p.c;
          g.fillRect(x, y, 1, 1);
          if (p.life > 0.25) { g.fillRect(x - 1, y, 1, 1); g.fillRect(x + 1, y, 1, 1); g.fillRect(x, y - 1, 1, 1); g.fillRect(x, y + 1, 1, 1); }
          break;
        }
        case 'spark2': g.fillStyle = p.c; g.fillRect(x, y, 1, 1); if (p.life > 0.6) g.fillRect(x + 1, y, 1, 1); break;
        case 'heart':
          g.fillStyle = p.c;
          g.fillRect(x - 1, y, 1, 1); g.fillRect(x + 1, y, 1, 1); g.fillRect(x - 1, y + 1, 3, 1); g.fillRect(x, y + 2, 1, 1);
          break;
        case 'bubble': g.fillStyle = U.rgba(p.c, 0.8); g.fillRect(x, y, 1, 1); break;
        case 'ink': { const r = Math.min(4, 1 + Math.round((p.max - p.life) * 2.2)); g.fillStyle = U.rgba(p.c, Math.min(0.6, p.life * 0.45)); g.fillRect(x - (r >> 1), y - (r >> 1), r, r); break; }
        case 'puff': g.fillStyle = U.rgba(p.c, Math.min(0.7, p.life)); g.fillRect(x, y, 2, 2); g.fillRect(x + 1, y - 1, 2, 2); break;
        default: g.fillStyle = p.c; g.fillRect(x, y, 1, 1);
      }
    }
  };
})();

/*
 * Нові мешканці вод: процедурний піксель-арт черепах, крокодилів, восьминогів, кальмарів,
 * крабів, омарів і риби-місяць. Кожен художник малює власні кадри анімації:
 * черепаха гребе ластами, крокодил перебирає лапами, восьминіг хвилює щупальцями.
 * Голова завжди праворуч (як у риб у sprites.js), дзеркалить рушій.
 */
(function () {
  'use strict';
  const G = window.G, U = G.U, S = G.sprites;
  const TAU = Math.PI * 2;

  // буфер пікселів з обведенням у кінці
  function mk(cw, ch) {
    cw = Math.max(4, Math.round(cw)); ch = Math.max(4, Math.round(ch));
    const buf = new Array(cw * ch).fill(null);
    const set = (x, y, c) => { x = Math.round(x); y = Math.round(y); if (c && x >= 0 && y >= 0 && x < cw && y < ch) buf[y * cw + x] = c; };
    const get = (x, y) => { x = Math.round(x); y = Math.round(y); return x >= 0 && y >= 0 && x < cw && y < ch ? buf[y * cw + x] : null; };
    return { buf, cw, ch, set, get, done: (outline) => S.finish(buf, cw, ch, outline) };
  }
  // товста лінія, що звужується (ласти, лапи, щупальця); top — світліший край зверху
  function stroke(B, pts, w0, w1, col, top, under) {
    let total = 0;
    for (let i = 1; i < pts.length; i++) total += Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]);
    let acc = 0;
    for (let i = 1; i < pts.length; i++) {
      const [ax, ay] = pts[i - 1], [bx, by] = pts[i];
      const d = Math.hypot(bx - ax, by - ay), n = Math.max(1, Math.ceil(d * 1.5));
      for (let k = 0; k <= n; k++) {
        const x = ax + ((bx - ax) * k) / n, y = ay + ((by - ay) * k) / n;
        const r = U.lerp(w0, w1, (acc + (d * k) / n) / (total || 1)) / 2;
        for (let yy = -Math.ceil(r); yy <= Math.ceil(r); yy++) for (let xx = -Math.ceil(r); xx <= Math.ceil(r); xx++) {
          if (xx * xx + yy * yy > r * r + 0.35) continue;
          B.set(x + xx, y + yy, yy <= -r + 0.8 && top ? top : yy >= r - 0.8 && under ? under : col);
        }
      }
      acc += d;
    }
  }
  const ellipse = (B, cx, cy, rx, ry, fn) => {
    for (let y = Math.floor(cy - ry); y <= Math.ceil(cy + ry); y++) for (let x = Math.floor(cx - rx); x <= Math.ceil(cx + rx); x++) {
      const dx = (x - cx) / rx, dy = (y - cy) / ry, d = dx * dx + dy * dy;
      if (d <= 1.04) { const c = fn(dx, dy, d, x, y); if (c) B.set(x, y, c); }
    }
  };

  /* ================= ЧЕРЕПАХИ ================= *
   * sub: sea — морська (ласти), pond — болотна (лапки), snap — каймановa/грифова (гребені на панцирі),
   *      soft — м'якотіла (пласка, з «хоботком»), mata — матамата (горбкувата, з бахромою)
   */
  function paintTurtle(sp, L, fr) {
    const sh = sp.shape, sub = sh.sub || 'sea';
    L = Math.max(10, L);
    const ph = (fr / S.FRAMES) * TAU;
    const flat = sub === 'soft' || sub === 'mata';
    const SL = Math.round(L * (sub === 'sea' ? 0.6 : 0.58));
    const SH = Math.max(3, Math.round(SL * (flat ? 0.22 : sub === 'snap' ? 0.34 : sub === 'pond' ? 0.36 : 0.33)));
    const tailL = Math.max(1, Math.round(L * (sub === 'snap' ? 0.14 : 0.07)));
    const fl = sub === 'sea' ? Math.max(3, Math.round(SL * 0.55)) : Math.max(2, Math.round(SL * 0.2));
    const up = SH + 3 + (sub === 'snap' ? 2 : 0), down = Math.round(SH * 0.3) + Math.round(fl * 0.85) + 3;
    const ext = sub === 'soft' || sub === 'mata' ? 3 : 1;
    const B = mk(L + 5 + ext, up + down + 2);
    const x0 = 2 + tailL, cy = 1 + up, xEnd = x0 + SL;
    const shell = sh.shell, shell2 = sh.shell2 || U.shade(shell, -0.3), skin = sh.skin, belly = sh.belly || '#e8d8a8';
    const topAt = (u) => cy - SH * Math.pow(Math.max(0, Math.sin(Math.PI * (0.03 + 0.94 * u))), flat ? 0.4 : 0.55) * (1.06 - 0.12 * u);
    const botAt = (u) => cy + Math.max(1, Math.round(SH * 0.24 * Math.pow(Math.max(0, Math.sin(Math.PI * u)), 0.5)));
    const farSkin = U.shade(skin, -0.25);

    // ласти й лапи: дальні (темніші) — під панциром, ближні — поверх
    const limb = (bx, by, ang, len, w, col, claws) => {
      const pts = [[bx, by]];
      const bendA = sub === 'sea' ? 0.35 : 0;
      pts.push([bx + Math.cos(ang) * len * 0.5, by + Math.sin(ang) * len * 0.5]);
      pts.push([bx + Math.cos(ang + bendA) * len, by + Math.sin(ang + bendA) * len]);
      stroke(B, pts, w, sub === 'sea' ? 1.2 : w * 0.8, col, U.shade(col, 0.18), U.shade(col, -0.15));
      if (claws) { const tx = pts[2][0], ty = pts[2][1]; B.set(tx + 1, ty + 1, '#e8e0c8'); B.set(tx - 1, ty + 1, '#e8e0c8'); }
      if (sub === 'sea' && len > 6) { const k = 0.7; B.set(bx + Math.cos(ang) * len * k, by + Math.sin(ang) * len * k - 1, U.shade(col, 0.3)); }
    };
    const fw = Math.max(2, SH * (sub === 'sea' ? 0.55 : 0.45));
    if (sub === 'sea') {
      limb(x0 + SL * 0.7, cy + 1, 2.25 + 0.6 * Math.sin(ph + Math.PI), fl * 0.9, fw, farSkin);
      limb(x0 + SL * 0.14, cy, 2.9 + 0.25 * Math.sin(ph), fl * 0.42, fw * 0.8, farSkin);
    } else {
      limb(x0 + SL * 0.66, cy + 1, Math.PI / 2 + 0.55 * Math.sin(ph + Math.PI), fl, fw, farSkin, true);
      limb(x0 + SL * 0.24, cy + 1, Math.PI / 2 + 0.55 * Math.sin(ph), fl, fw, farSkin, true);
    }
    // хвіст
    for (let i = 0; i < tailL; i++) {
      const k = i / tailL, hh = Math.max(0.5, (SH * 0.22) * k + 0.4);
      for (let y = Math.round(cy - 1 - hh); y <= Math.round(cy - 1 + hh * 0.6); y++) B.set(2 + i, y, i % 2 ? skin : U.shade(skin, -0.1));
      if (sub === 'snap' && i % 2 === 0) B.set(2 + i, Math.round(cy - 2 - hh), shell2);
    }
    // шия й голова
    const hr = Math.max(1.5, SH * (sub === 'snap' ? 0.55 : sub === 'sea' ? 0.42 : sub === 'mata' ? 0.45 : 0.36));
    const neckOut = sub === 'soft' || sub === 'mata' ? 0.18 : 0.1;
    const hx = Math.min(B.cw - 3 - (sub === 'soft' || sub === 'mata' ? 2 : 0) - hr, xEnd + L * neckOut + hr * 0.6), hy = cy - SH * (sub === 'sea' ? 0.32 : 0.24);
    stroke(B, [[xEnd - 2, cy - SH * 0.25], [U.lerp(xEnd, hx, 0.6), hy + 0.5], [hx, hy]], hr * 1.5, hr * 1.35, skin, U.shade(skin, 0.15), U.shade(skin, -0.12));
    const spots = sh.skinSpots;
    ellipse(B, hx, hy, hr * (sub === 'mata' ? 1.6 : 1.3), hr * (sub === 'mata' ? 0.7 : 1), (dx, dy, d, x, y) => {
      let c = dy < -0.4 ? U.shade(skin, 0.14) : dy > 0.5 ? U.shade(skin, -0.12) : skin;
      if (spots && U.hash(x, y, 77) < 0.28 && d < 0.8) c = spots;
      if (sub === 'sea' && d < 0.85 && ((x + y) % 3 === 0)) c = U.shade(c, -0.18); // лусочки на голові
      return c;
    });
    // дзьоб, око, особливості голови
    const nx = Math.round(hx + hr * (sub === 'mata' ? 1.6 : 1.3));
    if (sub === 'sea' || sub === 'snap') { B.set(nx, Math.round(hy + 1), U.shade(skin, -0.45)); B.set(nx, Math.round(hy), U.shade(skin, -0.3)); if (sub === 'snap') { B.set(nx + 1, Math.round(hy + 1), U.shade(skin, -0.5)); B.set(nx, Math.round(hy + 2), U.shade(skin, -0.5)); } }
    if (sub === 'soft' || sub === 'mata') { for (let k = 1; k <= 2; k++) B.set(nx + k, Math.round(hy - (sub === 'mata' ? 0 : 0)), U.shade(skin, 0.05)); }
    if (sub === 'mata') for (let k = -1; k <= 2; k++) B.set(Math.round(hx + k * 2), Math.round(hy + hr * 0.7 + 1), U.shade(skin, 0.25)); // бахрома
    const ex = Math.round(hx + hr * 0.45), ey = Math.round(hy - hr * 0.25);
    B.set(ex, ey, sh.eye || '#121212');
    if (hr >= 2.5) { B.set(ex - 1, ey, U.shade(skin, 0.45)); B.set(ex, ey - 1, U.shade(skin, -0.2)); }
    if (sh.headStripe) for (let k = -2; k <= 2; k++) B.set(Math.round(hx + k), Math.round(hy + hr * 0.35), sh.headStripe);

    // пластрон (черево)
    for (let i = 0; i < SL; i++) {
      const u = (i + 0.5) / SL, b = botAt(u);
      for (let y = cy; y <= b; y++) B.set(x0 + i, y, (i % 5 === 0 && y > cy) ? U.shade(belly, -0.18) : belly);
    }
    // панцир
    for (let i = 0; i < SL; i++) {
      const u = (i + 0.5) / SL, top = Math.round(topAt(u)), x = x0 + i;
      for (let y = top; y <= cy; y++) {
        const v = (y - top) / Math.max(1, cy - top);
        let c = shell;
        if (sub === 'sea' || sub === 'snap' || sub === 'pond') {
          // щитки: вертикальні шви та поздовжній шов посередині купола
          const seams = [0.2, 0.4, 0.6, 0.8];
          if (v < 0.78 && seams.some((s) => Math.abs(u - s) < 0.45 / SL)) c = shell2;
          if (Math.abs(v - 0.45) < 0.5 / Math.max(2, cy - top) && u > 0.08 && u < 0.92) c = shell2;
        }
        if (sh.streaks && v < 0.78 && U.hash(x >> 1, y, 21) < 0.35 && ((x + y * 2) % 5 < 2)) c = sh.streaks; // «черепаховий» візерунок
        if (sh.dots && U.hash(x, y, 23) < 0.14 && v < 0.8) c = sh.dots;
        if (sub === 'mata' && U.hash(x >> 1, y >> 1, 25) < 0.35) c = U.shade(shell, 0.15);
        if (v > 0.82) c = (i & 1) ? U.shade(shell, 0.12) : shell2; // крайові щитки
        else if (v < 0.16) c = U.shade(c, 0.22); // відблиск на куполі
        else if (u < 0.3 && v > 0.55) c = U.shade(c, -0.12);
        B.set(x, y, c);
      }
      // гребені каймановой черепахи, горби матамати
      if (sub === 'snap' && i % 3 === 0 && u > 0.1 && u < 0.9) { B.set(x, top - 1, shell2); if (i % 6 === 0) B.set(x, top - 2, shell2); }
      if (sub === 'mata' && i % 4 === 1 && u > 0.1 && u < 0.9) B.set(x, top - 1, U.shade(shell, 0.1));
    }
    if (sub === 'soft') for (let i = -1; i <= SL; i++) B.set(x0 + i, cy, U.shade(shell, 0.2)); // м'який край
    // ближні ласти/лапи — поверх
    if (sub === 'sea') {
      limb(x0 + SL * 0.72, cy + 1, 2.25 + 0.6 * Math.sin(ph), fl, fw, skin);
      limb(x0 + SL * 0.12, cy + 1, 2.9 + 0.25 * Math.sin(ph + Math.PI), fl * 0.45, fw * 0.8, skin);
    } else {
      limb(x0 + SL * 0.72, cy + 1, Math.PI / 2 + 0.55 * Math.sin(ph), fl, fw, skin, true);
      limb(x0 + SL * 0.2, cy + 1, Math.PI / 2 + 0.55 * Math.sin(ph + Math.PI), fl, fw, skin, true);
    }
    if (spots && sub === 'sea') for (let k = 0; k < 6; k++) { const x = x0 + SL * 0.6 - k, y = cy + 2 + k; if (B.get(x, y) === skin && (k & 1)) B.set(x, y, spots); }
    crown(B, sp, xEnd - Math.round(SL * 0.5), Math.round(topAt(0.5)) - 1, L);
    return B.done(U.shade(shell, -0.62));
  }

  /* ================= КРОКОДИЛИ Й САЛАМАНДРА ================= *
   * sub: nile — нільський, gator — алігатор (широка морда), caiman — кайман, salt — гребенястий,
   *      gharial — гавіал (тонка морда з «горщиком»), salamander — велетенська саламандра
   */
  function paintCroc(sp, L, fr) {
    const sh = sp.shape, sub = sh.sub || 'nile';
    const sal = sub === 'salamander';
    L = Math.max(14, L);
    const ph = (fr / S.FRAMES) * TAU;
    const tailF = sal ? 0.32 : 0.45, headF = sub === 'gharial' ? 0.27 : sal ? 0.17 : sub === 'gator' ? 0.19 : 0.21;
    const bodyF = 1 - tailF - headF;
    const H = Math.max(3, Math.round(L * (sal ? 0.12 : 0.095)));
    const legL = Math.max(2, Math.round(H * (sal ? 0.75 : 0.9)));
    const up = Math.ceil(H * 0.55) + 4, down = Math.ceil(H * 0.55) + legL + 3;
    const B = mk(L + 4, up + down + 2);
    const cy = 1 + up, X = (s) => 2 + s * (L - 1);
    const back = sh.back, side = sh.side, belly = sh.belly, scute = sh.scute || U.shade(back, -0.25);
    const half = (s) => {
      if (s < tailF) return Math.max(0.5, (H / 2) * (0.18 + 0.82 * Math.pow(s / tailF, 0.85)));
      if (s < tailF + bodyF) { const k = (s - tailF) / bodyF; return (H / 2) * (1 + 0.14 * Math.sin(Math.PI * k)); }
      const k = (s - tailF - bodyF) / headF;
      if (sub === 'gharial') return (H / 2) * (k < 0.25 ? 1 - 2.6 * k : k > 0.9 ? 0.42 : 0.33);
      if (sal) return (H / 2) * Math.sqrt(Math.max(0.05, 1 - Math.pow(k, 2.4))) * 0.95;
      if (sub === 'gator') return (H / 2) * (1 - 0.42 * Math.pow(k, 1.3));
      return (H / 2) * (1 - 0.6 * Math.pow(k, 1.1));
    };
    const topK = (s) => (s > tailF + bodyF ? 0.8 : sal ? 0.95 : 1);
    // лапи: дальні під тілом
    const legs = (far) => {
      const col = far ? U.shade(side, -0.25) : side;
      for (const [s, p] of [[tailF + bodyF * 0.86, 0], [tailF + bodyF * 0.12, Math.PI]]) {
        const bx = X(s), by = cy + half(s) * 0.55, a = Math.PI / 2 + 0.65 * Math.sin(ph + p + (far ? Math.PI : 0)) - (sal ? 0 : 0.15);
        const kx = bx + Math.cos(a) * legL * 0.6, ky = by + Math.sin(a) * legL * 0.6;
        const fx = kx + (s > 0.5 ? 1.5 : -1) , fy = ky + legL * 0.45;
        stroke(B, [[bx, by], [kx, ky], [fx, fy]], Math.max(2, H * 0.42), 1.5, col, U.shade(col, 0.12));
        B.set(fx + 1, fy, far ? null : U.shade(belly, -0.1)); B.set(fx - 1, fy, far ? null : U.shade(belly, -0.1));
      }
    };
    legs(true);
    // тіло
    const n = L;
    for (let i = 0; i < n; i++) {
      const s = i / (n - 1), x = 2 + i, h = half(s);
      const top = Math.round(cy - h * topK(s)), bot = Math.round(cy + h);
      for (let y = top; y <= bot; y++) {
        const v = (y - top) / Math.max(1, bot - top), dith = ((x + y) & 1) === 0;
        let c = v < 0.28 ? back : v < 0.4 ? (dith ? back : side) : v < 0.66 ? side : v < 0.76 ? (dith ? side : belly) : belly;
        if (!sal && v < 0.62 && s < tailF + bodyF) { // поперечні смуги
          const band = Math.floor(i / Math.max(2, Math.round(L * 0.045)));
          if (band % 2 === 0 && s < tailF + bodyF * 0.6) c = U.shade(c, -0.16);
        }
        if (!sal && v < 0.62 && ((i % 3 === 0 && y % 2 === 0) || U.hash(x, y, 51) < 0.08)) c = U.shade(c, -0.1); // лусочки
        if (sal && U.hash(x >> 1, y, 53) < 0.3) c = U.shade(c, U.hash(x, y, 54) < 0.5 ? -0.2 : 0.12); // плямиста шкіра
        if (sh.dots && v < 0.6 && U.hash(x, y, 55) < 0.1) c = sh.dots;
        if (v < 0.12 && ((x + y) & 1)) c = U.shade(c, 0.16);
        B.set(x, y, c);
      }
      // спинні щитки та гребінь на хвості
      if (!sal) {
        if (s < tailF && i % 3 === 0) { B.set(x, top - 1, scute); B.set(x + 1, top - 1, scute); if (i % 6 === 0) B.set(x, top - 2, scute); }
        else if (s < tailF + bodyF && i % 2 === 0) B.set(x, top - 1, i % 4 ? scute : U.shade(scute, 0.15));
      } else if (s < tailF) { // хвіст-весло саламандри
        if (i % 2) B.set(x, top - 1, U.shade(back, 0.08));
      }
    }
    // голова: око на горбику, ніздрі, пащека й зуби
    const sHead = tailF + bodyF, nose = 2 + (L - 1);
    const sEye = sHead + headF * (sal ? 0.35 : 0.2), exx = Math.round(X(sEye)), eyy = Math.round(cy - half(sEye) * topK(sEye));
    if (sal) { B.set(exx, eyy + 1, sh.eye || '#1a1a1a'); }
    else {
      B.set(exx - 1, eyy - 1, back); B.set(exx, eyy - 1, back); B.set(exx + 1, eyy - 1, back);
      B.set(exx, eyy - 2, U.shade(back, 0.12));
      B.set(exx, eyy - 1, sh.eye || '#e8d040'); B.set(exx + 1, eyy - 1, '#1a1a1a');
      const nyy = Math.round(cy - half(0.985) * topK(0.985));
      B.set(nose - 1, nyy - 1, back);
      if (sub === 'gharial') { for (let k = -2; k <= 0; k++) for (let j = -1; j <= 1; j++) B.set(nose + k, nyy + j, U.shade(back, 0.05)); }
    }
    // лінія пащеки
    const mouthY = (s) => Math.round(cy + half(s) * 0.15);
    for (let s = sHead + headF * (sal ? 0.45 : 0.08); s <= 1; s += 0.5 / L) {
      const x = Math.round(X(s)), y = mouthY(s);
      B.set(x, y, U.shade(back, -0.45));
      if (sh.teeth !== false && !sal) {
        const i = Math.round(s * L);
        const step = sub === 'gharial' ? 1 : 2;
        if (i % step === 0 && s > sHead + headF * 0.25 && s < 0.985) {
          if (sub !== 'gator' || i % 4 === 0) B.set(x, y - 1, '#f4f0e0');
          if (sub !== 'gator' && i % 4 === 2) B.set(x, y + 1, '#f4f0e0');
        }
      }
    }
    if (sal) { B.set(nose, mouthY(0.99), U.shade(back, -0.45)); B.set(nose - 1, mouthY(0.97) + 1, U.shade(back, -0.3)); }
    legs(false);
    crown(B, sp, exx - 1, eyy - 3, L);
    return B.done(U.shade(back, -0.6));
  }

  /* ================= ВОСЬМИНІГ ================= */
  function paintOctopus(sp, L, fr) {
    const sh = sp.shape;
    L = Math.max(10, L);
    const ph = (fr / S.FRAMES) * TAU;
    const ML = Math.max(5, Math.round(L * 0.38)), MH = Math.max(4, Math.round(ML * 0.72));
    const AL = L - ML * 0.6;
    const B = mk(L + 5, MH + Math.round(AL * 0.5) + 6);
    const mx = B.cw - 3 - ML / 2, my = 2 + MH / 2;
    const body = sh.body, dark = sh.body2 || U.shade(body, -0.25), sucker = sh.sucker || U.shade(body, 0.45);
    const baseX = mx - ML * 0.32, baseY = my + MH * 0.42;
    const arm = (j, far) => {
      const pts = [];
      let x = baseX + (j - 2) * 0.6, y = baseY;
      let a = Math.PI - 0.15 - (j - 2) * 0.22 + (far ? 0.1 : 0);
      const steps = Math.max(4, Math.round(AL * (0.85 + 0.08 * ((j * 7) % 3))));
      pts.push([x, y]);
      for (let k = 1; k <= steps; k++) {
        const t = k / steps;
        a += 0.18 * Math.sin(ph + j * 1.7 + t * 4) * t - 0.012 * (j - 2) + (t > 0.7 ? -0.06 : 0);
        x += Math.cos(a); y += Math.sin(a) * 0.8 + 0.18;
        pts.push([x, y]);
      }
      const col = far ? dark : body;
      stroke(B, pts, Math.max(2, MH * 0.36), 1, col, U.shade(col, 0.15));
      if (!far) for (let k = 2; k < pts.length - 2; k += 2) { const [px2, py2] = pts[k]; const r = U.lerp(MH * 0.18, 0.5, k / pts.length); B.set(px2, py2 + r + 0.5, sucker); }
    };
    for (const j of [4, 0, 2]) arm(j, true);
    for (const j of [3, 1]) arm(j, false);
    // мантія-«голова»
    ellipse(B, mx, my, ML / 2, MH / 2, (dx, dy, d, x, y) => {
      let c = dy < -0.35 ? U.shade(body, 0.12) : dy > 0.45 ? dark : body;
      if (U.hash(x, y, 61) < 0.16) c = sh.spots || dark;
      if (dx < -0.2 && dy < -0.3 && d < 0.5 && ((x + y) & 1)) c = U.shade(body, 0.35);
      return c;
    });
    // око з горизонтальною зіницею, сифон
    const ex = Math.round(mx - ML * 0.28), ey = Math.round(my + MH * 0.12);
    B.set(ex, ey, sh.eye || '#f0e0a0'); B.set(ex + 1, ey, sh.eye || '#f0e0a0'); B.set(ex, ey - 1, U.shade(body, -0.2)); B.set(ex + 1, ey - 1, U.shade(body, -0.2));
    if (ML >= 8) B.set(ex, ey, '#121212'); else B.set(ex + 1, ey, '#121212');
    B.set(ex + 2, ey + 2, dark); B.set(ex + 3, ey + 2, dark);
    crown(B, sp, Math.round(mx - 2), Math.round(my - MH / 2) - 1, L);
    return B.done(U.shade(body, -0.6));
  }

  /* ================= КАЛЬМАР ================= */
  function paintSquid(sp, L, fr) {
    const sh = sp.shape, giant = sh.sub === 'giant';
    L = Math.max(12, L);
    const ph = (fr / S.FRAMES) * TAU;
    const ML = Math.round(L * (giant ? 0.38 : 0.55)), MH = Math.max(3, Math.round(ML * 0.24));
    const armL = Math.round(L * (giant ? 0.24 : 0.3)), tentL = giant ? L - ML - 2 : 0;
    const finH = Math.max(2, Math.round(MH * 0.9));
    const B = mk(L + 6, MH + finH * 2 + 8);
    const cy = Math.round(B.ch / 2), mx1 = B.cw - 3, mx0 = mx1 - ML;
    const body = sh.body, fin = sh.fin || U.shade(body, 0.1), spot = sh.spots || U.shade(body, -0.3);
    // руки й ловецькі щупальця
    const headX = mx0 - Math.max(2, Math.round(MH * 0.7));
    const armBase = headX - 1;
    if (giant) for (const p of [0, 1]) {
      const pts = [[armBase, cy + (p ? 1 : -1)]];
      for (let k = 1; k <= tentL; k++) { const t = k / tentL; pts.push([armBase - k, cy + (p ? 1 : -1) * (1 + t * 3) + Math.sin(ph + t * 6 + p * 2) * 1.6 * t]); }
      stroke(B, pts, 1.2, 1, U.shade(body, -0.15));
      const [cx2, cy2] = pts[pts.length - 1]; ellipse(B, cx2 + 1, cy2, 2, 1.2, () => U.shade(body, -0.05));
    }
    for (let j = 0; j < 5; j++) {
      const off = (j - 2) * Math.max(0.8, MH * 0.22), pts = [[armBase, cy + off * 0.6]];
      for (let k = 1; k <= armL; k++) { const t = k / armL; pts.push([armBase - k, cy + off * (0.6 + t * 0.7) + Math.sin(ph + j * 1.3 + t * 5) * 1.1 * t]); }
      stroke(B, pts, Math.max(1.5, MH * 0.3), 1, j % 2 ? body : U.shade(body, -0.15), U.shade(body, 0.12));
    }
    // голова з великим оком
    ellipse(B, headX + MH * 0.55, cy, MH * 0.75, MH * 0.5, (dx, dy) => (dy < -0.3 ? U.shade(body, 0.1) : body));
    const ex = Math.round(headX + MH * 0.6), ey = Math.round(cy - MH * 0.08);
    B.set(ex, ey, '#121212'); B.set(ex - 1, ey, sh.eye || '#f4f0e0'); if (MH >= 5) { B.set(ex, ey - 1, '#f4f0e0'); B.set(ex - 1, ey + 1, '#121212'); }
    // мантія-торпеда
    for (let i = 0; i <= ML; i++) {
      const u = i / ML, h = MH / 2 * (u < 0.12 ? 0.85 + u : u > 0.75 ? Math.max(0.25, 1 - (u - 0.75) * 3) : 1);
      for (let y = Math.round(cy - h); y <= Math.round(cy + h); y++) {
        const v = (y - cy) / (h || 1);
        let c = v < -0.4 ? U.shade(body, 0.1) : v > 0.5 ? U.shade(body, -0.12) : body;
        if (U.hash(mx0 + i, y, 71) < 0.18) c = spot;
        if (Math.abs(v + 0.55) < 0.2 && ((i + y) & 1)) c = U.shade(body, 0.3);
        B.set(mx0 + i, y, c);
      }
    }
    // плавці-ромби на кінчику мантії
    const fs = mx0 + Math.round(ML * 0.62), fe = mx1;
    const wav = Math.round(Math.sin(ph));
    for (let x = fs; x <= fe; x++) {
      const k = (x - fs) / Math.max(1, fe - fs), hh = Math.round(finH * (k < 0.6 ? k / 0.6 : (1 - k) / 0.4));
      for (let j = 1; j <= hh; j++) { B.set(x, Math.round(cy - MH / 2) - j - (j === hh ? wav : 0), fin); B.set(x, Math.round(cy + MH / 2) + j + (j === hh ? wav : 0), U.shade(fin, -0.12)); }
    }
    crown(B, sp, mx0 + Math.round(ML * 0.4), Math.round(cy - MH / 2) - 1, L);
    return B.done(U.shade(body, -0.6));
  }

  /* ================= КРАБ ================= */
  function paintCrab(sp, L, fr) {
    const sh = sp.shape;
    L = Math.max(10, L);
    const ph = (fr / S.FRAMES) * TAU;
    const CW = Math.max(5, Math.round(L * 0.42)), CH = Math.max(3, Math.round(CW * 0.5));
    const legL = Math.max(3, Math.round(L * 0.3));
    const B = mk(L + 4, CH + legL + 8);
    const cx = Math.round(B.cw / 2), cy = 3 + Math.round(CH / 2) + 1;
    const shell = sh.shell, shell2 = sh.shell2 || U.shade(shell, -0.25), legC = sh.leg || shell;
    // ноги: три з кожного боку, «колінами» вгору
    const leg = (side, j, far) => {
      const bx = cx + side * (CW * 0.3 + j * 1.2), by = cy + CH * 0.2;
      const lift = Math.sin(ph + j * 2.1 + (side > 0 ? 0 : Math.PI) + (far ? 1 : 0)) > 0.3 ? 1 : 0;
      const kx = bx + side * (legL * 0.45 + j), ky = by - 1 - lift;
      const tx = kx + side * (legL * 0.4), ty = cy + CH / 2 + legL * 0.55 - lift;
      stroke(B, [[bx, by], [kx, ky], [tx, ty]], far ? 1.5 : 2, 1, far ? U.shade(legC, -0.25) : legC, far ? null : U.shade(legC, 0.2));
      if (sh.spiny && !far) B.set(kx, ky - 1, shell2);
    };
    for (let j = 0; j < 3; j++) { leg(-1, j, true); leg(1, j, true); }
    for (let j = 0; j < 3; j++) { leg(-1, j, false); leg(1, j, false); }
    // панцир
    ellipse(B, cx, cy, CW / 2, CH / 2, (dx, dy, d, x, y) => {
      let c = dy < -0.3 ? U.shade(shell, 0.12) : dy > 0.5 ? shell2 : shell;
      if (sh.spiny && U.hash(x, y, 81) < 0.2) c = U.shade(shell, -0.2);
      if (dy < -0.55 && ((x + y) & 1)) c = U.shade(shell, 0.3);
      return c;
    });
    if (sh.spiny) for (let x = cx - CW / 2 + 1; x < cx + CW / 2; x += 2) B.set(x, cy - CH / 2 - 1, shell2);
    // клешні спереду (праворуч)
    const clx = cx + CW / 2 + 1, cly = cy - 1 + Math.round(Math.sin(ph) * 0.6);
    stroke(B, [[cx + CW * 0.35, cy], [clx + 1, cly - 1], [clx + 3, cly]], 2, 2, sh.claw || shell, U.shade(sh.claw || shell, 0.2));
    ellipse(B, clx + 4, cly, 2, 1.4, () => sh.claw || shell);
    B.set(clx + 6, cly - 1, sh.clawTip || '#2a2a2a'); B.set(clx + 6, cly + 1, sh.clawTip || '#2a2a2a');
    // очі на стеблинках
    const ex = Math.round(cx + CW * 0.3), ey = Math.round(cy - CH / 2);
    B.set(ex, ey - 1, shell2); B.set(ex, ey - 2, '#121212'); B.set(ex + 2, ey - 1, shell2); B.set(ex + 2, ey - 2, '#121212');
    crown(B, sp, cx - 2, Math.round(cy - CH / 2) - 3, L);
    return B.done(U.shade(shell, -0.62));
  }

  /* ================= ОМАР / ЛАНГУСТ ================= */
  function paintLobster(sp, L, fr) {
    const sh = sp.shape, claws = !!sh.claws;
    L = Math.max(12, L);
    const ph = (fr / S.FRAMES) * TAU;
    const CL = Math.round(L * 0.36), CH = Math.max(4, Math.round(L * (claws ? 0.2 : 0.17))), AB = L - CL - Math.round(L * 0.06);
    const antL = Math.round(L * (claws ? 0.32 : 0.55));
    const clawL = claws ? Math.round(L * 0.42) : 0;
    const B = mk(L + Math.max(clawL, Math.round(antL * 0.6)) + 8, Math.round(CH * 2.4 + antL * 0.45 + 8));
    const cy = Math.round(B.ch * 0.6), x0 = 2;
    const body = sh.body, band = sh.band || U.shade(body, -0.22), legC = sh.leg || U.shade(body, 0.1);
    const hi = U.shade(body, 0.2), lo = U.shade(body, -0.2);
    const flick = Math.round(Math.sin(ph) * 1);
    // ніжки (задній план, темніші)
    const cx0 = x0 + 4 + AB;
    for (let j = 0; j < 4; j++) {
      const bx = cx0 + 1 + j * Math.max(2, CL / 4.5), lift = Math.sin(ph + j * 1.6) > 0.2 ? 1 : 0;
      stroke(B, [[bx, cy + CH * 0.3], [bx - 1, cy + CH * 0.75 - lift], [bx - 3, cy + CH + 1 - lift]], 1.2, 1, j % 2 ? legC : U.shade(legC, -0.15));
    }
    // хвостове віяло
    const fanX = x0 + 1;
    for (let k = 0; k < 5; k++) for (let j = -Math.round(CH * 0.85); j <= Math.round(CH * 0.85); j++) if (Math.abs(j) <= k + 1 + CH * 0.35) B.set(fanX + 4 - k, cy + j + flick, (k + (j > 0 ? 1 : 0)) % 2 ? body : band);
    // черевце: сегменти з тінню, злегка вигнуте донизу
    const abX = fanX + 5, nSeg = 5, segW = AB / nSeg;
    for (let i = 0; i < AB; i++) {
      const u = i / AB, h = CH / 2 * (0.62 + 0.38 * u), bend = Math.round((1 - u) * (1 - u) * CH * 0.25);
      const segU = (i % segW) / segW;
      for (let y = Math.round(cy - h); y <= Math.round(cy + h * 0.85); y++) {
        const v = (y - cy) / h;
        let c = v < -0.55 ? hi : v > 0.45 ? lo : body;
        if (segU < 0.18) c = band;
        if (sh.spots && U.hash(abX + i, y, 91) < 0.12) c = sh.spots;
        B.set(abX + i, y + bend + (i < 3 ? flick * (3 - i) / 3 : 0), c);
      }
      // плавальні ніжки під черевцем
      if (i % Math.max(2, Math.round(segW)) === 1) B.set(abX + i, Math.round(cy + h * 0.85) + 1 + bend, legC);
    }
    // головогруди з «рострумом»
    for (let i = 0; i < CL; i++) {
      const u = i / CL, h = CH / 2 * (u > 0.78 ? 1 - (u - 0.78) * 2.6 : 1);
      for (let y = Math.round(cy - h); y <= Math.round(cy + h); y++) {
        const v = (y - cy) / (h || 1);
        let c = v < -0.5 ? hi : v > 0.5 ? lo : body;
        if (Math.abs(u - 0.45) < 0.03) c = band; // шийна борозна
        if (!claws && U.hash(cx0 + i, y, 93) < 0.15 && v < 0.3) c = U.shade(body, 0.35); // шипи лангуста
        if (sh.spots && U.hash(cx0 + i, y, 94) < 0.14) c = sh.spots;
        B.set(cx0 + i, y, c);
      }
      if (!claws && i % 3 === 0) B.set(cx0 + i, Math.round(cy - h) - 1, U.shade(body, 0.3));
    }
    const hx = cx0 + CL;
    B.set(hx + 1, cy - 1, body); B.set(hx + 2, cy - 1, lo); // рострум
    B.set(hx - 3, Math.round(cy - CH / 2) - 1, '#121212'); B.set(hx - 3, Math.round(cy - CH / 2) - 2, '#121212'); // око на стебельці
    // вусики-антени
    const sway = Math.sin(ph) * 1.5;
    for (const [a0, w] of [[-0.55, claws ? 1 : 2], [-0.3, 1]]) {
      const pts = [[hx - 1, cy - CH * 0.3]];
      for (let k = 1; k <= antL; k++) { const t = k / antL; pts.push([hx - 1 + k * Math.cos(a0 + t * 0.7), cy - CH * 0.3 + k * Math.sin(a0 - t * 0.5) * 0.5 + sway * t]); }
      stroke(B, pts, w, 1, sh.antenna || U.shade(body, 0.1));
    }
    // великі клешні: дальня (темніша) і ближня
    if (claws) {
      for (const [dy, near] of [[-Math.round(CH * 0.35), false], [Math.round(CH * 0.35), true]]) {
        const col = near ? body : U.shade(body, -0.18), colHi = near ? hi : body;
        const open = Math.sin(ph + (near ? 0 : 2)) > 0.3 ? 1 : 0;
        const ax = hx - 4, ay = cy + dy * 0.5, ex = hx + Math.round(clawL * 0.35), ey = cy + dy + 1;
        stroke(B, [[ax, ay], [hx, ey], [ex, ey - 1]], 2, 2, col); // плече
        const px = ex + Math.round(clawL * 0.2), pr = Math.max(2.5, clawL * 0.2), pry = Math.max(2, CH * 0.42);
        ellipse(B, px, ey, pr, pry, (ddx, ddy) => (ddy < -0.35 ? colHi : ddy > 0.5 ? U.shade(col, -0.15) : col)); // долоня
        // пальці: верхній і нижній з щілиною
        const fl = Math.round(clawL * 0.4), fx = Math.round(px + pr * 0.6);
        stroke(B, [[fx, ey - 1], [fx + fl * 0.6, ey - 2 - open], [fx + fl, ey - 1 - open]], 2, 1, col);
        stroke(B, [[fx, ey + 1], [fx + fl * 0.6, ey + 2 + open], [fx + fl, ey + 1 + open]], 2, 1, col);
        B.set(fx + fl, ey - 1 - open, sh.clawTip || band); B.set(fx + fl, ey + 1 + open, sh.clawTip || band);
      }
    }
    crown(B, sp, cx0 + Math.round(CL / 2) - 2, Math.round(cy - CH / 2) - 2, L);
    return B.done(U.shade(body, -0.6));
  }

  /* ================= РИБА-МІСЯЦЬ ================= */
  function paintMola(sp, L, fr) {
    const sh = sp.shape;
    L = Math.max(12, L);
    const ph = (fr / S.FRAMES) * TAU;
    const BL = Math.round(L * 0.82), BH = Math.round(L * 0.62), finH = Math.round(L * 0.36);
    const B = mk(L + 4, BH + finH * 2 + 4);
    const cx = 2 + Math.round(L * 0.18) + BL / 2, cy = Math.round(B.ch / 2);
    const body = sh.back, side = sh.side, belly = sh.belly, fin = sh.fin;
    // спинний і анальний плавці коливаються в протифазі
    const sw = Math.round(Math.sin(ph) * 2);
    const finBase = cx - BL * 0.3;
    for (const dir of [-1, 1]) {
      const s2 = dir * sw;
      for (let j = 0; j < finH; j++) {
        const k = j / finH, w = Math.max(1, Math.round((1 - k * 0.7) * BL * 0.12));
        const xx = Math.round(finBase - k * 2 + s2 * k);
        for (let q = 0; q < w; q++) B.set(xx + q, cy + dir * (BH / 2 - 2 + j), q === 0 ? U.shade(fin, 0.15) : fin);
      }
    }
    // тіло-диск і «клавус» замість хвоста
    ellipse(B, cx, cy, BL / 2, BH / 2, (dx, dy, d, x, y) => {
      let c = dy < -0.35 ? body : dy < 0.35 ? side : belly;
      if (sh.spots && U.hash(x, y, 101) < 0.07) c = sh.spots;
      if (dx < -0.85) c = U.shade(fin, (y & 1) ? 0.1 : -0.1);
      if (dy < -0.55 && dx > -0.4 && dx < 0.5 && ((x + y) & 1)) c = U.shade(c, 0.22);
      return c;
    });
    for (let y = Math.round(cy - BH * 0.42); y <= Math.round(cy + BH * 0.42); y += 2) B.set(Math.round(cx - BL / 2) - 1, y, U.shade(fin, -0.1));
    // око, рот, грудний плавець
    const ex = Math.round(cx + BL * 0.28), ey = Math.round(cy - BH * 0.1);
    B.set(ex, ey, '#121212'); B.set(ex + 1, ey, '#121212'); B.set(ex, ey - 1, '#ffffff');
    B.set(Math.round(cx + BL / 2), cy, U.shade(body, -0.45));
    const px0 = Math.round(cx + BL * 0.1);
    for (let k = 0; k < Math.max(2, Math.round(BH * 0.16)); k++) B.set(px0 - k, cy + 1 + (k >> 1), U.shade(fin, 0.12));
    crown(B, sp, Math.round(cx), Math.round(cy - BH / 2) - 1, L);
    return B.done(U.shade(body, -0.6));
  }

  // корона боса (та сама, що й у риб)
  function crown(B, sp, x, y, L) {
    if (!sp.shape.crown) return;
    const rows = L >= 28 ? ['y.y.y', 'yYyYy', 'YRYBY'] : ['y.y', 'YYY'];
    for (let r = 0; r < rows.length; r++) for (let k = 0; k < rows[r].length; k++) {
      const ch = rows[r][k];
      if (ch === '.') continue;
      B.set(x + k, y - rows.length + r + 1, ch === 'Y' ? '#ffd23f' : ch === 'y' ? '#d89a1a' : ch === 'R' ? '#ff3b5c' : '#3ab0ff');
    }
  }

  S.PAINTERS.turtle = { paint: paintTurtle, anim: 'custom' };
  S.PAINTERS.croc = { paint: paintCroc, anim: 'tail' };
  S.PAINTERS.octopus = { paint: paintOctopus, anim: 'custom' };
  S.PAINTERS.squid = { paint: paintSquid, anim: 'custom' };
  S.PAINTERS.crab = { paint: paintCrab, anim: 'custom' };
  S.PAINTERS.lobster = { paint: paintLobster, anim: 'custom' };
  S.PAINTERS.mola = { paint: paintMola, anim: 'custom' };
})();

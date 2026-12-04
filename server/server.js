#!/usr/bin/env node
/*
 * Сервер змагань «Устим і Золота Рибка». Без залежностей: потрібен лише Node.js 18+.
 *
 *   node server/server.js            → http://<IP-комп'ютера>:8080
 *   PORT=3000 node server/server.js
 *
 * Що робить:
 *  - віддає файли гри (лише з білого списку розширень, без виходу за межі теки);
 *  - показує в терміналі адресу й QR-код для телефонів у тій самій Wi-Fi;
 *  - тримає кімнати змагань через WebSocket (/ws), список кімнат (/api/rooms);
 *  - дає 30 с на перепідключення: якщо телефон загубив Wi-Fi чи погас екран,
 *    гравець повертається в кімнату з тим самим рахунком;
 *  - задає єдиний час старту матчу за годинником сервера (усі стартують разом);
 *  - перевіряє кожне оновлення рахунку: темп уловів, можливу вагу, суперечності;
 *    підозрілі результати позначає і не дає їм зрости довільно;
 *  - обмежує розмір повідомлень, частоту, кількість з’єднань з одного IP і гравців у кімнаті.
 */
'use strict';
const http = require('http');
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const vm = require('vm');

const ROOT = path.resolve(__dirname, '..');
const PORT = +process.env.PORT || 8080;
const HOST = process.env.HOST || '0.0.0.0';
const MAX_MSG = 4096;
const MAX_ROOM = 8;
const MAX_ROOMS = 300;
const MAX_PER_IP = 6;
const RATE = 20; // повідомлень за секунду (з запасом на сплеск)
const GRACE = 30000; // скільки чекаємо гравця, що загубив зв'язок
const START_DELAY = 5000; // відлік перед стартом матчу
const REACT = ['hi', 'wow', 'gg', 'lol', 'bite', 'catchup'];
/*
 * Режим інтернет-сервера (Render, Koyeb, VPS):
 *   PUBLIC=1       — сервер в інтернеті: список кімнат не показуємо незнайомцям (вхід за кодом чи посиланням);
 *                    IP гравця беремо із заголовка X-Forwarded-For від проксі хостингу.
 *   PUBLIC_ROOMS=1 — все ж показувати список відкритих кімнат усім.
 *   TRUST_PROXY=1  — довіряти X-Forwarded-For без режиму PUBLIC.
 */
const PUBLIC = process.env.PUBLIC === '1' || !!process.env.RENDER || !!process.env.KOYEB_APP_NAME;
const TRUST_PROXY = PUBLIC || process.env.TRUST_PROXY === '1';
const SHOW_ROOMS = !PUBLIC || process.env.PUBLIC_ROOMS === '1';
// справжня адреса гравця: за проксі хостингу remoteAddress — це сам проксі, спільний для всіх
function clientIp(req) {
  if (TRUST_PROXY) {
    const xf = String(req.headers['x-forwarded-for'] || '').split(',')[0].trim();
    if (xf) return xf.replace(/^::ffff:/, '');
  }
  return (req.socket.remoteAddress || '').replace(/^::ffff:/, '');
}

/* ---------- дані гри для перевірки результатів ---------- */
const sandbox = { window: { G: { U: {} } } };
sandbox.window.window = sandbox.window;
vm.createContext(sandbox);
vm.runInContext(fs.readFileSync(path.join(ROOT, 'js', 'data.js'), 'utf8'), sandbox, { filename: 'data.js' });
const GD = sandbox.window.G;
const locMaxG = (loc) => (GD.LOCS[loc] ? Math.round(GD.locMaxW(loc) * 1000) : 0);

/* ---------- статичні файли ---------- */
const TYPES = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.png': 'image/png', '.svg': 'image/svg+xml', '.ico': 'image/x-icon', '.json': 'application/json', '.md': 'text/plain; charset=utf-8', '.webmanifest': 'application/manifest+json' };
const SEC_HEADERS = {
  'X-Content-Type-Options': 'nosniff',
  'Referrer-Policy': 'no-referrer',
  'X-Frame-Options': 'DENY',
  'Permissions-Policy': 'camera=(), microphone=(), geolocation=()',
  'Content-Security-Policy': "default-src 'self'; script-src 'self'; style-src 'self' 'unsafe-inline'; font-src 'self' data:; img-src 'self' data: blob:; connect-src 'self' ws: wss:; frame-ancestors 'none'; base-uri 'none'; form-action 'none'"
};
const server = http.createServer((req, res) => {
  if (req.method !== 'GET' && req.method !== 'HEAD') { res.writeHead(405, SEC_HEADERS); return res.end(); }
  let url;
  try { url = new URL(req.url, 'http://x'); } catch (e) { res.writeHead(400, SEC_HEADERS); return res.end(); }
  const json = (obj) => { res.writeHead(200, Object.assign({ 'Content-Type': 'application/json', 'Cache-Control': 'no-store' }, SEC_HEADERS)); res.end(JSON.stringify(obj)); };
  if (url.pathname === '/api/health') return json({ ok: true, game: 'ustym-fishing', rooms: rooms.size, now: Date.now() });
  // адреси, за якими сервер видно в локальній мережі (для QR-запрошення)
  if (url.pathname === '/api/info') return json({ urls: PUBLIC ? [] : lanUrls(), port: PORT });
  // відкриті кімнати в цій мережі: код, хост, кількість гравців, чи йде матч
  if (url.pathname === '/api/rooms') return json({ rooms: SHOW_ROOMS ? roomList() : [] });
  let rel;
  try { rel = decodeURIComponent(url.pathname); } catch (e) { res.writeHead(400, SEC_HEADERS); return res.end(); }
  if (rel.endsWith('/')) rel += 'index.html';
  const file = path.resolve(ROOT, '.' + path.posix.normalize(rel));
  const ext = path.extname(file).toLowerCase();
  const inside = file.startsWith(ROOT + path.sep);
  const hidden = path.relative(ROOT, file).split(path.sep).some((p) => p.startsWith('.') || p === 'node_modules' || p === 'server');
  if (!inside || hidden || !TYPES[ext]) { res.writeHead(404, SEC_HEADERS); return res.end('Not found'); }
  fs.stat(file, (err, st) => {
    if (err || !st.isFile()) { res.writeHead(404, SEC_HEADERS); return res.end('Not found'); }
    res.writeHead(200, Object.assign({ 'Content-Type': TYPES[ext], 'Content-Length': st.size, 'Cache-Control': 'no-cache' }, SEC_HEADERS));
    if (req.method === 'HEAD') return res.end();
    fs.createReadStream(file).pipe(res);
  });
});

/* ---------- мінімальний WebSocket (RFC 6455) ---------- */
function frame(str) {
  const data = Buffer.from(str);
  const len = data.length;
  let head;
  if (len < 126) head = Buffer.from([0x81, len]);
  else if (len < 65536) { head = Buffer.alloc(4); head[0] = 0x81; head[1] = 126; head.writeUInt16BE(len, 2); }
  else { head = Buffer.alloc(10); head[0] = 0x81; head[1] = 127; head.writeBigUInt64BE(BigInt(len), 2); }
  return Buffer.concat([head, data]);
}
const ipCount = new Map();
const rooms = new Map(); // code → Map(peerId → client)

function lanUrls() {
  const os = require('os');
  const list = [];
  for (const [name, arr] of Object.entries(os.networkInterfaces())) {
    for (const i of arr || []) {
      if (i.family !== 'IPv4' && i.family !== 4) continue;
      if (i.internal) continue;
      // віртуальні адаптери (Docker, VirtualBox, WSL) — в кінець списку
      const virt = /docker|veth|vbox|virtual|vmnet|wsl|br-|tailscale|zerotier/i.test(name);
      list.push({ url: 'http://' + i.address + ':' + PORT, virt, priv: /^(192\.168|10\.|172\.(1[6-9]|2\d|3[01]))/.test(i.address) });
    }
  }
  list.sort((a, b) => a.virt - b.virt || b.priv - a.priv);
  return list.map((x) => x.url);
}
function roomList() {
  const out = [];
  for (const [code, r] of rooms) {
    const live = Array.from(r.values()).filter((o) => !o.gone && o.p.v === 1);
    if (!live.length) continue;
    const host = live.find((o) => o.p.role === 'host') || live[0];
    out.push({ code, host: host.p.nick || 'Рибалка', n: live.length, max: MAX_ROOM, play: live.some((o) => o.p.st === 'play'), loc: host.p.m ? host.p.m.loc : null });
    if (out.length >= 30) break;
  }
  return out;
}

server.on('upgrade', (req, sock) => {
  const ip = clientIp(req);
  const fail = (code) => { sock.end('HTTP/1.1 ' + code + '\r\n\r\n'); };
  if (req.url.split('?')[0] !== '/ws') return fail('404 Not Found');
  const key = req.headers['sec-websocket-key'];
  if (!key || req.headers.upgrade.toLowerCase() !== 'websocket') return fail('400 Bad Request');
  // лише з того самого сайту (захист від чужих сторінок)
  const origin = req.headers.origin;
  if (origin && !process.env.ALLOW_ANY_ORIGIN) {
    try { if (new URL(origin).host !== req.headers.host) return fail('403 Forbidden'); } catch (e) { return fail('403 Forbidden'); }
  }
  if ((ipCount.get(ip) || 0) >= MAX_PER_IP) return fail('429 Too Many Requests');
  const accept = crypto.createHash('sha1').update(key + '258EAFA5-E914-47DA-95CA-C5AB0DC85B11').digest('base64');
  sock.write('HTTP/1.1 101 Switching Protocols\r\nUpgrade: websocket\r\nConnection: Upgrade\r\nSec-WebSocket-Accept: ' + accept + '\r\n\r\n');
  ipCount.set(ip, (ipCount.get(ip) || 0) + 1);
  sock.setNoDelay(true);
  const c = { sock, ip, id: crypto.randomBytes(6).toString('hex'), tok: crypto.randomBytes(16).toString('hex'), room: null, reT: 0, p: {}, flag: '', buf: Buffer.alloc(0), tokens: RATE * 2, last: Date.now(), strikes: 0, alive: Date.now(), playT0: 0, lastN: 0, lastNT: 0 };
  sock.on('data', (d) => onData(c, d));
  // обрив мережі — не вихід: тримаємо місце GRACE мс
  sock.on('close', () => cleanup(c, true));
  sock.on('error', () => cleanup(c, true));
});

function send(c, obj) { if (!c.closed) { try { c.sock.write(frame(JSON.stringify(obj))); } catch (e) { /* ок */ } } }
function kill(c, why, keep) {
  if (c.closed) return;
  if (why) send(c, { t: 'err', msg: why });
  try { c.sock.write(Buffer.from([0x88, 0])); c.sock.end(); } catch (e) { /* ок */ }
  cleanup(c, keep);
}
function broadcast(r, obj, except) { for (const o of r.values()) if (o !== except && !o.gone) send(o, obj); }
// keep = true: гравець зник через мережу, чекаємо на повернення
function cleanup(c, keep) {
  if (c.closed) return;
  c.closed = true;
  ipCount.set(c.ip, Math.max(0, (ipCount.get(c.ip) || 1) - 1));
  if (!c.room || !rooms.has(c.room)) return;
  const r = rooms.get(c.room);
  if (r.get(c.id) !== c) return; // місце вже зайняв новий сокет цього ж гравця
  if (keep && !c.bye) {
    c.gone = Date.now();
    broadcast(r, { t: 'away', peer: c.id });
    return;
  }
  drop(r, c);
}
function drop(r, c) {
  r.delete(c.id);
  broadcast(r, { t: 'left', peer: c.id });
  if (!Array.from(r.values()).some((o) => !o.gone)) {
    // в кімнаті лишились лише «зниклі» — чекаємо їх, а порожню прибираємо
    if (!r.size) rooms.delete(c.room);
  }
}
function onData(c, d) {
  c.buf = Buffer.concat([c.buf, d]);
  if (c.buf.length > MAX_MSG * 2 + 16) return kill(c, 'Завеликі дані');
  for (;;) {
    if (c.buf.length < 2) return;
    const b0 = c.buf[0], b1 = c.buf[1];
    const op = b0 & 0x0f, masked = b1 & 0x80;
    let len = b1 & 0x7f, off = 2;
    if (!masked) return kill(c, 'Протокол');
    if (len === 126) { if (c.buf.length < 4) return; len = c.buf.readUInt16BE(2); off = 4; }
    else if (len === 127) return kill(c, 'Завеликі дані');
    if (len > MAX_MSG) return kill(c, 'Завелике повідомлення');
    if (c.buf.length < off + 4 + len) return;
    const mask = c.buf.slice(off, off + 4);
    const payload = Buffer.alloc(len);
    for (let i = 0; i < len; i++) payload[i] = c.buf[off + 4 + i] ^ mask[i & 3];
    c.buf = c.buf.slice(off + 4 + len);
    if (op === 0x8) return kill(c);
    if (op === 0x9) { try { c.sock.write(Buffer.concat([Buffer.from([0x8a, payload.length]), payload])); } catch (e) { /* ок */ } continue; }
    if (op !== 0x1) continue;
    c.alive = Date.now();
    // обмеження частоти: «відро з жетонами»
    const now = Date.now();
    c.tokens = Math.min(RATE * 2, c.tokens + ((now - c.last) / 1000) * RATE);
    c.last = now;
    if (c.tokens < 1) { if (++c.strikes > 40) return kill(c, 'Забагато повідомлень'); continue; }
    c.tokens--;
    let m;
    try { m = JSON.parse(payload.toString('utf8')); } catch (e) { continue; }
    if (m && typeof m === 'object') handle(c, m);
  }
}

/* ---------- перевірка присутності ---------- */
const clean = (v, max) => (typeof v === 'string' ? v.normalize('NFC').replace(/[\u0000-\u001f\u007f-\u009f​-‏‪-‮⁠-⁯﻿<>&"'`\\/{}[\]]/g, '').trim().slice(0, max) : '');
const int = (v, a, b) => (typeof v === 'number' && isFinite(v) ? Math.max(a, Math.min(b, Math.round(v))) : a);
function sanitizePatch(c, p) {
  const out = {};
  if (!p || typeof p !== 'object') return out;
  if ('v' in p) out.v = 1;
  if ('nick' in p) out.nick = clean(p.nick, 14) || 'Рибалка';
  if ('role' in p) out.role = p.role === 'host' ? 'host' : 'p';
  if ('j' in p) out.j = int(p.j, 0, 9e15);
  if ('ready' in p) out.ready = !!p.ready;
  if ('st' in p) out.st = ['lobby', 'play', 'done'].includes(p.st) ? p.st : 'lobby';
  if ('mid' in p) out.mid = clean(p.mid, 12);
  if ('last' in p) out.last = GD.FISH[p.last] ? p.last : null;
  if ('lw' in p) out.lw = int(p.lw, 0, 2e6);
  if ('re' in p) {
    // швидкі реакції: лише заготовлені фрази й не частіше ніж раз на 1,2 с
    const now = Date.now();
    if (p.re && typeof p.re === 'object' && REACT.includes(p.re.k) && now - c.reT > 1200) { c.reT = now; out.re = { k: p.re.k, t: int(p.re.t, 0, 9e15) }; }
  }
  if ('m' in p) {
    const m = p.m;
    out.m = m && typeof m === 'object' ? {
      id: clean(m.id, 12), mode: ['count', 'weight', 'biggest', 'target'].includes(m.mode) ? m.mode : 'count',
      dur: int(m.dur, 60, 600), target: int(m.target, 3, 20), loc: GD.LOCS[m.loc] ? m.loc : 'river',
      fair: m.fair !== false, seed: int(m.seed, 0, 2e9), clock: Math.max(0, Math.min(0.99, +m.clock || 0))
    } : null;
    // час старту визначає сервер — однаковий для всіх, незалежно від годинників телефонів
    // (хост пропонує свій момент за годинником сервера; якщо він дивний — ставимо власний)
    if (out.m) {
      const want = Date.now() + START_DELAY, at = +m.at;
      out.m.at = c.p.m && c.p.m.id === out.m.id && c.p.m.at ? c.p.m.at : isFinite(at) && Math.abs(at - want) < 3000 ? Math.round(at) : want;
    }
  }
  if ('sc' in p) out.sc = p.sc && typeof p.sc === 'object' ? { n: int(p.sc.n, 0, 999), g: int(p.sc.g, 0, 1e8), b: int(p.sc.b, 0, 2e6) } : { n: 0, g: 0, b: 0 };
  return out;
}
// Серверна перевірка рахунку: темп, межі ваги, монотонність
function checkScore(c, next, room) {
  const host = Array.from(room.values()).find((o) => o.p.role === 'host');
  const loc = (host && host.p.m && host.p.m.loc) || 'river';
  const maxG = locMaxG(loc) || 200000;
  const prev = c.p.sc || { n: 0, g: 0, b: 0 };
  const now = Date.now();
  if (next.n === 0) { c.lastN = 0; return next; } // новий матч
  const why = [];
  if (next.n > prev.n + 1) why.push('стрибок рахунку');
  if (next.n > prev.n && now - c.lastNT < 2500) why.push('занадто швидко');
  if (next.b > maxG || next.g > next.n * maxG || next.b > next.g) why.push('неможлива вага');
  if (next.n < prev.n || next.g < prev.g) why.push('рахунок зменшився');
  if (next.n > prev.n) c.lastNT = now;
  if (why.length) {
    c.flag = why.join(', ');
    // не даємо підозрілому рахунку зрости довільно
    return { n: Math.min(next.n, prev.n + 1), g: Math.min(next.g, prev.g + maxG), b: Math.min(next.b, maxG) };
  }
  return next;
}

const peerList = (r) => Array.from(r.values()).map((o) => ({ peer: o.id, p: o.p, flag: o.flag, away: !!o.gone }));
function handle(c, m) {
  // пінг із міткою: клієнт рахує затримку та різницю годинників
  if (m.t === 'ping') return send(c, { t: 'pong', i: int(m.i, 0, 1e9), now: Date.now() });
  if (m.t === 'bye') { c.bye = true; return kill(c); }
  if (m.t === 'join') {
    if (c.room) return;
    const code = typeof m.room === 'string' ? m.room.toLowerCase().replace(/[^a-z0-9]/g, '').slice(0, 5) : '';
    if (code.length < 4) return kill(c, 'Невірний код кімнати');
    let r = rooms.get(code);
    if (!r && m.mode === 'join' && !m.tok) return kill(c, 'Кімнати з таким кодом немає');
    if (!r) { if (rooms.size >= MAX_ROOMS) return kill(c, 'Сервер переповнений'); r = new Map(); rooms.set(code, r); }
    // повернення після обриву: той самий гравець, той самий рахунок
    const tok = typeof m.tok === 'string' && /^[0-9a-f]{32}$/.test(m.tok) ? m.tok : null;
    const old = tok && Array.from(r.values()).find((o) => o.tok === tok);
    if (old) {
      if (!old.closed) { old.bye = false; old.closed = true; try { old.sock.destroy(); } catch (e) { /* ок */ } ipCount.set(old.ip, Math.max(0, (ipCount.get(old.ip) || 1) - 1)); }
      Object.assign(c, { id: old.id, tok: old.tok, p: old.p, flag: old.flag, lastNT: old.lastNT, reT: old.reT });
      r.set(c.id, c);
      c.room = code;
      send(c, { t: 'welcome', peer: c.id, tok: c.tok, now: Date.now(), back: true, peers: peerList(r) });
      broadcast(r, { t: 'pres', peer: c.id, p: c.p, flag: c.flag }, c);
      return;
    }
    if (r.size >= MAX_ROOM) return kill(c, 'Кімната заповнена (максимум ' + MAX_ROOM + ')');
    r.set(c.id, c);
    c.room = code;
    send(c, { t: 'welcome', peer: c.id, tok: c.tok, now: Date.now(), peers: peerList(r) });
    return;
  }
  if (m.t === 'pres' && c.room) {
    const r = rooms.get(c.room);
    if (!r) return;
    const patch = sanitizePatch(c, m.p);
    if (patch.st === 'play' && c.p.st !== 'play') { c.flag = ''; c.p.sc = { n: 0, g: 0, b: 0 }; c.lastNT = 0; }
    if (patch.sc) patch.sc = checkScore(c, patch.sc, r);
    if (patch.role === 'host') {
      const other = Array.from(r.values()).find((o) => o !== c && o.p.role === 'host');
      if (other) patch.role = 'p'; // двох хостів не буває
    }
    Object.assign(c.p, patch);
    if (JSON.stringify(c.p).length > 3000) return kill(c, 'Завеликі дані');
    const out = { t: 'pres', peer: c.id, p: c.p, flag: c.flag };
    broadcast(r, out);
    delete c.p.re; // реакція — одноразова подія, у збережену присутність не потрапляє
  }
}

// «мовчуни» переходять у режим очікування, а хто не повернувся за GRACE — виходить
setInterval(() => {
  const now = Date.now();
  for (const r of rooms.values()) {
    for (const c of Array.from(r.values())) {
      if (c.gone) { if (now - c.gone > GRACE) drop(r, c); }
      else if (now - c.alive > 25000) kill(c, null, true);
    }
  }
}, 2000).unref();

function banner() {
  if (PUBLIC) {
    console.log('Ustym\'s Fishing: інтернет-сервер запущено на порту ' + PORT + (SHOW_ROOMS ? ' (список кімнат відкритий)' : ' (вхід у кімнати за кодом або посиланням)'));
    return;
  }
  const urls = lanUrls();
  const line = '─'.repeat(52);
  console.log('\n' + line);
  console.log('  Ustym\'s Fishing Simulator — гра по Wi-Fi');
  console.log(line);
  console.log('  На цьому комп’ютері:  http://localhost:' + PORT);
  if (!urls.length) {
    console.log('\n  ⚠ Не знайдено мережі. Підключи комп’ютер до Wi-Fi роутера');
    console.log('    (або увімкни точку доступу на телефоні) і перезапусти сервер.');
  } else {
    console.log('\n  На телефонах у ТІЙ САМІЙ Wi-Fi відкрий:');
    urls.forEach((u, i) => console.log('    ' + (i === 0 ? '➜ ' : '  ') + u));
    try {
      const qrcode = require(path.join(ROOT, 'js', 'vendor', 'qrcode.js'));
      const q = qrcode(0, 'L');
      q.addData(urls[0]);
      q.make();
      console.log('\n  …або наведи камеру телефона на QR-код:\n');
      console.log(q.createASCII(1, 2).split('\n').map((l) => '    ' + l).join('\n'));
    } catch (e) { /* без QR */ }
  }
  console.log('\n  Не відкривається на телефоні? Дозволь Node.js у брандмауері');
  console.log('  для «Приватних мереж» і перевір, що це не гостьова Wi-Fi.');
  console.log('  Зупинити сервер: Ctrl+C');
  console.log(line + '\n');
}

if (require.main === module) {
  server.on('error', (e) => {
    if (e.code === 'EADDRINUSE') console.error('Порт ' + PORT + ' уже зайнятий. Спробуй інший: PORT=8081 node server/server.js');
    else console.error('Помилка сервера:', e.message);
    process.exit(1);
  });
  server.listen(PORT, HOST, banner);
}
module.exports = { server, rooms };

#!/usr/bin/env node
/*
 * Сервер змагань «Устим і Золота Рибка». Без залежностей: потрібен лише Node.js 18+.
 *
 *   node server/server.js            → http://<IP-комп'ютера>:8080
 *   PORT=3000 node server/server.js
 *
 * Що робить:
 *  - віддає файли гри (лише з білого списку розширень, без виходу за межі теки);
 *  - тримає кімнати змагань через WebSocket (/ws);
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

/* ---------- дані гри для перевірки результатів ---------- */
const sandbox = { window: { G: { U: {} } } };
sandbox.window.window = sandbox.window;
vm.createContext(sandbox);
vm.runInContext(fs.readFileSync(path.join(ROOT, 'js', 'data.js'), 'utf8'), sandbox, { filename: 'data.js' });
const GD = sandbox.window.G;
const locMaxG = (loc) => (GD.LOCS[loc] ? Math.round(GD.locMaxW(loc) * 1000) : 0);

/* ---------- статичні файли ---------- */
const TYPES = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.png': 'image/png', '.svg': 'image/svg+xml', '.ico': 'image/x-icon', '.json': 'application/json', '.md': 'text/plain; charset=utf-8' };
const SEC_HEADERS = {
  'X-Content-Type-Options': 'nosniff',
  'Referrer-Policy': 'no-referrer',
  'X-Frame-Options': 'DENY',
  'Permissions-Policy': 'camera=(), microphone=(), geolocation=()',
  'Content-Security-Policy': "default-src 'self'; script-src 'self'; style-src 'self' 'unsafe-inline' https://fonts.googleapis.com; font-src https://fonts.gstatic.com; img-src 'self' data: blob:; connect-src 'self' ws: wss:; frame-ancestors 'none'; base-uri 'none'; form-action 'none'"
};
const server = http.createServer((req, res) => {
  if (req.method !== 'GET' && req.method !== 'HEAD') { res.writeHead(405, SEC_HEADERS); return res.end(); }
  let url;
  try { url = new URL(req.url, 'http://x'); } catch (e) { res.writeHead(400, SEC_HEADERS); return res.end(); }
  if (url.pathname === '/api/health') {
    res.writeHead(200, Object.assign({ 'Content-Type': 'application/json', 'Cache-Control': 'no-store' }, SEC_HEADERS));
    return res.end(JSON.stringify({ ok: true, game: 'ustym-fishing', rooms: rooms.size }));
  }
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

server.on('upgrade', (req, sock) => {
  const ip = (req.socket.remoteAddress || '').replace(/^::ffff:/, '');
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
  const c = { sock, ip, id: crypto.randomBytes(6).toString('hex'), room: null, p: {}, flag: '', buf: Buffer.alloc(0), tokens: RATE * 2, last: Date.now(), strikes: 0, alive: Date.now(), playT0: 0, lastN: 0, lastNT: 0 };
  sock.on('data', (d) => onData(c, d));
  sock.on('close', () => cleanup(c));
  sock.on('error', () => cleanup(c));
});

function send(c, obj) { if (!c.closed) { try { c.sock.write(frame(JSON.stringify(obj))); } catch (e) { /* ок */ } } }
function kill(c, why) {
  if (c.closed) return;
  if (why) send(c, { t: 'err', msg: why });
  try { c.sock.write(Buffer.from([0x88, 0])); c.sock.end(); } catch (e) { /* ок */ }
  cleanup(c);
}
function cleanup(c) {
  if (c.closed) return;
  c.closed = true;
  ipCount.set(c.ip, Math.max(0, (ipCount.get(c.ip) || 1) - 1));
  if (c.room && rooms.has(c.room)) {
    const r = rooms.get(c.room);
    r.delete(c.id);
    for (const o of r.values()) send(o, { t: 'left', peer: c.id });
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
  if ('m' in p) {
    const m = p.m;
    out.m = m && typeof m === 'object' ? {
      id: clean(m.id, 12), mode: ['count', 'weight', 'biggest', 'target'].includes(m.mode) ? m.mode : 'count',
      dur: int(m.dur, 60, 600), target: int(m.target, 3, 20), loc: GD.LOCS[m.loc] ? m.loc : 'river',
      fair: m.fair !== false, seed: int(m.seed, 0, 2e9), clock: Math.max(0, Math.min(0.99, +m.clock || 0))
    } : null;
  }
  if ('sc' in p) out.sc = p.sc && typeof p.sc === 'object' ? { n: int(p.sc.n, 0, 999), g: int(p.sc.g, 0, 1e7), b: int(p.sc.b, 0, 1e6) } : { n: 0, g: 0, b: 0 };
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

function handle(c, m) {
  if (m.t === 'ping') return send(c, { t: 'pong' });
  if (m.t === 'join') {
    if (c.room) return;
    const code = typeof m.room === 'string' ? m.room.toLowerCase().replace(/[^a-z0-9]/g, '').slice(0, 5) : '';
    if (code.length < 4) return kill(c, 'Невірний код кімнати');
    let r = rooms.get(code);
    if (!r) { if (rooms.size >= MAX_ROOMS) return kill(c, 'Сервер переповнений'); r = new Map(); rooms.set(code, r); }
    if (r.size >= MAX_ROOM) return kill(c, 'Кімната заповнена (максимум ' + MAX_ROOM + ')');
    r.set(c.id, c);
    c.room = code;
    send(c, { t: 'welcome', peer: c.id, peers: Array.from(r.values()).map((o) => ({ peer: o.id, p: o.p, flag: o.flag })) });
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
    for (const o of r.values()) send(o, { t: 'pres', peer: c.id, p: c.p, flag: c.flag });
  }
}

// відключення «мовчунів»
setInterval(() => {
  const now = Date.now();
  for (const r of rooms.values()) for (const c of r.values()) if (now - c.alive > 45000) kill(c, 'Немає зв’язку');
}, 10000).unref();

if (require.main === module) {
  server.listen(PORT, HOST, () => {
    const ips = Object.values(require('os').networkInterfaces()).flat().filter((i) => i && i.family === 'IPv4' && !i.internal).map((i) => i.address);
    console.log('Устим і Золота Рибка — сервер змагань');
    console.log('  на цьому комп’ютері: http://localhost:' + PORT);
    for (const ip of ips) console.log('  з телефонів у тій самій Wi-Fi: http://' + ip + ':' + PORT);
  });
}
module.exports = { server, rooms };

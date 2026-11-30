/*
 * Змагання між пристроями.
 * Два транспорти з однаковим інтерфейсом кімнати:
 *   room — можливість `room` сторінки claude.ai (присутність у реальному часі);
 *   ws   — власний сервер server/server.js (WebSocket, перевіряє результати на своєму боці).
 * Кожен гравець ловить у своєму світі з однаковим зерном погоди, а свій рахунок
 * публікує в «присутності». Хост задає правила; старт рахується від моменту,
 * коли кожен пристрій побачив команду, тож різниця годинників не заважає.
 */
(function () {
  'use strict';
  const G = window.G, U = G.U, SEC = G.sec;
  const SV = () => G.save.data;
  const START_DELAY = 5000;

  const net = (G.net = {
    kind: null, detected: false, roomApi: null,
    room: null, code: null, unsub: null,
    state: 'idle', // idle | lobby | countdown | play | results
    match: null, lastMatchId: null, results: null, err: ''
  });

  /* ---------- визначення транспорту ---------- */
  net.detect = async () => {
    if (net.detected) return net.kind;
    net.detected = true;
    try {
      if (window.claude && typeof window.claude.use === 'function') {
        const room = await window.claude.use('room');
        if (room) { net.roomApi = room; net.kind = 'room'; return net.kind; }
      }
    } catch (e) { /* немає кімнати */ }
    if (/^https?:$/.test(location.protocol)) {
      try {
        const ctl = new AbortController();
        const to = setTimeout(() => ctl.abort(), 2500);
        const r = await fetch('api/health', { signal: ctl.signal, cache: 'no-store' });
        clearTimeout(to);
        const j = r.ok ? await r.json() : null;
        if (j && j.ok && j.game === 'ustym-fishing') { net.kind = 'ws'; return net.kind; }
      } catch (e) { /* сервера немає */ }
    }
    net.kind = null;
    return null;
  };

  /* ---------- WebSocket-кімната ---------- */
  function wsRoom(code) {
    return new Promise((resolve, reject) => {
      const url = (location.protocol === 'https:' ? 'wss://' : 'ws://') + location.host + '/ws';
      let ws;
      try { ws = new WebSocket(url); } catch (e) { reject(new Error('Не вдалося з’єднатися з сервером')); return; }
      const peers = new Map();
      const listeners = new Set();
      let me = null, mine = {}, sendT = null, pending = null, done = false, snap = [];
      const rebuild = () => { snap = Object.freeze(Array.from(peers.values()).map((p) => Object.freeze(Object.assign({}, p)))); listeners.forEach((fn) => fn({ peers: snap })); };
      const api = {
        presence(patch) {
          for (const k in patch) { if (patch[k] === null) delete mine[k]; else mine[k] = patch[k]; }
          if (me) { peers.set(me, { peer: me, isMe: true, presence: Object.assign({}, mine), updatedAt: Date.now(), flag: (peers.get(me) || {}).flag }); rebuild(); }
          pending = Object.assign(pending || {}, patch);
          if (!sendT) sendT = setTimeout(() => { sendT = null; if (ws.readyState === 1 && pending) ws.send(JSON.stringify({ t: 'pres', p: pending })); pending = null; }, 80);
          return Promise.resolve();
        },
        peers: () => snap,
        onPeers(fn) { listeners.add(fn); setTimeout(() => fn({ peers: snap }), 0); return () => listeners.delete(fn); },
        connected: () => ws.readyState === 1,
        leave() { try { ws.close(1000); } catch (e) { /* ок */ } listeners.clear(); return Promise.resolve(); }
      };
      const ping = setInterval(() => { if (ws.readyState === 1) ws.send('{"t":"ping"}'); }, 15000);
      ws.onopen = () => ws.send(JSON.stringify({ t: 'join', room: code }));
      ws.onmessage = (ev) => {
        let m;
        try { m = JSON.parse(ev.data); } catch (e) { return; }
        if (!m || typeof m !== 'object') return;
        if (m.t === 'welcome') {
          me = m.peer;
          for (const p of m.peers || []) peers.set(p.peer, { peer: p.peer, isMe: p.peer === me, presence: p.p || {}, updatedAt: Date.now(), flag: p.flag || '' });
          rebuild();
          done = true;
          resolve(api);
        } else if (m.t === 'pres' && m.peer) {
          const old = peers.get(m.peer);
          if (m.peer === me && old) { old.flag = m.flag || ''; rebuild(); return; }
          peers.set(m.peer, { peer: m.peer, isMe: m.peer === me, presence: m.p || {}, updatedAt: Date.now(), flag: m.flag || '' });
          rebuild();
        } else if (m.t === 'left' && m.peer) {
          peers.delete(m.peer);
          rebuild();
        } else if (m.t === 'err') {
          if (!done) reject(new Error(String(m.msg || 'Помилка сервера').slice(0, 120)));
          else net.err = String(m.msg || '').slice(0, 120);
        }
      };
      ws.onerror = () => { if (!done) reject(new Error('Сервер змагань недоступний')); };
      ws.onclose = () => { clearInterval(ping); if (!done) reject(new Error('З’єднання закрито')); else { net.err = 'З’єднання з сервером втрачено'; G.ui.renderNet && G.ui.renderNet(); } };
    });
  }

  /* ---------- кімната ---------- */
  net.myNick = () => {
    const s = SV();
    if (!s.nick) { s.nick = SEC.randomNick(); G.save.write(); }
    return s.nick;
  };
  async function enter(code, role) {
    net.err = '';
    code = SEC.cleanCode(code);
    if (code.length < 4) throw new Error('Код кімнати — 4–5 літер чи цифр');
    if (!net.kind) await net.detect();
    if (!net.kind) throw new Error('Змагання недоступні в цьому режимі');
    let r;
    if (net.kind === 'room') r = await net.roomApi.join('fish-' + code);
    else r = await wsRoom(code);
    net.room = r;
    net.code = code;
    net.state = 'lobby';
    net.match = null;
    net.results = null;
    net.lastMatchId = null;
    await r.presence({ v: 1, nick: net.myNick(), role, j: Date.now(), ready: role === 'host', st: 'lobby', sc: { n: 0, g: 0, b: 0 }, m: null });
    net.unsub = r.onPeers(() => onPeers());
    // якщо в кімнаті вже йде матч — ми глядачі до наступного
    const h = net.host();
    if (h && h.presence.st === 'play') net.lastMatchId = h.presence.m && h.presence.m.id;
    return code;
  }
  net.create = () => enter(SEC.newCode(), 'host');
  net.join = (code) => enter(code, 'p');
  net.leave = async () => {
    if (net.unsub) { try { net.unsub(); } catch (e) { /* ок */ } }
    if (net.room) { try { await net.room.leave(); } catch (e) { /* ок */ } }
    net.room = null; net.code = null; net.unsub = null;
    if (net.match) endMatchLocal(true);
    net.state = 'idle';
  };

  /* ---------- учасники ---------- */
  net.peers = () => {
    if (!net.room) return [];
    return net.room.peers().filter((p) => p.kind !== 'agent' && p.presence && p.presence.v === 1).slice(0, 12);
  };
  net.host = () => {
    const ps = net.peers();
    const hs = ps.filter((p) => p.presence.role === 'host').sort((a, b) => (a.presence.j || 0) - (b.presence.j || 0));
    if (hs.length) return hs[0];
    return ps.slice().sort((a, b) => (a.presence.j || 0) - (b.presence.j || 0))[0] || null;
  };
  net.amHost = () => { const h = net.host(); return !!(h && h.isMe); };
  net.me = () => net.peers().find((p) => p.isMe && (p.sameTab === undefined || p.sameTab)) || null;
  net.nickOf = (p) => SEC.cleanNick(p.presence.nick) || 'Рибалка';

  function onPeers() {
    const h = net.host();
    // хост пішов — новим стає найдавніший учасник
    const me = net.me();
    if (h && h.isMe && me && me.presence.role !== 'host') net.room.presence({ role: 'host', ready: true });
    // хост запустив новий матч
    if (h && h.presence.m && h.presence.m.id && h.presence.m.id !== net.lastMatchId && h.presence.st === 'play' && net.state === 'lobby') {
      startMatchLocal(h.presence.m, h.isMe ? Date.now() : h.updatedAt);
    }
    if (G.ui.renderNet) G.ui.renderNet();
  }

  /* ---------- матч ---------- */
  net.MODES = {
    count: { name: 'Найбільше риб', desc: 'Перемагає той, хто впіймає більше риб' },
    weight: { name: 'Найбільша вага', desc: 'Рахується загальна вага улову' },
    biggest: { name: 'Найбільша риба', desc: 'Перемагає найважча одна риба' },
    target: { name: 'Хто швидше', desc: 'Перший, хто впіймає N риб' }
  };
  net.start = (cfg) => {
    if (!net.amHost() || net.state !== 'lobby') return;
    const m = {
      id: Math.random().toString(36).slice(2, 10),
      mode: net.MODES[cfg.mode] ? cfg.mode : 'count',
      dur: U.clamp(Math.round(cfg.dur || 180), 60, 600),
      target: U.clamp(Math.round(cfg.target || 5), 3, 20),
      loc: G.LOCS[cfg.loc] ? cfg.loc : 'river',
      fair: cfg.fair !== false,
      seed: Math.floor(Math.random() * 1e9),
      clock: Math.round(Math.random() * 100) / 100
    };
    net.room.presence({ m, mid: m.id, st: 'play', sc: { n: 0, g: 0, b: 0 } });
  };
  function startMatchLocal(m, seenAt) {
    if (!m || !G.LOCS[m.loc]) return;
    net.lastMatchId = m.id;
    net.match = {
      id: m.id, mode: net.MODES[m.mode] ? m.mode : 'count', dur: U.clamp(+m.dur || 180, 60, 600), target: U.clamp(+m.target || 5, 3, 20),
      loc: m.loc, fair: m.fair !== false, seed: (+m.seed || 1) >>> 0, clock: U.clamp(+m.clock || 0.35, 0, 0.99),
      startAt: seenAt + START_DELAY, phase: 'countdown', my: { n: 0, g: 0, b: 0 }, lastCount: 6
    };
    net.state = 'countdown';
    if (!net.amHost()) net.room.presence({ st: 'play', mid: m.id, sc: { n: 0, g: 0, b: 0 } });
    net.prevLoc = SV().loc;
    G.ui.closeAll();
    G.game.match = net.match;
    G.game.enter(net.match.loc, { seed: net.match.seed, clock: net.match.clock, quiet: true });
    G.ui.updateHud();
  }
  net.elapsed = () => (net.match ? Math.max(0, (Date.now() - net.match.startAt) / 1000) : 0);
  net.remaining = () => (net.match ? Math.max(0, net.match.dur - net.elapsed()) : 0);

  net.onCatch = (rec) => {
    const m = net.match;
    if (!m || m.phase !== 'play' || !net.room) return;
    const gr = Math.round(rec.w * 1000);
    m.my.n++;
    m.my.g += gr;
    m.my.b = Math.max(m.my.b, gr);
    net.room.presence({ sc: { n: m.my.n, g: m.my.g, b: m.my.b }, last: rec.sp.id });
  };

  // Таблиця: валідні результати попереду, підозрілі — в кінці з позначкою
  net.standings = () => {
    const m = net.match || (net.results && net.results.m);
    const el = net.match ? net.elapsed() : net.results ? net.results.elapsed : 0;
    const mode = m ? m.mode : 'count';
    const mid = m && m.id;
    const rows = net.peers().filter((p) => mid && p.presence.mid === mid && (p.presence.st === 'play' || p.presence.st === 'done')).map((p) => {
      const ck = SEC.checkScore(p.presence.sc, el + 3, m && m.loc);
      const flagged = !ck.ok || !!p.flag;
      return { peer: p.peer, isMe: p.isMe, nick: net.nickOf(p), n: ck.n, g: ck.g, b: ck.b, ok: !flagged, why: ck.why || (p.flag ? 'сервер: ' + p.flag : '') };
    });
    const key = (r) => (mode === 'weight' ? [r.g, r.n] : mode === 'biggest' ? [r.b, r.g] : [r.n, r.g]);
    rows.sort((a, b) => (a.ok !== b.ok ? (a.ok ? -1 : 1) : key(b)[0] - key(a)[0] || key(b)[1] - key(a)[1]));
    return rows;
  };

  // Викликається з ігрового циклу
  net.tick = () => {
    const m = net.match;
    if (!m) return;
    const now = Date.now();
    if (m.phase === 'countdown') {
      const left = Math.ceil((m.startAt - now) / 1000);
      if (left < m.lastCount && left > 0) { m.lastCount = left; G.audio.play('count'); }
      if (now >= m.startAt) {
        m.phase = 'play';
        net.state = 'play';
        G.audio.play('go');
        G.fx.banner('СТАРТ!', { sub: net.MODES[m.mode].name + (m.mode === 'target' ? ': ' + m.target + ' риб' : ''), c: '#63d471', life: 1.6 });
      }
      return;
    }
    if (m.phase === 'ending') { if (now >= m.endAt) finishMatch(); return; }
    if (m.phase !== 'play') return;
    const timeUp = net.remaining() <= 0;
    let targetHit = false;
    if (m.mode === 'target') targetHit = net.standings().some((r) => r.ok && r.n >= m.target);
    // фініш: ще 1,5 с, щоб останні результати встигли дійти до всіх
    if (timeUp || targetHit) { m.phase = 'ending'; m.endAt = now + 1500; G.fx.banner('ФІНІШ!', { sub: 'Рахуємо результати…', c: '#ffd23f', life: 1.5 }); G.audio.play('go'); }
  };

  function finishMatch() {
    const m = net.match;
    m.phase = 'results';
    const rows = net.standings();
    const elapsed = net.elapsed();
    net.results = { m: Object.assign({}, m), rows, elapsed };
    const s = SV();
    s.mp.played++;
    const valid = rows.filter((r) => r.ok);
    const won = valid.length >= 2 && valid[0].isMe && (valid[1] ? valid[0].n + valid[0].g !== valid[1].n + valid[1].g : true);
    if (won) s.mp.wins++;
    net.results.won = won;
    net.results.place = valid.findIndex((r) => r.isMe) + 1;
    G.game.giveCase(won ? 'gold' : 'wood', true);
    net.results.prize = won ? 'gold' : 'wood';
    if (net.room) net.room.presence({ st: 'done' });
    endMatchLocal(false);
    G.game.checkAch();
    G.save.write();
    G.audio.play(won ? 'level' : 'catch');
    G.ui.showResults(net.results);
  }
  function endMatchLocal(silent) {
    net.match = null;
    G.game.match = null;
    if (G.game.state !== 'title') {
      G.input.reset();
      G.game.enter(SV().loc || net.prevLoc || 'river', { quiet: silent });
    }
    net.state = net.room ? 'lobby' : 'idle';
    // статус 'done' лишається до наступного матчу, щоб інші бачили наш фінальний рахунок
    if (net.room) net.room.presence({ ready: net.amHost() });
  }
  net.setReady = (v) => { if (net.room) net.room.presence({ ready: !!v }); };
  net.setNick = (v) => {
    const n = SEC.cleanNick(v);
    if (!n) return '';
    SV().nick = n;
    G.save.write();
    if (net.room) net.room.presence({ nick: n });
    return n;
  };
})();

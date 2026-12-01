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
  // один спільний запит, навіть якщо detect() викликали кілька разів поспіль
  let detectP = null;
  net.detect = () => detectP || (detectP = detectNow().then((k) => { net.detected = true; return k; }));
  const detectNow = async () => {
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
  // Сервер у домашній Wi-Fi. Уміє:
  //  - перепідключатися (телефон заснув, Wi-Fi «моргнув»): 30 с пробуємо повернутися з тим самим токеном;
  //  - рахувати різницю годинників із сервером (пінг-понг), щоб старт матчу був одночасним;
  //  - показувати якість зв'язку (затримка в мс).
  const GRACE = 30000;
  function wsRoom(code, mode) {
    return new Promise((resolve, reject) => {
      const url = (location.protocol === 'https:' ? 'wss://' : 'ws://') + location.host + '/ws';
      const peers = new Map();
      const listeners = new Set();
      let ws = null, me = null, tok = null, mine = {}, sendT = null, pending = null, ready = false, closed = false;
      let lostAt = 0, retryT = null, pingN = 0, pongWait = null;
      const sent = new Map(), samples = [];
      let snap = [];
      const rebuild = () => { snap = Object.freeze(Array.from(peers.values()).map((p) => Object.freeze(Object.assign({}, p)))); listeners.forEach((fn) => fn({ peers: snap })); };
      const status = () => api.status;
      const setStatus = (st) => { if (api.status === st) return; api.status = st; if (net.onStatus) net.onStatus(st); rebuild(); };
      const flush = () => { if (ws && ws.readyState === 1 && pending) { ws.send(JSON.stringify({ t: 'pres', p: pending })); pending = null; } };
      const api = {
        status: 'connecting', rtt: 0, off: 0,
        presence(patch) {
          // реакція — разова подія: у «свою» присутність не зберігаємо, щоб не повторилась після перепідключення
          for (const k in patch) { if (k === 're') continue; if (patch[k] === null) delete mine[k]; else mine[k] = patch[k]; }
          if (me) { const old = peers.get(me) || {}; peers.set(me, { peer: me, isMe: true, presence: Object.assign({}, mine), updatedAt: Date.now(), flag: old.flag }); rebuild(); }
          pending = Object.assign(pending || {}, patch);
          if (!sendT) sendT = setTimeout(() => { sendT = null; flush(); }, 80);
          return Promise.resolve();
        },
        peers: () => snap,
        onPeers(fn) { listeners.add(fn); setTimeout(() => fn({ peers: snap }), 0); return () => listeners.delete(fn); },
        connected: () => !!ws && ws.readyState === 1,
        serverNow: () => Date.now() + api.off,
        // перевірити зв'язок зараз (після повернення з фону)
        check() {
          if (closed) return;
          if (!ws || ws.readyState > 1) { reconnect(true); return; }
          ping();
          clearTimeout(pongWait);
          pongWait = setTimeout(() => { if (!closed && ws) { try { ws.close(); } catch (e) { /* ок */ } } }, 3500);
        },
        leave() {
          closed = true;
          clearInterval(pinger); clearTimeout(retryT); clearTimeout(pongWait);
          try { if (ws.readyState === 1) ws.send('{"t":"bye"}'); ws.close(1000); } catch (e) { /* ок */ }
          listeners.clear();
          return Promise.resolve();
        }
      };
      function ping() {
        if (!ws || ws.readyState !== 1) return;
        const i = ++pingN;
        sent.set(i, Date.now());
        if (sent.size > 20) sent.delete(sent.keys().next().value);
        ws.send(JSON.stringify({ t: 'ping', i }));
      }
      function onPong(m) {
        clearTimeout(pongWait);
        const t0 = sent.get(m.i);
        if (!t0) return;
        sent.delete(m.i);
        const now = Date.now(), rtt = now - t0;
        samples.push({ rtt, off: m.now + rtt / 2 - now });
        if (samples.length > 10) samples.shift();
        // найточніша оцінка — з найменшою затримкою
        const best = samples.reduce((a, b) => (b.rtt < a.rtt ? b : a));
        api.off = best.off;
        api.rtt = Math.round(samples.slice(-4).reduce((a, b) => a + b.rtt, 0) / Math.min(4, samples.length));
      }
      const pinger = setInterval(() => { if (!closed) ping(); }, 3000);
      function connect() {
        try { ws = new WebSocket(url); } catch (e) { fail('Не вдалося з’єднатися з сервером'); return; }
        ws.onopen = () => ws.send(JSON.stringify({ t: 'join', room: code, mode, tok }));
        ws.onmessage = (ev) => {
          let m;
          try { m = JSON.parse(ev.data); } catch (e) { return; }
          if (!m || typeof m !== 'object') return;
          if (m.t === 'welcome') {
            me = m.peer; tok = m.tok || tok;
            if (typeof m.now === 'number' && !samples.length) api.off = m.now - Date.now();
            peers.clear();
            for (const p of m.peers || []) peers.set(p.peer, { peer: p.peer, isMe: p.peer === me, presence: p.p || {}, updatedAt: Date.now(), flag: p.flag || '', away: !!p.away });
            lostAt = 0;
            setStatus('ok');
            [0, 250, 600].forEach((d) => setTimeout(ping, d));
            if (!ready) { ready = true; resolve(api); }
            else {
              // повернулись: дошлемо свою присутність повністю (раптом сервер встиг нас забути)
              pending = Object.assign({}, mine);
              if (me) peers.set(me, { peer: me, isMe: true, presence: Object.assign({}, mine), updatedAt: Date.now(), flag: (peers.get(me) || {}).flag });
              flush();
              rebuild();
            }
          } else if (m.t === 'pong') {
            onPong(m);
          } else if (m.t === 'pres' && m.peer) {
            const old = peers.get(m.peer);
            if (m.peer === me && old) { old.flag = m.flag || ''; rebuild(); return; }
            peers.set(m.peer, { peer: m.peer, isMe: m.peer === me, presence: m.p || {}, updatedAt: Date.now(), flag: m.flag || '', away: false });
            rebuild();
          } else if (m.t === 'away' && m.peer) {
            const p = peers.get(m.peer);
            if (p) { peers.set(m.peer, Object.assign({}, p, { away: true })); rebuild(); }
          } else if (m.t === 'left' && m.peer) {
            peers.delete(m.peer);
            rebuild();
          } else if (m.t === 'err') {
            const msg = String(m.msg || 'Помилка сервера').slice(0, 120);
            if (!ready) { closed = true; reject(new Error(msg)); }
            else net.err = msg;
          }
        };
        ws.onerror = () => { /* далі буде onclose */ };
        ws.onclose = () => {
          if (closed) return;
          if (!ready) { closed = true; clearInterval(pinger); reject(new Error('Сервер змагань недоступний')); return; }
          reconnect(false);
        };
      }
      function reconnect(now) {
        if (closed) return;
        if (!lostAt) lostAt = Date.now();
        setStatus('reconnecting');
        if (Date.now() - lostAt > GRACE) { fail('З’єднання з сервером втрачено'); return; }
        clearTimeout(retryT);
        retryT = setTimeout(() => { if (!closed && (!ws || ws.readyState > 1)) connect(); }, now ? 0 : 1500);
        // наступна спроба, якщо й ця не вдасться, піде з onclose
      }
      function fail(msg) {
        closed = true;
        clearInterval(pinger); clearTimeout(retryT);
        if (!ready) { reject(new Error(msg)); return; }
        setStatus('lost');
        net.err = msg;
        if (net.onLost) net.onLost(msg);
      }
      connect();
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
    else r = await wsRoom(code, role === 'host' ? 'create' : 'join');
    net.room = r;
    net.code = code;
    net.state = 'lobby';
    net.match = null;
    net.results = null;
    net.lastMatchId = null;
    await r.presence({ v: 1, nick: net.myNick(), role, j: Date.now(), ready: role === 'host', st: 'lobby', sc: { n: 0, g: 0, b: 0 }, m: null });
    seen.clear();
    feedReady = false;
    net.unsub = r.onPeers(() => onPeers());
    if (net.invite === code) net.invite = null;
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

  /* ---------- стрічка подій: улови суперників, реакції, вхід і вихід ---------- */
  const seen = new Map(); // peer → { n, re, away, nick }
  let feedReady = false;
  net.REACT = { hi: 'Привіт!', wow: 'Ого!', gg: 'Молодець!', lol: 'Ха-ха!', bite: 'Клює!', catchup: 'Я наздоганяю!' };
  let lastReact = 0;
  net.react = (k) => {
    if (!net.room || !net.REACT[k]) return false;
    const now = Date.now();
    if (now - lastReact < 1500) return false;
    lastReact = now;
    net.room.presence({ re: { k, t: now } });
    if (G.ui.feed) G.ui.feed('Ти: ' + net.REACT[k], 'me');
    return true;
  };
  function feedEvents() {
    if (!G.ui.feed) return;
    const ps = net.peers();
    const m = net.match;
    const ids = new Set();
    for (const p of ps) {
      ids.add(p.peer);
      if (p.isMe) continue;
      const pr = p.presence, nick = net.nickOf(p);
      const sc = pr.sc || { n: 0 };
      const re = pr.re && net.REACT[pr.re.k] ? pr.re : null;
      const old = seen.get(p.peer);
      if (!old) {
        seen.set(p.peer, { n: sc.n || 0, re: re ? re.t : 0, away: !!p.away, nick });
        // хто вже був у кімнаті, коли ми зайшли, — без повідомлень; нові — з привітанням
        if (feedReady) G.ui.feed(nick + ' в кімнаті', 'join');
        continue;
      }
      if (m && pr.mid === m.id && (sc.n || 0) > old.n) {
        const sp = G.FISH[pr.last];
        G.ui.feed(nick + ': ' + (sp ? sp.name : 'риба') + (pr.lw ? ' ' + U.fmtW(pr.lw / 1000) : ''), 'catch');
      }
      if (re && re.t !== old.re) G.ui.feed(nick + ': ' + net.REACT[re.k], 'react');
      if (!!p.away !== old.away) G.ui.feed(nick + (p.away ? ' — немає зв’язку…' : ' повернувся'), p.away ? 'away' : 'join');
      Object.assign(old, { n: sc.n || 0, re: re ? re.t : old.re, away: !!p.away, nick });
    }
    for (const [id, o] of seen) if (!ids.has(id)) { seen.delete(id); G.ui.feed(o.nick + ' вийшов', 'away'); }
    if (net.me()) feedReady = true;
  }

  function onPeers() {
    feedEvents();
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
    // старт за годинником сервера — всі телефони почнуть одночасно
    if (net.kind === 'ws' && net.room.serverNow) m.at = Math.round(net.room.serverNow() + START_DELAY);
    net.room.presence({ m, mid: m.id, st: 'play', sc: { n: 0, g: 0, b: 0 } });
  };
  // Сервер задає момент старту своїм годинником (m.at); переводимо в місцевий час.
  // Без сервера (кімнати claude.ai) — відлік від моменту, коли пристрій побачив команду.
  function startTime(m, seenAt) {
    const local = seenAt + START_DELAY;
    if (net.kind !== 'ws' || !m.at || !net.room || !net.room.serverNow) return local;
    const t = m.at - (net.room.serverNow() - Date.now());
    return Math.abs(t - local) < 20000 ? t : local;
  }
  function startMatchLocal(m, seenAt) {
    if (!m || !G.LOCS[m.loc]) return;
    net.lastMatchId = m.id;
    net.match = {
      id: m.id, mode: net.MODES[m.mode] ? m.mode : 'count', dur: U.clamp(+m.dur || 180, 60, 600), target: U.clamp(+m.target || 5, 3, 20),
      loc: m.loc, fair: m.fair !== false, seed: (+m.seed || 1) >>> 0, clock: U.clamp(+m.clock || 0.35, 0, 0.99),
      startAt: startTime(m, seenAt), phase: 'countdown', my: { n: 0, g: 0, b: 0 }, lastCount: 6
    };
    net.state = 'countdown';
    if (!net.amHost()) net.room.presence({ st: 'play', mid: m.id, sc: { n: 0, g: 0, b: 0 } });
    net.prevLoc = SV().loc;
    G.ui.closeAll();
    G.game.match = net.match;
    G.game.enter(net.match.loc, { seed: net.match.seed, clock: net.match.clock, quiet: true });
    G.ui.updateHud();
    wake(true);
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
    net.room.presence({ sc: { n: m.my.n, g: m.my.g, b: m.my.b }, last: rec.sp.id, lw: gr });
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
      return { peer: p.peer, isMe: p.isMe, away: !!p.away, nick: net.nickOf(p), n: ck.n, g: ck.g, b: ck.b, ok: !flagged, why: ck.why || (p.flag ? 'сервер: ' + p.flag : '') };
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
    if (G.music) G.music.jingle(won ? 'win' : 'lose');
    G.ui.showResults(net.results);
  }
  function endMatchLocal(silent) {
    wake(false);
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

  /* ---------- зв'язок і екран ---------- */
  net.status = () => (net.room && net.room.status) || (net.room ? 'ok' : 'none');
  net.ping = () => (net.room && net.room.rtt) || 0;
  net.onStatus = (st) => {
    if (st === 'reconnecting') G.ui.feed && G.ui.feed('Зв’язок перервався — підключаюсь знову…', 'away');
    else if (st === 'ok' && net.wasLost) G.ui.feed && G.ui.feed('Зв’язок відновлено', 'join');
    net.wasLost = st !== 'ok';
    if (G.ui.renderNet) G.ui.renderNet();
    if (G.ui.updateMatchHud) G.ui.updateMatchHud();
  };
  net.onLost = (msg) => {
    G.ui.toast('Немає зв’язку', msg + '. Перевір Wi-Fi і зайди в кімнату знову.', 'users');
    net.leave().then(() => G.ui.renderNet && G.ui.renderNet());
  };
  // повернулися з фону (екран погас, перемикались на іншу програму) — одразу перевіряємо зв'язок
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'visible' && net.room && net.room.check) net.room.check();
    if (document.visibilityState === 'visible' && net.match) wake(true);
  });
  window.addEventListener('online', () => { if (net.room && net.room.check) net.room.check(); });
  // не даємо екрану згаснути під час матчу (де браузер дозволяє)
  let lock = null;
  function wake(on) {
    try {
      if (on && !lock && navigator.wakeLock && document.visibilityState === 'visible') navigator.wakeLock.request('screen').then((l) => { lock = l; l.addEventListener('release', () => { lock = null; }); }, () => {});
      else if (!on && lock) { lock.release(); lock = null; }
    } catch (e) { /* немає підтримки */ }
  }

  /* ---------- Wi-Fi: список кімнат, адреса для запрошення, QR ---------- */
  // ?room=abcd у посиланні — запрошення в кімнату (з QR-коду друга)
  try {
    const q = new URLSearchParams(location.search).get('room');
    const c = q ? SEC.cleanCode(q) : '';
    if (c.length >= 4) net.invite = c;
  } catch (e) { /* ок */ }
  const getJSON = async (u) => {
    const ctl = new AbortController();
    const to = setTimeout(() => ctl.abort(), 2500);
    try { const r = await fetch(u, { signal: ctl.signal, cache: 'no-store' }); return r.ok ? await r.json() : null; } catch (e) { return null; } finally { clearTimeout(to); }
  };
  net.rooms = [];
  net.fetchRooms = async () => {
    if (net.kind !== 'ws') return [];
    const j = await getJSON('api/rooms');
    net.rooms = j && Array.isArray(j.rooms) ? j.rooms.slice(0, 30).map((r) => ({
      code: SEC.cleanCode(String(r.code || '')), host: SEC.cleanNick(String(r.host || '')) || 'Рибалка',
      n: U.clamp(+r.n || 0, 0, 99), max: U.clamp(+r.max || 8, 1, 99), play: !!r.play
    })).filter((r) => r.code.length >= 4) : [];
    return net.rooms;
  };
  let infoP = null;
  // адреса гри в локальній мережі (localhost з телефона не відкриється, тому беремо IP від сервера)
  net.baseUrl = async () => {
    const here = location.origin;
    if (!/^(localhost|127\.|\[::1\])/.test(location.hostname)) return here;
    if (!infoP) infoP = getJSON('api/info');
    const j = await infoP;
    const u = j && Array.isArray(j.urls) && j.urls.find((x) => /^http:\/\/[\d.]+:\d+$/.test(x));
    return u || here;
  };
  net.inviteUrl = async () => (net.code ? (await net.baseUrl()) + '/?room=' + encodeURIComponent(net.code) : '');
  let qrLib = null;
  const qrCache = new Map();
  net.qr = async (text) => {
    if (qrCache.has(text)) return qrCache.get(text);
    if (!window.qrcode) {
      if (!qrLib) qrLib = new Promise((res, rej) => { const sc = document.createElement('script'); sc.src = 'js/vendor/qrcode.js'; sc.onload = res; sc.onerror = rej; document.head.appendChild(sc); });
      try { await qrLib; } catch (e) { qrLib = null; return ''; }
    }
    try {
      const q = window.qrcode(0, 'M');
      q.addData(text);
      q.make();
      const url = q.createDataURL(4, 2);
      qrCache.set(text, url);
      return url;
    } catch (e) { return ''; }
  };
})();

'use strict';
/* =========================================================
   HEGEMON: sieć (dobieranie graczy + połączenia WebRTC)
   Serwer (/api/mp) tylko zapoznaje przeglądarki ze sobą.
   Gra płynie kanałem danych prosto między graczami:
   gospodarz liczy symulację, reszta wysyła rozkazy.
   ========================================================= */
(() => {
  const API = '/api/mp';
  const rid = () => Math.random().toString(36).slice(2, 10);
  const cid = (rid() + rid()).replace(/[^a-z0-9]/g, '').slice(0, 16).padEnd(10, '0');
  const CHUNK = 15000;
  const sleep = ms => new Promise(r => setTimeout(r, ms));

  let ice = null, code = null, mode = null, isHost = false, open = false, hbOn = false, gen = 0;
  const peers = new Map(); // cid -> { pc, dc, parts, last }
  const H = { cid, on: {}, get code() { return code; }, get host() { return isHost; }, get mode() { return mode; }, peers };
  const emit = (e, ...a) => { const f = H.on[e]; if (f) try { f(...a); } catch (err) { console.error(err); } };

  async function api(a, body) {
    let r;
    try {
      r = await fetch(`${API}?a=${a}`, body ? { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ ...body, cid }) } : { cache: 'no-store' });
    } catch (e) { throw new Error(navigator.onLine === false ? 'offline' : 'noapi'); }
    let j = null; try { j = await r.json(); } catch (e) { throw new Error(r.status === 404 ? 'noapi' : 'server'); }
    if (j && j.error && (!r.ok || a === 'join')) throw new Error(j.error);
    if (!r.ok) throw new Error('server');
    return j;
  }
  async function getIce() {
    if (ice) return ice;
    try { ice = (await api('ice')).ice; } catch (e) { if (e.message === 'noapi' || e.message === 'offline') throw e; ice = [{ urls: 'stun:stun.l.google.com:19302' }]; }
    return ice;
  }
  function gather(pc, ms = 3000) {
    return new Promise(res => {
      if (pc.iceGatheringState === 'complete') return res();
      let t = setTimeout(res, ms), got = 0;
      pc.addEventListener('icegatheringstatechange', () => { if (pc.iceGatheringState === 'complete') { clearTimeout(t); res(); } });
      // gdy mamy już kandydata z serwera STUN/TURN, nie czekamy do końca
      pc.addEventListener('icecandidate', e => { if (e.candidate && /typ (srflx|relay)/.test(e.candidate.candidate) && !got++) { clearTimeout(t); t = setTimeout(res, 400); } });
    });
  }

  /* ---------- kanał danych ---------- */
  function wire(pid, pc, dc) {
    const P = { pc, dc, parts: new Map(), last: performance.now(), open: false };
    peers.set(pid, P);
    dc.binaryType = 'arraybuffer';
    dc.onopen = () => { P.open = true; P.last = performance.now(); emit('peer', pid); };
    dc.onmessage = e => {
      P.last = performance.now();
      let s = e.data; if (typeof s !== 'string') return;
      if (s.charCodeAt(0) === 35) { // '#': kawałek dużej wiadomości
        const a = s.indexOf('|'), b = s.indexOf('|', a + 1), c = s.indexOf('|', b + 1);
        const id = s.slice(1, a), k = +s.slice(a + 1, b), n = +s.slice(b + 1, c);
        let L = P.parts.get(id); if (!L) { L = []; P.parts.set(id, L); }
        L[k] = s.slice(c + 1);
        if (L.filter(x => x != null).length < n) return;
        P.parts.delete(id); s = L.join('');
      }
      let m; try { m = JSON.parse(s); } catch (err) { return; }
      emit('msg', pid, m);
    };
    const gone = () => { if (!peers.has(pid) || peers.get(pid) !== P) return; peers.delete(pid); try { pc.close(); } catch (e) { } emit('leave', pid); };
    dc.onclose = gone;
    pc.onconnectionstatechange = () => { if (pc.connectionState === 'failed' || pc.connectionState === 'closed') gone(); };
    return P;
  }
  function sendRaw(P, s) {
    if (!P || !P.open || P.dc.readyState !== 'open') return false;
    try {
      if (s.length <= CHUNK) { P.dc.send(s); return true; }
      const id = rid(), n = Math.ceil(s.length / CHUNK);
      for (let k = 0; k < n; k++) P.dc.send(`#${id}|${k}|${n}|${s.slice(k * CHUNK, (k + 1) * CHUNK)}`);
      return true;
    } catch (e) { return false; }
  }
  H.send = (pid, obj) => sendRaw(peers.get(pid), typeof obj === 'string' ? obj : JSON.stringify(obj));
  H.broadcast = obj => { const s = JSON.stringify(obj); for (const P of peers.values()) sendRaw(P, s); };
  H.drop = pid => { const P = peers.get(pid); if (!P) return; peers.delete(pid); try { P.dc.close(); P.pc.close(); } catch (e) { } };
  H.buffered = pid => { const P = peers.get(pid); return P && P.dc ? P.dc.bufferedAmount : 0; };

  /* ---------- gospodarz ---------- */
  async function hostLoop(g) {
    hbOn = true;
    while (hbOn && g === gen) {
      try {
        const r = await api('hb', { code, open, n: peers.size + 1 });
        if (r.error === 'gone') { emit('error', 'gone'); break; }
        for (const o of r.offers || []) acceptOffer(o, g);
      } catch (e) { emit('status', 'net'); }
      await sleep(open ? 1300 : 2500);
      if (!open && hbOn) { hbOn = false; break; }
    }
  }
  async function acceptOffer({ cid: rc, sdp }, g) {
    if (peers.has(rc) || g !== gen) return;
    try {
      const pc = new RTCPeerConnection({ iceServers: await getIce() });
      pc.ondatachannel = e => wire(rc, pc, e.channel);
      await pc.setRemoteDescription({ type: 'offer', sdp });
      await pc.setLocalDescription(await pc.createAnswer());
      await gather(pc);
      if (g !== gen) { pc.close(); return; }
      await api('answer', { code, to: rc, sdp: pc.localDescription.sdp });
    } catch (e) { console.warn('offer', e); }
  }
  async function startHost(c, m) {
    code = c; mode = m; isHost = true; open = true;
    const g = ++gen; emit('room', { code, mode, host: true });
    hostLoop(g);
  }

  /* ---------- gracz dołączający ---------- */
  async function joinRoom(c, g) {
    const j = await api('join', { code: c });
    code = c; mode = j.mode; isHost = false;
    const pc = new RTCPeerConnection({ iceServers: await getIce() });
    const dc = pc.createDataChannel('g', { ordered: true });
    const P = wire('host', pc, dc);
    await pc.setLocalDescription(await pc.createOffer());
    await gather(pc);
    if (g !== gen) { pc.close(); throw new Error('cancel'); }
    await api('offer', { code, sdp: pc.localDescription.sdp });
    emit('room', { code, mode, host: false });
    const t0 = performance.now();
    while (g === gen && performance.now() - t0 < 30000) {
      await sleep(700);
      const r = await api('poll', { code });
      if (r.sdp) { await pc.setRemoteDescription({ type: 'answer', sdp: r.sdp }); break; }
      if (!r.room) throw new Error('none');
    }
    if (g !== gen) throw new Error('cancel');
    if (!pc.remoteDescription) throw new Error('timeout');
    const t1 = performance.now();
    while (!P.open && g === gen && performance.now() - t1 < 15000) await sleep(150);
    if (!P.open) { H.drop('host'); throw new Error('p2p'); }
  }

  /* ---------- publiczne ---------- */
  H.quick = async m => {
    H.leave(); const g = gen;
    emit('status', 'search');
    for (let t = 0; t < 3; t++) {
      const r = await api('quick', { mode: m });
      if (g !== gen) return;
      if (r.host) return startHost(r.code, m);
      try { await joinRoom(r.code, g); return; } catch (e) { if (e.message === 'cancel' || g !== gen) return; if (e.message === 'p2p') throw e; await sleep(300); }
    }
    throw new Error('busy');
  };
  H.create = async m => {
    H.leave();
    const r = await api('create', { mode: m });
    return startHost(r.code, m);
  };
  H.join = async c => {
    H.leave(); const g = gen;
    c = String(c || '').toUpperCase().replace(/[^A-Z0-9]/g, '');
    await joinRoom(c, g);
  };
  H.lock = () => { // gra startuje: pokój znika z wyszukiwarki
    if (!isHost || !open) return;
    open = false; const c = code;
    api('close', { code: c }).catch(() => { });
  };
  H.leave = () => {
    gen++; hbOn = false;
    if (isHost && code && open) api('close', { code }).catch(() => { });
    open = false;
    for (const pid of [...peers.keys()]) H.drop(pid);
    code = null; isHost = false;
  };
  H.stale = ms => { const t = performance.now(), L = []; for (const [pid, P] of peers) if (P.open && t - P.last > ms) L.push(pid); return L; };
  addEventListener('pagehide', () => { if (isHost && code && open) try { navigator.sendBeacon && navigator.sendBeacon(`${API}?a=close`, new Blob([JSON.stringify({ cid, code })], { type: 'application/json' })); } catch (e) { } });
  window.HNet = H;
})();

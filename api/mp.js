// Hegemon: dobieranie graczy i sygnalizacja WebRTC (funkcja serverless Vercel).
// Sama rozgrywka idzie bezpośrednio między przeglądarkami (WebRTC), serwer tylko je ze sobą łączy.
// Baza: Upstash Redis (REST). Bez zmiennych środowiskowych działa pamięć procesu (tylko lokalnie).

const KV_URL = process.env.KV_REST_API_URL || process.env.UPSTASH_REDIS_REST_URL || '';
const KV_TOKEN = process.env.KV_REST_API_TOKEN || process.env.UPSTASH_REDIS_REST_TOKEN || '';
const MODES = ['coop', 'ffa', 'coopf', 'ffaf', 'coopi', 'ffai', 'coopif', 'ffaif']; // i = wyspy, f = mgła wojny (osobne kolejki)
const MAX_PLAYERS = 4;

/* ---------- magazyn ---------- */
const mem = globalThis.__hegemonMem || (globalThis.__hegemonMem = new Map());
function memGet(k) { const e = mem.get(k); if (!e) return null; if (e.exp && e.exp < Date.now()) { mem.delete(k); return null; } return e; }
function memCmd([c, k, ...a]) {
  c = c.toUpperCase();
  const ex = () => { const j = a.findIndex(x => String(x).toUpperCase() === 'EX'); return j >= 0 ? Date.now() + a[j + 1] * 1000 : 0; };
  const has = f => a.some(x => String(x).toUpperCase() === f);
  switch (c) {
    case 'GET': { const e = memGet(k); return e ? e.v : null; }
    case 'SET': {
      const e = memGet(k);
      if (has('NX') && e) return null;
      if (has('XX') && !e) return null;
      mem.set(k, { v: String(a[0]), exp: ex() }); return 'OK';
    }
    case 'DEL': { const e = memGet(k); mem.delete(k); return e ? 1 : 0; }
    case 'EXPIRE': { const e = memGet(k); if (!e) return 0; e.exp = Date.now() + a[0] * 1000; return 1; }
    case 'RPUSH': { let e = memGet(k); if (!e) { e = { v: [], exp: 0 }; mem.set(k, e); } e.v.push(...a.map(String)); return e.v.length; }
    case 'LPOP': { const e = memGet(k); if (!e || !e.v.length) return null; const n = a.length ? +a[0] : 0; if (!n) return e.v.shift(); return e.v.splice(0, n); }
  }
  throw new Error('cmd ' + c);
}
async function R(...cmd) {
  if (!KV_URL) return memCmd(cmd);
  const r = await fetch(KV_URL, { method: 'POST', headers: { Authorization: `Bearer ${KV_TOKEN}`, 'Content-Type': 'application/json' }, body: JSON.stringify(cmd) });
  const j = await r.json().catch(() => ({ error: 'kv ' + r.status }));
  if (j.error) throw new Error(String(j.error));
  return j.result;
}
const getJ = async k => { const v = await R('GET', k); try { return v ? JSON.parse(v) : null; } catch { return null; } };

/* ---------- pomocnicze ---------- */
const CODE_CH = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
const newCode = () => Array.from({ length: 5 }, () => CODE_CH[Math.floor(Math.random() * CODE_CH.length)]).join('');
const okCid = v => typeof v === 'string' && /^[a-z0-9]{8,32}$/.test(v);
const okCode = v => typeof v === 'string' && /^[A-Z0-9]{4,8}$/.test(v);
const okSdp = v => typeof v === 'string' && v.length > 20 && v.length < 30000;
const now = () => Date.now();

function iceServers() {
  const L = [{ urls: ['stun:stun.l.google.com:19302', 'stun:stun1.l.google.com:19302', 'stun:stun.cloudflare.com:3478'] }];
  if (process.env.TURN_URLS) L.push({ urls: process.env.TURN_URLS.split(',').map(s => s.trim()).filter(Boolean), username: process.env.TURN_USERNAME || '', credential: process.env.TURN_CREDENTIAL || '' });
  return L;
}
async function createRoom(cid, mode, priv) {
  for (let t = 0; t < 6; t++) {
    const code = newCode();
    const room = { code, mode, host: cid, open: 1, priv: priv ? 1 : 0, n: 1, max: MAX_PLAYERS, t: now() };
    if (await R('SET', 'hg:r:' + code, JSON.stringify(room), 'EX', 40, 'NX')) return room;
  }
  throw new Error('code');
}

/* ---------- akcje ---------- */
const A = {
  async ice() { return { ice: iceServers(), kv: !!KV_URL }; },

  // szybka gra: dołącz do czekającego pokoju albo załóż nowy i czekaj na innych
  async quick({ cid, mode }) {
    if (!MODES.includes(mode)) throw new Error('mode');
    const q = 'hg:q:' + mode;
    for (let t = 0; t < 4; t++) {
      const code = await R('GET', q);
      if (code) {
        const room = await getJ('hg:r:' + code);
        if (room && room.open && room.n < room.max && room.host !== cid && now() - room.t < 15000) return { code, host: false, mode };
        if (!room) await R('DEL', q);
      }
      const room = await createRoom(cid, mode, false);
      if (await R('SET', q, room.code, 'EX', 15, 'NX')) return { code: room.code, host: true, mode };
      await R('DEL', 'hg:r:' + room.code); // ktoś nas wyprzedził: dołącz do jego pokoju
    }
    throw new Error('busy');
  },

  // prywatny pokój z kodem
  async create({ cid, mode }) {
    if (!MODES.includes(mode)) throw new Error('mode');
    const room = await createRoom(cid, mode, true);
    return { code: room.code, host: true, mode };
  },

  async join({ code }) {
    if (!okCode(code)) return { error: 'none' };
    const room = await getJ('hg:r:' + code);
    if (!room) return { error: 'none' };
    if (!room.open) return { error: 'closed' };
    if (room.n >= room.max) return { error: 'full' };
    return { ok: 1, mode: room.mode };
  },

  // gospodarz co ~1,5 s: odświeża pokój i odbiera oferty połączeń
  async hb({ cid, code, open, n }) {
    if (!okCode(code)) throw new Error('code');
    const room = await getJ('hg:r:' + code);
    if (!room || room.host !== cid) return { error: 'gone', offers: [] };
    room.open = open ? 1 : 0; room.n = Math.max(1, Math.min(room.max, n | 0)); room.t = now();
    await R('SET', 'hg:r:' + code, JSON.stringify(room), 'EX', 40);
    const q = 'hg:q:' + room.mode;
    if (!room.priv) {
      if (room.open && room.n < room.max) { const cur = await R('GET', q); if (!cur || cur === code) await R('SET', q, code, 'EX', 15); }
      else if ((await R('GET', q)) === code) await R('DEL', q);
    }
    let offers = await R('LPOP', 'hg:o:' + code, 8);
    if (offers && !Array.isArray(offers)) offers = [offers];
    return { offers: (offers || []).map(s => { try { return JSON.parse(s); } catch { return null; } }).filter(Boolean) };
  },

  async offer({ cid, code, sdp }) {
    if (!okCode(code) || !okSdp(sdp)) throw new Error('bad');
    await R('RPUSH', 'hg:o:' + code, JSON.stringify({ cid, sdp }));
    await R('EXPIRE', 'hg:o:' + code, 60);
    return { ok: 1 };
  },

  async answer({ cid, code, to, sdp }) {
    if (!okCode(code) || !okCid(to) || !okSdp(sdp)) throw new Error('bad');
    const room = await getJ('hg:r:' + code);
    if (!room || room.host !== cid) throw new Error('host');
    await R('SET', `hg:a:${code}:${to}`, sdp, 'EX', 60);
    return { ok: 1 };
  },

  async poll({ cid, code }) {
    if (!okCode(code)) throw new Error('code');
    const k = `hg:a:${code}:${cid}`, sdp = await R('GET', k);
    if (sdp) await R('DEL', k);
    return { sdp: sdp || null, room: !!(await R('GET', 'hg:r:' + code)) };
  },

  async close({ cid, code }) {
    if (!okCode(code)) return { ok: 1 };
    const room = await getJ('hg:r:' + code);
    if (room && room.host === cid) {
      await R('DEL', 'hg:r:' + code);
      if ((await R('GET', 'hg:q:' + room.mode)) === code) await R('DEL', 'hg:q:' + room.mode);
    }
    return { ok: 1 };
  },
};

export default async function handler(req, res) {
  res.setHeader('Cache-Control', 'no-store');
  try {
    let body = req.body;
    if (typeof body === 'string') { try { body = JSON.parse(body || '{}'); } catch { body = {}; } }
    body = body || {};
    const q = req.query || {}, a = String(q.a || body.a || '');
    if (!A[a]) return res.status(404).json({ error: 'unknown' });
    if (a !== 'ice' && !okCid(body.cid)) return res.status(400).json({ error: 'cid' });
    if (!KV_URL && process.env.VERCEL && a !== 'ice') return res.status(503).json({ error: 'nokv' });
    const out = await A[a](body);
    return res.status(200).json(out);
  } catch (e) {
    return res.status(500).json({ error: String((e && e.message) || e) });
  }
}

// REST routes for the Firebase backend, mirroring server/multi.js paths so the
// Netlify `_redirects` proxy can forward /api/* unchanged:
//   GET  /status                     -> { ok, mode:'firebase', proto, contentHash, ... }
//   GET  /stars                      -> { stars } (GitHub, cached in memory)
//   POST /farms                      -> { id, secret }         (create a farm)
//   GET  /f/:id/status               -> farm status for a key holder
//   POST /f/:id/invite                -> { token, expiresAt }   (member only)
//   POST /f/:id/rekey                 -> { pid, token, expiresAt } (member -> other farmer)
//   POST /f/:id/delete                -> { ok }                 (any member)
//   POST /ideas, /privacy             -> { id }                 (stored in Firestore)
//   POST /telemetry                   -> { ok }
//   everything under /f/:id/harness   -> { ok:false }           (mods are not ported)
//   POST /hello /act /leave /presence /social  (the socket transport's calls)
'use strict';
const { db, rtdb, readJson, sendJson, sha256, newSecret, newInviteToken,
  newFarmId, FARM_ID_RE, farmTag, unpack } = require('./common');
const { farmRef, readFarm, withFarm, createFarmDoc, deleteFarm } = require('./store');
const { hydrate, packRuntime, changed } = require('./runtime');
const { readPresence, clearPresence } = require('./presence');
const { handleHello, makeCtx, MF_ERR, INVITE_TTL_MS, REJOIN_TTL_MS } = require('./session');
const { handleAct } = require('./acts');
const { handlePresence, handleSocial, handleLeave } = require('./social');
const { emitDeltas } = require('./session');
const { MSG, ERR, PROTOCOL_VERSION } = require('../vendor/shared/net/protocol.js');
const { CONTENT_HASH } = require('../vendor/shared/content/index.js');
const { RULES_VERSION } = require('../vendor/shared/rules/version.js');
const { PLAYER_SLOTS } = require('../vendor/shared/content/config.js');

const TTL_DAYS = 7;
const log = { info() {}, warn() {}, error(...a) { console.error('[api]', ...a); } };

// ---- tiny per-instance rate limiters (approximation of server/multi.js) ----
function limiter(rule) {
  const hits = new Map();
  return (key) => {
    const now = Date.now();
    const win = rule[0];
    let arr = hits.get(key);
    if (!arr) { if (hits.size > 50000) hits.clear(); arr = []; hits.set(key, arr); }
    while (arr.length && arr[0] <= now - win) arr.shift();
    if (arr.length >= rule[1]) return false;
    arr.push(now);
    return true;
  };
}
const createLimit = limiter([60 * 60_000, 10]);       // farms per hour per ip (per instance)
const farmLimit = limiter([60_000, 120]);             // /f/* lookups per ip
const inviteLimit = limiter([60 * 60_000, 30]);
const rekeyLimit = limiter([60 * 60_000, 10]);
const ideaLimit = limiter([60_000, 5]);
const privacyLimit = limiter([60 * 60_000, 5]);

const ipOf = (req) => String(req.headers['x-forwarded-for'] || '').split(',')[0].trim()
  || req.socket?.remoteAddress || 'unknown';

/** Authorization: Bearer <secret> or body.secret (farm.js sends both). */
const keyOf = (req, body) => {
  const h = req.headers.authorization;
  if (typeof h === 'string' && h.startsWith('Bearer ')) return h.slice(7);
  return body && typeof body.secret === 'string' ? body.secret : null;
};

const validTz = (tz) => (typeof tz === 'string' && tz.length <= 64 && /^[A-Za-z0-9_+\-/]+$/.test(tz) ? tz : null);

// ---- farm lifecycle -------------------------------------------------------

async function handleCreateFarm(req, res, body) {
  const ip = ipOf(req);
  if (!createLimit(ip)) return sendJson(res, 429, { error: 'RATE', retryAfter: 3600 });
  // A soft cap on total farms: count is approximate (per-instance), the real
  // bound is Firestore cost — 10k farms is already far beyond this game's scale.
  const id = newFarmId();
  const secret = newSecret();
  const now = Date.now();
  const meta = {
    v: 1, id, createdAt: now, lastSeenAt: now, members: 0,
    tz: validTz(body && body.tz),
    reserve: { slot: 'p1', hash: sha256(secret) },
    invite: null, pastInvites: [], rejoin: {}, pastRejoins: [], revoked: [],
    keyIndex: {},
  };
  await createFarmDoc(id, meta);
  log.info('farm created', { farm: farmTag(id) });
  return sendJson(res, 201, { id, secret });
}

/** Member check for /f/:id/* routes: returns { meta, grant } or sends the error. */
async function memberCheck(req, res, id, body = {}) {
  if (!FARM_ID_RE.test(String(id))) { sendJson(res, 404, { ok: false, error: 'NOT_FOUND' }); return null; }
  if (!farmLimit(ipOf(req))) { sendJson(res, 429, { error: 'RATE' }); return null; }
  const key = keyOf(req, body);
  if (!key) { sendJson(res, 401, { error: 'AUTH' }); return null; }
  const data = await readFarm(id);
  if (!data) { sendJson(res, 404, { ok: false, error: 'NOT_FOUND' }); return null; }
  // Cheap path: keyIndex (hash -> pid) covers member secrets only.
  const idx = data.meta && data.meta.keyIndex;
  let pid = idx && idx[sha256(key)];
  if (!pid) {
    // Creator / invite / rejoin keys are not member grants; only members may
    // call these routes (same as the socket server's grantOf().kind === 'member').
    sendJson(res, 403, { error: 'AUTH' });
    return null;
  }
  return { data, pid };
}

async function handleFarmStatus(req, res, id, join = null) {
  if (!FARM_ID_RE.test(String(id))) return sendJson(res, 404, { ok: false, error: 'NOT_FOUND' });
  if (!farmLimit(ipOf(req))) return sendJson(res, 429, { error: 'RATE' });
  const data = await readFarm(id);
  if (!data) return sendJson(res, 404, { ok: false, error: 'NOT_FOUND' });
  const meta = data.meta || {};
  const out = {
    ok: true, id, ttlDays: TTL_DAYS, slots: 2,
    full: (meta.members || 0) + (meta.reserve ? 1 : 0) >= 2,
  };
  const key = keyOf(req, {});
  if (key) {
    // member secret -> member info; creator secret -> creator flag; anything
    // else gets the invite/rejoin state from a hydrated runtime (rare path).
    const idx = meta.keyIndex || {};
    const h = sha256(key);
    if (idx[h]) { out.member = true; out.pid = idx[h]; out.waiting = waitingOf(meta); }
    else if (meta.reserve && meta.reserve.hash === h) { out.creator = true; }
    else {
      const presence = await readPresence(id);
      const view = { meta, chat: data.chat || [],
        kv: data.kv ? { stateGz: data.kv.stateGz, serverGz: data.kv.serverGz } : null };
      const rt = hydrate(view, { presence });
      const ctx = makeCtx(rt, presence);
      const g = ctx.grantOf(key);
      if (g && g.kind === 'member') { out.member = true; out.pid = g.pid; out.waiting = waitingOf(meta); }
      if (g && g.kind === 'creator') out.creator = true;
      if (join) { const inv = ctx.inviteState(join); out.invite = inv ?? 'invalid'; }
    }
  }
  return sendJson(res, 200, out);
}

function safePlayers(stateGz) {
  try {
    const snap = unpack(stateGz);
    return Object.keys((snap.state || snap).players || {});
  } catch { return []; }
}

const waitingOf = (meta) => {
  const open = meta.rejoin && typeof meta.rejoin === 'object' ? meta.rejoin : {};
  const now = Date.now();
  const out = {};
  for (const slot of PLAYER_SLOTS) {
    const e = open[slot];
    if (e && now < e.exp) out[slot] = { at: e.at, exp: e.exp, by: e.by };
  }
  return out;
};

async function handleInvite(req, res, id, body) {
  const mc = await memberAuth(req, res, id, body);
  if (!mc) return;
  const { data, pid } = mc;
  const meta = data.meta;
  if ((meta.members || 0) + (meta.reserve ? 1 : 0) >= 2) {
    return sendJson(res, 409, { error: 'FULL' });
  }
  if (!inviteLimit(ipOf(req))) return sendJson(res, 429, { error: 'RATE' });
  const token = newInviteToken();
  const at = Date.now();
  const exp = at + INVITE_TTL_MS;
  meta.pastInvites = [...(Array.isArray(meta.pastInvites) ? meta.pastInvites : []),
    ...(meta.invite ? [meta.invite.hash] : [])].slice(-8);
  meta.invite = { hash: sha256(token), at, exp, by: pid };
  await farmRef(id).set({ meta }, { merge: true });
  return sendJson(res, 201, { token, expiresAt: exp });
}

async function handleRekey(req, res, id, body) {
  const mc = await memberAuth(req, res, id, body);
  if (!mc) return;
  const { pid: by } = mc;
  if (!rekeyLimit(ipOf(req))) return sendJson(res, 429, { error: 'RATE' });
  const slot = body && typeof body.pid === 'string' ? body.pid : null;
  const token = newInviteToken();
  const at = Date.now();
  const exp = at + REJOIN_TTL_MS;
  const presence = await readPresence(id);
  let out = null;
  const tx = await withFarm(id, async (t, view) => {
    const rt = hydrate({ meta: view.meta, stateGz: view.kv ? view.kv.stateGz : null,
      serverGz: view.kv ? view.kv.serverGz : null }, { presence });
    rt.chat = view.chat;
    const { state, server, engine, meta } = rt;
    if (!PLAYER_SLOTS.includes(slot) || slot === by
      || !Object.hasOwn(state.players, slot) || !Object.hasOwn(state.players, by)) {
      out = { error: 'BAD' };
      return {};
    }
    const a = Object.hasOwn(server.auth, slot) ? server.auth[slot] : null;
    const old = a ? [a.tokenHash, ...(Array.isArray(a.extra) ? a.extra : [])]
      .filter((x) => typeof x === 'string' && x) : [];
    // Old keys die now (journaled `_key` with an empty auth record).
    const r = engine.system('_key', { pid: slot, what: 'new', by }, {},
      { auth: { [slot]: { tokenHash: '', extra: [] } } });
    if (!r.ok) { out = { error: r.code || ERR.INTERNAL }; return {}; }
    meta.revoked = [...(Array.isArray(meta.revoked) ? meta.revoked : []),
      ...old.map((hash) => ({ hash, pid: slot, at }))].slice(-32);
    // retire any older rejoin token for this slot, then register the new one
    const open = meta.rejoin && typeof meta.rejoin === 'object' ? { ...meta.rejoin } : {};
    if (open[slot]) {
      meta.pastRejoins = [...(Array.isArray(meta.pastRejoins) ? meta.pastRejoins : []), open[slot].hash].slice(-8);
      delete open[slot];
    }
    open[slot] = { hash: sha256(token), at, exp, by };
    meta.rejoin = open;
    const upd = { meta };
    upd.kv = packRuntime(rt).kv;
    out = { pid: slot, token, expiresAt: exp, rt };
    return upd;
  });
  if (tx.missing) return sendJson(res, 404, { ok: false, error: 'NOT_FOUND' });
  if (out.error === 'BAD') return sendJson(res, 400, { error: 'BAD_REQUEST' });
  if (out.error) return sendJson(res, 500, { error: 'INTERNAL' });
  // Tell the signed-out farmer's devices (topid filter in the transport).
  await emitDeltas(id, [{ t: MSG.DENY, code: MF_ERR.REKEYED, topid: slot }]);
  if (out.rt) await emitDeltas(id, out.rt.deltas);
  return sendJson(res, 201, { pid: slot, token, expiresAt: exp });
}

async function handleDelete(req, res, id, body) {
  const mc = await memberAuth(req, res, id, body);
  if (!mc) return;
  const { pid: by } = mc;
  // Every open screen hears DELETED, then the farm goes.
  await emitDeltas(id, [{ t: MSG.DENY, code: MF_ERR.DELETED }]);
  try {
    const pres = rtdb().ref(`farms/${id}/presence`);
    const snap = await pres.once('value');
    const jobs = Object.keys(snap.val() || {}).map((pid) => clearPresence(id, pid));
    await Promise.allSettled(jobs);
  } catch { /* best effort */ }
  try { await deleteFarm(id); } catch (err) { log.error('farm delete failed', err); }
  try { await rtdb().ref(`farms/${id}`).remove(); } catch { /* best effort */ }
  log.info('farm deleted', { farm: farmTag(id), pid: by });
  return sendJson(res, 200, { ok: true });
}

/** Shared member auth: resolves { data, pid } or sends the response and returns null. */
async function memberAuth(req, res, id, body = {}) {
  if (!FARM_ID_RE.test(String(id))) { sendJson(res, 404, { ok: false, error: 'NOT_FOUND' }); return null; }
  const key = keyOf(req, body);
  if (!key) { sendJson(res, 401, { error: 'AUTH' }); return null; }
  const data = await readFarm(id);
  if (!data) { sendJson(res, 404, { ok: false, error: 'NOT_FOUND' }); return null; }
  const idx = data.meta && data.meta.keyIndex;
  const pid = idx && idx[sha256(key)];
  if (!pid) { sendJson(res, 403, { error: 'AUTH' }); return null; }
  return { data, pid };
}

// ---- misc endpoints --------------------------------------------------------

let starsCache = { at: 0, n: null };
async function handleStars(res) {
  if (Date.now() - starsCache.at < 60 * 60_000 && starsCache.n !== null) {
    return sendJson(res, 200, { stars: starsCache.n });
  }
  try {
    const r = await fetch('https://api.github.com/repos/'
      + encodeURIComponent(process.env.GH_REPO || 'cognitionai/harvest-hollow')
      + '/stargazers?per_page=1', { headers: { 'user-agent': 'hh-firebase' } });
    const link = r.headers.get('link') || '';
    const m = /page=(\d+)>; rel="last"/.exec(link);
    const n = m ? Number(m[1]) : null;
    if (Number.isSafeInteger(n)) { starsCache = { at: Date.now(), n }; return sendJson(res, 200, { stars: n }); }
    // fallback: repo endpoint's stargazers_count needs repo meta — try it
    const r2 = await fetch('https://api.github.com/repos/'
      + encodeURIComponent(process.env.GH_REPO || 'cognitionai/harvest-hollow'),
      { headers: { 'user-agent': 'hh-firebase' } });
    const j = await r2.json();
    if (Number.isSafeInteger(j.stargazers_count)) { starsCache = { at: Date.now(), n: j.stargazers_count }; }
    return sendJson(res, 200, { stars: starsCache.n });
  } catch {
    return sendJson(res, 200, { stars: starsCache.n });
  }
}

async function handleIdea(req, res, body) {
  if (!ideaLimit(ipOf(req))) return sendJson(res, 429, { error: 'RATE', retryAfter: 60 });
  const category = String(body && body.category || 'other').slice(0, 32);
  const text = String(body && body.text || '').trim().slice(0, 4000);
  if (text.length < 3) return sendJson(res, 400, { error: 'BAD', field: 'text' });
  const id = db().collection('ideas').doc().id;
  await db().collection('ideas').doc(id).set({
    category, text, name: String(body.name || '').slice(0, 80),
    contact: String(body.contact || '').slice(0, 200), farm: body.farm || null,
    lang: body.lang || null, at: Date.now(),
  });
  return sendJson(res, 200, { id });
}

async function handlePrivacy(req, res, body) {
  if (!privacyLimit(ipOf(req))) return sendJson(res, 429, { error: 'RATE' });
  const kind = String(body && body.kind || '');
  const text = String(body && body.text || '').trim().slice(0, 8000);
  if (!text) return sendJson(res, 400, { error: 'BAD', field: 'text' });
  const id = db().collection('privacyRequests').doc().id;
  await db().collection('privacyRequests').doc(id).set({
    kind: kind.slice(0, 32), text, contact: String(body.contact || '').slice(0, 200),
    lang: body.lang || null, at: Date.now(),
  });
  return sendJson(res, 200, { id });
}

// ---- the request router -----------------------------------------------------

/**
 * @returns {Promise<{status:number, body?:object}>} — body undefined means the
 * caller already sent the response (sendJson paths return {sent:true}).
 */
async function route(req, res) {
  const u = new URL(req.url, 'http://x');
  // Tolerate a gen1-style mount: the function may see /api/<path> as well as
  // /<path> depending on how the URL was written into _redirects.
  const p = u.pathname.replace(/^\/api(?=\/|$)/, '').replace(/\/+$/, '') || '/';
  const m = req.method;

  if (m === 'OPTIONS') { sendJson(res, 204, {}); return { sent: true }; }
  if (p === '/status' && m === 'GET') {
    sendJson(res, 200, {
      ok: true, mode: 'firebase', proto: PROTOCOL_VERSION,
      rules: RULES_VERSION, contentHash: CONTENT_HASH,
      serverNow: Date.now(), ttlDays: TTL_DAYS, dev: false,
    });
    return { sent: true };
  }
  if (p === '/stars' && m === 'GET') { await handleStars(res); return { sent: true }; }
  if (p === '/farms' && m === 'POST') {
    const body = await readJson(req);
    await handleCreateFarm(req, res, body || {});
    return { sent: true };
  }
  if (p === '/ideas' && m === 'POST') { await handleIdea(req, res, await readJson(req)); return { sent: true }; }
  if (p === '/privacy' && m === 'POST') { await handlePrivacy(req, res, await readJson(req)); return { sent: true }; }
  if (p === '/telemetry' && m === 'POST') { sendJson(res, 200, { ok: true }); return { sent: true }; }

  // socket transport endpoints — every one is farm-scoped; a malformed id is a
  // missing farm, never a Firestore path error.
  const farmBody = async () => {
    const b = await readJson(req);
    return b && typeof b === 'object' ? b : {};
  };
  const badFarm = (res, obj) => { sendJson(res, 404, obj); return { sent: true }; };
  if (p === '/time' && m === 'POST') { sendJson(res, 200, { ok: true }); return { sent: true }; }
  if (p === '/hello' && m === 'POST') {
    const body = await farmBody();
    if (!FARM_ID_RE.test(String(body.farm || ''))) return badFarm(res, { msgs: [{ t: MSG.DENY, code: 'DELETED' }], close: true });
    const out = await handleHello(String(body.farm), body);
    sendJson(res, out.status, out.body);
    return { sent: true };
  }
  if (p === '/act' && m === 'POST') {
    const body = await farmBody();
    if (!FARM_ID_RE.test(String(body.farm || ''))) return badFarm(res, { msgs: [{ t: MSG.DENY, code: 'DELETED' }], close: true });
    const out = await handleAct(String(body.farm), body);
    sendJson(res, out.status, out.body);
    return { sent: true };
  }
  if (p === '/leave' && m === 'POST') {
    const body = await farmBody();
    if (!FARM_ID_RE.test(String(body.farm || ''))) return badFarm(res, { ok: false });
    const out = await handleLeave(body);
    sendJson(res, out.status, out.body);
    return { sent: true };
  }
  if (p === '/presence' && m === 'POST') {
    const body = await farmBody();
    if (!FARM_ID_RE.test(String(body.farm || ''))) return badFarm(res, { ok: false });
    const out = await handlePresence(body);
    sendJson(res, out.status, out.body);
    return { sent: true };
  }
  if (p === '/social' && m === 'POST') {
    const body = await farmBody();
    if (!FARM_ID_RE.test(String(body.farm || ''))) return badFarm(res, { ok: false });
    const out = await handleSocial(body);
    sendJson(res, out.status, out.body);
    return { sent: true };
  }

  // farm-scoped REST: /f/<id>/{status,invite,rekey,delete,harness,...}
  const fm = /^\/f\/([A-Za-z0-9_-]{6,64})(?:\/(.*))?$/.exec(p);
  if (fm) {
    const id = fm[1];
    const sub = fm[2] || '';
    if (sub === 'status' && m === 'GET') { await handleFarmStatus(req, res, id, u.searchParams.get('join')); return { sent: true }; }
    if (sub === 'invite' && m === 'POST') { await handleInvite(req, res, id, await readJson(req)); return { sent: true }; }
    if (sub === 'rekey' && m === 'POST') { await handleRekey(req, res, id, await readJson(req)); return { sent: true }; }
    if (sub === 'delete' && m === 'POST') { await handleDelete(req, res, id, await readJson(req)); return { sent: true }; }
    if (sub.startsWith('harness')) { sendJson(res, 404, { ok: false, error: 'UNAVAILABLE' }); return { sent: true }; }
    sendJson(res, 404, { ok: false, error: 'NOT_FOUND' });
    return { sent: true };
  }

  sendJson(res, 404, { error: 'not found' });
  return { sent: true };
}

module.exports = { route, handleHello, handleAct, handleLeave, handlePresence, handleSocial,
  handleCreateFarm, handleInvite, handleRekey, handleDelete, handleFarmStatus,
  memberAuth, pidOfKey: require('./social').pidOfKey, emitDeltas, log };

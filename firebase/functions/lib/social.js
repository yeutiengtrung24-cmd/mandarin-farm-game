// POST /presence, /social, /leave: the non-engine traffic.
//   presence  avatar pose -> RTDB farms/{fid}/presence/{pid} (facts + pr relay)
//   social    emote/mark/ghost/chat -> RTDB farms/{fid}/soc/{push} relay
//   chat      also appends to the farm doc's chat log (welcome.chat, cap 50)
//   leave     clears presence and journals `_seen` (the partner's "went offline")
// Auth for all of them: the member secret's hash must map to the pid in
// meta.keyIndex (built by packRuntime from server.auth on every commit).
'use strict';
const { db, rtdb, readJson, sha256 } = require('./common');
const { farmRef, withFarm } = require('./store');
const { hydrate, packRuntime, changed } = require('./runtime');
const { readPresence, writePresence, clearPresence } = require('./presence');
const { emitDeltas } = require('./session');
const { MSG, LIMITS, EMOTES, MARKS } = require('../vendor/shared/net/protocol.js');
const { WORLD_TILES } = require('../vendor/shared/content/config.js');
const { defOf } = require('../vendor/shared/content/index.js');

const MARGIN = 16;
const inWorld = (n) => Number.isFinite(n) && n >= -MARGIN && n <= WORLD_TILES + MARGIN;
const round05 = (n) => Math.round(n * 20) / 20;
const clamp = (v, lo, hi) => (v < lo ? lo : v > hi ? hi : v);

/** Per-instance social buckets: 'farm:pid:kind' -> {tokens, at}. */
const buckets = new Map();
function take(farmId, pid, kind) {
  const key = `${farmId}:${pid}:${kind}`;
  const spec = LIMITS.BUCKETS[kind] || [1, 1];
  const now = Date.now();
  let b = buckets.get(key);
  if (!b) {
    if (buckets.size >= 20000) buckets.clear();
    b = { tokens: spec[1], at: now };
    buckets.set(key, b);
  }
  b.tokens = Math.min(spec[1], b.tokens + ((now - b.at) / 1000) * spec[0]);
  b.at = now;
  if (b.tokens < 1) return false;
  b.tokens -= 1;
  return true;
}

/** pid for a member secret from meta.keyIndex, or null. */
async function pidOfKey(farmId, secret) {
  if (typeof secret !== 'string' || !secret) return null;
  const snap = await farmRef(farmId).get();
  if (!snap.exists) return null;
  const idx = snap.data().meta && snap.data().meta.keyIndex;
  if (!idx || typeof idx !== 'object') return null;
  const pid = idx[sha256(secret)];
  return typeof pid === 'string' ? pid : null;
}

/** POST /presence { farm, pid, secret, x,z,f,a,cx,cz,tool,hop,name,color } */
async function handlePresence(body) {
  const farmId = body.farm, pid = body.pid;
  if (await pidOfKey(farmId, body.secret) !== pid) return { status: 403, body: { ok: false } };
  const x = Number(body.x), z = Number(body.z);
  if (!inWorld(x) || !inWorld(z)) return { status: 400, body: { ok: false } };
  if (!take(farmId, pid, 'mv')) return { status: 429, body: { ok: false } };
  await writePresence(farmId, pid, {
    x: round05(clamp(x, -1, WORLD_TILES + 1)), z: round05(clamp(z, -1, WORLD_TILES + 1)),
    f: Number.isFinite(body.f) ? body.f : 0, a: Number.isFinite(body.a) ? body.a : 0,
    cx: inWorld(Number(body.cx)) ? round05(Number(body.cx)) : null,
    cz: inWorld(Number(body.cz)) ? round05(Number(body.cz)) : null,
    tool: typeof body.tool === 'string' ? body.tool.slice(0, 32) : null,
    hop: body.hop === true,
    name: typeof body.name === 'string' ? body.name.slice(0, 24) : null,
    color: typeof body.color === 'string' ? body.color.slice(0, 16) : null,
  });
  return { status: 200, body: { ok: true } };
}

/** POST /social { farm, pid, secret, kind: 'emote'|'mark'|'ghost'|'chat', ...payload } */
async function handleSocial(body) {
  const farmId = body.farm, pid = body.pid, kind = body.kind;
  if (await pidOfKey(farmId, body.secret) !== pid) return { status: 403, body: { ok: false } };
  const doc = { pid, kind, at: rtdb().ServerValue.TIMESTAMP };
  switch (kind) {
    case 'emote': {
      if (!take(farmId, pid, 'emote')) return { status: 429, body: { ok: false } };
      if (typeof body.id !== 'string' || !EMOTES.includes(body.id)) return { status: 400, body: { ok: false } };
      doc.id = body.id;
      break;
    }
    case 'mark': {
      if (!take(farmId, pid, 'mark')) return { status: 429, body: { ok: false } };
      if (!inWorld(Number(body.x)) || !inWorld(Number(body.z))) return { status: 400, body: { ok: false } };
      if (!MARKS.includes(body.mkind)) return { status: 400, body: { ok: false } };
      doc.x = round05(clamp(Number(body.x), -1, WORLD_TILES + 1));
      doc.z = round05(clamp(Number(body.z), -1, WORLD_TILES + 1));
      doc.mkind = body.mkind;
      break;
    }
    case 'ghost': {
      if (!take(farmId, pid, 'ghost')) return { status: 429, body: { ok: false } };
      const g = body.g;
      if (!g || typeof g !== 'object' || !inWorld(Number(g.x)) || !inWorld(Number(g.z))
        || !defOf(g.def)) return { status: 400, body: { ok: false } };
      doc.g = { def: g.def, x: round05(Number(g.x)), z: round05(Number(g.z)) };
      break;
    }
    case 'chat': {
      if (!take(farmId, pid, 'chat')) return { status: 429, body: { ok: false } };
      const text = String(body.text ?? '').slice(0, LIMITS.CHAT_MAX);
      if (!text.trim()) return { status: 400, body: { ok: false } };
      doc.text = text;
      break;
    }
    default:
      return { status: 400, body: { ok: false } };
  }
  // Live relay for every member's transport.
  await rtdb().ref(`farms/${farmId}/soc`).push().set(doc);
  // Chat persists for late joiners (welcome.chat).
  if (kind === 'chat') await appendChat(farmId, { t: MSG.CHAT, text: doc.text, pid, ts: Date.now() });
  return { status: 200, body: { ok: true } };
}

/** Append a chat line to the farm doc, capped at LIMITS.CHAT_KEPT. */
async function appendChat(farmId, msg) {
  await withFarm(farmId, async (t, view) => {
    const chat = [...(Array.isArray(view.chat) ? view.chat : []), msg]
      .slice(-LIMITS.CHAT_KEPT);
    return { chat };
  });
}

/** POST /leave { farm, pid, secret }: clear presence, journal `_seen`, pay together time. */
async function handleLeave(body) {
  const farmId = body.farm, pid = body.pid;
  if (await pidOfKey(farmId, body.secret) !== pid) return { status: 403, body: { ok: false } };
  await clearPresence(farmId, pid);
  const presence = await readPresence(farmId);
  let result = null;
  const tx = await withFarm(farmId, async (t, view) => {
    const rt = hydrate({ meta: view.meta, stateGz: view.kv ? view.kv.stateGz : null,
      serverGz: view.kv ? view.kv.serverGz : null }, { presence });
    rt.chat = view.chat;
    rt.meta.lastSeenAt = Date.now();
    // `_seen` for the leaver: lastSeenAt, stand up, pay together minutes (SV-07).
    const now = rt.clock.now();
    const ext = rt.together.system(now, { pay: true });
    const r = rt.engine.system('_seen', { pid, at: Math.min(now, now) }, ext);
    if (r.ok && ext.togetherMin) rt.together.paid(ext.togetherMin, now);
    // The leaver is offline for facts from here on.
    rt.onlinePids = rt.onlinePids.filter((p) => p !== pid);
    rt.together.setOnline(rt.onlinePids, now);
    const upd = { meta: rt.meta };
    upd.kv = packRuntime(rt, { now }).kv;
    result = { rt };
    return upd;
  });
  if (!tx.missing && result) await emitDeltas(farmId, result.rt.deltas);
  return { status: 200, body: { ok: true } };
}

module.exports = { handlePresence, handleSocial, handleLeave, pidOfKey, appendChat, take };

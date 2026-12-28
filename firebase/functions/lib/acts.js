// POST /act: one batch of player actions for a farm, inside the farm's
// Firestore transaction. Replies (rej/ack) return in the HTTP response; deltas
// are broadcast on the RTDB ev channel after commit (emitDeltas).
//
// Auth: the member secret must hash to the claimed pid's auth record.
// Rate: a per-instance token bucket approximates LIMITS.BUCKETS.act; over-budget
// acts are answered rej RATE exactly like server/router.js.
'use strict';
const { withFarm } = require('./store');
const { hydrate, packRuntime, changed } = require('./runtime');
const { readPresence } = require('./presence');
const { emitDeltas } = require('./session');
const { sha256 } = require('./common');
const { MSG, ERR, LIMITS, parseClientMessage } = require('../vendor/shared/net/protocol.js');
const { PLAYER_SLOTS } = require('../vendor/shared/content/config.js');

/** Per-instance act buckets: 'farm:pid' -> {tokens, at}. Best effort across instances. */
const buckets = new Map();
const BUCKET_MAX = 5000;
function takeAct(farmId, pid) {
  const key = `${farmId}:${pid}`;
  const [rate, burst] = LIMITS.BUCKETS.act;
  const now = Date.now();
  let b = buckets.get(key);
  if (!b) {
    if (buckets.size >= BUCKET_MAX) buckets.clear();
    b = { tokens: burst, at: now };
    buckets.set(key, b);
  }
  b.tokens = Math.min(burst, b.tokens + ((now - b.at) / 1000) * rate);
  b.at = now;
  if (b.tokens < 1) return false;
  b.tokens -= 1;
  return true;
}

/** Parse one act frame exactly like the socket router (shape + args limits). */
const parseAct = (a) => {
  const m = parseClientMessage({ t: MSG.ACT, seq: a && a.seq, type: a && a.type, args: a && a.args,
    ...(a && Number.isFinite(a.at) ? { at: a.at } : {}) });
  return m && m.t === MSG.ACT ? m : null;
};

/** The pid a member secret belongs to (server.auth hashes), or null. */
function pidOfSecret(server, secret) {
  if (typeof secret !== 'string' || !secret) return null;
  const h = sha256(secret);
  for (const s of PLAYER_SLOTS) {
    if (!Object.hasOwn(server.auth, s)) continue;
    const a = server.auth[s];
    for (const x of [a.tokenHash, ...(Array.isArray(a.extra) ? a.extra : [])]) {
      if (x === h) return s;
    }
  }
  return null;
}

/**
 * body: { farm, pid, cid, secret, acts: [{seq,type,args,at}] }
 * returns { status, body: { msgs, v } } — msgs are this cid's rej/ack replies.
 */
async function handleAct(farmId, body) {
  const pid = body && body.pid;
  const cid = body && body.cid;
  const secret = body && body.secret;
  const acts = Array.isArray(body && body.acts) ? body.acts.slice(0, 256) : [];
  if (typeof pid !== 'string' || typeof cid !== 'string' || !acts.length) {
    return { status: 400, body: { msgs: [{ t: MSG.REJ, seq: 0, code: ERR.BAD_ARGS }] } };
  }
  const presence = await readPresence(farmId);
  let result = null;
  const tx = await withFarm(farmId, async (t, view) => {
    const rt = hydrate({ meta: view.meta, stateGz: view.kv ? view.kv.stateGz : null,
      serverGz: view.kv ? view.kv.serverGz : null }, { presence });
    rt.chat = view.chat;
    rt.meta.lastSeenAt = Date.now();
    // The secret must be a live member key of THIS pid.
    if (pidOfSecret(rt.server, secret) !== pid) {
      result = { denied: true };
      return {};
    }
    const who = { pid, cid };
    const msgs = [];
    for (const a of acts) {
      const m = parseAct(a);
      if (!m) { msgs.push({ t: MSG.REJ, seq: a && a.seq, code: ERR.BAD_ARGS }); continue; }
      if (!takeAct(farmId, pid)) { msgs.push({ t: MSG.REJ, seq: m.seq, code: ERR.RATE }); continue; }
      const reply = rt.engine.act(who, m);
      if (reply) msgs.push({ ...reply, to: cid });
    }
    const upd = { meta: rt.meta };
    // Always repack: rejects and client seenAt mutate without bumping v, and
    // every request is a cold hydrate.
    upd.kv = packRuntime(rt).kv;
    result = { msgs, rt };
    return upd;
  });
  if (tx.missing) return { status: 404, body: { msgs: [{ t: MSG.DENY, code: 'DELETED' }], close: true } };
  if (result.denied) return { status: 403, body: { msgs: [{ t: MSG.DENY, code: 'BAD_TOKEN' }] } };
  await emitDeltas(farmId, result.rt.deltas);
  return { status: 200, body: { msgs: result.msgs, v: result.rt.engine.v } };
}

module.exports = { handleAct, pidOfSecret, takeAct };

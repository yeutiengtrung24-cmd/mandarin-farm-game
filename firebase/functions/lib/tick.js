// Scheduled catch-up + retention (replaces server/scheduler.js + the idle
// sweep): every 10 minutes, every farm seen in the last 24h gets runDue()
// (time-driven system actions catch up exactly like a restarted server), stale
// presence produces `_seen`, and farms idle past TTL_DAYS are deleted.
'use strict';
const { db, rtdb, farmTag } = require('./common');
const { readFarm, withFarm, deleteFarm } = require('./store');
const { hydrate, packRuntime, changed } = require('./runtime');
const { readPresence, clearPresence } = require('./presence');
const { emitDeltas } = require('./session');
const { LIMITS } = require('../vendor/shared/net/protocol.js');

const TICK_FARMS = 200;          // per run
const ACTIVE_MS = 24 * 60 * 60_000;
const TTL_MS = 7 * 24 * 60 * 60_000;
const EV_KEEP_MS = 2 * 60 * 60_000;
const log = { info() {}, warn() {}, error(...a) { console.error('[tick]', ...a); } };

async function tickOne(id) {
  const data = await readFarm(id);
  if (!data || !data.kv || !data.kv.stateGz) return { id, skipped: true };
  const presence = await readPresence(id).catch(() => new Map());
  const view = { meta: data.meta || {}, chat: data.chat || [],
    kv: { stateGz: data.kv.stateGz, serverGz: data.kv.serverGz } };
  const rt = hydrate(view, { presence });
  rt.chat = view.chat;
  const before = rt.engine.v;
  rt.engine.runDue();
  // Players the sidecar still counts as online but whose presence went stale:
  // they left without a /leave (closed laptop) — `_seen` them now.
  const stale = (rt.server.live && Array.isArray(rt.server.live.online) ? rt.server.live.online : [])
    .filter((pid) => !presence.has(pid));
  for (const pid of stale) {
    const now = rt.clock.now();
    const ext = rt.together.system(now, { pay: true });
    const r = rt.engine.system('_seen', { pid, at: now }, ext);
    if (r.ok && ext.togetherMin) rt.together.paid(ext.togetherMin, now);
  }
  if (stale.length) rt.onlinePids = rt.onlinePids.filter((p) => presence.has(p));
  rt.together.setOnline(rt.onlinePids, rt.clock.now());
  // Someone is here right now: keep the farm out of the retention sweep even
  // when nobody has acted for days (an idle-but-online player sends no acts).
  if (presence.size) rt.meta.lastSeenAt = Date.now();
  const dirty = changed(rt) || rt.engine.v !== before || Boolean(presence.size);
  if (!dirty && !stale.length) return { id, v: rt.engine.v };
  const { kv } = packRuntime(rt);
  await db().collection('farms').doc(id).set({ kv, meta: rt.meta }, { merge: true });
  if (rt.deltas.length) await emitDeltas(id, rt.deltas);
  return { id, v: rt.engine.v, due: rt.engine.v - before, seen: stale.length };
}

/** Remove ev/soc relay nodes older than EV_KEEP_MS for one farm. */
async function pruneRtdb(id) {
  const cut = Date.now() - EV_KEEP_MS;
  for (const node of ['ev', 'soc']) {
    try {
      const ref = rtdb().ref(`farms/${id}/${node}`);
      const snap = await ref.orderByChild('at').endAt(cut).once('value');
      const val = snap.val() || {};
      const keys = Object.keys(val);
      if (!keys.length) continue;
      const updates = {};
      for (const k of keys) updates[k] = null;
      await ref.update(updates);
    } catch { /* best effort */ }
  }
}

async function runTick() {
  const now = Date.now();
  const stats = { farms: 0, due: 0, seen: 0, errors: 0, deleted: 0 };
  // Active farms: seen in the last 24h.
  try {
    const snap = await db().collection('farms')
      .where('meta.lastSeenAt', '>', now - ACTIVE_MS)
      .orderBy('meta.lastSeenAt').limit(TICK_FARMS).get();
    for (const doc of snap.docs) {
      stats.farms++;
      try {
        const r = await tickOne(doc.id);
        if (r.due) stats.due += r.due;
        if (r.seen) stats.seen += r.seen;
        await pruneRtdb(doc.id);
      } catch (err) {
        stats.errors++;
        log.error('tick failed for a farm', { farm: farmTag(doc.id) }, err && err.message);
      }
    }
  } catch (err) {
    log.error('active farm query failed', err);
  }
  // Retention: farms nobody has seen for TTL_DAYS go, RTDB node included.
  try {
    const snap = await db().collection('farms')
      .where('meta.lastSeenAt', '<=', now - TTL_MS)
      .orderBy('meta.lastSeenAt').limit(100).get();
    for (const doc of snap.docs) {
      try {
        await deleteFarm(doc.id);
        await rtdb().ref(`farms/${doc.id}`).remove().catch(() => {});
        stats.deleted++;
      } catch (err) { log.error('farm sweep delete failed', { farm: farmTag(doc.id) }, err && err.message); }
    }
  } catch (err) {
    log.error('retention query failed', err);
  }
  if (stats.farms || stats.deleted || stats.errors) {
    log.info('tick', stats);
  }
  return stats;
}

module.exports = { runTick, tickOne, pruneRtdb };

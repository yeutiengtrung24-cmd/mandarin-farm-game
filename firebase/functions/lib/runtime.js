// Farm runtime for the Firebase backend: hydrates a farm document into a live
// Engine + ServerClock + Together (the same wiring server/app.js openFarm does),
// runs work, and packs the result back for the Firestore transaction.
//
// Differences from the socket server, by design:
//   - no journal: kv is rewritten atomically with every accepted batch, so the
//     snapshot IS the durability point (engine.journal is a no-op sink)
//   - presence facts (online/poses) come from RTDB presence docs, read by the
//     caller and passed in; `recent`/`acc`/`since` of Together persist in the
//     server sidecar (server.live.together) so combo facts survive requests
//   - engine.rejects persists in server.live.rejects (welcome.rejected survives
//     cold starts); engine.touched stays per-request (same as a server restart)
'use strict';
const { pack, unpack } = require('./common');
const { Engine } = require('../vendor/server/engine.js');
const { ServerClock } = require('../vendor/server/clock.js');
const { Together } = require('../vendor/server/together.js');
const { migrate, backfill, CURRENT } = require('../vendor/server/migrations.js');
const { createFarm } = require('../vendor/shared/rules/state.js');
const { spawnAt } = require('../vendor/shared/rules/grid.js');
const { CONTENT_HASH } = require('../vendor/shared/content/index.js');
const { LIMITS } = require('../vendor/shared/net/protocol.js');
const crypto = require('node:crypto');

const JOURNAL = { append() {}, close() {}, openJournal() {} };
const log = { info() {}, warn() {}, error(...a) { console.error('[farm]', ...a); } };

/**
 * Build the runtime from a withFarm view ({stateGz, serverGz, meta}).
 * @param {object} view  { stateGz?, serverGz?, meta, kv? }
 * @param {{ presence?: Map<string,{x,z,f,a,cx,cz,tool,hop,at}>, now?: number }} [opts]
 * @returns {{ state, server, clock, engine, together, metas, isNew }}
 */
function hydrate(view, { presence = new Map(), now = Date.now() } = {}) {
  const meta = view.meta || {};
  let state;
  let server;
  const wallNow = now;
  if (view.stateGz) {
    let snap;
    try { snap = unpack(view.stateGz); } catch (err) { throw new Error(`farm state unreadable: ${err.message}`); }
    try { state = migrate(snap.state !== undefined ? snap.state : snap); }
    catch (err) { throw new Error(`cannot migrate farm state: ${err.message}`); }
    server = (snap.server && typeof snap.server === 'object') ? snap.server : {};
    try { backfill(state, { now: wallNow, tz: meta.tz || undefined }); } catch { /* best effort */ }
  } else {
    state = createFarm(crypto.randomInt(0, 2 ** 32), wallNow, meta.tz || undefined);
    server = {};
  }
  server = { clock: { lastNow: 0, devOffset: 0 }, clients: {}, auth: {}, live: {}, ...server };
  const clock = new ServerClock(server.clock, { dev: false, log });
  const deltas = [];
  const engine = new Engine({ state, server, clock, journal: JOURNAL, dev: false, log,
    onDelta: (d) => deltas.push(d) });

  // Together facts: online/poses from RTDB presence; acc/since/recent from sidecar.
  const onlinePids = [...presence.keys()].sort();
  const poses = new Map();
  for (const [pid, p] of presence) if (Number.isFinite(p.x) && Number.isFinite(p.z)) poses.set(pid, { x: p.x, z: p.z });
  const saved = server.live && server.live.together;
  const together = new Together({ online: () => onlinePids, poses: () => poses,
    acc: saved && Number.isSafeInteger(saved.acc) ? saved.acc : 0 });
  if (saved && Number.isSafeInteger(saved.since)) together.since = saved.since;
  if (saved && saved.recent && typeof saved.recent === 'object') {
    for (const [pid, list] of Object.entries(saved.recent)) {
      if (Array.isArray(list)) together.recent.set(pid, list.filter((e) => e && Number.isFinite(e.at)));
    }
  }
  // Each request is a mini-boot: fold/pay together time for the CURRENT online
  // set exactly like sessions.setOnline does on join/leave.
  together.setOnline(onlinePids, clock.now());
  engine.facts = together;

  // Rejections remembered across requests (welcome.rejected).
  const savedRej = server.live && server.live.rejects;
  if (savedRej && typeof savedRej === 'object') {
    for (const [cid, list] of Object.entries(savedRej)) {
      if (Array.isArray(list) && list.length) engine.rejects.set(cid, list.slice(-64));
    }
  }
  engine.modHash = null;

  const rt = { state, server, clock, engine, together, deltas, meta, isNew: !view.stateGz, onlinePids };
  rt.savedV = engine.v;
  return rt;
}

/** True when the engine committed anything since hydrate (every commit bumps v). */
const changed = (rt) => rt.engine.v !== rt.savedV;

/**
 * Pack the runtime back into a withFarm update. Call after any engine work.
 * @returns {{ kv: {stateGz,serverGz,v} }}  include in the transaction update only
 *   when changed(rt) (or when live-sidecar freshness matters, e.g. after _seen).
 */
function packRuntime(rt, { now = Date.now() } = {}) {
  const { state, server, engine, together, onlinePids } = rt;
  // Persist together facts + online list + rejects (the parts of `live` this
  // backend owns; the socket server's scheduler writes the same shape).
  const recent = {};
  for (const [pid, list] of together.recent) {
    const keep = list.filter((e) => now - e.at <= 60_000);
    if (keep.length) recent[pid] = keep;
  }
  const rejects = {};
  let n = 0;
  for (const [cid, list] of engine.rejects) {
    if (!list || !list.length) continue;
    if (n++ < 200) rejects[cid] = list.slice(-32);
  }
  server.live = {
    online: onlinePids.slice(), at: now,
    together: { acc: together.acc, since: together.since, recent },
    rejects,
  };
  // meta.keyIndex: sha256(member secret) -> pid, so presence/social calls can
  // authorize with a cheap document read instead of unpacking the farm state.
  const keyIndex = {};
  for (const pid of Object.keys(server.auth)) {
    const a = server.auth[pid];
    for (const h of [a && a.tokenHash, ...(Array.isArray(a && a.extra) ? a.extra : [])]) {
      if (typeof h === 'string' && /^[0-9a-f]{64}$/.test(h)) keyIndex[h] = pid;
    }
  }
  rt.meta.keyIndex = keyIndex;
  return {
    kv: {
      stateGz: pack({ state, server }),
      serverGz: '',           // server rides inside the state snapshot (persist.js layout)
      v: engine.v,
    },
  };
}

module.exports = { hydrate, packRuntime, changed, JOURNAL, CONTENT_HASH, spawnAt, LIMITS };

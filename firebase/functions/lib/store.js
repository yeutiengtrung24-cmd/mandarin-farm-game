// Farm document persistence (Firestore `farms/{fid}`):
//   meta   the farm-meta.json shape of server/farms.js (hashes only, never a key)
//   kv     { stateGz, serverGz, v, updatedAt } — gzipped+base64 farm state and the
//          server sidecar (clock, clients dedupe, auth token hashes, live facts)
//   chat   the last LIMITS.CHAT_KEPT chat lines for welcome.chat
// One document per farm; every accepted action batch rewrites kv atomically in a
// transaction, so two requests can never interleave inside the engine.
'use strict';
const { db, getAdmin, pack, unpack, FARM_ID_RE } = require('./common');

const farmRef = (id) => db().collection('farms').doc(id);

/** Read the raw document data (null when the farm does not exist). */
async function readFarm(id) {
  if (!FARM_ID_RE.test(String(id))) return null;
  const snap = await farmRef(id).get();
  return snap.exists ? snap.data() : null;
}

/**
 * Run fn inside a Firestore transaction on the farm document.
 * fn(txView) gets { meta, stateGz, serverGz, v, chat, ref } and returns
 * { dirty?: boolean, kv?: {stateGz,serverGz,v}, meta?: object, chat?: array }.
 * The transaction retries on contention; fn must be idempotent (it rebuilds
 * the engine from the freshly-read snapshot each attempt).
 */
async function withFarm(id, fn) {
  const ref = farmRef(id);
  return db().runTransaction(async (tx) => {
    const snap = await tx.get(ref);
    if (!snap.exists) return { missing: true };
    const d = snap.data();
    const view = {
      ref, meta: d.meta || {}, chat: Array.isArray(d.chat) ? d.chat : [],
      kv: d.kv || null,
      stateGz: d.kv && d.kv.stateGz, serverGz: d.kv && d.kv.serverGz,
      v: d.kv ? d.kv.v : 0,
    };
    const out = await fn(tx, view);
    if (out === undefined || out === null) return { ok: true };
    const upd = {};
    if (out.kv) upd.kv = { ...out.kv, updatedAt: Date.now() };
    if (out.meta) upd.meta = out.meta;
    if (out.chat) upd.chat = out.chat;
    if (Object.keys(upd).length) tx.set(ref, upd, { merge: true });
    return { ok: true, out };
  });
}

/** Create a brand-new farm document (no kv yet: the first hello builds it). */
async function createFarmDoc(id, meta) {
  await farmRef(id).set({ meta, chat: [] });
}

/** Delete a farm and everything under it (recursive). */
async function deleteFarm(id) {
  await getAdmin().firestore().recursiveDelete(farmRef(id));
}

module.exports = { farmRef, readFarm, withFarm, createFarmDoc, deleteFarm };

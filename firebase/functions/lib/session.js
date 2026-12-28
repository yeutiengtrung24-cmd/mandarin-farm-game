// Hello/claim/join/welcome for the Firebase backend: a stateless port of
// server/farm-sessions.js FarmSessions.hello + sessions.js join/welcome,
// run inside the farm's Firestore transaction so meta, auth hashes, engine
// state and the welcome all commit (or roll back) together.
//
// Deny semantics: the four "private" refusals (PRIVATE, INVITE, FULL, DELETED)
// close the transport (the farm showed nothing); BAD_TOKEN / REKEYED / REJOIN
// stay open so the client can try its next key, exactly like the socket server.
'use strict';
const crypto = require('node:crypto');
const { MSG, ERR, PROTOCOL_VERSION, CAPS } = require('../vendor/shared/net/protocol.js');
const { PLAYER_SLOTS, SLOT_COLORS } = require('../vendor/shared/content/config.js');
const { MF_ERR, REJOIN_TTL_MS, PAST_INVITES, PAST_REJOINS, REVOKED_KEPT,
  sha256, newSecret, newInviteToken, parseHello } = require('../vendor/server/farm-sessions.js');
const { parseClientMessage } = require('../vendor/shared/net/protocol.js');
const { hydrate, packRuntime, changed } = require('./runtime.js');
const { readPresence } = require('./presence.js');

const parse = parseHello(parseClientMessage);
const INVITE_TTL_MS = 7 * 86_400_000;
const TOKENS_KEPT = 8;
/** Deny codes that close the transport (nothing more may be tried on it). */
const CLOSE_DENIES = new Set([MF_ERR.PRIVATE, MF_ERR.INVITE, MF_ERR.FULL, MF_ERR.DELETED]);

const deny = (code) => ({ t: MSG.DENY, code });
const isPrivateDeny = (code) => CLOSE_DENIES.has(code);

/** Slots a new player may claim: the first two of PLAYER_SLOTS (HH_SLOTS default). */
const openSlots = () => PLAYER_SLOTS.slice(0, 2);

function makeCtx(rt, presence) {
  const { state, server, engine, together, clock, meta } = rt;
  const wall = Date.now;
  const claimed = (pid) => Object.hasOwn(state.players, pid) || Object.hasOwn(server.auth, pid);
  const reservation = () => {
    const r = meta.reserve;
    return r && typeof r.hash === 'string' && !claimed(r.slot) ? r : null;
  };
  const freeSlots = () => {
    const r = reservation();
    return openSlots().filter((s) => !claimed(s) && !(r && r.slot === s));
  };
  const full = () => freeSlots().length === 0;
  const onlinePids = rt.onlinePids;

  const inviteState = (key) => {
    if (typeof key !== 'string' || !key) return null;
    const h = sha256(key);
    const inv = meta.invite;
    let st = null;
    if (inv && inv.hash === h) st = wall() >= inv.exp ? 'expired' : 'ok';
    let past = false;
    for (const x of Array.isArray(meta.pastInvites) ? meta.pastInvites : []) if (x === h) past = true;
    if (!st && past) st = 'used';
    if (st && full()) return 'full';
    return st;
  };
  const retireInvite = () => {
    const inv = meta.invite;
    if (!inv) return;
    meta.pastInvites = [...(Array.isArray(meta.pastInvites) ? meta.pastInvites : []), inv.hash].slice(-PAST_INVITES);
    meta.invite = null;
  };
  const rejoinState = (key) => {
    if (typeof key !== 'string' || !key) return null;
    const h = sha256(key);
    const open = meta.rejoin && typeof meta.rejoin === 'object' ? meta.rejoin : {};
    let hit = null;
    for (const slot of PLAYER_SLOTS) {
      const e = Object.hasOwn(open, slot) ? open[slot] : null;
      if (e && e.hash === h && !hit) hit = { slot, e };
    }
    let past = false;
    for (const x of Array.isArray(meta.pastRejoins) ? meta.pastRejoins : []) if (x === h) past = true;
    if (hit) {
      const live = wall() < hit.e.exp && Object.hasOwn(state.players, hit.slot);
      return { st: live ? 'ok' : 'expired', slot: hit.slot };
    }
    return past ? { st: 'used', slot: null } : null;
  };
  const retireRejoin = (slot) => {
    const open = meta.rejoin && typeof meta.rejoin === 'object' ? meta.rejoin : null;
    if (!open || !Object.hasOwn(open, slot)) return;
    meta.pastRejoins = [...(Array.isArray(meta.pastRejoins) ? meta.pastRejoins : []), open[slot].hash].slice(-PAST_REJOINS);
    const { [slot]: _gone, ...rest } = open;
    meta.rejoin = rest;
  };
  const revoked = (key) => {
    const h = sha256(key);
    return (Array.isArray(meta.revoked) ? meta.revoked : []).some((r) => r && r.hash === h);
  };
  const slotOfToken = (token) => {
    const h = sha256(token);
    for (const s of PLAYER_SLOTS) {
      if (!Object.hasOwn(server.auth, s)) continue;
      const a = server.auth[s];
      for (const x of [a.tokenHash, ...(Array.isArray(a.extra) ? a.extra : [])]) {
        if (x === h) return s;
      }
    }
    return null;
  };
  const grantOf = (key) => {
    if (typeof key !== 'string' || !key) return null;
    const pid = slotOfToken(key);
    if (pid && Object.hasOwn(state.players, pid)) return { kind: 'member', pid };
    const r = reservation();
    if (r && r.hash === sha256(key)) return { kind: 'creator', slot: r.slot, key };
    const rj = rejoinState(key);
    if (rj) return rj.st === 'ok' ? { kind: 'rejoin', slot: rj.slot, key } : { kind: 'refused', code: MF_ERR.REJOIN };
    const inv = inviteState(key);
    if (inv === 'ok') return { kind: 'invite', key };
    if (inv) return { kind: 'refused', code: inv === 'full' ? MF_ERR.FULL : MF_ERR.INVITE };
    if (revoked(key)) return { kind: 'refused', code: MF_ERR.REKEYED };
    return null;
  };
  const slotsFor = (grant) => {
    const may = grant.kind === 'creator' || grant.kind === 'rejoin' ? [grant.slot] : freeSlots();
    return slotList().filter((s) => may.includes(s.pid));
  };
  const slotList = () => PLAYER_SLOTS
    .filter((pid) => openSlots().includes(pid) || claimed(pid))
    .map((pid) => {
      const p = Object.hasOwn(state.players, pid) ? state.players[pid] : null;
      return { pid, claimed: claimed(pid), name: p ? p.name : null,
        color: p ? p.color : SLOT_COLORS[pid], online: onlinePids.includes(pid),
        avatar: p ? p.avatar ?? null : null };
    });
  /** peers() rows: pose = the presence row [pid,x,z,f,a,cx,cz,rts,tool,hop] or null. */
  const peers = (selfPid) => PLAYER_SLOTS
    .filter((pid) => pid !== selfPid && Object.hasOwn(state.players, pid))
    .map((pid) => {
      const p = state.players[pid];
      const pr = presence.get(pid);
      const pose = pr ? [pid, pr.x, pr.z, pr.f, pr.a, pr.cx, pr.cz, pr.at, pr.tool, pr.hop ? 1 : 0] : null;
      return { pid, name: p.name, color: p.color, online: onlinePids.includes(pid), pose };
    });
  const online = (pid) => onlinePids.includes(pid);

  /** welcome() for a joined pid; returns the message and whether it committed. */
  const welcome = (pid, cid, { token = null, known = true } = {}) => {
    engine.runDue();
    const rec = engine.client(cid, pid, clock.now());
    const msg = {
      t: MSG.WELCOME, proto: PROTOCOL_VERSION, pid, state, v: engine.v,
      serverNow: clock.now(), lastSeq: rec ? rec.lastSeq : 0, known,
      rejected: engine.rejectedOf(cid),
      contentHash: require('../vendor/shared/content/index.js').CONTENT_HASH,
      rulesVersion: require('../vendor/shared/rules/version.js').RULES_VERSION,
      peers: peers(pid), chat: Array.isArray(rt.chat) ? rt.chat : [],
    };
    if (token) msg.token = token;
    return msg;
  };

  /**
   * The whole hello flow. `m` is the parsed hello (proto/cid/token/join/claim/caps).
   * Returns { msgs, close? } — msgs are delivered as the HTTP response; deltas
   * committed along the way ride the farm's ev channel via rt.deltas.
   */
  function hello(m) {
    const now = clock.now();
    if (m.proto !== PROTOCOL_VERSION) return { msgs: [deny(ERR.PROTO)] };
    const cidOwner = engine.knows(m.cid) ? server.clients[m.cid].pid : null;
    const fromToken = m.token ? grantOf(m.token) : null;
    const others = [m.join, m.claim && m.claim.pass]
      .filter((k) => typeof k === 'string' && k).map((k) => grantOf(k));
    const grants = [fromToken, ...others].filter(Boolean);
    const member = grants.find((g) => g.kind === 'member');
    if (member) {
      if (cidOwner && cidOwner !== member.pid) return { msgs: [deny(ERR.BAD_HELLO)] };
      return join(member.pid, m.cid, null);
    }
    const usable = grants.find((g) => g.kind === 'creator' || g.kind === 'invite' || g.kind === 'rejoin');
    const grant = usable || null;
    if (!grant) {
      const refused = grants.find((g) => g.kind === 'refused');
      if (refused && (refused.code === MF_ERR.REKEYED || refused.code === MF_ERR.REJOIN)) {
        return { msgs: [deny(refused.code)] };
      }
      if (refused) return { msgs: [deny(refused.code)], close: true };
      if (m.token && !fromToken) return { msgs: [deny(ERR.BAD_TOKEN)] };
      return { msgs: [deny(MF_ERR.PRIVATE)], close: true };
    }
    if (!m.claim) return { msgs: [{ t: MSG.SLOTS, slots: slotsFor(grant), pass: false }] };
    const { slot, name, color, reclaim } = m.claim;
    if (reclaim) return { msgs: [deny(ERR.SLOT_TAKEN)] };
    if (!PLAYER_SLOTS.includes(slot) || !openSlots().includes(slot)) return { msgs: [deny(ERR.BAD_HELLO)] };
    if (cidOwner && cidOwner !== slot) return { msgs: [deny(ERR.BAD_HELLO)] };
    if (grant.kind === 'rejoin') return rejoin(m, grant);
    let token;
    if (grant.kind === 'creator') {
      if (!reservation()) return { msgs: [deny(MF_ERR.PRIVATE)], close: true };
      if (slot !== grant.slot) return { msgs: [deny(ERR.BAD_HELLO)] };
      token = grant.key;
    } else {
      const st = inviteState(grant.key);
      if (st !== 'ok') return { msgs: [deny(st === 'full' ? MF_ERR.FULL : MF_ERR.INVITE)], close: true };
      if (claimed(slot)) return { msgs: [deny(ERR.SLOT_TAKEN)] };
      if (!freeSlots().includes(slot)) return { msgs: [deny(ERR.BAD_HELLO)] };
      token = newSecret();
    }
    const args = { pid: slot, name };
    if (color) args.color = color;
    const r = engine.system('_join', args, {}, { auth: { [slot]: { tokenHash: sha256(token) } } });
    if (!r.ok) return { msgs: [deny(r.code || ERR.INTERNAL)] };
    if (grant.kind === 'creator') meta.reserve = null;
    if (grant.kind === 'invite' || (meta.invite && full())) retireInvite();
    meta.members = Object.keys(state.players).length;
    return join(slot, m.cid, token);
  }

  function rejoin(m, grant) {
    const st = rejoinState(grant.key);
    if (!st || st.st !== 'ok') return { msgs: [deny(MF_ERR.REJOIN)] };
    const { slot, name } = m.claim;
    if (slot !== st.slot) return { msgs: [deny(ERR.BAD_HELLO)] };
    const secret = newSecret();
    const args = { pid: slot, what: 'back' };
    if (name && name !== state.players[slot].name) args.name = name;
    const r = engine.system('_key', args, {}, { auth: { [slot]: { tokenHash: sha256(secret) } } });
    if (!r.ok) return { msgs: [deny(r.code || ERR.INTERNAL)] };
    retireRejoin(slot);
    meta.members = Object.keys(state.players).length;
    return join(slot, m.cid, secret);
  }

  /** Bind cid to pid and welcome (member path and post-claim path). */
  function join(pid, cid, token) {
    const known = engine.knows(cid);
    if (!engine.client(cid, pid, clock.now())) return { msgs: [deny(ERR.BAD_HELLO)] };
    const msg = welcome(pid, cid, { token, known });
    return { msgs: [msg] };
  }

  return { hello, meta, grantOf, inviteState, rejoinState, retireInvite, retireRejoin,
    reservation, freeSlots, full, claimed, slotOfToken, slotsFor, slotList, peers, online,
    openSlots, wall };
}

/**
 * POST /hello { farm, ...hello fields }. Runs inside withFarm; returns the
 * response body { msgs, close? } plus the transaction update.
 */
async function handleHello(farmId, body) {
  const { withFarm } = require('./store');
  const m = parse(body);
  if (!m || m.t !== MSG.HELLO) return { status: 400, body: { msgs: [deny(ERR.BAD_HELLO)] } };
  if (!m.cid || typeof m.cid !== 'string') return { status: 400, body: { msgs: [deny(ERR.BAD_HELLO)] } };
  const presence = await readPresence(farmId);
  let result = null;
  const tx = await withFarm(farmId, async (t, view) => {
    const rt = hydrate({ meta: view.meta, stateGz: view.kv ? view.kv.stateGz : null,
      serverGz: view.kv ? view.kv.serverGz : null }, { presence });
    rt.chat = view.chat;
    rt.meta.lastSeenAt = Date.now();
    const ctx = makeCtx(rt, presence);
    const out = ctx.hello(m);
    const upd = { meta: ctx.meta };
    // Always repack: engine.client/auth/rejects and meta.keyIndex mutate without
    // bumping engine.v, and every request is a cold hydrate — nothing survives
    // unless it lands in the snapshot.
    upd.kv = packRuntime(rt).kv;
    result = { ...out, rt };
    return upd;
  });
  if (tx.missing) return { status: 404, body: { msgs: [deny(MF_ERR.DELETED)], close: true } };
  // Broadcast deltas committed during hello (runDue/_join/_key) on the ev channel.
  if (result && result.rt) await emitDeltas(farmId, result.rt.deltas);
  return { status: 200, body: { msgs: result.msgs, close: result.close === true, v: result.rt.engine.v } };
}

/** Write engine deltas to RTDB ev (called after the transaction commits). */
async function emitDeltas(farmId, deltas) {
  if (!deltas || !deltas.length) return;
  const { rtdb } = require('./common');
  const ref = rtdb().ref(`farms/${farmId}/ev`).push();
  await ref.set({ msgs: deltas, at: rtdb().ServerValue.TIMESTAMP });
}

module.exports = { handleHello, makeCtx, parse, deny, isPrivateDeny, MF_ERR, CLOSE_DENIES,
  openSlots, INVITE_TTL_MS, sha256, newSecret, newInviteToken, REJOIN_TTL_MS, emitDeltas };

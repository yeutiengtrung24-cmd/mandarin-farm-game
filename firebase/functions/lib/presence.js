// Presence over RTDB `farms/{fid}/presence/{pid}`: client pose + tool, written
// through POST /presence (validated, rate-limited) and removed on leave or by
// the onDisconnect-style staleness check. `at` is the RTDB server timestamp, so
// "online" is simply "the doc exists and is fresh" — no sockets to track.
'use strict';
const { rtdb } = require('./common');

/** A pose older than this is treated as offline (crashed tab, lost onDisconnect).
 *  90 s: a hidden tab's timers throttle to ~1/min, so the 2 s heartbeat can
 *  legitimately arrive late; pagehide/sendBeacon covers real closes. */
const FRESH_MS = 90_000;

async function readPresence(farmId) {
  const snap = await rtdb().ref(`farms/${farmId}/presence`).once('value');
  const val = snap.val() || {};
  const now = Date.now();
  const map = new Map();
  for (const [pid, p] of Object.entries(val)) {
    if (!p || typeof p !== 'object') continue;
    const at = Number(p.at);
    if (!Number.isFinite(at) || now - at > FRESH_MS) continue;
    map.set(pid, {
      x: Number(p.x), z: Number(p.z), f: Number(p.f) || 0, a: Number(p.a) || 0,
      cx: p.cx == null ? null : Number(p.cx), cz: p.cz == null ? null : Number(p.cz),
      tool: typeof p.tool === 'string' ? p.tool : null,
      hop: p.hop === true, at,
    });
  }
  return map;
}

/** Write (or heartbeat) a player's pose. Fields are already validated by the caller. */
async function writePresence(farmId, pid, pose) {
  await rtdb().ref(`farms/${farmId}/presence/${pid}`).set({
    x: pose.x, z: pose.z, f: pose.f ?? 0, a: pose.a ?? 0,
    cx: pose.cx ?? null, cz: pose.cz ?? null,
    tool: pose.tool ?? null, hop: pose.hop === true,
    name: pose.name ?? null, color: pose.color ?? null,
    at: rtdb().ServerValue.TIMESTAMP,
  });
}

async function clearPresence(farmId, pid) {
  await rtdb().ref(`farms/${farmId}/presence/${pid}`).remove().catch(() => {});
}

module.exports = { readPresence, writePresence, clearPresence, FRESH_MS };

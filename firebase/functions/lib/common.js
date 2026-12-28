// Shared helpers for the Firebase backend: admin SDK handles, secret/hash
// primitives (the same shapes server/farm-sessions.js uses), farm ids, and
// small JSON/gzip codecs for the farm document.
'use strict';
const crypto = require('node:crypto');
const zlib = require('node:zlib');

let admin = null;
function getAdmin() {
  if (!admin) admin = require('firebase-admin');
  if (!admin.apps.length) {
    // Realtime Database needs an explicit URL; Cloud Functions exposes it in
    // FIREBASE_CONFIG (when RTDB is provisioned) or FIREBASE_DATABASE_URL.
    const opts = {};
    try {
      const cfg = process.env.FIREBASE_CONFIG ? JSON.parse(process.env.FIREBASE_CONFIG) : null;
      const url = (cfg && cfg.databaseURL) || process.env.FIREBASE_DATABASE_URL;
      if (url) opts.databaseURL = url;
    } catch { /* fall through to the default app options */ }
    admin.initializeApp(opts);
  }
  return admin;
}
const db = () => getAdmin().firestore();
const rtdb = () => getAdmin().database();

const sha256 = (s) => crypto.createHash('sha256').update(String(s)).digest('hex');
const sameHash = (a, b) => typeof a === 'string' && typeof b === 'string'
  && crypto.timingSafeEqual(Buffer.from(a, 'hex'), Buffer.from(b, 'hex'));
const newSecret = () => crypto.randomBytes(32).toString('hex');   // member secret, 256 bits
const newInviteToken = () => crypto.randomBytes(16).toString('hex'); // invite token, 128 bits

const B32 = 'abcdefghijklmnopqrstuvwxyz234567';
const newFarmId = () => Array.from({ length: 12 }, () => B32[crypto.randomInt(32)]).join('');
const FARM_ID_RE = /^[a-z2-7]{12}$/;
const farmTag = (id) => sha256(id).slice(0, 8);

const pack = (obj) => zlib.gzipSync(JSON.stringify(obj)).toString('base64');
const unpack = (s) => JSON.parse(zlib.gunzipSync(Buffer.from(s, 'base64')).toString('utf8'));

const BODY_MAX = 512 * 1024;   // client frames are <= 64KB; REST bodies are tiny
const readJson = async (req) => {
  const chunks = [];
  let size = 0;
  for await (const c of req) {
    size += c.length;
    if (size > BODY_MAX) return null;
    chunks.push(c);
  }
  if (!chunks.length) return {};
  try { return JSON.parse(Buffer.concat(chunks).toString('utf8')); } catch { return null; }
};

const sendJson = (res, code, obj) => {
  res.status(code);
  res.setHeader('content-type', 'application/json; charset=utf-8');
  res.setHeader('access-control-allow-origin', '*');
  res.setHeader('access-control-allow-headers', 'content-type, authorization');
  res.setHeader('access-control-allow-methods', 'GET, POST, OPTIONS');
  // every answer carries the server clock: the socket transport estimates its
  // offset from it (pong.s) without a dedicated ping round trip
  const body = obj && typeof obj === 'object' && !Array.isArray(obj)
    ? { serverNow: Date.now(), ...obj } : obj;
  res.end(JSON.stringify(body));
};

module.exports = { getAdmin, db, rtdb, sha256, sameHash, newSecret, newInviteToken,
  newFarmId, FARM_ID_RE, farmTag, pack, unpack, readJson, sendJson };

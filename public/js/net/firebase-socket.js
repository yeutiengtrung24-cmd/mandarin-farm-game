// FirebaseSocket: a drop-in Socket replacement for the hosted (Netlify +
// Firebase) backend. Same interface and the same pacing/liveness/reconnect
// logic as socket.js — only the wire changes:
//
//   hello/act/acts/leave   -> POST /api/<route>   (Netlify proxies /api/* to
//                             the Cloud Function; same-origin, no CORS)
//   ping                   -> answered locally with the last server-time offset
//   mv/emote/mark/ghost/chat -> POST /api/presence|social (validated server-side)
//   server -> client        <- RTDB listeners: ev (deltas/denies), presence
//                             (pr rows + peer online/offline), soc (social)
//
// The Firebase JS SDK (compat builds) is vendored under /vendor/firebase/ (same origin —
// the privacy rule allows no third-party host) and lazy-loaded only when this transport is
// actually used, so the self-hosted game never downloads it.
import { Socket } from './socket.js';
import { MSG } from '../../../shared/net/protocol.js';
import { farmIdOf, session } from './farm.js';

const FB_SDK = '/vendor/firebase/firebase-app-compat.js';
const FB_RDB = '/vendor/firebase/firebase-database-compat.js';
const EV_KEEP = 300;              // pre-welcome messages buffered, cap

const loadScript = (src) => new Promise((res, rej) => {
  const s = document.createElement('script');
  s.src = src;
  s.onload = res;
  s.onerror = () => rej(new Error(`load failed: ${src}`));
  document.head.appendChild(s);
});

export class FirebaseSocket extends Socket {
  /**
   * @param {object} o  same options as Socket; o.url is farm.wsUrl() output —
   *   the farm id is read from its ?farm= query (or the page path as fallback).
   */
  constructor(opts) {
    super(opts);
    try {
      const u = new URL(this.url, location.href);
      this.farmId = u.searchParams.get('farm') || farmIdOf(location.pathname);
    } catch { this.farmId = farmIdOf(location.pathname); }
    this.fb = null;               // { app, rdb, refs }
    this.secret = null;           // member secret (welcome.token or session's)
    this.pid = null;
    this.cid = null;
    this.state = null;            // welcome.state (for pose name/color)
    this.lastHello = null;        // last hello msg, for resync/reconnect
    this.buffer = [];             // server msgs received before the welcome
    this.welcomedFarm = null;
    this.serverOffset = 0;        // serverNow - Date.now() at last response
    this.mvPending = null;        // latest pose awaiting its throttled POST
    this.lastPose = null;         // last pose body, re-sent by the keepalive (an idle farmer sends no mv frames)
    this.mvTimer = null;
    this.aliveTimer = null;
    this.poseTimer = null;
    this.leaveSent = false;
  }

  // ---- connection lifecycle -------------------------------------------------

  connect() {
    if (this.stopped) return;
    this.connectAsync().catch((err) => {
      console.warn('firebase socket: connect failed', err);
      this.ws = null;
      this.closed(null);
    });
  }

  async connectAsync() {
    await this.ensureFb();
    // fake ws: Socket's open/liveness/reconnect machinery runs unchanged
    const self = this;
    const ws = {
      readyState: WebSocket.OPEN,
      send() {},
      terminate() { this.readyState = 3; },
    };
    ws.close = () => {
      ws.readyState = 3;
      if (self.ws === ws) queueMicrotask(() => { if (ws.onclose) ws.onclose({ code: 1000 }); });
    };
    ws.onopen = null;
    ws.onmessage = null;
    ws.onclose = (e) => { if (this.ws === ws) this.closed(e); };
    ws.onerror = () => {};
    this.ws = ws;
    this.onWsOpen();
  }

  onWsOpen() {
    clearTimeout(this.connectTimer);
    this.connectTimer = null;
    this.lastRx = this.now();
    this.welcomed = false;
    this.buffer = [];
    this.attempt = 0;
    this.leaveSent = false;
    clearTimeout(this.quietTimer);
    this.quietTimer = null;
    this.setStatus('open');
    this.clock.reset();
    this.onOpen();               // main.js sends hello() -> raw() -> POST /hello
    this.startKeepalive();
    // Presence heartbeat (~0.5 Hz): an idle farmer sends no mv frames, but the
    // RTDB doc must stay fresh (it IS the online signal) and its changing `at`
    // makes the partner's avatar settle instead of extrapolating forever.
    clearInterval(this.poseTimer);
    this.poseTimer = setInterval(() => {
      if (this.stopped || !this.open || !this.pid || !this.lastPose || this.leaveSent) return;
      this.post('/presence', { ...this.lastPose, hop: false }).catch(() => {});
    }, 2000);
  }

  /** The member secret: ours from welcome.token, else the session's (returning farmer). */
  memberSecret() { return this.secret || session.secret || null; }

  /** Lazily load the compat SDK once and attach the RTDB listeners. */
  async ensureFb() {
    if (this.fb) return this.fb;
    const cfg = globalThis.__HH_FB__ || {};
    if (!cfg.enabled || !cfg.db) throw new Error('firebase backend not configured');
    if (!globalThis.firebase) {
      await loadScript(FB_SDK);
      await loadScript(FB_RDB);
    }
    if (!globalThis.firebase.apps.length) {
      globalThis.firebase.initializeApp({ databaseURL: cfg.db, projectId: cfg.projectId || undefined });
    }
    const rdb = globalThis.firebase.database();
    const base = `farms/${this.farmId}`;
    const fb = { rdb, base, listenCleanups: [] };
    this.fb = fb;
    // Messages older than this are history, not live traffic: the listeners
    // replay existing children on attach, so drop what predates the connect.
    this.connectedAt = Date.now();
    const fresh = (d) => {
      const at = Number(d && d.at);
      return !Number.isFinite(at) || at >= this.connectedAt - 10_000;
    };

    const on = (ref, type, fn) => {
      const h = ref.on(type, fn);
      fb.listenCleanups.push(() => ref.off(type, h));
    };

    // ev: authoritative deltas + directed denies, written after each commit.
    on(rdb.ref(`${base}/ev`), 'child_added', (snap) => {
      const d = snap.val() || {};
      if (!fresh(d)) return;
      const msgs = Array.isArray(d.msgs) ? d.msgs : [];
      for (const m of msgs) this.deliverServer(m);
    });

    // presence: avatar poses -> `pr` rows; appear/disappear -> `peer` msgs.
    on(rdb.ref(`${base}/presence`), 'child_added', (snap) => {
      const p = snap.val() || {};
      const pid = snap.key;
      if (pid === this.pid) return;
      this.deliverServer({ t: MSG.PEER, pid, online: true, name: p.name ?? null, color: p.color ?? null });
      this.deliverPresence(pid, p);
    });
    on(rdb.ref(`${base}/presence`), 'child_changed', (snap) => {
      const p = snap.val() || {};
      if (snap.key !== this.pid) this.deliverPresence(snap.key, p);
    });
    on(rdb.ref(`${base}/presence`), 'child_removed', (snap) => {
      if (snap.key === this.pid) return;
      const p = snap.val() || {};
      this.deliverServer({ t: MSG.PEER, pid: snap.key, online: false,
        name: p.name ?? null, color: p.color ?? null });
    });

    // soc: emote/mark/ghost/chat relay.
    on(rdb.ref(`${base}/soc`), 'child_added', (snap) => {
      const d = snap.val() || {};
      if (!fresh(d)) return;
      const ts = Number(d.at) || Date.now();
      const pid = d.pid;
      switch (d.kind) {
        case 'emote':
          if (pid !== this.pid) this.deliverServer({ t: MSG.EMOTE, id: d.id, pid, ts });
          break;
        case 'mark':
          if (pid !== this.pid) this.deliverServer({ t: MSG.MARK, x: d.x, z: d.z, kind: d.mkind, pid, ts });
          break;
        case 'ghost':
          if (pid !== this.pid) this.deliverServer({ t: MSG.GHOST, pid, ts, g: d.g });
          break;
        case 'chat':
          this.deliverServer({ t: MSG.CHAT, text: d.text, pid, ts });
          break;
        default: break;
      }
    });

    // pagehide/unload: tell the farm we left (best effort; staleness covers the rest)
    const leave = () => this.sendLeave();
    globalThis.addEventListener?.('pagehide', leave);
    fb.listenCleanups.push(() => globalThis.removeEventListener?.('pagehide', leave));
    return fb;
  }

  /** [pid,x,z,f,a,cx,cz,rts,tool,hop] row -> `pr` message for other players. */
  deliverPresence(pid, p) {
    if (!p || typeof p !== 'object') return;
    const row = [pid, Number(p.x), Number(p.z), Number(p.f) || 0, Number(p.a) || 0,
      p.cx ?? null, p.cz ?? null, Number(p.at) || Date.now(), p.tool ?? null, p.hop ? 1 : 0];
    this.deliverServer({ t: MSG.PRESENCE, ts: Date.now(), list: [row] });
  }

  /**
   * One server->client message. Mirrors Socket's ws.onmessage: batch unwrap,
   * clock sampling on pong, ping burst on welcome — plus the pre-welcome buffer
   * (the RTDB listeners may fire before our hello is answered).
   */
  deliverServer(m) {
    if (!m || typeof m !== 'object') return;
    // directed messages: `to` = cid (act replies), `topid` = farmer (rekey/deleted)
    if (m.topid && m.topid !== this.pid) return;
    if (m.to && this.cidOf() && m.to !== this.cidOf()) return;
    const list = m.t === MSG.BATCH && Array.isArray(m.list) ? m.list : [m];
    for (const msg of list) {
      if (!msg || typeof msg !== 'object') continue;
      if (msg.topid && msg.topid !== this.pid) continue;
      if (msg.to && this.cidOf() && msg.to !== this.cidOf()) continue;
      if (!this.welcomed) { this.bufferInbound(msg); continue; }
      this.deliverNow(msg);
    }
  }

  bufferInbound(msg) {
    if (this.buffer.length >= EV_KEEP) this.buffer.shift();
    this.buffer.push(msg);
  }

  /** Flush buffered messages right after the welcome, dropping what it covers. */
  flushBuffer(welcome) {
    const wv = Number(welcome.v) || 0;
    const ws = Number(welcome.serverNow) || Date.now();
    const chatSeen = new Set((welcome.chat || []).map((c) => `${c.pid}:${c.text}:${c.ts}`));
    for (const m of this.buffer.splice(0)) {
      if (m.t === MSG.DELTA && Number(m.v) <= wv) continue;         // already in the state
      if (m.t === MSG.CHAT && chatSeen.has(`${m.pid}:${m.text}:${m.ts}`)) continue;
      this.deliverNow(m);
    }
  }

  deliverNow(m) {
    this.lastRx = this.now();
    if (this.deadline) { clearTimeout(this.deadline); this.deadline = null; }
    if (m.t === MSG.PONG) this.clock.add(m.c, m.s, performance.now());
    if (m.t === MSG.WELCOME) {
      this.welcomed = true;
      this.pid = m.pid || this.pid;
      if (m.token) this.secret = m.token;
      this.state = m.state || this.state;
      this.startPings();
      // The welcome installs the state first; anything the listeners buffered
      // while the hello was in flight is replayed after it.
      this.onMessage(m);
      this.flushBuffer(m);
      return;
    }
    this.onMessage(m);
  }

  // ---- outgoing --------------------------------------------------------------

  /** Override Socket.watch: HTTP has no socket to go silent; the keepalive below covers it. */
  watch() { /* noop: liveness is the keepalive POST + RTDB listeners */ }
  unwatch() { /* noop */ }

  /** Every PING_EVERY_MS: a cheap authenticated-ish round trip; failure = dead link. */
  startKeepalive() {
    clearInterval(this.aliveTimer);
    const tick = async () => {
      if (this.stopped || !this.open) return;
      try {
        const r = await this.api('/time', { method: 'POST', body: '{}' });
        if (r && Number.isFinite(r.serverNow)) this.serverOffset = r.serverNow - Date.now();
      } catch {
        if (this.open) { console.warn('firebase socket: keepalive failed; reconnecting'); this.ws = null; this.closed(null); }
      }
    };
    this.aliveTimer = setInterval(tick, 10_000);
    tick();
  }

  stop() {
    this.stopped = true;
    clearInterval(this.aliveTimer);
    clearInterval(this.poseTimer);
    this.sendLeave();
    if (this.fb) for (const c of this.fb.listenCleanups) { try { c(); } catch { /* gone */ } }
    if (this.fb && this.fb.rdb) { try { this.fb.rdb.goOffline(); } catch { /* gone */ } }
    super.stop();
  }

  /** Best-effort leave: clears presence server-side and journals `_seen`. */
  sendLeave() {
    const secret = this.memberSecret();
    if (this.leaveSent || !this.farmId || !this.pid || !secret) return;
    this.leaveSent = true;
    const body = JSON.stringify({ farm: this.farmId, pid: this.pid, secret });
    try {
      // keepalive fetch survives pagehide like a beacon, without a third-party-capable API
      void fetch('/api/leave', { method: 'POST', body, keepalive: true, headers: { 'content-type': 'application/json' } }).catch(() => {});
      return;
    } catch { /* fall through to fetch */ }
    this.api('/leave', { method: 'POST', body }).catch(() => {});
  }

  /** Same-origin /api/* (Netlify proxies to the function). */
  async api(path, { method = 'GET', body = null } = {}) {
    const r = await fetch(`/api${path}`, {
      method,
      headers: body ? { 'content-type': 'application/json' } : {},
      body: body || undefined,
      cache: 'no-store',
    });
    let json = null;
    try { json = await r.json(); } catch { /* non-json */ }
    if (json && Number.isFinite(json.serverNow)) this.serverOffset = json.serverNow - Date.now();
    if (!r.ok) {
      const err = new Error(`api ${path} -> ${r.status}`);
      err.status = r.status;
      err.body = json;
      throw err;
    }
    return json;
  }

  /** raw() override: route each frame kind to its endpoint. */
  raw(msg) {
    if (!this.open) return;
    switch (msg.t) {
      case MSG.HELLO: {
        this.lastHello = { ...msg, farm: this.farmId };
        this.post('/hello', this.lastHello).then((res) => this.onHelloResult(res))
          .catch((err) => this.onApiError(err));
        break;
      }
      case MSG.ACT:
      case MSG.ACTS: {
        const list = msg.t === MSG.ACT ? [{ seq: msg.seq, type: msg.type, args: msg.args,
          ...(Number.isFinite(msg.at) ? { at: Math.round(msg.at) } : {}) }] : msg.list;
        this.post('/act', { farm: this.farmId, pid: this.pid, cid: this.cidOf(), secret: this.memberSecret(), acts: list })
          .then((res) => { for (const m of res.msgs || []) this.deliverReply(m); })
          .catch((err) => this.onApiError(err));
        break;
      }
      case MSG.PING:
        // answered by the inherited ping() -> raw(); we synthesize pong locally
        this.deliverNow({ t: MSG.PONG, c: msg.c, s: Date.now() + this.serverOffset });
        break;
      case MSG.MV:
        this.queuePose(msg);
        break;
      case MSG.GHOST:
        this.post('/social', { farm: this.farmId, pid: this.pid, secret: this.memberSecret(),
          kind: 'ghost', g: msg.g }).catch(() => {});
        break;
      case MSG.EMOTE:
        this.post('/social', { farm: this.farmId, pid: this.pid, secret: this.memberSecret(),
          kind: 'emote', id: msg.id }).catch(() => {});
        break;
      case MSG.MARK:
        this.post('/social', { farm: this.farmId, pid: this.pid, secret: this.memberSecret(),
          kind: 'mark', x: msg.x, z: msg.z, mkind: msg.kind }).catch(() => {});
        break;
      case MSG.CHAT:
        this.post('/social', { farm: this.farmId, pid: this.pid, secret: this.memberSecret(),
          kind: 'chat', text: msg.text }).catch(() => {});
        break;
      case MSG.RESYNC:
        if (this.lastHello) {
          this.post('/hello', { ...this.lastHello, farm: this.farmId })
            .then((res) => this.onHelloResult(res)).catch((err) => this.onApiError(err));
        }
        break;
      default: break;
    }
  }

  post(path, body) {
    return this.api(path, { method: 'POST', body: JSON.stringify(body) });
  }

  cidOf() {
    if (!this.cid && this.lastHello && this.lastHello.cid) this.cid = this.lastHello.cid;
    return this.cid;
  }

  /** rej/ack replies from /act: they carry `to` (our cid) — deliver directly. */
  deliverReply(m) {
    if (!m || typeof m !== 'object') return;
    if (m.to && this.cidOf() && m.to !== this.cidOf()) return;
    this.deliverNow(m);
  }

  /** Hello response: { msgs, close?, v } — welcome arrives here, not via RTDB. */
  onHelloResult(res) {
    if (!res || !Array.isArray(res.msgs)) return;
    for (const m of res.msgs) {
      if (m.t === MSG.WELCOME) {
        if (m.token) this.secret = m.token;
        this.deliverNow(m);
      } else if (m.t === MSG.DENY) {
        this.deliverNow(m);
        if (res.close) { this.stopped = true; this.ws = null; }
      } else {
        this.deliverNow(m);
      }
    }
  }

  onApiError(err) {
    if (err && (err.status === 404 || err.status === 410)) {
      // farm deleted: surface DELETED through the normal message path
      this.deliverNow({ t: MSG.DENY, code: 'DELETED' });
      this.stopped = true;
      this.ws = null;
      return;
    }
    // network/server error: treat like a dropped socket (reconnect + resync)
    if (this.open) { console.warn('firebase socket: request failed; reconnecting', err && err.message);
      this.ws = null; this.closed(null); }
  }

  /** mv frames -> throttled POST /presence (latest pose wins, ~10 Hz max). */
  queuePose(m) {
    const me = this.state && this.state.players && this.state.players[this.pid];
    const body = {
      farm: this.farmId, pid: this.pid, secret: this.memberSecret(),
      x: m.x, z: m.z, f: m.f, a: m.a, cx: m.cx, cz: m.cz,
      tool: m.tool ?? null, hop: m.hop === true,
      name: me ? me.name : null, color: me ? me.color : null,
    };
    this.lastPose = body;
    this.mvPending = body;
    if (this.mvTimer) return;
    this.mvTimer = setTimeout(() => {
      this.mvTimer = null;
      const p = this.mvPending;
      this.mvPending = null;
      if (!p || !this.open) return;
      this.post('/presence', p).catch(() => {});
    }, 100);
  }
}

// Firebase Functions entry: one HTTPS function `api` (all REST + transport
// calls, path-routed) and one scheduled function `tick` (catch-up + retention).
'use strict';
const { onRequest } = require('firebase-functions/v2/https');
const { onSchedule } = require('firebase-functions/v2/scheduler');
const { route } = require('./lib/routes');
const { runTick } = require('./lib/tick');

exports.api = onRequest({ cors: false, timeoutSeconds: 60, memory: '512MiB' }, async (req, res) => {
  try {
    await route(req, res);
  } catch (err) {
    console.error('[api] unhandled', err);
    if (!res.headersSent) {
      res.status(500);
      res.setHeader('content-type', 'application/json');
      res.end(JSON.stringify({ error: 'INTERNAL' }));
    }
  }
});

exports.tick = onSchedule({ schedule: 'every 10 minutes', timeoutSeconds: 540, memory: '1GiB' }, async () => {
  await runTick();
});

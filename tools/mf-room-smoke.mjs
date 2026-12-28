// Smoke: multi-farm public room — client A creates a farm (secret), opens its public room,
// client B joins via ?room=<code> with NO invite token; both must land in the same farm (p1 + p2).
// Also checks /api/lobby lists the farm and a quick-match join lands in a public farm.
import { spawn } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import puppeteer from 'puppeteer-core';

const ROOT = path.resolve(import.meta.dirname, '..');
const port = 3311;
const dataDir = fs.mkdtempSync(path.join(os.tmpdir(), 'mf-room-'));
const server = spawn(process.execPath, ['server/index.js'], {
  cwd: ROOT,
  env: { ...process.env, PORT: String(port), HH_DATA_DIR: dataDir, HH_MODE: 'multi', HH_DEV: '1' },
  stdio: ['ignore', 'pipe', 'pipe'],
});
let serverLog = '';
server.stdout.on('data', (d) => { serverLog += d; });
server.stderr.on('data', (d) => { serverLog += d; });
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const base = `http://localhost:${port}`;

const errors = [];
let browser;
try {
  for (let i = 0; i < 80 && !serverLog.includes('running at') && !serverLog.includes('listening'); i++) await sleep(100);
  // API: create farm A
  const made = await (await fetch(`${base}/api/farms`, { method: 'POST', headers: { 'content-type': 'application/json' }, body: '{}' })).json();
  if (!made?.id || !made?.secret) throw new Error(`farm create failed: ${JSON.stringify(made)} ${serverLog.slice(-300)}`);
  const id = made.id, secret = made.secret, code = id.slice(0, 6);
  // open the public room as farmer A
  const pub = await (await fetch(`${base}/api/f/${id}/public`, {
    method: 'POST', headers: { 'content-type': 'application/json', authorization: `Bearer ${secret}` }, body: JSON.stringify({ secret, on: true }),
  })).json();
  // lobby lists it
  const lobby = await (await fetch(`${base}/api/lobby`)).json();
  // room code resolves
  const roomRes = await fetch(`${base}/api/room/${code}`).then((r) => r.json());

  browser = await puppeteer.launch({
    executablePath: process.env.CHROME || 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe',
    headless: 'new',
    args: ['--no-sandbox', '--enable-unsafe-swiftshader', '--use-angle=swiftshader', '--mute-audio'],
  });
  const ctxA = await browser.createBrowserContext();
  const ctxB = await browser.createBrowserContext();
  const pageA = await ctxA.newPage();
  const pageB = await ctxB.newPage();
  for (const p of [pageA, pageB]) {
    p.on('console', (m) => { if (m.type() === 'error') errors.push(`[console.error] ${m.text()}`); });
    p.on('pageerror', (e) => errors.push(`[pageerror] ${e.message}`));
  }
  // A: personal link claim p1
  // slot picker: fill the free row's name and press Play (real path, like a player)
  const pick = async (page, name) => page.evaluate(async (n) => {
    for (let i = 0; i < 100; i++) {
      const rows = [...document.querySelectorAll('#slot-list .slot')];
      const row = rows.find((r) => r.querySelector('input.field:not(.pass)') && r.querySelector('button.btn')) ?? rows[0];
      const input = row?.querySelector('input.field:not(.pass)');
      const btn = row?.querySelector('button.btn');
      if (input && btn) {
        input.value = n;
        input.dispatchEvent(new Event('input', { bubbles: true }));
        btn.click();
        return true;
      }
      await new Promise((r) => setTimeout(r, 200));
    }
    return false;
  }, name);
  await pageA.goto(`${base}/f/${id}?name=A#k=${secret}`, { waitUntil: 'domcontentloaded', timeout: 60000 });
  if (!(await pick(pageA, 'An'))) throw new Error('A: slot picker never appeared');
  await pageA.waitForFunction(() => window.__hh?.pid, { timeout: 60000 });
  await sleep(2500);
  const aPid = await pageA.evaluate(() => window.__hh.pid);
  // quick match while the farm still has a free seat: must land on it (checked before B fills it)
  const mm = await (await fetch(`${base}/api/match`, { method: 'POST', headers: { 'content-type': 'application/json' }, body: '{}' })).json();
  // B: room link, no key at all
  await pageB.goto(`${base}/f/${id}?room=${code}&name=B`, { waitUntil: 'domcontentloaded', timeout: 60000 });
  if (!(await pick(pageB, 'Binh'))) {
    const dbg = await pageB.evaluate(() => ({
      pickerHidden: document.getElementById('slot-picker')?.hidden,
      slots: document.getElementById('slot-list')?.innerHTML?.slice(0, 300),
      gate: document.body?.innerText?.slice(0, 300),
      search: location.search,
    })).catch(String);
    throw new Error(`B: slot picker never appeared: ${JSON.stringify(dbg)}`);
  }
  await pageB.waitForFunction(() => window.__hh?.pid, { timeout: 60000 });
  await sleep(2500);
  const bPid = await pageB.evaluate(() => window.__hh.pid);
  const playersA = await pageA.evaluate(() => Object.keys(window.__hh.state?.players ?? {}));
  const playersB = await pageB.evaluate(() => Object.keys(window.__hh.state?.players ?? {}));
  console.log(JSON.stringify({
    ok: errors.length === 0 && pub?.ok === true && lobby?.farms?.some((f) => f.id === id)
      && roomRes?.ok === true && aPid && bPid && aPid !== bPid
      && playersA.length === 2 && playersB.length === 2 && mm?.id === id,
    id, code, pub, lobbyCount: lobby?.farms?.length, roomRes, aPid, bPid, playersA, playersB, match: mm, errors: errors.slice(0, 15),
  }, null, 1));
} catch (e) {
  console.log(JSON.stringify({ ok: false, fatal: String(e), errors: errors.slice(0, 15), log: serverLog.slice(-500) }));
} finally {
  await browser?.close();
  server.kill();
}

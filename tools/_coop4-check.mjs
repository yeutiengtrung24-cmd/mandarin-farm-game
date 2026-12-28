// CHẶNG 4 spot-check: HH_MODE=multi server, farm tạo qua API, bạn B vào bằng link mời ?join=,
// verify: 2 người cùng farm, chip phòng .mft-room hiện, chat quick phrases .chat-quick-btn gửi được.
import { spawn } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import puppeteer from 'puppeteer-core';

const ROOT = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const port = 3399;
const BASE = `http://localhost:${port}`;
const dataDir = fs.mkdtempSync(path.join(os.tmpdir(), 'hh-c4-'));
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const errors = [];
const out = { ok: false };

const server = spawn(process.execPath, ['server/index.js'], {
  cwd: ROOT,
  env: { ...process.env, PORT: String(port), HH_DATA_DIR: dataDir, HH_DEV: '1', HH_MODE: 'multi', HH_TZ: 'UTC' },
  stdio: ['ignore', 'pipe', 'pipe'],
});
let log = '';
server.stdout.on('data', (d) => { log += d; });
server.stderr.on('data', (d) => { log += d; });

const CHROME = process.env.CHROME || 'C:/Program Files/Google/Chrome/Application/chrome.exe';
const browser = await puppeteer.launch({ executablePath: CHROME, headless: 'new', args: ['--no-sandbox', '--use-gl=swiftshader'] });

async function device() {
  const ctx = await browser.createBrowserContext();
  const page = await ctx.newPage();
  page.on('pageerror', (e) => errors.push(`pageerror: ${e.message}`));
  page.on('console', (m) => { if (m.type() === 'error') errors.push(`console: ${m.text().slice(0, 160)}`); });
  return { ctx, page };
}
const waitFor = (page, fn, arg, timeout = 40000) => page.waitForFunction(fn, { timeout, polling: 100 }, arg);
async function claim(page, name) {
  await page.waitForSelector('#slot-picker:not([hidden]) .slot input.field', { visible: true, timeout: 40000 });
  await page.type('#slot-picker .slot input.field', name);
  await page.click('#slot-picker .slot .btn');
  await waitFor(page, () => Boolean(window.__hh?.pid && window.__hh.state && window.__hh.controller));
}

try {
  for (let i = 0; i < 150 && !log.includes('running at') && server.exitCode === null; i++) await sleep(100);
  if (!log.includes('running at')) throw new Error(`server: ${log.slice(-800)}`);

  // Farm A: tạo qua API rồi mở personal link
  const made = await (await fetch(`${BASE}/api/farms`, { method: 'POST', headers: { 'content-type': 'application/json' }, body: '{"tz":"UTC"}' })).json();
  if (!made.id || !made.secret) throw new Error(`startFarm: ${JSON.stringify(made)}`);
  const A = await device();
  await A.page.goto(`${BASE}/f/${made.id}#k=${made.secret}`, { waitUntil: 'domcontentloaded' });
  await claim(A.page, 'Rowan');
  await waitFor(A.page, () => Object.keys(window.__hh.state.players).length === 1);

  // Invite link qua API (Bearer secret)
  const inv = await (await fetch(`${BASE}/api/f/${made.id}/invite`, {
    method: 'POST', headers: { 'content-type': 'application/json', authorization: `Bearer ${made.secret}` }, body: '{}',
  })).json();
  if (!inv.token) throw new Error(`invite: ${JSON.stringify(inv)}`);
  const link = `${BASE}/f/${made.id}?join=${inv.token}`;

  // Farm B: mở link mời trên context khác (localStorage riêng = người chơi khác)
  const B = await device();
  await B.page.goto(link, { waitUntil: 'domcontentloaded' });
  await claim(B.page, 'Mia');
  out.pids = await Promise.all([A.page.evaluate(() => window.__hh.pid), B.page.evaluate(() => window.__hh.pid)]);
  await waitFor(A.page, () => Object.keys(window.__hh.state.players).length === 2, null, 20000);
  await waitFor(B.page, () => Object.keys(window.__hh.state.players).length === 2, null, 20000);
  out.playersA = await A.page.evaluate(() => Object.keys(window.__hh.state.players).sort());

  // Chip phòng trên cả 2 máy
  for (const [tag, p] of [['A', A.page], ['B', B.page]]) {
    await waitFor(p, () => Boolean(document.querySelector('.mft-room')), null, 20000).catch(() => {});
    out[`roomChip${tag}`] = await p.evaluate(() => document.querySelector('.mft-room')?.textContent ?? null);
  }

  // Chat quick phrases: mở Together -> chat -> 6 nút cụm từ
  await B.page.click('#together-btn');
  await B.page.waitForSelector('#together-menu:not([hidden])', { visible: true, timeout: 10000 });
  const chatBtns = await B.page.$$('#together-menu .social-btn');
  await chatBtns[2].click();                       // ping, emote, chat
  await B.page.waitForSelector('.chat-quick-btn', { timeout: 10000 });
  out.quickCount = await B.page.$$eval('.chat-quick-btn', (els) => els.length);
  out.quickText = await B.page.$$eval('.chat-quick-btn', (els) => els.map((e) => e.textContent));
  await B.page.click('.chat-quick-btn:nth-child(3)'); // 加油！
  await sleep(800);
  // A phải thấy dòng chat của B trong feed/toast
  out.chatSeenByA = await A.page.evaluate(() => document.body.textContent.includes('加油'));

  // Sổ tay tiến độ riêng: mỗi người một HSK level (B lên HSK3, A giữ HSK1)
  out.hskA = await A.page.evaluate(() => window.__hhMandarinTutor?.mods?.().then ? 'async' : 'n/a').catch(() => 'n/a');

  out.ok = out.pids?.[0] !== out.pids?.[1] && out.playersA?.length === 2 && out.roomChipA && out.roomChipB
    && out.quickCount === 6 && out.chatSeenByA === true && errors.length === 0;
  out.errors = errors;
} catch (e) {
  out.error = String(e.message || e).slice(0, 400);
  out.errors = errors;
} finally {
  await browser.close().catch(() => {});
  server.kill('SIGTERM');
  fs.rmSync(dataDir, { recursive: true, force: true });
}
console.log(JSON.stringify(out, null, 1));
process.exit(out.ok ? 0 : 1);

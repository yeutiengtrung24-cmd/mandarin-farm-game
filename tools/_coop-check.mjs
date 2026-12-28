// Co-op check: phát fx giả lập của ĐỒNG ĐỘI (local:false, by=p2) -> tutor phải bật quiz giúp.
import { spawn } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import puppeteer from 'puppeteer-core';

const ROOT = path.resolve(import.meta.dirname, '..');
const port = 3316;
const dataDir = fs.mkdtempSync(path.join(os.tmpdir(), 'coop-check-'));
const server = spawn(process.execPath, ['server/index.js'], {
  cwd: ROOT, env: { ...process.env, PORT: String(port), HH_DATA_DIR: dataDir, HH_DEV: '1' }, stdio: ['ignore', 'pipe', 'pipe'],
});
let serverLog = '';
server.stdout.on('data', (d) => { serverLog += d; });
server.stderr.on('data', (d) => { serverLog += d; });
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const errors = [];
let browser;
try {
  for (let i = 0; i < 80 && !serverLog.includes('running at'); i++) await sleep(100);
  browser = await puppeteer.launch({
    executablePath: process.env.CHROME || 'C:/Program Files/Google/Chrome/Application/chrome.exe',
    headless: 'new',
    args: ['--no-sandbox', '--enable-unsafe-swiftshader', '--use-angle=swiftshader', '--ignore-gpu-blocklist', '--mute-audio'],
  });
  const page = await (await browser.createBrowserContext()).newPage();
  await page.setViewport({ width: 1400, height: 900 });
  page.on('console', (m) => { if (m.type() === 'error') errors.push(`[console.error] ${m.text()}`); });
  page.on('pageerror', (e) => errors.push(`[pageerror] ${e.message}`));
  await page.goto(`http://localhost:${port}/?slot=p1&name=Coop`, { waitUntil: 'domcontentloaded', timeout: 60000 });
  await page.waitForFunction(() => window.__hh && window.__hh.state && window.__hh.pid, { timeout: 60000 });
  await sleep(4000);

  const out = await page.evaluate(async () => {
    const res = { pid: window.__hh.pid, hasEmit: typeof window.__hh.store?.emit };
    const emit = window.__hh.store?.emit?.bind(window.__hh.store);
    if (!emit) return { ...res, emitOk: false };
    // đồng đội (p2) tưới cây -> client p1 phải hiện quiz "tưới giúp"
    emit('fx', { ev: { e: 'watered', id: 'plot-x', kind: 'crop', crop: 'wheat', by: 'p2' }, by: 'p2', local: false });
    await new Promise((r) => setTimeout(r, 3500));
    res.helpTag = document.querySelector('.mft-pop .mft-tag')?.textContent ?? null;
    res.helpShown = Boolean(document.querySelector('.mft-quiz'));
    document.querySelector('.mft-pop .mft-x')?.click();
    // đồng đội giao đơn -> dialog đôi
    emit('fx', { ev: { e: 'orderFilled', slot: 1, by: 'p2' }, by: 'p2', local: false });
    await new Promise((r) => setTimeout(r, 3500));
    res.coopTag = document.querySelector('.mft-pop .mft-tag')?.textContent ?? document.querySelector('.mft-quiz .mft-tag')?.textContent ?? null;
    document.querySelector('.mft-pop .mft-x, .mft-quiz .mft-x')?.click();
    // event hệ thống (by null) không được bật gì
    emit('fx', { ev: { e: 'watered', id: 'plot-y', kind: 'crop' }, by: null, local: false });
    await new Promise((r) => setTimeout(r, 1500));
    res.sysQuiet = !document.querySelector('.mft-pop');
    return res;
  });

  console.log(JSON.stringify({ ok: errors.length === 0, ...out, errors: errors.slice(0, 8) }, null, 1));
} catch (e) {
  console.log(JSON.stringify({ ok: false, fatal: String(e), errors: errors.slice(0, 8) }));
} finally {
  try { await browser?.close(); } catch {}
  server.kill();
}

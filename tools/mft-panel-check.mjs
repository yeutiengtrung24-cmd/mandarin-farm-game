// Smoke test tạm 2: mở panel Mandarin -> tab Learn, kiểm tra section Nhập môn render.
import { spawn } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import puppeteer from 'puppeteer-core';

const ROOT = path.resolve(import.meta.dirname, '..');
const port = 3310;
const dataDir = fs.mkdtempSync(path.join(os.tmpdir(), 'mft-panel-'));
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
    executablePath: process.env.CHROME || 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe',
    headless: 'new',
    args: ['--no-sandbox', '--enable-unsafe-swiftshader', '--use-angle=swiftshader', '--ignore-gpu-blocklist', '--window-size=1400,900', '--mute-audio'],
  });
  const page = await (await browser.createBrowserContext()).newPage();
  await page.setViewport({ width: 1400, height: 900 });
  page.on('console', (m) => { if (m.type() === 'error') errors.push(`[console.error] ${m.text()}`); });
  page.on('pageerror', (e) => errors.push(`[pageerror] ${e.message}`));
  await page.goto(`http://localhost:${port}/?slot=p1&name=Smoke`, { waitUntil: 'domcontentloaded', timeout: 60000 });
  await page.waitForFunction(() => window.__hh && window.__hh.state && window.__hh.pid, { timeout: 60000 });
  await sleep(3000);
  const out = await page.evaluate(async () => {
    const ui = window.__hh.ui;
    ui.panels.open('mandarin', { tab: 'learn' });
    // chờ lazy panel + data core/ref tải xong
    for (let i = 0; i < 100; i++) {
      await new Promise((r) => setTimeout(r, 200));
      const tables = document.querySelectorAll('details.mn-ytt-table').length;
      const toneCards = [...document.querySelectorAll('.mn-games .mn-game')].filter((g) => g.querySelectorAll('.mn-vocab-chip').length >= 3).length;
      if (tables >= 2 && toneCards >= 3) return {
        basics: true,
        toneCards,
        tables,
        chips: document.querySelectorAll('.mn-vocab-chip').length,
      };
    }
    return { basics: false, html: document.querySelector('.mn-panel, .panel, [class*="mandarin"]')?.textContent?.slice(0, 200) ?? null };
  });
  await page.screenshot({ path: path.join(ROOT, 'mft-panel.png') });
  console.log(JSON.stringify({ ok: errors.length === 0, ...out, errors: errors.slice(0, 15) }, null, 1));
} catch (e) {
  console.log(JSON.stringify({ ok: false, fatal: String(e), errors: errors.slice(0, 15) }));
} finally {
  await browser?.close();
  server.kill();
}

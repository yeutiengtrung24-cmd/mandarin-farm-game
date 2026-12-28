// Solo playtest: farm actions + every Mandarin Bloom tab, collecting console/page/request errors.
import { spawn } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import puppeteer from 'puppeteer-core';

const ROOT = path.resolve(import.meta.dirname, '..');
const port = 3311;
const dataDir = fs.mkdtempSync(path.join(os.tmpdir(), 'solo-check-'));
const server = spawn(process.execPath, ['server/index.js'], {
  cwd: ROOT, env: { ...process.env, PORT: String(port), HH_DATA_DIR: dataDir, HH_DEV: '1' }, stdio: ['ignore', 'pipe', 'pipe'],
});
let serverLog = '';
server.stdout.on('data', (d) => { serverLog += d; });
server.stderr.on('data', (d) => { serverLog += d; });
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const errors = [];
const out = { tabs: {} };
let browser;
try {
  for (let i = 0; i < 80 && !serverLog.includes('running at'); i++) await sleep(100);
  if (!serverLog.includes('running at')) throw new Error(`server did not start: ${serverLog.slice(-400)}`);
  browser = await puppeteer.launch({
    executablePath: process.env.CHROME || 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe',
    headless: 'new',
    args: ['--no-sandbox', '--enable-unsafe-swiftshader', '--use-angle=swiftshader', '--ignore-gpu-blocklist', '--window-size=1400,900', '--mute-audio'],
  });
  const page = await (await browser.createBrowserContext()).newPage();
  await page.setViewport({ width: 1400, height: 900 });
  page.on('console', (m) => { if (m.type() === 'error') errors.push(`[console] ${m.text().slice(0, 200)}`); });
  page.on('pageerror', (e) => errors.push(`[pageerror] ${e.message.slice(0, 200)}`));
  page.on('requestfailed', (r) => {
    const u = r.url();
    if (!/translate\.google|gstatic|youtube|googleapis/.test(u)) errors.push(`[reqfail] ${u.slice(0, 120)} ${r.failure()?.errorText}`);
  });

  await page.goto(`http://localhost:${port}/?slot=p1&name=Solo`, { waitUntil: 'domcontentloaded', timeout: 60000 });
  await page.waitForFunction(() => window.__hh && window.__hh.state && window.__hh.pid, { timeout: 60000 });
  await sleep(3500);

  // ---- farm actions: plant 3 plots, warp a day, water, check tutor pill -------------------------
  out.plots = await page.evaluate(() => {
    const objs = window.__hh.state?.farm?.objects ?? {};
    return Object.entries(objs).filter(([, o]) => o.def === 'plot' && !o.crop).slice(0, 3).map(([id]) => id);
  });
  for (const id of out.plots) {
    out[`plant:${id}`] = await page.evaluate((pid) => JSON.stringify(window.__hh.act('plant', { id: pid, crop: 'wheat' })).slice(0, 80), id);
    await sleep(1200);
  }
  await page.evaluate(() => window.__hh.dev?.warp?.(25 * 3600 * 1000));   // +1 game day-ish
  await sleep(1500);
  for (const id of out.plots) {
    out[`water:${id}`] = await page.evaluate((pid) => JSON.stringify(window.__hh.act('water', { id: pid })).slice(0, 80), id);
    await sleep(800);
  }
  out.pill = await page.evaluate(() => document.querySelector('.mft-pill, .mft-pop')?.textContent?.replace(/\s+/g, ' ').slice(0, 100) ?? null);
  out.tutor = await page.evaluate(() => typeof window.__hhMandarinTutor);

  // ---- every mandarin tab ------------------------------------------------------------------------
  for (const tab of ['learn', 'vault', 'practice', 'talk', 'read', 'write', 'sing', 'me']) {
    const before = errors.length;
    await page.evaluate((t) => window.__hh.ui.panels.open('mandarin', { tab: t }), tab);
    await sleep(tab === 'learn' || tab === 'vault' ? 5000 : 3500);   // lazy data chunks
    out.tabs[tab] = {
      ok: errors.length === before,
      text: await page.evaluate(() => document.querySelector('.mn-root')?.textContent?.replace(/\s+/g, ' ').slice(0, 90) ?? '(empty)'),
    };
    await page.keyboard.press('Escape');
    await sleep(400);
  }

  // ---- vocab hurry button on a ripe plot ----------------------------------------------------------
  out.hurryBtn = await page.evaluate(() => !!document.querySelector('[data-study-hurry], .vocab-hurry, [data-hurry]'));

  console.log(JSON.stringify({ ...out, errors }, null, 1));
} catch (e) {
  console.log(JSON.stringify({ ok: false, error: String(e?.message ?? e), out, errors, serverLog: serverLog.slice(-500) }));
  process.exitCode = 1;
} finally {
  if (browser) await browser.close().catch(() => {});
  server.kill('SIGTERM');
  await new Promise((r) => server.once('exit', r));
  fs.rmSync(dataDir, { recursive: true, force: true });
}

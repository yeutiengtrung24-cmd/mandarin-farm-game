// CHẶNG 3 check: tab Hội Chợ + album + dialogue bank.
import { spawn } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import puppeteer from 'puppeteer-core';

const ROOT = path.resolve(import.meta.dirname, '..');
const port = 3315;
const dataDir = fs.mkdtempSync(path.join(os.tmpdir(), 'c3-check-'));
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
  await page.goto(`http://localhost:${port}/?slot=p1&name=C3`, { waitUntil: 'domcontentloaded', timeout: 60000 });
  await page.waitForFunction(() => window.__hh && window.__hh.state && window.__hh.pid, { timeout: 60000 });
  await sleep(4000);

  const out = await page.evaluate(async () => {
    const ui = window.__hh.ui;
    const T = window.__hhMandarinTutor;
    const res = {};

    // 1) Hội Chợ tab
    ui.panels.open('mandarin', { tab: 'fair' });
    for (let i = 0; i < 120; i++) {
      await new Promise((r) => setTimeout(r, 250));
      if (document.querySelectorAll('.mn-game').length >= 5) break;
    }
    res.fairGames = [...document.querySelectorAll('.mn-game .mn-lesson-title')].map((e) => e.textContent);
    // mở thử memory
    document.querySelector('[data-fair="memory"]')?.click();
    await new Promise((r) => setTimeout(r, 800));
    res.memoryCards = document.querySelectorAll('.mn-mem').length;

    // 2) Album trong tab Learn
    ui.panels.open('mandarin', { tab: 'learn' });
    for (let i = 0; i < 120; i++) {
      await new Promise((r) => setTimeout(r, 250));
      if (document.querySelector('.mn-album-grid')) break;
    }
    res.albumCards = document.querySelectorAll('.mn-album-card').length;
    res.albumTitle = document.querySelector('.mn-album-grid')?.closest('.mn-section')?.querySelector('.mn-h4')?.textContent ?? null;

    // 3) dialogueQuiz bank size (scenarios + dialogues)
    const m = await T.mods();
    const talk = await m.loadYtt('talk');
    const scenarios = (talk.SPOKEN_SCENARIOS ?? []).length;
    const pairs = [];
    for (const s of talk.SPOKEN_SCENARIOS ?? []) {
      const ls = (s.lines ?? []).filter((l) => l?.hanzi);
      for (let i = 0; i < ls.length - 1; i++) if (ls[i].speaker === 'ai' && ls[i + 1].speaker === 'user') pairs.push(1);
    }
    res.scenarios = scenarios;
    res.dialoguePairs = pairs.length;
    res.ok = await T.dialogueQuiz(m);
    await new Promise((r) => setTimeout(r, 1200));
    res.quizTag = document.querySelector('.mft-quiz .mft-tag')?.textContent ?? null;
    document.querySelector('.mft-quiz .mft-x')?.click();
    return res;
  });

  console.log(JSON.stringify({ ok: errors.length === 0, ...out, errors: errors.slice(0, 10) }, null, 1));
} catch (e) {
  console.log(JSON.stringify({ ok: false, fatal: String(e), errors: errors.slice(0, 10) }));
} finally {
  try { await browser?.close(); } catch {}
  server.kill();
}

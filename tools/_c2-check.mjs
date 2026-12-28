import { spawn } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import puppeteer from 'puppeteer-core';

const ROOT = path.resolve(import.meta.dirname, '..');
const port = 3314;
const dataDir = fs.mkdtempSync(path.join(os.tmpdir(), 'c2-check-'));
const server = spawn(process.execPath, ['server/index.js'], {
  cwd: ROOT, env: { ...process.env, PORT: String(port), HH_DATA_DIR: dataDir, HH_DEV: '1' }, stdio: ['ignore', 'pipe', 'pipe'],
});
let serverLog = '';
server.stdout.on('data', (d) => { serverLog += d; });
server.stderr.on('data', (d) => { serverLog += d; });
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

try {
  for (let i = 0; i < 80 && !serverLog.includes('running at'); i++) await sleep(100);
  const b = await puppeteer.launch({ executablePath: process.env.CHROME || 'C:/Program Files/Google/Chrome/Application/chrome.exe', headless: 'new',
    args: ['--no-sandbox', '--enable-unsafe-swiftshader', '--use-angle=swiftshader', '--ignore-gpu-blocklist', '--mute-audio'] });
  const pg = await b.newPage();
  await pg.setViewport({ width: 1400, height: 900 });
  const errs = [];
  pg.on('pageerror', (e) => errs.push(String(e)));
  pg.on('console', (m) => { if (m.type() === 'error') errs.push(m.text()); });
  await pg.goto(`http://localhost:${port}/?slot=p1&name=C2`, { waitUntil: 'domcontentloaded', timeout: 60000 });
  await pg.waitForFunction('window.__hh && window.__hh.state && window.__hh.pid', { timeout: 60000 });
  await sleep(6000);

  // 1) StrokePad: gọi trực tiếp maybeStrokePad -> popup pad hiện, canvas tồn tại
  const pad = await pg.evaluate(async () => {
    const T = window.__hhMandarinTutor;
    const m = await T.mods();
    await T.maybeStrokePad(m, 'wheat');
    await new Promise((r) => setTimeout(r, 1200));
    const pop = document.querySelector('.mft-pad-pop');
    const canvas = document.querySelector('.mft-pad-canvas');
    return {
      pop: Boolean(pop),
      canvas: Boolean(canvas),
      hanzi: pop?.querySelector('.mft-pad-hanzi')?.textContent ?? null,
      hint: pop?.querySelector('[data-hint]')?.textContent ?? null,
    };
  });

  // 2) Fever: giả lập 5 lần thu hoạch -> startFever -> popup quiz hiện
  const fever = await pg.evaluate(async () => {
    const T = window.__hhMandarinTutor;
    const m = await T.mods();
    // đóng popup pad nếu còn
    document.querySelector('.mft-pop .mft-x')?.click();
    await new Promise((r) => setTimeout(r, 300));
    let triggered = false;
    for (let i = 0; i < 5; i++) triggered = T.feverTick() || triggered;
    if (triggered) T.startFever(m);
    await new Promise((r) => setTimeout(r, 2500));
    const quiz = document.querySelector('.mft-quiz');
    return { triggered, quizShown: Boolean(quiz), qTag: quiz?.querySelector('.mft-tag')?.textContent ?? null };
  });

  // 3) Craft sell: kiểm tra craftSection render nút bán sau 'done' — kiểm tra t() keys tồn tại
  const i18n = await pg.evaluate(async () => {
    const mod = await import('/js/i18n/vi/mandarin.js').catch(() => null);
    return { craftSell: mod?.default?.['mandarin.ytt.craftSell'] ?? mod?.['mandarin.ytt.craftSell'] ?? null };
  });

  console.log(JSON.stringify({ pad, fever, i18n, errors: errs.slice(0, 6) }, null, 1));
  await b.close();
} finally {
  server.kill();
}

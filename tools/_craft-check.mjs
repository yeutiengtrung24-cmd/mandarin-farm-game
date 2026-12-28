import { spawn } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import puppeteer from 'puppeteer-core';

const ROOT = path.resolve(import.meta.dirname, '..');
const port = 3312;
const dataDir = fs.mkdtempSync(path.join(os.tmpdir(), 'craft2-'));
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
  await pg.goto(`http://localhost:${port}/?slot=p1&name=Craft`, { waitUntil: 'domcontentloaded', timeout: 60000 });
  await pg.waitForFunction('window.__hh && window.__hh.state && window.__hh.pid', { timeout: 60000 });
  await sleep(5000);

  // 1) gieo lúa -> vài từ vào SRS (seen) để pest/dialogue có dữ liệu
  const plotIds = await pg.evaluate(() => Object.entries(window.__hh.state?.farm?.objects ?? {})
    .filter(([, o]) => o.def === 'plot' && !o.crop).slice(0, 3).map(([id]) => id));
  for (const id of plotIds) await pg.evaluate((pid2) => window.__hh.act('plant', { id: pid2, crop: 'wheat' }), id);
  await sleep(6000);

  // 2) mở panel -> Lò Ghép Chữ -> bấm Ghép -> trả lời đúng -> done
  await pg.evaluate(() => window.__hh.ui.panels.open('mandarin', { tab: 'learn' }));
  await sleep(15000);
  const craftFlow = await pg.evaluate(async () => {
    const btn = document.querySelector('.mn-craft-btn');
    if (!btn) return { step: 'no-btn' };
    btn.click();
    await new Promise((r) => setTimeout(r, 800));
    const opts = [...document.querySelectorAll('.mn-craft-opt')];
    const prompt = document.querySelector('.mn-craft-q')?.textContent ?? '';
    opts[0]?.click();
    await new Promise((r) => setTimeout(r, 2200));
    return { step: 'answered', prompt, nOpts: opts.length,
      res: document.querySelector('.mn-craft-res, .mn-craft-ok')?.textContent ?? null,
      craftCards: document.querySelectorAll('.mn-craft').length };
  });

  // 3) dialogue quiz qua API tutor
  const dlg = await pg.evaluate(async () => {
    const T = window.__hhMandarinTutor;
    if (!T?.dialogueQuiz) return { ok: false, why: 'no api' };
    const m = await T.mods();
    const ok = await T.dialogueQuiz(m);
    await new Promise((r) => setTimeout(r, 800));
    const pop = document.querySelector('.mft-quiz, .mft-pop');
    return { ok, pop: pop?.textContent?.replace(/\s+/g, ' ').slice(0, 160) ?? null };
  });

  // 4) pest tick (có thể không có từ due -> popup null là đúng)
  const pest = await pg.evaluate(async () => {
    const T = window.__hhMandarinTutor;
    await T.pestTick();
    await new Promise((r) => setTimeout(r, 2500));
    return { pop: document.querySelector('.mft-pop')?.textContent?.replace(/\s+/g, ' ').slice(0, 160) ?? null };
  });

  console.log(JSON.stringify({ craftFlow, dlg, pest, errors: errs.slice(0, 5) }, null, 1));
  await b.close();
} finally {
  server.kill();
}

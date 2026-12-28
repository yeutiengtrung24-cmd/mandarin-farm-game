import { spawn } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import puppeteer from 'puppeteer-core';

const ROOT = path.resolve(import.meta.dirname, '..');
const port = 3313;
const dataDir = fs.mkdtempSync(path.join(os.tmpdir(), 'quest-check-'));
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
  await pg.goto(`http://localhost:${port}/?slot=p1&name=Quest`, { waitUntil: 'domcontentloaded', timeout: 60000 });
  await pg.waitForFunction('window.__hh && window.__hh.state && window.__hh.pid', { timeout: 60000 });
  await sleep(6000);

  // 1) chip nhiệm vụ hiện
  const chip = await pg.evaluate(() => document.querySelector('.mft-quest')?.textContent ?? null);

  // 2) bump tiến độ qua API -> mở popup
  const bumped = await pg.evaluate(async () => {
    const T = window.__hhMandarinTutor;
    const m = await T.mods();
    const pid = window.__hh.pid;
    const before = m.questState(pid);
    for (const q of before.quests) for (let i = 0; i < 6; i++) m.bumpQuest(pid, q.key, `${q.key}-${i}`);
    const after = m.questState(pid);
    T.questPop();
    await new Promise((r) => setTimeout(r, 800));
    const pop = document.querySelector('.mft-quest-pop');
    const claimBtn = pop?.querySelector('.mft-claim');
    claimBtn?.click();
    await new Promise((r) => setTimeout(r, 800));
    return {
      quests: before.quests.map((q) => q.key),
      allDone: after.quests.every((q) => q.done),
      streak: after.streak,
      claimShown: Boolean(claimBtn),
      popText: pop?.innerText?.replace(/\s+/g, ' ').slice(0, 200) ?? null,
    };
  });

  console.log(JSON.stringify({ chip, bumped, errors: errs.slice(0, 5) }, null, 1));
  await b.close();
} finally {
  server.kill();
}

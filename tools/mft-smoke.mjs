// Smoke test tạm: load game, bắt console errors, plant + water để kích popup Mandarin Tutor.
import { spawn } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import puppeteer from 'puppeteer-core';

const ROOT = path.resolve(import.meta.dirname, '..');
const port = 3309;
const dataDir = fs.mkdtempSync(path.join(os.tmpdir(), 'mft-smoke-'));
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
  if (!serverLog.includes('running at')) throw new Error(`server did not start: ${serverLog.slice(-400)}`);
  browser = await puppeteer.launch({
    executablePath: process.env.CHROME || 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe',
    headless: 'new',
    args: ['--no-sandbox', '--enable-unsafe-swiftshader', '--use-angle=swiftshader', '--ignore-gpu-blocklist', '--window-size=1400,900', '--mute-audio'],
  });
  const page = await (await browser.createBrowserContext()).newPage();
  await page.setViewport({ width: 1400, height: 900 });
  page.on('console', (m) => { if (m.type() === 'error') errors.push(`[console.error] ${m.text()}`); });
  page.on('pageerror', (e) => errors.push(`[pageerror] ${e.message}`));
  page.on('requestfailed', (r) => errors.push(`[reqfail] ${r.url()} ${r.failure()?.errorText}`));

  await page.goto(`http://localhost:${port}/?slot=p1&name=Smoke`, { waitUntil: 'domcontentloaded', timeout: 60000 });
  await page.waitForFunction(() => window.__hh && window.__hh.state && window.__hh.pid, { timeout: 60000 });
  await sleep(4000); // để dynamic import mandarin-tutor chạy

  const dock = await page.evaluate(() => !!document.querySelector('[data-dock="mandarin"]'));
  const tip = await page.evaluate(() => document.querySelector('[data-dock="mandarin"]')?.dataset?.tip ?? null);

  // 2 ô đất trống
  const plotIds = await page.evaluate(() => {
    const objs = window.__hh.state?.farm?.objects ?? {};
    return Object.entries(objs).filter(([, o]) => o.def === 'plot' && !o.crop).slice(0, 2).map(([id]) => id);
  });
  const out = { dock, tip, plotIds };
  if (plotIds.length >= 1) {
    // gieo lần 1 -> thẻ từ
    await page.evaluate((id) => window.__hh.act('plant', { id, crop: 'wheat' }), plotIds[0]);
    await sleep(4000);
    out.card1 = await page.evaluate(() => (document.querySelector('.mft-pop') ?? document.querySelector('.mft-pill'))?.textContent?.replace(/\s+/g, ' ').slice(0, 120) ?? null);
    out.lvlChip = await page.evaluate(() => document.querySelector('.mft-lvl')?.textContent ?? null);
    // gieo lần 2 -> vẫn chỉ pill (quiz là opt-in); ép quiz qua nút boost Ôn SRS
    if (plotIds[1]) {
      await page.evaluate((id) => window.__hh.act('plant', { id, crop: 'wheat' }), plotIds[1]);
      await sleep(2500);
      out.quiz2 = await page.evaluate(async () => {
        const t = window.__hhMandarinTutor;
        if (!t) return 'no-tutor';
        t.runBoost('srs');
        await new Promise((r) => setTimeout(r, 3500));
        return (document.querySelector('.mft-quiz') ?? document.querySelector('.mft-pop'))?.textContent?.replace(/\s+/g, ' ').slice(0, 160) ?? null;
      });
      // trả lời -> explain
      out.afterAnswer = await page.evaluate(async () => {
        document.querySelector('.mft-opt')?.click();
        await new Promise((r) => setTimeout(r, 300));
        return document.querySelector('.mft-explain')?.textContent ?? null;
      });
    }
    // tưới (wheat NOT_NEEDED by design) + gọi thẳng quiz tone/stroke qua pools
    out.watered = await page.evaluate((id) => JSON.stringify(window.__hh.act('water', { id })).slice(0, 80), plotIds[0]);
    out.quizKinds = await page.evaluate(async () => {
      const t = window.__hhMandarinTutor;
      if (!t) return 'no-tutor';
      const m = await t.mods();
      const pools = await t.quizPools(m);
      const seen = new Set();
      const kinds = [];
      for (let i = 0; i < 12; i++) {
        // buildQuiz không export — đoán kind qua nhiều lần showQuiz là không thực tế;
        // thay vào đó kiểm tra pools nạp đúng
        break;
      }
      return { tones: pools.tones.length, writeChars: pools.writeChars.length, farmWords: m.FARM_WORDS.length };
    });
    // ép hiện quiz tone: gọi showQuiz với pools thật nhiều lần tới khi gặp câu thanh điệu
    out.toneQuiz = await page.evaluate(async () => {
      const t = window.__hhMandarinTutor;
      const m = await t.mods();
      const pools = await t.quizPools(m);
      const word = m.FARM_WORDS[0];
      // showQuiz buildQuiz chọn kind ngẫu nhiên — gọi 8 lần, ghi lại prompt đầu tiên có 'đọc là âm nào'
      for (let i = 0; i < 8; i++) {
        await new Promise((res) => {
          t.showQuiz(word, pools, m.FARM_WORDS, res, 'test');
          setTimeout(res, 50);
        });
        const txt = document.querySelector('.mft-quiz')?.textContent ?? '';
        if (txt.includes('đọc là âm nào')) return txt.replace(/\s+/g, ' ').slice(0, 160);
      }
      return document.querySelector('.mft-pop')?.textContent?.replace(/\s+/g, ' ').slice(0, 160) ?? null;
    });
  }
  await page.screenshot({ path: path.join(ROOT, 'mft-smoke.png') });
  console.log(JSON.stringify({ ok: errors.length === 0, ...out, errors: errors.slice(0, 20) }, null, 1));
} catch (e) {
  console.log(JSON.stringify({ ok: false, fatal: String(e), errors: errors.slice(0, 20) }));
} finally {
  await browser?.close();
  server.kill();
}

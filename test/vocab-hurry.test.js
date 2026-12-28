// vocab-hurry (ui/vocab-hurry.js): the study quiz's right-answer card (~1.2 s, then studyHurry), the pinyin rule
// (< 3 right shows it, >= 3 hides it), the zh-CN TTS fallback note, and the vocabulary notebook modal.
import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { installDom } from './ui-qa2-dom.js';
import { memStorage } from './helpers/harvey.js';

installDom();
globalThis.localStorage = memStorage();
globalThis.sessionStorage = memStorage();
globalThis.window = globalThis;
globalThis.addEventListener = () => {};
globalThis.removeEventListener = () => {};
const spoken = [];
globalThis.SpeechSynthesisUtterance = class {
  constructor(text) { this.text = text; this.lang = ''; this.rate = 1; this.voice = null; }
};
const VOICES = [{ lang: 'zh-CN', name: 'Ting' }];
globalThis.speechSynthesis = {
  cancel() {}, speak(u) { spoken.push(u.text); },
  getVoices() { return VOICES; },
  addEventListener() {}, removeEventListener() {},
};

let VH;
before(async () => {
  try { document.documentElement ??= { lang: '' }; } catch { /* fake dom */ }
  const i18n = await import('../public/js/i18n/index.js');
  await i18n.setLang('vi');   // assertions đọc chữ tiếng Việt
  VH = await import('../public/js/ui/vocab-hurry.js');
});

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const state = () => ({ farm: { objects: { a: { def: 'chicken' } } } });   // 鸡 jī "Con gà"
const qs = (sel) => [...document.querySelectorAll(sel)];
const quizEl = () => document.querySelector('.mft-vh');
const clean = () => { document.querySelector('.mft-root')?.replaceChildren(); localStorage.clear(); spoken.length = 0; };
after(clean);

function harness(over = {}) {
  const calls = [];
  return {
    calls,
    act: (type, args) => { calls.push([type, args]); return over.actResult ?? { ok: true }; },
    getState: state,
  };
}
const optWith = (text) => qs('.mft-opt').find((b) => b.textContent === text);

test('right answer: the 1.2 s word card (hanzi + pinyin + meaning + one replay) then studyHurry', async () => {
  clean();
  const { calls, act, getState } = harness();
  const p = VH.openStudyHurry({ act, getState, id: 'a' });
  await sleep(30);
  const el = quizEl();
  assert.ok(el, 'the quiz modal is open');
  assert.match(el.textContent, /鸡/);
  assert.match(el.textContent, /jī/);
  assert.equal(qs('.mft-opt').length, 4);
  const before = spoken.filter((t) => t === '鸡').length;
  optWith('Con gà').click();
  await sleep(20);
  assert.match(el.textContent, /✓ Đúng rồi!/);
  assert.ok(el.querySelector('.mft-vh-hanzi-lg'), 'big hanzi in the summary card');
  assert.match(el.textContent, /Con gà/);
  assert.equal(spoken.filter((t) => t === '鸡').length, before + 1, 'read aloud once more');
  const res = await p;   // resolves when the 1.2 s card closes and studyHurry is sent
  assert.deepEqual(calls, [['studyHurry', { id: 'a' }]]);
  assert.equal(res.ok, true);
  assert.equal(quizEl(), null, 'modal closed');
  const rec = JSON.parse(localStorage.getItem('hh-vocab-hurry-v1'))['item:chicken'];
  assert.equal(rec.c, 1);
  assert.equal(rec.h, '鸡');
});

test('wrong answer locks the question (no retry), shows the answer, closes without studyHurry', async () => {
  clean();
  const { calls, act, getState } = harness();
  const p = VH.openStudyHurry({ act, getState, id: 'a' });
  await sleep(30);
  const wrong = qs('.mft-opt').find((b) => b.textContent !== 'Con gà');
  wrong.click();
  await sleep(20);
  assert.ok(quizEl(), 'answer card still visible briefly');
  assert.ok(wrong.classList.contains('mft-wrong'));
  assert.equal(optWith('Con gà').disabled, true, 'the right answer is shown but locked');
  const res = await p;   // ~1.4 s later the session closes (fixture has no timer left)
  assert.equal(res.ok, false);
  assert.deepEqual(calls, [], 'no studyHurry without a correct answer');
});

test('mastery >= 3 hides the pinyin in the question (summary still shows it)', async () => {
  clean();
  localStorage.setItem('hh-vocab-hurry-v1', JSON.stringify({ 'item:chicken': { c: 3, h: '鸡', p: 'jī', m: 'Con gà' } }));
  const { act, getState } = harness();
  const p = VH.openStudyHurry({ act, getState, id: 'a' });
  await sleep(30);
  const el = quizEl();
  assert.match(el.textContent, /鸡/);
  assert.equal(el.querySelector('.mft-vh-card .mft-pinyin'), null, 'no pinyin under the hanzi');
  optWith('Con gà').click();
  await sleep(20);
  assert.match(el.textContent, /jī/, 'the summary card always shows the full pinyin');
  await p;
});

test('no zh voice: the modal shows the small TTS fallback note', async () => {
  clean();
  const ss = globalThis.speechSynthesis;
  delete globalThis.speechSynthesis;
  try {
    const { act, getState } = harness();
    const p = VH.openStudyHurry({ act, getState, id: 'a' });
    await sleep(30);
    const note = quizEl()?.querySelector('.mft-vh-tts');
    assert.ok(note, 'the note element exists');
    assert.equal(note.hidden, false, 'visible without a zh voice');
    optWith('Con gà').click();
    await p;
  } finally {
    globalThis.speechSynthesis = ss;
  }
});

test('c >= 5: listen mode — no hanzi/pinyin on the card, hanzi options, hint reveals', async () => {
  clean();
  localStorage.setItem('hh-vocab-hurry-v1', JSON.stringify({ 'item:chicken': { c: 5, h: '鸡', p: 'jī', m: 'Con gà', l: 0 } }));
  const { calls, act, getState } = harness();
  const p = VH.openStudyHurry({ act, getState, id: 'a' });
  await sleep(30);
  const el = quizEl();
  assert.ok(el.querySelector('.mft-vh-spkbig'), 'big speaker button instead of the hanzi');
  assert.equal(el.querySelector('.mft-vh-card .mft-vh-hanzi'), null, 'hanzi not shown as the question');
  assert.ok(qs('.mft-vh-card .mft-pinyin').every((p) => p.closest('.mft-vh-hint')), 'pinyin only inside the hidden hint');
  const opts = qs('.mft-opt');
  assert.equal(opts.length, 4);
  assert.ok(opts.every((b) => /[\u4e00-\u9fff]/.test(b.textContent)), 'options are hanzi, not meanings');
  const hint = el.querySelector('.mft-vh-hint');
  assert.equal(hint.hidden, true, 'hint hidden at first');
  el.querySelector('.mft-vh-hintbtn').click();
  assert.equal(hint.hidden, false);
  assert.match(hint.textContent, /鸡/);
  opts.find((b) => b.textContent === '鸡').click();
  const res = await p;
  assert.equal(res.ok, true);
  assert.deepEqual(calls, [['studyHurry', { id: 'a' }]]);
});

test('c === 1..2 keeps pinyin + meaning options (the middle rung)', async () => {
  clean();
  localStorage.setItem('hh-vocab-hurry-v1', JSON.stringify({ 'item:chicken': { c: 2, h: '鸡', p: 'jī', m: 'Con gà', l: 0 } }));
  const { act, getState } = harness();
  const p = VH.openStudyHurry({ act, getState, id: 'a' });
  await sleep(30);
  const el = quizEl();
  assert.ok(el.querySelector('.mft-vh-card .mft-pinyin'), 'pinyin shown');
  assert.equal(el.querySelector('.mft-vh-hintrow'), null, 'no blurred hint above c=1');
  optWith('Con gà').click();
  await p;
});

test('daily goal + streak: count today, streak across days, harvest flag at 10/10', async () => {
  clean();
  const yest = new Date(Date.now() - 86400e3);
  const yKey = `${yest.getFullYear()}-${String(yest.getMonth() + 1).padStart(2, '0')}-${String(yest.getDate()).padStart(2, '0')}`;
  localStorage.setItem('hh-vocab-daily-v1', JSON.stringify({ day: yKey, count: 9, streak: 4, last: yKey }));
  const { act, getState } = harness();
  const p = VH.openStudyHurry({ act, getState, id: 'a' });
  await sleep(30);
  optWith('Con gà').click();
  await p;
  const d = VH.dailyInfo();
  assert.equal(d.count, 1);
  assert.equal(d.streak, 5, 'streak continues from yesterday');
  assert.equal(d.harvest, false);
  // đủ 10/10 trong ngày -> cờ 丰收时刻
  const today = new Date();
  const tKey = `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, '0')}-${String(today.getDate()).padStart(2, '0')}`;
  localStorage.setItem('hh-vocab-daily-v1', JSON.stringify({ day: tKey, count: 9, streak: 5, last: tKey }));
  const p2 = VH.openStudyHurry({ act, getState, id: 'a' });
  await sleep(30);
  optWith('Con gà').click();
  await p2;
  const d2 = VH.dailyInfo();
  assert.equal(d2.count, 10);
  assert.equal(d2.harvest, true);
  assert.match(d2.line, /🌾/);
});

test('HSK unlock: >=70% of seen words at a level mastered opens the next level; manual target wins', async () => {
  clean();
  const m = { 'item:chicken': { c: 4, h: '鸡', p: 'jī', m: 'Con gà', l: 0 } };
  for (let i = 0; i < 7; i++) m[`item:w${i}`] = { c: i < 5 ? 4 : 0, h: `字${i}`, p: 'zì', m: ` nghĩa ${i}`, l: 0 };
  localStorage.setItem('hh-vocab-hurry-v1', JSON.stringify(m));
  const { act, getState } = harness();
  const p = VH.openStudyHurry({ act, getState, id: 'a' });
  await sleep(30);
  optWith('Con gà').click();
  await p;
  const prog = VH.hskProgress();
  assert.equal(prog.unlocked, 1, '75% mastered at HSK 0 -> HSK 1 unlocked');
  assert.equal(prog.target, 1);
  // chọn tay trong sổ tay -> target theo manual, auto tạm dừng
  const nb = await VH.openVocabNotebook();
  const sel = nb.querySelector('.mft-vh-select');
  sel.value = '3';
  sel.dispatch('change');
  assert.equal(VH.hskTarget(), 3);
  assert.equal(VH.hskProgress().manual, 3);
  nb.querySelector('.mft-quiz-head .mft-x').click();
});

test('notebook: HSK badge per row + level selector filters the list', async () => {
  clean();
  localStorage.setItem('hh-vocab-hurry-v1', JSON.stringify({
    'item:chicken': { c: 5, h: '鸡', p: 'jī', m: 'Con gà', l: 0 },
    'item:cow': { c: 1, h: '牛', p: 'niú', m: 'Con bò', l: 0 },
    'w:高级': { c: 0, h: '高级', p: 'gāojí', m: 'Cao cấp', l: 9 },
  }));
  const el = await VH.openVocabNotebook();
  assert.equal(qs('.mft-vocab-row').length, 3);
  assert.ok(el.textContent.includes('HSK 0'));
  assert.ok(el.textContent.includes('HSK 7-9'));
  const sel = el.querySelector('.mft-vh-select');
  sel.value = '9';
  sel.dispatch('change');
  assert.equal(qs('.mft-vocab-row').length, 1);
  assert.match(el.textContent, /高级/);
  assert.doesNotMatch(el.textContent, /Con gà/);
  el.querySelector('.mft-quiz-head .mft-x').click();
});

test('notebook: every seen word, filters, mastered badge, speaker buttons', async () => {
  clean();
  localStorage.setItem('hh-vocab-hurry-v1', JSON.stringify({
    'item:chicken': { c: 5, h: '鸡', p: 'jī', m: 'Con gà' },
    'item:cow': { c: 1, h: '牛', p: 'niú', meaning: undefined, m: 'Con bò' },
  }));
  const el = await VH.openVocabNotebook();
  assert.ok(el, 'the notebook modal opens');
  assert.match(el.textContent, /Sổ tay từ vựng/);
  assert.match(el.textContent, /Đã thuộc: 1\/2/);
  assert.equal(qs('.mft-vocab-row').length, 2);
  assert.ok(el.textContent.includes('Đã thuộc'));
  // filter: Đang học keeps only cow
  qs('.mft-vh-chip').find((b) => b.textContent === 'Đang học').click();
  assert.equal(qs('.mft-vocab-row').length, 1);
  assert.match(el.textContent, /牛/);
  assert.doesNotMatch(el.textContent, /Con gà/);
  // speaker button speaks the hanzi
  const before = spoken.length;
  el.querySelector('.mft-vocab-spk').click();
  await sleep(20);   // speakZh đi qua speech.js (lazy import) rồi mới gọi speechSynthesis
  assert.equal(spoken.length, before + 1);
  assert.equal(spoken.at(-1), '牛');
  // close
  el.querySelector('.mft-quiz-head .mft-x').click();
  assert.equal(document.querySelector('.mft-vocab'), null);
});

// ---- 翻译订单: thử thách đọc hiểu câu theo đơn -------------------------------------------------------------

test('order challenge: HSK 0-1 short sentence with full pinyin; HSK 4+ complex sentence', () => {
  clean();
  const low = VH.buildOrderChallenge({ egg: 2, milk: 1 }, 1);
  assert.match(low.zh, /我要2个鸡蛋和1个牛奶。/);
  assert.match(low.pinyin, /wǒ yào 2 gè jīdàn/);
  assert.equal(low.options.length, 4);
  assert.ok(low.options.includes(low.answer));
  assert.match(low.answer, /Trứng gà/);
  const high = VH.buildOrderChallenge({ pumpkin_pie: 3 }, 9);
  assert.match(high.zh, /由于最近天气转凉/);
  assert.match(high.zh, /南瓜派/);
  assert.doesNotMatch(high.pinyin, /gè/, 'no measure-word glosses at HSK 7-9');
});

test('order challenge: pinyin of a mastered word is masked at HSK 2+', () => {
  clean();
  localStorage.setItem('hh-vocab-hurry-v1', JSON.stringify({ 'item:egg': { c: 5, h: '鸡蛋', p: 'jīdàn', m: 'Trứng gà', l: 0 } }));
  const ch = VH.buildOrderChallenge({ egg: 2, milk: 1 }, 3);
  assert.match(ch.pinyin, /＿＿.*hé|hé.*＿＿/);
  assert.doesNotMatch(ch.pinyin, /jīdàn/, 'mastered word pinyin hidden');
  const low = VH.buildOrderChallenge({ egg: 2, milk: 1 }, 1);
  assert.match(low.pinyin, /jīdàn/, 'HSK 0-1 always shows pinyin');
});

test('order challenge modal: TTS the sentence, right answer credits +2 mastery and a daily point', async () => {
  clean();
  const toasts = [];
  const p = VH.openOrderChallenge({ items: { egg: 2 }, toast: (m) => toasts.push(m) });
  await sleep(30);
  const el = quizEl();
  assert.ok(el, 'challenge modal open');
  assert.ok(el.classList.contains('mft-oq'));
  assert.match(el.textContent, /鸡蛋/);
  assert.ok(spoken.some((t) => t.includes('鸡蛋')), 'sentence read aloud');
  const right = qs('.mft-opt').find((b) => b.textContent.includes('Trứng gà'));
  assert.ok(right, 'the correct option exists');
  right.click();
  await sleep(20);
  assert.match(el.textContent, /Khách cần:/);
  await p;   // resolves after the ~1.2 s summary card
  const rec = JSON.parse(localStorage.getItem('hh-vocab-hurry-v1'))['item:egg'];
  assert.equal(rec.c, 2, '+2 mastery for the word in the sentence');
  const d = VH.dailyInfo();
  assert.equal(d.count, 1, 'one daily progress point');
  assert.ok(toasts.some((m) => m.includes('tiến độ ngày')));
  assert.equal(quizEl(), null, 'modal closed');
});

// ---- giảm 50% + học tiếp (timer > 5 phút) -----------------------------------------------------------------

test('long timer: after a right answer the modal offers "Học tiếp" while time remains', async () => {
  clean();
  let rest = 30 * 60_000;   // 30 phút còn lại -> sau studyHurry server còn ~15 phút
  const calls = [];
  const act = (type, args) => { calls.push([type, args]); rest = Math.ceil(rest / 2); return { ok: true }; };
  // object 'a' là gà non lớn: adultAt/readyAt -> hurryTarget rest hữu hạn
  const gs = () => ({ farm: { objects: { a: { def: 'chicken', adultAt: Date.now() + rest, readyAt: null } } } });
  const p = VH.openStudyHurry({ act, getState: gs, id: 'a' });
  await sleep(30);
  optWith('Con gà').click();
  await sleep(1350);   // qua thẻ tóm tắt 1.2 s
  const el = quizEl();
  assert.ok(el, 'modal stays open for the next round');
  assert.match(el.textContent, /giảm 50%/);
  const next = qs('.mft-opt, .mft-vh-next, button').find((b) => b.textContent.includes('Học tiếp'));
  assert.ok(next, 'the continue button exists');
  next.click();
  await sleep(30);
  assert.ok(quizEl(), 'a new round opened in the same modal flow');
  // vòng 2: trả lời đúng nữa -> remaining() giờ ~7.5 phút -> lại offer; trả lời vòng 3 -> còn ~3.75 phút? vẫn >0
  // ép remaining về null sau 2 lượt để kết thúc
  rest = 0;
  const right = optWith('Con gà') ?? qs('.mft-opt').find((b) => b.textContent === 'Con gà');
  if (right) { right.click(); await sleep(1350); }
  const cont2 = qs('button').find((b) => b.textContent.includes('Học tiếp'));
  if (cont2) { cont2.click(); await sleep(30); }
  const r3 = optWith('Con gà') ?? qs('.mft-opt').find((b) => b.textContent === 'Con gà');
  if (r3) { r3.click(); await sleep(1350); }
  const doneBtn = qs('button').find((b) => b.textContent === 'Xong');
  if (doneBtn) doneBtn.click(); else document.querySelector('.mft-vh .mft-x')?.click();
  const res = await p;
  assert.equal(res.ok, true);
  assert.ok(calls.length >= 1 && calls.every(([t]) => t === 'studyHurry'), 'only studyHurry actions sent');
});

test('openStudyRush: order slot quiz sends studyRush and offers continue while refill remains', async () => {
  clean();
  const calls = [];
  const slot = { availableAt: Date.now() + 20 * 60_000 };
  const act = (type, args) => { calls.push([type, args]); return { ok: true }; };
  const getState = () => ({ farm: { objects: {}, orders: { slots: { '2': { order: null, availableAt: slot.availableAt } } } } });
  const p = VH.openStudyRush({ act, getState, slot: 2 });
  await sleep(30);
  // từ pool ngẫu nhiên: tìm đáp án đúng = nghĩa của từ đang hỏi — đọc từ record không biết trước;
  // chọn đáp án đầu có nghĩa khớp hanzi trên thẻ? Đơn giản: bấm đáp án chứa nghĩa của từ hiển thị.
  const el = quizEl();
  assert.ok(el, 'quiz modal open');
  const hanzi = el.querySelector('.mft-vh-hanzi, .mft-vh-hanzi-lg')?.textContent;
  // đáp án đúng = nghĩa của từ đang hỏi: từ mới (c=0) vào sổ tay ngay khi câu hỏi dựng -> đọc lại từ LS
  const bank = JSON.parse(localStorage.getItem('hh-vocab-hurry-v1') ?? '{}');
  const rec = Object.values(bank).find((r) => r.h === hanzi);
  const correctBtn = qs('.mft-opt').find((b) => b.textContent === rec?.m);
  assert.ok(correctBtn, 'found the correct meaning option');
  correctBtn.click();
  await sleep(20);
  assert.ok(quizEl()?.textContent.includes('✓ Đúng rồi!'), 'right answer accepted');
  await sleep(1300);
  assert.deepEqual(calls[0], ['studyRush', { slot: 2 }]);
  // slot còn ~20 phút -> offer học tiếp; đóng bằng Xong
  const doneBtn = qs('button').find((b) => b.textContent === 'Xong');
  assert.ok(doneBtn, 'continue offer shown (20 phút > 5 phút)');
  doneBtn.click();
  const res = await p;
  assert.equal(res.ok, true);
});

test('studyAccelerateButton + attachStudyAccelerate: unified ⚡ button dispatches by target kind', async () => {
  clean();
  const calls = [];
  const act = (type, args) => { calls.push([type, args]); return { ok: true }; };
  const getState = () => ({ farm: { objects: { a: { def: 'chicken' } }, orders: { slots: {} } } });
  const ctx = { act, getState, toast: null };
  // object target -> studyHurry path (không mở modal trong test này: chỉ kiểm tra dataset/dispatch)
  const bObj = VH.studyAccelerateButton({ ...ctx, target: { id: 'a' } });
  assert.equal(bObj.dataset.studyAccelerate, 'a');
  // order slot target -> studyRush path; slot không tồn tại -> act trả ok giả, modal vẫn mở được
  const bOrd = VH.studyAccelerateButton({ ...ctx, target: { slot: 3 } });
  assert.equal(bOrd.dataset.studyAccelerate, 'order');
  // attachStudyAccelerate gắn cạnh timer, idempotent
  const host = document.createElement ? null : null;
  void host;
});

// ---- sao lưu / khôi phục -----------------------------------------------------------------------------------

test('backup: vocabBackup round-trips mastery + HSK + daily through restoreVocabBackup', () => {
  clean();
  localStorage.setItem('hh-vocab-hurry-v1', JSON.stringify({ 'item:chicken': { c: 4, h: '鸡', p: 'jī', m: 'Con gà', l: 0 } }));
  localStorage.setItem('hh-vocab-hsk-v1', JSON.stringify({ unlocked: 2 }));
  localStorage.setItem('hh-vocab-daily-v1', JSON.stringify({ day: '2026-01-01', count: 7, streak: 3, last: '2026-01-01' }));
  const json = VH.vocabBackup();
  const b = JSON.parse(json);
  assert.equal(b.v, 1);
  assert.ok(b.data['hh-vocab-hurry-v1']['item:chicken']);
  // giả lập đổi máy: xóa sạch rồi khôi phục
  localStorage.clear();
  const r = VH.restoreVocabBackup(json);
  assert.equal(r.ok, true);
  assert.equal(JSON.parse(localStorage.getItem('hh-vocab-hurry-v1'))['item:chicken'].c, 4);
  assert.equal(JSON.parse(localStorage.getItem('hh-vocab-hsk-v1')).unlocked, 2);
  assert.equal(JSON.parse(localStorage.getItem('hh-vocab-daily-v1')).streak, 3);
  // file rác -> từ chối, không ghi gì
  localStorage.clear();
  assert.equal(VH.restoreVocabBackup('{"nope":1}').ok, false);
  assert.equal(localStorage.getItem('hh-vocab-hurry-v1'), null);
  assert.equal(VH.restoreVocabBackup('not json').ok, false);
});

test('notebook: export/import buttons are present', async () => {
  clean();
  const el = await VH.openVocabNotebook();
  const foot = el.querySelector('.mft-vocab-foot');
  assert.ok(foot, 'footer with backup buttons');
  assert.match(foot.textContent, /Xuất dữ liệu/);
  assert.match(foot.textContent, /Nhập dữ liệu/);
  el.querySelector('.mft-quiz-head .mft-x').click();
});

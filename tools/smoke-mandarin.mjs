// Smoke: mount every Mandarin Corner tab under the life-feel DOM stub and click through a quiz, a game,
// a dialogue turn, a writing stroke and a reading quiz.
import { installFxDom, StubEl } from '../test/helpers/life-feel.js';

installFxDom({ images: 'ok' });
globalThis.Node = StubEl;
StubEl.prototype.replaceChildren = function (...cs) { this.children = []; this.append(...cs); };
const hasCls = (c, cls) => c.classList?.contains?.(cls) || (c.className ?? '').split(' ').includes(cls) || (c.attrs?.class ?? '').split(' ').includes(cls);
StubEl.prototype.querySelector = function (sel) {
  const cls = sel.replace(/^\./, '');
  const walk = (n) => {
    for (const c of n.children ?? []) {
      if (hasCls(c, cls)) return c;
      const r = walk(c); if (r) return r;
    }
    return null;
  };
  return walk(this);
};
StubEl.prototype.querySelectorAll = function (sel) {
  const cls = sel.replace(/^\./, '');
  const out = [];
  const walk = (n) => { for (const c of n.children ?? []) { if (hasCls(c, cls)) out.push(c); walk(c); } };
  walk(this);
  return out;
};
const click = (el) => el?.dispatch('click');
const toasts = [];
const ctx = { store: { pid: 'smoke' }, ui: { toast: (x) => toasts.push(String(x)) }, tab: 'learn', now: () => Date.now() };

const { mandarinPanel } = await import('../public/js/ui/panels/mandarin/index.js');
const body = new StubEl('div');
globalThis.document.body.append(body);
const mount = (tab) => { ctx.tab = tab; mandarinPanel.mount(body, ctx); };
const btns = () => body.querySelectorAll('.btn');

for (const tab of ['learn', 'vault', 'practice', 'talk', 'read', 'write', 'sing', 'me']) {
  mount(tab);
  console.log('mounted', tab, 'children:', body.children.length);
}

// learn: open lesson 1, click the QUIZ button (dataset.act=quiz), answer all questions
mount('learn');
click(body.querySelector('.mn-lesson'));
const quizBtn = btns().find((b) => b.dataset?.act === 'quiz');
console.log('quiz btn found:', !!quizBtn);
click(quizBtn);
for (let i = 0; i < 8; i++) {
  const opt = body.querySelector('.mn-opt');
  if (!opt) break;
  click(opt);
  const next = btns().filter((b) => b.classList?.contains?.('btn') && !b.classList?.contains?.('btn--ghost')).pop();
  if (next && i < 7) click(next);
}
console.log('after quiz, toasts:', toasts.slice(-2));

// practice: matching — flip two cards
mount('practice');
click(body.querySelectorAll('.mn-game')[0]);
const cards = body.querySelectorAll('.mn-card');
console.log('matching cards:', cards.length);
click(cards[0]); click(cards[1]);

// practice: sentence game — tap every tile, then Check
mount('practice');
click(body.querySelectorAll('.mn-game')[4]);
let guard = 0;
while (guard++ < 40) { const tile = body.querySelector('.mn-token.pick'); if (!tile) break; click(tile); }
const checkBtn = btns().find((b) => !b.disabled);
click(checkBtn);
console.log('sentence checked');

// practice: a quiz game (listening) — answer through
mount('practice');
click(body.querySelectorAll('.mn-game')[1]);
for (let i = 0; i < 6; i++) {
  const opt = body.querySelector('.mn-opt');
  if (!opt) break;
  click(opt);
  const next = btns().pop();
  if (next) click(next);
}
console.log('game quiz toasts:', toasts.slice(-2));

// talk: open first scenario, pick first option until done
mount('talk');
click(body.querySelector('.mn-game'));
for (let i = 0; i < 10; i++) {
  const opt = body.querySelector('.mn-opt-btn');
  if (!opt) break;
  click(opt);
}
console.log('talk toasts:', toasts.slice(-2));

// read: open first passage, start quiz, answer all
mount('read');
click(body.querySelector('.mn-game'));
click(btns().pop());
for (let i = 0; i < 8; i++) {
  const opt = body.querySelector('.mn-opt');
  if (!opt) break;
  click(opt);
  const next = btns().pop();
  if (next) click(next);
}
console.log('read toasts:', toasts.slice(-2));

// write: next stroke until mark-done appears, click it
mount('write');
for (let i = 0; i < 6; i++) { const b = btns().pop(); if (!b) break; click(b); }
console.log('write ok');

// me: pick a theme + reset arm (not confirm)
mount('me');
click(body.querySelector('.mn-theme'));
click(body.querySelector('.mn-danger .btn'));
console.log('me ok, toasts total:', toasts.length);

// ---- the ported Yêu Tiếng Trung content (loads async; give the chunks a moment) -------------------
const tick = () => new Promise((r) => setTimeout(r, 80));
await tick();

// vault: the ~11k-word library loads async — wait, then check rows + search + star toggle
mount('vault');
for (let i = 0; i < 20; i++) { await new Promise((r) => setTimeout(r, 500)); if (body.querySelectorAll('.mn-vrow').length) break; }
const vrows = body.querySelectorAll('.mn-vrow');
console.log('vault rows:', vrows.length, 'children:', body.children.length, 'connected:', body.isConnected);
if (vrows[0]) {
  click(vrows[0]);                                   // expand detail
  const star = vrows[0].querySelector?.('.mn-vrow-star') ?? body.querySelector('.mn-vrow-star');
  if (star) click(star);                             // toggle save
}
const vsearch = body.querySelector('.mn-search');
if (vsearch) { vsearch.value = '你好'; vsearch.dispatch('input'); }
console.log('vault after search:', body.querySelectorAll('.mn-vrow').length);

// practice: the extra ytt games appear under "more games" — open the sentence builder and play it
mount('practice');
await tick();
const yttGames = body.querySelectorAll('.mn-game').filter((g) => g.dataset?.yttgame);
console.log('ytt games:', yttGames.length);
const builder = yttGames.find((g) => g.dataset.yttgame === 'builder') ?? yttGames[0];
click(builder);
for (let i = 0; i < 30; i++) { const tile = body.querySelector('.mn-token.pick'); if (!tile) break; click(tile); }
const bcheck = btns().find((b) => !b.disabled && !b.classList?.contains?.('btn--ghost'));
if (bcheck) click(bcheck);
console.log('builder checked');

// sing: open the first song, mark it done
mount('sing');
await tick();
const song = body.querySelector('.mn-game');
console.log('song card:', !!song);
if (song) {
  click(song);
  const done = btns().find((b) => !b.disabled);
  if (done) click(done);
}
console.log('song toasts:', toasts.slice(-2));

// read: the collections row — open the first story collection item
mount('read');
await tick();
const collBtns = body.querySelectorAll('.mn-chip-btn');
console.log('read coll buttons:', collBtns.length);
if (collBtns.length) {
  click(collBtns[0]);
  const item = body.querySelector('.mn-game');
  if (item) {
    click(item);
    const fin = btns().find((b) => !b.disabled);
    if (fin) click(fin);
  }
}
console.log('SMOKE DONE');

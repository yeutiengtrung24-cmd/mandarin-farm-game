// The farm assistant (release 1.0, no AI): a rule-based helper panel — it reads the farm state and lists the
// chores waiting right now (ripe crops and trees, thirsty plots, animals to tend, trays to collect), each as a
// batch action, plus a "do it all" routine and a small keyword Q&A. Pure rules: no model, no network, no cost.
//
//   assistantPanel   the panel spec (title, dock, topics, mount) registered by panels/index.js
import { defOf, animalOf } from '../../../../shared/content/index.js';
import { h, createKit, empty } from './kit.js';
import { I } from './intents.js';
import { t } from '../../i18n/index.js';

/** The chores the farm needs now, by action. Pure scan of farm.objects (the rules re-check every id anyway). */
export function choresOf(state, now) {
  const out = { crops: [], trees: [], chop: [], water: [], tend: [], trays: [] };
  for (const [id, o] of Object.entries(state?.farm?.objects ?? {})) {
    if (!o || typeof o !== 'object') continue;
    if (o.crop) {
      const ready = Number.isSafeInteger(o.crop.readyAt) && o.crop.readyAt <= now;
      if (ready) out.crops.push(id);
      else if (o.crop.water === undefined && Number.isSafeInteger(o.crop.readyAt) && o.crop.readyAt > now) out.water.push(id);
      continue;
    }
    const def = defOf(o.def);
    if (def?.kind === 'tree') {
      const ready = Number.isSafeInteger(o.readyAt) && o.readyAt <= now;
      if (ready) (def.tool === 'axe' ? out.chop : out.trees).push(id);
      else if (o.water === undefined) out.water.push(id);
      continue;
    }
    if (o.home !== undefined && animalOf(o.def)) {
      if (o.readyAt === null || (Number.isSafeInteger(o.readyAt) && o.readyAt <= now)) out.tend.push(id);
      continue;
    }
    if (def?.kind === 'building' && ((o.ready ?? 0) > 0
      || (Array.isArray(o.queue) && o.queue.some((q) => q && Number.isSafeInteger(q.e) && q.e <= now)))) out.trays.push(id);
  }
  return out;
}

/** The "do it all" routine, in an order that cannot starve itself: take what is ready, then water what grows. */
export function routineOf(c) {
  const steps = [];
  if (c.crops.length) steps.push(I.harvest(c.crops));
  if (c.chop.length) steps.push(I.chop(c.chop));
  if (c.trees.length) steps.push(I.harvestTree(c.trees));
  if (c.tend.length) steps.push(I.tend(c.tend));
  if (c.trays.length) steps.push(I.collectTray(c.trays));
  if (c.water.length) steps.push(I.water(c.water));
  return steps;
}

// ---- the keyword Q&A (rule-based: a small phrase table, answers are catalog lines) ------------------------------
const QA = [
  { re: /vàng|coin|gold|money|tiền|пари|злат|金币|钱|gold/i, key: 'farm.assist.qa.coins', open: 'market' },
  { re: /đơn|order|nhiệm vụ|задач|quest|订单|任务/i, key: 'farm.assist.qa.orders', open: 'orders' },
  { re: /bánh|bread|recipe|công thức|рецепт|食谱|菜/i, key: 'farm.assist.qa.recipes', open: 'market' },
  { re: /xây|build|nhà|建造|建筑|房/i, key: 'farm.assist.qa.build', open: 'market' },
  { re: /đất|land|expand|mở rộng|土地|扩建/i, key: 'farm.assist.qa.land', open: 'expansion' },
  { re: /từ vựng|vocab|汉字|词|học|学习|mandarin/i, key: 'farm.assist.qa.vocab', open: null },
  { re: /giúp|help|làm sao|how|как|怎么|\?/i, key: 'farm.assist.qa.help', open: null },
];

/** The canned answer for a question, or null. `open` names a panel the answer's button opens. */
export function answerFor(question) {
  const q = String(question ?? '').toLowerCase();
  if (!q.trim()) return null;
  for (const row of QA) if (row.re.test(q)) return { key: row.key, open: row.open };
  return { key: 'farm.assist.qa.fallback', open: null };
}

export const assistantPanel = {
  get title() { return t('farm.assist.title'); },
  icon: null,
  size: 'side',
  dock: { get label() { return t('farm.assist.dock'); }, glyph: 'hand', order: 7, get hint() { return t('farm.assist.dockHint'); } },
  topics: ['objects', 'inventory'],
  mount(body, ctx) {
    const kit = createKit(ctx);
    const now = () => ctx.now();

    // ---- today's chores -----------------------------------------------------------------------------------------
    const choreRows = [
      { key: 'crops', act: (c) => I.harvest(c.crops) },
      { key: 'trees', act: (c) => I.harvestTree(c.trees) },
      { key: 'chop', act: (c) => I.chop(c.chop) },
      { key: 'tend', act: (c) => I.tend(c.tend) },
      { key: 'trays', act: (c) => I.collectTray(c.trays) },
      { key: 'water', act: (c) => I.water(c.water) },
    ];
    const list = h('div.pa-chores');
    const all = h('button.btn.btn--sky.pa-all', { type: 'button' });
    const choresSec = h('section.pa-sec', h('h3.pa-h', t('farm.assist.chores')), list, all);

    const up = kit.memo(list, () => [now()], () => {
      list.replaceChildren();
      const c = choresOf(ctx.store.state, now());
      const total = routineOf(c).length;
      all.hidden = total === 0;
      all.textContent = total ? t('farm.assist.all', { n: total }) : '';
      if (!total) { list.append(empty(t('farm.assist.none'), 'check')); return; }
      for (const row of choreRows) {
        const ids = c[row.key];
        if (!ids.length) continue;
        const it = row.act(c);
        list.append(h('div.pa-chore', h('span.pa-chore-txt', t(`farm.assist.${row.key}N`, { n: ids.length })),
          h('span.pa-chore-acts', kit.button({ label: t('farm.assist.do'), cls: 'pn-sm', type: () => it.type, args: () => it.args }))));
      }
      kit.refresh();
    });
    all.addEventListener('click', () => {
      const c = choresOf(ctx.store.state, now());
      for (const it of routineOf(c)) ctx.act(it.type, it.args);
    });
    body.append(choresSec);

    // ---- quick Q&A -----------------------------------------------------------------------------------------------
    const ask = h('input.pa-ask', { type: 'text', maxlength: '200', placeholder: t('farm.assist.askPh'), 'aria-label': t('farm.assist.ask') });
    const answer = h('div.pa-answer', { hidden: true });
    const chips = h('div.pa-chips', [
      'farm.assist.q.coins', 'farm.assist.q.orders', 'farm.assist.q.recipes', 'farm.assist.q.vocab',
    ].map((key) => h('button.chip.pa-chip', { type: 'button', on: { click: () => { ask.value = t(key); answerQuestion(); } } }, t(key))));
    function answerQuestion() {
      const a = answerFor(ask.value);
      answer.hidden = false;
      answer.replaceChildren();
      if (!a) return;
      const line = h('p.pa-a-text', t(a.key));
      const acts = [];
      if (a.open && typeof ctx.open === 'function') {
        acts.push(h('button.btn.btn--paper.btn--small', { type: 'button', 'data-sfx': 'own', on: { click: () => { ctx.open(a.open); ctx.close(); } } }, t('farm.assist.open')));
      }
      answer.append(line, acts.length ? h('div.pa-a-acts', ...acts) : null);
    }
    ask.addEventListener('keydown', (e) => { if (e.key === 'Enter') answerQuestion(); });
    body.append(h('section.pa-sec', h('h3.pa-h', t('farm.assist.ask')), chips, ask, answer));

    up(true);
    return { update: () => up() };
  },
};

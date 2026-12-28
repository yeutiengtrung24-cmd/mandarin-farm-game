// i18n (vi/zh): the Vietnamese and Simplified Chinese catalogs agree with English — every key exists with the same
// {params} — and the names/text tables are present in the bg shape. Machine-translated (tools/i18n-mt*.mjs), so this
// is the gate that keeps a bad batch from shipping: run `node tools/i18n-mt.mjs` to regenerate.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { AREAS, LAZY_AREAS } from '../public/js/i18n/catalogs.js';

const PARAM = /\{([A-Za-z_$][\w$]*)(?::[\w-]+)?\}/g;
const paramsOf = (v) => {
  const out = new Set();
  const walk = (x) => {
    if (typeof x === 'string') for (const m of x.matchAll(PARAM)) out.add(m[1]);
    else if (x && typeof x === 'object') Object.values(x).forEach(walk);
  };
  walk(v);
  return out;
};
// like i18n.test.js: {n} may be dropped on purpose in some languages, English-only grammar params start with '_'
const core = (v) => [...paramsOf(v)].filter((p) => p !== 'n' && !p.startsWith('_')).sort().join(',');

const areas = [
  ...AREAS.map(([a, en, l]) => [a, en, l.vi, l.zh]),
  ...await Promise.all(LAZY_AREAS.map(async ([a, en, l]) => [a, (await en()).default, l.vi, l.zh])),
];

test('every English key has a vi and a zh one, with the same {params}', async () => {
  const problems = [];
  for (const [area, en, lvi, lzh] of areas) {
    const [vi, zh] = await Promise.all([lvi().then((m) => m.default), lzh().then((m) => m.default)]);
    for (const k of Object.keys(en)) {
      for (const [l, cat] of [['vi', vi], ['zh', zh]]) {
        if (!Object.hasOwn(cat, k)) { problems.push(`${l} ${area}: '${k}' has no translation`); continue; }
        if (core(en[k]) !== core(cat[k])) {
          problems.push(`${l} ${area}: '${k}' params differ: en {${core(en[k])}} ${l} {${core(cat[k])}}`);
        }
      }
    }
    for (const [l, cat] of [['vi', vi], ['zh', zh]]) {
      for (const k of Object.keys(cat)) if (!Object.hasOwn(en, k)) problems.push(`${l} ${area}: '${k}' is only in ${l} (stale?)`);
    }
  }
  assert.deepEqual(problems, []);
});

test('the vi/zh names and texts tables exist, keyed like bg', async () => {
  for (const l of ['vi', 'zh']) {
    const names = (await import(`../public/js/i18n/${l}/names.js`));
    const n = names.names ?? names.default?.names ?? names.default;
    assert.ok(n && typeof n === 'object' && Object.keys(n).length > 500, `${l}/names.js has the content names`);
    for (const [id, e] of Object.entries(n)) {
      assert.ok(typeof e?.name === 'string' && e.name.trim(), `${l} names.${id} has a name`);
    }
    const text = (await import(`../public/js/i18n/${l}/text.js`)).default;
    assert.ok(text && typeof text === 'object', `${l}/text.js exists`);
    for (const [fam, ids] of Object.entries(text)) {
      for (const [id, node] of Object.entries(ids)) {
        assert.ok(node && typeof node === 'object', `${l} text.${fam}.${id} is a node`);
      }
    }
  }
});

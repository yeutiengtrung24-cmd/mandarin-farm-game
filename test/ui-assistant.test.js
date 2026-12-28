// ui-assistant (release 1.0, no AI): the farmhand panel's pure helpers â€” the chore scan, the do-it-all routine
// and the keyword Q&A â€” plus the preset mods' catalog shape.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { choresOf, routineOf, answerFor } from '../public/js/ui/panels/assistant.js';
import { PRESETS, presetById } from '../shared/mod/presets.js';
import { ACTIONS } from '../shared/rules/index.js';
import { parseArgs } from '../shared/rules/schema.js';

const NOW = 1_000;
const state = () => ({ farm: { objects: {
  'p.1': { def: 'plot', crop: { def: 'wheat', plantedAt: 0, readyAt: 500, water: 'p1' } },
  'p.2': { def: 'plot', crop: { def: 'carrot', plantedAt: 0, readyAt: 5000 } },
  'p.3': { def: 'plot', crop: { def: 'beet', plantedAt: 0, readyAt: 5000, water: 'p2' } },
  't.1': { def: 'apple_tree', readyAt: 400 },
  't.2': { def: 'plum_tree', readyAt: 9000, water: undefined },
  'w.1': { def: 'pine', readyAt: 100 },
  'a.1': { def: 'chicken', home: 'c1', readyAt: null },
  'a.2': { def: 'cow', home: 'b1', readyAt: 800 },
  'a.3': { def: 'sheep', home: 'p1', readyAt: 5000 },
  'b.1': { def: 'mill', queue: [{ r: 'bread', e: 300 }], made: 0 },
  'b.2': { def: 'bakery', queue: [{ r: 'pie', e: 9000 }], made: 0 },
  decor: { def: 'lantern' },
} } });

test('choresOf sorts every waiting job into its batch', () => {
  const c = choresOf(state(), NOW);
  assert.deepEqual(c.crops.sort(), ['p.1']);
  assert.deepEqual(c.water.sort(), ['p.2', 't.2']);
  assert.deepEqual(c.trees.sort(), ['t.1']);
  assert.deepEqual(c.chop.sort(), ['w.1']);
  assert.deepEqual(c.tend.sort(), ['a.1', 'a.2']);
  assert.deepEqual(c.trays.sort(), ['b.1']);
});

test('routineOf harvests first, waters last, every step a schema-valid intent', () => {
  const c = choresOf(state(), NOW);
  const steps = routineOf(c);
  assert.equal(steps[0].type, 'harvest');
  assert.equal(steps.at(-1).type, 'water');
  assert.equal(steps.filter((s) => s.type === 'tend').length, 1);
  for (const it of steps) {
    assert.ok(Object.hasOwn(ACTIONS, it.type), `${it.type} is a rules action`);
    assert.ok(parseArgs(ACTIONS[it.type].schema, it.args), `${it.type} args parse`);
  }
});

test('answerFor matches keywords and always answers', () => {
  assert.equal(answerFor('làm sao kiếm vàng?').key, 'farm.assist.qa.coins');
  assert.equal(answerFor('how do I cook bread?').open, 'market');
  assert.equal(answerFor('what are the orders?').key, 'farm.assist.qa.orders');
  assert.equal(answerFor(''), null);
  assert.equal(answerFor('   '), null);
  assert.equal(answerFor('blorf snizzle').key, 'farm.assist.qa.fallback');
});

test('preset mods: three curated entries, each a function returning a files map', () => {
  assert.deepEqual(PRESETS.map((p) => p.id), ['moonlight', 'firefly', 'everything']);
  for (const p of PRESETS) {
    const files = p.files();
    assert.ok(files['mod.json']?.title?.en, `${p.id} has an English title`);
    assert.ok(files['mod.json']?.title?.bg, `${p.id} has a Bulgarian title`);
    assert.equal(typeof presetById(p.id), 'object');
  }
  assert.equal(presetById('nope'), null);
});

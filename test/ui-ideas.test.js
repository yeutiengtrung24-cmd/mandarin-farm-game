// "Suggest an idea" in the game and on the landing page: every string of the 'front' catalog in use, and no HTML
// written by the game's new modules. The landing side's own checks: test/front.test.js.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { ROOT } from './helpers.js';
import FRONT_TEXT from '../public/js/i18n/en/front.js';
import { CATEGORIES } from '../public/js/front/ideas.js';


test('front: every catalog string is used (landing.html or the client code), and the catalog has no HTML', () => {
  const files = ['public/landing.html', ...['public/js/landing.js', 'public/js/ui/ideas.js']]
    .concat(fs.readdirSync(path.join(ROOT, 'public/js/front')).map((f) => `public/js/front/${f}`))
    .filter((f) => !f.endsWith('/text.js'));
  const src = files.map((f) => fs.readFileSync(path.join(ROOT, f), 'utf8')).join('\n');
  // keys built from a code ('front.ideas.cat.' + id, 'front.ideas.err.' + code) are used through their prefix
  const dynamic = ['front.ideas.cat.', 'front.ideas.err.'];
  for (const key of Object.keys(FRONT_TEXT)) {
    const used = src.includes(`'${key}'`) || src.includes(`"${key}"`) || src.includes(`:${key}`) || dynamic.some((p) => key.startsWith(p));
    assert.ok(used, `unused catalog key ${key}`);
    for (const v of typeof FRONT_TEXT[key] === 'object' ? Object.values(FRONT_TEXT[key]) : [FRONT_TEXT[key]]) {
      assert.ok(!/[<>]/.test(v), `${key} carries markup`);
    }
  }
  for (const [cat] of CATEGORIES) assert.ok(FRONT_TEXT[`front.ideas.cat.${cat}`], cat);
  for (const code of ['category', 'short', 'long', 'name', 'contact', 'RATE', 'FULL', 'BAD', 'NET']) assert.ok(FRONT_TEXT[`front.ideas.err.${code}`], code);
});


test('ideas ui: the new game modules never write HTML', () => {
  for (const f of ['public/js/ui/ideas.js']) {
    const src = fs.readFileSync(path.join(ROOT, f), 'utf8');
    assert.ok(!/innerHTML|outerHTML|insertAdjacentHTML|document\.write|new DOMParser/.test(src), `${f} writes HTML`);
  }
});

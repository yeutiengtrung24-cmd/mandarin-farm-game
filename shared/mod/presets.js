// Preset mods (release 1.0, "mod mẫu" — no AI): curated, hand-written file sets a farmer installs in one tap from
// the helper's Mods tab. They go through the exact same pipeline as an agent's work (parse -> compile -> validate ->
// stage -> apply in server/mods), so a preset can never do what a generated mod cannot.
//   PRESETS        [{ id, title: {en,bg}, summary: {en,bg}, files: () => filesMap }]
//   presetById(id) the entry, or null
import { moonlight, everything } from './examples.js';

const title = (en, bg) => ({ format: 1, title: { en, bg } });

/** A small decor mod of our own: a firefly lantern for the porch. */
const firefly = () => ({
  'mod.json': title('Firefly Evening', 'Призорна вечер'),
  'content/decor/x_firefly_lantern.json': { id: 'x_firefly_lantern', like: 'lantern', cost: 450, hue: '#FFE98A',
    text: {
      en: { name: 'Firefly Lantern', desc: 'A little lantern that hums with summer light' },
      bg: { name: 'Фералница за светлинки', g: 'f', pl: 'фералници за светлинки', count: 'фералници за светлинки',
        def: 'фералницата за светлинки', defObj: 'фералницата за светлинки', plDef: 'фералниците за светлинки',
        desc: 'Малка фералница, която свети с лятна светлина' } } },
});

export const PRESETS = Object.freeze([
  { id: 'moonlight', minLevel: 15, title: { en: 'Moonlight Harvest', bg: 'Лунна жътва' },
    summary: { en: 'A glowing moon melon, a melon pie recipe and a letter from Mabel', bg: 'Светещ се лунен пъпеш, пай с пъпеш и писмо от Мейбъл' },
    files: moonlight },
  { id: 'firefly', minLevel: 9, title: { en: 'Firefly Evening', bg: 'Призорна вечер' },
    summary: { en: 'A little firefly lantern for the porch', bg: 'Малка фералница за светлинки за чупката' },
    files: firefly },
  { id: 'everything', minLevel: 15, title: { en: 'The Whole Orchard', bg: 'Цялата градина' },
    summary: { en: 'Every mod family at once: crop, tree, recipe, animal, decor, tuning and sky', bg: 'Всички семейства наведнъж: култура, дърво, рецептата, животно, декорация, настройка и небе' },
    files: everything },
]);

export function presetById(id) {
  return PRESETS.find((p) => p.id === id) ?? null;
}

// The Mandarin Bloom ("Yêu Tiếng Trung" inside Harvest Hollow): a personal Chinese-learning
// notebook per farmer — the 1,095-lesson roadmap, word vault, practice drills, conversation
// scripts, graded readings, stroke-order writing, karaoke and a progress page with XP/streak/
// badges/themes. Progress lives in localStorage (store.js); nothing touches the farm state.
//
// Registered lazily by ui/panels/index.js (like the gift sheet): the module — and its ~90 KB of
// content data — loads on the first open. Its i18n area 'mandarin' is registered eagerly by
// i18n/catalogs.js so the dock label is translated before the first open.
import { ensureStylesheet } from '../../dom.js';
import { assetUrl } from '../../../net/asset-base.js';
import { t } from '../../../i18n/index.js';
import { mountLearn } from './view-learn.js';
import { mountPlay } from './view-play.js';
import { mountTalk } from './view-talk.js';
import { mountRead } from './view-read.js';
import { mountWrite } from './view-write.js';
import { mountSing } from './view-sing.js';
import { mountMe } from './view-me.js';
import { mountVault } from './view-vault.js';

const CSS_HREF = '/css/panels-mandarin.css';
const VIEWS = { learn: mountLearn, vault: mountVault, practice: mountPlay, talk: mountTalk, read: mountRead, write: mountWrite, sing: mountSing, me: mountMe };

export const mandarinPanel = {
  get title() { return t('mandarin.title'); },
  icon: null,
  size: 'wide',
  tabs: () => [
    { id: 'learn', label: t('mandarin.tab.learn'), icon: assetUrl('/assets/mb/icons/learning/mb-lesson.svg') },
    { id: 'vault', label: t('mandarin.tab.vault'), icon: assetUrl('/assets/mb/icons/learning/mb-dictionary.svg') },
    { id: 'practice', label: t('mandarin.tab.practice'), icon: assetUrl('/assets/mb/icons/learning/mb-quiz.svg') },
    { id: 'talk', label: t('mandarin.tab.talk'), icon: assetUrl('/assets/mb/icons/learning/mb-dialogue.svg') },
    { id: 'read', label: t('mandarin.tab.read'), icon: assetUrl('/assets/mb/icons/learning/mb-reading.svg') },
    { id: 'write', label: t('mandarin.tab.write'), icon: assetUrl('/assets/mb/icons/learning/mb-writing.svg') },
    { id: 'sing', label: t('mandarin.tab.sing'), icon: assetUrl('/assets/mb/icons/learning/mb-headphones.svg') },
    { id: 'me', label: t('mandarin.tab.me'), icon: assetUrl('/assets/mb/icons/gamification/mb-star.svg') },
  ],
  mount(body, ctx) {
    ensureStylesheet(assetUrl(CSS_HREF));
    body.classList.add('mn-root');
    const mount = VIEWS[ctx.tab] || mountLearn;
    const inst = mount(body, ctx) || {};
    return {
      update: (ch) => inst.update?.(ch),
      destroy: () => { body.classList.remove('mn-root'); inst.destroy?.(); },
    };
  },
};

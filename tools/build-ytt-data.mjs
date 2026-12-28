// Generates public/js/ui/panels/mandarin/data/ytt-*.js from the yeutiengtrung
// TypeScript data layer. Shadow-copies src/data + needed utils/types into
// tools/.ytt-src, rewrites extensionless imports to explicit .ts specifiers,
// converts value imports of '../types' into `import type`, then imports the
// modules with Node's native type stripping and serializes the exports.
//
// Run: node tools/build-ytt-data.mjs
import {
  cpSync, existsSync, mkdirSync, readdirSync, readFileSync, rmSync, statSync, writeFileSync,
} from 'node:fs';
import { dirname, join, relative } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const SRC = join(ROOT, 'yeutiengtrung', 'src');
const SHADOW = join(ROOT, 'tools', '.ytt-src');
const OUT = join(ROOT, 'public', 'js', 'ui', 'panels', 'mandarin', 'data');

// ---------- 1. shadow copy ----------
rmSync(SHADOW, { recursive: true, force: true });
mkdirSync(join(SHADOW, 'data'), { recursive: true });
mkdirSync(join(SHADOW, 'utils'), { recursive: true });
cpSync(join(SRC, 'data'), join(SHADOW, 'data'), { recursive: true });
cpSync(join(SRC, 'types.ts'), join(SHADOW, 'types.ts'));
for (const u of ['numberToChinese.ts', 'shuffle.ts']) {
  cpSync(join(SRC, 'utils', u), join(SHADOW, 'utils', u));
}

// ---------- 2. rewrite imports ----------
function fixSpec(spec, fileDir) {
  if (!spec.startsWith('.')) return spec;
  if (/\.(ts|tsx|js|jsx|mts|cts|json)$/.test(spec)) return spec;
  const base = join(fileDir, spec);
  if (existsSync(base + '.ts')) return spec + '.ts';
  if (existsSync(join(base, 'index.ts'))) return spec + '/index.ts';
  if (existsSync(base + '.js')) return spec + '.js';
  return spec + '.ts';
}

function rewrite(file) {
  const dir = dirname(file);
  let text = readFileSync(file, 'utf8');
  // value imports from '../types' are all interfaces/types -> make them `import type`
  text = text.replace(
    /import\s+(\{[\s\S]*?\})\s+from\s+'\.\.\/types'/g,
    "import type $1 from '../types.ts'",
  );
  // add explicit extensions to relative specifiers (from '...' / import('...') / export ... from '...')
  text = text.replace(
    /(from\s*|import\s*\(?\s*)'(\.{1,2}\/[^']+)'/g,
    (m, pre, spec) => `${pre}'${fixSpec(spec, dir)}'`,
  );
  writeFileSync(file, text);
}

function walk(dir) {
  for (const name of readdirSync(dir)) {
    const p = join(dir, name);
    if (statSync(p).isDirectory()) walk(p);
    else if (name.endsWith('.ts')) rewrite(p);
  }
}
walk(join(SHADOW, 'data'));
rewrite(join(SHADOW, 'types.ts'));
for (const u of ['numberToChinese.ts', 'shuffle.ts']) rewrite(join(SHADOW, 'utils', u));

// ---------- 3. section map ----------
// [moduleFile, [[exportName | 'default', jsonName], ...]]
const D = (f) => `data/${f}`;
const sections = {
  'ytt-core': [
    [D('chineseData.ts'), [
      'LEVEL_CONFIGS', 'TONE_INFOS', 'PINYIN_INITIALS', 'PINYIN_FINALS',
      'RADICALS_DATA', 'FLASHCARDS_DATA', 'DIALOGUES_DATA',
      'SENTENCE_BUILDER_QUESTIONS', 'CHENGYU_EXTENDED_DATA', 'MOVIE_SCENES_DATA',
      'GRAMMAR_PATTERNS', 'QUIZ_QUESTIONS', 'PINYIN_DATA', 'CORE_RADICALS',
      'LIU_SHU_METHODS', 'LEVEL1_VOCAB', 'LEVEL1_QUIZ',
    ]],
    [D('pinyinSyllables.ts'), ['PINYIN_SYLLABLES']],
    [D('pinyinSyllablesDict.ts'), ['DICT_SYLLABLE_EXAMPLES']],
    [D('baseVocabulary.ts'), ['BASE_VOCABULARY']],
  ],
  'ytt-hsk': [
    [D('hsk3SupplementData.ts'), [['default', 'HSK3_SUPPLEMENT']]],
    [D('globalChineseDb.ts'), ['GLOBAL_CHINESE_DB']],
    [D('hsk6DrillsExtra.ts'), ['HSK6_DRILLS_EXTRA']],
  ],
  'ytt-ref': [
    [D('hanziMnemonicsData.ts'), ['HANZI_MNEMONICS']],
    [D('strokeData.ts'), ['EIGHT_BASIC_STROKES', 'STROKE_RULES']],
    [D('writingData.ts'), ['WRITING_CHARACTERS']],
    [D('kangxiRadicals.ts'), ['KANGXI_214']],
    [D('primaryPedagogyData.ts'), [
      'FULL_THANH_MAU', 'FULL_VAN_MAU', 'NUMBERS_0_TO_10', 'ALPHABET_DATA',
      'SPELLING_FINALS_DATA', 'SPELLING_EXAMPLES', 'TONES_DATA', 'NUMBERS_DATA',
      'BASIC_STROKES_DATA', 'STROKE_ORDER_RULES',
    ]],
    [D('roadmapData.ts'), [
      'LEARNING_STAGES', 'TEN_MILESTONES', 'ROADMAP_NODES', 'SNAKE_SEGMENTS',
    ]],
    [D('threeYearPlanData.ts'), [
      'TOTAL_PLAN_DAYS', 'DAILY_TARGET_MINUTES', 'THREE_YEAR_PHASES',
      'GOLDEN_STUDY_RULES', 'ENV_SETUP_CHECKLIST', 'LIFELONG_NATIVE_RESOURCES',
    ]],
    [D('toneSandhiData.ts'), ['TONE_SANDHI_EXAMPLES']],
    [D('toneSandhiGenerated.ts'), ['TONE_SANDHI_GENERATED']],
    [D('listeningData.ts'), ['TONE_SANDHI_RULES']],
    [D('neutralToneData.ts'), ['NEUTRAL_TONE_WORDS']],
    [D('erLiangData.ts'), ['ER_LIANG_EXAMPLES', 'ER_LIANG_RULES']],
    [D('countingNumbers.ts'), ['COUNTING_NUMBERS']],
    [D('colloquialData.ts'), ['COLLOQUIAL_DATABASE']],
  ],
  'ytt-grammar': [
    [D('grammarPointsData.ts'), ['GRAMMAR_POINTS_RAW']],
    [D('grammarExamplesData.ts'), ['GRAMMAR_CURATED_EXAMPLES']],
    [D('grammarPointsEn.ts'), ['GRAMMAR_POINTS_EN']],
    [D('grammarExamplesEn.ts'), ['GRAMMAR_EXAMPLES_EN']],
    [D('curriculumExtendedData.ts'), [
      'GRAMMAR_PATTERNS_EXTENDED', 'PROVERBS_AND_XIEHOUYU',
      'CLASSICAL_WENYAN_PASSAGES', 'HSK6_SUMMARY_DRILLS',
    ]],
    [D('curriculumExtendedEn.ts'), ['WENYAN_PASSAGES_EN', 'PROVERBS_EN', 'HSK6_DRILLS_EN']],
    [D('proverbsExtra.ts'), ['PROVERBS_EXTRA']],
    [D('wenyanExtra.ts'), ['WENYAN_EXTRA']],
  ],
  'ytt-talk': [
    [D('conversationData.ts'), [
      'CONVERSATION_PHRASE_BANK', 'CONVERSATION_TOPICS', 'CONVERSATION_SENTENCES',
      'CONVERSATION_CATEGORIES',
    ]],
    [D('conversationDataEn.ts'), [
      'CONVERSATION_SUBJECTS_EN', 'EN_OK_SUBJECT', 'NEUTRAL_FRAMES_EN',
      'STATE_FRAMES_EN', 'EVENT_FRAMES_EN', 'EN_FRAME_POOLS',
      'UNIVERSAL_SENTENCES_EN', 'CONVERSATION_CATEGORY_EN', 'CONVERSATION_SEED_EN',
    ]],
    [D('spokenDialogueData.ts'), ['SPOKEN_SCENARIOS']],
    [D('curriculumExtendedData.ts'), ['DIALOGUES_EXTENDED']],
    [D('fallbackSentences.ts'), ['FALLBACK_SENTENCES_POOL']],
  ],
  'ytt-stories': [
    [D('shortStoriesData.ts'), ['SHORT_STORIES', 'ALL_SHORT_STORIES']],
    [D('shortStoriesGenerated.ts'), ['GENERATED_STORIES']],
    [D('shortStoriesEn.ts'), ['STORY_EN']],
    [D('chineseFablesData.ts'), ['CHINESE_FABLES_DATABASE', 'ALL_CHINESE_FABLES']],
    [D('fablesExtra.ts'), ['FABLES_EXTRA']],
    [D('chineseFablesEn.ts'), ['FABLE_CATEGORY_EN', 'FABLE_EN']],
    [D('chineseNewsData.ts'), ['CHINESE_NEWS_DATABASE']],
    [D('newsExtra.ts'), ['NEWS_EXTRA']],
    [D('chineseNewsEn.ts'), ['NEWS_CATEGORY_EN', 'NEWS_EN']],
    [D('movieScenesExtra.ts'), ['MOVIE_SCENES_EXTRA']],
    [D('douyinClipData.ts'), ['DOUYIN_CLIPS']],
  ],
  'ytt-songs': [
    [D('chineseSongsData.ts'), ['CHINESE_SONGS_DATABASE']],
    [D('songsEn/index.ts'), ['SONGS_EN', 'SONGS_TITLE_EN']],
    [D('karaokeCatalog.ts'), ['KARAOKE_VIDEO_LIST']],
    [D('karaokeVideoCatalog.ts'), ['KARAOKE_VIDEO_CATALOG']],
  ],
  'ytt-classics': [
    [D('classicsEast.ts'), ['SANZI_JING_ITEMS', 'SI_SHU_ITEMS']],
    [D('classicsWest.ts'), ['WU_JING_ITEMS', 'NOVEL_ITEMS']],
  ],
  'ytt-games': [
    [D('gamesRegistry.ts'), ['GAMES_REGISTRY']],
    [D('millionaireData.ts'), ['MILLIONAIRE_QUESTION_BANK']],
    [D('minimalPairsData.ts'), ['MINIMAL_PAIRS']],
    [D('minimalPairsGenerated.ts'), ['MINIMAL_PAIRS_GENERATED']],
    [D('listeningData.ts'), ['LISTENING_CHALLENGES']],
    [D('curriculumExtendedData.ts'), ['SENTENCE_BUILDER_EXTENDED', 'QUIZ_QUESTIONS_EXTENDED']],
  ],
};

// ---------- 4. import + serialize ----------
mkdirSync(OUT, { recursive: true });
const modCache = new Map();
async function loadMod(rel) {
  if (!modCache.has(rel)) {
    modCache.set(rel, import(pathToFileURL(join(SHADOW, rel)).href));
  }
  return modCache.get(rel);
}

let totalBytes = 0;
for (const [file, mods] of Object.entries(sections)) {
  const seen = new Set();
  const parts = [];
  for (const [rel, exports_] of mods) {
    const mod = await loadMod(rel);
    for (const entry of exports_) {
      const [from, as] = Array.isArray(entry) ? entry : [entry, entry];
      if (seen.has(as)) { console.warn(`  ! dup export ${as} in ${file}, skipped`); continue; }
      seen.add(as);
      const value = from === 'default' ? mod.default : mod[from];
      if (value === undefined) { console.warn(`  ! ${rel} has no export ${from}`); continue; }
      const json = JSON.stringify(value);
      if (json === undefined) { console.warn(`  ! ${as} not serializable`); continue; }
      parts.push(`export const ${as} = ${json};`);
    }
  }
  const body = `// AUTO-GENERATED by tools/build-ytt-data.mjs from yeutiengtrung/src/data — do not edit.\n` +
    parts.join('\n') + '\n';
  const out = join(OUT, `${file}.js`);
  writeFileSync(out, body);
  const kb = (Buffer.byteLength(body) / 1024).toFixed(0);
  totalBytes += Buffer.byteLength(body);
  console.log(`${file}.js  ${kb} KB  (${parts.length} exports)`);
}
console.log(`total ${(totalBytes / 1024 / 1024).toFixed(2)} MB -> ${relative(ROOT, OUT)}`);

import fs from 'node:fs';
const add = {
  'public/js/i18n/en/mandarin.js': `  'mandarin.tab.fair': 'Fair',
  'mandarin.fair.sub': 'Town festival mini-games — earn bonus coins & XP.',
  'mandarin.fair.quiz': 'HSK Quiz-off',
  'mandarin.fair.millionaire': 'Chinese Millionaire',
  'mandarin.fair.memory': 'Memory Match',
  'mandarin.fair.song': 'Guess the Lyrics',
  'mandarin.fair.story': 'Story & Gift',
  'mandarin.fair.memorySub': 'Match Hanzi to meanings — 6 pairs from the HSK vault.',
  'mandarin.fair.claim': 'Finish Reading — Claim Gift',
  'mandarin.fair.claimed': 'Gift claimed!',
  'mandarin.album.title': 'Mandarin Bloom Herbarium',
  'mandarin.album.sub': 'Master enough words in a theme to unlock a Bloom badge + farm rewards.',
`,
  'public/js/i18n/vi/mandarin.js': `  'mandarin.tab.fair': 'Hội Chợ',
  'mandarin.fair.sub': 'Mini-game hội chợ thị trấn — kiếm Xu & XP phụ.',
  'mandarin.fair.quiz': 'Đố vui HSK',
  'mandarin.fair.millionaire': 'Ai là triệu phú',
  'mandarin.fair.memory': 'Thẻ trí nhớ',
  'mandarin.fair.song': 'Đoán lời bài hát',
  'mandarin.fair.story': 'Truyện & quà',
  'mandarin.fair.memorySub': 'Ghép chữ Hán với nghĩa — 6 cặp từ kho HSK.',
  'mandarin.fair.claim': 'Đọc xong — Nhận quà',
  'mandarin.fair.claimed': 'Đã nhận quà!',
  'mandarin.album.title': 'Vườn Bách Thảo Mandarin Bloom',
  'mandarin.album.sub': 'Thuộc đủ số từ mỗi chủ đề để mở Huy hiệu Bloom + thưởng nông trại.',
`,
  'public/js/i18n/zh/mandarin.js': `  "mandarin.tab.fair": "集市",
  "mandarin.fair.sub": "小镇嘉年华小游戏——赚取额外金币与经验。",
  "mandarin.fair.quiz": "HSK问答赛",
  "mandarin.fair.millionaire": "中文百万富翁",
  "mandarin.fair.memory": "记忆配对",
  "mandarin.fair.song": "猜歌词",
  "mandarin.fair.story": "故事与礼物",
  "mandarin.fair.memorySub": "汉字配释义——6对HSK词汇。",
  "mandarin.fair.claim": "读完领取礼物",
  "mandarin.fair.claimed": "礼物已领取！",
  "mandarin.album.title": "Mandarin Bloom植物图鉴",
  "mandarin.album.sub": "掌握每个主题足够词汇即可解锁Bloom徽章与农场奖励。",
`,
  'public/js/i18n/bg/mandarin.js': `  "mandarin.tab.fair": "Пазар",
  "mandarin.fair.sub": "Мини-игри на градския празник — спечелете допълнителни монети и опит.",
  "mandarin.fair.quiz": "HSK-викторина",
  "mandarin.fair.millionaire": "Китайски милионер",
  "mandarin.fair.memory": "Паметни двойки",
  "mandarin.fair.song": "Познай текста",
  "mandarin.fair.story": "Приказка и подарък",
  "mandarin.fair.memorySub": "Съчетайте йероглифи със значения — 6 двойки от HSK хранилището.",
  "mandarin.fair.claim": "Прочети и вземи подаръка",
  "mandarin.fair.claimed": "Подаръкът е взет!",
  "mandarin.album.title": "Атлас Mandarin Bloom",
  "mandarin.album.sub": "Научете достатъчно думи от всяка тема, за да отключите значка Bloom и награди.",
`,
};
for (const [f, block] of Object.entries(add)) {
  let s = fs.readFileSync(f, 'utf8');
  const anchor = Object.keys(add).length && f.includes('en/') ? "'mandarin.tab.me':" : f.includes('vi/') ? "'mandarin.tab.me':" : f.includes('zh/') ? '"mandarin.tab.me":' : '"mandarin.tab.me":';
  // chèn sau dòng tab.me của từng file
  const lines = s.split('\n');
  const idx = lines.findIndex((l) => l.includes(anchor));
  if (idx < 0) { console.log('NO ANCHOR', f); continue; }
  lines.splice(idx + 1, 0, block.trimEnd());
  fs.writeFileSync(f, lines.join('\n'));
  console.log('ok', f);
}

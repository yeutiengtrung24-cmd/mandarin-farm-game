import fs from 'node:fs';
const f = 'public/js/i18n/zh/mandarin.js';
const s = fs.readFileSync(f, 'utf8');
const block = `  "mandarin.tab.fair": "集市",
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
  "mandarin.album.sub": "掌握每个主题足够词汇即可解锁Bloom徽章与农场奖励。",`;
const lines = s.split('\n');
const i = lines.findIndex((l) => l.includes("'mandarin.tab.me':"));
if (i < 0) { console.log('NO ANCHOR'); process.exit(1); }
lines.splice(i + 1, 0, block);
fs.writeFileSync(f, lines.join('\n'));
console.log('ok');

import fs from 'node:fs';
const edits = {
  'public/js/i18n/en/mandarin.js': [
    ['worth double coins.', 'worth 2.5× coins.'],
    ['"mandarin.ytt.craftProgress": "{n} compounds forged",',
     '"mandarin.ytt.craftProgress": "{n} compounds forged",\n  "mandarin.ytt.craftSell": "Sell at Market +{xp} XP",\n  "mandarin.ytt.craftSold": "Sold — premium goods!",'],
  ],
  'public/js/i18n/vi/mandarin.js': [
    ['bán gấp đôi Xu.', 'bán gấp 2.5 lần Xu.'],
    ['"mandarin.ytt.craftProgress": "Đã ghép {n} từ",',
     '"mandarin.ytt.craftProgress": "Đã ghép {n} từ",\n  "mandarin.ytt.craftSell": "Bán ở Chợ +{xp} XP",\n  "mandarin.ytt.craftSold": "Đã bán — hàng cao cấp!",'],
  ],
  'public/js/i18n/zh/mandarin.js': [
    ['双倍金币的高级货物', '2.5倍金币的高级货物'],
    ['"mandarin.ytt.craftProgress": "已合成 {n} 词",',
     '"mandarin.ytt.craftProgress": "已合成 {n} 词",\n  "mandarin.ytt.craftSell": "在市场出售 +{xp} XP",\n  "mandarin.ytt.craftSold": "已出售——高级货物！",'],
  ],
  'public/js/i18n/bg/mandarin.js': [
    ['на двойна цена', 'на 2,5 пъти по-висока цена'],
    ['"mandarin.ytt.craftProgress": "Комбинирани {n} думи",',
     '"mandarin.ytt.craftProgress": "Комбинирани {n} думи",\n  "mandarin.ytt.craftSell": "Продай на пазара +{xp} XP",\n  "mandarin.ytt.craftSold": "Продадено – луксозни стоки!",'],
  ],
};
for (const [f, subs] of Object.entries(edits)) {
  let s = fs.readFileSync(f, 'utf8');
  for (const [a, b] of subs) {
    if (!s.includes(a)) { console.log('MISS', f, a.slice(0, 40)); continue; }
    s = s.replace(a, b);
  }
  fs.writeFileSync(f, s);
}
console.log('done');

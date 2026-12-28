import fs from 'node:fs';
const add = {
  'public/js/i18n/en/mandarin.js': ["'mandarin.me.backup': 'Save Backup',", "'mandarin.me.backupSub': 'Download or restore your Mandarin progress (.json).',", "'mandarin.me.export': 'Export Save',", "'mandarin.me.import': 'Import Save',"],
  'public/js/i18n/vi/mandarin.js': ["'mandarin.me.backup': 'Sao lưu tiến độ',", "'mandarin.me.backupSub': 'Tải file .json tiến độ học hoặc khôi phục trên máy khác.',", "'mandarin.me.export': 'Xuất file',", "'mandarin.me.import': 'Nhập file',"],
  'public/js/i18n/zh/mandarin.js': ['"mandarin.me.backup": "学习备份",', '"mandarin.me.backupSub": "下载或恢复你的中文学习进度（.json）。",', '"mandarin.me.export": "导出存档",', '"mandarin.me.import": "导入存档",'],
  'public/js/i18n/bg/mandarin.js': ['"mandarin.me.backup": "Архив на прогреса",', '"mandarin.me.backupSub": "Изтеглете или възстановете китайския си прогрес (.json).",', '"mandarin.me.export": "Експорт",', '"mandarin.me.import": "Импорт",'],
};
for (const [f, lines] of Object.entries(add)) {
  const s = fs.readFileSync(f, 'utf8').split('\n');
  const i = s.findIndex((l) => l.includes('mandarin.me.reset') || l.includes('"mandarin.me.reset"'));
  const at = i >= 0 ? i : s.length - 1;
  s.splice(at, 0, ...lines);
  fs.writeFileSync(f, s.join('\n'));
  console.log('ok', f);
}

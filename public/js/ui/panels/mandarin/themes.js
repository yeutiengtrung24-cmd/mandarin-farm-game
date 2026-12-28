// Vườn Bách Thảo — phân 11k từ HSK theo chủ đề lớn (Album Sưu Tầm).
// Từ HSK không có field chủ đề -> suy ra bằng bộ chữ Hán đặc trưng của từng chủ đề
// (chữ xuất hiện trong từ = dấu hiệu chủ đề). Chủ đề nào không khớp -> 'other'.
// albumStats(pool, progress) -> tiến độ từng chủ đề: tổng / đã thuộc / đang học / đến hạn.

export const THEMES = [
  { id: 'nature', name: 'Thiên nhiên', icon: '🌿', chars: '山水火木田日月星云雨风雪花鸟鱼虫石竹草林森海洋河湖海花树菊松柏苗' },
  { id: 'food', name: 'Ẩm thực', icon: '🍜', chars: '米饭面食肉鱼蛋奶糖茶菜汤油盐酱醋水果蔬菜麦瓜豆薯辣姜葱蒜' },
  { id: 'family', name: 'Gia đình', icon: '👨‍👩‍👧', chars: '家人父母子女兄弟姐妹儿女爱亲朋妻夫儿女孝敬' },
  { id: 'work', name: 'Công việc', icon: '💼', chars: '工作公司老板同事上班职业经理工程师农民学生老师医生警察司机' },
  { id: 'travel', name: 'Du lịch', icon: '✈️', chars: '走路车站飞机酒店旅馆地图国省城市出入旅游门票行李' },
  { id: 'culture', name: 'Văn hóa', icon: '🏮', chars: '节书画音乐电影戏剧艺术历史传统节日礼仪庙寺佛道' },
  { id: 'body', name: 'Sức khỏe', icon: '💊', chars: '身体头眼口手心脚病健康医院药睡觉运动跑跳' },
  { id: 'emotion', name: 'Cảm xúc', icon: '💛', chars: '心情爱喜怒哀乐感想念希望笑哭担心紧张幸福' },
  { id: 'time', name: 'Thời gian', icon: '🕐', chars: '今天明天昨天今年去年时间钟点分秒星期周月年' },
  { id: 'shopping', name: 'Mua sắm', icon: '🛒', chars: '钱币元块买卖商店价格贵便宜打折付账收银' },
  { id: 'other', name: 'Khác', icon: '📦', chars: '' },
];

const THEME_INDEX = THEMES.map((t, i) => ({ ...t, set: new Set([...t.chars]) }));

/** Chủ đề của một từ: chữ Hán nào khớp nhiều theme-char nhất thắng; không khớp -> 'other'. */
export function themeOf(word) {
  const hanzi = word?.hanzi ?? '';
  if (!hanzi) return 'other';
  let best = 'other', bestScore = 0;
  for (const th of THEME_INDEX) {
    if (!th.set.size) continue;
    let score = 0;
    for (const ch of hanzi) if (th.set.has(ch)) score++;
    if (score > bestScore) { bestScore = score; best = th.id; }
  }
  return best;
}

/** Mục tiêu huy hiệu mỗi chủ đề: 20% số từ của chủ đề, tối thiểu 6, tối đa 30. */
export const themeGoal = (total) => Math.min(30, Math.max(6, Math.ceil(total * 0.2)));

/**
 * Thống kê album theo progress.wordStates.
 * @returns {Map<themeId,{total,known,learning,due,goal,pct,done}>}
 */
export function albumStats(pool, p, { masteryOf, isDue, M_KNOWN, M_LEARN } = {}) {
  const stats = new Map(THEME_INDEX.map((t) => [t.id, { total: 0, known: 0, learning: 0, due: 0 }]));
  for (const w of pool?.all ?? []) {
    const th = stats.get(themeOf(w));
    if (!th) continue;
    th.total++;
    const m = masteryOf?.(p, w.id) ?? 0;
    if (m === M_KNOWN) th.known++;
    else if (m === M_LEARN) { th.learning++; if (isDue?.(p, w.id)) th.due++; }
  }
  for (const [id, th] of stats) {
    th.goal = themeGoal(th.total);
    th.pct = th.total ? Math.round((th.known / th.total) * 100) : 0;
    th.done = th.total > 0 && th.known >= th.goal;
  }
  return stats;
}

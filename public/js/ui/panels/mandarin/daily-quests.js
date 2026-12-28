// Bảng Nhiệm Vụ Hàng Ngày 每日任务 + Chuỗi Ngày Học (streak) của Mandarin Bloom.
// 3 nhiệm vụ ngẫu nhiên mỗi ngày (xáo có seed theo ngày+slot), đếm tiến độ trong localStorage
// theo farmer slot — sống sót qua reload, tách theo người chơi. Hoàn thành cả 3 -> Rương
// Mandarin Bloom (thưởng qua farmStudy 'lesson' + toast của mandarin-tutor).
// Thuần logic + localStorage, không DOM, không import nặng -> an toàn cho cả panel lẫn tutor.

const LS_KEY = 'hh-mandarin-quests-v1';

/** Kho nhiệm vụ: key -> { need, label }. label là literal tiếng Việt (allowlist i18n). */
export const QUEST_DEFS = Object.freeze({
  quiz:     { need: 5, label: 'Trả lời đúng 5 câu hỏi quiz' },
  words:    { need: 5, label: 'Mở khóa 5 từ vựng mới' },
  pest:     { need: 2, label: 'Diệt 2 ổ sâu SRS trên ruộng' },
  story:    { need: 1, label: 'Đọc 1 truyện ngắn' },
  craft:    { need: 3, label: 'Ghép đúng 3 từ hợp thành' },
  dialogue: { need: 2, label: 'Trả lời đúng 2 câu hội thoại NPC' },
  write:    { need: 1, label: 'Luyện viết 1 chữ Hán' },
});
export const QUEST_KEYS = Object.freeze(Object.keys(QUEST_DEFS));
export const QUEST_COUNT = 3;

const DAY_MS = 86400e3;
export const dayKeyOf = (now = Date.now()) => new Date(now).toDateString();
const yesterdayOf = (dayKey) => dayKeyOf(new Date(new Date(dayKey).getTime() - DAY_MS).getTime());

function loadAll() {
  try { return JSON.parse(localStorage.getItem(LS_KEY) ?? '{}') ?? {}; }
  catch { return {}; }
}
function saveAll(d) {
  try { localStorage.setItem(LS_KEY, JSON.stringify(d)); } catch { /* private window */ }
}
const blank = (day) => ({ day, quests: [], streak: 0, lastStudy: '', claimed: false, refs: {} });

/** Hash chuỗi -> số nguyên (seed xáo nhiệm vụ theo ngày + slot, ổn định trong ngày). */
function hash(str) {
  let h = 2166136261;
  for (let i = 0; i < str.length; i++) { h ^= str.charCodeAt(i); h = Math.imul(h, 16777619); }
  return h >>> 0;
}

/** 3 nhiệm vụ của ngày: xáo QUEST_KEYS bằng seed `day|pid`, cắt 3. */
export function dailyQuests(day, pid) {
  const keys = [...QUEST_KEYS];
  let seed = hash(`${day}|${pid}`);
  for (let i = keys.length - 1; i > 0; i--) {
    seed = (seed * 1103515245 + 12345) >>> 0;
    const j = seed % (i + 1);
    [keys[i], keys[j]] = [keys[j], keys[i]];
  }
  return keys.slice(0, QUEST_COUNT);
}

/** Trạng thái nhiệm vụ hôm nay của pid (tự reset khi sang ngày mới). */
export function questState(pid, now = Date.now()) {
  const all = loadAll();
  const day = dayKeyOf(now);
  let s = all[pid];
  if (!s || s.day !== day) {
    s = blank(day);
    s.quests = dailyQuests(day, pid).map((key) => ({ key, cur: 0, done: false }));
    all[pid] = s;
    saveAll(all);
  }
  return { ...s, refs: { ...(s.refs ?? {}) } };
}

/**
 * +1 tiến độ cho nhiệm vụ `key` (nếu hôm nay có nhiệm vụ đó).
 * `ref` = định danh duy nhất của sự kiện (word id, timestamp…): trùng ref không đếm lại —
 * chống spam cùng một từ/hành động bơm tiến độ.
 */
export function bumpQuest(pid, key, ref = null, now = Date.now()) {
  const def = QUEST_DEFS[key];
  if (!def) return questState(pid, now);
  const all = loadAll();
  const day = dayKeyOf(now);
  let s = all[pid];
  if (!s || s.day !== day) {
    s = blank(day);
    s.quests = dailyQuests(day, pid).map((k) => ({ key: k, cur: 0, done: false }));
    all[pid] = s;
  }
  const q = s.quests.find((x) => x.key === key);
  if (!q || q.done) { saveAll(all); return { ...s }; }
  const rkey = `${key}:${ref ?? `${now}:${Math.random()}`}`;
  s.refs = s.refs ?? {};
  if (ref != null && s.refs[rkey]) { saveAll(all); return { ...s }; }
  if (ref != null) {
    s.refs[rkey] = 1;
    const rk = Object.keys(s.refs);
    if (rk.length > 300) delete s.refs[rk[0]];
  }
  q.cur = Math.min(def.need, q.cur + 1);
  if (q.cur >= def.need) q.done = true;
  // streak: ngày đầu tiên có hoạt động học -> +1 nếu hôm qua cũng học, ngược lại reset về 1
  const last = s.lastStudy || '';
  if (last !== day) {
    s.streak = last === yesterdayOf(day) ? (s.streak || 0) + 1 : 1;
    s.lastStudy = day;
  }
  all[pid] = s;
  saveAll(all);
  return { ...s, refs: { ...s.refs } };
}

/** Đã xong cả 3 mà chưa nhận thưởng chưa. */
export function questDone(s) {
  return (s?.quests ?? []).length === QUEST_COUNT && s.quests.every((q) => q.done);
}

/** Nhận Rương Mandarin Bloom: trả về phần thưởng, đánh dấu claimed (mỗi ngày 1 lần). */
export function claimQuest(pid, now = Date.now()) {
  const all = loadAll();
  const s = all[pid];
  if (!s || s.day !== dayKeyOf(now) || !questDone(s) || s.claimed) return null;
  s.claimed = true;
  all[pid] = s;
  saveAll(all);
  return { xp: 40, streak: s.streak };
}

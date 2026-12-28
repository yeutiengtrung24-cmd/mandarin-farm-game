# Yêu Tiếng Trung — AGENTS.md

## 应用概览

- 产品：**Yêu Tiếng Trung** — web app học tiếng Trung cho người Việt, giao diện tiếng Việt, phong cách sách truyện giấy thủ công ấm áp.
- 需求依据：`.agent/conversation_4ms5p09521tkg/attachments/AI_STUDIO_BRIEF.md`（AI Studio Brief — full UI/UX redesign spec）。
- 技术形态：当前应用为前端闭环的离线优先学习应用（localStorage 持久化 tiến độ），不依赖后端接口与数据库；后续接真实账号/云同步时再补服务端。
- 品牌世界：Mandarin Bloom visual world — Mầm Mây (flower mascot), cô Mai (guide character), 16 theme, 7 level / 1.095 ngày, HSK 1–6, XP / streak / SRS / huy hiệu.

## 设计规范

### 场景约束

- 产品定位：Người Việt tự học tiếng Trung mỗi ngày dùng Yêu Tiếng Trung để biến 1.095 ngày thành một cuốn nhật ký học tập có Mầm Mây đồng hành — cảm giác như ngồi bên bàn gỗ nhỏ trong một tiệm sách giấy thủ công, không phải một dashboard SaaS lạnh lẽo.
- 应用类型：消费类学习应用 + 个人工具（信息密度中低，一次聚焦一个学习动作，颜色温和但有记忆点）。
- 使用者与场合：người Việt mọi lứa tuổi (trẻ em đến người đi làm) học trên điện thoại 390px và laptop 1440/1920px; giao diện tiếng Việt, chữ Hán luôn kèm pinyin + nghĩa.
- 视觉主角：nội dung học (chữ Hán / flashcard / bài đọc) và nhân vật Mầm Mây; trang trí chỉ nằm ở nền, góc thẻ, khoảng trắng.
- 导航结构：desktop dùng sidebar trái + topbar; mobile dùng topbar gọn + bottom nav 5 mục, mục "Thêm" mở sheet đầy đủ. Lý do: nhiều module học tập song song (dashboard, lộ trình, 4 kỹ năng, trò chơi, cá nhân hóa) cần chuyển nhanh và luôn thấy tiến độ XP/streak.
- 首屏脑暴：打开 `/` 先 thấy Mầm Mây + cô Mai trong khung giấy và lời hứa "Từng bước nhỏ, giấc mơ Trung Hoa lớn" → chọn "Bắt đầu học miễn phí" hoặc xem lộ trình 3 năm → đi tiếp vào bookshelf/onboarding. 结构沿用 brief §7（Landing → Login bookshelf → Onboarding → App shell）。
- 设计语域与色系：用户已给定 16 套 palette + 4 张 reference board，直接沿用，不抽签。主视觉语域 = "giấy thủ công + sticker Mầm Mây"; 色系 = kem giấy #FFF3DF / mực nâu #43302B / coral #FF7A1A / tím #7C6CF0 / vàng #FFC24B.
- 工作面板：无。各 trang là không gian học đơn luồng, không thêm panel phụ thường trú.
- 用户风格原话：`ấm, giấy dó/kem, mực nâu-đỏ đô, bo góc mềm, minh họa dễ thương — KHÔNG phải SaaS lạnh.`
- 应用身份：展示 **Yêu Tiếng Trung** (brand của chính sản phẩm này, lấy từ brief §1), không hiển thị tên/nền tảng Miaoda; không dùng `useAppInfo()` vì đây là brand sản phẩm theo yêu cầu, không phải app identity của nền tảng.

### 视觉方向：Bàn giấy Mầm Mây (tên nội bộ, không xuất hiện trên UI)

- 配色取舍：giữ nguyên palette 16 theme theo brief §4; mặc định `paper-cutout` (#FFF3DF / #FFFFFF / #43302B / #FF7A1A / #7C6CF0 / #FFC24B). Mọi màu UI đọc từ token `--el-*` / `--yt-*`, không hardcode hex trong component.
- 设计承诺：
  - 最大表面：nền giấy kem #FFF3DF phủ ~65% màn hình, có texture giấy rất nhẹ (radial dot + linear gradient) và cánh hoa mờ ở góc.
  - Thẻ: giấy trắng kem với viền mực 2px, bo góc 18–24px, bóng khối offset nhẹ kiểu paper cutout (không dùng bóng đổ mềm kiểu SaaS).
  - 标题：Baloo 2 (self-host, 600–800), body: Nunito (self-host, 400–700); chữ Hán dùng Noto Sans CJK / PingFang SC / Microsoft YaHei.
  - 独特设计：**washi tape + tem giấy** — dải băng dính giấy vàng/coral dán góc thẻ, chip XP/streak dạng con dấu giấy, thẻ ngày trong lộ trình như tem sổ tay; Mầm Mây sticker peek ở góc thẻ hero/dashboard.
  - 吸引注意的颜色：coral #FF7A1A (nút chính, ngày đang học, progress); gold #FFC24B chỉ cho XP/streak/phần thưởng; tím #7C6CF0 cho hành động phụ/level; xanh lá #5C8C68 cho trạng thái đúng/hoàn thành, đỏ #C83D35 cho sai/cảnh báo.
- 对照检查：换一个学习 app 时不会原样再写的是 — giấy kem + viền mực + bóng khối + băng dính washi + Mầm Mây sticker + lộ trình 1.095 ngày dạng tem sổ tay + 16 theme đổi cả không gian giấy.

| 项 | 取值 | 用途 | 出处 |
|---|---|---|---|
| 背景 | `--el-bg` (default #FFF3DF) | nền trang | brief §4 paper-cutout |
| 正文 | `--el-ink` (default #43302B) | chữ chính | brief §4 |
| 主色 | `--el-accent` / `--el-accent-strong` | accent trang trí / nền nút có chữ trắng | brief §4 + contrast 4.5:1 |
| 强调色 | `--yt-gold` / `--el-accent-2` | XP, streak, huy hiệu / hành động phụ | brief §3-§4 |
| 边框 | `--el-border` / `--el-border-strong` | divider, input, viền thẻ | color-mix từ ink |
| 语义色 | `--status-success` / `--status-error` / `--status-warning` | đúng-sai-cảnh báo | brief §6 quiz |
| 字体 | Baloo 2 / Nunito / Noto Sans CJK | display / body / chữ Hán | self-host + system CJK |
| 圆角 | 14 / 18 / 24 / pill | thẻ nhỏ / thẻ / khối lớn / chip | brief §3-§4 |
| 阴影 | paper shadow: `0 6px 0` màu ink pha loãng + shadow-lg cho modal | thẻ, nút, modal | visual board |
| 图标线宽 | 2px lucide-react | toàn app | 视觉方向 |
| 字号阶梯 | 12 / 14 / 16 / 20 / 28 / 40 / 56px | caption / body / card / section / page / hero | 视觉方向 |
| 点睛样式 | `.tape` washi tape, `.stamp` tem giấy, `.paper-card`, `.day-token` | hero, card góc, roadmap, chip XP | brief + board |
| 动效 | rise 0.35s, hover lift 0.2s, modal 0.2s, burst khi trả lời đúng; tất cả tắt khi reduced-motion | 全 app | animation-skill + brief §6 |
| 配图风格 | storybook anime, hand-painted, warm cream + coral + green, cắt từ reference board + SVG kit; 16:9 scene, 1:1 mascot, 3:4 cover | hero, scene, mascot, badge | brief §5 + 附件 boards |

### 间距

- Thang 4 / 8 / 12 / 16 / 24 / 32 / 48px. Nội dung không dính mép container (padding tối thiểu 16px mobile, 24–32px desktop). Khoảng cách giữa các block lớn 24–32px, trong card 16px, giữa chip 8px. Dùng `gap` cho flex/grid.

### 页面实现约束

- 颜色、字体、圆角 chỉ dùng CSS variables (`--el-*`, `--yt-*`, `--status-*`) + Tailwind theme mapping (`bg-el-surface`, `text-el-ink`, `bg-primary`, ...). Component không hardcode hex trừ dữ liệu palette của 16 theme và preview theme card.
- Tailwind 4 trên nền `@theme inline` trong `client/src/tailwind-theme.css`; `--background/--foreground/--primary/...` map về token `--el-*`; thêm `--color-el-*` để dùng class semantic.
- Không sửa `client/src/index.tsx`, `server/main.ts`, `client/src/components/business-ui/*`, `client/src/components/ui/*`; UI kit dùng shadcn có sẵn (`Button`, `Dialog`, `Sheet`, `Popover`, `Tabs`, `Switch`, `Progress`, `Tooltip`, `Skeleton`, `Input`).
- Icon chức năng chỉ dùng `lucide-react`; hình ảnh dùng `@client/src/components/ui/image` (component `Image`) hoặc wrapper `KitImage`. Không dùng emoji, không dùng ảnh ngoài/CDN runtime.
- Chữ Hán trong ngữ cảnh học luôn có pinyin + nghĩa tiếng Việt; nút audio dùng Web Speech API (`zh-CN`, có fallback thông báo), không cần file âm thanh.
- Touch target ≥ 40px; focus-visible rõ; contrast chữ ≥ 4.5:1; `prefers-reduced-motion` + toggle "Giảm chuyển động" trong Theme page phải tắt animation.
- Mobile 390px không overflow ngang; grid co theo `minmax(0,1fr)`, ảnh `max-w-full`, không đặt chiều rộng cố định > 100%.
- Modal dùng `Dialog` (không `alert/confirm/prompt`); toast dùng `sonner` chỉ cho kết quả thao tác, lỗi field hiển thị inline.
- 进度写入 localStorage key `yeu-tieng-trung-progress-v1`; không tạo backend/DB khi chưa có nhu cầu đồng bộ nhiều người.

### 配图清单

- Hero landing: `client/src/assets/bloom/hero-girl.png` (cô Mai + Mầm Mây), `mascot-reading.png`, `scene-1..5.png`.
- Login bookshelf: 5 bìa sách dùng `scene-1..5.png`; mascot `mascot-reading.png`.
- Dashboard: `hero-girl.png` (hero), `mascot-*.png` (sticker trạng thái), `dialogue-1..5.png` (gợi ý học).
- Roadmap: `scene-1..5.png`, `season-1..4.png` (level cover), `reward-1..6.png` (milestone).
- Lesson / Dialogue / Reading / Listening: `scene-*.png`, `dialogue-*.png`, `illust-*.png`.
- Themes: 16 theme card dùng `scene-1..5`, `season-1..4`, `dialogue-1..5`, `hero-girl`, `illust-1..3`, `mascot-reading`.
- Games gallery: toàn bộ 47 ảnh trong `client/src/assets/bloom/` + 100+ SVG trong `client/src/assets/asset-kit/` (icons, decorations).
- Không dùng lại 4 ảnh board gốc nguyên bản làm ảnh hiển thị; chỉ dùng phần đã crop thành asset riêng.

## 架构约定

- `client/src/data/themes.ts`: 16 theme + `applyTheme()`, cập nhật CSS vars trên `document.documentElement`.
- `client/src/data/assets.ts`: static imports ảnh bloom + `import.meta.glob` catalog SVG; export `BLOOM_IMAGES`, `GALLERY_ASSETS`.
- `client/src/data/curriculum.ts`: levels, lessons, words, dialogue scenarios, reading passages, games metadata, badges, leaderboard seed, login books, placement questions.
- `client/src/state/ProgressContext.tsx`: `ProgressProvider` + `useProgress()` — localStorage persist; XP, level (1–7), streak, completedLessons, savedWords, currentDay, weeklyXp, SRS, quiz/dialogue/writing records, badges, theme, premium, reduceMotion, modal flags (`srsOpen`, `paywallOpen`, `levelUp`).
- `client/src/components/bloom/*`: shared visual primitives (BrandMark, PaperCard, PageHeader, ProgressBar, XpBurst, KitImage, SpeakButton, BloomDialog, etc.).
- `client/src/components/games/*`: 6 mini-game engines (`MatchingGame`, `QuizGame` cho listening/speed/pinyin/fill, `SentenceGame`, `GamePlayer`) + `AssetGallery` + `LeaderboardPreview`.
- `client/src/components/shell/AppShell.tsx`: sidebar/header/bottom nav + `<Outlet />` + global modals (SrsReviewModal, LevelUpModal, PaywallModal).
- Routes: `/` Landing, `/login` bookshelf, `/onboarding` wizard; shell routes `/dashboard`, `/roadmap`, `/lesson/:lessonId`, `/quiz/:lessonId?`, `/dialogue`, `/dialogue/:dialogueId`, `/writing`, `/listening`, `/reading`, `/games`, `/themes`, `/badges`, `/leaderboard`, `/admin`.
- Page components default export via `client/src/pages/<Name>/index.tsx`; landing static import in `app.tsx`, các trang còn lại lazy + Suspense skeleton.
- Tuyệt đối không dùng `as any`, không mock API vì app không có backend; dữ liệu học là dữ liệu tĩnh có chủ đích, tiến độ người học lưu local.

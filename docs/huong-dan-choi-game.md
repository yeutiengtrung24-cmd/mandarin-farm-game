# Hướng dẫn chơi Harvest Hollow — Bản đồ toàn diện

> Game nông trại 3D cho 1–2 người chơi, cài tiếng Trung (Yêu Tiếng Trung) ngay trong vòng chơi:
> học xong được xu, XP và hạt giống. Tài liệu này mô tả toàn bộ hệ thống để bạn nắm game trong một lần đọc.

---

## 1. Tổng quan

- **Nông trại của bạn**: một mảnh đất 2D-isometric 3D, gieo trọt → thu hoạch → bán → mở rộng.
- **Học tiếng Trung**: panel "Mandarin Bloom" (nút sách trên dock) gồm 8 tab; mọi hoạt động học trả thưởng farm.
- **Tiến trình kép**: farm level (XP nông trại) và Mandarin level (XP học tập) chạy song song, có liên kết qua `lessonGate`.

---

## 2. Bản đồ thế giới

| Khu vực | Có gì | Ghi chú |
|---|---|---|
| Ruộng (plots) | Ô đất gieo cây | Công cụ: túi hạt (gieo), bình nước (tưới), lưỡi hái (thu), xẻng phân |
| Nhà kho / Barn | Chứa nông sản, đơn hàng | Đầy → badge "!" |
| Market stand | Bán nông sản, mua vật phẩm | Phím M |
| Pond | Câu cá | Mini-game riêng |
| Nhà chính (farmhouse) | Interior: kệ ảnh, tường Memory Book | Vào bằng cửa nhà |
| Thị trấn / Townsfolk | NPC, dự án chung, thư | Library, quầy barge… |
| Sự kiện | County Fair, leagues, barge crates | Mùa giải đấu |
| Camera | Xoay 3D | Right-drag (desktop), 2 ngón (mobile), Q/E, PageUp/Down |

Cây lớn theo thời gian thực; có thể tua nhanh bằng cách chờ hoặc dùng tính năng "hurry" (đố từ tiếng Trung để hoàn thành cây ngay — `studyHurry`).

---

## 3. Vòng chơi cốt lõi

```
Gieo hạt → Tưới nước → Chờ lớn → Thu hoạch → Bán / Nấu / Giao đơn → Xu + XP → Mở đất, nâng Barn, thêm cây/động vật
```

- **Gieo**: chọn hạt trong Seed Bag, kéo qua các ô (1 nét gieo nhiều ô).
- **Thu hoạch**: lưỡi hái (sickle) hoặc túi hạt quét qua cây chín; combo nhiều ô 1 lần.
- **Bán**: Market → chọn món → bán; giá tăng khi trùng "demand" của đơn hàng.
- **Đơn hàng (Orders)**: bảng của Mabel — giao đúng món để lấy xu + Acorn.
- **Craft**: nhà bếp/xưởng biến nông sản thành bánh mì, gỗ… (mở khóa theo level).
- **Acorn**: tiền tệ quý mua decor hiếm, expansion, vé sự kiện.

## 4. Tiền tệ & tiến trình farm

| Thứ | Dùng để | Kiếm ở |
|---|---|---|
| Coins (xu) | Mua hạt, vật phẩm, mở rộng | Bán nông sản, đơn hàng, học tiếng Trung |
| Acorns (hạt sồi) | Decor hiếm, expansion, sự kiện | Đơn hàng, nhiệm vụ ngày, thành tựu |
| XP farm | Farm level 1→40 | Mọi hoạt động + học tập |
| Hearts | Mở tính năng xã hội | Golden Hour, duet, high-five |
| Streak | Chuỗi ngày học | Mandarin panel |

**Farm level** mở: cây mới, công cụ, building, khu đất mới (expansion), tính năng động vật.
**Mastery**: mỗi loại cây có sao thành thạo (1–3★) theo số lần thu hoạch.
**Ribbons**: huy hiệu farm/yours/together với 4 tier (None→Bronze→Silver→Gold) — xem trong Journal.

---

## 5. Hệ thống phụ

- **Động vật**: gà, bò, ngựa… nuôi trong pen; cho ăn, vắt sữa/lông, breed; ngựa lớn cưỡi được (tốc độ ×1.8).
- **Câu cá**: pond mini-game, cá hiếm cho đơn hàng/sưu tầm.
- **Trang trí**: hàng trăm món decor, đặt tự do; decor set + Masterwork bonus.
- **Seasons**: 4 mùa tự động (Xuân/Hè/Thu/Đông) + sự kiện lễ (Valentine, Halloween, Christmas) — đổi màu theme, hạt bay, quest riêng.
- **Co-op**: 2 nông dân chung farm — duet nấu ăn, Golden Hour, high-five, chia sẻ đơn.
- **Fair/League**: giải quận hằng tuần, ribbon track, huy chương.
- **Memory Book**: nhật ký tự động ghi lại khoảnh khắc đẹp (level up, quà, thú cưng đặt tên).

---

## 6. Học tiếng Trung — Mandarin Bloom (panel sách 📖)

Mở bằng nút sách trên dock (phím không cố định — click icon). Tiến trình lưu **theo từng nông dân** trên thiết bị.

### 6.1. Tám tab

| Tab | Nội dung | Phần thưởng |
|---|---|---|
| **Học** (Learn) | Lộ trình 1.095 bài theo ngày; mỗi bài = từ mới + luyện | XP + coins khi hoàn thành |
| **Từ vựng** (Vault) | Kho từ đã lưu, SRS (ôn cách quãng), HSK 1–6/9 | Ôn từ đến hạn |
| **Luyện tập** (Practice) | 4 game YTT + memory + game tự tạo | XP mỗi câu đúng |
| **Hội thoại** (Talk) | Kịch bản hội thoại theo chủ đề (chợ, nhà hàng…) | XP khi hoàn thành |
| **Đọc** (Read) | Bộ sưu tập đọc theo cấp độ | XP + từ mới |
| **Viết** (Write) | Luyện viết chữ Hán (stroke order) | XP khi đúng nét |
| **Hát** (Sing) | Bài hát tiếng Trung có lời | XP nghe/hát |
| **Của tôi** (Me) | Hồ sơ, streak, huy hiệu học tập, theme | — |

### 6.2. Cơ chế thưởng học tập

- **farmStudy**: mỗi hoạt động đã chốt trả coins + XP farm (cap **200 xu/ngày**, tối đa 60 XP/lần).
- **Combo**: chuỗi trả lời đúng ≥3 → nhận **gói hạt giống** (combo 3/5 và mỗi 5).
- **lessonGate**: farm XP bị "giữ" cho đến khi cả 2 người chơi (nếu co-op) chốt bài học tương ứng — ép chơi đôi.
- **studyHurry**: đố từ vựng để hoàn thành cây sắp chín ngay lập tức.
- **SRS**: từ đã thuộc (m=2) được đếm cho huy hiệu; từ đến hạn hiện ở badge dock.

### 6.3. Daily Quests (nhiệm vụ ngày)

7 loại quest xoay vòng/ngày: học từ mới, quiz, viết, đọc truyện, hội thoại, craft, pest. Hoàn thành → **+40 XP** và streak; nhận thưởng qua `claimQuest`.

### 6.4. Huy hiệu học tập (trong tab Của tôi)

Tính theo: XP tổng, streak ngày, số bài roadmap đã chốt, từ đã lưu, hội thoại/viết đã xong, quiz perfect, từ SRS đã thuộc, số ngày học.

---

## 7. Thành tựu (Trophies — Journal → tab mới)

**24 trophy** chia 4 nhóm, mở khóa tự động, mỗi cái thưởng xu:

- **Nông trại** (7): thu hoạch đầu tiên/10/100, đạt level 10/25, hái đủ mọi loại cây, giao 10 đơn.
- **Giao thương** (5): bán đầu tiên, kiếm 1.000/10.000 xu, bán 50 món, tiêu 5.000 xu.
- **Cùng nhau** (5): high-five, 10 duet, 10 lời cảm ơn, 5 Golden Hour, mở 5 quà.
- **Tiếng Trung** (7): lưu từ đầu tiên/100/500, bài 10/50, quiz 100%, streak 7 ngày.

Mở khóa → toast "Trophy unlocked: …". Xem tiến độ % trong **Journal (J) → Trophies**.

---

## 8. Cài đặt & tiện ích

- **Settings (phím ,)**: 4 tab — Hình ảnh & âm thanh (chất lượng, nhạc nền YouTube/MP3 tự thêm, font chữ), Trợ năng (motion, cỡ chữ UI, captions), Phím & chạm (phím tắt, gesture, right-drag pan/rotate), Farm (tên, hướng dẫn, export/import/reset settings JSON).
- **Camera 3D**: right-drag xoay, wheel zoom, Q/E xoay 90°, PageUp/Down nghiêng; mobile: 2 ngón pan/tilt, chụm zoom, xoay 2 ngón.
- **Nhạc**: Settings → Hình ảnh & âm thanh → "Nhạc của tôi" — dán link YouTube hoặc file mp3/ogg/m4a, tối đa 20 bài loop.
- **Font**: 5 lựa chọn (Classic/Round/Clean/Handwritten/Serif) + preview.
- **Ngôn ngữ**: EN / VI / ZH / BG — đổi trong Settings, áp dụng ngay.

---

## 9. Mẹo chơi nhanh

1. Mở **Journal (J)** thường xuyên: Letters (thư truyện), This week (quà ngày), Ribbons, Trophies.
2. Đừng bỏ **daily quests tiếng Trung** — vừa XP farm vừa tiến bộ HSK.
3. Combo học tập ≥3 → nhận hạt giống miễn phí — canh chuỗi trả lời đúng.
4. Bán khi giá **demand** cao (đơn hàng cần món đó) thay vì bán lẻ.
5. Co-op: duet nấu ăn + Golden Hour mở Hearts và ribbon Together nhanh hơn.
6. Season event: chơi đúng mùa để nhận decor/quest riêng.

---

## 10. Bản đồ tính năng → file code (cho dev)

| Tính năng | Vị trí |
|---|---|
| Vòng chơi farm | `shared/rules/actions/*.js`, `public/js/game/controller.js` |
| Panel Mandarin | `public/js/ui/panels/mandarin/` (8 view) |
| Tiến trình học | `panels/mandarin/store.js`, `daily-quests.js`, `roadmap.js` |
| Thành tựu | `public/js/ui/achievements.js`, `game/achievement-sync.js`, Journal tab |
| Mùa | `public/js/ui/seasons.js` + `style.css` season classes |
| Coach/onboarding | `public/js/ui/tutorial.js`, `shared/rules/actions/tutorial.js` |
| Settings | `public/js/ui/settings.js` |
| HUD/toast/quest badge | `public/js/ui/hud.js`, `toasts.js`, `render/badges.js` |
| Camera/gesture | `public/js/game/camera-input.js`, `orbit-controls.js` |

# Mandarin Bloom — Web VFX & Decoration Asset Kit v1.0

Bộ asset kit trang trí, hiệu ứng và VFX dành cho web app, được xuất từ visual board Mandarin Bloom và bộ SVG starter ecosystem. Tất cả ảnh cắt (PNG) đều có nền trong suốt; các hiệu ứng chuyển động có sẵn dưới dạng animated WebP, animated SVG và CSS/JS thuần, không phụ thuộc CDN hay thư viện ngoài.

## 1. Cấu trúc thư mục

```
Mandarin-Bloom-Web-VFX-Asset-Kit/
├── README.md
├── manifest.json              # Danh sách asset, kích thước, loại, tag, motion
├── LICENSE.txt
├── demo.html                  # Trang demo tự chứa để xem thử mọi asset + VFX
├── png/                       # PNG RGBA đã tách nền
│   ├── characters/            # Cô Mai: nhóm 3 dáng, 2 biểu cảm, cô Mai ngồi học
│   ├── mascot/                # Mầm Mây: 9 dáng, 5 pose, 4 sticker, bong bóng thoại
│   ├── badges/                # Huy hiệu, cúp, vương miện, đèn lồng, chùa, cuộn giấy...
│   └── decor/                 # Hoa, cành lá trang trí
├── anim/                      # Animated WebP RGBA (trong suốt, lặp vô hạn)
├── vfx/                       # Animated SVG tự chạy (trong suốt, không cần JS)
├── svg/
│   ├── icons/                 # 91 icon SVG (learning / navigation / system / gamification)
│   └── decorations/           # 12 decoration SVG gốc
├── backgrounds/               # 9 ảnh bối cảnh (không tách nền — dùng làm cover/backdrop)
├── css/bloom-vfx.css          # Keyframe + utility + particle styles
├── js/bloom-vfx.js            # ES module API: burst, ambient, popText, feedback
├── config/                    # design-tokens.json + 15 festival theme JSON
├── docs/                      # Hướng dẫn gốc + provenance
└── preview/contact-sheet.jpg  # Bảng preview tất cả cutout trên nền caro
```

## 2. Điểm quan trọng về kỹ thuật

- **PNG**: RGBA 32-bit, nền alpha = 0, đã cắt sát viền (trim). Kích thước gốc từ board tham chiếu (mascot ~80–110px, badge ~40–70px, nhân vật ~100–300px). Nên hiển thị ở kích thước gốc hoặc tối đa ~1.5× để giữ nét.
- **Animated WebP**: RGBA, lặp vô hạn, dùng trực tiếp bằng `<img src="anim/mascot-idle.webp" alt="Mầm Mây">` hoặc CSS. Có fallback PNG cùng tên trong `png/` nếu cần.
- **Animated SVG**: trong suốt, tự động chuyển động bằng SMIL; dùng qua `<img>`, `<object>` hoặc inline. Không cần JavaScript.
- **VFX CSS/JS**: thuần CSS + ES module, không dependency; tự tắt khi `prefers-reduced-motion: reduce` hoặc `data-mb-reduced-motion="true"`.
- **Không có font/ảnh ngoài**: CSS chỉ dùng font hệ thống; ảnh đều nằm trong gói.

## 3. Dùng nhanh trong web app

### 3.1. HTML thuần

```html
<link rel="stylesheet" href="css/bloom-vfx.css" />

<div class="hero-card" style="position: relative">
  <img src="png/mascot/mascot_01_reading.png" alt="Mầm Mây đọc sách" class="mb-float" width="120" />
  <img src="anim/mascot-idle.webp" alt="Mầm Mây cử động" width="120" />
</div>

<script type="module">
  import { burst, ambient, popText, feedback } from './js/bloom-vfx.js';

  const card = document.querySelector('.hero-card');
  card.addEventListener('click', () => {
    burst(card, 'sparkle', { count: 16 });
    popText(card, '+20 XP');
    feedback(card, 'correct');
  });

  // Hiệu ứng cánh hoa rơi liên tục (trả về hàm stop)
  const stop = ambient(card, 'petal', { count: 18, interval: 520 });
  // stop();
</script>
```

### 3.2. React / Vite

```tsx
import { useEffect, useRef } from 'react';
import './bloom-vfx.css';
import { burst, ambient } from './bloom-vfx.js';

export function BloomHero() {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!ref.current) return;
    const stop = ambient(ref.current, 'petal', { count: 16 });
    return stop;
  }, []);
  return (
    <div ref={ref} className="mb-vfx-host" onClick={() => ref.current && burst(ref.current, 'sparkle')}>
      <img src="/assets/png/mascot/mascot_01_reading.png" alt="Mầm Mây" className="mb-float" />
    </div>
  );
}
```

## 4. API của `bloom-vfx.js`

| Hàm | Mô tả | Ví dụ |
|---|---|---|
| `burst(host, type, options)` | Bắn particle từ giữa host; trả về hàm cleanup. `type`: `sparkle`, `star`, `petal`, `heart`, `leaf`, `confetti`, `coin`. | `burst(el, 'heart', { count: 10, spread: 110 })` |
| `ambient(host, type, options)` | Hiệu ứng nền lặp liên tục; trả về hàm `stop()`. `type`: `petal`, `snow`, `leaf`, `star`, `firefly`, `heart`. | `ambient(el, 'firefly', { count: 20, interval: 600 })` |
| `popText(host, text, options)` | Hiện text bay lên (XP, “Chính xác!”). | `popText(el, '+20 XP', { fontSize: 16 })` |
| `feedback(el, kind)` | Rung nhẹ khi sai (`wrong`) hoặc vòng sáng khi đúng (`correct`). | `feedback(button, 'correct')` |
| `attachBurstOnClick(el, type, options)` | Gắn burst vào sự kiện click; trả về hàm hủy. | `const off = attachBurstOnClick(btn, 'star')` |
| `prefersReducedMotion()` | Trả về `true` nếu người dùng bật giảm chuyển động. | `if (!prefersReducedMotion()) ...` |

Ghi chú: `host` phải là phần tử có `position: relative` hoặc để hàm tự thêm class `.mb-vfx-host`. Particle dùng `position: absolute` trong host nên host cần `overflow` phù hợp nếu muốn giới hạn hiệu ứng.

## 5. Class CSS hữu ích

- Chuyển động lặp: `.mb-float`, `.mb-bob`, `.mb-sway`, `.mb-sparkle`, `.mb-twinkle`, `.mb-pulse`, `.mb-heartbeat`, `.mb-breathe`, `.mb-spin-slow`.
- Phản hồi: `.mb-pop`, `.mb-rise`, `.mb-shake`, `.mb-correct-pop`, `.mb-level-up`.
- Có thể tắt thủ công toàn bộ bằng `document.documentElement.dataset.mbReducedMotion = 'true'`.

## 6. Gợi ý dùng theo ngữ cảnh

- **Hero / Landing**: `png/characters/character_group.png`, `mascot_01_reading.png`, `anim/mascot-idle.webp`, `ambient(hero, 'petal')`.
- **Quiz đúng/sai**: `feedback(card, 'correct' | 'wrong')` + `burst(card, 'sparkle' | 'confetti')` + `popText(card, '+10 XP')`.
- **Level up**: `png/badges/badge_crown.png`, `anim/mascot-cheer.webp`, `burst(modal, 'confetti', { count: 28 })`.
- **Trang trí góc thẻ**: `png/decor/decor_flower_sprig.png`, `png/mascot/mascot_sticker_*.png`, `vfx/lantern-sway.svg`.
- **Nền nhẹ**: `vfx/petal-drift.svg` hoặc `ambient(section, 'petal', { count: 12, opacity: 0.55 })`.
- **Nền bối cảnh**: `backgrounds/scene-*.png` (không trong suốt) dùng làm cover/backdrop, phủ gradient để chữ dễ đọc.

## 7. Hiệu năng & tiếp cận

- Mỗi trang chỉ nên có 1–2 hiệu ứng ambient; giới hạn `count` ≤ 20 để tránh tốn CPU.
- Particle được tạo bằng DOM nhẹ và tự xóa; nhớ gọi hàm cleanup khi unmount component.
- Luôn tôn trọng `prefers-reduced-motion` (CSS và JS đã xử lý sẵn).
- Ảnh `<img>` nên có `alt` mô tả; ảnh trang trí thuần túy đặt `alt=""`.
- Dùng `loading="lazy"` cho ảnh ngoài màn hình đầu; preload ảnh hero/animated chính nếu cần.

## 8. Nguồn gốc & giới hạn

- Ảnh cắt được trích từ visual board Mandarin Bloom do người dùng cung cấp (`Mandarin Bloom Character Asset Kit-3.png`) và các file starter trong `Mandarin-Bloom-Master-Ecosystem-v2.0`.
- Đây là bộ asset phục vụ dự án Yêu Tiếng Trung; không chứa logo/asset của bên thứ ba ngoài bộ Mandarin Bloom gốc.
- Một số ảnh cắt có kích thước nhỏ do nguồn là bảng tổng hợp; nếu cần bản in/retina lớn hơn, nên xuất lại từ file gốc chất lượng cao.
- Không dùng bộ này để tái phân phối như asset thương mại độc lập khi chưa có sự đồng ý của chủ dự án.

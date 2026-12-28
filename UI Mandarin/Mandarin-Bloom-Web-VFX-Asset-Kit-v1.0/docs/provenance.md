# Provenance — Mandarin Bloom Web VFX Asset Kit v1.0

## Nguồn ảnh cắt (PNG RGBA)
- `png/characters/*`, `png/mascot/*`, `png/badges/*`, `png/decor/*` được cắt từ visual board người dùng cung cấp: **Mandarin Bloom Character Asset Kit-3.png** (1536 × 1024).
- Quy trình: cắt từng ô → tách nền bằng mô hình segmentation (rembg) hoặc flood-fill viền → trim alpha → lưu PNG RGBA.
- Một số badge/reward được cắt từ asset board Mandarin Bloom vốn đã tách khỏi nền đồng nhất và kiểm tra lại alpha.
- Vì nguồn là bảng tổng hợp nhiều hình, độ phân giải từng cutout bị giới hạn theo kích thước ô gốc (thường 50–300px mỗi cạnh).

## SVG icons & decorations
- Lấy từ `Mandarin-Bloom-Master-Ecosystem-v2.0/icons/**` và `decorations/**` (bộ starter SVG, không phải icon minh họa bespoke).
- Giữ nguyên viewBox, màu gốc; có thể đổi màu bằng CSS `filter` hoặc chỉnh file SVG khi cần.

## Animated SVG & CSS/JS VFX
- 8 file trong `vfx/` và `css/bloom-vfx.css`, `js/bloom-vfx.js` được viết mới cho gói này, không phụ thuộc thư viện ngoài.
- Animated WebP trong `anim/` được dựng từ các cutout PNG của Mầm Mây/cô Mai bằng Pillow (16 frame, RGBA, loop vô hạn).

## Backgrounds & config
- `backgrounds/scene-*.png`, `season-*.png` cắt từ visual board Mandarin Bloom (không tách nền — dùng làm ảnh nền/cover).
- `config/design-tokens.json` và `config/festival-themes/*.json` lấy từ Ecosystem v2.0.

## Không bao gồm
- Không có font file thương mại, không có logo bên thứ ba, không có ảnh tải từ Internet.
- Không có file Lottie/Rive (chưa có nguồn chính thức); chuyển động được cung cấp qua animated WebP, animated SVG và CSS/JS.

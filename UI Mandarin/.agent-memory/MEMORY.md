# Yêu Tiếng Trung — MEMORY

## Kiến trúc & quy ước
- Ứng dụng học tiếng Trung cho người Việt, frontend-only, lưu tiến độ ở localStorage key `yeu-tieng-trung-progress-v1` (không có backend/DB).
- Theme 16 bộ nằm ở `client/src/data/themes.ts`; `applyTheme()` ghi CSS vars `--el-*` / `--yt-*` lên `<html>`. Component dùng token/class (`bg-el-*`, `paper-card`, `chip`, `btn-paper`), không hardcode hex (trừ preview palette của theme).
- Font self-host Baloo 2 + Nunito ở `client/src/assets/fonts/`; ảnh crop & SVG kit ở `client/src/assets/bloom/` và `client/src/assets/asset-kit/`, truy cập qua `client/src/data/assets.ts`.

## Vite stale CSS module sau compile error
- Hiện tượng: `client/src/index.css` đã import `styles/bloom.css` và `?direct` có CSS mới nhưng trang vẫn mất theme (nền trắng, nút xanh mặc định).
- Nguyên nhân: Vite giữ JS module inject CSS cũ sau lỗi resolve file CSS mới thêm.
- Sửa: `touch client/src/index.css` (hoặc restart client dev server) rồi kiểm tra lại CSS module có chứa `.paper-card` / `--el-bg`.

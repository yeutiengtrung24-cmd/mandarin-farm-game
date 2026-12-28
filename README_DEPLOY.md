# Mandarin Bloom — Hướng dẫn Deploy & Chơi Co-op

Game Nông trại Học Tiếng Trung 2 người realtime. Server Node.js (`server/index.js`) giữ state farm + WebSocket; client tĩnh trong `public/`.

## 1. Chơi Co-op ngay từ máy cá nhân (Cloudflare Tunnel — 30 giây, miễn phí)

Phù hợp chơi với 1 người bạn ngay hôm nay, không cần tài khoản cloud.

```powershell
# 1) Chạy server (giữ cửa sổ này mở)
cd mandarin-farm-game
npm install        # chỉ lần đầu
npm start          # http://localhost:3300

# 2) Cài cloudflared (https://developers.cloudflare.com/cloudflare-one/connections/connect-networks/downloads/)
#    hoặc winget: winget install cloudflare.cloudflared

# 3) Mở tunnel HTTPS nhanh (link trycloudflare.com ngẫu nhiên, không cần tài khoản)
cloudflared tunnel --url http://localhost:3300
```

- Copy link `https://xxxx.trycloudflare.com` gửi bạn bè.
- Mỗi người mở link → bấm **Start a new farm** hoặc dùng **link mời** (trong game: nút Together → Invite, hoặc chip `👥` góc màn hình của Mandarin Bloom) để vào chung 1 nông trại.
- Link trycloudflare đổi mỗi lần chạy lại — dùng cho buổi chơi, không lưu vĩnh viễn.

## 2. Deploy vĩnh viễn (Render / Railway / Fly.io)

Game **bắt buộc 1 instance duy nhất** (state farm trong RAM + 1 volume). Không scale ngang.

### Render

- New → Blueprint → trỏ repo (đã có `render.yaml`: Node 24, disk `/data` 1GB, healthcheck `/api/status`).
- Hoặc Web Service thủ công: Runtime **Docker**, env `HH_MODE=multi`, `HH_DATA_DIR=/data`, mount disk 1GB tại `/data`.

### Railway

- New Project → Deploy from repo (Dockerfile có sẵn) → thêm Volume mount `/data` → env như trên.
- `railway.json` đi kèm: `numReplicas: 1` (bắt buộc), healthcheck `/api/status`.

### Fly.io

```sh
fly launch --dockerfile Dockerfile --name mandarin-bloom
fly volumes create farm_data --size 1 --region sin
fly secrets set HH_MODE=multi HH_DATA_DIR=/data
```

Biến môi trường quan trọng: `PORT` (host tự set), `HH_MODE=multi`, `HH_DATA_DIR=/data`, `HH_FARM_TTL_NGÀY=7` (farm bỏ trống 7 ngày tự xóa), `HH_TRUST_PROXY=1` khi đứng sau proxy.

## 3. Đóng gói Android (.apk) bằng Capacitor

Game cần WebSocket realtime → **phải trỏ capacitor về server deploy ở mục 2** (localhost trong APK không với tới máy bạn).

```sh
npm install -g @capacitor/cli @capacitor/android
npx cap init "Mandarin Bloom" com.mandarinbloom.app --web-dir=public
# sửa capacitor.config.ts: server.url = "https://<domain-render-cua-ban>"
npx cap add android
npx cap sync
cd android && ./gradlew assembleDebug
# APK: android/app/build/outputs/apk/debug/app-debug.apk
```

## 4. PWA (cài ra màn hình chính)

- `public/manifest.webmanifest` + icon PWA trong `public/assets/pwa/` đã sẵn.
- `public/sw.js` (network-first, không cache state) đăng ký tự động trong `index.html`.
- Trên điện thoại: Chrome → menu ⋮ → **Add to Home screen / Install app**.

## Kiến trúc co-op nhanh

- Mỗi farm = 1 phòng riêng `/f/<id>`; link mời 1-chạm `?join=<token>` (hết hạn), personal link = chìa khóa farm.
- Chat/emote/ping/gift có sẵn; cụm từ tiếng Trung nhanh trong khung chat.
- Tiến độ học tiếng Trung (11k từ SRS) lưu **localStorage theo từng playerId** trên từng máy + nút **Xuất/Nhập file .json** trong tab "Của tôi" của Mandarin Corner để chuyển thiết bị.

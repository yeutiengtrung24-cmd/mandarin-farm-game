# Deploy: Netlify (static) + Firebase (backend)

Game gốc là client tĩnh trong `public/` + server Node stateful. Bản deploy này
giữ nguyên client, thay backend bằng:

- **Firestore** `farms/{id}` — farm state (gzip+base64) + meta + chat, ghi nguyên
  tử mỗi batch action bằng transaction.
- **Realtime Database** `farms/{id}/{ev,presence,soc}` — kênh realtime: delta
  (`d`), pose avatar (`pr`), social (emote/mark/chat/ghost), deny điều hướng.
- **Cloud Functions** `api` (HTTPS, path-routed) + `tick` (mỗi 10 phút: catch-up
  `runDue`, `_seen` cho presence stale, xoá farm quá hạn 7 ngày).
- **Netlify** — host `public/`; `_redirects` proxy `/api/*` → function và rewrite
  `/f/*` → `index.html`.

Client tự chuyển transport khi `public/js/net/fb-config.js` có `enabled: true`
(`net/firebase-socket.js`, lazy — game self-host không tải gì thêm).

## Bước 1 — Firebase project

```bash
npm i -g firebase-tools
firebase login
cd firebase
cp .firebaserc.example .firebaserc   # điền project id
firebase use --add                    # chọn/tạo project (ghi vào .firebaserc)
firebase deploy --only firestore,database,functions
```

(Mọi lệnh `firebase` chạy trong `firebase/` — `firebase.json` và `.firebaserc`
nằm ở đó. `firebase deploy` chạy `predeploy` → `tools/build-firebase.mjs` copy
`shared/` + các module `server/` cần thiết vào `functions/vendor/`.)

Tạo **Realtime Database** nếu chưa có (console → Build → Realtime Database →
Create). Ghi lại URL dạng `https://<project>-default-rtdb.firebaseio.com`
(project mới ở region khác có thể là `...firebasedatabase.app`).

## Bước 2 — nối Netlify

```bash
node tools/deploy-netlify.mjs --api <FUNCTION_URL> --db <RTDB_URL> --project <PROJECT_ID>
```

- `FUNCTION_URL`: trong output `firebase deploy` (dòng `functions[api(...)]`),
  dạng `https://api-xxxx-uc.a.run.app`.
- Lệnh trên ghi `public/_redirects` (proxy `/api/*`) và `fb-config.js`
  (`enabled:true` + credentials public — apiKey không cần vì RTDB rules chỉ
  cho đọc theo farm-id không đoán được, mọi ghi đều qua function).

Deploy site:

```bash
netlify deploy --prod --dir=public        # CLI
# hoặc kéo thả thư mục public/ lên app.netlify.com
```

Game ở `/f/<id>`; trang chủ `/` là landing (tạo farm, danh sách farm).

## Đã port / khác biệt có chủ đích

- Multiplayer 2 người: hello/claim/invite/rejoin/rekey/delete giữ nguyên
  semantics của `server/farm-sessions.js` + `server/multi.js`.
- Presence: client POST `/api/presence` (ghi RTDB, ~10Hz); server dùng cho facts
  `near`/`avatar`/`online` và suy ra `pr`/`peer` cho partner.
- `together` facts (combo, phút chơi cùng): `acc`/`since`/`recent` persist trong
  server sidecar; `recent` chỉ sống trong 60s gần nhất (đủ cho cửa sổ combo 3s).
- Chat: 50 dòng gần nhất trong farm doc → `welcome.chat`.
- Rate limit: token bucket per-instance (xấp xỉ `LIMITS.BUCKETS`); cold start
  reset bucket — chấp nhận được ở quy mô này.
- Mods/harness (Harness Hollow): **không port** — `/api/f/<id>/harness` trả 404.
- `/api/dev/warp`: không có (dev-only).
- Farm tự xoá sau 7 ngày không ai vào (giống `ttlDays` mặc định).

## Chi phí ước tính (Firebase Spark/Blaze)

- Mỗi act batch = 1 Firestore transaction (đọc+ghi ~100-500KB gzip) + 1 RTDB ghi.
- Presence ~10Hz/người chơi → ~2.6M RTDB writes/tháng/người online liên tục;
  act writes phụ thuộc chơi. Blaze free tier (RTDB 1GB stored/10GB/tháng,
  Functions 2M calls) đủ cho vài chục người chơi thường xuyên.

## Debug

- `firebase functions:log --only api` — log function.
- RTDB console xem trực tiếp `farms/<id>/{ev,presence,soc}`.
- Firestore console xem `farms/<id>` (meta, kv.stateGz — giải nén bằng
  `gunzip -c | base64 -d | jq .state`).

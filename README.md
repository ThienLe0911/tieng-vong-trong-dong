# Tiếng Vọng Trống Đồng

Game hành động 3D trên trình duyệt. An, cô thợ đúc đồng 19 tuổi, vác dùi trống đi tìm bốn mảnh trống vỡ qua 5 ải, 6 boss và hai cái kết.

- Chơi: https://thienle0911.github.io/tieng-vong-trong-dong/
- Video giới thiệu 20 giây: [docs/video/gioi-thieu.mp4](docs/video/gioi-thieu.mp4)
- Tài liệu tổng: [docs/tai-lieu-tong.md](docs/tai-lieu-tong.md)
- Kịch bản: [docs/vision/kich-ban.md](docs/vision/kich-ban.md)

[![Xem video giới thiệu: chim Lạc bổ xuống Giáp Đồng](docs/video/gioi-thieu.jpg)](docs/video/gioi-thieu.mp4)

**Trạng thái:** chơi được từ đầu đến cả hai kết. Mọi nhân vật, cảnh vật và âm thanh đều dựng bằng code trong repo ([docs/assets.md](docs/assets.md)).

## Chạy trên máy

Cần Node.js 22.18 trở lên.

```bash
npm install
```

```bash
npm run dev
```

Kiểm tra toàn bộ (lần đầu cần `npx playwright install chromium`):

```bash
npm run qc
```

Quy ước dự án: [AGENTS.md](AGENTS.md).

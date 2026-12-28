# Nguồn tài nguyên

Mọi thứ trong game hoặc do code trong repo tạo ra, hoặc là font mã nguồn mở. Không có tài nguyên trả phí.

| Tài nguyên | Nguồn | Giấy phép |
|---|---|---|
| 20 nhân vật, 20 file GLB trong `public/models` | dựng bằng `scripts/build-models.ts`, chạy lại bằng `npm run models` | của dự án |
| Chất liệu của nhân vật: vải, voan, da, tóc, da thuộc, đồng, gỗ, vỏ cây, rêu, lá, lông, lửa, sương, đá tảng, đất nung, vỏ sò, rơm, nấm | sinh bằng công thức trong `src/render/surface.ts`, không có file ảnh | của dự án |
| Cảnh vật, hiệu ứng, hoa văn trống, biểu tượng chiêu | dựng bằng code trong `src/render` và `src/ui` | của dự án |
| Mọi âm thanh và nhạc | tổng hợp bằng Web Audio trong `src/audio`, không có file | của dự án |
| Font Be Vietnam Pro | gói `@fontsource/be-vietnam-pro` | SIL OFL 1.1 |
| Font Phudu | gói `@fontsource/phudu` | SIL OFL 1.1 |

## Meshy

Không dùng, đã tiêu **0 credit**. Người dùng quyết định ngày 28/12/2026 không tốn phí cho model, vì gói Meshy miễn phí không cho tải model về. Chi tiết: [CHG-01](features/game/hinh-am/spec.md#change-log), [ADR 005](architecture/decisions/005-model-dung-bang-code.md).

## Đổi một model

1. Chép file GLB vào `public/models`.
2. Sửa mục của nhân vật trong `public/models/manifest.json`: `file`, `height` (mét) và `clips` để nối tên animation trong file với tên động tác trong game. Không sửa luật chơi.
3. Nguồn mới thì thêm vào kiểu `source` ở `src/render/models.ts`, cập nhật HA-09 và bảng trên.
4. Chạy `npm run qc`.

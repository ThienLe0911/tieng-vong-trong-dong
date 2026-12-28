# 004. Bản build riêng cho kiểm thử xuyên suốt

- Trạng thái: Proposed

## Bối cảnh
Playwright cần chơi hết game trong vài phút, nhưng chế độ đi nhanh không được lộ cho người chơi.

## Quyết định
- `npm run build:e2e` tạo `dist-e2e` có móc `window.__TVTD__` (bot, tua nhanh, đọc trạng thái).
- Bản phát hành `dist` không chứa móc: mã bị loại lúc build và có test xác nhận.
- Bot chỉ được bấm nút như người chơi. Tua nhanh nghĩa là chạy nhiều bước mô phỏng hơn trong một khung hình, không bỏ qua luật.
- Một bộ test riêng chạy trên `dist` bằng bàn phím và chuột thật.

## Hệ quả
Hai bản khác nhau đúng một nhánh mã, nên lỗi chỉ có ở bản phát hành được bắt bởi bộ test trên `dist`.

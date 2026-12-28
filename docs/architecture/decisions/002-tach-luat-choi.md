# 002. Tách luật chơi khỏi phần vẽ, bước thời gian cố định

- Trạng thái: Proposed

## Bối cảnh
Luật chơi phải test được không cần WebGL, và phải chơi xuyên suốt được trong CI.

## Quyết định
- `src/core` là một mô phỏng thuần: `session.step(input, 1/60)`. Không DOM, không Three.js, số ngẫu nhiên có hạt giống.
- Luật chơi chạy trên mặt phẳng XZ. Độ cao là hàm của bản đồ, chỉ dùng để vẽ.
- Core phát sự kiện (`telegraph`, `enemyDown`...); phần vẽ và âm thanh chỉ nghe sự kiện và đọc trạng thái.
- Luồng truyện (cảnh thoại, điểm lưu, rẽ nhánh kết) cũng nằm trong core.

## Hệ quả
- Một con bot chơi được trọn game trong Vitest và trong trình duyệt bằng cùng luật.
- Không có va chạm theo chiều cao: không có nhảy, không có cầu vượt nhau.

## Phương án đã loại
- Engine vật lý (Rapier): thừa cho lối chơi trên mặt phẳng, thêm khoảng 2 MB tải về.

# 003. Mọi model là GLB nạp qua manifest

- Trạng thái: Proposed

## Bối cảnh
Model cuối cùng do Meshy tạo. Khi chưa có Meshy vẫn phải làm và kiểm thử được game.

## Quyết định
- `public/models/manifest.json` ánh xạ mã nhân vật sang file GLB, tỉ lệ, hướng, độ lệch và tên animation.
- Model tạm được script `scripts/build-models.ts` xuất thành GLB có xương và animation, đi qua đúng đường nạp của model thật.
- Mỗi mục có `source: "temp" | "meshy"`. Còn mục `temp` thì menu và tài liệu ghi rõ là model tạm.
- Nhân vật không phải dạng người (Đốm, Nấm Câm, Ngư Tinh, Màn Câm) chuyển động bằng code, không cần animation trong file.

## Hệ quả
Thay một model là chép file GLB và sửa một mục manifest.

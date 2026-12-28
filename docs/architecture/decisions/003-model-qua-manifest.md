# 003. Mọi model là GLB nạp qua manifest

- Trạng thái: Proposed

## Bối cảnh
Nhân vật cần đổi được mà không đụng tới luật chơi. Bộ chính thức dựng bằng code ([005](005-model-dung-bang-code.md)).

## Quyết định
- `public/models/manifest.json` ánh xạ mã nhân vật sang file GLB, tỉ lệ, hướng, độ lệch và tên animation.
- `scripts/build-models.ts` xuất bộ nhân vật thành GLB có xương và animation, nạp như mọi file GLB khác.
- Mỗi mục ghi `source` là nguồn gốc của file, hiện là `code`.
- Nhân vật không phải dạng người (Đốm, Nấm Câm, Ngư Tinh, Màn Câm) chuyển động bằng code, không cần animation trong file.

## Hệ quả
Thay một model là chép file GLB và sửa một mục manifest.

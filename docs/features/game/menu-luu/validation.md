# Kiểm chứng: Menu và lưu

Spec: [spec.md](spec.md). Đối chiếu bằng `npm run check:spec`. Cột "Nơi chạy" là đường dẫn trong `tests/`.

| Mã | Ca | Loại | Nơi chạy | Kết quả |
|---|---|---|---|---|
| ML-01 | Máy yếu: menu tự hạ độ phân giải để nút bấm không ì | Đúng | `e2e/nhanh/giao-dien.spec.ts` | Đạt |
| ML-01 | Chơi mới, bấm phím thật qua cảnh mở đầu và bước tập đi | Đúng | `e2e/that/choi-that.spec.ts` | Đạt |
| ML-01 | Cửa sổ thấp: mọi nút ở menu và các bảng đều nằm trong khung và bấm được | Biên | `e2e/that/choi-that.spec.ts` | Đạt |
| ML-02 | Tạm dừng thì luật chơi đứng yên, tiếp tục thì chạy lại | Đúng | `e2e/nhanh/giao-dien.spec.ts` | Đạt |
| ML-03 | Đổi âm lượng còn nguyên sau khi tải lại trang | Đúng | `e2e/that/choi-that.spec.ts` | Đạt |
| ML-03 | Cài đặt ghi rồi đọc lại giữ nguyên | Đúng | `unit/luu-tru.test.ts` | Đạt |
| ML-03 | Giá trị ngoài khoảng bị kẹp lại, giá trị sai kiểu dùng mặc định | Biên | `unit/luu-tru.test.ts` | Đạt |
| ML-04 | HUD hiện máu, hồi chiêu, chiêu khóa và máu boss đúng với luật chơi | Đúng | `e2e/nhanh/giao-dien.spec.ts` | Đạt |
| ML-04 | Bấm Q và Space thì chiêu vào hồi trên HUD | Đúng | `e2e/that/choi-that.spec.ts` | Đạt |
| ML-05 | Mọi phụ đề nằm gọn trong khung hình, cả ở cửa sổ nhỏ | Biên | `e2e/nhanh/giao-dien.spec.ts` | Đạt |
| ML-05 | Xem ảnh từng câu thoại ở cửa sổ 640×360 và 880×495 | Đúng | Xem ảnh | Đạt (đã xem ảnh) |
| ML-06 | Chạm điểm lưu, tải lại trang rồi Chơi tiếp thì về đúng chỗ | Đúng | `e2e/nhanh/giao-dien.spec.ts` | Đạt |
| ML-06 | Tiến trình ghi qua trình duyệt đọc lại đủ | Đúng | `unit/luu-tru.test.ts` | Đạt |
| ML-06 | Ghi rồi đọc lại giữ nguyên điểm lưu, chiêu và Tiếng Vọng | Đúng | `unit/tien-trinh.test.ts` | Đạt |
| ML-07 | Dữ liệu lưu hỏng (chữ rác, sai phiên bản, ải chưa mở) thì vẫn mở được và bắt đầu mới | Sai | `e2e/that/choi-that.spec.ts` | Đạt |
| ML-07 | Cài đặt hỏng (nhiều kiểu hỏng) thì dùng mặc định | Sai | `unit/luu-tru.test.ts` | Đạt |
| ML-07 | Trình duyệt chặn lưu thì không văng lỗi và báo được là không lưu được | Sai | `unit/luu-tru.test.ts` | Đạt |
| ML-07 | Dữ liệu hỏng (nhiều kiểu hỏng) thì coi như chưa có | Sai | `unit/tien-trinh.test.ts` | Đạt |
| ML-08 | Chọn ải chỉ mở ải đã tới | Đúng | `e2e/that/choi-that.spec.ts` | Đạt |
| ML-08 | Chỉ mở ải đã tới; chơi lại không mất tiến trình | Đúng | `unit/tien-trinh.test.ts` | Đạt |
| ML-08 | Mở khóa theo đúng thứ tự | Đúng | `unit/tien-trinh.test.ts` | Đạt |
| ML-09 | Bản phát hành chạy ở đường dẫn con và không có móc kiểm thử | Sai | `e2e/that/choi-that.spec.ts` | Đạt |
| ML-10 | Chơi mới khi đang có tiến trình thì hỏi lại, chọn Giữ lại thì không mất gì | Sai | `e2e/that/choi-that.spec.ts` | Đạt |
| ML-10 | Tiến trình mới tinh thì không cần hỏi xác nhận | Biên | `unit/tien-trinh.test.ts` | Đạt |
| ML-11 | Chữ dùng font đi kèm và font có đủ dấu tiếng Việt | Đúng | `e2e/that/choi-that.spec.ts` | Đạt |

## Test đã sửa và lý do

- Chụp ở cửa sổ cao 540 điểm ảnh lộ lỗi dòng ghi chú đè nút Cài đặt. Đã sửa và thêm ca `[ML-01] cửa sổ thấp`.
- `[ML-01] cửa sổ thấp` từng đỏ trên CI vì mốc 5 giây cho mỗi cú bấm. Nhật ký cho thấy nút không bị che, chỉ là máy CI vẽ bằng phần mềm nên chậm. Spec đòi bấm được, không đòi trong 5 giây, nên nới lên 30 giây; nút bị che thì ca vẫn đỏ.
- Lần đỏ đó lộ ra một lỗi thật: menu không tự hạ độ phân giải trên máy yếu. Đã sửa và thêm ca `[ML-01] máy yếu`.

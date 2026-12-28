# Kiểm chứng: Cốt truyện

Spec: [spec.md](spec.md). Đối chiếu bằng `npm run check:spec`. Cột "Nơi chạy" là đường dẫn trong `tests/`.

| Mã | Ca | Loại | Nơi chạy | Kết quả |
|---|---|---|---|---|
| CT-01 | Đúng nguyên văn, đúng người nói, đúng thứ tự và không thiếu câu nào | Sai | `unit/cot-truyen.test.ts` | Đạt |
| CT-01 | Câu ký ức của bốn Tiếng Vọng đúng nguyên văn | Đúng | `unit/cot-truyen.test.ts` | Đạt |
| CT-01 | Lời dẫn lấy từ kịch bản, không tự thêm câu | Đúng | `unit/cot-truyen.test.ts` | Đạt |
| CT-01 | Ghi chú diễn xuất giữ đúng như kịch bản | Đúng | `unit/cot-truyen.test.ts` | Đạt |
| CT-01 | Xem ảnh Kết 2: chữ N, G, Â, N ghép lại; tên sáng trên vách lò; hai chữ Ngân, Trầm trên mặt trống | Đúng | Xem ảnh | Đạt (đã xem ảnh) |
| CT-02 | Chơi mới, bấm phím thật qua cảnh mở đầu và bước tập đi | Đúng | `e2e/that/choi-that.spec.ts` | Đạt |
| CT-02 | Vào bước tập đi thì An quay mặt về phía vòng sáng, bấm tới là đến nơi | Đúng | `unit/cot-truyen.test.ts` | Đạt |
| CT-02 | Chỉ qua bước khi làm đúng | Đúng | `unit/cot-truyen.test.ts` | Đạt |
| CT-03 | Sang câu bằng một lần bấm; giữ phím không nhảy nhiều câu | Biên | `unit/cot-truyen.test.ts` | Đạt |
| CT-03 | Tự chuyển sau thời gian đọc, câu dài để lâu hơn | Đúng | `unit/cot-truyen.test.ts` | Đạt |
| CT-03 | Giữ Enter bỏ qua cả cảnh nhưng trạng thái cuối vẫn đúng | Biên | `unit/cot-truyen.test.ts` | Đạt |
| CT-04 | Từ mở đầu tới Kết 1 khi không nhặt Tiếng Vọng | Đúng | `e2e/nhanh/xuyen-suot.spec.ts` | Đạt |
| CT-04 | Thiếu Tiếng Vọng thì tới Kết 1 | Sai | `unit/choi-xuyen-suot.test.ts` | Đạt |
| CT-05 | Đủ bốn Tiếng Vọng thì tới Kết 2 | Đúng | `unit/choi-xuyen-suot.test.ts` | Đạt |
| CT-05 | Gọi tên: thả sớm thì tính lại từ đầu, giữ đủ lâu mới qua, không bỏ qua được | Sai | `unit/cot-truyen.test.ts` | Đạt |
| CT-06 | Sau Kết 1, nhặt nốt Tiếng Vọng còn thiếu rồi lên lại ải 5 thì tới Kết 2 | Sai | `e2e/nhanh/xuyen-suot.spec.ts` | Đạt |
| CT-06 | Sau Kết 1, tìm đủ Tiếng Vọng rồi vào lại ải 5 thì Vô Thanh sang Gọi tên | Đúng | `unit/cot-truyen.test.ts` | Đạt |
| CT-07 | Mọi phụ đề nằm gọn trong khung hình, cả ở cửa sổ nhỏ | Biên | `e2e/nhanh/giao-dien.spec.ts` | Đạt |

## Test đã sửa và lý do

- `[CT-01]` lúc đầu lọc câu thoại theo danh sách tên nhân vật nên bỏ sót người nói. Sửa để đọc mọi dòng có dạng "**Tên:** câu" trong kịch bản.
- `[CT-02]` thêm ca "An quay mặt về phía vòng sáng" sau khi ca bấm phím thật phát hiện camera quay lưng lại nơi phải đến.

# Kiểm chứng: Chiến đấu

Spec: [spec.md](spec.md). Đối chiếu bằng `npm run check:spec`. Cột "Nơi chạy" là đường dẫn trong `tests/`.

| Mã | Ca | Loại | Nơi chạy | Kết quả |
|---|---|---|---|---|
| CD-01 | Chơi mới, bấm phím thật qua cảnh mở đầu và bước tập đi | Đúng | `e2e/that/choi-that.spec.ts` | Đạt |
| CD-01 | Đi theo hướng bấm với đúng tốc độ | Đúng | `unit/chien-dau.test.ts` | Đạt |
| CD-01 | Đi chéo không nhanh hơn đi thẳng | Biên | `unit/chien-dau.test.ts` | Đạt |
| CD-01 | Không ra khỏi vùng đi được ở mọi hướng | Sai | `unit/chien-dau.test.ts` | Đạt |
| CD-01 | Không xuyên vật cản | Sai | `unit/chien-dau.test.ts` | Đạt |
| CD-02 | Ba lần bấm ra đủ ba đòn, đòn cuối mạnh hơn và hất lùi | Đúng | `unit/chien-dau.test.ts` | Đạt |
| CD-02 | Ngừng quá lâu thì quay về đòn 1 | Biên | `unit/chien-dau.test.ts` | Đạt |
| CD-02 | Đánh vào khoảng không thì không trúng ai | Sai | `unit/chien-dau.test.ts` | Đạt |
| CD-03 | Bấm Q và Space thì chiêu vào hồi trên HUD | Đúng | `e2e/that/choi-that.spec.ts` | Đạt |
| CD-03 | Bất tử trong lúc lướt và mất máu nếu không né | Đúng | `unit/chien-dau.test.ts` | Đạt |
| CD-03 | Đang hồi thì bấm không có tác dụng, đủ 1,5 giây thì né lại được | Sai | `unit/chien-dau.test.ts` | Đạt |
| CD-03 | Né cắt ngang được đòn đánh | Đúng | `unit/chien-dau.test.ts` | Đạt |
| CD-04 | Bấm Q và Space thì chiêu vào hồi trên HUD | Đúng | `e2e/that/choi-that.spec.ts` | Đạt |
| CD-04 | Nhịp Lửa lao tới, gây sát thương rồi cháy tiếp, hồi 5 giây | Đúng | `unit/chien-dau.test.ts` | Đạt |
| CD-04 | Cháy hạ được quái yếu và vẫn trả lại tiếng | Đúng | `unit/chien-dau.test.ts` | Đạt |
| CD-05 | Chiêu E, R, F còn khóa thì bấm không có tác dụng | Sai | `unit/chien-dau.test.ts` | Đạt |
| CD-05 | Sóng Trống đẩy lùi quái ở mọi phía, không với tới quái ở xa, hồi 9 giây | Đúng | `unit/chien-dau.test.ts` | Đạt |
| CD-06 | Chiêu E, R, F còn khóa thì bấm không có tác dụng | Sai | `unit/chien-dau.test.ts` | Đạt |
| CD-06 | Vòng Đồng chặn sát thương đúng 3 giây, hồi 14 giây | Đúng | `unit/chien-dau.test.ts` | Đạt |
| CD-06 | Vòng Đồng phản đạn về phía kẻ bắn | Đúng | `unit/chien-dau.test.ts` | Đạt |
| CD-07 | Chiêu E, R, F còn khóa thì bấm không có tác dụng | Sai | `unit/chien-dau.test.ts` | Đạt |
| CD-07 | Chim Lạc Giáng trúng cả vùng, hồi 35 giây | Đúng | `unit/chien-dau.test.ts` | Đạt |
| CD-08 | Tăng sát thương và giảm đúng 20% mọi thời gian hồi | Đúng | `unit/chien-dau.test.ts` | Đạt |
| CD-09 | Máu không âm, gục rồi thì không nhận lệnh | Sai | `unit/chien-dau.test.ts` | Đạt |
| CD-10 | Không bị trúng dồn trong khoảng bất tử ngắn | Biên | `unit/chien-dau.test.ts` | Đạt |

## Test đã sửa và lý do

- `[CD-02]` lúc đầu đo quãng đường quái bị đẩy trong khi quái cũng đang tự đi, nên kết quả lệch. Sửa để đo khoảng cách ngay sau đòn, đúng với "đòn 3 hất lùi" trong spec.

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
| CD-03 | Vừa đi vừa đánh thì né và chiêu vẫn cắt đòn như cũ | Đúng | `unit/chien-dau.test.ts` | Đạt |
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
| CD-11 | Giữ phím D và giữ chuột thật: An vừa đi vừa đánh, thả chuột thì chạy tiếp ngay | Biên | `e2e/nhanh/giao-dien.spec.ts` | Đạt |
| CD-11 | Mỗi đòn trong chuỗi: giữ phím thì đi theo hướng bấm, chậm hơn lúc chạy | Biên | `unit/chien-dau.test.ts` | Đạt |
| CD-11 | Bấm lùi thì không bị cú lao kéo về phía quái; bấm tới thì không chậm hơn cú lao | Đúng | `unit/chien-dau.test.ts` | Đạt |
| CD-11 | Không bấm di chuyển thì vẫn lao tới như cũ và dừng khi đòn chạm | Đúng | `unit/chien-dau.test.ts` | Đạt |
| CD-12 | Vừa lùi hoặc đi ngang vừa đánh: mặt hướng vào quái, đòn trúng | Đúng | `unit/chien-dau.test.ts` | Đạt |
| CD-12 | Vòng quanh quái cả vòng mà camera đứng yên: mọi đòn đều trúng | Đúng | `unit/chien-dau.test.ts` | Đạt |
| CD-12 | Chạy khỏi quái ở sau lưng, camera cũng nhìn đi chỗ khác, thì đánh theo hướng chạy | Đúng | `unit/chien-dau.test.ts` | Đạt |
| CD-12 | Vừa đi vừa đánh suốt trận thì vẫn tới Kết 1 và Kết 2 | Đúng | `unit/choi-xuyen-suot.test.ts` | Đạt |
| CD-13 | Cả ba đòn: đã chạm rồi chỉ di chuyển thì chạy đủ tốc độ ngay; đòn chưa chạm thì không hủy | Đúng | `unit/chien-dau.test.ts` | Đạt |
| CD-13 | Đứng yên thì phần thu đòn vẫn chạy hết | Đúng | `unit/chien-dau.test.ts` | Đạt |
| CD-13 | Cắt thu đòn thì chuỗi vẫn giữ đúng cửa sổ cũ, quá lâu thì về đòn 1 | Biên | `unit/chien-dau.test.ts` | Đạt |
| CD-14 | Mẹo chạy cắt thu đòn rồi đánh liên tục không nhanh hơn đứng đánh | Đúng | `unit/chien-dau.test.ts` | Đạt |
| CD-15 | Giữ phím D và giữ chuột thật: An vừa đi vừa đánh, thả chuột thì chạy tiếp ngay | Biên | `e2e/nhanh/giao-dien.spec.ts` | Đạt |
| CD-15 | Giữ chuột vừa chạy: đòn ra đều như đứng yên, không lẫn động tác chạy cả người | Đúng | `unit/chien-dau.test.ts` | Đạt |
| CD-16 | Giữ phím D và giữ chuột thật: An vừa đi vừa đánh, thả chuột thì chạy tiếp ngay | Biên | `e2e/nhanh/giao-dien.spec.ts` | Đạt |
| CD-16 | Đánh đứng yên thì thân trên theo đúng động tác đánh, bàn chân bám đất | Đúng | `unit/than-nguoi.test.ts` | Đạt |
| CD-16 | Đi tám hướng lúc đánh: chân bước dọc hướng đi, thân trên vẫn đánh về phía mặt | Đúng | `unit/than-nguoi.test.ts` | Đạt |
| CD-16 | Chuyển qua lại giữa chạy, đánh, đổi hướng, dừng: không khớp nào giật | Đúng | `unit/than-nguoi.test.ts` | Đạt |
| CD-16 | Góc xương không cộng dồn khi động tác đứng yên | Biên | `unit/than-nguoi.test.ts` | Đạt |

## Test đã sửa và lý do

- `[CD-02]` lúc đầu đo quãng đường quái bị đẩy trong khi quái cũng đang tự đi, nên kết quả lệch. Sửa để đo khoảng cách ngay sau đòn, đúng với "đòn 3 hất lùi" trong spec.
- CHG-08 sửa hai ca `[CD-16]` vì spec đổi: đánh đứng yên trước đòi trùng tuyệt đối với bản phát cả người, nay thân trên lệch dưới 0,06 radian (có lò xo nối động tác), còn chân bám đất nên không so với động tác nữa. Ca chuyển động tác trước so thân trên với bản phát cả người, nay dùng trần cố định của HA-23: thân 0,35 radian, chân 0,65, tay 0,75, cổ tay 1,0. Trần của chân rộng hơn mốc cũ 0,35 vì bước dài hơn thì gối phải gập nhanh hơn; phép đo độ trượt HA-22 là ca bù lại. Ca tám hướng giữ nguyên.
- CHG-07 không sửa ca cũ nào về hành vi; `[CD-08]` chỉ thêm trường `attackHeld` mới vào lệnh bấm để đúng kiểu.
- (CHG-07, đã thay bằng CHG-08 ở trên) `[CD-16]` ca chuyển động tác: pha vung có sẵn trong động tác đánh xoay ngực tới 0,5 radian mỗi khung hình, nên thân trên được so với bản phát cả người, còn hông, cột sống và chân dùng mốc 0,35 radian.

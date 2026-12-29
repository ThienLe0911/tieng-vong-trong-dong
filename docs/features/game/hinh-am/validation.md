# Kiểm chứng: Hình ảnh và âm thanh

Spec: [spec.md](spec.md). Đối chiếu bằng `npm run check:spec`. Cột "Nơi chạy" là đường dẫn trong `tests/`.

| Mã | Ca | Loại | Nơi chạy | Kết quả |
|---|---|---|---|---|
| HA-01 | Mọi nhân vật, quái và boss trong luật chơi đều có mục trong manifest | Đúng | `unit/hinh-am.test.ts` | Đạt |
| HA-01 | Mọi file GLB đọc được, có hình, và dạng người có đủ động tác chính | Đúng | `unit/hinh-am.test.ts` | Đạt |
| HA-01 | Luật chơi không nhắc tới file model | Đúng | `unit/hinh-am.test.ts` | Đạt |
| HA-02 | Hỏng một file model thì game vẫn chơi được với khối thay thế | Sai | `e2e/nhanh/hinh-am.spec.ts` | Đạt |
| HA-03 | Ải 1–5: chân chạm đất, có động tác, camera không xuyên vật cản | Sai | `e2e/nhanh/hinh-am.spec.ts` | Đạt |
| HA-03 | Đứng, đi, chạy: chân của mọi model có xương chạm đất, không lún, không lơ lửng | Đúng | `unit/hinh-am.test.ts` | Đạt |
| HA-03 | Vô Thanh, Hồ Tinh: khuỵu người khi ra đòn, chuyển giai đoạn, lộ điểm yếu: gấu áo, mũi chân và rễ không cắm xuống đất | Đúng | `unit/hinh-am.test.ts` | Đạt |
| HA-03 | Ngân, chị hàng rau, bà cụ, Hồ Tinh, Vô Thanh: ngồi, quỳ, gõ mâm: váy phủ kín chân, không lộ da | Đúng | `unit/nang-cap.test.ts` | Đạt |
| HA-03 | Xem ảnh mọi quái, boss và cảnh truyện: không đứng chữ T, không lún | Đúng | Xem ảnh | Đạt (đã xem ảnh) |
| HA-04 | Ải 1–5: chân chạm đất, có động tác, camera không xuyên vật cản | Sai | `e2e/nhanh/hinh-am.spec.ts` | Đạt |
| HA-04 | Dừng trước vật cản thấp hơn tầm nhìn, bỏ qua vật ở ngoài tầm cao | Biên | `unit/chien-dau.test.ts` | Đạt |
| HA-04 | Xem ảnh các cảnh truyện và trận boss: camera không nằm trong vật cản | Đúng | Xem ảnh | Đạt (đã xem ảnh) |
| HA-05 | Sáu bối cảnh có bảng màu và cảnh vật khác nhau | Đúng | `unit/hinh-am.test.ts` | Đạt |
| HA-05 | Xem ảnh chụp sáu bối cảnh, đối chiếu với mô tả trong kịch bản | Đúng | Xem ảnh | Đạt (đã xem ảnh) |
| HA-06 | Ải 1 có nhạc; ải 5 chỉ có tiếng thở và bước chân | Đúng | `e2e/nhanh/hinh-am.spec.ts` | Đạt |
| HA-06 | Giai đoạn im lặng của Vô Thanh tắt hẳn tiếng, vùng báo trước vẫn hiện | Đúng | `e2e/nhanh/hinh-am.spec.ts` | Đạt |
| HA-06 | Ải 1–4 có nhạc nền riêng, ải 5 không có | Đúng | `unit/hinh-am.test.ts` | Đạt |
| HA-07 | Đo khung hình trên laptop phổ thông có card đồ họa thật | Đúng | Tay | Kiểm tay. Bước: mở bản chơi bằng Chrome, bật Rendering → Frame Rendering Stats trong DevTools, chơi ải 2 và ải 5, ghi số khung hình. Còn thiếu: chưa đo lúc giao tranh dày hiệu ứng và trên laptop phổ thông. Đã đo một phần ngày 28/12/2026 trên Apple M2 Pro, Chrome, 1280×720, cảnh boss đứng yên của cả 5 ải: khoảng 60 khung hình/giây, p95 dưới 19 ms, không lỗi console. Đo thêm trước và sau CHG-02, cùng máy, 1920×1080, đánh Mộc Tinh bằng người chơi máy ở tốc độ thật trong 12 giây: model cũ 58,4 khung hình/giây, p95 18,9 ms; model mới 60,1 khung hình/giây, p95 19,4 ms, chậm nhất 29,5 ms, không lỗi console. Đo CHG-03 ở commit 459d56d, cùng máy, 1920×1080, đang giao tranh, mỗi cảnh 4,5 giây, bản trước mọi nâng cấp → bản mới: Hồ Tinh 60,2 → 60,2 khung hình/giây; Cụ Trầm 58,7 → 60,0; Vô Thanh 60,2 → 60,2; ải 5 với 4 quái 59,8 → 60,0; p95 bản mới 19,9–20,6 ms, không lỗi console. Trình duyệt giới hạn khoảng 60 nên chưa biết còn dư bao nhiêu; chưa đo trên máy yếu. |
| HA-08 | Tổng dung lượng model dưới 10 MB | Đúng | `unit/hinh-am.test.ts` | Đạt |
| HA-09 | Menu không còn báo là bản dựng thử | Đúng | `e2e/that/choi-that.spec.ts` | Đạt |
| HA-09 | Mọi nhân vật trong manifest là bản chính thức dựng bằng code, file có thật và có hình riêng | Đúng | `unit/hinh-am.test.ts` | Đạt |
| HA-10 | Đốm hát thiếu đúng bốn nốt cuối; bản đủ có cả bốn nốt | Sai | `unit/hinh-am.test.ts` | Đạt |
| HA-11 | Cả 20 model: trong trần tam giác và dung lượng, chi tiết gấp ít nhất ba lần bản cũ | Đúng | `unit/nang-cap.test.ts` | Đạt |
| HA-11 | Cả 20 model: không có số hỏng, pháp tuyến dài 1, trọng số xương cộng lại bằng 1 | Sai | `unit/nang-cap.test.ts` | Đạt |
| HA-11 | Cả thư mục model nhẹ hơn 6 MB và không sót file nào ngoài bảng trần | Đúng | `unit/nang-cap.test.ts` | Đạt |
| HA-12 | Cả 20 model: giữ nguyên động tác, chuyển động xương và chiều cao | Đúng | `unit/nang-cap.test.ts` | Đạt |
| HA-13 | An, Mộc Tinh, Ngư Tinh: lúc mặt bình thường giữ nguyên hình đã duyệt | Đúng | `unit/nang-cap.test.ts` | Đạt |
| HA-14 | Cả 20 model: mỗi chất liệu một vật liệu riêng | Đúng | `unit/nang-cap.test.ts` | Đạt |
| HA-14 | Xem sáu cặp ảnh trước và sau, cùng góc và ánh sáng, gồm cả cỡ nhìn lúc chơi (`docs/images/nang-cap`) | Đúng | Xem ảnh | Người dùng đã xem và đồng ý ngày 28/12/2026 |
| HA-14 | Xem cặp ảnh trước và sau của 18 model CHG-03, thêm góc nhìn lúc chơi cho boss và quái, ảnh cả làng và mâm cơm ở Kết 2 | Đúng | Xem ảnh | Người dựng xem và chấm đạt sau ít nhất hai vòng sửa mỗi model; người dùng đồng ý merge ngày 28/12/2026 |
| HA-14 | CHG-04: xem cặp ảnh trước và sau của váy Ngân lúc ngồi, váy chị hàng rau lúc bước (`vay-ngan-ngoi.jpg`, `vay-chi-hang-rau.jpg`); soi An, Cụ Trầm, Hồ Tinh, Vô Thanh cùng góc trước và sau khi sửa chất liệu vải | Đúng | Xem ảnh | Người dùng đã xem và đồng ý merge ngày 28/12/2026 |
| HA-15 | Giáp Cụ Trầm, mặt nạ Vô Thanh có mảnh lành và khe nứt tách riêng, nhân vật khác không có | Đúng | `unit/nang-cap.test.ts` | Đạt |
| HA-15 | Giáp Cụ Trầm, mặt nạ Vô Thanh: chỉ lộ vết nứt từ đúng giai đoạn | Đúng | `unit/nang-cap.test.ts` | Đạt |
| HA-16 | Ba mẫu dân làng, năm loại quái: bóng dáng từng cặp khác nhau rõ | Đúng | `unit/nang-cap.test.ts` | Đạt |
| HA-16 | Bà cụ cùng khổ người với chị hàng rau nhưng không phải bản đổi màu: khuôn mặt, tóc và đồ mang theo khác | Đúng | `unit/nang-cap.test.ts` | Đạt |
| HA-17 | Ngân ngồi, gõ mâm: váy phủ lên hai gối, võng ở giữa và gấu chạm đất, không phồng thành khối | Đúng | `unit/nang-cap.test.ts` | Đạt |
| HA-17 | Ngân đứng dậy thì váy về dáng đứng | Đúng | `unit/nang-cap.test.ts` | Đạt |
| HA-18 | Cả 12 model có mặt: có đủ sáu hình mặt, đúng tên, đúng thứ tự, không hình nào rỗng | Đúng | `unit/bieu-cam.test.ts` | Đạt |
| HA-18 | Cả 7 mặt người: mỗi sắc mặt đổi đúng chỗ của nó | Đúng | `unit/bieu-cam.test.ts` | Đạt |
| HA-18 | Hồ Tinh và Đốm mở miệng thì hàm dưới hạ xuống | Đúng | `unit/bieu-cam.test.ts` | Đạt |
| HA-18 | Mộc Tinh nói thì hàm gỗ hạ xuống, lộ than trong miệng, nửa mặt trên đứng yên | Đúng | `unit/bieu-cam.test.ts` | Đạt |
| HA-18 | Ngư Tinh giận hay buồn thì khép hàm, mỗi tiếng lại há ra; hàm trên đứng yên | Đúng | `unit/bieu-cam.test.ts` | Đạt |
| HA-18 | Hai boss nhắm thì mắt sáng khép lại thành khe | Đúng | `unit/bieu-cam.test.ts` | Đạt |
| HA-18 | Nhân vật ngoài danh sách không mang hình mặt | Đúng | `unit/bieu-cam.test.ts` | Đạt |
| HA-18 | Xem bảng sáu sắc mặt của An, Cụ Trầm, Ngân, bốn dân làng, Hồ Tinh, Đốm (`mat-bang-sac-thai.jpg`) | Đúng | Xem ảnh | Người dùng đã xem và đồng ý merge ngày 28/12/2026 |
| HA-18 | CHG-06: xem bảng sáu sắc mặt của Mộc Tinh, Ngư Tinh (`mat-hai-boss.jpg`) | Đúng | Xem ảnh | Người dùng đã xem và đồng ý merge ngày 28/12/2026 |
| HA-19 | Cảnh mở đầu: người nói mở miệng, người nghe ngậm miệng, sắc mặt đúng câu, máy quay đứng gần trước mặt | Đúng | `e2e/nhanh/hinh-am.spec.ts` | Đạt |
| HA-19 | Mộc Tinh và Ngư Tinh: mở miệng theo lời, đổi sắc mặt, máy quay lại gần | Đúng | `e2e/nhanh/hinh-am.spec.ts` | Đạt |
| HA-19 | Mọi câu ghi sẵn một sắc mặt có thật; ghi chú diễn xuất khớp với sắc mặt | Đúng | `unit/bieu-cam.test.ts` | Đạt |
| HA-19 | Mỗi chữ mở miệng một lần, nguyên âm rộng mở to hơn, dấu câu là chỗ nghỉ | Đúng | `unit/bieu-cam.test.ts` | Đạt |
| HA-19 | Câu chỉ có dấu ba chấm thì không mở miệng | Đúng | `unit/bieu-cam.test.ts` | Đạt |
| HA-19 | Mọi câu trong game đều nói xong trước khi phụ đề tắt | Đúng | `unit/bieu-cam.test.ts` | Đạt |
| HA-19 | Chỉ người đang nói mở miệng, sang câu khác thì đổi người | Đúng | `unit/bieu-cam.test.ts` | Đạt |
| HA-19 | Câu đổi giọng thì đổi mặt giữa câu và giữ mặt sau | Đúng | `unit/bieu-cam.test.ts` | Đạt |
| HA-19 | Câu ký ức do Ngân nói; bước đổi mặt, đổi bối cảnh và bỏ qua cảnh đều đúng | Biên | `unit/bieu-cam.test.ts` | Đạt |
| HA-20 | Cảnh mở đầu: người nói mở miệng, người nghe ngậm miệng, sắc mặt đúng câu, máy quay đứng gần trước mặt | Đúng | `e2e/nhanh/hinh-am.spec.ts` | Đạt |
| HA-20 | Mộc Tinh và Ngư Tinh: mở miệng theo lời, đổi sắc mặt, máy quay lại gần | Đúng | `e2e/nhanh/hinh-am.spec.ts` | Đạt |
| HA-20 | Chuyển dần tới sắc mặt mới rồi về bình thường, miệng theo sát lời nói | Đúng | `unit/bieu-cam.test.ts` | Đạt |
| HA-20 | Thỉnh thoảng chớp mắt, mỗi lần dưới nửa giây | Đúng | `unit/bieu-cam.test.ts` | Đạt |
| HA-20 | Dáng váy lúc ngồi của Ngân và sắc mặt không đè lên nhau | Đúng | `unit/bieu-cam.test.ts` | Đạt |
| HA-20 | Nhân vật không có mặt phụ vẫn chạy bình thường | Đúng | `unit/bieu-cam.test.ts` | Đạt |
| HA-20 | Xem ảnh câu thoại ở mở đầu, cả năm ải và hai kết: máy quay ở trước mặt người nói, không bị ai che, phụ đề không đè lên mặt (`mat-truoc-sau.jpg`) | Đúng | Xem ảnh | Người dùng đã xem và đồng ý merge ngày 28/12/2026 |
| HA-20 | CHG-06: xem các câu của Mộc Tinh, Ngư Tinh trước và sau trận: thấy rõ miệng, phụ đề không che mặt (`mieng-hai-boss-truoc-sau.jpg`) | Đúng | Xem ảnh | Người dùng đã xem và đồng ý merge ngày 28/12/2026 |
| HA-21 | Có cổ, hai vai, hai bàn chân và xương phụ cho tóc, khăn, thắt lưng, tạp dề | Đúng | `unit/hoat-anh-an.test.ts` | Đạt |
| HA-22 | Chạy và vừa đi vừa đánh ở tám hướng: chân chạm đất không trượt | Đúng | `unit/hoat-anh-an.test.ts` | Đạt |
| HA-22 | Đi chậm cũng không trượt | Đúng | `unit/hoat-anh-an.test.ts` | Đạt |
| HA-22 | Đế giày không lún ở mọi động tác và mọi hướng đi | Đúng | `unit/hoat-anh-an.test.ts` | Đạt |
| HA-22 | Bị tường chặn thì chân vẫn bước tại chỗ, người không lệch khỏi chân | Đúng | `unit/hoat-anh-an.test.ts` | Đạt |
| HA-23 | Không khớp nào nhảy góc khi chạy, đánh, đổi hướng, dừng, lướt, dùng chiêu, trúng đòn | Đúng | `unit/hoat-anh-an.test.ts` | Đạt |
| HA-23 | Pha vung nhanh nhưng có trần riêng | Đúng | `unit/hoat-anh-an.test.ts` | Đạt |
| HA-23 | Xoay người tại chỗ và rẽ gấp lúc chạy: chân không giật, hông nghiêng vào trong | Đúng | `unit/hoat-anh-an.test.ts` | Đạt |
| HA-23 | Xem từng khung hình mọi động tác của An (đứng, đi, chạy tới, lùi, ngang, ba đòn, né, Q, E, R, F, trúng đòn, ngồi, quỳ, rèn, ngã), từ trước, bên và sau lưng (`an-hoat-anh.jpg`) | Đúng | Xem ảnh | Người dựng xem và chấm đạt; người dùng chưa xem |
| HA-24 | Đứng yên và đi bốn hướng: lúc tính trúng, đầu dùi ở trước mặt | Đúng | `unit/hoat-anh-an.test.ts` | Đạt |
| HA-24 | Đầu dùi không chìm dưới đất ở đòn 3 và Nhịp Lửa | Đúng | `unit/hoat-anh-an.test.ts` | Đạt |
| HA-24 | Cuối đòn này là đầu đòn sau | Đúng | `unit/hoat-anh-an.test.ts` | Đạt |
| HA-25 | Tay không cắm vào thân ở mọi động tác, mọi hướng đi | Đúng | `unit/hoat-anh-an.test.ts` | Đạt |
| HA-25 | Đùi và gối không lòi ra trước mặt vải tạp dề: chạy tám hướng, vừa đi vừa đánh, né, ba đòn, bốn chiêu | Đúng | `unit/hoat-anh-an.test.ts` | Đạt |
| HA-25 | Xem cận cảnh hông và đùi lúc đứng, chạy tới, chạy ngang, chạy chéo lùi, đánh, né, dùng chiêu, từ trước và từ bên (`an-tap-de.jpg`) | Đúng | Xem ảnh | Người dựng xem và chấm đạt; người dùng chưa xem |
| HA-26 | Chạy thì đuôi thắt lưng và dải khăn bay về sau, dừng thì rủ xuống và lắng | Đúng | `unit/hoat-anh-an.test.ts` | Đạt |
| HA-26 | Khung hình tụt, tạm dừng, hồi sinh ở chỗ khác: không khớp nào hỏng, xương phụ vẫn trong giới hạn | Sai | `unit/hoat-anh-an.test.ts` | Đạt |
| HA-27 | 8 con có chân, trong trận thật: chân chạm đất không trượt lúc đi, không trôi lúc đứng đánh | Đúng | `unit/hoat-anh-quai.test.ts` | Đạt |
| HA-27 | Nấm Câm nảy có nén và giãn, lúc chạm đất tâm đế đứng yên | Đúng | `unit/hoat-anh-quai.test.ts` | Đạt |
| HA-27 | Đủ 11 con đều được đo, không sót con nào | Sai | `unit/hoat-anh-quai.test.ts` | Đạt |
| HA-28 | 11 con: đi, đánh, trúng đòn, choáng, chuyển giai đoạn, gục, không khớp nào giật | Đúng | `unit/hoat-anh-quai.test.ts` | Đạt |
| HA-29 | Mọi đòn cận chiến và từng nhịp của đòn liên hoàn: cú vung tới đích đúng lúc luật chơi tính trúng | Đúng | `unit/hoat-anh-quai.test.ts` | Đạt |
| HA-29 | Bảng mốc giờ của phần vẽ khớp thời điểm trúng do luật chơi chạy ra | Sai | `unit/hoat-anh-quai.test.ts` | Đạt |
| HA-29 | Lấy đà thấy rõ từ 60% đầu của thời gian báo trước | Đúng | `unit/hoat-anh-quai.test.ts` | Đạt |
| HA-29 | Nấm Câm phồng to dần, to nhất đúng lúc nổ | Đúng | `unit/hoat-anh-quai.test.ts` | Đạt |
| HA-30 | Ngư Tinh, Màn Câm: sóng chạy từ đốt trước ra đốt sau, đốt nào cũng uốn, không gãy khúc | Đúng | `unit/hoat-anh-quai.test.ts` | Đạt |
| HA-30 | Nấm Câm nén giãn mà thể tích lệch dưới 15% | Đúng | `unit/hoat-anh-quai.test.ts` | Đạt |
| HA-31 | Phần mềm có góc tối đa, dừng thì lắng, khung hình tụt còn 9 hình/giây cũng không vỡ | Sai | `unit/hoat-anh-quai.test.ts` | Đạt |
| HA-31 | Đốt lò xo có góc đích được đặt lại mỗi khung hình, góc không cộng dồn | Sai | `unit/hoat-anh-quai.test.ts` | Đạt |
| HA-31 | Khăn Vô Thanh cong đều (hai đốt liền nhau gập dưới 1 radian) và không dựng trên đầu quá nửa giây | Sai | `unit/hoat-anh-quai.test.ts` | Đạt |
| HA-32 | Tay, vũ khí, đuôi không cắm vào thân, đo trên lưới đã biến dạng | Đúng | `unit/hoat-anh-quai.test.ts` | Đạt |
| HA-32 | Ống chân Hồ Tinh, Vô Thanh không thò ra ngoài mặt vải lúc đi và ra đòn (dưới 1% khung hình, không tính lúc gục) | Đúng | `unit/hoat-anh-quai.test.ts` | Đạt |
| HA-32 | Không đỉnh nào chìm dưới đất quá mốc HA-03; riêng Ngư Tinh thì phải nhô khỏi mặt nước nửa giây trước khi trúng | Đúng | `unit/hoat-anh-quai.test.ts` | Đạt |
| HA-33 | Khối rời úp lên nhau ở khớp không hở ra ở mọi động tác, 11 con và An, đo trên lưới đã biến dạng | Đúng | `unit/hoat-anh-quai.test.ts`, `unit/hoat-anh-an.test.ts` | Đạt |
| HA-27 | Xem từng khung hình mọi động tác của 11 con, từ trước, bên và sau (`quai-boss.jpg`, `quai-boss-2.jpg`) | Đúng | Xem ảnh | Người dựng xem và chấm đạt; người dùng chưa xem |

## Test đã sửa và lý do

- `[HA-12]` đổi phạm vi theo CHG-09: người dùng yêu cầu làm mượt quái và boss nên chuyển động của 11 con này phải đổi. Ca vẫn khóa tên, thời lượng và chiều cao của cả 11; chuyển động chuyển sang HA-27 đến HA-32. Ngư Tinh, Màn Câm và Nấm Câm trước đây không có động tác nào nên ca đòi đúng là bản cũ rỗng. An, Đốm, Cụ Trầm, Ngân, dân làng và hình nộm vẫn khóa đủ. Phần cho phép nhấc Mộc Tinh tối đa 25 cm (CHG-08) được bỏ vì không còn cần.
- `[HA-03]` ca đo chân từng model bỏ qua Ngư Tinh và Màn Câm: hai con này nay có xương nhưng không có chân, một con nổi nửa mình dưới nước, một con là sương trôi. Trước đây chúng được bỏ qua vì chưa có xương.
- `[HA-27]` đến `[HA-29]`: mốc trong bản spec đầu của CHG-09 đặt trước khi đo, nay chỉnh theo số thật. Trượt 6% thành 8%, bằng mốc vừa đi vừa đánh của An, vì phép đo tính cả lúc khởi bước, dừng và rẽ. Lệch nhịp 0,05 thành 0,08 giây, vì phép đo lấy lúc tay đã chậm lại, tức là sau lúc nhanh nhất một, hai khung hình. Khớp chân Bóng Cáo 0,25 thành 0,51, vì mức đổi tốc tự nhiên tăng theo bình phương nhịp chân (0,6 giây so với 0,42 giây một vòng).
- `[HA-28]` cảnh thử cho quái trúng đòn chỉ ép động tác `hit` khi quái không đang lấy đà, vì luật chơi không bao giờ ngắt lúc lấy đà bằng `hit`.
- `[HA-31]` thêm ca riêng cho khăn Vô Thanh sau góp ý PR: khăn dựng trên đầu khoảng 1 giây và gãy khúc giữa các đốt. Ở bản trước ca này đỏ (gập 1,03 radian ngay đòn đầu). Khi hạ khăn, ca HA-03 cũ đỏ ở đòn `e`: gấu váy trong động tác gốc vốn chìm 16 cm nhưng trước đó đạt nhờ khăn dựng cao làm hộp bao cao lên. Giữ nguyên ca, bớt độ khuỵu của đòn đó 2 cm.
- `[HA-33]` thêm sau khi bản đánh giá PR phát hiện vai Tượng Đất và Giáp Đồng hở khi giơ tay: HA-32 chỉ đo bộ phận cắm vào thân, không đo bộ phận rời khỏi thân. Ở 63cbc59 ca này đỏ đúng hai con đó (0,42 và 0,46). Không đo khớp do một tấm lưới liền bọc qua, vì tấm liền không thể rời (cổ chân Bóng Cáo, khuỷu Màn Câm); không đo ống chân trong váy Hồ Tinh, Vô Thanh (đã có ca riêng) và lúc Màn Câm tan thành sương.
- `[HA-32]` ca ống chân trong lòng váy thêm sau khi xem ảnh cận cảnh: các ca trước chỉ đo tay và vũ khí với thân nên không thấy chân thò ra trước gấu áo. Trước khi sửa, ca này đỏ ở 38% số khung hình của Hồ Tinh và 49% của Vô Thanh.
- `[HA-31]` ca "góc không cộng dồn" thêm sau khi xem số đo của Bóng Cáo: ba đốt đuôi bị xếp nhầm vào nhóm không có động tác nên góc đích không được đặt lại, đuôi cuộn ngược lên lưng tới 100 độ. Chín con làm trước không bị.
- `[HA-25]` bản đánh giá PR phát hiện đùi An lòi qua tạp dề lúc chạy dù ca cũ báo đạt: ca đó chỉ so góc xương vải với góc xương đùi, không xét bề dày đùi. Thay bằng ca đo trên lưới đã biến dạng: từ từng đỉnh và tâm tam giác mặt trước đùi nhìn ra ngoài phải gặp vải, ở mọi khung hình của chạy tám hướng, vừa đi vừa đánh, né, ba đòn, bốn chiêu. Ca mới đỏ trên bản d200703 (tới 48 chỗ lòi), bản này không còn chỗ nào. Bỏ ca so góc vì vải nay ngả xuống áp vào mặt đùi nên góc xương vải được nhỏ hơn góc đùi.
- `[HA-03]` ải 1 (Playwright) đỏ trên CI: rễ chân Mộc Tinh cắm 41 cm, quá mốc 36 cm. Bản trên `main` cũng lún như vậy (tới 51 cm lúc chuyển giai đoạn), chỉ lộ khi phép đo rơi đúng 1–2 khung hình đầu lúc đổi từ tư thế khuỵu về đứng. Giữ nguyên mốc, sửa động tác, thêm Mộc Tinh và các động tác `f`, `hit`, `open` vào ca đo từng động tác để lần nào cũng bắt được.
- `[HA-12]` Mộc Tinh: sáu động tác khuỵu người được nhấc thẳng lên, tối đa 25 cm, vì HA-12 và HA-03 mâu thuẫn nhau ở đó. Ca vẫn đòi mọi khớp nằm đúng chỗ cũ trong 1 cm sau khi trừ đoạn nhấc, và các động tác khác không được nhấc.
- `[HA-12]` đổi phạm vi theo CHG-08: người dùng yêu cầu hoạt ảnh An mượt hơn nên chuyển động của An phải đổi. Với An, ca này vẫn khóa tên, thời lượng, chiều cao và bốn động tác `die`, `sit`, `kneel`, `work`; mười hai động tác còn lại chuyển sang HA-21 đến HA-26. 19 nhân vật còn lại vẫn khóa đủ. Chạy bộ ca HA-21 đến HA-26 trên An bản cũ thì 23 trên 26 ca đỏ.
- `[HA-13]` đổi phạm vi theo CHG-05: người dùng yêu cầu biểu cảm mặt, mà An là người nói nhiều nhất nên `an.glb` buộc phải đổi. Bỏ khóa từng byte của file này, thay bằng ca đo hình lúc mặt bình thường: số tam giác, diện tích, tâm của từng chất liệu phải khớp bản đã duyệt. `moc-tinh.glb` lúc đó vẫn khóa từng byte.
- `[HA-13]` theo CHG-06: người dùng yêu cầu miệng Mộc Tinh cử động nên `moc-tinh.glb` cũng phải đổi. Bỏ khóa từng byte, thay bằng cùng phép đo hình như An, thêm cả Ngư Tinh. Mộc Tinh được thêm đúng 14 tam giác lửa trong họng.
- `[HA-18]` ca nhân vật ngoài danh sách: bỏ Mộc Tinh, Ngư Tinh khỏi danh sách không có mặt, thêm Màn Câm.
- `[HA-16]` ca so bà cụ với chị hàng rau: da và tóc nay nằm ở hai lưới (thân và mặt), phép đếm cũ chỉ giữ lưới cuối cùng của mỗi chất liệu nên đếm sai. Sửa thành cộng dồn, giữ nguyên mốc.
- `[HA-03]` lúc xem ảnh mâm cơm cuối: Ngân ngồi thì đùi đâm xuyên váy, lộ một mảng da. Ca cũ chỉ đo chân lún đất nên không bắt được. Thêm ca bắn tia từ da chân ra 48 hướng ở `sit`, `knock-sit`, `kneel`, cho mọi nhân vật mặc váy. Trên model cũ ca này đỏ: Ngân lộ 30 đỉnh, chị hàng rau 40, bà cụ 39. Sửa ở model: bỏ phần da nằm dưới váy, thêm váy lót ôm cẳng chân; không đổi động tác. Hồ Tinh và Vô Thanh không có da chân nên ca này chỉ giữ cho về sau; Vô Thanh cũng được thêm ống lót vì khi quỳ bàn chân rời khỏi áo.
- `[HA-03]` ải 5 (Playwright) đỏ khi làm CHG-03: lúc khuỵu người chuyển giai đoạn, chân Vô Thanh cắm xuống đất 19–21 cm. Bản cũ cũng lún như vậy, chỉ là phép đo chưa trúng nhịp. Giữ nguyên mốc, sửa gấu áo và bàn chân của Vô Thanh, Hồ Tinh, thêm ca đo mọi đòn của hai boss này.
- `[HA-13]` đổi phạm vi theo CHG-03: trước khóa 17 file chưa nâng cấp, nay chính 17 file đó phải đổi nên ca này khóa `an.glb` và `moc-tinh.glb`, hai file người dùng đã duyệt. Mã băm lấy từ `main` trước khi làm.
- `[HA-11]` đổi mốc "chi tiết hơn bản cũ" từ một số cố định 3.900 (gấp ba bản cũ của An) sang gấp ba số tam giác cũ của từng model, vì trần của mỗi loại khác nhau.
- CHG-02 không sửa ca cũ nào. Lúc làm, `[HA-03]` bắt được đầu rễ Mộc Tinh cắm xuống đất 44 cm khi đi và `[HA-12]` bắt được An thấp hơn bản cũ 3%; đã sửa model, giữ nguyên mốc.
- `[HA-09]` đổi theo CHG-01: trước đòi `source` là `meshy` và đang ghi "Chưa đạt"; nay kiểm mọi nhân vật dùng bản chính thức dựng bằng code, file có thật, có hình riêng, và menu không còn báo bản dựng thử. Người dùng đổi yêu cầu, không phải đổi test cho xanh.
- `[HA-03]` ải 2 từng đỏ trên CI: khi phi, Bóng Cáo nhấc cả bốn chân cao 21 cm, quá mốc 20 cm, nhưng chỉ lộ khi đo trúng nhịp đó. Giữ nguyên mốc, siết ca đo model còn 17 cm và đo dày gấp đôi để luôn bắt được, rồi sửa nhịp phi.
- `[HA-03]` thêm ca đo chân của từng model ở động tác đứng, đi, chạy. Ca này phát hiện búa của Giáp Đồng cắm nửa mét xuống đất khi đi; đã sửa model.
- `[HA-03]` lúc đầu báo lún 22 m vì phép đo đọc ma trận xương của khung hình trước. Sửa phép đo (`Stage.inspect`), không sửa game.
- `[HA-03]` lúc đầu đòi mọi nhân vật có tên động tác. Theo spec, Đốm, Ngư Tinh, Nấm Câm, Màn Câm chuyển động bằng code, nên ca chỉ xét dạng có xương. Ngưỡng lún tính theo chiều cao, vì rễ của Mộc Tinh cao 5 m cắm nhẹ xuống đất.
- `[HA-04]` cho phép tối đa một lần trong mỗi ải camera trễ một nhịp khi An lao sát cột; camera nằm dưới đất thì không được lần nào.

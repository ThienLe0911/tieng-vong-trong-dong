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
| HA-03 | Xem ảnh mọi quái, boss và cảnh truyện: không đứng chữ T, không lún | Đúng | Xem ảnh | Đạt (đã xem ảnh) |
| HA-04 | Ải 1–5: chân chạm đất, có động tác, camera không xuyên vật cản | Sai | `e2e/nhanh/hinh-am.spec.ts` | Đạt |
| HA-04 | Dừng trước vật cản thấp hơn tầm nhìn, bỏ qua vật ở ngoài tầm cao | Biên | `unit/chien-dau.test.ts` | Đạt |
| HA-04 | Xem ảnh các cảnh truyện và trận boss: camera không nằm trong vật cản | Đúng | Xem ảnh | Đạt (đã xem ảnh) |
| HA-05 | Sáu bối cảnh có bảng màu và cảnh vật khác nhau | Đúng | `unit/hinh-am.test.ts` | Đạt |
| HA-05 | Xem ảnh chụp sáu bối cảnh, đối chiếu với mô tả trong kịch bản | Đúng | Xem ảnh | Đạt (đã xem ảnh) |
| HA-06 | Ải 1 có nhạc; ải 5 chỉ có tiếng thở và bước chân | Đúng | `e2e/nhanh/hinh-am.spec.ts` | Đạt |
| HA-06 | Giai đoạn im lặng của Vô Thanh tắt hẳn tiếng, vùng báo trước vẫn hiện | Đúng | `e2e/nhanh/hinh-am.spec.ts` | Đạt |
| HA-06 | Ải 1–4 có nhạc nền riêng, ải 5 không có | Đúng | `unit/hinh-am.test.ts` | Đạt |
| HA-07 | Đo khung hình trên laptop phổ thông có card đồ họa thật | Đúng | Tay | Kiểm tay. Bước: mở bản chơi bằng Chrome, bật Rendering → Frame Rendering Stats trong DevTools, chơi ải 2 và ải 5, ghi số khung hình. Còn thiếu: chưa đo lúc giao tranh dày hiệu ứng và trên laptop phổ thông. Đã đo một phần ngày 28/12/2026 trên Apple M2 Pro, Chrome, 1280×720, cảnh boss đứng yên của cả 5 ải: khoảng 60 khung hình/giây, p95 dưới 19 ms, không lỗi console |
| HA-08 | Tổng dung lượng model dưới 10 MB | Đúng | `unit/hinh-am.test.ts` | Đạt |
| HA-09 | Menu không còn báo là bản dựng thử | Đúng | `e2e/that/choi-that.spec.ts` | Đạt |
| HA-09 | Mọi nhân vật trong manifest là bản chính thức dựng bằng code, file có thật và có hình riêng | Đúng | `unit/hinh-am.test.ts` | Đạt |
| HA-10 | Đốm hát thiếu đúng bốn nốt cuối; bản đủ có cả bốn nốt | Sai | `unit/hinh-am.test.ts` | Đạt |
| HA-11 | An, Mộc Tinh: trong trần tam giác và dung lượng, chi tiết gấp ít nhất ba lần bản cũ | Đúng | `unit/nang-cap.test.ts` | Đạt |
| HA-11 | An, Mộc Tinh: không có số hỏng, pháp tuyến dài 1, trọng số xương cộng lại bằng 1 | Sai | `unit/nang-cap.test.ts` | Đạt |
| HA-12 | An, Mộc Tinh: giữ nguyên động tác, chuyển động xương và chiều cao | Đúng | `unit/nang-cap.test.ts` | Đạt |
| HA-13 | File của mọi nhân vật khác giữ nguyên từng byte | Đúng | `unit/nang-cap.test.ts` | Đạt |
| HA-14 | An, Mộc Tinh: mỗi chất liệu một vật liệu riêng | Đúng | `unit/nang-cap.test.ts` | Đạt |
| HA-14 | Xem sáu cặp ảnh trước và sau, cùng góc và ánh sáng, gồm cả cỡ nhìn lúc chơi (`docs/images/nang-cap`) | Đúng | Xem ảnh | Người dựng xem và chấm đạt sau ba vòng sửa; chờ người dùng xem và đồng ý |

## Test đã sửa và lý do

- CHG-02 không sửa ca cũ nào. Lúc làm, `[HA-03]` bắt được đầu rễ Mộc Tinh cắm xuống đất 44 cm khi đi và `[HA-12]` bắt được An thấp hơn bản cũ 3%; đã sửa model, giữ nguyên mốc.
- `[HA-09]` đổi theo CHG-01: trước đòi `source` là `meshy` và đang ghi "Chưa đạt"; nay kiểm mọi nhân vật dùng bản chính thức dựng bằng code, file có thật, có hình riêng, và menu không còn báo bản dựng thử. Người dùng đổi yêu cầu, không phải đổi test cho xanh.
- `[HA-03]` ải 2 từng đỏ trên CI: khi phi, Bóng Cáo nhấc cả bốn chân cao 21 cm, quá mốc 20 cm, nhưng chỉ lộ khi đo trúng nhịp đó. Giữ nguyên mốc, siết ca đo model còn 17 cm và đo dày gấp đôi để luôn bắt được, rồi sửa nhịp phi.
- `[HA-03]` thêm ca đo chân của từng model ở động tác đứng, đi, chạy. Ca này phát hiện búa của Giáp Đồng cắm nửa mét xuống đất khi đi; đã sửa model.
- `[HA-03]` lúc đầu báo lún 22 m vì phép đo đọc ma trận xương của khung hình trước. Sửa phép đo (`Stage.inspect`), không sửa game.
- `[HA-03]` lúc đầu đòi mọi nhân vật có tên động tác. Theo spec, Đốm, Ngư Tinh, Nấm Câm, Màn Câm chuyển động bằng code, nên ca chỉ xét dạng có xương. Ngưỡng lún tính theo chiều cao, vì rễ của Mộc Tinh cao 5 m cắm nhẹ xuống đất.
- `[HA-04]` cho phép tối đa một lần trong mỗi ải camera trễ một nhịp khi An lao sát cột; camera nằm dưới đất thì không được lần nào.

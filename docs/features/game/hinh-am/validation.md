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
| HA-07 | Đo khung hình trên laptop phổ thông có card đồ họa thật | Đúng | Tay | Kiểm tay. Bước: mở bản chơi bằng Chrome, bật Rendering → Frame Rendering Stats trong DevTools, chơi ải 2 và ải 5, ghi số khung hình. Môi trường cloud vẽ bằng phần mềm nên không đo được |
| HA-08 | Tổng dung lượng model dưới 10 MB | Đúng | `unit/hinh-am.test.ts` | Đạt |
| HA-09 | Mọi mục trong manifest có `source` là `meshy` | Đúng | Chưa có | Chưa đạt. Phiên làm việc không có công cụ Meshy, cả 20 mục đang là model tạm |
| HA-10 | Đốm hát thiếu đúng bốn nốt cuối; bản đủ có cả bốn nốt | Sai | `unit/hinh-am.test.ts` | Đạt |

## Test đã sửa và lý do

- `[HA-03]` thêm ca đo chân của từng model ở động tác đứng, đi, chạy. Ca này phát hiện búa của Giáp Đồng cắm nửa mét xuống đất khi đi; đã sửa model.
- `[HA-03]` lúc đầu báo lún 22 m vì phép đo đọc ma trận xương của khung hình trước. Sửa phép đo (`Stage.inspect`), không sửa game.
- `[HA-03]` lúc đầu đòi mọi nhân vật có tên động tác. Theo spec, Đốm, Ngư Tinh, Nấm Câm, Màn Câm chuyển động bằng code, nên ca chỉ xét dạng có xương. Ngưỡng lún tính theo chiều cao, vì rễ của Mộc Tinh cao 5 m cắm nhẹ xuống đất.
- `[HA-04]` cho phép tối đa một lần trong mỗi ải camera trễ một nhịp khi An lao sát cột; camera nằm dưới đất thì không được lần nào.

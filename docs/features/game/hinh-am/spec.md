# Lát 6: Hình ảnh và âm thanh

## Goal
Mỗi ải có màu, ánh sáng, cảnh vật và âm thanh riêng, để sự im lặng của Màn Câm được cảm thấy chứ không chỉ kể.

## Business Context
Âm thanh là chủ đề của truyện: hạ quái trả lại tiếng, Vô Thanh lấy tiếng đi, Kết 2 trả lại nhạc.

## User Stories
- Là người chơi, tôi muốn nhận ra ngay mình đang ở ải nào.
- Là người chơi, tôi muốn nghe được đòn sắp tới.

## Functional Requirements
- Low-poly cách điệu, khối rõ. Màu theo ải: xanh rêu, xanh lửa ma, xám bão, đỏ đồng, trắng sương.
- Hoa văn trống Đông Sơn dùng cho giao diện và hiệu ứng chiêu.
- Nhân vật nạp từ GLB qua `public/models/manifest.json`. Dạng người có animation theo kịch bản mục 6; Đốm, Nấm Câm, Ngư Tinh, Màn Câm chuyển động bằng code.
- Trống, chiêng, môi trường, nhạc nền tổng hợp bằng Web Audio, không có file âm thanh.
- Bài hát của Đốm thiếu đúng bốn nốt; Kết 2 bài hát đủ nốt.
- Ải 5 không nhạc nền, chỉ có bước chân và hơi thở của An.

## Business Rules
- Model tạm dựng bằng code chỉ để làm game khi chưa có Meshy. Còn model tạm thì chưa gọi là hoàn thành.
- Model từ Meshy phải ghi prompt, task id và credit vào `docs/assets.md`.
- Một model lỗi không làm hỏng game: nhân vật đó dùng khối thay thế và ghi cảnh báo.

## Permissions
Không áp dụng.

## Integrations
Meshy qua MCP, chỉ lúc làm model, trần 1.000 credit.

## Non Functional Requirements
- 60 khung hình/giây trên laptop phổ thông; tự hạ độ phân giải khi máy yếu.
- Tổng model dưới 10 MB.

## Acceptance Criteria
- HA-01. Mọi nhân vật trong luật chơi đều có mục trong manifest và file GLB hợp lệ; đổi file trong manifest không cần sửa luật chơi.
- HA-02. Thiếu một file model thì game vẫn chạy với khối thay thế.
- HA-03. Nhân vật đứng trên mặt đất, không lún, không đứng chữ T.
- HA-04. Camera không xuyên vật cản và không chui xuống đất.
- HA-05. Sáu bối cảnh có màu và cảnh vật khác nhau, đúng mô tả.
- HA-06. Âm thanh tổng hợp bằng code; ải 5 không có nhạc nền; giai đoạn im lặng của Vô Thanh tắt hẳn tiếng.
- HA-07. 60 khung hình/giây trên laptop phổ thông.
- HA-08. Tổng model dưới 10 MB và tải lần đầu dưới 15 MB.
- HA-09. Toàn bộ nhân vật dùng model Meshy.
- HA-10. Bài hát của Đốm thiếu bốn nốt; Kết 2 đủ nốt.

## Out Of Scope
Bóng đổ động nhiều nguồn sáng, hậu kỳ nặng, file nhạc thu âm.

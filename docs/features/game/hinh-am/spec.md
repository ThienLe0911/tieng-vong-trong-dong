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
- Bộ nhân vật chính thức dựng bằng code trong `scripts/build-models.ts`, không tốn phí và không dùng model của bên thứ ba (CHG-01).
- Mỗi mục trong manifest ghi `source` là nguồn gốc của file. Đổi nguồn thì phải ghi vào `docs/assets.md`.
- Một model lỗi không làm hỏng game: nhân vật đó dùng khối thay thế và ghi cảnh báo.

## Permissions
Không áp dụng.

## Integrations
Không có. Model, hình và tiếng đều do code trong repo tạo ra (CHG-01).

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
- HA-09. Mọi nhân vật trong manifest dùng bản chính thức dựng bằng code: file có thật, hợp lệ, có hình, không trùng khối thay thế; menu không còn báo là bản dựng thử (CHG-01).
- HA-10. Bài hát của Đốm thiếu bốn nốt; Kết 2 đủ nốt.

## Out Of Scope
Bóng đổ động nhiều nguồn sáng, hậu kỳ nặng, file nhạc thu âm, model tạo bằng dịch vụ trả phí.

## Change Log

### CHG-01 (28/12/2026): bỏ Meshy, bộ model dựng bằng code là bản chính thức
- **Trước:** HA-09 đòi toàn bộ nhân vật dùng model Meshy; model dựng bằng code chỉ là bản tạm.
- **Sau:** bộ model dựng bằng code là bản chính thức. HA-09 kiểm tính hợp lệ của bộ này.
- **Lý do:** người dùng quyết định không tốn phí ("không tốn phí nhé. nếu không miễn phí thì bỏ qua"). Gói Meshy miễn phí có 100 credit nhưng không cho tải model về, nên không dùng được.
- **Ảnh hưởng:** Business Rules, Integrations, HA-09, `source` trong manifest, dòng ghi chú ở menu, [ADR 005](../../../architecture/decisions/005-model-dung-bang-code.md). Luật chơi không đổi.

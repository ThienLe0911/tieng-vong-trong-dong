# Game "Tiếng Vọng Trống Đồng" (spec mẹ)

- Trạng thái: đã được ủy quyền triển khai (28/12/2026)
- Nguồn: [kịch bản](../../vision/kich-ban.md)

## Goal
Một game hành động 3D chơi được trên trình duyệt từ mở đầu đến cả hai kết, đúng cốt truyện đã duyệt.

## Business Context
Game chơi đơn, miễn phí, source công khai, phát hành trên GitHub Pages. Người chơi mở link là chơi, không cài đặt, không tài khoản.

## User Stories
- Là người chơi, tôi muốn điều khiển An đánh quái, học chiêu mới và hạ boss qua từng ải.
- Là người chơi, tôi muốn tìm đủ bốn Tiếng Vọng để biết tên người bị lãng quên và mở kết thật.
- Là người chơi, tôi muốn nghỉ giữa chừng rồi quay lại chơi tiếp.

## Functional Requirements
Luồng tổng: Menu → Mở đầu → Ải 1 → Ải 2 → Ải 3 → Ải 4 → Ải 5 → Vô Thanh còn 10% máu → rẽ nhánh → Kết 1 hoặc Kết 2 → Menu.

| Thứ tự | Lát | Người chơi làm được gì |
|---|---|---|
| 1 | [chien-dau](chien-dau/spec.md) | Điều khiển An, đánh, né, dùng 4 chiêu |
| 2 | [tham-hiem-ai](tham-hiem-ai/spec.md) | Đi qua ải, hạ quái, tìm Tiếng Vọng, lưu, hồi sinh |
| 3 | [dau-boss](dau-boss/spec.md) | Đọc đòn và hạ 6 boss |
| 4 | [cot-truyen](cot-truyen/spec.md) | Xem truyện, học hướng dẫn, Gọi tên, đến hai kết |
| 5 | [menu-luu](menu-luu/spec.md) | Vào game, tạm dừng, chỉnh âm, lưu, chơi lại ải |
| 6 | [hinh-am](hinh-am/spec.md) | Nhìn và nghe thế giới của từng ải |

## Business Rules
- QT-01. Thứ tự mở khóa: Q từ đầu, E sau ải 1, R sau ải 2, F sau ải 3, Dùi của thầy sau ải 4.
- QT-02. Chỉ số Tiếng Vọng quyết định kết: đủ 4 thì Kết 2, thiếu thì Kết 1.
- QT-03. Đã mở khóa thì không bao giờ mất, kể cả khi thua hay chơi lại ải.
- QT-04. Quái và boss không bị giết. Hạ chúng là trả lại tiếng.
- QT-05. Lời thoại giữ nguyên văn kịch bản.

## Permissions
Không có tài khoản và phân quyền. Game không gửi dữ liệu nào ra ngoài.

## Integrations
Không gọi dịch vụ nào, cả lúc chơi lẫn lúc làm model ([CHG-01](hinh-am/spec.md#change-log)).

## Non Functional Requirements
- Mục tiêu 60 khung hình/giây trên laptop phổ thông (kiểm tay).
- Lượng tải về lần đầu dưới 15 MB.
- Chạy trên Chrome, Edge, Firefox, Safari bản mới có WebGL 2. Tự động kiểm trên Chromium, còn lại kiểm tay.
- Thời lượng một lượt chơi 35–45 phút (kiểm tay).

## Acceptance Criteria
- GM-01. Chơi được từ mở đầu đến Kết 1 khi thiếu Tiếng Vọng.
- GM-02. Chơi được từ mở đầu đến Kết 2 khi đủ 4 Tiếng Vọng.
- GM-03. Không có lỗi console trong suốt lượt chơi.
- GM-04. Lượt chơi của người mới kéo dài 35–45 phút.
- GM-05. Bản phát hành chạy đúng dưới đường dẫn con `/tieng-vong-trong-dong/`.

## Out Of Scope
Chơi trên điện thoại, chơi mạng, lồng tiếng, cửa hàng vật phẩm, nhiều nhân vật để chọn.

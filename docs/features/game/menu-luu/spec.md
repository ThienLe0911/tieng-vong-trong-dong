# Lát 5: Menu, HUD và lưu tiến trình

## Goal
Người chơi vào game, dừng, chỉnh, thoát và quay lại mà không mất gì.

## Business Context
Một lượt chơi dài 35–45 phút nên nhiều người sẽ nghỉ giữa chừng.

## User Stories
- Là người chơi, tôi muốn tải lại trang rồi chơi tiếp từ điểm lưu.
- Là người chơi, tôi muốn chọn lại ải cũ để tìm Tiếng Vọng còn thiếu.

## Functional Requirements
- Menu chính: Chơi tiếp (khi có tiến trình), Chơi mới, Chọn ải, Hướng dẫn, Cài đặt.
- Tạm dừng bằng Esc hoặc khi rời cửa sổ: Tiếp tục, Về điểm lưu, Hướng dẫn, Cài đặt, Về menu.
- Cài đặt: âm lượng chung, nhạc, hiệu ứng, độ nhạy chuột, rung màn hình.
- HUD: máu, 4 chiêu và né kèm hồi chiêu, chiêu khóa, chữ Tiếng Vọng đã có, máu boss kèm vạch giai đoạn, mục tiêu hiện tại.
- Phụ đề có tên người nói.

## Business Rules
- Tiến trình lưu trong `localStorage` của trình duyệt, tự lưu khi qua điểm lưu, nhặt Tiếng Vọng, xong ải, xong kết và đổi cài đặt.
- Dữ liệu lưu hỏng hoặc khác phiên bản thì bắt đầu mới, game vẫn chạy. Trình duyệt chặn lưu thì vẫn chơi được.
- Chơi mới khi đang có tiến trình thì phải xác nhận. Cài đặt không bị xóa.
- Chỉ chọn được ải đã mở.

## Permissions
Không áp dụng.

## Integrations
Không có.

## Non Functional Requirements
- Font có đủ dấu tiếng Việt và đi kèm bản build, không tải từ bên thứ ba.
- Chữ không tràn ở 1280×720 trở lên.
- Menu dùng được bằng bàn phím.

## Acceptance Criteria
- ML-01. Menu chính hiện đúng mục theo tiến trình; Chơi mới vào mở đầu.
- ML-02. Tạm dừng thì luật chơi đứng yên; tiếp tục thì chạy lại.
- ML-03. Đổi âm lượng có tác dụng ngay và còn nguyên sau khi tải lại trang.
- ML-04. HUD hiện đúng máu, hồi chiêu, chiêu khóa, máu boss.
- ML-05. Phụ đề hiện tên người nói và câu nói, không tràn khung.
- ML-06. Tải lại trang rồi Chơi tiếp thì về đúng điểm lưu với đủ chiêu và Tiếng Vọng.
- ML-07. Dữ liệu lưu hỏng thì game vẫn mở và bắt đầu mới.
- ML-08. Chọn ải chỉ mở ải đã tới; chơi lại ải không làm mất tiến trình.
- ML-09. Chế độ kiểm thử không có trong bản phát hành.
- ML-10. Chơi mới khi có tiến trình thì hỏi xác nhận.
- ML-11. Chữ hiển thị bằng font đi kèm, đủ dấu tiếng Việt.

## Out Of Scope
Lưu đám mây, nhiều ô lưu, đổi phím.

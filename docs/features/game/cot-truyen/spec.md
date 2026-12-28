# Lát 4: Cốt truyện, hướng dẫn và hai kết

## Goal
Người chơi hiểu câu chuyện của An, cụ Trầm và Ngân qua cảnh trong game, và tự tay Gọi tên ở kết thật.

## Business Context
Câu hỏi của truyện chỉ có sức nặng khi người chơi tự thấy manh mối. Lời thoại đã được duyệt nguyên văn.

## User Stories
- Là người chơi mới, tôi muốn học phím ngay trong truyện.
- Là người chơi, tôi muốn đọc thoại theo tốc độ của mình, hoặc bỏ qua khi chơi lại.

## Functional Requirements
- Mở đầu: cảnh lò đúc → hướng dẫn (di chuyển, ba hình nộm rơm, né, Nhịp Lửa) → đêm trống vỡ → gặp Đốm.
- Mỗi ải: cảnh mở, thoại giữa ải nếu có, thoại trước boss, thoại sau boss.
- Tiếng Vọng: cảnh ký ức ngắn, câu nói và chữ cái.
- Lời dẫn cảnh quan trọng hiện dạng chữ nghiêng, lấy nguyên văn từ kịch bản, có thể lược bớt câu chỉ dẫn diễn xuất.
- Lời Vô Thanh hiện bằng chữ giữa không trung, không nằm trong ô phụ đề.
- Kết 1 và Kết 2 theo kịch bản. Kết 2 yêu cầu giữ F để Gọi tên.

## Business Rules
- Bấm Enter, Space hoặc chuột trái để sang câu kế. Giữ Enter để bỏ qua cả cảnh. Câu thoại tự chuyển sau một lúc.
- Không bỏ qua được bước Gọi tên. Thả F giữa chừng thì phải giữ lại từ đầu.
- Màn hình Kết 1 hiện số Tiếng Vọng còn thiếu và cho chơi lại ải.

## Permissions
Không áp dụng.

## Integrations
Không có.

## Non Functional Requirements
- Phụ đề đọc được trên mọi nền cảnh.

## Acceptance Criteria
- CT-01. Mọi câu thoại trong kịch bản đều có trong game, đúng nguyên văn, đúng người nói, đúng thứ tự.
- CT-02. Hướng dẫn chỉ qua bước khi người chơi làm đúng: di chuyển, hạ ba hình nộm, né, dùng Nhịp Lửa.
- CT-03. Sang câu bằng phím, tự chuyển theo thời gian, và bỏ qua cả cảnh khi giữ Enter mà trạng thái sau cảnh vẫn đúng.
- CT-04. Thiếu Tiếng Vọng thì tới Kết 1; màn hình kết hiện đúng số còn thiếu và cho chơi lại ải.
- CT-05. Đủ Tiếng Vọng thì giữ F đủ lâu mới gọi được tên Ngân; thả sớm thì chưa gọi.
- CT-06. Sau Kết 1, tìm đủ Tiếng Vọng rồi đánh lại ải 5 thì tới Kết 2.
- CT-07. Lời Vô Thanh hiện giữa không trung.

## Out Of Scope
Lồng tiếng, chọn câu trả lời, dịch sang ngôn ngữ khác.

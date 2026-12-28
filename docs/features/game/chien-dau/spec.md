# Lát 1: Điều khiển An và chiến đấu

## Goal
Người chơi điều khiển An chạy, đánh, né và dùng 4 chiêu, cảm nhận rõ từng đòn.

## Business Context
Đây là hành động lặp lại nhiều nhất của game. Mọi lát khác dựa vào nó.

## User Stories
- Là người chơi, tôi muốn đánh liên hoàn và né đúng lúc để không mất máu.
- Là người chơi, tôi muốn biết chiêu nào sẵn sàng, chiêu nào đang hồi hay còn khóa.

## Functional Requirements
| Phím | Hành động | Chi tiết |
|---|---|---|
| WASD, chuột | Di chuyển theo hướng nhìn, xoay camera | Chạy, tự quay mặt theo hướng đi |
| Chuột trái | Đánh thường | Chuỗi 3 đòn; đòn 3 mạnh hơn và hất lùi; tự hướng nhẹ vào mục tiêu gần |
| Space | Né | Lướt theo hướng đang đi, bất tử trong lúc lướt, hồi 1,5 giây |
| Q | Nhịp Lửa | Lao tới bổ dùi, gây cháy theo thời gian, hồi 5 giây |
| E | Sóng Trống | Đẩy lùi và làm choáng quái xung quanh, hồi 9 giây |
| R | Vòng Đồng | Chặn mọi sát thương 3 giây, phản đạn, hồi 14 giây |
| F | Chim Lạc Giáng | Đốm bổ xuống một vùng trước mặt hoặc quanh mục tiêu, hồi 35 giây |

## Business Rules
- Chiêu còn khóa hoặc đang hồi thì bấm không có tác dụng và không mất gì.
- Né cắt ngang được đòn đánh thường. Đang trúng đòn hoặc đã gục thì không ra chiêu được.
- Trúng đòn xong có một khoảng bất tử ngắn để không bị trúng dồn.
- Dùi của thầy tăng sát thương 25% và giảm 20% mọi thời gian hồi, gồm cả né.
- Mọi con số nằm trong `src/core/data/balance.ts`.

## Permissions
Không áp dụng.

## Integrations
Không có.

## Non Functional Requirements
- Bấm phím đến khi trạng thái đổi: trong một bước mô phỏng (1/60 giây).
- Kết quả giống nhau với cùng hạt giống và cùng chuỗi phím.

## Acceptance Criteria
- CD-01. An di chuyển theo hướng bấm, không ra khỏi vùng đi được và không xuyên vật cản.
- CD-02. Ba lần đánh liên tiếp ra đủ 3 đòn, đòn 3 hất lùi; ngừng quá lâu thì về đòn 1.
- CD-03. Né làm An bất tử trong lúc lướt; đang hồi 1,5 giây thì bấm né không có tác dụng.
- CD-04. Nhịp Lửa lao tới, gây sát thương và cháy, hồi 5 giây.
- CD-05. Sóng Trống khóa trước khi xong ải 1; sau đó đẩy lùi quái quanh An, hồi 9 giây.
- CD-06. Vòng Đồng khóa trước khi xong ải 2; sau đó chặn sát thương 3 giây và phản đạn, hồi 14 giây.
- CD-07. Chim Lạc Giáng khóa trước khi xong ải 3; sau đó gây sát thương một vùng, hồi 35 giây.
- CD-08. Có Dùi của thầy thì sát thương tăng và mọi thời gian hồi giảm đúng 20%.
- CD-09. Máu không xuống dưới 0; hết máu thì An gục và không nhận lệnh.
- CD-10. Sau khi trúng đòn, An không nhận thêm sát thương trong khoảng bất tử ngắn.

## Out Of Scope
Khóa mục tiêu bằng phím, tay cầm, đổi phím.

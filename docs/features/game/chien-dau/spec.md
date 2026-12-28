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
| Chuột trái | Đánh thường | Chuỗi 3 đòn; đòn 3 mạnh hơn và hất lùi; tự hướng nhẹ vào mục tiêu gần; giữ phím di chuyển thì vừa đi vừa đánh |
| Space | Né | Lướt theo hướng đang đi, bất tử trong lúc lướt, hồi 1,5 giây |
| Q | Nhịp Lửa | Lao tới bổ dùi, gây cháy theo thời gian, hồi 5 giây |
| E | Sóng Trống | Đẩy lùi và làm choáng quái xung quanh, hồi 9 giây |
| R | Vòng Đồng | Chặn mọi sát thương 3 giây, phản đạn, hồi 14 giây |
| F | Chim Lạc Giáng | Đốm bổ xuống một vùng trước mặt hoặc quanh mục tiêu, hồi 35 giây |

## Business Rules
- Chiêu còn khóa hoặc đang hồi thì bấm không có tác dụng và không mất gì.
- Đang đánh thường mà giữ phím di chuyển thì An đi theo hướng bấm với tốc độ giảm theo từng đòn, mặt và đòn vẫn hướng vào mục tiêu. Hướng bấm thắng cú lao: cú lao chỉ còn góp phần cùng chiều với hướng bấm.
- Đòn đã chạm, người chơi di chuyển mà không đánh tiếp thì phần thu đòn bị cắt, An chạy đủ tốc độ ngay. Chuỗi đòn vẫn giữ. Lần ra đòn kế vẫn phải chờ hết thời lượng đòn trước, nên cắt thu đòn không làm đánh nhanh hơn.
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
- CD-11. Giữ phím di chuyển lúc đánh thường thì An đi theo hướng bấm, chậm hơn lúc chạy, chậm nhất ở đòn 3; không bị cú lao kéo ngược. Không bấm thì giữ cú lao như cũ (CHG-07).
- CD-12. Vừa lùi, vừa đi ngang, vừa vòng quanh mục tiêu thì mặt vẫn hướng vào mục tiêu và đòn vẫn trúng (CHG-07).
- CD-13. Đòn đã chạm mà người chơi chỉ di chuyển thì An chạy đủ tốc độ ngay, chuỗi đòn được giữ. Đòn chưa chạm thì không bị hủy (CHG-07).
- CD-14. Khoảng cách giữa hai lần ra đòn không ngắn hơn thời lượng đòn trước, kể cả khi chạy cắt phần thu đòn rồi bấm đánh liên tục (CHG-07).
- CD-15. Giữ chuột vừa chạy thì các đòn ra đều như lúc đứng yên, giữa hai đòn không khựng và không lẫn động tác chạy cả người (CHG-07).
- CD-16. Trên màn hình, vừa đi vừa đánh thì hông và chân phát động tác chạy theo hướng đi so với hướng mặt, từ cột sống trở lên phát động tác đánh, chuyển qua lại có trộn dần. Đánh đứng yên thì thân trên theo đúng động tác đánh, bàn chân bám đất (CHG-07, CHG-08).

## Out Of Scope
Khóa mục tiêu bằng phím, tay cầm, đổi phím.

## Change Log

### CHG-07 (28/12/2026): vừa di chuyển vừa đánh
- **Trước:** ra đòn thì phím di chuyển bị bỏ qua 0,36 / 0,38 / 0,62 giây mỗi đòn; muốn rời chỗ phải né hoặc chờ hết đòn.
- **Sau:** đi được trong lúc đánh, mặt vẫn hướng vào mục tiêu; đánh xong chạy đi được ngay.
- **Lý do:** người dùng chơi thử và góp ý: "điều khiển đang không ngắt đánh nếu tôi nhấn di chuyển. có thể làm mượt hơn bằng cách cho vừa di chuyển vừa đánh thì trải nghiệm đánh quái sẽ rất tốt".
- **Tiêu chí:** thêm CD-11 đến CD-16. Không sửa tiêu chí cũ.
- **Không đổi:** sát thương, tầm đánh, thời điểm đòn chạm, nhịp ra đòn, né và bốn chiêu, máu quái và boss.

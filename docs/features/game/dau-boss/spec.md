# Lát 3: Đánh boss

## Goal
Người chơi đọc được đòn của 6 boss bằng mắt và tai, rồi hạ chúng qua từng giai đoạn.

## Business Context
Boss là cao trào của mỗi ải và là nơi cốt truyện lộ dần.

## User Stories
- Là người chơi, tôi muốn thua vì đọc sai đòn, không phải vì không kịp thấy.
- Là người chơi, tôi muốn mỗi boss buộc tôi đổi cách đánh.

## Functional Requirements
| Boss | Giai đoạn | Đòn |
|---|---|---|
| Mộc Tinh | 1 | Quật tay theo hàng; đâm rễ từ dưới đất |
| | 2 (50%) | Gọi Nấm Câm; dậm đất tạo sóng tròn, sau đó hốc ngực sáng: đánh vào thêm sát thương |
| Hồ Tinh | 1 | Lướt và cào; phóng cầu lửa xanh |
| | 2 (60%) | Phân thân làm ba, chỉ bản thật có bóng in trên nước |
| | 3 (25%) | Chín đuôi quét vòng tròn, chừa khe hở |
| Ngư Tinh | 1 | Đớp mỏm đá; phun cột nước, phản bằng Vòng Đồng thì choáng |
| | 2 (50%) | Quật đuôi làm vỡ một phần mỏm đá; triều dâng thu hẹp chỗ đứng |
| Cụ Trầm, Giáp Đồng | 1 | Búa nện; sóng đồng nóng chạy thẳng |
| | 2 (50%) | Đòn dồn hơn, nhưng cụ gõ nhịp báo trước từng đòn |
| Vô Thanh | 1 | Dải khăn quất tầm xa; dịch chuyển ra sau lưng An |
| | 2 (65%) | Tắt hẳn âm thanh, chỉ còn dấu hiệu trên mặt đất |
| | 3 (30%) | Dùng lại các chiêu của An |
| Màn Câm | 4 nấc | Đánh cùng Ngân; mỗi nấc trả lại một âm thanh: ve, lửa, sóng, tiếng gõ |

## Business Rules
- Mỗi đòn lớn báo trước ít nhất 0,6 giây bằng hồi trống và vùng đỏ dưới đất. Ngoại lệ duy nhất: Vô Thanh giai đoạn 2 trở đi không có tiếng.
- Mất máu qua ngưỡng thì dừng ở ngưỡng, chuyển giai đoạn, bất tử trong lúc chuyển. Không nhảy cóc.
- Vô Thanh còn 10% máu thì rẽ nhánh theo số Tiếng Vọng.
- Ngư Tinh chỉ bị đánh trúng khi trồi lên.
- Thua Màn Câm thì hồi sinh ngay trước trận Màn Câm, không phải đánh lại Vô Thanh.

## Permissions
Không áp dụng.

## Integrations
Không có.

## Non Functional Requirements
- Vùng đỏ trùng đúng vùng gây sát thương trong luật chơi.

## Acceptance Criteria
- DB-01. Mọi đòn của mọi boss đều có vùng báo trước ít nhất 0,6 giây và kèm tiếng trống, trừ đoạn im lặng của Vô Thanh.
- DB-02. Boss chuyển giai đoạn đúng ngưỡng máu, kể cả khi trúng một đòn rất mạnh.
- DB-03. Mộc Tinh giai đoạn 2 gọi Nấm Câm; đánh vào hốc ngực đang sáng từ phía trước thì thêm sát thương, từ phía sau thì không.
- DB-04. Hồ Tinh giai đoạn 2 có đúng một bản thật có bóng; đánh phân thân không làm mất máu. Giai đoạn 3 có khe hở đứng an toàn.
- DB-05. Phản cột nước bằng Vòng Đồng thì Ngư Tinh choáng; giai đoạn 2 mỏm đá vỡ và thu hẹp dần nhưng luôn còn chỗ đứng.
- DB-06. Cụ Trầm giai đoạn 2 gõ nhịp trước mỗi đòn, số nhịp ứng với đòn.
- DB-07. Vô Thanh dịch chuyển ra sau lưng An; giai đoạn 2 trở đi không phát tiếng báo; giai đoạn 3 dùng các chiêu của An.
- DB-08. Vô Thanh còn 10%: đủ 4 Tiếng Vọng thì sang Gọi tên; thiếu thì đánh tiếp tới Kết 1.
- DB-09. Màn Câm trả lại 4 âm thanh theo thứ tự ve, lửa, sóng, tiếng gõ; Ngân có tham chiến.
- DB-10. Hạ boss ải 1–4 thì nhận mảnh trống và đúng phần thưởng của ải.
- DB-11. Thua boss rồi đánh lại thì boss đầy máu, về giai đoạn 1 và đấu trường nguyên vẹn.

## Out Of Scope
Độ khó tùy chọn, đánh lại riêng boss mà không vào ải.

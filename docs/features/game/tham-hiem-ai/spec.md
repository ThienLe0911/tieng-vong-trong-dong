# Lát 2: Thám hiểm một ải

## Goal
Người chơi đi hết một ải theo đúng nhịp: thám hiểm, 3 đợt quái, Tiếng Vọng ẩn, điểm lưu, tới cửa boss.

## Business Context
Nhịp này lặp lại ở mọi ải nên phải rõ ràng: lúc nào đánh, lúc nào đi, lúc nào an toàn.

## User Stories
- Là người chơi, tôi muốn biết đi đâu tiếp mà không cần bản đồ.
- Là người chơi, tôi muốn thua thì chơi lại từ gần đó, không mất thứ đã có.
- Là người chơi tò mò, tôi muốn rẽ khỏi đường chính và tìm thấy ký ức ẩn.

## Functional Requirements
- Mỗi ải là một chuỗi khoảng đất nối bằng đường mòn. Ba khoảng đầu có quái. Ải 1–4 có một ngách giấu Tiếng Vọng.
- Vào khoảng có quái thì sương vây lại tới khi hạ hết quái.
- Quái theo kịch bản mục 4.3:

| Quái | Ải | Hành vi |
|---|---|---|
| Ma Rễ | 1, 5 | Đi chậm, vung tay cận chiến |
| Nấm Câm | 1 | Lại gần, phình lên rồi nổ |
| Bóng Cáo | 2, 5 | Nhanh, áp sát, cắn rồi lùi |
| Lính Vỏ Ốc | 3 | Khiên chặn phía trước; đánh vòng sau hoặc dùng Sóng Trống |
| Tượng Đất | 4, 5 | Nhiều máu, đòn nặng, vùng đánh rộng |

- Quái bị hạ tan thành đốm sáng kèm một âm thanh được trả lại. Đốm sáng bay về An và hồi chút máu.
- Điểm lưu trước boss: hồi đầy máu và lưu.
- Đốm bay trước chỉ đường khi không có quái; Đốm sáng nhấp nháy khi gần Tiếng Vọng chưa tìm.
- Vừa sạch bãi nối với ngách mà Tiếng Vọng chưa nhặt thì Đốm bay về phía miệng ngách một lúc ngắn rồi trở lại đường chính. An vào ngách thì Đốm đi cùng (CHG-10).
- Phía trên Tiếng Vọng chưa nhặt có cột sáng nhạt, hợp màu từng ải (CHG-10).

## Business Rules
- Đợt quái đã sạch thì không xuất hiện lại trong lượt chơi ải đó, kể cả khi An gục.
- Gục trước điểm lưu thì hồi sinh ở đầu ải; gục sau điểm lưu thì ở điểm lưu.
- Gục không làm mất chiêu hay Tiếng Vọng.
- Tiếng Vọng không bắt buộc để tới boss.
- Không có chữ nào nói Tiếng Vọng giấu ở đâu: người chơi tự khám phá theo Đốm và cột sáng (CHG-10).
- Bãi nối với ngách lấy từ lối đi của bản đồ, không ghi riêng cho từng ải.
- Đốm sáng hồi máu là phần bổ sung cho lối chơi (kịch bản không nói tới cách hồi máu).

## Permissions
Không áp dụng.

## Integrations
Không có.

## Non Functional Requirements
- Vật trang trí không nằm trong vùng đi được, trừ vật cản có chủ đích.

## Acceptance Criteria
- TH-01. Ải 1–4 có đủ 3 đợt quái, 1 Tiếng Vọng, 1 điểm lưu, 1 boss, đi nối được với nhau; ải 5 có 3 đợt, điểm lưu, boss và không có Tiếng Vọng.
- TH-02. Vào khoảng có quái thì không ra được cho tới khi sạch quái.
- TH-03. Ma Rễ đi chậm và chỉ gây sát thương khi An trong tầm lúc vung tay.
- TH-04. Nấm Câm phình rồi nổ gần An; bị hạ trước khi nổ thì không gây sát thương.
- TH-05. Bóng Cáo cắn xong thì lùi ra.
- TH-06. Lính Vỏ Ốc không mất máu khi bị đánh từ phía trước; mất máu khi bị đánh từ sau hoặc sau khi trúng Sóng Trống.
- TH-07. Tượng Đất có nhiều máu nhất trong các quái và đòn có vùng rộng, báo trước trên mặt đất.
- TH-08. Hạ quái thì trả lại một âm thanh và đốm sáng hồi máu, không vượt quá máu tối đa.
- TH-09. Chạm điểm lưu thì hồi đầy máu và ghi lại vị trí.
- TH-10. Gục thì hồi sinh đúng chỗ, còn nguyên chiêu, Tiếng Vọng và các đợt đã sạch.
- TH-11. Mỗi Tiếng Vọng chỉ tính một lần và hiện đúng chữ N, G, Â, N theo ải.
- TH-12. Đốm chỉ về mục tiêu kế tiếp trên đường chính, trừ lúc chỉ ngách theo TH-13; im khi đang đánh.
- TH-13. Ải 1–4, vừa sạch bãi nối với ngách mà Tiếng Vọng chưa nhặt: Đốm bay về phía miệng ngách trong vài giây rồi trở lại mục tiêu chính. An vào ngách thì Đốm đi cùng tới nơi. Bỏ qua ngách, đã nhặt rồi, hoặc vừa hồi sinh thì Đốm chỉ đường chính. Chơi lại ải mà vẫn chưa nhặt thì Đốm chỉ lại.
- TH-14. Tiếng Vọng chưa nhặt có cột sáng nhìn thấy được từ giữa bãi nối với ngách ở cả bốn ải. Cột sáng mờ đi khi đang đánh, tắt khi đánh boss, trong ký ức, cảnh truyện và sau khi nhặt.

## Out Of Scope
Bản đồ nhỏ, túi đồ, cấp độ nhân vật.

## Change Log

### CHG-10 (29/12/2026): Đốm chỉ ngách và cột sáng trên Tiếng Vọng
- **Trước:** sạch bãi xong, Đốm bay ngay về mục tiêu chính, lệch 98 đến 129 độ so với ngách. Dấu hiệu duy nhất là Đốm nhấp nháy khi ở gần, không cho biết hướng nào. Vầng sáng của Tiếng Vọng bị thác, nhà sàn, xác thuyền và trống lớn che.
- **Sau:** Đốm bay về phía miệng ngách trong vài giây rồi mới dẫn tiếp; An vào ngách thì Đốm đi cùng. Trên Tiếng Vọng chưa nhặt có cột sáng nhạt cao hơn vật che.
- **Lý do:** người dùng chơi ải Hồ Tinh, thấy báo còn một Tiếng Vọng nhưng không tìm ra. Người dùng chọn: "Bỏ gợi ý chữ. Làm Đốm chỉ hướng và cột sáng, không ghi thẳng chỗ giấu để còn khám phá".
- **Tiêu chí:** sửa TH-12, thêm TH-13 và TH-14.
- **Không đổi:** vị trí Tiếng Vọng, bản đồ, chữ trên màn hình, lời thoại, sát thương, máu, định dạng lưu. Không thêm thư viện.

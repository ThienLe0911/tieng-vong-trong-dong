# Kiểm chứng: Thám hiểm ải

Spec: [spec.md](spec.md). Đối chiếu bằng `npm run check:spec`. Cột "Nơi chạy" là đường dẫn trong `tests/`.

| Mã | Ca | Loại | Nơi chạy | Kết quả |
|---|---|---|---|---|
| TH-01 | Ải 1–4 đủ 3 đợt quái, Tiếng Vọng, điểm lưu, boss; ải 5 không có Tiếng Vọng | Đúng | `unit/tham-hiem.test.ts` | Đạt |
| TH-01 | Quái xuất hiện đúng ải theo kịch bản | Đúng | `unit/tham-hiem.test.ts` | Đạt |
| TH-01 | Mọi khoảng đất nối được với nhau và không bị vật cản bịt lối | Đúng | `unit/tham-hiem.test.ts` | Đạt |
| TH-02 | Vào khoảng có quái thì không ra được tới khi sạch | Sai | `unit/tham-hiem.test.ts` | Đạt |
| TH-03 | Ma Rễ đi chậm hơn An, đánh trúng khi An đứng yên và trượt khi An lùi ra | Đúng | `unit/tham-hiem.test.ts` | Đạt |
| TH-04 | Nấm Câm phình rồi nổ gần An | Đúng | `unit/tham-hiem.test.ts` | Đạt |
| TH-04 | Hạ Nấm Câm trước khi nổ thì không mất máu | Sai | `unit/tham-hiem.test.ts` | Đạt |
| TH-05 | Bóng Cáo nhanh, cắn xong thì lùi ra | Đúng | `unit/tham-hiem.test.ts` | Đạt |
| TH-06 | Lính Vỏ Ốc chặn đòn từ trước, mất máu khi bị đánh từ sau | Đúng | `unit/tham-hiem.test.ts` | Đạt |
| TH-06 | Sóng Trống bật khiên, sau đó đánh từ trước cũng trúng | Đúng | `unit/tham-hiem.test.ts` | Đạt |
| TH-07 | Tượng Đất trâu nhất, đòn rộng và báo trước trên mặt đất | Đúng | `unit/tham-hiem.test.ts` | Đạt |
| TH-08 | Mỗi loại quái trả lại một âm thanh khác nhau | Đúng | `unit/hinh-am.test.ts` | Đạt |
| TH-08 | Hạ quái thì trả lại tiếng, đốm sáng hồi máu nhưng không vượt tối đa | Biên | `unit/tham-hiem.test.ts` | Đạt |
| TH-09 | Chạm điểm lưu, tải lại trang rồi Chơi tiếp thì về đúng chỗ | Đúng | `e2e/nhanh/giao-dien.spec.ts` | Đạt |
| TH-09 | Chạm điểm lưu thì hồi đầy máu và ghi lại; chưa sạch quái thì chưa lưu | Sai | `unit/tham-hiem.test.ts` | Đạt |
| TH-10 | Gục trước boss thì hồi sinh ở điểm lưu, boss đầy máu, giữ nguyên chiêu | Sai | `e2e/nhanh/xuyen-suot.spec.ts` | Đạt |
| TH-10 | Gục trước điểm lưu: về đầu ải, đợt đã sạch vẫn sạch, giữ Tiếng Vọng và chiêu | Sai | `unit/tham-hiem.test.ts` | Đạt |
| TH-10 | Gục sau điểm lưu thì hồi sinh ở điểm lưu | Sai | `unit/tham-hiem.test.ts` | Đạt |
| TH-11 | Tiếng Vọng đúng chữ theo ải và chỉ tính một lần | Biên | `unit/tham-hiem.test.ts` | Đạt |
| TH-12 | Đốm chỉ về mục tiêu kế tiếp, im khi đang đánh | Biên | `unit/tham-hiem.test.ts` | Đạt |
| TH-13 | Vừa sạch bãi nối với ngách thì Đốm chỉ miệng ngách vài giây rồi trở lại đường chính, ải 1–4 | Đúng | `unit/tham-hiem.test.ts` | Đạt |
| TH-13 | Hết giờ chỉ, An vào ngách thì Đốm vẫn đi cùng tới nơi; quay ra thì chỉ đường chính, ải 1–4 | Đúng | `unit/tham-hiem.test.ts` | Đạt |
| TH-13 | Sạch bãi khác, hoặc đã nhặt Tiếng Vọng rồi thì Đốm chạy như cũ | Sai | `unit/tham-hiem.test.ts` | Đạt |
| TH-13 | Nhặt ngay trong lúc Đốm đang chỉ thì Đốm dẫn về đường chính | Biên | `unit/tham-hiem.test.ts` | Đạt |
| TH-13 | Bỏ qua ngách, vào bãi kế: đang đánh thì Đốm im, đánh xong không chỉ lại ngách | Biên | `unit/tham-hiem.test.ts` | Đạt |
| TH-13 | Hồi sinh thì Đốm chỉ đường chính; chơi lại ải mà chưa nhặt thì chỉ lại | Biên | `unit/tham-hiem.test.ts` | Đạt |
| TH-14 | Cột sáng rõ khi thám hiểm, mờ khi đang đánh, tắt khi đánh boss, trong cảnh truyện và sau khi nhặt | Biên | `unit/tham-hiem.test.ts` | Đạt |
| TH-13, TH-14 | Trên hình thật: Đốm bay về phía ngách rồi trở lại; cột sáng thấy được từ giữa bãi và không đè lên An, ải 1–4 | Đúng | `e2e/nhanh/ngach-an.spec.ts` | Đạt |

## Test đã sửa và lý do

- `[TH-07]` lúc đầu chạy mô phỏng quá lần chạm đất thứ nhất nên tính gộp hai đòn. Sửa để dừng đúng sau một đòn.

## Ảnh trước và sau (CHG-10)

Đứng giữa bãi nối với ngách, vừa sạch quái, quay về phía ngách: [bốn ải](../../../images/nang-cap/ngach-truoc-sau.jpg).

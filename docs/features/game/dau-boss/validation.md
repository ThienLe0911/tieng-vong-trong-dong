# Kiểm chứng: Đấu boss

Spec: [spec.md](spec.md). Đối chiếu bằng `npm run check:spec`. Cột "Nơi chạy" là đường dẫn trong `tests/`.

| Mã | Ca | Loại | Nơi chạy | Kết quả |
|---|---|---|---|---|
| DB-01 | Mọi boss, mọi đòn, mọi giai đoạn: báo trước đủ lâu bằng vùng đỏ và tiếng trống | Đúng | `unit/dau-boss.test.ts` | Đạt |
| DB-01 | Mỗi giai đoạn đều có đòn để đánh | Đúng | `unit/dau-boss.test.ts` | Đạt |
| DB-01 | Xem ảnh vùng đỏ của các đòn chính, gồm cả đoạn im lặng | Đúng | Xem ảnh | Đạt (đã xem ảnh) |
| DB-02 | Mọi boss: một đòn cực mạnh cũng chỉ đưa về ngưỡng kế tiếp | Biên | `unit/dau-boss.test.ts` | Đạt |
| DB-03 | Giai đoạn 2 gọi Nấm Câm | Đúng | `unit/dau-boss.test.ts` | Đạt |
| DB-03 | Hốc ngực sáng: đánh từ trước thêm sát thương, từ sau thì không | Đúng | `unit/dau-boss.test.ts` | Đạt |
| DB-03 | Dậm đất tạo sóng tròn rồi mới lộ hốc ngực | Đúng | `unit/dau-boss.test.ts` | Đạt |
| DB-04 | Phân thân làm ba; đánh bóng giả không mất máu, đánh bản thật thì mất | Sai | `unit/dau-boss.test.ts` | Đạt |
| DB-04 | Chín đuôi: đứng trong khe hở thì an toàn, ngoài khe thì trúng, và khe nằm trong tầm chạy | Biên | `unit/dau-boss.test.ts` | Đạt |
| DB-05 | Phản cột nước bằng Vòng Đồng thì choáng và mất máu | Đúng | `unit/dau-boss.test.ts` | Đạt |
| DB-05 | Không phản thì trúng nước và boss không choáng | Sai | `unit/dau-boss.test.ts` | Đạt |
| DB-05 | Quật đuôi làm vỡ đá, thu hẹp dần nhưng luôn còn chỗ đứng | Biên | `unit/dau-boss.test.ts` | Đạt |
| DB-05 | Đang lặn thì không đánh trúng được | Sai | `unit/dau-boss.test.ts` | Đạt |
| DB-06 | Giai đoạn 2 gõ nhịp trước vùng đỏ, số nhịp khác nhau theo đòn | Đúng | `unit/dau-boss.test.ts` | Đạt |
| DB-06 | Giai đoạn 1 chưa gõ nhịp | Biên | `unit/dau-boss.test.ts` | Đạt |
| DB-07 | Giai đoạn im lặng của Vô Thanh tắt hẳn tiếng, vùng báo trước vẫn hiện | Đúng | `e2e/nhanh/hinh-am.spec.ts` | Đạt |
| DB-07 | Dịch chuyển ra sau lưng An | Đúng | `unit/dau-boss.test.ts` | Đạt |
| DB-07 | Giai đoạn 2 im lặng, giai đoạn 3 dùng đủ bốn chiêu của An | Đúng | `unit/dau-boss.test.ts` | Đạt |
| DB-07 | Vòng Đồng của Vô Thanh chặn đòn của An | Đúng | `unit/dau-boss.test.ts` | Đạt |
| DB-08 | Thiếu Tiếng Vọng: qua mốc 10% vẫn đánh tiếp tới Kết 1 | Sai | `unit/dau-boss.test.ts` | Đạt |
| DB-08 | Đủ bốn Tiếng Vọng: ở mốc 10% chuyển sang Gọi tên | Biên | `unit/dau-boss.test.ts` | Đạt |
| DB-09 | Màn Câm có bốn nấc, có Ngân đánh cùng; thua thì đánh lại từ Màn Câm | Sai | `unit/dau-boss.test.ts` | Đạt |
| DB-09 | Màn Câm trả lại ve, lửa, sóng rồi tiếng gõ | Đúng | `unit/hinh-am.test.ts` | Đạt |
| DB-10 | Hạ boss ải 1–4 thì mở đúng phần thưởng | Đúng | `unit/dau-boss.test.ts` | Đạt |
| DB-11 | Gục trước boss thì hồi sinh ở điểm lưu, boss đầy máu, giữ nguyên chiêu | Sai | `e2e/nhanh/xuyen-suot.spec.ts` | Đạt |
| DB-11 | Thua rồi đánh lại thì boss đầy máu, về giai đoạn 1, mỏm đá nguyên vẹn | Sai | `unit/dau-boss.test.ts` | Đạt |

# Kiểm chứng: Game

Spec: [spec.md](spec.md). Đối chiếu bằng `npm run check:spec`. Cột "Nơi chạy" là đường dẫn trong `tests/`.

| Mã | Ca | Loại | Nơi chạy | Kết quả |
|---|---|---|---|---|
| GM-01 | Từ mở đầu tới Kết 1 khi không nhặt Tiếng Vọng | Đúng | `e2e/nhanh/xuyen-suot.spec.ts` | Đạt |
| GM-01 | Thiếu Tiếng Vọng thì tới Kết 1 | Sai | `unit/choi-xuyen-suot.test.ts` | Đạt |
| GM-01 | Vừa đi vừa đánh suốt trận thì vẫn tới Kết 1 và Kết 2 | Đúng | `unit/choi-xuyen-suot.test.ts` | Đạt |
| GM-02 | Từ mở đầu tới Kết 2 khi nhặt đủ Tiếng Vọng | Đúng | `e2e/nhanh/xuyen-suot.spec.ts` | Đạt |
| GM-02 | Đủ bốn Tiếng Vọng thì tới Kết 2 | Đúng | `unit/choi-xuyen-suot.test.ts` | Đạt |
| GM-02 | Vừa đi vừa đánh suốt trận thì vẫn tới Kết 1 và Kết 2 | Đúng | `unit/choi-xuyen-suot.test.ts` | Đạt |
| GM-03 | Mọi ca Playwright đều bắt lỗi console và lỗi trang, có lỗi là ca đó đỏ | Đúng | Tự động | Đạt (tự động, `e2e/base.ts`) |
| GM-04 | Người chưa chơi bao giờ chơi từ mở đầu tới một kết, bấm giờ | Đúng | Tay | Kiểm tay. Bước: mở bản chơi, bấm Chơi mới, đọc hết thoại, ghi thời gian. Người chơi máy đọc hết thoại mất khoảng 20–26 phút, nên 35–45 phút cho người thật mới chỉ là ước tính |
| GM-05 | Bản phát hành chạy ở đường dẫn con và không có móc kiểm thử | Sai | `e2e/that/choi-that.spec.ts` | Đạt |

## Đối chiếu độc lập spec và kịch bản với game (28/12/2026)

Cách làm: đọc lại kịch bản từ đầu đến cuối, so từng mục với game đang chạy qua ảnh chụp và trạng thái mô phỏng, không dựa vào danh sách việc đã làm.

| Mục trong kịch bản | Thấy trong game | Kết quả |
|---|---|---|
| Mở đầu: năm câu thoại, bốn bước hướng dẫn, trống vỡ, An và Đốm lên đường | Đủ, đúng thứ tự | Khớp |
| 5 ải: bối cảnh, loại quái, cảnh mở, cảnh kết | Đủ | Khớp |
| 4 chiêu: phím, thời gian hồi, ải mở khóa; Dùi của thầy | Đủ | Khớp |
| 6 boss: các giai đoạn, ngưỡng máu, lời thoại | Đủ | Khớp |
| 4 Tiếng Vọng: chỗ giấu, câu ký ức, chữ cái | Đủ | Khớp |
| Kết 1, Kết 2, Gọi tên bằng F | Đủ | Khớp |
| Kết 2: bốn chữ ghép giữa không trung | Lúc đầu chỉ có lời kể | Đã bổ sung hình |
| Kết 2: tên người đánh trống xưa hiện trên vách lò | Lúc đầu chỉ có lời kể | Đã bổ sung hình |
| Ải 4: dấu tay cuối còn đọc được "Tr…" | Lúc đầu chỉ có lời kể | Đã bổ sung hình |
| Bước tập đi: "di chuyển tới vòng sáng" | Lúc đầu camera quay lưng lại vòng sáng | Đã sửa |
| Màn Câm: mỗi lần trúng đòn, một âm thanh trở lại | Âm thanh trở lại theo bốn nấc máu, không phải từng đòn | Lệch nhỏ, ghi trong tài liệu tổng |
| Nhân vật | Bộ dựng bằng code, bản chính thức theo CHG-01 | Khớp |


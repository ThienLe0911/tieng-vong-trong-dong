# Quy ước dự án

Game hành động 3D trên trình duyệt "Tiếng Vọng Trống Đồng". Làm theo Spec Driven Development: **spec là nguồn chân lý, code theo spec**.

## Thứ tự nguồn chân lý
1. `docs/vision/kich-ban.md`: cốt truyện, lời thoại, phạm vi. Không tự sửa. Buộc phải lệch thì ghi vào `docs/tai-lieu-tong.md`.
2. `docs/features/game/spec.md` (spec mẹ) và `docs/features/game/<lát>/spec.md`.
3. `docs/architecture/decisions/`: quyết định kiến trúc.
4. Code và test.

## Ngôn ngữ
- Tài liệu, chữ trong game, mô tả commit: tiếng Việt có dấu.
- Tên hàm, biến, file code: tiếng Anh; tên riêng trong truyện viết không dấu (`mocTinh`, `ma-re`).

## Cấu trúc
| Thư mục | Nội dung | Được import |
|---|---|---|
| `src/core` | Luật chơi thuần, không DOM, không Three.js, không `Math.random` | chỉ `src/core` |
| `src/core/data` | Cân bằng, bản đồ, kịch bản dạng dữ liệu | chỉ `src/core` |
| `src/render` | Vẽ bằng Three.js, chỉ đọc trạng thái từ core | core, three |
| `src/audio` | Tổng hợp âm thanh bằng Web Audio | core |
| `src/ui` | Menu, HUD, phụ đề (DOM) | core |
| `src/app` | Ghép các phần, input, vòng lặp | tất cả |
| `src/testing` | Bot và móc kiểm thử, chỉ có trong bản build `e2e` | core |
| `public/models` | File GLB và `manifest.json` | |

ESLint chặn `src/core` import Three.js hoặc dùng DOM.

## Lệnh
| Việc | Lệnh |
|---|---|
| Chạy thử | `npm run dev` |
| Lint, kiểu | `npm run lint`, `npm run typecheck` |
| Luật chơi (Vitest) | `npm test` |
| Đối chiếu tiêu chí với ca kiểm thử | `npm run check:spec` |
| Chơi thật trên bản build (Playwright) | `npm run build && npm run build:e2e && npm run e2e` |
| Tất cả | `npm run qc` |
| Dựng lại bộ nhân vật | `npm run models` |

## Quy tắc làm việc
- Mỗi task: viết test, thấy đỏ, code, thấy xanh, lint, typecheck, rồi chạy lại toàn bộ test.
- Tên test bắt đầu bằng mã tiêu chí, ví dụ `[CD-03] né ...`. Mỗi tiêu chí trong spec phải có ca trong `validation.md`.
- Không sửa, xóa hay skip test chỉ để cho xanh. Test sai so với spec thì sửa kèm lý do trong `validation.md`.
- Số liệu cân bằng chỉ nằm trong `src/core/data/balance.ts`.
- Lời thoại chỉ nằm trong `src/core/data/script.ts` và phải khớp nguyên văn kịch bản (có test).
- Thay model: sửa `public/models/manifest.json`, không sửa luật chơi. Ghi nguồn vào `docs/assets.md`.
- Repo công khai: không commit khóa, token, email hay thông tin cá nhân.
- Làm trên nhánh riêng, mở pull request vào `main`.

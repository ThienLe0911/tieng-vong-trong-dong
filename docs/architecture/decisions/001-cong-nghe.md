# 001. Bộ công nghệ

- Trạng thái: Accepted (người dùng duyệt 28/12/2026)

## Bối cảnh
Game hành động 3D chạy thẳng trên trình duyệt, làm toàn bộ trên cloud, source công khai, phát hành miễn phí.

## Quyết định
- Three.js (WebGL) để vẽ, TypeScript, Vite để build.
- Web Audio để tổng hợp âm thanh bằng code.
- Vitest cho luật chơi, Playwright cho chơi thật trên bản build.
- GitHub Actions cho CI, GitHub Pages để phát hành (`base` là `/tieng-vong-trong-dong/`).
- Model 3D tạo bằng Meshy qua MCP.

## Hệ quả
- Không cần máy chủ. Tiến trình chỉ lưu trong trình duyệt của người chơi.
- Hiệu năng phải đo trên máy có GPU thật, CI chỉ đo được tính đúng.

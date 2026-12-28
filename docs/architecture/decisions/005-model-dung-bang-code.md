# 005. Bộ nhân vật dựng bằng code, bỏ Meshy

- Trạng thái: Accepted (người dùng quyết định 28/12/2026)
- Thay phần "Model 3D tạo bằng Meshy qua MCP" của [001](001-cong-nghe.md). Các phần khác của 001 giữ nguyên.

## Bối cảnh
Kế hoạch đầu là tạo model bằng Meshy. Gói miễn phí của Meshy có 100 credit nhưng không cho tải model về, nên muốn dùng phải trả phí. Người dùng quyết định: "không tốn phí nhé. nếu không miễn phí thì bỏ qua".

## Quyết định
- Bộ nhân vật do `scripts/build-models.ts` dựng thành GLB là bản chính thức.
- Không dùng Meshy hay nguồn model nào khác.

## Hệ quả
- Không tốn phí, không ràng buộc giấy phép của bên thứ ba, bộ model nhẹ (1,2 MB) và dựng lại được bằng một lệnh.
- Nhân vật là khối low-poly đơn giản, ít chi tiết hơn model tạo bằng AI hay do họa sĩ làm.
- Đường nạp qua manifest ([003](003-model-qua-manifest.md)) vẫn giữ, nên sau này muốn đổi model thì không phải sửa luật chơi.

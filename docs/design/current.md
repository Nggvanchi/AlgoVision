# Hợp đồng giao diện hiện hành

> **R2:** Owner đã chọn PDF/HTML R2 làm hợp đồng thiết kế cho migration mới; [hợp đồng R2](r2-contract.md). Chưa phát hành hoặc nghiệm thu R2. Nội dung Lab bên dưới vẫn áp dụng cho candidate LAB-2 được bảo toàn.

**Algorithm Lab** là chuẩn thiết kế đã được owner duyệt cho LAB. Nguồn là `deep-research-report.md`, 37394 B, SHA-256 `5419b6dfe475a32d13ee026aab343628f38a7a471503e71742203d065abb6e73`. Nghiệm thu Lab dựa trên tác vụ học, trạng thái render và khả năng tiếp cận theo bảng dưới đây. Tra [roadmap](../roadmap.md#lab--hoàn-thiện-ui5) để biết gate theo mốc.

| Phạm vi | Hợp đồng Lab |
| --- | --- |
| Nhận diện | AlgoVision Lab, Violet cho thương hiệu trên bề mặt Neutral Slate. Light dùng nền `#F1F5F9`, surface `#FFFFFF`, primary `#6D28D9`. Dark dùng `#111827`, `#1E293B`, `#A78BFA`. Canvas dùng surface phẳng, có đường phân cách với nền trang. [Token và CSS](../../src/style.css) |
| Khám phá | Dashboard Utility Bento có lộ trình Static Array → Bubble Sort → Binary Search và minh họa lấy từ trace. Library và Command Palette dùng danh mục thật gồm 10 cấu trúc và 7 giải thuật. Sidebar desktop 256/72 px, tự dùng rail dưới 1280 px. Khuyến nghị ở viewport ≤767 px có thể bỏ qua; điều hướng vẫn khả dụng khi zoom. [Template](../../public/templates/app.html) |
| Không gian học | Input Strip phủ hết chiều rộng. Canvas → diễn giải bước → playback và nội dung theo cùng thứ tự đọc và focus. Từ 1000 px vùng chứa, canvas và Learning Panel nằm cạnh nhau. Hash dùng ngưỡng 1200 px để giữ lề cho chuỗi 15 khóa. Dưới ngưỡng, Learning Panel nằm sau canvas. [Test bố cục](../../tests/v2-adaptive-layout.test.js) |
| Trace và học tập | 5 workspace có trace dùng một nút Phát/Tạm dừng và giữ Reset, Bước trước, Bước tiếp, seek, tốc độ, bộ đếm. Mã giả / Trạng thái / Kiến thức dùng một dropdown trên cùng các pane ở mọi bề rộng. Playback nằm trong luồng cuộn. Counters và Big-O ở Trạng thái. Lời giải thích dưới canvas lấy từ trace, giữ vùng live duy nhất của thông điệp bước. Bảy màn dữ liệu thao tác trực tiếp hiển thị trạng thái và kiến thức sẵn có. [Kiến trúc](../architecture.md#learning-panel) |
| Semantic cues | Amber cho đang xét/so sánh, Blue cho đọc/đã thăm, Green cho kết quả/hoàn tất, Magenta cho đổi chỗ, Gray cho loại bỏ, Red cho đầu vào lỗi. Giữ viền, nét đứt, vòng kép, glyph và mô tả tương ứng. Chữ thường đạt 4,5:1, focus và cue thiết yếu đạt 3:1, control theo hợp đồng 44 px. [Kiểm tra theme](../../tests/theme-css.test.js) |
| Theme và motion | Light/Dark/System, Plus Jakarta Sans và JetBrains Mono tự host, Phosphor. Reduced motion theo ứng dụng và hệ điều hành. Sorting dịch chuyển cột ở bước hoán đổi liên tiếp theo chênh lệch vị trí thật. [Theme](../../src/theme.js) · [Tài sản](ui4-r2-assets.md) |

## Thiết kế lịch sử

[Prototype Fidelity Contract](../roadmap.md#prototype-fidelity-contract-owner-approved), [Spec v1](spec.md), [Foundation](v2-foundation.md) và [decision log](decisions.md) lưu quyết định trước Lab. Studio R4, 234171 B, SHA-256 `f624b9b7ba1d872e9e7887e4db3a149e1382e8b6bdff0ccbed86e36c2027da7f`, dùng Slate/Cyan và bố cục 1/2/3 cột từ các ngưỡng 760/1094 px, riêng Hash dùng 1120/1408 px. R4 Light `#E9EEF4` / `#FFFFFF` / `#0369A1`, Dark `#111827` / `#1E293B` / `#0EA5E9`. Canvas R4 dùng radial gradient ở 56% 47%, Light `#E8EFF6 → #FFFFFF`, Dark `#27364B → #1E293B`. R4, P5c và FINAL-2 giữ nguyên phạm vi bằng chứng và verdict. P5c ghi 2 PASS, 3 FAIL, 3 NOT VERIFIED. FINAL-2 giữ HOLD, 5 PASS, 0 FAIL, 5 NOT VERIFIED. Theo dõi [các việc còn mở](../backlog.md#việc-còn-mở).

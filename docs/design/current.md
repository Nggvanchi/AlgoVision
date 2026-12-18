# Hợp đồng giao diện hiện hành

## AlgoVision Soft Violet

Trang chủ dùng ảnh tham chiếu AlgoVision Home. HTML prototype giữ vai trò chuẩn cho giao diện bài học, còn PDF R2 quy định nội dung, cấu trúc và mức chi tiết của mô phỏng.

Trang chủ mở ở URL gốc hoặc `#/home`. Tổng quan học tập giữ `#/`. Hai màn dùng chung header, hộp tìm kiếm và điều khiển theme. Các liên kết chủ đề dùng router hiện có. Kiến thức nền tảng mở công cụ phân tích độ phức tạp.

Soft Violet dùng nền `#FAF8FC`, bề mặt trắng, tím chính `#6942C5` và chữ tiêu đề `#181633`. Nền lavender, lạnh và ấm giúp phân biệt các nhóm nội dung. Mã giả giữ nền `#1C1B31`. Palette bài học giữ màu trạng thái và nền theo prototype. Font tự host và các thiết lập Sáng, Tối, Hệ thống được dùng chung.

Dashboard, thư viện và bài học dùng chung nền Soft Violet, bề mặt và bảng màu điều khiển. LAB-2 yêu cầu vùng tương tác tối thiểu 44 CSS px cho playback, tab, bộ lọc, nút mở dropdown, điều khiển theme, nút icon, trường nhập và thao tác chính. CTA trang chủ cao 46 px. Sprite SVG dùng nét tròn và màu kế thừa. Phát và Tạm dừng giữ cùng kích thước, nhãn thay đổi theo trạng thái bộ phát.

Rail desktop rộng 72 px với Trang chủ, Tổng quan, Thư viện, Cấu trúc dữ liệu, Giải thuật và Công cụ học tập. Nút rail 48 × 48 px, bo góc 12 px và dùng icon 22 px. Mục hiện tại dùng nền tím với icon trắng. Flyout 272 px lấy tên và đích từ catalog, dùng `aria-current` cho bài học hiện tại. Drawer mobile dùng cùng nội dung và quản lý focus khi mở, đóng hoặc qua breakpoint. Landing tiếp tục dùng menu ngang của ảnh tham chiếu.

Dashboard đặt lộ trình đề xuất cạnh khối giới thiệu với một ảnh minh họa thuật toán. Ba nhóm kiến thức nằm trước bài tiêu biểu. Các lối tắt đầy đủ có thể mở theo nhu cầu. Thư viện gom trường tìm kiếm và bộ lọc thành một hàng khi có đủ chỗ. Không hiển thị tiến độ hoặc lịch sử học không có dữ liệu.

Minh họa trang chủ dùng SVG nhiều lớp. Hiệu ứng trang trí có thời lượng hữu hạn, tạm dừng ngoài viewport hoặc khi tài liệu bị ẩn, và tôn trọng thiết lập giảm chuyển động. Chúng độc lập với bộ phát của bài học.

AV Node là nhận diện của AlgoVision Lab. Favicon, thanh điều hướng và phần minh họa dùng chung hình gốc tại `public/favicon.svg`. Hero đặt nét AV Node trên khay SVG hiện có.

Plus Jakarta Sans dùng cho giao diện và JetBrains Mono dùng cho mã giả. Cỡ chữ dùng chung là 15 px cho nội dung bài học và Kiến thức, 14 px cho điều khiển, 13 px cho ghi chú và 13,5 px cho mã giả ở viewport rộng. Nhấn nút dùng scale 0,97 trong 100 ms. Gạch chân tab chuyển trong 200 ms, hộp thoại trong 180 ms. Thiết lập giảm chuyển động đưa hiệu ứng nhấn về tỷ lệ 1 và rút ngắn chuyển tiếp.

## Candidate Final UI Fidelity

HTML prototype đã duyệt cung cấp palette, typography và kích thước cho candidate cục bộ. PDF R2 cung cấp cấu trúc bài học và cách minh họa. Candidate dùng panel bo 14 px, khoảng cách 16 px, nút và trường nhập cao tối thiểu 38 px, mã giả 12,5 px và hai cột bài học chuyển thành một cột ở 850 px. Viền trường nhập đậm hơn prototype để giúp nhận biết điều khiển. Sidebar, tìm kiếm, tốc độ và công cụ học tập tiếp tục có mặt trong giao diện.

Một nút 44 × 44 CSS px chuyển lần lượt Sáng → Tối → Theo hệ thống → Sáng trên toàn website. Biểu tượng, tooltip và tên truy cập phản ánh chế độ hiện tại. Chế độ Sáng hoặc Tối đi theo tham số `theme` của URL khi điều hướng nội bộ và tải lại. URL không có tham số này dùng tùy chọn hệ điều hành. Chuyển động biểu tượng tôn trọng tùy chọn giảm chuyển động của hệ điều hành và của ứng dụng.

Binary Search dùng chung form nhập mảng và generator hiện có. Circular Queue giữ số bước và thứ tự cập nhật của trace hiện hành. Các cảnh lớn cuộn trong khung mô phỏng để giữ dữ liệu đọc được trên màn hẹp. Bộ đếm của sắp xếp và tìm kiếm nâng cao có trong mục Kiểm tra thực thi. Nghiệm thu hình ảnh và runtime của candidate cần bằng chứng riêng.

## Hợp đồng lịch sử

> **R2:** Owner đã chọn PDF/HTML R2 làm hợp đồng thiết kế cho migration mới; [hợp đồng R2](r2-contract.md). Chưa phát hành hoặc nghiệm thu R2. Nội dung Lab bên dưới vẫn áp dụng cho candidate LAB-2 được bảo toàn.

**Algorithm Lab** là chuẩn thiết kế đã được owner duyệt cho LAB. Nguồn là `deep-research-report.md`, 37394 B, SHA-256 `5419b6dfe475a32d13ee026aab343628f38a7a471503e71742203d065abb6e73`. Nghiệm thu Lab dựa trên tác vụ học, trạng thái render và khả năng tiếp cận theo bảng dưới đây. Tra [roadmap](https://github.com/Nggvanchi/AlgoVision/blob/e3243bde578936925d6d8acd99bd1f31db9580fd/docs/roadmap.md#lab--hoàn-thiện-ui5) để biết gate theo mốc.

| Phạm vi | Hợp đồng Lab |
| --- | --- |
| Nhận diện | AlgoVision Lab, Violet cho thương hiệu trên bề mặt Neutral Slate. Light dùng nền `#F1F5F9`, surface `#FFFFFF`, primary `#6D28D9`. Dark dùng `#111827`, `#1E293B`, `#A78BFA`. Canvas dùng surface phẳng, có đường phân cách với nền trang. [Token và CSS](../../src/style.css) |
| Khám phá | Dashboard Utility Bento có lộ trình Static Array → Bubble Sort → Binary Search và minh họa lấy từ trace. Library và Command Palette dùng danh mục thật gồm 10 cấu trúc và 7 giải thuật. Sidebar desktop 256/72 px, tự dùng rail dưới 1280 px. Khuyến nghị ở viewport ≤767 px có thể bỏ qua; điều hướng vẫn khả dụng khi zoom. [Template](../../public/templates/app.html) |
| Không gian học | Input Strip phủ hết chiều rộng. Canvas → diễn giải bước → playback và nội dung theo cùng thứ tự đọc và focus. Từ 1000 px vùng chứa, canvas và Learning Panel nằm cạnh nhau. Hash dùng ngưỡng 1200 px để giữ lề cho chuỗi 15 khóa. Dưới ngưỡng, Learning Panel nằm sau canvas. [Test bố cục](../../tests/lesson-layout.test.js) |
| Trace và học tập | 5 workspace có trace dùng một nút Phát/Tạm dừng và giữ Reset, Bước trước, Bước tiếp, seek, tốc độ, bộ đếm. Mã giả / Trạng thái / Kiến thức dùng một dropdown trên cùng các pane ở mọi bề rộng. Playback nằm trong luồng cuộn. Counters và Big-O ở Trạng thái. Lời giải thích dưới canvas lấy từ trace, giữ vùng live duy nhất của thông điệp bước. Bảy màn dữ liệu thao tác trực tiếp hiển thị trạng thái và kiến thức sẵn có. [Kiến trúc](https://github.com/Nggvanchi/AlgoVision/blob/e3243bde578936925d6d8acd99bd1f31db9580fd/docs/architecture.md#learning-panel) |
| Semantic cues | Amber cho đang xét/so sánh, Blue cho đọc/đã thăm, Green cho kết quả/hoàn tất, Magenta cho đổi chỗ, Gray cho loại bỏ, Red cho đầu vào lỗi. Giữ viền, nét đứt, vòng kép, glyph và mô tả tương ứng. Chữ thường đạt 4,5:1, focus và cue thiết yếu đạt 3:1, control theo hợp đồng 44 px. [Kiểm tra theme](../../tests/theme-and-typography.test.js) |
| Theme và motion | Light/Dark/System, Plus Jakarta Sans và JetBrains Mono tự host, Phosphor. Reduced motion theo ứng dụng và hệ điều hành. Sorting dịch chuyển cột ở bước hoán đổi liên tiếp theo chênh lệch vị trí thật. [Theme](../../src/theme.js) · [Tài sản](ui4-r2-assets.md) |

## Thiết kế lịch sử

[Prototype Fidelity Contract](https://github.com/Nggvanchi/AlgoVision/blob/e3243bde578936925d6d8acd99bd1f31db9580fd/docs/roadmap.md#prototype-fidelity-contract-owner-approved), [Spec v1](https://github.com/Nggvanchi/AlgoVision/blob/e3243bde578936925d6d8acd99bd1f31db9580fd/docs/design/spec.md), [Foundation](https://github.com/Nggvanchi/AlgoVision/blob/e3243bde578936925d6d8acd99bd1f31db9580fd/docs/design/v2-foundation.md) và [decision log](decisions.md) lưu quyết định trước Lab. Studio R4, 234171 B, SHA-256 `f624b9b7ba1d872e9e7887e4db3a149e1382e8b6bdff0ccbed86e36c2027da7f`, dùng Slate/Cyan và bố cục 1/2/3 cột từ các ngưỡng 760/1094 px, riêng Hash dùng 1120/1408 px. R4 Light `#E9EEF4` / `#FFFFFF` / `#0369A1`, Dark `#111827` / `#1E293B` / `#0EA5E9`. Canvas R4 dùng radial gradient ở 56% 47%, Light `#E8EFF6 → #FFFFFF`, Dark `#27364B → #1E293B`. R4, P5c và FINAL-2 giữ nguyên phạm vi bằng chứng và verdict. P5c ghi 2 PASS, 3 FAIL, 3 NOT VERIFIED. FINAL-2 giữ HOLD, 5 PASS, 0 FAIL, 5 NOT VERIFIED. Theo dõi [các việc còn mở](../backlog.md#việc-còn-mở).

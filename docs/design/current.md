# Hợp đồng giao diện hiện hành

| Phạm vi | Đọc cùng source và hợp đồng |
| --- | --- |
| Thiết kế UI5 | [Prototype Fidelity Contract](../roadmap.md#prototype-fidelity-contract-owner-approved) là chuẩn. [Spec v1](spec.md), [Foundation](v2-foundation.md) và [decision log](decisions.md) ghi xuất xứ của các quy ước. |
| Shell và khám phá | Sidebar desktop 256/72 px, rail 768–1279 px, drawer ≤767 px. Dashboard Bento, Library và Command Palette dùng danh mục thật. [Template](../../public/templates/app.html) · [Navigation](../../src/navigation.js) |
| Theme và motion | Light/Dark/System, reduced motion, Plus Jakarta Sans và JetBrains Mono tự host. [Theme](../../src/theme.js) · [Nguồn tài sản](ui4-r2-assets.md) |
| Studio R4 | Mọi workspace theo thứ tự DOM: dữ liệu và thao tác → canvas và playback nếu có → Learning Panel hoặc kiến thức. Một cột dưới 760 px vùng chứa, hai cột từ 760 px, ba cột từ 1094 px. Hash dùng ngưỡng 1120/1408 px để giữ chiều rộng canvas cho chaining. Compare ở sau playback và vùng thông báo bước. [Template](../../public/templates/app.html) · [Test bố cục](../../tests/v2-adaptive-layout.test.js) |
| Slate/Cyan | Light `#E9EEF4` / `#FFFFFF` / `#0369A1`. Dark `#111827` / `#1E293B` / `#0EA5E9`. Canvas dùng radial gradient tại 56% 47%, với stop Light `#E8EFF6 → #FFFFFF` và Dark `#27364B → #1E293B`. Shell, Bento, Library và Search dùng token chung. [CSS](../../src/style.css) |
| Learning và playback | Native select chuyển giữa Mã giả, Độ phức tạp và Kiến thức. Live region giữ ngoài pane ẩn. Slider/radio, trạng thái disabled, focus, semantic cue và thứ tự điều hướng giữ nguyên. [Learning Panel](v2-learning-panel.md) · [Kiến trúc](../architecture.md#learning-panel) |

Quy tắc cũ về Light-only, 7 màn cấu trúc, accordion và workspace một cột được lưu tại các mốc lịch sử. Dùng source của BASE để kiểm hành vi hiện hành. Focus và cue phải giữ tương phản tối thiểu 3:1, chữ thường 4,5:1 và control theo hợp đồng 44 px. [CSS](../../src/style.css) · [Test giao diện](../../tests/theme-css.test.js)

Owner duyệt triển khai toàn bộ Studio theo R4 (234171 B, SHA-256 `f624b9b7ba1d872e9e7887e4db3a149e1382e8b6bdff0ccbed86e36c2027da7f`). Dữ liệu, topology và nội dung học thuật tiếp tục lấy từ ứng dụng.

Tra [backlog](../backlog.md#việc-còn-mở) trước khi dùng kết quả theo phạm vi. P5c lịch sử giữ 2 PASS, 3 FAIL, 3 NOT VERIFIED. Visual Fidelity và runtime acceptance của candidate thuộc UI5-FINAL-2.

# Hợp đồng giao diện hiện hành

| Phạm vi | Đọc cùng source và hợp đồng |
| --- | --- |
| Thiết kế UI5 | [Prototype Fidelity Contract](../roadmap.md#prototype-fidelity-contract-owner-approved) là chuẩn. [Spec v1](spec.md), [Foundation](v2-foundation.md) và [decision log](decisions.md) ghi xuất xứ của các quy ước. |
| Shell và khám phá | Sidebar desktop 256/72 px, rail 768–1279 px, drawer ≤767 px. Dashboard Bento, Library và Command Palette dùng danh mục thật. [Template](../../public/templates/app.html) · [Navigation](../../src/navigation.js) |
| Theme và motion | Light/Dark/System, reduced motion, Plus Jakarta Sans và JetBrains Mono tự host. [Theme](../../src/theme.js) · [Nguồn tài sản](ui4-r2-assets.md) |
| Workspace | Một cột mặc định. Stage và Learning Panel có hai cột từ container 1094 px, riêng Hash 1288 px. [Adaptive layout](v2-adaptive-layout.md) · [Sorting/Searching](v2-sorting-searching.md) |
| Learning và playback | Native select chuyển giữa Mã giả, Độ phức tạp và Kiến thức. Live region giữ ngoài pane ẩn. Slider/radio, trạng thái disabled, focus, semantic cue và thứ tự điều hướng giữ nguyên. [Learning Panel](v2-learning-panel.md) · [Kiến trúc](../architecture.md#learning-panel) |

Quy tắc cũ về Light-only, 7 màn cấu trúc, accordion và workspace một cột được lưu tại các mốc lịch sử. Dùng source của BASE để kiểm hành vi hiện hành. Focus và cue phải giữ tương phản tối thiểu 3:1, chữ thường 4,5:1 và control theo hợp đồng 44 px. [CSS](../../src/style.css) · [Test giao diện](../../tests/theme-css.test.js)

Tra [backlog](../backlog.md#việc-còn-mở) trước khi dùng kết quả theo phạm vi. Visual Fidelity NOT VERIFIED và P5c vẫn bắt buộc.

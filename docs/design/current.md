# Hợp đồng giao diện hiện hành

| Phạm vi | Đọc cùng source và hợp đồng |
| --- | --- |
| Thiết kế UI5 | [Prototype Fidelity Contract](../roadmap.md#prototype-fidelity-contract-owner-approved) là chuẩn. [Spec v1](spec.md), [Foundation](v2-foundation.md) và [decision log](decisions.md) ghi xuất xứ của các quy ước. |
| Shell và khám phá | Sidebar desktop 256/72 px, rail 768–1279 px, drawer ≤767 px. Dashboard Bento, Library và Command Palette dùng danh mục thật. [Template](../../public/templates/app.html) · [Navigation](../../src/navigation.js) |
| Theme và motion | Light/Dark/System, reduced motion, Plus Jakarta Sans và JetBrains Mono tự host. [Theme](../../src/theme.js) · [Nguồn tài sản](ui4-r2-assets.md) |
| Studio Foundation | Riêng Sorting/Searching: dữ liệu và thao tác → canvas và playback → Learning Panel theo thứ tự DOM. Từ container 760 px, dữ liệu và Stage đứng cạnh nhau, Learning Panel chiếm hàng dưới. Từ 1094 px, Learning Panel lên cột phải. Hẹp hơn 760 px giữ một cột. Compare nằm sau playback và vùng thông báo bước. [Template](../../public/templates/app.html) · [Test bố cục](../../tests/v2-adaptive-layout.test.js) |
| Workspace khác | Một cột mặc định. BST và Graph chuyển sang hai cột từ container 1094 px, riêng Hash từ 1288 px. [Adaptive layout](v2-adaptive-layout.md) · [Hồ sơ Sorting/Searching trước Studio](v2-sorting-searching.md) |
| Learning và playback | Native select chuyển giữa Mã giả, Độ phức tạp và Kiến thức. Live region giữ ngoài pane ẩn. Slider/radio, trạng thái disabled, focus, semantic cue và thứ tự điều hướng giữ nguyên. [Learning Panel](v2-learning-panel.md) · [Kiến trúc](../architecture.md#learning-panel) |

Quy tắc cũ về Light-only, 7 màn cấu trúc, accordion và workspace một cột được lưu tại các mốc lịch sử. Dùng source của BASE để kiểm hành vi hiện hành. Focus và cue phải giữ tương phản tối thiểu 3:1, chữ thường 4,5:1 và control theo hợp đồng 44 px. [CSS](../../src/style.css) · [Test giao diện](../../tests/theme-css.test.js)

Owner duyệt thay đổi bố cục riêng cho hai workspace Studio. Prototype Fidelity Contract vẫn áp dụng ngoài thay đổi đã duyệt.

Tra [backlog](../backlog.md#việc-còn-mở) trước khi dùng kết quả theo phạm vi. Visual Fidelity NOT VERIFIED và P5c vẫn bắt buộc.

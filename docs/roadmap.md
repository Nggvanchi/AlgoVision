# Roadmap AlgoVision Lab

Roadmap này theo thứ tự phụ thuộc hiện hành. Kết quả theo SHA ở [baseline](development-baseline.md); các mục cần xử lý ở [backlog](backlog.md).

| Phase | Trạng thái |
| --- | --- |
| 1 · Foundation | Hoàn thành theo phạm vi đã nghiệm thu |
| 2 · R2 Design & Security | FE-10 PASS_SCOPED, FE-13 technical PASS, C4-R10 CR-01–07 PASS trên baseline đã ghim |
| 3 · AV2-A–J | LOCAL TECHNICAL COMPLETE |
| 4 · LE-01–10 | LOCAL TECHNICAL COMPLETE |
| 5 · FX-01–12 | LOCAL TECHNICAL COMPLETE |
| 6 · CL-01/02 | CL-01 LOCAL TECHNICAL COMPLETE. CL-02 bàn giao candidate và bằng chứng cục bộ. HOLD MERGE. |
| 7 · Final QA & Integration | Chờ nghiệm thu browser và integration theo phạm vi bên dưới |
| 8 · Release, Portfolio & GitHub Cleanup | Chờ gate phát hành và phê duyệt riêng |

## 6. Phase 5 — Interaction Design & Motion System

FX-01–09 giữ overlay, route, hover/press, tab/search, native dialog, theme, playback, validation, drag và selection. FX-10–12 thêm FLIP theo ID thật, phản hồi công cụ học, hủy hiệu ứng khi gián đoạn và giảm chuyển động. Bảo toàn 17 bài R2, 240 snapshot và 34 trang tham chiếu.
### Overlay Taskbar contract (FX-01)

- Desktop: rail rộng 64–72 px; panel mở 248–264 px. Rail giữ footprint cố định; panel mở phủ lên nội dung bằng lớp độc lập, không đổi kích thước main/canvas. Hover chỉ trên thiết bị hỗ trợ hover chính xác; rời rail/panel thì đóng nếu chưa pin và focus không nằm trong panel. Nút toggle hỗ trợ bàn phím; pin giữ mở dạng overlay, không chuyển về push layout. Chọn route thu gọn overlay tạm thời; trạng thái pin vẫn có thể chủ động bỏ ghim. Desktop non-modal không trap focus hoặc khóa main; Escape đóng và trả focus khi cần.
- Mobile/touch: nút mở drawer rõ ràng, backdrop, focus trap/inert cho phần nền khi modal, Escape/nút đóng/chạm backdrop, trả focus về nút mở; không phụ thuộc hover. Không cắt nội dung ở viewport hẹp/zoom. Xử lý chuyển breakpoint, đóng/mở nhanh và chuyển route giữa lúc animation.
- Mở khoảng 240 ms, đóng khoảng 180 ms, easing `cubic-bezier(0.22, 1, 0.36, 1)`, chữ fade, shadow nhẹ. Reduced motion bỏ chuyển động không thiết yếu, giữ trạng thái/focus tức thời. Đây là thông số khởi điểm, không phải số đo nghiệm thu.

### Motion contract và kiến trúc

| Nhóm | Khoảng thời gian khởi điểm |
| --- | --- |
| Hover/press/focus, playback | 80–160 ms; phản hồi ngữ nghĩa tức thời |
| Card, validation, dropdown/popover | 100–180 ms |
| Tab/route/command palette | 160–220 ms |
| Panel/sidebar/toast | 180–260 ms |
| Theme | 200–300 ms nếu phù hợp |

- Ưu tiên CSS transitions/keyframes, transform/opacity, SVG, Web Animations API và FLIP khi có lợi ích. View Transition API chỉ progressive enhancement có fallback; GSAP chỉ cân nhắc khi native không đáp ứng, sau đánh giá chi phí và approval. Không thêm framework/dependency chỉ vì hiệu ứng; không dùng Lottie/Three.js cho trang trí không cần thiết.
- Dùng motion tokens, primitives và state ownership chung; không duy trì hai hệ thống sidebar hoặc animation cạnh tranh. Không particle/parallax/đuôi chuột/confetti lặp, 3D hoặc blur nặng. Skeleton chỉ khi thật sự tải. Toast không spam, không che playback và không lặp thông báo screen reader. Counter hiển thị giá trị snapshot chính xác; không nội suy số liệu giả.
- Input, route, seek và reset cập nhật ngay; animation không điều khiển model, counters hay scheduler. Hủy animation/timer cũ khi thao tác liên tiếp, đổi mode/route hoặc rời view; không thay đổi topology khi kéo đỉnh. Giữ semantic feedback trong reduced motion và hỗ trợ cả tùy chọn ứng dụng lẫn `prefers-reduced-motion`.

## 7. Phase 6 — Deep Repository Cleanup

Kiểm consumer trước khi xóa. Giữ tất cả 42 chủ đề, 168 ví dụ mã, hành vi LE/FX, các gate security và bằng chứng lịch sử. Chỉ hợp nhất test khi có mapping và negative controls. Bộ test CL-02 tổ chức theo chức năng, giữ oracle độc lập và xác minh coverage trên cùng toolchain. Mục tiêu tối ưu không thay ngân sách hay chức năng.

## 8. Phase 7 — Final QA & Integration

1. Xác minh exact candidate, recovery và asset provenance trước nghiệm thu.
2. Nghiệm thu browser cho AV2-D–J, LE-A–C và FX-A–D. Giữ BQ-01 BLOCKED_ENVIRONMENT và BQ-02–07 NOT VERIFIED cho đến khi có dữ liệu mới.
3. Hoàn tất LAB-2 và kiểm C4, sandbox, thao tác pointer/touch, page zoom 200%, reflow, keyboard/focus, contrast, giảm chuyển động và hiệu năng. Giữ Prototype Fidelity Contract và P5c theo phạm vi lịch sử.
4. Đo cold Dashboard trên browser thật. Ngân sách raw tối đa JS 350000 B, CSS 140000 B, WOFF2 175000 B và tổng dist 1200000 B. Cold Dashboard tối đa 1000000 B response body HTTP không nén.
5. Duyệt riêng integration theo gate. HOLD MERGE đến khi có phê duyệt.

## 9. Phase 8 — Release, Portfolio & GitHub Cleanup

Giữ thứ tự C4 → C5 → UI3 acceptance → GH → FC. Giữ C4 gốc BLOCKED, P2.1 LOCKED, local config BLOCKED, RIGHTS_NOT_VERIFIED, GH DEFERRED và FC-8 LOCKED.

Mục tiêu giữ nhánh `main` sau integration và release. Trước khi xóa remote, cần inventory mới, xác minh candidate/rollback/evidence đã được bảo toàn và approval riêng. [Phạm vi phát hành lịch sử](release/v1.0.0-scope.md)

## 11. Lịch sử và hồ sơ

[Roadmap tại baseline R2](https://github.com/Nggvanchi/AlgoVision/blob/e3243bde578936925d6d8acd99bd1f31db9580fd/docs/roadmap.md) lưu kế hoạch cũ. Roadmap FX-D, các checkpoint AV2/LE/FX và dữ liệu gốc được lưu nguyên byte trong evidence CL-01.

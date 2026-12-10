# AlgoVision R2 — Hợp đồng migration

**Trạng thái:** owner approved design, local implementation partial, HOLD MERGE. Không phải bản production đã nghiệm thu.

## Provenance

| Nguồn | SHA-256 |
| --- | --- |
| PDF `AlgoVision-R2-34-man-hinh.pdf` | `9595a5534a892d53d34df6d667717879c7e04d8e5598b1d8eadb3fa3e497755f` |
| HTML `AlgoVision-R2-tuong-tac.html` | `31589eb6799ebb798bb9b823d23c8892a2536f7aeac05ef53ba7a6f0b26d8a8c` |
| Allowlist owner approved 83M/31A/0D (lịch sử, được thay thế) | `5615233722ce9695bcbc22a1b507e2437b23cda58c100cff755c95b7b0311236` |
| Allowlist hiện hành 84M/35A/0D (owner approved) | `1da615f72c19a73755f834e5b10779fe2576f864b845e59e9f19088daf00ba19` |

Base commit `2293238cb16a23d7a051d565cba4a29867faf350`, Git tree `abcced8689894d590db25aee5141e3067adaadaf`. Archive 284 file đã tái tính tree hash chính xác. Không tạo remote branch/commit. Không sửa lõi, security, workflow, lockfile hay evidence LAB-2.

## Thiết kế và ngôn ngữ

- Desktop 1440 × 844 CSS px, header 66 px, margin ngang 56 px, hai panel Thực thi 646/664 px và Knowledge 812/495 px, hai tab, narration, playback.
- Light palette `#FAF9F6`, `#FFFFFF`, `#201F36`, `#59647B`, `#6237BE`, code `#191B33`. Dark và reflow ngoài reference PDF; cần runtime acceptance riêng.
- Code, identifiers, comments kỹ thuật mới và pseudocode hiển thị: tiếng Anh. UI, narration, lỗi đầu vào và nội dung học: tiếng Việt. Không dịch hay ghi đè fixture tham chiếu; translation adapter giữ nguyên dòng và core. Comment cũ trong file bảo vệ giữ nguyên.
- Inter và Noto Sans Mono đã tự host với exact byte từ nguồn đã pin; giữ fallback cũ. Font runtime và fidelity chưa nghiệm thu.

## Kiến trúc

`src/lessons/catalog.js` → `lesson-traces.js` → `lesson-controller.js` → `lesson-view.js` → `scene*.js`. Bảy trace mới ở `src/algorithms/r2-linear-traces.js`; mười adapter dùng generator hiện có. Ví dụ tạo trace khi mở, không dùng SVG frame tĩnh. Controller tùy chỉnh hiện hành được giữ; `connectR2Shell` điều phối hai chế độ, route và mã giả hiển thị. Dashboard, Library và custom đã có token, panel và mã giả cùng phong cách R2; sidebar và adaptive layout hiện hành vẫn được giữ để bảo toàn chức năng. Restyle và runtime chưa nghiệm thu; không coi ba khu vực này là bản sao của PDF.

Tên thư mục `src/lessons/` đã được owner duyệt trong manifest hiện hành. CSS class, DOM ID, tên export và tên fixture R2 giữ nguyên để tránh mở rộng thay đổi không cần thiết.

## Acceptance

Xem [ma trận](r2-acceptance-matrix.json). 17/17 bài, 240/240 bước và line mapping đối chiếu bằng unit test; không suy thành PASS hình ảnh, browser, toàn bộ regression hoặc release. Không thay giới hạn raw JS/CSS/WOFF2 174000/74500/175000 B. Không thêm dependency hay dịch vụ trả phí. Font, build, regression và visual QA còn mở. Giữ HOLD MERGE, C4 BLOCKED, P2.1 LOCKED, RIGHTS_NOT_VERIFIED, local config BLOCKED, GH DEFERRED, FC-8 LOCKED.

## Kiểm tra hình học nguồn

Oracle tĩnh trong `tests/fixtures/r2-reference.json` trích xuất từ SVG trong HTML đã pin, không từ renderer. Kiểm tra 17 nhóm hình học/nhãn đã chọn và cạnh cây/đồ thị, 15 chip nội dung/vị trí dọc. Chiều rộng chip, font, bố cục tổng thể, 34 screenshot, zoom và accessibility runtime còn mở. Không đồng nhất PASS primitive với fidelity 100%. Skip link chuyển đích tới main hiển thị theo chế độ; test DOM chưa chạy. Xem [baseline](../development-baseline.md#r2--kiểm-tra-hình-học-nguồn-10122026).

## Validation recovery — font và chip

Nguồn phân phối [Fontsource](https://github.com/fontsource/font-files/tree/8d43b4d24a9be5cb5e958cb21cc0345df7bb542f/fonts/variable) pin commit `8d43b4d24a9be5cb5e958cb21cc0345df7bb542f`; Inter và Noto Sans Mono đều OFL-1.1, wght 100–900, subset latin/vietnamese. 4 WOFF2 dự kiến 99084 B, tổng với font cũ 172104 B; metadata không thay kiểm binary, font thực tải, glyph hoặc raw build. Giữ font cũ và giấy phép; không thêm CDN. Chip dùng `getComputedTextLength` + 28 px inset, tối thiểu 60 px, đo lại khi hiển thị và font tải xong; fallback tĩnh khi chưa đo được. Chưa xác minh width reference hoặc fidelity runtime. 53/53 subset, 620/620 meta PASS.

## QA preparation — candidate chưa pin

Owner đã duyệt overlay QA độc lập 8A/0M/0D, không thuộc production tree. Giữ nguyên budgets và không tăng dependency. Chuẩn bị CSS font-face theo unicode-range upstream và helper offline kiểm sáu file trước khi chép; chưa áp dụng do thiếu exact binary. 19/19 self-test QA chỉ xác nhận guard/loopback fixture, không chứng minh Windows, browser, fidelity hoặc acceptance. Mọi ảnh runtime phải ghi receipt PNG lossless, viewport/DPR, geometry và hash; so sánh PDF/HTML và review riêng. Không pin candidate cuối hoặc publish cho đến khi đáp ứng điều kiện.

## Font Recovery — exact input đã tích hợp

6/6 exact byte, Git blob SHA-1 và SHA-256 PASS; 4 WOFF2 kiểm family, wght 100–900 và tập glyph tiếng Việt theo helper. Tổng WOFF2 source 172104/175000 B (còn 2896 B). CSS local @font-face đã tích hợp, font cũ giữ nguyên; runtime và dist chưa xác minh. Node 22.16.0: 60/60 R2 non-DOM, 131/131 design-token, 620/620 meta PASS; full attempt 1650 PASS / 86 lỗi import happy-dom, build vite not found. HOLD MERGE, chưa publish/CI/deployment. Xem [baseline](../development-baseline.md#r2--font-recovery-10122026).

## Tổ chức repository sau khi R2 đạt gate

Tuân theo [GH-01–09 trong roadmap](../roadmap.md#gh--github-repository-restructure-mở-rộng-phạm-vi-kế-hoạch): inventory → audit tham chiếu → đề xuất tổ chức → exact paths và approval → README/architecture/screenshots thật → metadata review → kiểm kê refs/evidence → verification. Không xóa hoặc di chuyển file khi chưa có approval riêng. Không thay dependency C4 → C5 → UI3 acceptance → GH → FC.

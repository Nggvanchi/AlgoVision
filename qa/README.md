# Quality Assurance — hướng dẫn và phạm vi

**HOLD MERGE.** Thư mục này chứa công cụ kiểm thử trình duyệt, không chứa unit test hay báo cáo đã nghiệm thu. Xem [test guide](../tests/README.md) và [evidence index](../docs/qa/README.md). Không chạy CI, dispatch hoặc thay đổi Vercel từ hướng dẫn này.

## Phân lớp

| Phạm vi | Vị trí | Trạng thái |
| --- | --- | --- |
| Unit, regression, DOM, CSS, security/meta | `tests/` | Chạy cục bộ khi đủ dependency; kết quả theo SHA |
| CI Windows, build, encoding, raw asset budget | [ci.yml](../.github/workflows/ci.yml) | Chỉ cập nhật ngưỡng raw budget theo owner approval; không kích hoạt trong review |
| C4 Browser QA Windows Preflight | [c4/](c4/) · [workflow](../.github/workflows/c4-browser-qa.yml) | BLOCKED; workflow pin và gate giữ nguyên |
| LAB-2 desktop | Branch `qa/lab-2-desktop`, ngoài bản source này | Historical FAIL; giữ nguyên evidence |
| R2 acceptance | [Ma trận 34 màn hình](../docs/design/r2-acceptance-matrix.json) | Browser và visual NOT VERIFIED; harness riêng chưa được cấp quyền |

## C4 — bản đồ công cụ hiện hành

| File | Trách nhiệm |
| --- | --- |
| [Run-Preflight.ps1](c4/Run-Preflight.ps1) | Điều phối runner, Chrome pin, tiến trình và cleanup |
| [Test-RendererToken.ps1](c4/Test-RendererToken.ps1) | Inventory và kiểm tra process token |
| [Test-TreeDiagnostics.ps1](c4/Test-TreeDiagnostics.ps1) | Kiểm tra chẩn đoán tree |
| [Read-CftSource.ps1](c4/Read-CftSource.ps1) | Thu thập nguồn CfT theo workflow đã pin |
| [Test-CftSource.ps1](c4/Test-CftSource.ps1) | Kiểm tra nguồn CfT |
| [preflight.mjs](c4/preflight.mjs) | Browser preflight và receipt PF-01–08 |
| [package.json](c4/package.json) · [package-lock.json](c4/package-lock.json) | Dependency riêng, playwright-core 1.65.1 |

Workflow gốc là hợp đồng thực thi: mode, approved SHA, runner, Chrome/CfT pin, provenance, quyền, bảo mật và cleanup. Không chạy các script tách khỏi workflow để thay cho evidence. Không sửa allowlist C4 hoặc bypass authentication/sandbox.

## R2 — kế hoạch khôi phục validation (owner approved planning only)

Đề xuất `qa/r2-desktop` từ candidate R2 cuối đã pin và duyệt publish riêng; đúng 8 file mới (workflow, manifest, harness, package/lock, hai file zoom extension, vercel.json chỉ tắt deployment branch QA). Không dùng candidate LAB-2 hoặc sửa workflow cũ. Runner chuẩn windows-2025, public, quyền contents:read, pin actions và dependencies, không cache/artifact storage, tối đa một lượt push-triggered theo approval riêng. Phải xác minh SHA/tree/inventory, exact diff, public/billing và Vercel branch deployment suppression trước khi ghi ref. Mọi gate chưa chạy giữ NOT VERIFIED; trực tiếp Preview cần approval riêng, không bypass. Chi tiết exact paths và candidate pin nằm trong manifest QA ngoài repo, không tự đưa QA file vào production.

## R2 — QA preparation đã được owner duyệt cục bộ

Overlay `qa/r2-desktop` đủ 8 file, tách khỏi production tree. Manifest giữ candidate HEAD/tree/inventory null, preflight fail-closed trước cài dependency nếu chưa pin, chưa đủ font SHA-256 hoặc sai event/ancestry/allowlist. Runner standard Windows 2025, 25 phút, creation push duy nhất, no rerun/dispatch, no cache/upload, sandbox bật. `node qa/r2/browser-qa.mjs self-test` chỉ kiểm guard và fixture loopback, đã đạt 19/19. Browser harness có các ca cho 17 topic, 240 step/line, chức năng tùy chỉnh có phạm vi, PNG 34 ảnh (tối đa 10 MiB raw) và native zoom. Chưa chạy, chưa có ảnh; các residual NV được báo rõ, không tự nghiệm thu R05/R07/R09/R11/R12. Approval publish/CI/deployment vẫn chưa có. Không thay C4.

## R2 — Font Recovery

6/6 exact byte, Git blob SHA-1 và SHA-256 PASS; 4 WOFF2 kiểm family, wght 100–900 và tập glyph tiếng Việt theo helper. Tổng WOFF2 source 172104/175000 B (còn 2896 B). CSS local @font-face đã tích hợp, font cũ giữ nguyên; runtime và dist chưa xác minh. Node 22.16.0: 60/60 R2 non-DOM, 131/131 design-token, 620/620 meta PASS; full attempt 1650 PASS / 86 lỗi import happy-dom, build vite not found. HOLD MERGE, chưa publish/CI/deployment. QA chưa có exact candidate HEAD/approval, guard vẫn chặn.

## Trình tự QA cho R2 (kế hoạch, chưa cấp quyền)

1. Xác minh SHA/tree, allowlist, dependency lock, asset budgets 200000/82000/175000 B (owner-approved R2 rebaseline 11/12/2026; historical CI giữ nguyên ngưỡng cũ và verdict cũ).
2. Chạy full regression, build, encoding, meta/security và test delta trên môi trường đủ dependency.
3. Browser QA thực tế: 17 chủ đề, 34 màn hình tại 1440 × 844, hai chế độ, theme, keyboard, reflow và native zoom 200%; không dùng screenshot giả hoặc CSS zoom.
4. Lưu receipt theo SHA, browser, viewport, DPR, theme, step, kết quả và blocker. Không lưu secrets hoặc ghi đè báo cáo lịch sử.
5. Owner review riêng; không merge cho đến khi đạt các gate tương ứng.

Xem [roadmap](../docs/roadmap.md) về dependency C4 → C5 → UI3 acceptance → GH → FC. QA R2 không mở khóa hoặc thay thế C4.

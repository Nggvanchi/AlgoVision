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

## Phase 7

Kiểm exact source tree, asset manifest, runner và browser provenance. Đo cold Dashboard, thao tác bàn phím, pointer/touch, zoom 200%, reflow, contrast và giảm chuyển động. Lưu verdict cùng SHA, trình duyệt và phạm vi xác minh. [Roadmap Phase 7](../docs/roadmap.md#8-phase-7--final-qa--integration)

[Hướng dẫn tại baseline R2](https://github.com/Nggvanchi/AlgoVision/blob/e3243bde578936925d6d8acd99bd1f31db9580fd/qa/README.md) giữ kế hoạch cũ, receipt và các finding. Duy trì C4 và LAB-2 trong chuỗi release. CfT REJECTED giữ nguyên verdict trước đó.

# Chỉ mục bằng chứng QA

Đây là chỉ mục, không phải biên bản nghiệm thu mới. Báo cáo thuộc đúng commit, tree, deployment, browser và thời điểm được ghi trong từng receipt.

| Hồ sơ | Nguồn | Phạm vi / trạng thái |
| --- | --- | --- |
| UI v2.3 closeout, 18/11/2026 | [Markdown](ui-v2-3-closeout-2026-11-18.md) · [JSON](ui-v2-3-closeout-2026-11-18.json) | Giữ nguyên verdict tại biên bản |
| LAB-1 | [Baseline](../development-baseline.md#lab-1-completion--desktop-only) | 2581/2581 regression, 620/620 meta lịch sử; không phải R2 |
| LAB-2 | [PR #174](https://github.com/Nggvanchi/AlgoVision/pull/174) · [Windows run 48474811938](https://github.com/Nggvanchi/AlgoVision/actions/runs/48474811938) | Candidate `2293238cb16a`, QA head `83af5db42a63`, 36 PASS / 6 FAIL / 10 NOT VERIFIED theo biên bản trước; không ghi đè |
| R2 | [Contract](../design/r2-contract.md) · [Acceptance matrix](../design/r2-acceptance-matrix.json) | Local partial; 33/33 test không cần DOM, 620/620 meta. Full attempt 1623 PASS / 86 lỗi import. Visual, browser, build và full regression chưa nghiệm thu |
| R2 source geometry | [Baseline](../development-baseline.md#r2--kiểm-tra-hình-học-nguồn-10122026) · [Ma trận](../design/r2-acceptance-matrix.json) | Primitive 17/17, chip 15/15 chữ/vị trí, 51/51 subset, 5/5 mutation; full regression, build, font và runtime chưa nghiệm thu |
| C4 | [QA guide](../../qa/README.md) · [Backlog](../backlog.md) | BLOCKED; security gates nguyên trạng |

R2 Validation Recovery Planning: 53/53 non-DOM, 620/620 meta PASS; font provenance metadata và QA plan đã chuẩn bị. Không có CI run hoặc ảnh mới. [Baseline](../development-baseline.md#r2--validation-recovery-planning-10122026) · [QA guide](../../qa/README.md).

R2 QA Preparation: overlay độc lập 8A, 19/19 self-test guard/HTTP fixture PASS; production subset 53/53 và meta 620/620 chạy lại PASS. Không có browser/CI/deployment hoặc PNG runtime mới. [Baseline](../development-baseline.md#r2--qa-preparation--candidate-finalization-10122026) · [QA guide](../../qa/README.md).

R2 Font Recovery: 6/6 exact byte, Git blob SHA-1 và SHA-256 PASS; 4 WOFF2 kiểm family, wght 100–900 và tập glyph tiếng Việt theo helper. Tổng WOFF2 source 172104/175000 B (còn 2896 B). CSS local @font-face đã tích hợp, font cũ giữ nguyên; runtime và dist chưa xác minh. Node 22.16.0: 60/60 R2 non-DOM, 131/131 design-token, 620/620 meta PASS; full attempt 1650 PASS / 86 lỗi import happy-dom, build vite not found. HOLD MERGE, chưa publish/CI/deployment. [Baseline](../development-baseline.md#r2--font-recovery-10122026).

## Quy ước receipt mới

Mỗi receipt tương lai cần: `scope`, `head`, `tree`, `deployment` nếu áp dụng, `runId`/`attempt`, OS/browser/viewport/DPR, lệnh thực thi, kết quả từng gate, artifact path/byte/SHA-256, blocker và verdict. Không điền giá trị chưa xác minh bằng 0 hoặc PASS. Raw logs/screenshot lưu ngoài repo trước khi xét exact allowlist; không commit credentials, profile, `node_modules`, `dist` hoặc log tạm.

Không đổi verdict, tên, heading hay nội dung hai file closeout lịch sử. Xem [baseline](../development-baseline.md) để tra số đo, [roadmap](../roadmap.md) để tra gate, [backlog](../backlog.md) để tra phần chưa đạt.

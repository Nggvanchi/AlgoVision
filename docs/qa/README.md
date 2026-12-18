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

## R2 Windows CI — 11/12/2026

**Checkpoint 11/12/2026 — R2 Windows CI và Asset Budget Recovery (local partial, HOLD MERGE).** [Run 48660249922](https://github.com/Nggvanchi/AlgoVision/actions/runs/48660249922), job 149558922598, attempt 1; candidate `7864967781780cd6e2e1ed2591a1bf4a20fec279`, QA `82013c78b06182a828a4ba6c615c90ba8c2c2a89`. Frozen install, 2646/2646 tests, encoding 319 file và build lần 1 PASS; bước 9 FAIL JS 198770/174000 B, CSS log khoảng 79750/74500 B; WOFF2 source 172104 B, dist NV. Không có build lần 2, browser hoặc ảnh runtime. Giữ nguyên run và branch QA lịch sử; R01 PASS, R10 FAIL, 10 gate NV. Dependency khôi phục trên Windows, không phải môi trường cục bộ.

Local budget refactoring: rút gọn catalog/knowledge, bỏ lặp map dòng mã giả và adapter/menu dư thừa; 71 module JS reachable giảm source 411610 → 407078 B (không phải Vite bundle), CSS 108420 B giữ nguyên. Toàn bộ 240 bước, metadata, mã giả, narration và primitive có cùng SHA-256 theo oracle candidate; thêm một test, không bỏ test. Local 192/192 subset (61 R2 + 131 token), 620/620 meta, full attempt 1651 PASS / 86 lỗi môi trường happy-dom; Vite chưa có, build mới NV. Gộp CSS thử nghiệm bị test hiện hành từ chối và đã hoàn nguyên; không nới test. Cần tối ưu kiến trúc shell/template và CSS theo cascade, đo lại toàn bộ raw dist, không dùng code splitting để lách budget. QA diagnostics/self-test sửa ở đề xuất độc lập, chưa publish; manifest fail closed, branch mới chỉ là đề xuất, không rerun CI cũ. Giữ budget 0 đồng, C4/GH/FC và HOLD MERGE.

## Quy ước receipt mới

Mỗi receipt tương lai cần: `scope`, `head`, `tree`, `deployment` nếu áp dụng, `runId`/`attempt`, OS/browser/viewport/DPR, lệnh thực thi, kết quả từng gate, artifact path/byte/SHA-256, blocker và verdict. Không điền giá trị chưa xác minh bằng 0 hoặc PASS. Raw logs/screenshot lưu ngoài repo trước khi xét exact allowlist; không commit credentials, profile, `node_modules`, `dist` hoặc log tạm.

Không đổi verdict, tên, heading hay nội dung hai file closeout lịch sử. Xem [baseline](../development-baseline.md) để tra số đo, [roadmap](../roadmap.md) để tra gate, [backlog](../backlog.md) để tra phần chưa đạt.

Ảnh do owner cung cấp ở mốc MC4: [Dashboard](../images/dashboard.webp) và [Visualizer](../images/visualizer.webp). [SHA-256 và phạm vi evidence](../development-baseline.md#mc--evidence-mc2mc3).

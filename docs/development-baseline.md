# Baseline phát triển AlgoVision

Tài liệu ghi số liệu lịch sử theo từng mốc. Khi cần xác nhận trạng thái ở một SHA khác, chạy lại các lệnh tương ứng trên môi trường của SHA đó.

## Phase 6 / CL-02 — Candidate kiểm định cục bộ

BASE CL-01: tree `b6f055fd97d8a42c84c55ed3dda0261be63d9df6`, 417 file và 2.896 ca. CL-02 dùng chung validation và trace bounds, đồng thời tổ chức test theo chức năng và tái sử dụng fixture cho các ma trận điều hướng. Hồ sơ CL-02 ghi exact tree, mapping, coverage và recovery replay.

Build Cloud: 348.783 B JS, 97.443 B CSS, 172.476 B WOFF2, tổng dist 1.056.050 B. Giữ nguyên phương pháp tính và hard budgets. Browser QA và cold Dashboard thực tế tiếp tục ở Phase 7. HOLD MERGE.

## Phase 6 / CL-01 — Local technical baseline

BASE FX-D `909b2f5e6b4519a99a9a6492399afae7e139c84a`, 426 file. CL-01 giữ 42 chủ đề, 168 mã tham khảo, 240 reference snapshot và các guard. Candidate dùng chung helper trạng thái/controls, gộp các ca Dashboard trùng setup và thay bản spec trùng bằng link Git bất biến. Quyền xóa remote tiếp tục thuộc Phase 8.

| Raw asset (B) | FX-D | CL-01 | Trần |
| --- | ---: | ---: | ---: |
| JS | 349983 | 349185 | 350000 |
| CSS | 97460 | 97443 | 140000 |
| WOFF2 | 172476 | 172476 | 175000 |
| Total dist | 1057267 | 1056452 | 1200000 |

Coverage, đối chứng, patch và candidate tree nằm trong evidence CL-01. Browser QA và cold Dashboard thực tế giữ Phase 7. HOLD MERGE.

## Phase 5 / FX-C — Local technical baseline (13/12/2026)

**Checkpoint Phase 5 / FX-C — LOCAL TECHNICAL PASS, HOLD MERGE.** FX-B là baseline chính. Đối chiếu FX-A riêng để tiếp nhận quyền sở hữu inert, trả focus khi đổi breakpoint và heading của nội dung. FX-07 giữ preview tách snapshot, dừng timer trước khi tua và chỉ commit theo hành vi timeline đã duyệt. FX-08 đồng bộ phản hồi inline và lỗi input. FX-09 chia sẻ pointer capture cho Graph cũ và Graph có trọng số, giữ tọa độ riêng với topology và trace. Targeted 634/634; full regression 2.897/2.897, giữ 2.884 test identity; security/meta 620/620. Reference R2 17/240/34 và 168 ví dụ mã giữ nguyên. Build, encoding và hard budgets PASS. JS/CSS/WOFF2/dist 349.794/95.609/172.476/1.055.227 B; replay HTTP Dashboard 740.198 B. Browser QA và cold Dashboard thực tế chuyển Phase 7. FX-D, Deep Repository Cleanup, Final QA, release gates và main-only giữ nguyên.

Trần AV2 giữ nguyên. JS còn 206 B. Cold Dashboard trên browser NOT VERIFIED.

## Phase 4 / LE-C — Local technical baseline (13/12/2026)

**Checkpoint Phase 4 / LE-C — LOCAL TECHNICAL PASS, HOLD MERGE.** Trên exact LE-B. Targeted 912/912; regression 2.873/2.873, giữ đủ 2.866 danh tính ca LE-B; meta/security 620/620. LE-08 cung cấp 168 ví dụ C/C++/Java/Python viết cho 42 chủ đề, 520 lượt fixture kiểm bằng toolchain có sẵn. LE-09 dùng topic ID để dẫn tới kiến thức tiên quyết, khái niệm liên quan, cặp so sánh tương thích và bài tiếp theo. LE-10 có năm lộ trình bao phủ catalog, theo thứ tự kiến thức tiên quyết. Giữ nguyên reference R2: 17 bài, 240 snapshot và 34 trang. Build, encoding và raw budget PASS. JS/CSS/WOFF2/dist: 347.684/90.158/172.476/1.046.559 B. Replay HTTP tám đường dẫn Dashboard: 731.530 B. Phase 4 LOCAL TECHNICAL COMPLETE. Browser QA AV2-D–J/LE-A–C và cold Dashboard thực tế giữ Phase 7. Phase 5 gồm FX-01–FX-12 và Overlay Taskbar theo hợp đồng đã duyệt. Deep Repository Cleanup, main-only và phê duyệt riêng cho remote cleanup giữ nguyên.

Trần AV2 JS/CSS/WOFF2/dist/Cold Dashboard giữ 350.000/140.000/175.000/1.200.000/1.000.000 B. Cold Dashboard trên browser NOT VERIFIED. Bundle phấn đấu dưới 330.000 B JS chưa đạt.

## R2 — Windows CI và Asset Budget Recovery (11/12/2026)

**Checkpoint 11/12/2026 — R2 Windows CI và Asset Budget Recovery (local partial, HOLD MERGE).** [Run 48660249922](https://github.com/Nggvanchi/AlgoVision/actions/runs/48660249922), job 149558922598, attempt 1; candidate `7864967781780cd6e2e1ed2591a1bf4a20fec279`, QA `82013c78b06182a828a4ba6c615c90ba8c2c2a89`. Frozen install, 2646/2646 tests, encoding 319 file và build lần 1 PASS; bước 9 FAIL JS 198770/174000 B, CSS log khoảng 79750/74500 B; WOFF2 source 172104 B, dist NV. Không có build lần 2, browser hoặc ảnh runtime. Giữ nguyên run và branch QA lịch sử; R01 PASS, R10 FAIL, 10 gate NV. Dependency khôi phục trên Windows, không phải môi trường cục bộ.

Local budget refactoring: rút gọn catalog/knowledge, bỏ lặp map dòng mã giả và adapter/menu dư thừa; 71 module JS reachable giảm source 411610 → 407078 B (không phải Vite bundle), CSS 108420 B giữ nguyên. Toàn bộ 240 bước, metadata, mã giả, narration và primitive có cùng SHA-256 theo oracle candidate; thêm một test, không bỏ test. Local 192/192 subset (61 R2 + 131 token), 620/620 meta, full attempt 1651 PASS / 86 lỗi môi trường happy-dom; Vite chưa có, build mới NV. Gộp CSS thử nghiệm bị test hiện hành từ chối và đã hoàn nguyên; không nới test. Cần tối ưu kiến trúc shell/template và CSS theo cascade, đo lại toàn bộ raw dist, không dùng code splitting để lách budget. QA diagnostics/self-test sửa ở đề xuất độc lập, chưa publish; manifest fail closed, branch mới chỉ là đề xuất, không rerun CI cũ. Giữ budget 0 đồng, C4/GH/FC và HOLD MERGE.

## R2 — Font Recovery (10/12/2026)

6/6 exact byte, Git blob SHA-1 và SHA-256 PASS; 4 WOFF2 kiểm family, wght 100–900 và tập glyph tiếng Việt theo helper. Tổng WOFF2 source 172104/175000 B (còn 2896 B). CSS local @font-face đã tích hợp, font cũ giữ nguyên; runtime và dist chưa xác minh. Node 22.16.0: 60/60 R2 non-DOM, 131/131 design-token, 620/620 meta PASS; full attempt 1650 PASS / 86 lỗi import happy-dom, build vite not found. HOLD MERGE, chưa publish/CI/deployment. Kết quả có phạm vi, không thay historical verdict.

## R2 — QA Preparation & Candidate Finalization (10/12/2026)

Node 22.16.0: chạy lại 53/53 R2 non-DOM, 620/620 security/meta PASS. Overlay QA 8A riêng: 19/19 self-test PASS, gồm negative guards, kiểm inventory/hash và HTTP loopback fixture, không phải browser runtime. Workflow YAML parse và syntax Node PASS; candidate chưa pin, không có CI hoặc ảnh runtime. Fontsource binary vẫn không truy xuất được; helper kiểm byte/git blob/SHA-256/fvar/cmap/OFL trước khi tích hợp, missing-input guard đã từ chối ghi. Full regression và build chưa chạy vì thiếu dependency. R11 Preview và R12 owner acceptance còn NV. HOLD MERGE.

## R2 — validation recovery planning (10/12/2026)

Node 22.16.0: 53/53 R2 non-DOM PASS (hai test mới đo chip), 620/620 meta PASS. Mutation padding 28→14 bị phát hiện (2 test FAIL); đã khôi phục source. SVG text measurement có fallback khi ẩn/không có geometry; listener font load được tháo khi unmount. Browser chưa chạy. Fontsource commit `8d43b4d24a9be5cb5e958cb21cc0345df7bb542f` công bố 4 WOFF2 tổng 99084 B; cộng 73020 B cũ dự kiến 172104/175000 B. Chưa kiểm byte/SHA-256 của binary hay build. Full regression và build vẫn BLOCKED theo dependency; không suy từ subset. QA chỉ lập kế hoạch; no push/CI/deployment. Giữ mọi số liệu lịch sử bên dưới.

## R2 — kiểm tra hình học nguồn (10/12/2026)

Đối chiếu SVG tham chiếu từ HTML đã pin SHA-256: 17/17 chủ đề đạt kiểm tra phần tử mô phỏng đã chọn (tọa độ, kích thước, fill/stroke, độ dày viền và nhãn); các cạnh BST/Graph/BFS/DFS cũng khớp. 15/15 chip khớp chữ và tọa độ dọc; chiều rộng chip vẫn là ước lượng, sai khác lớn nhất 79,34375 px tại Binary Search. Đây là so sánh primitive, không phải ảnh render hay pixel diff. 18 test mới không cần DOM, R2 subset 51/51 PASS, meta 620/620 PASS, 5/5 mutation bị phát hiện. Full attempt 1641 PASS / 86 lỗi import happy-dom, đúng danh sách lỗi trước; build lỗi vite not found. Test DOM mới cho skip link giữa bài mẫu/custom đã viết nhưng chưa chạy. npm registry lỗi EAI_AGAIN; trình duyệt có managed policy chặn URL, probe khởi động không hoàn tất, không bypass. Font variable và raw bundle budget chưa xác minh. Giữ HOLD MERGE; visual 0/34 verified.

## R2 — tổ chức lại (triển khai cục bộ, 10/12/2026)

Manifest 84M/35A/0D đã được owner duyệt. Test R2 không cần DOM: 33/33 PASS; security/meta 620/620 PASS. Node.js 22.16.0 full attempt: 1709 kết quả, 1623 PASS, 86 lỗi import happy-dom, cùng danh sách lỗi với bản review trước. Không suy thành full regression PASS. `npm run build` lỗi `vite: not found`; pnpm chưa có. Font, raw asset budget và visual/browser NOT VERIFIED. Không có CI/deployment mới; giữ trần 174000/74500/175000 B. Receipt và raw logs lưu ngoài repo. Không thay baseline LAB-1. Xem [test guide](../tests/README.md) và [QA evidence index](qa/README.md).

## LAB-1 Completion — Desktop Only

- BASE `76b35ccd514a6144a5af146eeec225d166a043ca`, tree `3347506b67bc8ecc7705288b45a4c86efd60d054`. [Windows CI #48456557693](https://github.com/Nggvanchi/AlgoVision/actions/runs/48456557693) của BASE ghi 2642/2642 PASS. Cloud chạy lại BASE đạt 2642/2642.
- Candidate Completion chạy Cloud 2581/2581, fail/cancel/skip/todo đều 0; meta 620/620. Ngoại lệ Desktop Only nghỉ 63 identity mobile chuyên biệt và thêm 2 identity cho khuyến nghị không chặn điều hướng và khả năng bỏ qua. Các test chuyển đổi giữ mục tiêu desktop, keyboard, focus, layout hoặc guard còn hiệu lực.
- Build Cloud 157409/66669/73020 B raw JS/CSS/WOFF2, dưới trần 174000/74500/175000 B. Hai build khớp 13/13 asset theo path, byte và SHA-256; bốn font giữ nguyên.
- Kết quả DOM và CSS có phạm vi tự động. Zoom 200% và reflow trên trình duyệt thật của candidate còn chờ xác minh.

## LAB-1 — Candidate AlgoVision Lab

- BASE PR #174 `d50f2e513b7013d63cd49c8def1222e2270cabb6`, tree `dcd4b980982c37c09347f5f51e2c9cfe6d35323d`, 284 file. BASE Cloud/Windows 2629/2629, security/meta 620/620. [Windows CI #48380329102](https://github.com/Nggvanchi/AlgoVision/actions/runs/48380329102)
- BASE 157537/67687/73020 B raw theo thứ tự JS/CSS/WOFF2. Candidate Cloud 161026/68457/73020 B. Trần hiện hành 174000/74500/175000 B. Bốn font WOFF2 giữ nguyên byte và SHA-256. Số liệu và verdict nghiệm thu runtime theo từng Preview ở [backlog](backlog.md#việc-còn-mở).
- Regression Cloud 2642/2642, đủ 2629 identity BASE và 13 test bổ sung. Security/meta 620/620, fail/cancel/skip/todo đều bằng 0. Hai build Cloud khớp 13/13 asset theo path, byte và SHA-256.
- FINAL-2 giữ HOLD lịch sử (5 PASS, 0 FAIL, 5 NOT VERIFIED) và phạm vi browser 12/12 workspace. LAB-2 chờ nghiệm thu theo research.

## UI5-FINAL-1 — Budget đã duyệt

- HEAD đầu vào `b6afb5b4ca706461fde873518459ee33f21a029a`, tree `ce59c3d9eaebc4218ec496a40840dba5c59362a0`, 284 file. Raw JS/CSS/WOFF2 lần lượt 156938/64984/73020 B. Regression đầu vào 2627/2627.
- Trần candidate PR #174 tăng từ 157000/65000/175000 lên 174000/74500/175000 B. Build Cloud đo 157537/67687/73020 B. Khoảng dự phòng xấp xỉ 10% cho JS/CSS. CI tiếp tục kiểm tổng byte của các asset tương ứng và bổ sung SHA-256 cho từng WOFF2 trong output.
- Giữ P5c 2 PASS, 3 FAIL, 3 NOT VERIFIED tại HEAD đầu vào. Runtime và Visual Fidelity của candidate chờ UI5-FINAL-2.

## BASE Studio Foundation

RC đã đóng trong phạm vi kỹ thuật và desktop. BASE `29053a6c7cd73154108324b0c1472e5519b8ba6c`, tree `53873df81c72a12d6c414deb5a0f1c704d9ba2f5`. Inventory 284, regression 2623/2623. Raw JS/CSS/WOFF2 156227/64296/73020 B, trần 157000/65000/175000 B. [RC #173](https://github.com/Nggvanchi/AlgoVision/pull/173)

## BASE UI5-P4

| Hạng mục | Giá trị |
| --- | --- |
| Commit / tree | `9e7126db9d051f9c948a231a83d0cb263a575de0` / `7aa77f8cdda8f53848248b6256085cb33d74c342` |
| Inventory / regression | 283 paths / 2623 test PASS |
| Raw JS/CSS/WOFF2 | 156239 / 64296 / 73020 B |
| Trần JS/CSS/WOFF2 | 157000 / 65000 / 175000 B |

[PR #172](https://github.com/Nggvanchi/AlgoVision/pull/172) · [CI main](https://github.com/Nggvanchi/AlgoVision/actions/runs/48275159775). Owner nghiệm thu production có giới hạn. Số đo gắn với BASE trong bảng.

<details>
<summary>Receipt và kết quả theo mốc lịch sử</summary>

## UI5-P2 — Bento Visual Foundation: nghiệm thu và closeout (08/12/2026)

- BASE `012b76d834a1569ec9e128f9d3b26ed4fd7db294`, HEAD `3bd03cb8fbfa15b1884aea0689f82cc116600573`; [PR #167](https://github.com/Nggvanchi/AlgoVision/pull/167) MERGED tại `a7231453d211a728ea33b8b5b7f85a5d84a8af57`, ordered parents BASE/HEAD, tree `c22c96be95d8ed1889987d8df523bdf51a48ce73`. Branch `feat/ui5-dashboard-bento` giữ nguyên; inventory 282, integrity 279/279, 2M/1A/0D +180/-4.
- P2A exact patch 5023 B SHA-256 `1529029cad53af342cae06fc1c035fca381e405e8883977847732217d1e9c0c6`, tree `600d3434b1d8b9b875222a98d1dd5ac80d2778ce`; targeted 327/327, full 2605/2605, thêm 2 test, hai build 13/13 asset theo evidence Codex Cloud. CSS 58470 B dưới limit cũ 30 B. [CI #47902864241](https://github.com/Nggvanchi/AlgoVision/actions/runs/47902864241) SUCCESS.
- P2D lịch sử 4 PASS/2 FAIL/2 NOT VERIFIED, B03/B05 FAIL do contrast CTA Dark và featured card border; B01/B07 NV. R1 exact patch 6984 B SHA-256 `92c43ed351351cb0790c24c6d4f32927447e6f45e472d3719180933b6de43ab7`, tree `374d9d5aaa64fb1895b80fec7984c55ec0fd6381`, 2M/0A/0D +109/-1; targeted 399/399, full 2607/2607, giữ 2605 test identity, thêm 2 RED → GREEN; hai build 13/13 theo evidence. CSS 58559 B vượt limit cũ 59 B, không che budget FAIL lịch sử.
- Owner duyệt R1-BD: CSS limit 58500 → 65000 B; workflow chỉ đổi giá trị limit, giữ cơ chế đo, permissions và security gates. Combined tree như trên; không đổi JS/WOFF2 byte/hash theo evidence. [CI PR #47975274620](https://github.com/Nggvanchi/AlgoVision/actions/runs/47975274620) checkout `6c170a99192c18a054b2ddabc4a45e7286f9fb50` và [CI main #47985201513](https://github.com/Nggvanchi/AlgoVision/actions/runs/47985201513) exact merge SHA: Windows SUCCESS attempt 1 mỗi run, regression 2607/2607, fail/cancel/skip/todo 0/0/0/0, build và encoding 282/282 PASS.
- JS `assets/index-DjDEk_GH.js` 156239 B SHA-256 `17d542dc5dc8b9c0b4c467ed4950948e98f191b9d5da873493b84eb5e6e9be17`; CSS `assets/index-CFw8LqKV.css` 58559 B SHA-256 `dae0dd1039fb467c3127f94ac37bea1c47c8fd8f5f800b1656a2ebc8824fe644`; PR/main parity 2/2. WOFF2 73020 B từ Git tree; trần 157000/65000/175000 B, headroom 761/6441/101980 B. Không suy thành full asset parity Windows hoặc browser response hash PASS.
- R2 Preview `dpl_3xChZ9hMzLs4t9g8b3Z9N6N3mvPb`: 7 PASS/0 FAIL/1 NOT VERIFIED (R01), contrast 38/38, độc lập 124/124 tỷ lệ, navigation 17/17 theo evidence. B03/B05 đã khắc phục trên candidate mới; không nâng P2D lịch sử.
- P2Ec Production `dpl_Cyo55tLrc7FvscQjShTRodv5LuUd`, [alias](https://algo-vision-gamma.vercel.app), READY exact source merge SHA. Một phiên/một lượt mở theo báo cáo Work, Chrome CDP (version NV), 1363 × 936 CSS px, DPR 1; 6 PASS (S02–S07)/0 FAIL/1 NOT VERIFIED (S01 response byte/hash và deployment ID từ response). Contrast 16/16, đối chiếu độc lập 42/42 tỷ lệ từ CSV, navigation 17/17. Bốn ảnh WEBP đã đọc và hash ở evidence review; không dùng ảnh thay phép đo.
- Production CTA Dark border 7.130–7.258:1, chữ normal/hover 4.677/4.909:1; card border Light/Dark 3.414/5.116:1, focus 6.695/9.626:1. Bubble Sort 106 bước, 1×, index 3 → 3 và 12 giá trị giữ nguyên sau 2.344 s, tick quan sát 691/644/660 ms; Paused theo báo cáo. Sidebar 256 → 72 → 256 px, clientWidth = scrollWidth = 1348 px; console extension 1 → 120, 0 app-origin/unknown trong log thu được. Không chạy browser độc lập.
- Owner scoped acceptance chỉ cho Bento Visual Foundation. Giữ System Dark preference, narrow viewport, screen reader, cross-browser, SVG glyph bounding box residual, browser provenance đầy đủ, DEP0190 và các giới hạn trong [backlog](https://github.com/Nggvanchi/AlgoVision/blob/e3243bde578936925d6d8acd99bd1f31db9580fd/docs/backlog.md#ui5-p2--residual-v%C3%A0-prototype-fidelity-08122026). Không thay MA/C4 hoặc release verdict.
- Prototype Fidelity Contract đã được owner duyệt: `AlgoVision-UI4-D2R3(2).html`, 679642 B, SHA-256 `a1effd34c75578fb97aded3efbc1d304c762612e71cf627648f1355de97094a9`, After là visual reference; xem [roadmap](https://github.com/Nggvanchi/AlgoVision/blob/e3243bde578936925d6d8acd99bd1f31db9580fd/docs/roadmap.md#prototype-fidelity-contract-owner-approved). Chưa đối chiếu ảnh render trực tiếp, P3A/P3B chưa triển khai.
- P2Ed chỉ tài liệu. P2 CLOSED — SCOPED TECHNICAL ACCEPTANCE khi PR closeout merge và hậu kiểm PASS. Giữ mọi historical verdict, C4 BLOCKED, P2.1 LOCKED, local config BLOCKED, RIGHTS_NOT_VERIFIED, GH PLANNED/DEFERRED và dependency release; không tác động laptop, ngân sách bổ sung 0 đồng.

## MA — Shared Lifecycle Helper: nghiệm thu và closeout (08/12/2026)

- BASE `29feed92d2e1c11560cddf4db67881bb747ae0c8`, HEAD `60d0121a26edfee416cbd995852047c1effe3520`; [PR #165](https://github.com/Nggvanchi/AlgoVision/pull/165) MERGED tại `3b70e72f7d2db2badccd57f87fc8fe887bb51cac`, ordered parents BASE/HEAD, tree `d649aacc9f28a9965a7c91b5c80ed97ed6c968b7`. Branch `refactor/ma-shared-lifecycle` giữ nguyên.
- Exact patch 7151 B SHA-256 `f07824d0ddec763d7db944a5b61b6ffca71ca2e7d83d35a0077ad38a0dbe7964`; 6M/0A/0D +17/-33, 11 hunks, inventory 281, integrity 275/275; exact apply qua tái dựng patch/blob/tree bằng GitHub API, không full checkout git apply. Không sửa test/config/workflow/dependency.
- Codex Cloud evidence: MA-C01 targeted 428/428, full 2603/2603, 2603 test identity, 35 sự kiện/25 checkpoint lifecycle parity, hai build 13/13 asset parity; E01–E10 PASS theo báo cáo. MA-C02 targeted 271/271, full 2602/2603 REJECT E05, bundle/build parity NOT RUN. MA-C03/C04 DEFERRED, combined NOT RUN.
- Evidence ZIP SHA-256 C01 `6111502ca8150be5820101580e140a6fb4186d495595edb968d550abc54e8489`, C02 `02523034ead35bbad45d314a7ab105236b0155800da77711ebb2ba4728381c1a`; evidence review trước publish, asset binary chưa hash độc lập từ ZIP.
- [CI PR #47876536676](https://github.com/Nggvanchi/AlgoVision/actions/runs/47876536676) checkout `71fd7d9be660ee506143f37f837a1bc08e7242e8` và [CI main #47884246100](https://github.com/Nggvanchi/AlgoVision/actions/runs/47884246100) checkout exact merge SHA, tree trên; Windows SUCCESS attempt 1 mỗi run, 2603/2603, fail/cancel/skip/todo 0/0/0/0, build, encoding 281 và raw budget PASS; Ubuntu Actions NOT RUN.
- JS `assets/index-UN8OlvlE.js` 156239 B SHA-256 `17d542dc5dc8b9c0b4c467ed4950948e98f191b9d5da873493b84eb5e6e9be17`; CSS `assets/index-D6DKrZrN.css` 58192 B SHA-256 `5bdf3476b7fc8da9bfbdf5fe9cbc58ca12712405770c8a70547e507eab132bcd`; PR/main byte/hash parity 2/2. WOFF2 73020 B từ Git tree. Trần 157000/58500/175000 B; dư 761/308/101980 B; JS giảm 264 B, CSS/WOFF2 không đổi.
- Preview `dpl_BJXofCsrVHSC7HWJxVpZW7dDsmxn` READY đúng HEAD. P4/R1 BLOCKED 0/10 VERIFIED mỗi phiên; R2 7 PASS, 0 FAIL, 3 NOT VERIFIED (L01/L02/L03), owner scoped acceptance; pause 5/5, Resume đầy đủ 3/5, giữ chọn lại Sorting/Searching của BASE.
- P5c Production `dpl_8xnfZvJYYmTiNCBykt4FzPzL3ZTD`, [alias](https://algo-vision-gamma.vercel.app), READY đúng source merge SHA; 6 PASS (S02–S07), 0 FAIL, 1 NOT VERIFIED (S01 response byte/hash và deployment ID từ response); metadata server PASS, tên bundle và font family khớp theo báo cáo. Một phiên/một lượt mở, Chrome CDP (version NOT VERIFIED), viewport 1363 × 936 CSS px, DPR 1; console extension 1 → 134, 0 app error/warning trong log theo báo cáo.
- P5c pause index 3 → 3 sau 2.288/2.279/2.318/2.297/2.289 s (Sorting/Searching/BST/Hash/Graph), tốc độ 1×, tick 629–677 ms; Resume tick đầu 3 → 4 cho BST/Hash/Graph. Graph Next/Previous/Seek/Resume/Pause/Reset, state isolation và BFS/DFS routing PASS; desktop overflow cấp trang 6 màn, focus 2px. Không chạy browser độc lập; không nâng R2 verdict hoặc suy ảnh thành timer evidence.
- Receipt sáu JPEG (1348 × 926 px) đọc được, byte/hash tính độc lập tại ChatGPT; không có ảnh Hash Table riêng trong receipt, Hash evidence theo báo cáo. Kích thước ảnh không thay viewport CSS đo được.

| Screenshot nhận được | Bytes | SHA-256 |
|---|---:|---|
| `1C876215-9FD6-458A-BD5A-FF249CAE09BF.jpeg` | 240890 | `487dc764ae26907e548ed8258043c9a3afaa4e898ad3403bb0674da010127a2f` |
| `911043A3-E118-470A-9D4F-6670329D5CCD.jpeg` | 170339 | `0e3d4201c7defcda29b425fae1f51ce19bc579d68fa1148cf92702214ba03d00` |
| `MA-P5c-02-bst-paused.jpg` | 62978 | `74be376913965ab97a8a3c05ff1a69e1e354a1f9e26c548e5526445e7f701db2` |
| `MA-P5c-06-light.jpg` | 102887 | `1944213974ef844cbd56a995648db24760be7b17cee6acb58f439df3ae6836b8` |
| `MA-P5c-05-graph-dfs-global-search.jpg` | 100649 | `5193f9bfe0fb974103110f4742d26d286d2128eae2cc90befc78e0f18e231e4e` |
| `MA-P5c-01-production-dashboard.jpg` | 97744 | `8cb15445f66b478cd5c282da7414c5ad6fa96f9b10148e1c1a1fa5364668dbd6` |

- Giữ B12 AV2-NAV NOT VERIFIED, B12 riêng Matrix, B04/B05 FAIL, B08 NOT VERIFIED riêng Typography, T04 PARTIAL, J09 riêng BR-C01, BR deferred/combined NOT RUN, academic 40/40 OP phạm vi cũ, C4 BLOCKED, P2.1 LOCKED, local config BLOCKED, RIGHTS_NOT_VERIFIED; exact listener/timer count, response hashes, mobile, exact Chrome version, screen reader, cross-browser, thiết bị thật, zoom 200%, deep C4, Ubuntu Actions, Windows production WOFF2/parity 13 assets, performance/memory/billing NOT VERIFIED; DEP0190 chưa điều tra.
- P5d docs-only; MA CLOSED — SCOPED TECHNICAL ACCEPTANCE chỉ khi owner chấp nhận P5c, closeout merge và hậu kiểm PASS. Không kế thừa smoke sang deployment docs-only; UI5 và GH mở rộng chỉ kế hoạch, không cấp quyền triển khai. Ngân sách bổ sung 0 đồng.

## AV2-NAV — Structure Navigation: nghiệm thu và closeout (07/12/2026)

- BASE `e9c442ed5682ea5b767473e36c7fecdfd1117a9c`; HEAD `834bba11ce2f3c8daa0430ae84fa513a5b42f8da`; [PR #163](https://github.com/Nggvanchi/AlgoVision/pull/163) MERGED tại `e9d100bc9c41382a938559658742dff0b9363fd4`, ordered parents BASE/HEAD, tree `bf39cd1f0d1df3c15911ccc81a2a1318a41df002`; branch `feat/av2-nav` giữ nguyên.
- Exact patch 58369 B, SHA-256 `a58fccd3ae605fe88df8e1ea3f311614e069956ad29262cb5cf3245200fcbff0`; 20M/0A/0D +227/-174, 2 production (`public/templates/app.html`, `src/array.js`), 18 test/helper, inventory 281, integrity 261/261. Exact apply từng hunk và blob/tree verification qua GitHub API, không full checkout git apply độc lập.
- Evidence Codex Cloud: targeted 425/425, regression 2603/2603 (+48, 17 đổi tên, 0 mất identity theo mapping), security/meta 620/620; không cộng các tập test thành tổng mới. [CI PR #47839631021](https://github.com/Nggvanchi/AlgoVision/actions/runs/47839631021) và [CI main #47847124067](https://github.com/Nggvanchi/AlgoVision/actions/runs/47847124067) Windows SUCCESS attempt 1, 2603/2603, fail/cancel/skip/todo 0/0/0/0, build, UTF-8/LF 281, exact checkout/tree và raw budget PASS; Ubuntu Actions NOT RUN.
- JS `assets/index-BHrMVeSq.js` 156503 B SHA-256 `b3485715495d7f54f44e7edc48408e9c67ca0acc0d76e61276e03f687f3dca08`; CSS `assets/index-D6DKrZrN.css` 58192 B SHA-256 `5bdf3476b7fc8da9bfbdf5fe9cbc58ca12712405770c8a70547e507eab132bcd`; WOFF2 73020 B từ Git tree. Hard limits 157000/58500/175000 B; dư 497/308/101980 B. JS giảm 297 B; CSS/WOFF2 giữ nguyên BASE. Không nâng budget hoặc mở rộng soft acceptance Typography.
- P4c Preview `dpl_GGidMjWRx2YaR93NkBTRgoGCVdpw`, 12 PASS, B12 NOT VERIFIED; 40/40 điều hướng, 4/4 Reset độc lập theo báo cáo. Owner scoped acceptance riêng AV2-NAV; không thay historical verdicts.
- P5c production `dpl_4cYEraYv3rzTDmkoz7BYJZ9RynQG`, [alias](https://algo-vision-gamma.vercel.app), exact merge SHA, READY; S01–S07 7/7 PASS theo báo cáo Cloud Browser, một phiên/một lượt mở, Chrome CDP (version NOT VERIFIED), 1363 × 936 CSS px, DPR 1; 34/34 điều hướng, 4/4 state, 4/4 Reset, 12/12 đối chiếu màn còn lại. Console 0 app/unknown; extension 1 → 252 theo báo cáo. Evidence ảnh 10 WEBP đọc được; không chạy lại browser độc lập. Bundle tên file và font family khớp theo báo cáo, không tuyên bố byte/hash runtime.
- B04/B05 FAIL lịch sử, B08 NOT VERIFIED riêng Typography, T04 PARTIAL, B12 scoped acceptance riêng Matrix, J09 riêng BR-C01; giữ BR deferred/combined NOT RUN, C4 BLOCKED, P2.1 LOCKED, local config BLOCKED, RIGHTS_NOT_VERIFIED. Mobile runtime, exact Chrome version, NVDA/VoiceOver, Firefox/Safari, thiết bị thật, zoom 200%, deep C4, runtime performance/memory/billing, Windows production WOFF2 và parity 13 assets NOT VERIFIED; DEP0190 chưa điều tra.
- P5d docs-only; AV2-NAV CLOSED — TECHNICAL ACCEPTANCE chỉ sau merge closeout và hậu kiểm PASS. Production smoke deployment mới NOT VERIFIED. Budget Readiness và UI5 là roadmap, chưa cấp quyền triển khai; giữ mọi security gates, ngân sách bổ sung 0 đồng.

## UI4-TY — Unified Typography: nghiệm thu và closeout (07/12/2026)

- [PR #161](https://github.com/Nggvanchi/AlgoVision/pull/161) MERGED tại `0b349e6b0aa339e5bc32e1b46eb7a753a56c37d6`; ordered parents BASE `402baf72898de653c0d4382931fdcfa3825db0dd`, HEAD `52330201cd3f1caef0e8ff0e57b7bc83a3c328ae`; tree `5be13335c8a1088efa795482e8eec7c923567c07`. Delta 2M/1A/0D +504/-308, inventory 281, integrity 278/278 ngoài allowlist; giữ branch nguồn.
- [CI PR #47811751401](https://github.com/Nggvanchi/AlgoVision/actions/runs/47811751401) checkout `9c91906e182056f664d1def3c740ae5698b5f7fc` đúng ordered parents và tree; [CI main #47825998644](https://github.com/Nggvanchi/AlgoVision/actions/runs/47825998644) checkout đúng merge SHA/tree, event push, attempt 1. Windows 2555/2555 PASS, fail/cancel/skip/todo=0, build và encoding 281 file PASS. Workflow blob `c5c5b37f944e94c39eba48c359243e7954b5d855` giữ nguyên.
- Raw JS/CSS/WOFF2 156800/58192/73020 B, trần 157000/58500/175000 B; headroom 200/308/101980 B. JS/CSS đo trực tiếp Windows CI, PR–main byte/hash parity 2/2. WOFF2 từ Git tree; Windows production WOFF2 và parity toàn bộ 13 assets NOT VERIFIED. CSS soft budget acceptance chỉ áp dụng exact candidate đã duyệt, không rebaseline.

| Bundle | Raw B | SHA-256 |
|---|---:|---|
| `assets/index-D9hjRWd4.js` | 156800 | `9cde0c5d20794d1d31e322ae89b498d042b4e1931c350ecb26e469f536448ea7` |
| `assets/index-D6DKrZrN.css` | 58192 | `5bdf3476b7fc8da9bfbdf5fe9cbc58ca12712405770c8a70547e507eab132bcd` |

- P5R2 Preview `dpl_4h1F7A2zHJFxXN6QK9hA6jxKtDy7`, [URL cố định](https://algo-vision-7hzv10d6i-nggvanchi-4548.vercel.app), exact HEAD/tree ở trên. R01–R08 PASS 8/8 theo báo cáo Cloud Browser được owner chấp nhận; B04/B05 FAIL lịch sử, B08 NOT VERIFIED — defer riêng Typography, T04 PARTIAL.
- P6c Production `dpl_7LtQzj9xr9GDbjrwAXuGTDMd2TfC`, [URL cố định](https://algo-vision-fdpqpafgq-nggvanchi-4548.vercel.app), [alias](https://algo-vision-gamma.vercel.app), READY đúng merge SHA. S01–S07 PASS theo báo cáo một phiên/một lượt mở Cloud Browser, Chrome (cdp), 1363 × 936 CSS px, DPR 1; phiên bản chính xác NOT VERIFIED. Metadata đối chiếu qua Vercel/GitHub; không chạy lại tương tác browser.
- S01 font load PASS, console 1 → 101 lỗi extension, 0 lỗi app/không rõ nguồn theo báo cáo; S03 20 đoạn Learning Panel 16px/26.4px; S04 control mẫu 14px/21px; S05 Static/Matrix Access/Update/Reset và state isolation PASS; S06 pseudocode 14px/23.1px, simulation PASS; S07 focus/target/overflow tại viewport đo PASS. Không suy rộng sang qualification toàn diện.
- Receipt năm ảnh production ngoài repository; byte/hash kiểm tại ChatGPT, kích thước ảnh không thay viewport CSS thực đo.

| Screenshot production | Pixels | Bytes | SHA-256 |
|---|---|---:|---|
| `UI4-TY-P6c-dashboard.webp` | 1348 × 926 | 53968 | `7ad38c646522bf263030a89a9abcb30b531c482a633f21ba5e07341dcfc1e754` |
| `UI4-TY-P6c-matrix.webp` | 1348 × 926 | 39990 | `b3e2954e364d9cfb8d1cffc7f4e08fccf1f9b28f0d69beba7061586661df1300` |
| `UI4-TY-P6c-queue-focus-dark.webp` | 1348 × 926 | 38066 | `947b41149d0032884a70ada24283e2d1b8affd142f59656954a2c392b2924697` |
| `UI4-TY-P6c-searching-learning.webp` | 1348 × 926 | 63956 | `095800cb25717be4b4ea21b3335c098416b292ff912c62d603b97f04eded912f` |
| `UI4-TY-P6c-sorting-learning.webp` | 1348 × 926 | 61764 | `cc1e5f36ca4c462706633f5ecf06aa9ff21c7a92454fdebbcf582094e99a049b` |

- Giữ Matrix CLOSED, B12 acceptance riêng Matrix, BR-C02/C03/C05/C06/C07/C08 DEFERRED, combined NOT RUN, J09 acceptance riêng BR-C01, C4 BLOCKED, P2.1 LOCKED, local config BLOCKED, RIGHTS_NOT_VERIFIED, academic 40/40 OP phạm vi cũ, mọi historical FAIL/NV và residual risks; xem [backlog](backlog.md).
- TY-P6d closeout chỉ tài liệu; đóng Typography sau merge và hậu kiểm PASS. Deployment mới không tự thừa hưởng smoke PASS. AV2-NAV là đề xuất cần approval riêng, chưa cấp quyền sửa source hoặc thêm thuật toán.

## AV2 — Matrix Foundation: nghiệm thu và closeout (06/12/2026)

- BR4 closeout [PR #158](https://github.com/Nggvanchi/AlgoVision/pull/158) MERGED, [CI main #47555971547](https://github.com/Nggvanchi/AlgoVision/actions/runs/47555971547) SUCCESS; BASE Matrix `e638d22affb6d6428c3cf0d3604776d7587f9d0f`, tree `211aa9a847d6b7b84805119afc0b9b12f10f7563`, inventory 278, regression 2532/2532. BRD chốt Matrix 2×3 và soft target JS 156800 B.
- [PR #159](https://github.com/Nggvanchi/AlgoVision/pull/159) MERGED tại `f004426c53093b18a8abd7976f815faa14d7b4a8`, ordered parents BASE và HEAD `9b02d27cfdb69b57a48c56ae07579d6b269bee32`; tree `60ffda1e485693aaaae13f57f46b00b0818a3bd7`. Delta 4M/2A/0D +336/-15, inventory 280, integrity 274/274, sáu blob pins PASS; giữ branch.
- P0–P3 CLOSED: MAT-01–16, M01–24 PASS; TDD 7 model + 5 view RED→GREEN, targeted 91/91, regression 2544/2544, giữ identity/multiplicity 2532 test BASE, security meta 620/620, encoding 280/280 và hai build tái lập 13/13 assets theo Cloud evidence đã review. Patch 19858 B SHA-256 `0010e4599c47f7f383fa5a2d0ec27f37e6e2490db3a04fa66eec452ec605f263`; patch/blob/tree xác minh độc lập, không chạy lại runtime.
- [CI PR #47610957258](https://github.com/Nggvanchi/AlgoVision/actions/runs/47610957258) checkout `1c91b897b984fd40dff0d518f649ab489a248ffb` đúng ordered parents; [CI main #47612864520](https://github.com/Nggvanchi/AlgoVision/actions/runs/47612864520) checkout đúng merge SHA. Windows 2544/2544 PASS, fail/skip/cancelled/todo=0, build/encoding 280/280 PASS, attempt 1; tree khớp pin, N01–16/O01–16 PASS.
- Raw JS/CSS/WOFF2 156800/57925/73020 B (+655/+189/0 B), trần 157000/58500/175000 B; headroom 200/575/101980 B. Soft target JS PASS. JS/CSS đo trực tiếp Windows CI, Cloud–PR–main byte/hash parity 2/2; WOFF2 từ Cloud build và source inventory. Windows production WOFF2 và Windows parity toàn bộ 13 assets NOT VERIFIED.

| Bundle | Raw B | SHA-256 |
|---|---:|---|
| `assets/index-C40CSEVb.js` | 156800 | `9cde0c5d20794d1d31e322ae89b498d042b4e1931c350ecb26e469f536448ea7` |
| `assets/index-C1yCmkv9.css` | 57925 | `62d3728c4aa99284a4344568ec4971c6bc3a8b5863deec3ec6d330c7ebc03843` |

- Preview `dpl_DB8hm8HohDmuX5X8xrZVTosNcHwm`, [URL cố định](https://algo-vision-oorwx1dzp-nggvanchi-4548.vercel.app), đúng HEAD. P4e–P4f CLOSED: B01–B11 PASS, B12 desktop PASS, narrow viewport NOT VERIFIED — ACCEPTED theo owner riêng Matrix tại exact HEAD/tree; 11 PASS + 1 scoped acceptance, không phải 12/12 PASS.
- Production `dpl_EFLzvDaP2XFRAzqPMSJw5GEVgkyN`, [URL cố định](https://algo-vision-4dj4bkz69-nggvanchi-4548.vercel.app), READY target production, đúng merge SHA. P6a S01–S07 PASS theo báo cáo một phiên/một lượt mở Cloud Browser, Chrome (cdp), 1363 × 936 CSS px, DPR 1; phiên bản chính xác NOT VERIFIED. Metadata đối chiếu trực tiếp, không chạy lại tương tác browser.
- Receipt năm ảnh production ngoài repository; byte/hash và nội dung kiểm tra trong ChatGPT, kích thước ảnh không thay viewport CSS đo theo báo cáo.

| Screenshot production | Pixels | Bytes | SHA-256 |
|---|---|---:|---|
| `AV2-02A3-P6a-initial-light.webp` | 1348 × 926 | 36130 | `6a0e30dce917814d88e10206c57b8c1435ed770cf65bce65479649da52372ab8` |
| `AV2-02A3-P6a-update.webp` | 1348 × 926 | 36602 | `726d6501f36eea116b91548567d4858c2b2d874820dc8ee2a8790d66334b2073` |
| `AV2-02A3-P6a-validation.webp` | 1348 × 926 | 37308 | `4944aaaaa6b04088365086f22ab26ab7c68e47096585675979742371d566eaee` |
| `AV2-02A3-P6a-reset.webp` | 1348 × 926 | 36606 | `f55854fe194c1d4173a0a63394be86985fc675adb22b5f7cad0025cfcda6871f` |
| `AV2-02A3-P6a-dark.webp` | 1348 × 926 | 39070 | `d75004d23c12ed3a3d04b465a73006bcadd8b4dd2ee2d58652bd5c181558a9cd` |

- Ubuntu Actions NOT RUN, J09 acceptance riêng BR-C01; giữ BR1–BR4 CLOSED, deferred candidates, combined NOT RUN, C4 BLOCKED, P2.1 LOCKED, local config BLOCKED, RIGHTS_NOT_VERIFIED, academic 40/40 OP phạm vi cũ và historical FAIL/NV. DEP0190 chưa điều tra; xem residual trong [backlog](backlog.md).
- P6 closeout chỉ tài liệu, đóng Matrix sau merge và hậu kiểm PASS; deployment mới không tự thừa hưởng smoke PASS. UI4-TY chưa được duyệt, không cấp trước ngân sách hoặc quyền sửa source.

## AV2 — BR-C04: nghiệm thu kỹ thuật và closeout (06/12/2026)

- [PR #156](https://github.com/Nggvanchi/AlgoVision/pull/156) MERGED, BR3 CLOSED; [CI main #47542939707](https://github.com/Nggvanchi/AlgoVision/actions/runs/47542939707) SUCCESS tại BASE `187a1472f4d73d2e014c00b48fa27fee85f32ed3`, tree `d992e40a9c99a1a73a7a49ee96d5cde215917e9a`. Raw JS 156455 B; các checkpoint BR3 bên dưới là lịch sử.
- [PR #157](https://github.com/Nggvanchi/AlgoVision/pull/157) MERGED; merge SHA `28db346f791265b4d5fccc5ad016a4f60d3764ef`, ordered parents `187a1472f4d73d2e014c00b48fa27fee85f32ed3`, `522f9c7ce14d04ec4519578661e8074e84ac26cd`; tree `bbc1460a981ddd5cf806b89c528de9b30873bdf4`. Inventory 278 paths, 3M/0A/0D, +54/-70, integrity 275/275 ngoài scope; giữ branch nguồn.
- BR4-P0–P2 static audit/selection CLOSED; P3 E01–E20 PASS theo Cloud evidence cho C04/C05 độc lập. C04 targeted 186/186, behavioral 171/171; C05 targeted 324/324, behavioral 316/316; mỗi candidate regression 2532/2532, encoding 278/278, hai build tái lập 13/13 assets, integrity 275/275. C05 thu hồi 62 B độc lập, owner giữ ACCEPT FOR INTEGRATION REVIEW — DEFERRED; combined NOT RUN.
- P4 independent evidence review C04 PASS; patch 6275 B, SHA-256 `d348165b0acaf7ce31021c4458beb4718dec36249829121401d00f30e866d77d`. Patch/blob/tree đối chiếu độc lập trong ChatGPT; runtime, dependency closure và isolation nghiệm thu từ Cloud logs/receipts/manifests, không chạy lại. Checkout Cloud cũ lệch BASE giữ nguyên; resume-check có số liệu lịch sử 1680 tests/154000 B, không thay pin.
- Candidate blob pins (100644): `src/dom-helpers.js` = `b578d8cee8f90d00f5f64df1aa7be9162d0e4ec3`; `src/queue.js` = `1562c526d6c1253b26ed89523150294b8444fa21`; `src/stack.js` = `a16c7d418b673411d6363c5a593386f2b819e89f`. Hai helper dùng chung, giữ state riêng, FIFO/LIFO, DOM/status/input behavior.
- [CI PR #47552166481](https://github.com/Nggvanchi/AlgoVision/actions/runs/47552166481) và [CI main #47552841718](https://github.com/Nggvanchi/AlgoVision/actions/runs/47552841718): Windows 2532/2532 PASS, fail/skip/cancelled/todo=0, build và encoding 278/278 PASS, attempt 1. PR checkout `50aa9b7e53ce13ed81cc25177848589a3b0f4695` đúng ordered parents; main checkout đúng merge SHA; cả hai tree khớp pin. Workflow blob `c5c5b37f944e94c39eba48c359243e7954b5d855` nguyên vẹn. F01–F16 và G01–G15 PASS.
- Raw JS/CSS/WOFF2 156145/57736/73020 B; trần 157000/58500/175000 B; headroom 855/764/101980 B. JS giảm 310 B từ BASE 156455 B; tích lũy 446 B từ 156591 B, mục tiêu 1000–2000 B chưa đạt. CSS/WOFF2 không tăng. JS/CSS đo trực tiếp Windows CI, byte/hash parity Cloud–PR–main 2/2; WOFF2 từ Cloud build và source inventory. Windows production WOFF2 và parity toàn bộ 13 assets NOT VERIFIED độc lập.

| Bundle | Raw B | SHA-256 |
|---|---:|---|
| `assets/index-DoRRg8iw.js` | 156145 | `f0e6228d1d3a3155fb9b26821525b4dc9256355f83647bd1c4db6e1cfa2f2a91` |
| `assets/index-CoCGz3SX.css` | 57736 | `f2be249e316f1afd9f886511a89841a235f4352f7392977641ca6895c62074a6` |

- [Vercel preview](https://vercel.com/nggvanchi-4548/algo-vision/FrhcqEyz6rYEiqgL6URwCz4K2kun) SUCCESS tại PR HEAD; [production](https://vercel.com/nggvanchi-4548/algo-vision/6vh7Mk2vTLrHJC29tRrhDF3YwKxu), `dpl_6vh7Mk2vTLrHJC29tRrhDF3YwKxu`, READY, target production, branch main và exact merge SHA theo Vercel MCP. Production smoke, browser QA sâu, runtime performance, memory và billing thực tế NOT VERIFIED; DEP0190 chưa điều tra.
- Ubuntu Actions NOT RUN cho C04; J09 NOT RUN — ACCEPTED riêng BR-C01; Ubuntu-specific qualification NOT VERIFIED. Giữ BR-C02/C03/C05/C06/C07/C08 DEFERRED, mọi evidence lịch sử, security gates, academic 40/40 OP, C4 BLOCKED, P2.1 LOCKED, local config BLOCKED.
- BR4-P5 CLOSED; P6 chỉ tài liệu, BR4 đóng khi PR closeout được merge và hậu kiểm PASS. Deployment mới không thừa hưởng smoke PASS; không cấp trước ngân sách thuật toán mới, không tăng trần.

## AV2 — BR-C01: nghiệm thu kỹ thuật và closeout (05/12/2026)

- [PR #155](https://github.com/Nggvanchi/AlgoVision/pull/155) MERGED; merge SHA `37bd0ce5b3587103dbdaf236c6d82c3142d2fa6c`, ordered parents `b348637827584e36169e97e58ddb81980726ea55`, `43da91845558f784645e65fa2c05c08af7a2312f`; tree `e7a38a6874c6db98b68b972ba1d0d6468a437236`. Inventory 278 paths, 2M/1A/0D, +15/-22, integrity 275/275 ngoài scope, blob pins 3/3; giữ branch nguồn.
- BR2-P0 BLOCKED ban đầu do checkout cũ; BR2-R1 recovery R01–R10 PASS, hai candidate G01–G16 PASS theo báo cáo Cloud. BR-C01 exact patch 2297 B, SHA-256 `5819888d53b0000c3c688dc9c34685370fb7996b2e76d894bbaed47a2869ab67`; BR3-P0–P2 I01–I17 PASS theo báo cáo Cloud: behavioral 980/980, targeted 669/669, full regression 2532/2532, hai build tái lập 13/13 assets. BR-C02 DEFERRED (84 B độc lập), combined NOT RUN.
- [CI PR #47537652042](https://github.com/Nggvanchi/AlgoVision/actions/runs/47537652042) và [CI main #47538674008](https://github.com/Nggvanchi/AlgoVision/actions/runs/47538674008): Windows 2532/2532 PASS, fail/skip/cancelled/todo=0, build và encoding 278/278 PASS. PR checkout `2cd4f2b09bcd4cede26e89e87d51a2626a555d3b`, main checkout đúng merge SHA; hai tree khớp pin, attempt 1. Workflow blob `c5c5b37f944e94c39eba48c359243e7954b5d855` giữ nguyên.
- P3d: J01–J15 gồm 14 PASS và J09 Ubuntu Actions NOT RUN — ACCEPTED theo owner; Linux Codex Cloud (Debian) 2532/2532 PASS theo báo cáo trên exact candidate tree, không phải Ubuntu-specific qualification. P4 K01–K13 PASS; Vercel preview và production SUCCESS đúng SHA, không thay production smoke.
- Raw JS/CSS/WOFF2 156455/57736/73020 B; trần 157000/58500/175000 B; headroom 545/764/101980 B. JS giảm 136 B từ BASE 156591 B; CSS/WOFF2 không tăng. JS/CSS đo trực tiếp Windows CI, parity byte/hash PR và main 2/2; WOFF2 từ Cloud build và source inventory, Windows production WOFF2 và parity toàn bộ 13 assets NOT VERIFIED độc lập.

| Bundle | Raw B | SHA-256 |
|---|---:|---|
| `assets/index-l6BXRPus.js` | 156455 | `452eaea3bb32d275255db7e68cf2c1bed252e30da8e9d01119193e5f972399d3` |
| `assets/index-CoCGz3SX.css` | 57736 | `f2be249e316f1afd9f886511a89841a235f4352f7392977641ca6895c62074a6` |

- [Vercel production](https://vercel.com/nggvanchi-4548/algo-vision/HqZbibbeR97J7eZFUTsVSr2HFghL): SUCCESS đúng merge SHA; production smoke PR #155, browser QA sâu và Ubuntu-specific qualification NOT VERIFIED. Cảnh báo Node DEP0190 ở CI PR/main chưa điều tra, không gây test failure.
- P5 chỉ tài liệu, đóng sau merge và hậu kiểm riêng; deployment mới không tự thừa hưởng smoke PASS. Giữ mọi evidence lịch sử, security gates, academic 40/40 OP, C4 BLOCKED, P2.1 LOCKED, local config BLOCKED; không cấp trước ngân sách AV2 tiếp theo.

## AV2 — Static Array: evidence tích hợp và production (05/12/2026)

- [PR #153](https://github.com/Nggvanchi/AlgoVision/pull/153) MERGED, merge SHA `452b20e0f3efe1d12007b06ebd546d453a50acc1`; ordered parents `e2854afaba865bac226b8265e7224e0c569df199`, `7e17e95a063e25f0d743eaf99a353233eec6e57c`; tree `56b6b406218dbbcdb633f5305475c0ef0c1acf23`. Inventory 277 paths, 7M/2A/0D, integrity 268/268 ngoài scope; giữ branch nguồn.
- [CI PR #47516749524](https://github.com/Nggvanchi/AlgoVision/actions/runs/47516749524) và [CI main #47522112009](https://github.com/Nggvanchi/AlgoVision/actions/runs/47522112009): Windows 2532/2532 PASS, fail/skip/cancelled/todo=0, build và encoding 277/277 PASS. PR checkout `5767c2d99bc44d58a0b15ccbdcee100d4d1b7ac3`, main checkout đúng merge SHA; cả hai tree khớp pin.
- BD1R Linux Cloud 2532/2532 PASS; hai build tái lập 13/13 và BD1 → BD1R asset parity 13/13 theo evidence khôi phục. Security meta gates 620/620 PASS theo báo cáo P1. Ubuntu Cloud distro/version/kernel NOT VERIFIED — ACCEPTED; Ubuntu Actions NOT RUN — ACCEPTED; 11 asset Windows còn lại NOT VERIFIED — ACCEPTED. Không coi đây là Ubuntu-specific qualification.
- Raw JS/CSS/WOFF2 156591/57736/73020 B, trần 157000/58500/175000 B, headroom 409/764/101980 B. Windows CI đo JS/CSS; WOFF2 từ Cloud build và đối chiếu source inventory. JS/CSS byte và SHA-256 khớp Linux Cloud, Windows PR và main (2/2); không tuyên bố parity Windows 13/13.

| Bundle | Raw B | SHA-256 |
|---|---:|---|
| `assets/index-BfA_e8d0.js` | 156591 | `1080f3b467f1a12e4ac133da0e1f79a36ceac16d7755bfeee8af2798bc1bc467` |
| `assets/index-CoCGz3SX.css` | 57736 | `f2be249e316f1afd9f886511a89841a235f4352f7392977641ca6895c62074a6` |

- Preview `dpl_6RYFhvjzi8uggTs19MWgUs9D2Z9F`, [URL cố định](https://algo-vision-bje6b8p2u-nggvanchi-4548.vercel.app), đúng PR HEAD. P2B-R2: 16/16 nhóm, 91/91 phép kiểm PASS (touch target 30/30); owner accepted. Chrome (cdp), 1363 × 936 CSS px, DPR 1. Không phát hiện lỗi AlgoVision trong mẫu console; lỗi extension được ghi riêng.
- Production `dpl_8ekBFAFfux77Jdotn2FZHDgVy5WG`, [URL cố định](https://algo-vision-krp84txtv-nggvanchi-4548.vercel.app), [alias](https://algo-vision-gamma.vercel.app), READY đúng merge SHA. P4a smoke 7/7 PASS, một lượt mở Cloud Browser, Chrome (cdp), 1363 × 936 CSS px, DPR 1; owner accepted. Console extension 1 → 40, không phát hiện lỗi AlgoVision trong mẫu. Không suy ra smoke PASS cho deployment khác.
- Browser evidence theo báo cáo Cloud Browser; ba ảnh production đã được đối chiếu byte/hash trong ChatGPT. Receipt bên dưới ghi tên tệp evidence bên ngoài repository, không phải đường dẫn tracked.

| Screenshot production | Pixels | Bytes | SHA-256 |
|---|---|---:|---|
| `AV2-02A2-P4a-update.webp` | 1348 × 926 | 42228 | `3ce2e6edca53e97cfe7b62fb7e114df456a7e8847e886b9d4caca3744170ff96` |
| `AV2-02A2-P4a-light.webp` | 1348 × 926 | 34218 | `3809dc16445fb1fe69f3485ad5022d90f812034635f80aa6f74d24f54ec00b07` |
| `AV2-02A2-P4a-dark.webp` | 1348 × 926 | 35916 | `1f88dd5c4d83a386f74f4df881574dca8260b4f90a481474509bb644e26c0bac` |

- Giữ A2 EARLY BUDGET FAIL, BD1 REGRESSION FAIL, P2B BLOCKED và R1-C06 NOT VERIFIED. Responsive 360/699/768/1280 CSS px, system color scheme switching, engine/version, screen reader, zoom 200%, Firefox/Safari, thiết bị vật lý và deep C4 NOT VERIFIED — ACCEPTED riêng cho PR #153; không thay đổi gate gốc. C4 BLOCKED, P2.1 LOCKED, local config BLOCKED, academic 40/40 OP. Các checkpoint cũ bên dưới giữ nguyên theo SHA lịch sử.
- P4 closeout chỉ tài liệu, không thay đổi source/test/workflow/dependency hoặc budget. Nghiệm thu kỹ thuật áp dụng đúng deployment đã pin; deployment tự động sau PR tài liệu phải có provenance riêng, không tự thừa hưởng production smoke PASS.

## AV2 — Checkpoint Foundation và Dynamic Array

- **AV2-01D Foundation CLOSED — TECHNICAL ACCEPTANCE.** [PR #151](https://github.com/Nggvanchi/AlgoVision/pull/151), [CI main #47481475708](https://github.com/Nggvanchi/AlgoVision/actions/runs/47481475708), regression 2513/2513 PASS.
- **AV2-02A1 Dynamic Array, candidate nghiên cứu.** Regression 2522/2522 PASS. Raw JS/CSS/WOFF2: 155704/57716/73020 B. Historical hard budget FAIL: JS vượt 1704 B so với trần 154000 B.
- Owner duyệt trần raw JS 156000 B riêng cho mốc Dynamic Array. Trần raw CSS và WOFF2 giữ ở 58500 B và 175000 B. Giới hạn mới chỉ có hiệu lực trên main sau khi tích hợp thành công. Quyết định này không cấp trước ngân sách cho toàn bộ AV2.
- Browser QA NOT VERIFIED.

## AV2 — Checkpoint Static Array và BG1

- **AV2-02A1 Dynamic Array CLOSED — TECHNICAL ACCEPTANCE.** [PR #152](https://github.com/Nggvanchi/AlgoVision/pull/152). [CI main #47491741793](https://github.com/Nggvanchi/AlgoVision/actions/runs/47491741793) đạt 2522/2522 PASS.
- **AV2-02A2 Static Array, candidate nghiên cứu.** Targeted 73/73 PASS, TDD 9/9 RED → GREEN. Raw JS/CSS/WOFF2 lần lượt 156591/57736/73020 B. Historical early budget FAIL do JS vượt 591 B so với trần 156000 B. Full regression và build thứ hai của candidate nghiên cứu ở trạng thái NOT RUN.
- **AV2-BG1 COMPLETE — LIMITED EVIDENCE.** Inventory ghi 58 module JS. Exact minified module contribution NOT VERIFIED. Mức tiết kiệm của 12 cơ hội tái sử dụng NOT VERIFIED.
- Owner duyệt trần raw JS 157000 B riêng cho Static Array. Trần raw CSS và WOFF2 giữ 58500 B và 175000 B. Giới hạn mới chỉ có hiệu lực trên main sau tích hợp thành công. Quyết định này không cấp trước ngân sách cho toàn bộ AV2.
- Browser QA NOT VERIFIED.

## MC — Evidence MC2/MC3

Các số đo dưới đây lấy từ log CI thực tế tại SHA tương ứng; phần D3/OPT bên dưới lưu nguyên checkpoint lịch sử trước tích hợp. Scope MC không thay browser qualification hoặc gate C4 gốc.

| Mốc | Merge SHA | Tree | CI main | Tests mỗi OS / encoding |
|---|---|---|---|---|
| MC2 / #130 | `6d89db097c0ee8487e369a01b923f47c7f0ba01f` | `918a568abb4ba9d6b3255540371c901e69a220d2` | [#46537368481](https://github.com/Nggvanchi/AlgoVision/actions/runs/46537368481) | 2.452/2.452; 273/273 |
| MC3 / #131 | `b0fd85892469f328f376de6d7452a97c840ef3ad` | `a5a00d63cf2e88cad307de63a9a43a1e809d374f` | [#46571627730](https://github.com/Nggvanchi/AlgoVision/actions/runs/46571627730) | 2.466/2.466; 270/270 |

- MC2 [CI PR #130](https://github.com/Nggvanchi/AlgoVision/actions/runs/46536110090) và CI main: Ubuntu/Windows SUCCESS, build/encoding PASS, fail/skip/todo/cancelled=0. 6 paths, 267/267 ngoài scope; smoke Preview 7/7 PASS do owner báo cáo, raw evidence độc lập NV. Không tuyên bố zoom 200%, screen reader hoặc C4 PASS.
- MC3 [CI PR #131](https://github.com/Nggvanchi/AlgoVision/actions/runs/46538993009) và CI main: Ubuntu/Windows SUCCESS, 14/14 CL/ISO mỗi OS; build/encoding PASS, fail/skip/todo/cancelled=0. 6 paths, 268/268 ngoài scope, 270 tracked files. Xóa 4 scaffold (22.876 B), thêm 1 test file; không sửa logic sản phẩm. Helper `fafe95d86f63fa6080f6d380df068d932b487d6c`, test `10d5010e9250cb5f5f4f53268e07e2bd1c688ca5` khớp candidate OPT-03. Benchmark mới NV.
- Raw JS 153.673 B và CSS 58.051 B ở cả MC2/MC3, trần 154.000/58.500 B; SHA-256 khớp Ubuntu/Windows và trước/sau MC3. JS `cbdf347d07ee5cb37192d71a31368c5aebda781d1b67982a87b2911441f7869d`; CSS `914aaa724d7ad1f3e9374237f25866582a719c12e51a62484f1156a6cfcae93a`.
- Vercel production MC3 READY, deployment `dpl_41T9zfvWaUrFijc9T9AGcjTbqFkk`, [URL theo deployment](https://algo-vision-cd9kcdmqs-nggvanchi-4548.vercel.app), Git SHA đúng main MC3. READY không phải production smoke PASS.
- OPT-01A patch gốc SHA-256 `687d223de85a19f2eb9f0d50f9409e36dd24d3366dbd9baf0357e8807f2182bc` được khôi phục và kiểm hash; giữ nội dung lịch sử bên dưới, thêm checkpoint MC hiện hành. MC4 chỉ tài liệu/ảnh; không sửa C4 workflow, provenance, pin hoặc trust. Không dùng SHA MC làm SHA C4 đã duyệt.

- PR #118–127 đã đóng với bình luận SUPERSEDED BY #130 theo phê duyệt owner; 10/10 branch và HEAD giữ nguyên, sáu blob UI3 của #127 khớp main. Không merge các PR lịch sử. #121 có lịch sử commit phân nhánh; không coi mọi commit lịch sử là ancestor của main.
- Ảnh MC4 do owner cung cấp: dashboard.webp (Screenshot (280), 1920×866, 54.200 B, SHA-256 `d71cde504e2281dbe7b1e49e653335d4999818ed62aaebbd42b220c16774c01c`) và visualizer.webp (Screenshot (281), 1920×864, 51.626 B, SHA-256 `49c6b335fe3d33388b9e63350cfe1ed9fd7980d9db9c9bcddd7a535aaad54cb4`). Dùng nguyên byte ảnh đã cắt do owner gửi; provenance theo chuỗi ảnh và báo cáo owner, không phải xác minh browser độc lập.

## D3 — Evidence D2/D3/OPT

### BASE và nguồn browser

- Main pin: `1997570ef62d3cdd7b14624315c798af2cf1f5e7`, tree `c65fa565429b8930f787b37aefb866319bfec591`, 273 tracked files; C4 workflow blob `b82414a984df9dd6153dec05cf3350613ee302d1`. D2-R1 CLOSED; [CI main #46476832649](https://github.com/Nggvanchi/AlgoVision/actions/runs/46476832649) SUCCESS (run metadata xác minh lại); không lấy CI thay browser QA.
- [Run #46464737406](https://github.com/Nggvanchi/AlgoVision/actions/runs/46464737406), attempt 1, FAIL; SHA `785893e1950cd456a3f32eb87109c97347298c95`, tree `b1e57125517a656d8e28b9bdd1d3a52ff0167176`; artifact 15400136843 (613 B). ZIP SHA-256 `615ad54c4d1c34cf161c77706f8ab341c99315dbb11b9a336c2d8d3c9715089f`, receipt SHA-256 `0d54bf1689977fcadcd84d11ab0deb0f6198bcd457b5c40ab19d7b380b69c73b`.
- [Run #46481290274](https://github.com/Nggvanchi/AlgoVision/actions/runs/46481290274), attempt 1, FAIL; approved/workflow/event/checkout SHA đều khớp main pin trên; artifact 15406384665 (915 B). ZIP SHA-256 `82b372a5de49fa46a49e2d86c431131635efd6f1188943bcee02ad895ff0d585`, receipt SHA-256 `0bcb268657ab4732ade17b2576791fa76bff650b559122da1675200ae09652a5`.
- Cả hai receipt C4-CFT-RECEIPT-v2: stage source-signature, error CFT_BINARY_CERT, cleanup PASS, browserLaunched=false; checksum receipt và ZIP đã đối chiếu bản lưu. Không có approved candidate pin mới. Tổng dispatch toàn bộ tại SHA và lưu artifact lâu dài NV.
- Lần sau: version 158.0.8127.89, generation 1795322115968755, package 214931941 B, SHA-256 `46ba0f1b9995253062a8e381034ce6556d652a4e0a2bc7c0de9ea346967036fa`; chrome.exe treeVerifiedSha256 `d463c38f19bbca335f2b03bec10357e78fb12d04d164aacc6ddcba1c701a2567`, NotSigned, certificatePresent=false, productVersion đúng. Runner win25-vs2026 image 20261123.321.1, PowerShell 7.6.10, X64. Không suy ra DLL/copy qualification PASS.
- D3-P0 research: [Chromium issue 450267620](https://issues.chromium.org/issues/450267620) ghi nhận CfT binaries unsigned; CfT REJECTED dưới policy hiện tại, không kết luận malware. Enterprise MSI/installed Stable chưa đủ evidence và approval; Edge ngoài scope. Approved R4c pin JSON SHA-256 `838e4f7cad4d641aa7e666271570db86e01338f085f284a63cc8c288ecba89d6` giữ nguyên.
- D3-P2: 273/273 inventory, 262 text truy xuất/rà tĩnh, 11 binary kiểm blob/size/header; 10 PR đối chiếu. Không coi là runtime/coverage audit mới. PR #127 HEAD `478779fc3ba7ee477c23e5e3514dfde68f826672`, tree `847e0a35dcb11a3c33fded2ae166aa4ff2aca053`; PR #118–127 OPEN/DRAFT và không đổi HEAD theo hậu kiểm.

### Candidate OPT-02/03 — Cloud acceptance, chưa tích hợp

| Mốc | Patch SHA-256 | Tree | Tests / integrity |
|---|---|---|---|
| OPT-02C | `41cfe2c0ed4fd637f822d5cd4d06ffd8553d8fc55fac7286a08d44a2833e008c` | `d535743dd9a756a5eb2a3fb675f896dbd1e1a1c6` | 2.459/2.459; 272/272 |
| OPT-03C tích lũy | `31b35b6a20f6a50f957048fd0e50442640d81ab3c6579ff12ed5654cae96bee2` | `18a32962e7997e48b0628688d96ec731d3479adc` | 2.465/2.465; 272/272 |

- Exact allowlist: tests/helpers/app-dom.js và tests/app-dom-cleanup.test.js; 274 tracked files dự kiến, staged trong Cloud checkout cách ly, chưa commit. OPT-02 helper blob `31a43d62a5980b06b794165c2599ce134e7dca4c`, test blob `10190255dfb335c972c3d7d7a2e647cfd12564db`; OPT-03 helper `fafe95d86f63fa6080f6d380df068d932b487d6c`, test `10d5010e9250cb5f5f4f53268e07e2bd1c688ca5`.
- OPT-02 RED CL-01/02/04/05/07/08, BASE GREEN CL-03/06; GREEN 8/8; negative controls CL-02/07 phát hiện đúng lỗi và restore helper đúng blob. Negative controls còn lại NV.
- OPT-03 RED ISO-03/04/06, BASE GREEN ISO-01/02/05; GREEN CL 8/8 và ISO 6/6; 3/3 negative controls (bỏ BST pause, Hash pause, guard) phát hiện đúng lỗi, restore đúng helper. Script điều khiển Python lỗi cú pháp trước test/mutation, đã sửa script và hoàn tất; không phải lỗi sản phẩm.
- Báo cáo Cloud: full regression 0 fail/skip/todo/cancelled, build PASS, JS 153.673/154.000 B, CSS 58.065/58.500 B, encoding 274/274, integrity 272/272 blob/mode. Evidence runtime do Cloud báo cáo, raw logs độc lập NV; CI Ubuntu/Windows NV, benchmark thời gian/bộ nhớ NV. OPT-02C/03C CLOSED chỉ phạm vi Cloud đã được owner duyệt; SB-05–07 DEFERRED.
- OPT-01A docs candidate độc lập từ main, không gộp vào index OPT-03. C4 legacy provenance giữ 264 + 7 + 2 file; CfT giữ 270 ngoài allowlist + 3 file, tổng 273. Sửa docs hoặc thêm test/xóa scaffold sẽ làm sai gate nếu dùng làm SHA C4 mới. Không publish/merge, không tự rebaseline/đổi allowlist hoặc pin; chỉ tích hợp sau plan/approval riêng.
- Giữ hai run FAIL, Raw Budget CLOSED, Final B/UI3-10 PARTIAL, academic 40/40 OP, D1R-05 NV, P2.1 LOCKED, local config BLOCKED. Ngân sách 0 đồng. Xem [roadmap](https://github.com/Nggvanchi/AlgoVision/blob/e3243bde578936925d6d8acd99bd1f31db9580fd/docs/roadmap.md#d3--checkpoint-hiện-hành-01122026) và [backlog](https://github.com/Nggvanchi/AlgoVision/blob/e3243bde578936925d6d8acd99bd1f31db9580fd/docs/backlog.md#d3--residual-hi%E1%BB%87n-h%C3%A0nh).

## C3 Evidence P3–P5

- P3 [run #46255105241](https://github.com/Nggvanchi/AlgoVision/actions/runs/46255105241) attempt 1, Ubuntu 24.04, Node 24.22.3, pnpm 12.16.1. BASE `34e01a3b8608f637e498483edeafd31291b5b459`, tree `4a4e55fee72c4aaff09bdca6e21461d2130a0ed0`; workflow SHA `b712106778de38b6fb302c7f1357d3629222d124`, blob `3fe1f1254a3e287a1184fd26d01e36af5a1a5ccd`.
- C01 blob `bddc887008182d5fe631f3a2f8d1e98161e0843e`, Graph BASE blob `06709424c7e25f8941b548656ae7d6ad97d68fdd`. Giữ hai run lỗi [AB-F06](https://github.com/Nggvanchi/AlgoVision/actions/runs/46250727945) và [AB-F07](https://github.com/Nggvanchi/AlgoVision/actions/runs/46252415769); lần ba xác nhận hai lỗi đã được xử lý, LC01–06 PASS.
- P3: 24/24 samples (2 warmup, 10 targeted, 10 full, 2 stress), Graph 74/74, full 2.451/2.451; median time reduction 14.263690595884443% (gate ≥15%, FAIL), MaxRSS reduction 54.16952986313921% (≥10%, PASS), full regression -2.094595372033424% (≤5%, PASS). Measurement/mutation/independent evidence PASS; final PARTIAL, performance REJECTED. C01 không tích hợp.
- CT01–13, NC01–04, MUT01–05 5/5 KILLED, 6/6 restore, Graph restore, integrity 263/263, final suite 2.451/2.451, exact JS/CSS 153.673/58.065 B, encoding 263, kernel-empty và remaining children = 0; deadline 25 phút, job timeout 30 phút. Peak heap NOT VERIFIED.
- P4: inventory 119 file, 12 helper; profiling P1 238/238 records, 118/119 test blob không đổi, chỉ sorting.test.js thêm regression MUT-02. Audit tên trùng và source liên quan, không phải AST toàn repo hoặc coverage run mới. KEEP toàn bộ 2.451 tests; không mở candidate mới.
- P5: main tree `03d9a11eb0d6ed4ae0f0b5762424918e0331b84f`; BASE 263/263 file giữ nguyên, chỉ thêm workflow A/B. CI main #46254657121 Ubuntu/Windows 2.451/2.451 mỗi OS, fail/cancelled/skipped/todo=0, build/encoding 264 file và Vercel SUCCESS. Không thay production smoke.

| P3 artifact | ZIP bytes | Manifest | SHA-256 |
|---|---:|---:|---|
| [Raw #15308490022](https://github.com/Nggvanchi/AlgoVision/actions/runs/46255105241/artifacts/15308490022) | 1216172 | 451/451 | `d928cec3223658817faa1983ac0f4b571a0b58d4be12e0fa5650ab692d251ddd` |
| [Summary #15308311956](https://github.com/Nggvanchi/AlgoVision/actions/runs/46255105241/artifacts/15308311956) | 49030 | 23/23 | `feba0e453f220b9eaf8dd7d1e7ed4ba83eb34308b00e8f5a46d765fe32575bb8` |

- P5 kiểm lại 6 ZIP P1/P2/P3: SHA-256 GitHub, CRC, manifest coverage và 2.538/2.538 hashes PASS; P1 integrity 261/261, P2/P3 263/263. Artifact hết hạn 06/12/2026; lưu trữ lâu dài NOT VERIFIED. Không rerun/dispatch bổ sung, không đổi retention.

## C3 Evidence P1 P2

Evidence remote-only, không phải local QA. Xem [checkpoint](https://github.com/Nggvanchi/AlgoVision/blob/e3243bde578936925d6d8acd99bd1f31db9580fd/docs/roadmap.md#c3-p24-closeout) và [residual](https://github.com/Nggvanchi/AlgoVision/blob/e3243bde578936925d6d8acd99bd1f31db9580fd/docs/backlog.md#c3-residual).

| Pin | SHA |
|---|---|
| P1 BASE | `6728f0aebd4e635d3595ba1110fa34641935af11` |
| P1 BASE_TREE | `8b790a119d3156ad0d1128bbb8d5ff24acd5d787` |
| P1 workflow SHA / blob | `9d4d5aa1c1de54ffd2fad0aaf8dec8223f0f9444` / `0bb9db8960a9b243a10481d4baac1d105d3a5408` |
| P2 BASE | `b7977dad2f270b8b3d9e333ab9af3d3ea9039e91` |
| P2 BASE_TREE | `4b60517f6b973c2d2733002e7c1f24505178702b` |
| P2 workflow SHA / blob | `72bc1207b6631db4b0e4172ad59048a1271712ab` / `0211a9ec8aa45a7228196d03675a15b4403e3df7` |
| Sorting test blob | `f4aa6fdbaf919acded959d9a43bc6939088a7c52` |

- P1 [run #46221955834](https://github.com/Nggvanchi/AlgoVision/actions/runs/46221955834) attempt 1 PASS: Ubuntu 24.04, Node 24.22.3, pnpm 12.16.1; 2.450/2.450 tests, 119 files × 2 chế độ = 238/238 profile, CT01–13 PASS, không timeout/OOM hoặc residue, integrity 261/261. Default tổng thời gian từng file 109,393 s, peak MaxRSS 1.098,34 MiB; old-space 512 MiB: 115,097 s, 631,32 MiB. Đây không phải thời gian full suite hay peak heap.
- P1 ứng viên theo default: `tests/graph-controller.test.js` 14,273 s / 1.098,34 MiB; `tests/sidebar-navigation.test.js` 9,466 s / 848,52 MiB; `tests/sidebar-collapse-drawer.test.js` 9,219 s / 787,26 MiB. Chưa có benchmark tối ưu A/B.
- Giữ FAIL lịch sử [#46183756316](https://github.com/Nggvanchi/AlgoVision/actions/runs/46183756316) (process residue; nguyên nhân cũ NOT VERIFIED) và [#46226275785](https://github.com/Nggvanchi/AlgoVision/actions/runs/46226275785) (MUT-02/03 INVALID). Replay lịch sử 4/5 KILLED, MUT-02 SURVIVED; không đổi verdict runtime gốc. PR #104 sửa supervisor; PR #105 thêm workflow mutation; PR #106 thêm đúng một regression test; PR #107 sửa classifier và pin BASE mới.
- P2 F1.6 [run #46230414018](https://github.com/Nggvanchi/AlgoVision/actions/runs/46230414018) attempt 1: measurementStatus và mutationAcceptance PASS, MUT01–05 KILLED (5/5, chỉ matrix đã duyệt). MUT-01 guard 7 > 5; MUT-02 official suite 49 PASS/1 RED (actual 1, expected 0) và probe RED; MUT-03 missing expected exception; MUT-04/05 actual 5, expected 4/6. Không kết hợp MUT-01/03; probe không tính coverage. Sorting baseline và restore 50/50.
- F1.6 CT01–13, NC01–04, cancellation restore PASS; 6/6 restore, 14/14 targeted GREEN, 7/7 expected RED, 50/50 normal execution sạch, kernel-empty, remaining children = 0; 263/263 tracked hashes trước/sau khớp. Final suite 2.451/2.451, fail/cancelled/skipped/todo=0; exact JS/CSS 153.673/58.065 B, headroom 327/435 B; encoding 263 PASS. [CI main #46230069574](https://github.com/Nggvanchi/AlgoVision/actions/runs/46230069574) Ubuntu/Windows 2.451/2.451 mỗi OS, build/encoding PASS, Vercel SUCCESS (không thay production smoke).
- F1.6 ngân sách: Ubuntu 24.04, Node 24.22.3, pnpm 12.16.1, targeted old-space 512 MiB, job 15 phút, internal deadline 12 phút, raw/summary 23/2 MiB, retention 7 ngày. Tổng 4 dispatch lịch sử, F1.6 đúng 1 dispatch, không rerun. Peak heap và billing NOT VERIFIED.

| Artifact | ZIP bytes | Manifest | SHA-256 |
|---|---:|---:|---|
| P1 raw 15294710822 | 897107 | 1723/1723 | `f4d9d30acd5b86d5ba6e1cc09205ba0566fae694424281a866aeac6610e55055` |
| P1 summary 15293914955 | 36172 | 11/11 | `a455972003bdc1af9b22e8c79eca9a367772f770a76cd7a8b3d5d31f7589a426` |
| F1.6 raw 15297298693 | 219392 | 314/314 | `e73c4b6dd30681e2417b8fe87257ee83a2b7b865f7590ea8cf501c1452671620` |
| F1.6 summary 15298100066 | 31102 | 16/16 | `37d3194af968ec8a7f08580c375bb86e34eb39ef18489fd6bbdd4be2f82238bc` |

ZIP CRC, SHA-256 và SHA256SUMS đã đối chiếu trong sandbox; artifact F1.6 hết hạn 06/12/2026. Hash không chứng minh persistence; không commit ZIP/log, không suy local QA hoặc chạy lại mutation.

## C2-P5 — Evidence tổng hợp

Baseline sản phẩm: merge `50ed5207519bad044775f4787f16ebf23c21263e`, tree `a76a8ee597aedbf6d13e3ed3684aa6a0ac1982a2`; P5 là review hồ sơ remote, không chạy lại local QA. C2-P4 CLOSED; quyết định P5.2 và điều kiện đóng C2 ở [roadmap](https://github.com/Nggvanchi/AlgoVision/blob/e3243bde578936925d6d8acd99bd1f31db9580fd/docs/roadmap.md#c2-p5--closeout-remote-only).

| Checkpoint | Local tests PASS | JS raw B | CSS raw B | CI hậu merge |
|---|---:|---:|---:|---|
| P1a / #94 | 1.825 | 153.440 | 58.016 | [46109087446](https://github.com/Nggvanchi/AlgoVision/actions/runs/46109087446) SUCCESS |
| P2.1 / #95 | 1.829 | 153.523 | 58.016 | [46111481967](https://github.com/Nggvanchi/AlgoVision/actions/runs/46111481967) SUCCESS |
| P2.2 / #96 | 1.830 | 153.523 | 58.065 | [46114072966](https://github.com/Nggvanchi/AlgoVision/actions/runs/46114072966) SUCCESS |
| P3.1 / #97 | 1.830 | 153.523 | 58.065 | [46116476990](https://github.com/Nggvanchi/AlgoVision/actions/runs/46116476990) SUCCESS |
| P3.2 / #98 | 1.830 | 153.547 | 58.065 | [46119677070](https://github.com/Nggvanchi/AlgoVision/actions/runs/46119677070) SUCCESS |
| P4 / #99 trước M0 | 1.835 | 153.673 | 58.065 | Xem CI tích hợp và hậu merge bên dưới |

- C2 tăng 10 test (1.825 → 1.835); M0 đóng góp 615 test vào baseline tích hợp 2.450. Không giảm test. P4 local gzip mức 9 JS/CSS 44.942/10.578 B, raw headroom 327/435 B. Không so trực tiếp gzip mức 9 với gzip hiển thị Vite.
- P2.1: targeted 49/49, 375 trace khớp BASE; median Insertion mảng giảm 100 là 22,313 → 23,385 ms (+4,8%), CPU affinity/power mode/tải nền NOT VERIFIED, không kết luận nhân quả. P2.2: 13/13 targeted, 313 browser assertions, 19 PNG review tại 360/699/768/1280×900 DPR 1. P3.1: 9/9 targeted, bundle khớp byte. P3.2: 109/109 targeted, 728 browser assertions, 8 cặp ảnh khớp SHA-256.
- B-010 [#99](https://github.com/Nggvanchi/AlgoVision/pull/99): buildGraph dùng bản nháp nội bộ, giữ API snapshot, ID/slot/thứ tự kề và lỗi. Contracts 26/26 BASE/WIP, regression 324/324; 5 test mới. Benchmark Windows x64 Node 24.21.0, seed 0xC2, heap 512 MiB, timeout 30 s, 5 cặp process/workload cân bằng thứ tự, 5 warmup + 20 mẫu/process; 65 cặp, 2.600 mẫu, 13/13 workload đạt median/p95/memory. Heap đo quanh thao tác, MaxRSS cả vòng đời process; không suy toàn website nhanh tương ứng.
- Median BASE → WIP (ms), trung vị mức giảm theo cặp: sparse 300 vô hướng 50,437 → 0,588 (98,83%); có hướng 49,051 → 0,379 (99,23%); dense 64 vô hướng 25,479 → 3,342 (86,95%); có hướng 21,847 → 1,447 (93,43%). Chi phí dò cạnh trùng/chèn thứ tự còn phụ thuộc bậc đỉnh.
- Browser B-010: Chrome 152.0.7977.83 localhost, 360/1280×900 DPR 1, 5.532 assertions, 24 preset, 48 lượt BFS/DFS, 4 cặp ảnh khớp byte; không lỗi console/request trong phạm vi đo. Reuse theo báo cáo 13 hash khớp, không chạy mới; không suy thành cross-browser hoặc production smoke.
- M0 #100 đã CLOSED; #101 đồng bộ đúng 6 file M0, giữ 2 file Graph. Candidate PR #99 `f0c1bbb71868375c25ce56e73730e89c41da471e` và merge #99 khớp tree đã duyệt; 259 file ngoài phạm vi Graph nguyên vẹn. [CI tích hợp 46176598510](https://github.com/Nggvanchi/AlgoVision/actions/runs/46176598510) và [CI hậu merge 46176993561](https://github.com/Nggvanchi/AlgoVision/actions/runs/46176993561) SUCCESS đúng SHA, Ubuntu/Windows 2.450/2.450 mỗi OS, fail/skip/todo/cancelled=0, build/encoding 261 file PASS. CI hậu merge: Ubuntu 76,82 s, Windows 75,06 s (test duration).
- CI build hiển thị JS 153,67 kB (`index-BrQKDAlC.js`), CSS 58,06 kB (`index-Ce-bQ5Ju.css`) trên cả hai OS; PASS ngân sách raw 154.000/58.500 B. Số CI làm tròn, exact byte chưa đo lại trên merge SHA. [Vercel production](https://vercel.com/nggvanchi-4548/algo-vision/7JYLi4ckSpbC6rLiDkHJ1dfZQDVR) READY đúng merge SHA, alias algo-vision-gamma.vercel.app, không alias error; production interaction NOT VERIFIED.
- Evidence lịch sử và các giới hạn giữ nguyên; không suy đã kiểm artifact local hoặc runtime isolation/process cleanup. Xem [residual](https://github.com/Nggvanchi/AlgoVision/blob/e3243bde578936925d6d8acd99bd1f31db9580fd/docs/backlog.md#c2-p5--residual-hi%E1%BB%87n-h%C3%A0nh).

## C2-P1a — Baseline đo trên runtime hiện hữu

- BASE `fc9ef744d0991738058297ece069b68f8e659cbe`, tree `3e34bfbca9c0cc622fa73d889e5899eb4aac1eb5`. Local Windows 11 x64, Node 24.21.0. **1.825/1.825 test PASS**, 0 fail, skip, todo và cancelled.
- Build dùng cấu hình Vite mặc định và chuyển thư mục output ra ngoài repo. Bundle raw **JS 153.440 B / CSS 58.016 B**, gzip mức 9 bằng Node zlib **44.862 B / 10.577 B**. Dư địa raw so với trần 154.000/58.500 B lần lượt là **560/484 B**. Inventory native Rolldown có 57 module, với SHA-256 của asset trùng build canonical.
- **34 workload** cho Graph, Insertion và Searching. Seed `0xC2`, 5 lượt warmup và 20 mẫu mỗi workload, tổng 680 phép đo. Node dùng `--expose-gc` và `--max-old-space-size=512`, timeout 30 giây mỗi tiến trình. Hồ sơ ghi median, p95, IQR, MAD, delta heap/RSS tại các điểm lấy mẫu và maxRSS suốt vòng đời tiến trình.
- CPU affinity, power mode, tải nền và metadata CIM vẫn `NOT VERIFIED`. Searching Compare dùng happy-dom. Lượt đo P1a không có QA trình duyệt. Lỗi runner ban đầu và hồ sơ recovery được lưu cùng evidence.
- Hồ sơ P1a `EDU4-P2-1795777683205/c2-p1a-1795796211680/syntax-recovery-1795797269012` gồm `final-summary.json`, `benchmark-results.json`, `benchmark-commands.json`, `native-module-inventory.json` và log test/build. Closeout tài liệu tái sử dụng 205 mục manifest P1a và 181 mục hồ sơ readiness P1b. Trạng thái trial và các gate nằm ở [checkpoint C2-P1](https://github.com/Nggvanchi/AlgoVision/blob/e3243bde578936925d6d8acd99bd1f31db9580fd/docs/roadmap.md#c2-p1--checkpoint-baseline-và-closeout-tài-liệu).

## UI v2-3d.2a — contrast patch, Windows 2026-11-15

- Chưa commit: base 841a04e15f49fb828e36b28e2add8a1b37abd2ee; chỉ CSS transition,
  regression mới và docs. TDD RED 5 Adaptive/4 legacy GREEN → 9/9 GREEN.
- Mutation CSS bị bắt đúng; restore nguyên byte và đối chứng sau restore PASS.
- Browser fix: Edge 157.0.4341.46 / Chrome 152.0.7977.83, 1280×900 thực,
  ba lượt End→Home mỗi browser; 0 frame enabled dưới 4,5:1, min 7,1049:1;
  disabled min 4,8346:1, smoke sáu luồng 12/12 PASS.
- Mouse-only mới: 12/12 PASS (Edge 157/Chrome 152, 1280×900), 36 lựa chọn native mouse
  và 36 screenshot; artifact gui-mouse-2026-11-15T11-31-19-256Z. URL/window được kiểm
  trước input, không dùng keyboard/synthetic DOM events để chọn option. Server/browser QA đã dừng.
- Source/test không đổi từ full gate; không chạy lại suite. Đề xuất nghiệm thu chờ duyệt;
  không cộng trùng vào 297 PASS lịch sử hoặc coi 24 ca hoãn C4 là PASS.
- 24 zoom/screen reader NOT VERIFIED — chủ dự án chấp thuận hoãn C4, không phải PASS.
- Gate lần này: pnpm test **1796/1796 PASS**, 0 fail/skip/todo/cancelled, **41,136 s**.
  Build PASS, Vite 8.3.5, 160 ms; JS raw/gzip **153111/44652 B**, CSS **57973/10641 B**.
  JS không đổi, CSS +67 B raw so base; dưới trần 154000/58500 B. Encoding/diff PASS.
- [Báo cáo](https://github.com/Nggvanchi/AlgoVision/blob/e3243bde578936925d6d8acd99bd1f31db9580fd/docs/design/v2-learning-panel-contrast.md); giữ nguyên evidence 297 PASS cũ.

## UI v2-3d.1 — Learning Panel Dropdown, Windows 2026-11-15

- Branch feat/ui-v2-3d-learning-panel, base d639b42ad87e7f282950a88b653fd0030ea6350d;
  diff chưa commit. Lượt nghiệm thu này giữ nguyên code/template/test.
- Baseline trước sửa: 1775/1775 PASS, 0 fail/skip/todo/cancelled, 39,642 s;
  build PASS, JS raw/gzip 152843/44574 B, CSS 58402/10707 B.
- Sau triển khai ở lượt trước: TDD RED 12 → GREEN 12; full 1787/1787 PASS,
  0 fail/skip/todo/cancelled, 39,161 s. Build PASS, JS raw/gzip 153111/44652 B,
  CSS 57906/10624 B (gzip Node zlib mặc định). JS tăng 268 B, CSS giảm 496 B;
  dư 889/594 B dưới trần JS/CSS 154000/58500 B.
- Mutation nguồn 3/3 bị bắt đúng, heap 512 MB, timeout 30 s/test; restore/verify
  và so nguyên byte PASS. Chi tiết, hash và giới hạn bằng chứng tại [hợp đồng](https://github.com/Nggvanchi/AlgoVision/blob/e3243bde578936925d6d8acd99bd1f31db9580fd/docs/design/v2-learning-panel.md).
- Browser nghiệm thu: Chrome executable 152.0.7977.83 thoát 4294930433 do Crashpad;
  Edge executable 157.0.4341.46 tạo CDP nhưng kết nối loopback bị EACCES,
  kèm lỗi AppContainer; browser tích hợp timeout trang local. Không có viewport
  thực đo; mọi browser smoke và screen reader **NOT VERIFIED**. Không có bằng chứng P0/P1 UI mới,
  không suy thành UI PASS. Dev server và tiến trình thử đã dừng; không đổi bảo mật/cấu hình hệ thống.
- Kiểm lại sau cập nhật docs: regression 208/208 PASS (8,391 s); full pnpm test
  **1787/1787 PASS**, 0 fail/skip/todo/cancelled, **54,530 s**, exit 0.
  pnpm build PASS, Vite 8.3.5, 286 ms, exit 0; JS raw/gzip **153111/44652 B**,
  CSS **57906/10624 B**, không đổi so với lượt trước. Thời gian chỉ là số đo lượt này,
  không suy thành hồi quy hiệu năng. SHA-256 của cả 11 file code/template/test khớp
  trước lượt nghiệm thu; package.json/lockfile và các phần ngoài phạm vi không có diff.

## Lần đo lịch sử sau R6c

- Môi trường: Windows, Vite 8.3.5.
- `pnpm test`: 1.680 test, tất cả pass; 0 fail, 0 skipped.
- `pnpm build`: thành công.
- Bundle: JavaScript 150.493 B; CSS 57.207 B. HTML và gzip không phải ngưỡng được dùng lần đo này.
- Font tự host: 10 WOFF2, tổng 172.912 B, cùng 2 giấy phép OFL; ngưỡng ghi nhận 175 kB. Font không nằm trong bundle JS/CSS.

## UI v2-3c — P1 Library đã sửa, Windows 2026-11-15

- Chỉ chuyển h2 Giải thuật ra trước algorithm-panel, giữ ba section trực tiếp. Không sửa CSS/navigation trong lượt này; thêm một regression vị trí/hidden/Quay lại theo RED → GREEN. Library/accessibility/navigation 13/13 PASS (1,454 s), nhóm UI 347/347 PASS (8,995 s).
- Full pnpm test **1775/1775 PASS**, 0 fail/skipped/todo/cancelled, **37,268 s**. Không sửa/hạ assertion Library hoặc accessibility cũ.
- Build PASS, Vite 8.3.5, 139 ms, tổng lệnh 450 ms; JS raw/gzip **152843/44574 B**, CSS **58402/10707 B**, không đổi so với lượt trước. Gzip Node zlib mặc định; dư **1157/98 B** dưới trần 154000/58500 B. So base v2-3b: JS raw +109 B, CSS raw -78 B.
- Browser lại tại window.innerWidth 1600px/height 900: heading đứng trước panel ba section; Giải thuật → Bubble Sort → Quay lại giữ đúng hidden/title/h2; không page overflow hoặc Stage/Panel overlap. Panel 380px, bốn Big-O card client/scroll 166/166px. Browser version, exact 701/901 và các khoảng trống QA còn NOT VERIFIED như hợp đồng, không kế thừa thành PASS toàn diện.
- Mutation cũ được kế thừa sau đối chiếu byte: CSS/navigation không đổi; template chỉ đổi vị trí h2, đảo riêng phép chuyển trong bộ nhớ khớp SHA sau restore trước. Không chạy mutation mới. Template SHA aa9c5b4da5c5046296ae169c37738775407b49b602b64afec6fb3147e2e2f2c5; CSS fd2d047cdec180b24e0463e07a1eac42fa436ec19f17d43690485a0ea205b1a6; navigation eb0986c7e29e7e94a31e127b86cb1f53674f69721d4040687aedd316bd4392a4.
- Diff chưa commit, chờ nghiệm thu; không còn blocker P1 đã biết trong phạm vi kiểm, CSS còn ít headroom. Dev server đã dừng. Giữ nguyên các bản ghi FAIL lịch sử dưới đây; [hợp đồng và evidence](https://github.com/Nggvanchi/AlgoVision/blob/e3243bde578936925d6d8acd99bd1f31db9580fd/docs/design/v2-adaptive-layout.md).

### Lịch sử trước sửa vị trí h2 Library

## UI v2-3c — sửa hai blocker, Windows 2026-11-15

- Hai test accessibility RED trước sửa, hai regression Big-O/heading mới RED trước sửa; nhóm mục tiêu 20/20 PASS, nhóm UI 344/344 PASS (14,586 s), page-heading sau bổ sung assertion h2 Giải thuật 2/2 PASS. Giữ mọi assertion a11y cũ; tiêu đề h3→h2 giữ 54 computed properties.
- Build PASS trước full suite, Vite 294 ms: JS raw/gzip 152843/44574 B; CSS 58402/10707 B. Dư 1157/98 B dưới trần JS/CSS 154000/58500 B. So base: JS +109/+28 B, CSS -78/+123 B. Gzip Node zlib mặc định.
- Browser hai blocker PASS trong 110 case resize chín chi tiết (Hash thêm 1454/1456), không card/page overflow/overlap hoặc heading jump. Sorting 1600px Panel 380px: cả bốn card client/scroll 166/166px, thay lỗi 76/81px. window.innerWidth thực và giới hạn ở hợp đồng; exact 701/901 và browser version NOT VERIFIED. Keyboard mẫu slider/radio/accordion PASS, console warn/error rỗng; không suy thành QA toàn diện.
- Ba mutation mới: Big-O bốn cột, h2 Sorting→h3, hidden h2 Giải thuật đảo điều kiện. Đối chứng GREEN, mutant RED đúng assert, heap 512 MB/timeout 15 s, không tràn heap; restore/verify nguyên byte sau từng phép, snapshot đã clear. CSS SHA fd2d047cdec180b24e0463e07a1eac42fa436ec19f17d43690485a0ea205b1a6; template 544dae256baca98f785f2846c3eebbb4d87d84f75c37ea50fe052c668c888740; navigation eb0986c7e29e7e94a31e127b86cb1f53674f69721d4040687aedd316bd4392a4.
- **Full suite FAIL** sau restore: library-panels.test.js:28 không cho thêm h2 trực tiếp vào algorithm-panel vốn chỉ có ba section. Tổng PASS/FAIL chưa chốt từ phần summary, không dùng nhóm 344 PASS hoặc số 1770 cũ làm full gate hiện tại. Dừng sửa code, không sửa test Library, không chạy lại build sau regression. Chi tiết và phương án cần duyệt ở [hợp đồng](https://github.com/Nggvanchi/AlgoVision/blob/e3243bde578936925d6d8acd99bd1f31db9580fd/docs/design/v2-adaptive-layout.md). Không commit/push/merge; dev server đã dừng.

### Lịch sử triển khai và các lượt dừng trước đó

## UI v2-3c — Adaptive layout, Windows 2026-11-14

**Cập nhật page-heading:** navigation hidden đã sửa theo yêu cầu bổ sung, CSS/template không đổi. Hai file page-heading/navigation 7/7 PASS, 1,223 s (TDD RED → GREEN); nhóm liên quan phát hiện 2 test a11y-headings FAIL vì mất h2/nhảy h1→h3 trên màn chi tiết. Đã dừng theo chỉ dẫn, không sửa test accessibility/HTML, không chạy full suite/build sau regression. Các số 1770 PASS/bundle bên dưới là trước bổ sung navigation; hiện gate FAIL, bundle mới NOT VERIFIED. Chi tiết và hướng cần duyệt tại hợp đồng v2-adaptive-layout.

- Base `f14986febf78878404ee5d8e0b7e8ea75339b771`, branch `feat/ui-v2-3c`; PR #57 MERGED xác nhận Git local, CI hậu merge PASS theo chủ dự án. Cài frozen lockfile thành công từ cache (24 package reused, 0 downloaded, 643 ms); lockfile không đổi, Git sạch sau cài.
- Baseline phiên: 1762/1762 PASS, 0 fail/skip/todo/cancelled, 44,816 s; build PASS 241 ms, JS raw/gzip 152734/44546 B, CSS 58480/10584 B. Gzip Node zlib mặc định.
- Tối ưu CSS trước Grid: gom bảy nhóm SVG/badge trùng, 4770 computed-style comparisons KHỚP, 46 test liên quan PASS; artifact CSS 57816/10562 B (giảm 664/22 B). Không xóa selector/comment test cũ cần.
- TDD mới RED 8/8 → GREEN 8/8; thêm wrapper Stage/Panel năm màn, giữ ID/focus/reading order và live ngoài details. Test layout v2-3b thay một assertion block bằng ba assertion Grid/fallback/wrapper; không giảm test. Nhóm liên quan 118/118 PASS, 8,454 s.
- Full suite sau mutation restore **1770/1770 PASS**, 0 fail/skipped/todo/cancelled, **40,575 s**. Build PASS trước browser QA, Vite 8.3.5, 136 ms: JS raw/gzip **152734/44546 B** (không đổi), CSS **58292/10677 B** (raw -188 B, gzip +93 B so baseline). Headroom JS/CSS 1266/208 B dưới trần 154000/58500 B.
- Mutation nguồn min-width Stage, threshold Hash, wrapper Stage: đối chứng GREEN exit 0, mutant RED đúng assert exit 1; heap 512 MB, timeout 15 s, không tràn heap. Mỗi đối chứng 0,6 s/16 dòng; mutant 0,6 s, 34/4111/43 dòng. Restore/verify KHỚP nguyên byte sau từng phép, snapshot đã clear. CSS SHA-256 `803d8471c4089773332638ca21fb0885a2bd19a93f7ac4c26bef622e683f84f9`; template `0b5d77912cc41cc4900fcd849513dbaa0349d563f177313b6fa49b63340265f2`.
- Browser tích hợp mở được local trong lượt này. 75 case resize trên năm màn không thấy page overflow/Stage–Panel overlap trong mẫu; ngưỡng đo và giới hạn ở [hợp đồng](https://github.com/Nggvanchi/AlgoVision/blob/e3243bde578936925d6d8acd99bd1f31db9580fd/docs/design/v2-adaptive-layout.md). Browser version chính xác NOT VERIFIED; viewport yêu cầu 701/901 thực là 702/902.
- **Browser regression / P1:** Sorting tại viewport 1600px, Learning Panel 380px, hai card Big-O có scrollWidth 81px > clientWidth 76px. Dừng sửa code theo chỉ dẫn; không chạy thêm build/test sau phát hiện browser regression. Chưa nghiệm thu layout/breakpoint, không đóng gate dù test/build PASS. Đã dừng dev server; không commit/push/merge. Phần QA còn lại NOT VERIFIED được ghi riêng trong hợp đồng.

## UI v2-3b — Data Structures, Windows 2026-11-14

Trạng thái hiện tại: MERGED PR #57 tại `f14986febf78878404ee5d8e0b7e8ea75339b771`, CI hậu merge PASS theo chủ dự án. Bằng chứng đo trước commit dưới đây được giữ nguyên.

**Trạng thái mới nhất sau sửa hai regression được duyệt: test/build/bundle PASS; browser QA NOT VERIFIED.** Các số FAIL bên dưới giữ làm bằng chứng lần kiểm trước.

- Sửa tối thiểu: panel chung dùng `var(--panel-bg)` thực sự có hiệu lực (alias trỏ `--panel`); `.hash-table-frame` đứng cuối nhóm selector chung để bộ đọc test thấy padding/border. Không sửa test cũ/test mới, JS runtime hoặc template. Hai regression 2/2 PASS, 0 fail/skip/todo, 0,095 s; nhóm liên quan gồm 7 test mới 80/80 PASS, 4,019 s.
- Đối chiếu CSS trước/sau hai sửa bằng happy-dom: 164 phần tử × 25 thuộc tính × 8 viewport (360/640/700/760/768/900/1280/1440) × default/disabled = 65600 đối chiếu KHỚP; không thay browser render QA.
- Full `pnpm test` mới **1762/1762 PASS**, 0 fail/skipped/todo/cancelled, **47,274 s**. `pnpm build` PASS, Vite 8.3.5, 149 ms (tổng lệnh 743 ms): JS raw/gzip **152734/44546 B**, CSS raw/gzip **58480/10584 B** (Node zlib mặc định). So với trước sửa hai lỗi: JS +0/+0 B, CSS +3/+6 B; so với base: CSS +80/+37 B. Headroom JS/CSS **1266/20 B**, không nâng trần 154000/58500 B.
- Không mutation mới trong lượt sửa regression. Đối chiếu trong bộ nhớ: ngoài đúng hai sửa được duyệt, CSS khớp nguyên byte SHA sau restore mutation cũ. CSS cuối SHA-256 `198f5de35cbef85687250e40830b6b76d8b3f567df2cacb95116f1ca420a1a65`; test mới SHA-256 không đổi `ea02e938ee8d8d7c424a4e33bdd33559acd12d9b3a8d7e01856b8cb555c9ab1c`.
- Thử browser lại: Vite ready 528 ms, browser tích hợp vẫn `net::ERR_CONNECTION_TIMED_OUT` tại `http://127.0.0.1:5199/`; đã dừng dev server của phiên. Browser/CI/Vercel smoke/zoom thật/đa trình duyệt/thiết bị/screen reader vẫn NOT VERIFIED. Diff chờ nghiệm thu, chưa commit/push/merge.

### Bằng chứng lượt triển khai đầu và lần FAIL trước sửa

- Base `6ec0d593593be18bb94a543b182e632f747f98da`, branch `feat/ui-v2-3b`; diff chưa commit. Trước triển khai: 1755/1755 PASS, 0 fail/skip/todo/cancelled, 46,065 s; JS/CSS raw 152734/58400 B, gzip Node zlib mặc định 44546/10547 B. Dependencies đã đầy đủ, không cài lại trong triển khai.
- Chỉ `src/style.css`, test mới và docs; không sửa JS runtime/template/thuật toán. Sau gom/gỡ thuần: 2856 computed-style comparisons KHỚP bằng happy-dom trên 28 phần tử × 17 thuộc tính × 6 viewport; CSS artifact 57574 B/gzip 10505 B, giảm 826/42 B. Không coi đây là browser layout QA.
- TDD 7 test mới: RED 6 fail/1 pass trước CSS, GREEN 7/7 sau CSS. Nhóm regression liên quan 80/80 PASS (3,842 s); sau đó bổ sung assert computed style 360/760/1280 trong test mới, 7/7 PASS (0,676 s). Full suite **FAIL: 1760/1762 PASS, 2 FAIL, 0 skipped/todo/cancelled, 50,583 s**. Hai regression: `tests/dead-code-removed.test.js:101` yêu cầu đúng một nơi dùng `var(--panel-bg)` nhưng gom panel đã bỏ nơi dùng; `tests/hash-table-layout.test.js:128` đọc rule `.hash-table-frame` riêng không tìm thấy padding sau khi gom vào selector chung. Không sửa/giảm test; dừng triển khai theo gate người dùng, chờ duyệt xử lý CSS. Computed style tương đương không đủ bảo vệ các hợp đồng nguồn này.
- Build trước full suite PASS, Vite 8.3.5, 144 ms: JS raw/gzip 152734/44546 B (không đổi), CSS raw/gzip 58477/10578 B (+77/+31 B). Dư 1266 B JS và 23 B CSS dưới trần 154000/58500 B; không nâng ngân sách. CSS giữ nguyên sau build/mutation; không chạy lại build sau khi gate test FAIL.
- Mutation nguồn CSS, heap 512 MB, timeout 15 s/test: slider 0→240px (GREEN 0,6 s/16 dòng, mutant exit 1, 0,6 s/34 dòng); wrapper border 0→1px (GREEN 0,6 s/16 dòng, mutant exit 1, 0,6 s/36 dòng); control border-control→border (GREEN 0,7 s/16 dòng, mutant exit 1, 0,6 s/30 dòng). Tất cả mutant RED đúng assert, không tràn heap. Restore/verify KHỚP nguyên byte sau mỗi phép; snapshot tạm đã clear. CSS SHA-256 `c7158ca9a3ba30ffc1f58dc83c0ddba938b42bdd14076e05a85b69212f124a60`.
- Browser NOT VERIFIED: Vite local `127.0.0.1:5199` khởi chạy nhưng browser tích hợp trả `net::ERR_CONNECTION_TIMED_OUT`; đã dừng dev server. Không tác động Chrome cá nhân. CI/Vercel smoke/zoom thật 200%/đa trình duyệt/thiết bị thật/screen reader chưa xác minh. [Hợp đồng và checklist](https://github.com/Nggvanchi/AlgoVision/blob/e3243bde578936925d6d8acd99bd1f31db9580fd/docs/design/v2-data-structures.md). Chưa đóng exit gate UI v2-3.

## UI v2-3a — Sorting & Searching, test/build PASS, Windows 2026-11-14

Trạng thái hiện tại: MERGED PR #56 tại `6ec0d593593be18bb94a543b182e632f747f98da`. Các dòng bên dưới giữ nguyên bằng chứng đo trước commit; “diff chưa commit” mô tả thời điểm đo đó.

- Base `c9b5ed5f2992291502b36d38f5481f3fbd5c2e43`, branch `feat/ui-v2-3a`; diff chưa commit. Sản phẩm chỉ sửa `src/style.css`; không sửa runtime JS/template/dependency.
- Baseline đo trước triển khai trong phiên: 1748 PASS, 0 FAIL/skipped/todo/cancelled; 50,804 s. Build PASS, Vite 8.3.5, 268 ms: JS raw 152734 B, CSS raw 57994 B; gzip Node zlib mặc định 44546/10535 B. Dư 1266/506 B dưới trần 154000/58500 B.
- TDD: 7 test mới RED trên CSS cũ rồi GREEN; refinement nhãn dưới chân cột cũng RED → GREEN. Nhóm liên quan 167/167 PASS, 13,239 s; nhóm CSS/token/scroll riêng 274/274 PASS. Đối chiếu happy-dom 30 phần tử × 11 thuộc tính của BST/Hash/Graph không khác baseline; không phải browser layout QA.
- Lần trước full suite FAIL 1754/1755 do đổi comment mốc `/* Bảng phân tích thuật toán */`, khiến assert tại `tests/step-tools-css.test.js:88` đỏ. Đã khôi phục chính xác comment tại chỗ cũ, không sửa test hoặc logic CSS. Lần kiểm chứng mới nhất: test cũ và 7 test mới **17/17 PASS**, 0,847 s; full suite **1755/1755 PASS**, 0 FAIL/skipped/todo/cancelled, 46,798 s. Tăng 7 test so với baseline 1748.
- Build mới nhất **PASS**, Vite 8.3.5, 160 ms: JS raw 152734 B, CSS raw 58400 B; gzip Node zlib mặc định 44546/10547 B. So với baseline: JS raw/gzip +0/+0 B, CSS raw/gzip +406/+12 B. Dư 1266 B JS và 100 B CSS dưới trần 154000/58500 B. Đây là số đo artifact build mới, thay cho ước lượng lightningcss riêng trước đó.
- Ba mutation nguồn CSS đều bị bắt đúng assert, heap 512 MB, timeout 15 s/test, không tràn heap: font nhãn 12→8px (đối chứng 0,9 s / 16 dòng, mutant exit 1, 0,7 s / 34 dòng); viền wrapper 0→1px (0,8 s / 16 dòng; exit 1, 0,7 s / 36 dòng); min-width slider 0→240px (0,8 s / 16 dòng; exit 1, 0,7 s / 34 dòng). Mọi đối chứng exit 0/GREEN; mọi mutant ĐỎ đúng thông điệp. Snapshot restore/verify KHỚP sau từng phép; SHA-256 trước sửa comment `5ff0ba26bf59e266b7fc8d6c8c5fe01f9b5c0d94d11fe14ce92256e1d183319f`. CSS cuối `d5a9a47b342e7f077b86cea44049cfb36f2e46bb9d0a10fe4cf2d63521fa9ab1`; đối chiếu SHA sau chuẩn hóa duy nhất comment KHỚP bản đã khôi phục mutation. Không chạy mutation mới trong lượt sửa comment; không còn mutation tạm.
- Browser **NOT VERIFIED**: Vite `127.0.0.1:5199` khởi chạy, browser tích hợp trả `net::ERR_CONNECTION_TIMED_OUT`. Không tác động Chrome cá nhân. CI, Vercel smoke, zoom 200%, browser khác, thiết bị thật và screen reader chưa xác minh. Checklist ở [hợp đồng v2-3a](https://github.com/Nggvanchi/AlgoVision/blob/e3243bde578936925d6d8acd99bd1f31db9580fd/docs/design/v2-sorting-searching.md).
- Test/build/bundle đạt gate kỹ thuật; nghiệm thu UI/browser còn NOT VERIFIED, chưa đóng exit gate UI v2-3. Giữ diff để review, không commit/push/merge. Kiểm UTF-8 không BOM/LF, diff và phạm vi thực hiện sau cập nhật báo cáo.

## UI v2-2 — Dashboard & Library, Windows 2026-11-14

- Base `5e506b436c7021d46a061d57b57d96ae6ff0d40c`, branch `feat/ui-v2-dashboard-library`, thay đổi chưa commit. Không đổi runtime JS, template, controller hoặc Visualizer.
- TDD: 8 test mới RED trước CSS, GREEN sau triển khai. Full suite mới: 1748 PASS, 0 FAIL, 0 skipped, 0 todo; 41,159 s. Các regression dữ liệu/handlers/keyboard/live announcements cũ giữ nguyên; hai assertion layout v1 được thay bằng hợp đồng grid fluid/mobile v2 cụ thể, không hạ ngưỡng accessibility.
- Hai mutation nguồn CSS (grid bốn cột; ô tìm cố định 520px) bị regression mới bắt, exit 1, heap 512 MB, timeout 15 s; sau mỗi mutation khôi phục nguyên byte, test GREEN. SHA-256 sau khôi phục: `03c30f1fec40b20e5e7d460580004ada8c748fd256703a2aa6ba381a67e70172`.
- Build PASS: JS raw 152734 B, CSS raw 57994 B; so với Foundation JS +0 B, CSS -466 B. Đạt mục tiêu CSS <=58400 B; dư 1266 B JS, 506 B CSS dưới trần 154000/58500 B. Gzip Node zlib mặc định: JS 44546 B, CSS 10535 B (không phải ngưỡng nghiệm thu).
- Browser QA NOT VERIFIED: Vite local 127.0.0.1:5199 khởi chạy được nhưng trình duyệt tích hợp trả ERR_CONNECTION_TIMED_OUT. Không suy diễn test CSS/toán ngưỡng thành browser reflow PASS; các viewport và checklist còn lại ghi tại `docs/design/v2-dashboard-library.md`.
- Encoding UTF-8/LF, diff check và kiểm phạm vi chạy riêng sau cập nhật docs; không cài dependencies, không commit/push/PR.

## UI v2-1 — bằng chứng trước review, Windows ngày 2026-11-13

- Branch `feat/ui-v2-foundation`, base `07be7660c61459cb38e8426c5407904cca016aeb`; thay đổi chưa commit khi đo. Chỉ CSS, test và docs; không đổi JS runtime/template, Spec hoặc decisions v1.
- TDD: hợp đồng token light RED trước khi sửa CSS (23 giá trị palette chưa đúng); sau triển khai GREEN. Full suite trước review: 1739 tests PASS, 0 FAIL, 0 skipped, 0 todo, 45,327 s; tăng 14 test so với 1725 của R7c.
- `pnpm build` PASS (Vite 8.3.5): JS raw 152734 B, CSS raw 58452 B. So với R7c: JS +0 B, CSS +633 B. Dư 1266 B JS và 48 B CSS dưới trần 154000/58500 B. Gzip do Vite hiển thị: JS 44,81 kB, CSS 10,58 kB; không phải trần nghiệm thu.
- Build đầu CSS 58654 B vượt trần; đã gỡ luật hover/disabled dư trong phạm vi, không nâng ngân sách. Số đo cuối ở trên thay cho lần build vượt trần.
- Encoding UTF-8/LF, diff và test tương phản palette/control/focus/trạng thái PASS. Tính màu từ CSS không thay browser QA; xem `docs/design/v2-foundation.md`.
- Mutation nguồn CSS: đổi chữ chính thành trắng bị bốn test nền sáng bắt (exit 1, heap 512 MB). Snapshot helper không truy xuất được bản tạm giữa lệnh sandbox; đã khôi phục thay đổi chính xác và đối chiếu SHA-256 trước/sau: `ac6cd1d7ca0efac3a22d380bedc5987d859f77c1d1154da0f291def98f11cff5` (trước lần sửa comment thuần túy cuối). Full test/build cuối chạy sau khôi phục; không để mutation trong diff.
- Chrome 360/767/768/1279/1280/1440 CSS px: NOT VERIFIED, chưa có Chrome/CDP khả dụng trong phiên sandbox. Zoom thật 200%, Vercel browser smoke, Firefox/Safari/thiết bị thật/screen reader vẫn NOT VERIFIED. 137 case R7 là lịch sử của palette v1, không nghiệm thu light v2.
- Dashboard/Library/Visualizer redesign riêng và layout hai cột chưa triển khai. Browser QA và review còn lại; không commit/push/PR trong phiên này.

## UI v2-1 — nghiệm thu ba patch sau review

- Khôi phục marker comment `TOKEN --av-*` mà không đổi test; riêng `.hash-cell` đổi stroke từ viền trang trí sang `--border-control`. Viền ô/khung đạt 3,62:1/3,41:1 từ token thật. Giữ mọi viền trang trí khác.
- Regression Hash Table RED trước patch; test marker cũng RED. Sau patch, nhóm focused 154/154 PASS. Test track WebKit/Firefox giải nền và màu track từ CSS hiện hành, vẫn giữ ngưỡng >=3:1; không dùng cặp dark viết cứng.
- Full suite mới trên trạng thái cuối: 1740 PASS, 0 FAIL, 0 skipped, 0 todo; 55,857 s. Build PASS: JS raw 152734 B; CSS raw 58460 B (dư 1266/40 B dưới trần). Gzip đo bằng Node zlib mặc định: JS 44546 B, CSS 10529 B; khác thiết lập gzip do Vite hiển thị.
- Phạm vi cuối là 14 file (12 modified, 2 untracked): 13 file Foundation ban đầu cộng `tests/step-tools-css.test.js` đã được chủ dự án chỉ định sửa. Không stage/commit hoặc thay đổi runtime/template.
- Kiểm inventory Chrome trực tiếp: chỉ có cửa sổ cá nhân, chưa có cửa sổ QA riêng hoặc kết nối Chrome trong công cụ; không tác động cửa sổ cá nhân. Browser QA 360/767/768/1279/1280/1440 CSS px vẫn NOT VERIFIED; không dùng PASS của unit/CSS test thay cho browser.

## R7c — bằng chứng lịch sử, PR #51

- Baseline sau merge: `ef34955fa945a96336195c10dae6a5367ea2dfc6` ([PR #51](https://github.com/Nggvanchi/AlgoVision/pull/51)).
- Unit tests: 1725 PASS, 0 FAIL; build PASS. Đây là kết quả lịch sử R7c, không chạy lại trong Closeout docs-only.
- Bundle lịch sử: JS 152734 B; CSS 57819 B. So với trần hiện hành 154000 B/58500 B, dư 1266 B JS và 681 B CSS; không nâng ngân sách.
- DOM A1–A8 PASS; cleanup VERIFIED trong phạm vi R7c. Không thay thế xác minh screen reader hoặc mọi module ngoài phạm vi PR #51.

## R7d — Closeout PARTIAL PASS với accepted risks

- Chủ dự án phê duyệt Closeout PARTIAL PASS; không tuyên bố QA toàn diện. SHA của toàn bộ evidence: `ef34955fa945a96336195c10dae6a5367ea2dfc6`.
- 137 browser QA case duy nhất PASS = 124 kế thừa + 13 mới, đã đối chiếu SHA và tên case để không cộng trùng. Đây là browser cases, không cộng vào 1725 unit tests R7c.
- Môi trường evidence: Chrome 152.0.7977.83, Windows 10.0.26200 x64.
- 84 responsive case PASS = 12 màn × 7 viewport CSS (360, 700, 701, 767, 768, 1279, 1280 px): Dashboard, hai tab Library, Sorting, Searching, Array, Stack, Queue, Linked List, BST, Hash Table, Graph.
- Drawer/rail, focus restore, resize qua breakpoint, keyboard/controls và overflow PASS trong phạm vi case đã kiểm; viewport thấp và Chrome touch EMULATION PASS. Tab/Shift+Tab là kiểm mẫu (12 lượt Tab và một lượt ngược mỗi màn), không chứng minh mọi tổ hợp bàn phím. Touch emulation không chứng minh thiết bị thật.
- Evidence report: `r7d-evidence-1794568325490/report.json` (runner `r7d-qa-4`, artifact ngoài repo trong thư mục visualization của phiên QA). Report chứa 13 case mới và 124 PASS kế thừa từ report trước; 0 application exception, 0 console error, 0 failed request trong báo cáo, không phải phép đo mới tại Closeout.
- Không phát hiện P0/P1 trong phạm vi đã kiểm; không suy diễn bên ngoài. P0/P1 phát hiện sau cần patch riêng; P2 ghi backlog UI v2, không triển khai trong Closeout.
- Accepted risks đã được chủ dự án chấp thuận hoãn: Chrome zoom thật 200%, Vercel browser smoke 360/1280, Firefox, Safari, thiết bị thật và screen reader đều NOT VERIFIED. Không dùng CDP viewport/touch emulation để thay browser zoom hoặc thiết bị thật.
- Vercel deployment SUCCESS gắn đúng SHA trên GitHub ([deployment](https://vercel.com/nggvanchi-4548/algo-vision/Af9yL1YCJbnC2LHwDmJeRB4Ykykh)); trạng thái triển khai không chứng minh browser smoke PASS.
- Phiên Closeout docs-only: 137 browser cases, unit tests, build và mutation NOT RUN theo phạm vi đã duyệt; chỉ kiểm diff, UTF-8/LF, Markdown và tính nhất quán số liệu/tham chiếu. Giữ nguyên lịch sử R6c/R7a và ngân sách hiện hành.

## Ngân sách bundle lịch sử sau R6b/R6c

- JavaScript: tối đa 150.500 B.
- CSS: tối đa 57.500 B.
- Đây là giới hạn lịch sử; đã được thay thế sau R7a.

## Ngân sách bundle hiện hành đã duyệt sau R7a

- JavaScript: tối đa 154.000 B.
- CSS: tối đa 58.500 B.
- R7a bổ sung drawer modal, vòng focus bàn phím và khôi phục focus. Chủ dự án duyệt giữ nguyên các tính năng accessibility này và điều chỉnh ngân sách thay vì gỡ chúng.
- Build M0.4b ghi nhận JS 152.328 B và CSS 57.659 B; đây là số đo của lần build đó, không phải kết quả hiện tại. So với giới hạn mới, phần dự phòng khi đo là 1.672 B JS và 841 B CSS.
- Mỗi PR tiếp theo vẫn cần đo lại bằng cùng lệnh build và xin giới hạn riêng ở bước lập kế hoạch. Không tự nâng ngân sách.
- Số đo và giới hạn R6c ở trên là lịch sử; không dùng chúng làm kết quả build hiện tại.

## Lịch sử ngưỡng và số đo trước R6c

Chuyển nguyên số liệu từ tài liệu hướng dẫn cũ tại commit `59c99f0` để bảo toàn lịch sử. Các mức dưới đây không thay thế ngân sách hiện hành sau R7a; trần cuối Redesign là ước tính, không phải mức được áp dụng cho cleanup này.

Ngưỡng trước R6b (trần riêng của R6a, ƯỚC TÍNH không qua bản mẫu): JS <= 151,5 kB (gzip <= 44,5), CSS <= 56,5 kB (gzip <= 11,5); số đo sau R6a: 1636 test, JS 150.223 B, CSS 56.483 B.
Ngưỡng trước R6a (trần riêng của `feat/controller-seek`): JS <= 150,0 kB (gzip <= 44,0), CSS <= 55,5 kB (gzip <= 11,0); số đo sau PR đó: 1580 test, JS 149.903 B, CSS 55.079 B.
Trần cuối cho toàn Redesign (ước tính, người dùng đặt): JS <= 158 kB (gzip <= 46), CSS <= 64 kB (gzip <= 12,8). Trần của PR trước không áp cho PR sau: mỗi PR đo và đặt trần riêng.
Ngưỡng trước `feat/controller-seek` (trần riêng của R5c): JS <= 150,0 kB (gzip <= 44,0), CSS <= 55,5 kB (gzip <= 11,0); số đo sau R5c: 1547 test, JS 149.708 B, CSS 55.079 B. Ngưỡng trước R5c (trần riêng của R5b): JS <= 150,0 kB (gzip <= 44,0), CSS <= 55,0 kB (gzip <= 11,0); số đo sau R5b: 1527 test, JS 149.716 B, CSS 54.576 B. Ngưỡng trước R5b (trần riêng của R5a): JS <= 148,0 kB (gzip <= 43,5), CSS <= 53,5 kB (gzip <= 10,5); số đo sau R5a: 1482 test, JS 147.962 B, CSS 53.226 B. Ngưỡng trước R5a (trần riêng của R4): JS <= 147,0 kB (gzip <= 43,0), CSS <= 53,0 kB (gzip <= 10,5); số đo sau R4: 1444 test, JS 146.811 B, CSS 52.667 B. Ngưỡng trước R4 (trần riêng của R3): JS <= 147,0 kB (gzip <= 43,0), CSS <= 51,0 kB (gzip <= 10,5); số đo sau R3: 1415 test, JS 146.358 B, CSS 50.399 B. Ngưỡng trước R3 (trần riêng của R2): JS <= 146,0 kB (gzip <= 42,5), CSS <= 51,0 kB (gzip <= 10,5); trước nữa (sau khi gỡ Tiến độ học tập): CSS <= 49,5 kB (gzip <= 10,0). Đã duyệt hạ ngưỡng từ mức Phase 4 (JS 160 kB / gzip 47,0; CSS 52,5 kB / gzip 10,5) vì PR `chore/remove-learning-progress` gỡ mã và CSS của tiến độ
(JS -13,6 kB, CSS -3,1 kB so với `main` trước PR). Redesign v1.0: mỗi PR cần trần bundle riêng, duyệt ở bước lập kế hoạch; không nâng ngưỡng khi chưa được duyệt.

</details>

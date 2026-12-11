# Lộ trình AlgoVision

## Trạng thái và thứ tự triển khai

- UI5-P4 đã được owner nghiệm thu production trong phạm vi Sorting/Searching. RC đã đóng trong phạm vi kỹ thuật và desktop. [BASE và số đo](development-baseline.md#base-ui5-p4)
- Định hướng UI5 hiện hành là **AlgoVision Lab**, theo research đã duyệt. [Hợp đồng giao diện](design/current.md)
- Phụ thuộc phát hành giữ C4 → C5 → UI3 acceptance → GH → FC. C4 BLOCKED, P2.1 LOCKED, local config BLOCKED, RIGHTS_NOT_VERIFIED, GH DEFERRED và FC-8 LOCKED.

## R2 — Migration giao diện (owner approved)

R2 đã được owner chọn làm hợp đồng thiết kế mới. Migration cục bộ từ candidate LAB được pin, chưa publish; 17 trace / 240 bước đã đối chiếu line mapping. Build, font, runtime và 34 ảnh còn mở. Giữ LAB-2/PR #174 nguyên trạng; GH-01–09 vẫn DEFERRED theo dependency và approval riêng. Không thay các gate lịch sử bên dưới. [Hợp đồng R2](design/r2-contract.md).

**Checkpoint 10/12/2026 — Lessons & Repository Organization, owner approved, local partial.** Manifest 84M/35A/0D SHA-256 `1da615f72c19a73755f834e5b10779fe2576f864b845e59e9f19088daf00ba19`. `src/lessons/` là tên đã duyệt; cache test và chỉ mục Markdown/QA giữ trong phạm vi local. Đã bổ sung bridge đồng bộ Graph/BFS/DFS, Linear/Binary Search, trả focus, tốc độ bài mẫu và token trình bày dùng chung cho Dashboard/Library/custom. Chưa nghiệm thu DOM/browser; không mở khóa GH, C4 hoặc FC. [Chỉ mục tài liệu](README.md).

**Checkpoint tiếp theo — source geometry:** đối chiếu primitive 17/17 chủ đề và chữ/vị trí 15/15 chip, 51/51 test R2 không DOM, 620/620 meta, 5/5 mutation. Không phải visual acceptance. Full attempt 1641 PASS / 86 lỗi import, build/font/browser vẫn BLOCKED; skip link đã sửa, test DOM chưa chạy. [Baseline](development-baseline.md#r2--kiểm-tra-hình-học-nguồn-10122026).

**Validation Recovery Planning — owner approved (10/12/2026).** Chuẩn bị QA branch độc lập `qa/r2-desktop`, chưa tạo/publish; manifest QA 8A/0M/0D là đề xuất cần pin candidate cuối và approval riêng. Nguồn Inter/Noto Sans Mono đã pin Fontsource commit `8d43b4d24a9be5cb5e958cb21cc0345df7bb542f`, 99.084 B WOFF2 dự kiến; chưa lấy được binary, chưa build. Chip trạng thái đo text thực khi hiển thị và sau font load, 53/53 R2 subset và 620/620 meta PASS; runtime và 34 ảnh chưa xác minh. Giữ HOLD và thứ tự gate; xem [QA guide](../qa/README.md).

**QA Preparation & Candidate Finalization — owner approved (10/12/2026).** Exact QA allowlist 8A/0M/0D đã duyệt cục bộ (`411a5144de6604485872810f1027e07f3cd0e81d7529c47cdf692670239d7529`). Đã chuẩn bị đủ tám file trong overlay riêng, 19/19 QA self-test PASS (guard và loopback fixture), 53/53 R2 non-DOM và 620/620 meta chạy lại PASS. Manifest candidate HEAD/tree cuối còn null, preflight từ chối chạy khi chưa pin và thiếu SHA-256 font. DNS font vẫn BLOCKED, full regression/build/browser và 34 ảnh chưa nghiệm thu. Không publish, CI hoặc deployment; giữ HOLD MERGE và dependency. [Baseline](development-baseline.md#r2--qa-preparation--candidate-finalization-10122026) · [QA guide](../qa/README.md).

**Font Recovery — 10/12/2026.** 6/6 exact byte, Git blob SHA-1 và SHA-256 PASS; 4 WOFF2 kiểm family, wght 100–900 và tập glyph tiếng Việt theo helper. Tổng WOFF2 source 172104/175000 B (còn 2896 B). CSS local @font-face đã tích hợp, font cũ giữ nguyên; runtime và dist chưa xác minh. Node 22.16.0: 60/60 R2 non-DOM, 131/131 design-token, 620/620 meta PASS; full attempt 1650 PASS / 86 lỗi import happy-dom, build vite not found. HOLD MERGE, chưa publish/CI/deployment. Candidate tree local đã có đủ font; HEAD chưa tạo/pin, QA overlay chỉ cập nhật provenance và local tree, giữ fail-closed. Tiếp theo xác minh điều kiện publish/QA riêng; không mở AV2 trước acceptance.

**Checkpoint 11/12/2026 — R2 Windows CI và Asset Budget Recovery (local partial, HOLD MERGE).** [Run 48660249922](https://github.com/Nggvanchi/AlgoVision/actions/runs/48660249922), job 149558922598, attempt 1; candidate `7864967781780cd6e2e1ed2591a1bf4a20fec279`, QA `82013c78b06182a828a4ba6c615c90ba8c2c2a89`. Frozen install, 2646/2646 tests, encoding 319 file và build lần 1 PASS; bước 9 FAIL JS 198770/174000 B, CSS log khoảng 79750/74500 B; WOFF2 source 172104 B, dist NV. Không có build lần 2, browser hoặc ảnh runtime. Giữ nguyên run và branch QA lịch sử; R01 PASS, R10 FAIL, 10 gate NV. Dependency khôi phục trên Windows, không phải môi trường cục bộ.

Local budget refactoring: rút gọn catalog/knowledge, bỏ lặp map dòng mã giả và adapter/menu dư thừa; 71 module JS reachable giảm source 411610 → 407078 B (không phải Vite bundle), CSS 108420 B giữ nguyên. Toàn bộ 240 bước, metadata, mã giả, narration và primitive có cùng SHA-256 theo oracle candidate; thêm một test, không bỏ test. Local 192/192 subset (61 R2 + 131 token), 620/620 meta, full attempt 1651 PASS / 86 lỗi môi trường happy-dom; Vite chưa có, build mới NV. Gộp CSS thử nghiệm bị test hiện hành từ chối và đã hoàn nguyên; không nới test. Cần tối ưu kiến trúc shell/template và CSS theo cascade, đo lại toàn bộ raw dist, không dùng code splitting để lách budget. QA diagnostics/self-test sửa ở đề xuất độc lập, chưa publish; manifest fail closed, branch mới chỉ là đề xuất, không rerun CI cũ. Giữ budget 0 đồng, C4/GH/FC và HOLD MERGE.

| Mốc R2 | Trạng thái tại checkpoint |
| --- | --- |
| R2-0 | Design/plan/allowlist OWNER APPROVED |
| R2-1–4 | PARTIAL: 17 trace / 240 bước, source wiring, tổ chức tài liệu và QA; font source đã tích hợp, test DOM và build còn mở |
| R2-5 | BLOCKED: thiếu happy-dom/Vite/pnpm, chưa có 34 screenshot, native zoom và browser QA hợp lệ |
| R2-6 | HOLD: cần nghiệm thu kỹ thuật, visual, exact Preview và approval riêng trước publish/CI/merge |

**Tiếp theo:** hoàn tất R2-1–5 trên môi trường đã được phép có dependency từ lockfile, kiểm raw budget và font, nghiệm thu R2; sau đó quay lại chuỗi UI5/LAB closeout theo quyết định owner, rồi lập kế hoạch AV2 mở rộng cấu trúc/giải thuật. Không coi R2 là nghiệm thu LAB-2 hoặc thay dependency C4 → C5 → UI3 acceptance → GH → FC. GH/FC vẫn DEFERRED/LOCKED. Không tự tạo phase, branch, CI hoặc deployment.

## LAB — Hoàn thiện UI5

| Mốc | Phạm vi và trạng thái |
| --- | --- |
| **LAB-1 Full Transformation** | Candidate cho PR #174. Thương hiệu, 12 workspace, PlaybackBar, URL hash, Dashboard và danh mục. Completion áp dụng Desktop Only và giữ reflow, keyboard và zoom. Nghiệm thu kỹ thuật theo SHA, test, budget và integrity. |
| **LAB-2 Final Acceptance** | Chờ owner duyệt. Lab Design Acceptance theo research, xác minh Preview byte/hash, đủ 12 workspace, hoán đổi Sorting, chèn khóa mới Separate Chaining, theme/contrast, reflow desktop, zoom 200% và bàn phím. |
| **LAB-3 Integration & Closeout** | Chờ LAB-2 và phê duyệt tích hợp riêng. Chốt evidence, CI và nghiệm thu production theo phạm vi. Sau LAB-3, trở lại AV2 để mở rộng cấu trúc dữ liệu và giải thuật. |

Studio R4 và UI5-FINAL-1 là tiền thân kỹ thuật của LAB-1. UI5-FINAL-2 là lần nghiệm thu runtime lịch sử với HOLD (5 PASS, 0 FAIL, 5 NOT VERIFIED) dù đã thao tác 12/12 workspace. LAB-2 xác minh lại các khoảng trống trên candidate Lab mới. Giữ UI5-P5R BLOCKED và P5c 2 PASS, 3 FAIL, 3 NOT VERIFIED. [Việc mở và residual](backlog.md#việc-còn-mở)

### Prototype Fidelity Contract (owner approved)

Hợp đồng và dẫn chứng ở mục này áp dụng cho các candidate prototype trước Lab. Lab được đánh giá theo [Algorithm Lab](design/current.md).

- Chuẩn thiết kế: `AlgoVision-UI4-D2R3(2).html`, 679642 B, SHA-256 `a1effd34c75578fb97aded3efbc1d304c762612e71cf627648f1355de97094a9`; chế độ After (`data-design="after"`) là mục tiêu chính thức. Tái hiện giống hoặc gần giống nhất prototype, không chỉ lấy cảm hứng.
- Bám sát bố cục, palette Light/Dark, typography, icon, Hero gradient/lưới kỹ thuật/minh họa, Bento Grid bất đối xứng, Library, Sidebar, Command Palette, visualizer, playback, Learning Panel và motion. Giữ Plus Jakarta Sans, JetBrains Mono, Phosphor, Light/Dark/System, reduced motion và semantic cues.
- Dùng prototype làm visual reference, không sao chép nguyên file HTML, font base64 hoặc logic mô phỏng cũ vào production. Giữ thuật toán, snapshot, state, dữ liệu và nội dung học thuật thực của repository; đủ 10 cấu trúc và 7 giải thuật hiện hành. Không placeholder, dữ liệu giả hoặc tracking cá nhân.
- Native-first, tái sử dụng component. Cho phép đề xuất thay đổi hợp đồng bố cục cũ hoặc nâng budget nếu cần cho fidelity/accessibility; phải có đối chiếu hợp đồng cũ/mới, exact allowlist và approval riêng trước sửa. Không làm yếu test chức năng, thuật toán, accessibility hoặc security; không bypass budget verification.
- Mỗi phase phải đối chiếu ảnh render prototype/Preview cùng viewport, theme và trạng thái, ghi provenance, khác biệt và lý do; khác biệt đáng kể cần owner chấp nhận. Không dùng điểm tương đồng tự báo hoặc source audit thay browser evidence. Không đóng UI5 nếu chưa đạt Visual Fidelity Acceptance.

<details>
<summary>Lịch sử mốc, quyết định và phạm vi đã duyệt</summary>

## UI5-P2 — Bento Visual Foundation và Prototype Fidelity (08/12/2026)

- UI5-P0/P1 đã được owner duyệt; P2A/B/C và R1 Contrast Recovery/Budget Decision hoàn tất tích hợp. [PR #167](https://github.com/Nggvanchi/AlgoVision/pull/167) MERGED tại `a7231453d211a728ea33b8b5b7f85a5d84a8af57`, tree `c22c96be95d8ed1889987d8df523bdf51a48ce73`; [CI main #47985201513](https://github.com/Nggvanchi/AlgoVision/actions/runs/47985201513) Windows 2607/2607 PASS.
- P2D lịch sử 4 PASS/2 FAIL/2 NOT VERIFIED; R1 sửa hai lỗi contrast B03/B05, R2 7 PASS/0 FAIL/1 NOT VERIFIED. P2Ec Production Smoke 6 PASS/0 FAIL/1 NOT VERIFIED, contrast 16/16, đối chiếu độc lập 42/42, navigation 17/17 theo evidence; owner scoped acceptance. S01/R01 response byte/hash và deployment ID từ response NOT VERIFIED.
- Raw JS/CSS/WOFF2 156239/58559/73020 B; trần hiện hành 157000/65000/175000 B (WOFF2 từ Git tree). CSS limit 58500 → 65000 B đã được owner duyệt và tích hợp #167; không đổi cơ chế đo. P2 CLOSED — SCOPED TECHNICAL ACCEPTANCE chỉ khi PR closeout tài liệu merge và hậu kiểm PASS; chỉ nghiệm thu Bento Visual Foundation, chưa nghiệm thu Prototype Fidelity hay toàn bộ UI5.
- Checkpoint mới này thay trạng thái kế hoạch UI5 cũ bên dưới; MA đã CLOSED theo scoped acceptance trước đó. Không sửa các verdict, số liệu, heading hoặc anchor lịch sử.

| Mốc UI5 tiếp theo | Phạm vi (PLANNED, cần approval riêng) |
|---|---|
| P3A | Dashboard Fidelity: Hero nhiều lớp, Bento Grid năm nhóm, minh họa và palette sát After |
| P3B | Sidebar, Library, Command Palette sát After |
| P4 | Sorting/Searching workspace, giữ thuật toán và playback |
| P5 | Array/Matrix, Stack, Queue, Linked List; giữ các màn độc lập |
| P6 | BST, Hash Table, Graph; giữ invariant và operation |
| P7 | Playback, Learning Panel, motion và micro-interactions |
| P8 | Visual Fidelity QA, responsive, accessibility và contrast |
| P9 | Final regression, Production Smoke và UI5 closeout |

P3A chỉ READY FOR PLANNING sau P2Ed closeout PASS; không cấp quyền triển khai P3A/P3B từ tài liệu này. Giữ C4 BLOCKED, P2.1 LOCKED, local config BLOCKED, RIGHTS_NOT_VERIFIED và GH-01–09 PLANNED/DEFERRED. Giữ dependency C4 → C5 → UI3 acceptance → GH → FC và release gates hiện hành; mọi historical verdict và residual risk được bảo lưu.

## MA — Modular Architecture: nghiệm thu và closeout (08/12/2026)

- [PR #165](https://github.com/Nggvanchi/AlgoVision/pull/165) MERGED, chỉ MA-C01: dùng chung `bindPauseOnViewChange` cho Sorting/Searching/BST/Hash Table/Graph, giữ vị trí listener, state và navigation contract; không đổi registry, model, generator, test, CSS, dependency hoặc workflow.
- MA-P0/P1 audit và decision; P2A/B evidence review, P3 exact integration, P5a/b merge và CI main PASS. MA-C02 REJECT tại E05 (2602/2603), MA-C03/C04 DEFERRED, combined NOT RUN. Không cộng savings hoặc triển khai lazy loading.
- MA-P4/R1 BLOCKED lịch sử; R2 7 PASS, 0 FAIL, 3 NOT VERIFIED (L01/L02/L03), owner scoped acceptance riêng MA-C01. P5c Production Smoke 6 PASS, 0 FAIL, 1 NOT VERIFIED (S01 browser response byte/hash và deployment ID từ response), theo báo cáo Cloud Browser; closeout cần owner chấp nhận đúng phạm vi. Pause 5/5 và Resume đầy đủ 3/5 ở R2 và P5c; giữ hành vi chọn lại Sorting/Searching của BASE.
- Source merge `3b70e72f7d2db2badccd57f87fc8fe887bb51cac`, tree `d649aacc9f28a9965a7c91b5c80ed97ed6c968b7`; [CI main #47884246100](https://github.com/Nggvanchi/AlgoVision/actions/runs/47884246100) Windows 2603/2603 PASS; raw JS/CSS/WOFF2 156239/58192/73020 B, trần 157000/58500/175000 B (WOFF2 từ Git tree). JS giảm 264 B, CSS/WOFF2 không đổi.
- MA CLOSED — SCOPED TECHNICAL ACCEPTANCE chỉ khi owner chấp nhận P5c, PR closeout được merge và hậu kiểm PASS. Không suy thành full runtime/release qualification. UI5-P0 chỉ READY FOR PLANNING sau closeout, cần approval riêng; giữ mọi security gates và residual risks.

## GH — GitHub Repository Restructure: mở rộng phạm vi kế hoạch

GH mở rộng từ hồ sơ công bố sang tổ chức repository tổng thể, PLANNED/DEFERRED; xem [dependency GH gốc](#gh--hồ-sơ-công-bố-sau-ui-ổn-định). Không thay dependency C4 → C5 → UI3 acceptance → GH → FC; GH cần UI ổn định và các gate liên quan đã đạt, không mở khóa C4/C5 hay release. Ưu tiên MA closeout → UI5 → AV2 mở rộng cấu trúc/giải thuật; sau đó xử lý GH khi đủ dependency và có approval riêng.

| Mốc GH | Phạm vi dự kiến |
|---|---|
| GH-01 | Inventory remote-only: file, thư mục, dependency, owners và evidence |
| GH-02 | Đề xuất cây thư mục đơn giản, ranh giới module, giữ đường dẫn nếu phù hợp |
| GH-03 | Audit redundancy, import/reference, link, dynamic reference và nguồn học thuật |
| GH-04 | Tổ chức source/test/docs/assets/tools theo từng allowlist và PR nhỏ |
| GH-05 | README chuyên nghiệp, hướng dẫn sử dụng đúng chức năng hiện có |
| GH-06 | Sơ đồ kiến trúc thực tế, ảnh thật gắn SHA/browser/viewport |
| GH-07 | GitHub About/Topics/badges, Issues/PR templates; metadata mutation cần duyệt riêng |
| GH-08 | Inventory branch/PR/tag/release, WIP/evidence; không tự xóa hoặc viết lại lịch sử |
| GH-09 | Import/link/test discovery, CI/build/budget, encoding, regression, QA delta và closeout |

Không trùng phạm vi C5 cleanup residue sau release hoặc FC cleanup môi trường. Mọi di chuyển/xóa phải có exact path, chứng cứ reference, rollback/restore và approval riêng. Không đổi framework, thêm dependency, giảm test, làm mất evidence hoặc thay security/config. Không tạo roadmap cạnh tranh trong README; không dùng placeholder, dữ liệu giả hoặc tracking cá nhân. Final QA/Release giữ các gate và thứ tự hiện hành; GH-09 không thay thế C4. FC không được cấp quyền từ GH.

## AV2-NAV — Structure Navigation (07/12/2026)

- [PR #163](https://github.com/Nggvanchi/AlgoVision/pull/163) MERGED; bốn màn Array (Legacy), Static Array, Dynamic Array và Matrix độc lập; 10 mục cấu trúc đồng bộ Sidebar, Dashboard, Library và Global Search. Model, CSS và navigation/sidebar controller giữ nguyên.
- P0–P3 hoàn tất trong phạm vi đã duyệt; P4a/b exact candidate và CI PASS; P4c 12 PASS, 1 NOT VERIFIED (B12 runtime mobile, scoped acceptance riêng AV2-NAV). P5a/b merge và [CI main #47847124067](https://github.com/Nggvanchi/AlgoVision/actions/runs/47847124067) Windows 2603/2603 PASS; P5c Production Smoke 7/7 PASS theo evidence tại 1363 × 936 CSS px, DPR 1.
- Source merge `e9d100bc9c41382a938559658742dff0b9363fd4`, tree `bf39cd1f0d1df3c15911ccc81a2a1318a41df002`; raw JS/CSS/WOFF2 156503/58192/73020 B (WOFF2 từ Git tree), trần 157000/58500/175000 B. P5d docs-only; AV2-NAV CLOSED — TECHNICAL ACCEPTANCE chỉ sau merge closeout và hậu kiểm PASS.
- Giữ mọi historical verdict, C4 BLOCKED, P2.1 LOCKED, local config BLOCKED và RIGHTS_NOT_VERIFIED; không nâng phạm vi browser/mobile/release.

## Ưu tiên sau AV2-NAV — Budget Readiness và UI5

- Budget Readiness & Modular Architecture: audit read-only trước; đánh giá reuse, code splitting/lazy loading, initial và tổng raw assets, lifecycle, regression, security và chi phí. Không đổi định nghĩa budget, không tự nâng trần hoặc tích hợp dependency. Implementation cần approval riêng.
- UI5 — Soft Bento Learning: ghi vào roadmap theo yêu cầu owner, PLANNED, chưa duyệt implementation. Kế thừa D2R3 Futuristic Interactive Learning và UI4-TY; giữ Plus Jakarta Sans/JetBrains Mono, tokens, semantic cues, reduced motion, nội dung học thuật, state và accessibility.

| Mốc UI5 | Phạm vi và deliverable |
|---|---|
| P0/P1 | Audit D2R3 so với production, chốt Design Contract, Light/Dark/System, responsive và budget |
| P2/P3 | Dashboard Bento Grid, Hero, Library/card minh họa và Command Palette |
| P4 | Sorting/Searching workspace, giữ snapshot và playback contract |
| P5 | Linear structures: nhóm Array thu gọn, control compact, Learning Panel hai cột; Stack/Queue/Linked List |
| P6 | BST/Hash/Graph, bảo toàn thao tác và invariant |
| P7 | Playback, Learning Panel, micro-interactions, ưu tiên native-first |
| P8/P9 | Budget, regression, responsive/accessibility, Browser QA, production và closeout |

Thứ tự ưu tiên: AV2-NAV closeout → Budget Readiness & Modular Architecture → UI5 → AV2 mở rộng cấu trúc dữ liệu và giải thuật → Final QA/Release theo dependency/gate hiện hành. Không đưa chức năng placeholder, dữ liệu giả hoặc theo dõi tiến độ cá nhân vào production. Không tự mở khóa C4/C5 hoặc release; mọi phase cần plan và owner approval riêng.

## UI4-TY — Unified Typography (07/12/2026)

- [PR #161](https://github.com/Nggvanchi/AlgoVision/pull/161) MERGED; TY-P6a/b PASS, [CI main #47825998644](https://github.com/Nggvanchi/AlgoVision/actions/runs/47825998644) Windows 2555/2555 PASS. Inventory 281, integrity 278/278 ngoài allowlist; giữ branch `feat/ui4-typography`.
- P5R2 R01–R08 PASS 8/8 và P6c Production Smoke S01–S07 PASS 7/7 theo evidence Cloud Browser đã được owner chấp nhận, tại 1363 × 936 CSS px, DPR 1. B04/B05 FAIL lịch sử, B08 NOT VERIFIED — defer riêng Typography, T04 PARTIAL; không nâng verdict.
- Raw JS/CSS/WOFF2 156800/58192/73020 B (WOFF2 từ Git tree), trần 157000/58500/175000 B, headroom 200/308/101980 B. CSS soft budget acceptance chỉ cho exact candidate đã duyệt; không rebaseline hoặc cấp trước ngân sách.
- UI4-TY CLOSED — TECHNICAL ACCEPTANCE chỉ có hiệu lực khi PR closeout tài liệu được merge và hậu kiểm PASS. Các checkpoint cũ bên dưới giữ nguyên theo mốc lịch sử.
- AV2-NAV-P0/P1 PROPOSED: audit và Design Contract cho lựa chọn độc lập từng biến thể cấu trúc dữ liệu, ưu tiên Static Array và Matrix; bảo toàn Legacy/Dynamic Array, state, thuật toán và accessibility; dùng chung core khi phù hợp. Chưa duyệt triển khai source, không thêm mục chưa có chức năng.
- Giữ Matrix CLOSED, B12 acceptance riêng Matrix, BR-C02/C03/C05/C06/C07/C08 DEFERRED, combined NOT RUN, J09 acceptance riêng BR-C01, mọi security gates và residual risks; xem [backlog](backlog.md) và [baseline](development-baseline.md).

## AV2 — Matrix Foundation (06/12/2026)

- BR4 CLOSED — TECHNICAL ACCEPTANCE qua [PR #158](https://github.com/Nggvanchi/AlgoVision/pull/158), [CI main #47555971547](https://github.com/Nggvanchi/AlgoVision/actions/runs/47555971547); mục tiêu thu hồi 1000–2000 B chưa đạt. BRD-P0–P5 hoàn tất quyết định và cấp quyền nghiên cứu Matrix riêng.
- AV2-02A3 Matrix Foundation: 2×3, row-major, Access/Update/Reset, snapshot bất biến, bốn state Array độc lập. [PR #159](https://github.com/Nggvanchi/AlgoVision/pull/159) MERGED, [CI main #47612864520](https://github.com/Nggvanchi/AlgoVision/actions/runs/47612864520) Windows 2544/2544 PASS; P0–P5 CLOSED, MAT-01–16, M01–24, N01–16 và O01–16 PASS theo phạm vi evidence.
- Preview B01–B11 PASS; B12 desktop PASS, narrow viewport NOT VERIFIED — ACCEPTED riêng Matrix tại HEAD và tree đã pin. Production smoke S01–S07 PASS theo báo cáo Cloud Browser; không ghi Preview 12/12 PASS.
- Raw JS/CSS/WOFF2 156800/57925/73020 B; trần 157000/58500/175000 B, headroom 200/575/101980 B. Soft target JS 156800 B đạt đúng giới hạn; không tăng trần.
- P6a CLOSED; Matrix CLOSED — TECHNICAL ACCEPTANCE chỉ khi PR closeout tài liệu được merge và hậu kiểm PASS. UI4-TY Unified Typography là đề xuất sau Matrix, chưa duyệt triển khai; thuật toán mới và UI redesign cần approval riêng.
- Giữ BR-C02/C03/C05/C06/C07/C08 DEFERRED, combined NOT RUN, J09 acceptance riêng BR-C01, mọi security gates và residual risks; xem [backlog](backlog.md) và [baseline](development-baseline.md).

## AV2 — Extended Budget Recovery: BR-C04 (06/12/2026)

- BR3 CLOSED: [PR #156](https://github.com/Nggvanchi/AlgoVision/pull/156) MERGED, [CI main #47542939707](https://github.com/Nggvanchi/AlgoVision/actions/runs/47542939707) SUCCESS. Các checkpoint cũ bên dưới là lịch sử theo SHA, không phải quyền triển khai hiện hành.
- BR4-P0–P2 CLOSED (read-only audit/selection); P3 CLOSED (C04/C05 độc lập E01–E20 PASS theo Cloud evidence); P4 CLOSED (independent evidence review C04 PASS). BR-C04 MERGED, BR-C05 ACCEPT FOR INTEGRATION REVIEW — DEFERRED theo owner; BR-C02/C03/C06/C07/C08 DEFERRED, combined NOT RUN.
- BR4-P5 CLOSED: [PR #157](https://github.com/Nggvanchi/AlgoVision/pull/157) MERGED tại `28db346f791265b4d5fccc5ad016a4f60d3764ef`; F01–F16 và G01–G15 PASS, [CI main #47552841718](https://github.com/Nggvanchi/AlgoVision/actions/runs/47552841718) Windows 2532/2532 PASS; Linux Cloud 2532/2532 PASS trên exact candidate tree. Vercel production READY đúng merge SHA; production smoke NOT VERIFIED.
- Raw JS/CSS/WOFF2 156145/57736/73020 B; trần 157000/58500/175000 B giữ nguyên, headroom 855/764/101980 B. C04 thu hồi 310 B; tích lũy C01 + C04 446 B, mục tiêu kỳ vọng 1000–2000 B chưa đạt. Không cộng savings C02/C05 độc lập, không cấp trước ngân sách thuật toán mới.
- BR4-P6 Documentation Closeout chỉ tài liệu; BR4 CLOSED — TECHNICAL ACCEPTANCE khi PR closeout được merge và hậu kiểm PASS, không đồng nghĩa đạt mục tiêu thu hồi. Budget Readiness Decision là đề xuất sau closeout, cần approval riêng; thuật toán mới và UI redesign chưa được mở khóa.
- Ubuntu Actions NOT RUN cho C04; J09 acceptance riêng BR-C01. Giữ mọi residual risks và security gates, C4 BLOCKED, P2.1 LOCKED, local config BLOCKED, academic 40/40 OP; xem [backlog](backlog.md) và [baseline](development-baseline.md).

## AV2 — Budget Recovery: BR-C01 (05/12/2026)

- BR1 static audit CLOSED; BR2-P0 BLOCKED ban đầu do checkout Cloud lệch pin, giữ evidence. BR2-R1 recovery và experiments CLOSED; BR-C01 thu hồi 136 B, BR-C02 thu hồi 84 B độc lập (DEFERRED), không cộng savings.
- BR3-P0–P2 PASS, P3 CLOSED (14 PASS + J09 Ubuntu Actions NOT RUN — ACCEPTED), P4 CLOSED (K01–K13 PASS). [PR #155](https://github.com/Nggvanchi/AlgoVision/pull/155) MERGED, merge `37bd0ce5b3587103dbdaf236c6d82c3142d2fa6c`; [CI main #47538674008](https://github.com/Nggvanchi/AlgoVision/actions/runs/47538674008) Windows 2532/2532 PASS; Linux Cloud 2532/2532 PASS theo báo cáo trên exact candidate tree. BR3 CLOSED — TECHNICAL ACCEPTANCE khi PR closeout tài liệu được merge và hậu kiểm PASS.
- Raw JS/CSS/WOFF2 156455/57736/73020 B; trần 157000/58500/175000 B giữ nguyên, headroom 545/764/101980 B. Mức thu hồi nhỏ hơn mục tiêu kỳ vọng 1000–2000 B; không cấp trước ngân sách thuật toán mới.
- BR4 Extended Budget Recovery PROPOSED — LOCKED; BR-C03–C08 và combined candidate chưa được phép triển khai. BR-C02 giữ DEFERRED. Ưu tiên kế hoạch riêng sau closeout.
- Ubuntu-specific qualification, production smoke PR #155 và browser QA sâu NOT VERIFIED. Giữ mọi security gates, C4 BLOCKED, P2.1 LOCKED, local config BLOCKED và academic 40/40 OP; xem [backlog](backlog.md) và [baseline](development-baseline.md).

## AV2 — Static Array: nghiệm thu kỹ thuật (05/12/2026)

- **AV2-02A2 Static Array CLOSED — TECHNICAL ACCEPTANCE**, có hiệu lực khi PR closeout tài liệu được merge và hậu kiểm PASS. [PR #153](https://github.com/Nggvanchi/AlgoVision/pull/153), merge `452b20e0f3efe1d12007b06ebd546d453a50acc1`; [CI main #47522112009](https://github.com/Nggvanchi/AlgoVision/actions/runs/47522112009) đạt 2532/2532 PASS.
- Static Array cố định năm ô, Access/Update/Reset; state độc lập với Array legacy và Dynamic Array. Preview QA 16/16 nhóm, 91/91 phép kiểm; production smoke 7/7 PASS theo báo cáo Cloud Browser đã được owner nghiệm thu, tại viewport 1363 × 936 CSS px, DPR 1.
- Cross-platform Limited Acceptance chỉ áp dụng PR #153; responsive nhiều viewport, screen reader và deep C4 vẫn NOT VERIFIED. Xem [residual](backlog.md) và [baseline](development-baseline.md).
- Trần raw JS/CSS/WOFF2 157000/58500/175000 B có hiệu lực tại mốc Static Array; không cấp trước ngân sách cho mốc AV2 tiếp theo. Ưu tiên lập kế hoạch budget readiness sau closeout; chưa cấp quyền tối ưu hoặc phát triển cấu trúc dữ liệu mới.
- Giữ A2 EARLY BUDGET FAIL, BD1 REGRESSION FAIL, P2B BLOCKED và R1-C06 NOT VERIFIED là evidence lịch sử. Academic 40/40 OP; C4 BLOCKED, P2.1 LOCKED, local config BLOCKED; không đổi security gates hoặc mở lại luồng C4.

## AV2 — Checkpoint Foundation và Dynamic Array

| Mốc | Trạng thái và evidence |
|---|---|
| AV2-01D Foundation | CLOSED — TECHNICAL ACCEPTANCE. [PR #151](https://github.com/Nggvanchi/AlgoVision/pull/151), [CI main #47481475708](https://github.com/Nggvanchi/AlgoVision/actions/runs/47481475708), regression 2513/2513 PASS. |
| AV2-02A1 Dynamic Array | Candidate nghiên cứu có regression 2522/2522 PASS. Raw JS/CSS/WOFF2: 155704/57716/73020 B. Historical hard budget FAIL: JS vượt 1704 B so với trần 154000 B. |

Owner duyệt trần raw JS 156000 B riêng cho mốc Dynamic Array. Trần raw CSS và WOFF2 giữ ở 58500 B và 175000 B. Giới hạn mới chỉ có hiệu lực trên main sau khi tích hợp thành công. Quyết định này không cấp trước ngân sách cho toàn bộ AV2. Browser QA NOT VERIFIED.

## MC — Lộ trình hoàn thiện tinh gọn (01/12/2026)

Owner đã duyệt MC1–MC5 để hoàn thiện sản phẩm theo phạm vi học tập. Các checkpoint D3/C3 (kể cả heading “hiện hành”) và hồ sơ cũ bên dưới là lịch sử theo SHA, không phải quyền triển khai hiện tại. MC là luồng được duyệt riêng; không thay thế pin, gate hoặc verdict của C4 gốc.

| Giai đoạn | Trạng thái | Phạm vi |
|---|---|---|
| MC1 | CLOSED | Chốt phạm vi tinh gọn; hoãn browser qualification chuyên sâu, zoom 200% và screen reader. |
| MC2 | CLOSED | UI3 tích hợp qua [PR #130](https://github.com/Nggvanchi/AlgoVision/pull/130); CI main 2.452/2.452 mỗi OS; smoke 7/7 theo báo cáo owner. |
| MC3 | CLOSED | [PR #131](https://github.com/Nggvanchi/AlgoVision/pull/131), OPT-02/03 và bốn tệp scaffold; CI main 2.466/2.466 mỗi OS, build và bundle giữ nguyên. |
| MC4 | IN PROGRESS | README, sơ đồ kiến trúc, cập nhật tài liệu và hai ảnh thật đúng deployment; đóng sau merge và hậu kiểm. |
| MC5 | PLANNED | Final QA và quyết định phát hành phạm vi học tập; cần approval riêng. |

- Baseline MC4: `b0fd85892469f328f376de6d7452a97c840ef3ad`, tree `a5a00d63cf2e88cad307de63a9a43a1e809d374f`; [CI main #46571627730](https://github.com/Nggvanchi/AlgoVision/actions/runs/46571627730). 270 tracked files, JS/CSS raw 153.673/58.051 B, trần 154.000/58.500 B.
- C4 gốc BLOCKED, P2.1 LOCKED; approved R4c, security gates và evidence FAIL/NV giữ nguyên. Không dùng main MC làm baseline C4 mới; không rebaseline hoặc đổi trust. Final B/UI3-10 PARTIAL là verdict lịch sử của luồng gốc, không mâu thuẫn với MC2 minimal acceptance. Academic 40/40 OP; D1R-05 NV; Raw Budget CLOSED. PR #118–127 đã CLOSED — SUPERSEDED BY #130 theo owner; giữ 10/10 branch và HEAD đã pin, không merge lại.
- Local config BLOCKED, LIMITED ACCEPTANCE NOT GRANTED; không tác động laptop. Không mở lại C2/C3, không thêm công cụ hoặc dependency. Giữ nguyên hồ sơ, rights verdict và residual; MC5 chưa cấp quyền release/tag. Xem [residual MC](backlog.md#mc--residual-hiện-hành) và [evidence MC2/MC3](development-baseline.md#mc--evidence-mc2mc3).

## D3 — Checkpoint hiện hành (01/12/2026)

- C2/C3 CLOSED; giữ C01 REJECTED, C02 DEFERRED. D2-R1 CLOSED; D2 Candidate Recovery FAIL — STOPPED. D3-P0/P1/P2A–F COMPLETE trong phạm vi research/static audit/planning; không thay runtime verdict.
- Hai run [#46464737406](https://github.com/Nggvanchi/AlgoVision/actions/runs/46464737406) và [#46481290274](https://github.com/Nggvanchi/AlgoVision/actions/runs/46481290274) giữ FAIL. CfT REJECTED theo security policy hiện tại; C4 BLOCKED, P2.1 LOCKED. Approved R4c giữ nguyên; không fallback, đổi trust, rebaseline hoặc hạ security gate.
- Academic 40/40 OP trong phạm vi đã duyệt; D1R-05 NV. Raw Budget CLOSED; Final B/UI3-10 PARTIAL. PR #118–127 giữ OPEN/DRAFT và HEAD đã pin; không merge #127. Local config BLOCKED, LIMITED ACCEPTANCE NOT GRANTED.
- D3-P2 inventory 273/273 tracked files; static audit, không phải chứng nhận review từng dòng hoặc runtime. OPT-02C/03C CLOSED chỉ trong phạm vi Cloud Technical Acceptance: candidate tích lũy 2.465 tests, 274 file, integrity 272/272; CI hai OS và negative controls OPT-02 chưa chạy vẫn NV. Không coi candidate là main hoặc release.
- OPT-01A chuẩn bị patch ba tài liệu độc lập từ main đã pin; chưa publish/merge. Xem [residual D3](backlog.md#d3--residual-hiện-hành) và [evidence D2/D3/OPT](development-baseline.md#d3--evidence-d2d3opt).

### Lộ trình hoàn thiện (không cấp quyền triển khai)

| Bước | Trạng thái / điều kiện |
|---|---|
| OPT-01 / OPT-02–03 | Giữ patch tài liệu và candidate test cách ly; chờ owner review và gate tích hợp riêng, không merge vào baseline C4. |
| D3-P3 | PLANNED — rà phương án nguồn browser phù hợp pin/chữ ký/provenance, ngân sách 0; chưa chọn fallback hoặc dispatch. |
| C4 / P2.1 | BLOCKED / LOCKED — chỉ mở sau approval và toàn bộ gate bắt buộc, kể cả browser/a11y/zoom/thiết bị thật/production smoke; NV bắt buộc chặn release. |
| C5 / OPT-04 | DEFERRED — sau C4 release; rà reference và duyệt riêng từng file scaffold trước khi xóa. |
| UI3-10 | PARTIAL — giữ candidate UI3 hiện hữu; nghiệm thu delta và release gates theo dependency sau C5, không merge sớm. |
| GH → FC | DEFERRED — README, sơ đồ, ảnh thật sau UI ổn định; cleanup môi trường cuối chuỗi theo từng đường dẫn/approval. |

Thứ tự release C4 → C5 → UI3 acceptance → GH → FC không đổi. Công việc chuẩn bị cách ly không phải quyền merge hoặc đổi dependency; mọi PR tiếp theo cần plan/approval riêng. Không mở lại C2/C3, không cài tool mới, không giảm test count, không xóa evidence hoặc tác động laptop. Các checkpoint bên dưới là lịch sử tại SHA tương ứng.

## C3-P6 — Closeout remote-only

- **Trạng thái:** P0–P4 CLOSED; P5 evidence review PASS. C3 chỉ CLOSED sau khi owner chấp nhận closeout, PR tài liệu này được merge và hậu kiểm PASS. C4 khi đó READY FOR PLANNING, chưa cấp quyền triển khai.
- **Kết quả:** 119 file test, 2.451/2.451 tests mỗi OS, mutation 5/5 KILLED; Graph C01 REJECTED (time 14,2636906% < 15%), C02 Graph và Sidebar optimization DEFERRED. Không tích hợp ứng viên, không hạ gate. Giữ SB-01–07 và P4-D01/D02 tại [residual C3](backlog.md#c3-p6--residual-hiện-hành).
- **Evidence:** [P1](https://github.com/Nggvanchi/AlgoVision/actions/runs/46221955834), [P2](https://github.com/Nggvanchi/AlgoVision/actions/runs/46230414018), [P3](https://github.com/Nggvanchi/AlgoVision/actions/runs/46255105241), [CI main](https://github.com/Nggvanchi/AlgoVision/actions/runs/46254657121); xem [evidence P3–P5](development-baseline.md#c3-evidence-p3p5). P3 final PARTIAL do performance REJECTED, không đổi thành PASS.
- **Bàn giao:** main trước PR docs `b712106778de38b6fb302c7f1357d3629222d124`; BASE benchmark `34e01a3b8608f637e498483edeafd31291b5b459`; 263/263 file BASE nguyên byte theo Git tree. JS/CSS 153.673/58.065 B, trần 154.000/58.500 B.
- **Giới hạn:** local config BLOCKED, LIMITED ACCEPTANCE NOT GRANTED; peak heap, lưu trữ artifact lâu dài và runtime jscpd NOT VERIFIED. Không giảm coverage, không miễn G-EDU/G-STRUCT/G-RELEASE hoặc C4; Vercel SUCCESS không thay production smoke.
- **Tiếp theo:** C4 v1.0.0 → C5 → UI3-0…10 → GH → FC. Giữ mọi checkpoint, số đo và verdict lịch sử bên dưới; checkpoint mới là nguồn kế hoạch hiện hành.

## C3-P2.4 Closeout

- **F-WIN-1:** ba workflow Ubuntu C3 được ngừng sử dụng trong CI hiện hành. Nguồn lịch sử ở BASE trước migration: [mutation](https://github.com/Nggvanchi/AlgoVision/blob/75df0cb5e8edfd275c319d652a1e77322dd1038a/.github/workflows/c3-mutation-test.yml), [A/B](https://github.com/Nggvanchi/AlgoVision/blob/75df0cb5e8edfd275c319d652a1e77322dd1038a/.github/workflows/c3-test-ab.yml) và [profiling](https://github.com/Nggvanchi/AlgoVision/blob/75df0cb5e8edfd275c319d652a1e77322dd1038a/.github/workflows/c3-test-profile.yml). Giữ nguyên kết quả và các run C3 dưới đây.
- **Trạng thái:** C2 CLOSED qua PR #102; C3-P0/P1 và P2.0–P2.3 CLOSED. P2.4 chỉ CLOSED sau khi PR tài liệu này được merge và hậu kiểm đạt; C3-P3 khi đó READY FOR PLANNING, chưa cấp quyền triển khai. C3 toàn dự án vẫn OPEN.
- **Evidence:** [profiling #46221955834](https://github.com/Nggvanchi/AlgoVision/actions/runs/46221955834) PASS; [mutation #46230414018](https://github.com/Nggvanchi/AlgoVision/actions/runs/46230414018) attempt 1 PASS, 5/5 KILLED trong matrix đã duyệt, CT01–13 và NC01–04 PASS. PR #106 bổ sung regression test MUT-02; PR #107 sửa classifier. Insertion negative control/mutation đã đạt; không miễn G-STRUCT.
- **Baseline bàn giao:** 119 test files, 2.451/2.451 tests; exact JS/CSS 153.673/58.065 B, trần 154.000/58.500 B. BASE profiling và mutation khác nhau, giữ pin riêng tại [evidence C3](development-baseline.md#c3-evidence-p1-p2). Xem [residual hiện hành](backlog.md#c3-residual).
- **C3-P3–P6:** P3 helper/fixture DOM, P4 rà chi phí test trùng, P5 regression và đo A/B, P6 closeout. Ưu tiên audit graph-controller, sidebar-navigation, sidebar-collapse-drawer; đo lại baseline từng ứng viên, tối đa ba ứng viên, 5 cặp A/B xen kẽ theo kế hoạch duyệt riêng. Không giảm số test dưới 2.451, bỏ assertion/skip, nới heap/timeout hoặc đổi hành vi sản phẩm. Chưa pin ngưỡng hiệu năng cuối cho P3.
- **Giới hạn:** remote-only; local config BLOCKED, LIMITED ACCEPTANCE NOT GRANTED; không cài dependency, rebaseline config hoặc mở trust. G-EDU/G-STRUCT/G-RELEASE và C4 vẫn OPEN. Giữ thứ tự C4 v1.0.0 → C5 → UI3-0…10 → GH → FC.
- **Cách đọc:** checkpoint này cập nhật trạng thái C3; các checkpoint C2/EDU/M0 cũ, số đo và verdict FAIL lịch sử giữ nguyên. Không coi profiling lịch sử là kết quả tối ưu mới.

## C2-P5 — Closeout remote-only

- **C2-P1 đến P4 đã CLOSED; P5.1 evidence review và P5.2 quyết định owner đã hoàn tất.** C2 chuyển CLOSED khi PR docs-only P5.3 được merge và hậu kiểm đạt; trước đó là CLOSEOUT PENDING. C3 chỉ READY FOR PLANNING sau C2 CLOSED, chưa cấp quyền triển khai.
- **Baseline sản phẩm:** [merge PR #99](https://github.com/Nggvanchi/AlgoVision/commit/50ed5207519bad044775f4787f16ebf23c21263e), tree `a76a8ee597aedbf6d13e3ed3684aa6a0ac1982a2`. PR #94–#99 đã merge, #101 đồng bộ M0 vào nhánh C2; M0 CLOSED qua #100, không lặp audit.
- **Kết quả:** [CI tích hợp](https://github.com/Nggvanchi/AlgoVision/actions/runs/46176598510) và [CI hậu merge](https://github.com/Nggvanchi/AlgoVision/actions/runs/46176993561) đều SUCCESS, Ubuntu/Windows mỗi OS 2.450/2.450, fail/skip/todo/cancelled=0, build/encoding 261 file PASS. Vercel production READY đúng merge SHA; không suy thành production smoke. Xem [baseline C2](development-baseline.md#c2-p5--evidence-tổng-hợp) và [residual C2](backlog.md#c2-p5--residual-hiện-hành).
- **Quyết định owner P5.2:** cho phép closeout remote-only, không cấp config acceptance. Local config gate BLOCKED, LIMITED ACCEPTANCE NOT GRANTED; approved SHA-256 `0fea0bb95430acc922706ffd39e714241be5cd241b2c9c5cfa077fcddbacf91f` không đổi. Candidate lịch sử `c4443ce489c93f41b982fcf084bf6bdb6bda37d222353b3140ae7845a39b8d29` không được chấp nhận; exact byte/semantic delta NOT VERIFIED, Git status local BLOCKED. Khôi phục local DEFERRED, cần quyết định riêng; không rebaseline, bypass hoặc mở trust, không cấp quyền thao tác local ở C3.
- **Bàn giao C3:** baseline remote 2.450 tests; giữ test count, assertions, cách ly và tính quyết định; negative control Insertion và mutation bắt buộc. Dùng test-profile/mutation-test hiện hữu theo kế hoạch riêng; không install hoặc trial tự động. C4 release v1.0.0 → C5 → UI3-0…10 → GH → FC giữ nguyên thứ tự và gate.
- **Giữ nguyên:** academic acceptance 40/40 trong phạm vi đã duyệt, 8 source ID, 40 OP/80 mapping ID, source_status và routing lịch sử 2 READY/38 DEFER; RIGHTS_NOT_VERIFIED, G-EDU/G-STRUCT/G-RELEASE, mọi residual và gate C4. Ngân sách JS/CSS raw 154.000/58.500 B không đổi.
- **Cách đọc:** checkpoint này và residual C2 mới là trạng thái hiện hành; các checkpoint cũ, kể cả chữ “hiện hành”, các trạng thái OPEN/NOT STARTED và số đo trước đó, là lịch sử tại thời điểm ghi. Giữ heading/anchor và hồ sơ gốc.

## C2-P1 — Checkpoint baseline và closeout tài liệu

- **EDU-4 đã đóng academic acceptance.** [Hồ sơ Graph](education/edu4-graph-source-evidence.md) và [mapping](education/knowledge-mapping.md) đã công bố qua PR #93 tại `fc9ef744d0991738058297ece069b68f8e659cbe`. Owner đã chấp nhận **40/40 OP** theo hợp đồng thuật toán, giả định và mô hình chi phí đã duyệt. Giữ 8 source ID, 40 OP/80 mapping ID, `source_status`, routing lịch sử 2 READY/38 DEFER và `RIGHTS_NOT_VERIFIED` cho tài liệu bên thứ ba.
- **C2 đang triển khai.** P1a đã có [baseline đo được](development-baseline.md#c2-p1a--baseline-đo-trên-runtime-hiện-hữu) gồm 34 workload, 1.825 test, bundle raw JS 153.440 B / CSS 58.016 B. Closeout P1 là diff hai tài liệu chờ duyệt commit. Các số liệu được tái sử dụng từ P1a.
- **P1b — Knip và jscpd `DEFERRED — ENV_BLOCKED`.** Giữ 205 mục artifact P1a, 181 mục readiness P1b và hồ sơ static của 22 package. Runtime trial chưa chạy. Findings và kết quả PASS của hai công cụ chưa có.
- **P2 chờ phê duyệt từng bản sửa TDD.** Thứ tự là Insertion step-limit, rồi VIS-01 của Linked List. VIS-01 vẫn `PRE_EXISTING / OPEN` cho tới khi nghiệm thu validation, focus và hiển thị trên trình duyệt. Insertion negative control và mutation vẫn bắt buộc ở C3. P3 đơn giản hóa source, P4 tối ưu có số đo và P5 closeout C2 còn chờ kế hoạch tương ứng.
- **Giới hạn chấp nhận.** Config SHA-256 `0fea0bb95430acc922706ffd39e714241be5cd241b2c9c5cfa077fcddbacf91f` chỉ được chấp nhận cho Git/Node/editor ở worktree C2, trong closeout docs và P2 sau phê duyệt riêng. Manifest và lịch sử checkpoint được giữ. Chính sách luân chuyển hữu hạn áp dụng trong closeout P1 và hết hiệu lực khi closeout hoàn tất. Exact byte/semantic delta, attribution, IPC và runtime overrides vẫn `NOT VERIFIED`.
- **Residual và release gates.** Giữ EX-03/EX-04, historical config drift `UNKNOWN`, `ARTIFACT_PERSISTENCE_NOT_VERIFIED` lịch sử, giới hạn runtime isolation và cleanup, cùng residual Graph về arithmetic, ID, resource, caller mutation và 8 slot render. G-EDU, G-STRUCT, G-RELEASE và C4 vẫn mở, gồm screen reader, zoom, cross-browser và production QA. Các checkpoint ghi ngày bên dưới giữ trạng thái theo thời điểm của từng hồ sơ.

## Unified Roadmap — Checkpoint hiện hành, 26/11/2026

**EDU-3A CLOSED; academic docs PUBLISHED/CLOSED qua [#82](https://github.com/Nggvanchi/AlgoVision/pull/82); academic acceptance toàn dự án 20/40 (OP-01–20). EDU-3 toàn giai đoạn vẫn IN_PROGRESS/PARTIAL.** Owner acceptance chỉ trong giả định/mô hình chi phí và phạm vi nội dung AlgoVision tự biên soạn đã duyệt; quyền tài liệu bên thứ ba vẫn RIGHTS_NOT_VERIFIED.

- **BASE hiện hành:** merge [`1f8b2f42ccbd02d0c0ac046c016b1bb2c0d198e4`](https://github.com/Nggvanchi/AlgoVision/commit/1f8b2f42ccbd02d0c0ac046c016b1bb2c0d198e4), tree `33817815222e06c64fc0db5695f455de1f4ce233`. [CI hậu merge 45800129351](https://github.com/Nggvanchi/AlgoVision/actions/runs/45800129351): Ubuntu/Windows mỗi OS **1818/1818**, 0 fail/skip/todo/cancelled, build/encoding SUCCESS; Vercel SUCCESS. Đây là CI trên đúng merge SHA, không phải local QA mới của bản sync này.
- **Acceptance/G5:** [mapping mục 16](education/knowledge-mapping.md#16-edu-3a--owner-academic-closeout-26112026), [hồ sơ EDU-3A mục 8](education/edu3a-linear-source-evidence.md#8-edu-3a--acceptance-và-g5-bridge), evidence #80/#81 và #82. Giữ 8 source ID, 40 OP/80 mapping ID, source_status và routing lịch sử 2 READY/38 DEFER.
- **Reuse A2 theo hash:** local 1818/1818, JS/CSS raw **153845/58016 B**, headroom **155/484 B**; Chrome 152, bốn module × 360/699/768/1280×900 DPR=1, functional **16/16**, **448/448 assertions PASS**, visual **12/16 PASS, 4/16 FAIL**. VIS-01 PRE_EXISTING chưa sửa, bắt buộc xử lý trước C4/release. Không gộp local QA, CI PR và CI hậu merge; không suy Chrome localhost thành production QA.
- **Trạng thái tiếp theo:** EDU-3B — BST OP-21–29 (**9 OP**), EDU-3C — Hash Table OP-30–32 (**3 OP**), EDU-4 — Graph OP-33–40 (**8 OP**) **NOT STARTED** về giai đoạn nội dung học thuật. Đây không phải quyền mở scope hoặc audit/triển khai các nhóm đó.
- **Residual/gate:** giữ VIS-01, Insertion step-limit C2 và negative/mutation C3 bắt buộc trước release; EX-03/EX-04, historical config drift UNKNOWN, attribution/IPC/runtime overrides NOT VERIFIED, ARTIFACT_PERSISTENCE_NOT_VERIFIED lịch sử, runtime isolation/process cleanup NOT VERIFIED. G-EDU/G-STRUCT/G-RELEASE, C4, screen reader, zoom, cross-browser và production còn mở. Limited config acceptance chỉ cho workflow đã review; không mở rộng trust hoặc rebaseline.
- **Cách đọc lịch sử:** các checkpoint phía dưới, kể cả chữ “hiện hành”, 0/40, 5/40, NOT STARTED hoặc “chưa commit/publish/merge”, mô tả thời điểm ghi. Không sửa lại lịch sử để nhận đã có evidence mới. #82 đã publish academic docs; **bản Unified Roadmap Sync này chưa commit/PR/merge**.
- **Một nguồn kế hoạch:** roadmap này giữ dependency, scope, deliverable và exit gate; [backlog](backlog.md#residual-hiện-hành--unified-sync-26112026) chỉ giữ findings/residual/pending tasks và liên kết. Không tạo roadmap phụ.

## EDU2-F — Closeout hiện hành, 25/11/2026

**EDU-2 CLOSED theo owner acceptance:** hoàn tất 5/5 OP (OP-16–20), gồm nền tảng chi phí, Sorting, Searching và Compare trong phạm vi đã nghiệm thu; academic acceptance toàn dự án **5/40**, không nâng 35 OP còn lại. Đây là quyết định closeout owner đã phê duyệt; bản đồng bộ docs EDU2-F này **chưa commit/PR/merge**, không giả nhận đã publish patch hoặc có CI mới.

- Baseline sản phẩm: [PR #78](https://github.com/Nggvanchi/AlgoVision/pull/78) đã MERGED, SHA [`71c840b8b417fed4a752fd43749e76db8a4ae53d`](https://github.com/Nggvanchi/AlgoVision/commit/71c840b8b417fed4a752fd43749e76db8a4ae53d), tree `ff0c79c3a4e085f6b89dfd84416e4ff9c1eeabcf`. [Mapping/acceptance và G5 bridge](education/knowledge-mapping.md#14-edu2-f--owner-closeout-25112026) nối hồ sơ OP-16–20; quyền công bố chỉ áp dụng nội dung AlgoVision tự biên soạn thực tế được owner xác nhận.
- **Evidence hiện hành tại BASE:** [CI hậu merge 45637065693](https://github.com/Nggvanchi/AlgoVision/actions/runs/45637065693), event push/main đúng merge SHA, Ubuntu/Windows **1810/1810 PASS**, không skip; test/build/encoding SUCCESS. Đây là CI hậu merge, khác local QA và CI PR.
- **Evidence tái sử dụng theo runtime blob/hash:** AC3b-ex04-1795611082619 — full local 1810/1810, JS/CSS raw **153845/58016 B** (headroom **155/484 B**); TDD 3 RED/GREEN và một negative control wording đã khôi phục byte/hash; Chrome Sorting **12/12** (3 thuật toán × 360/768/1280/1440×900 CSS px, DPR delta≤1e-6), ảnh inline đã review. Searching/Compare reuse 8 cases/568 assertions theo hash; không coi là lần chạy mới hoặc production QA. EDU2-F docs-only không lặp test/build/browser khi runtime nguyên byte.
- **Lịch sử:** checkpoint AC3b, OP20, EDU-R và các mốc trước đó giữ nguyên; chữ “hiện hành”, PARTIAL, 0/40 hoặc chưa commit/merge trong các checkpoint đó mô tả thời điểm ghi nhận. Trạng thái mới đọc tại EDU2-F; không viết lại evidence cũ hoặc gán số liệu #77 cho lần đo #78.
- **Giữ nguyên:** 8 source ID, 40 OP/80 mapping ID, source_status và routing lịch sử 2 READY/38 DEFER. Quyền tài liệu bên thứ ba **RIGHTS_NOT_VERIFIED**; owner closeout không cấp quyền bên thứ ba hoặc nâng source_status.
- **Residual bắt buộc:** EX-03 historical NOT VERIFIED; EX-04 chỉ chấp nhận baseline config hiện tại, historical config drift vẫn NOT VERIFIED. **ARTIFACT_PERSISTENCE_NOT_VERIFIED**, runtime Chrome profile isolation và cleanup toàn bộ process/profile **NOT VERIFIED**. Insertion step-limit **C2**, negative/mutation **C3**, bắt buộc trước release, không miễn G-STRUCT.
- **Tiếp theo:** EDU-3 **READY FOR PLANNING, NOT STARTED**; chưa triển khai hoặc tự mở scope. G-EDU/G-STRUCT/G-RELEASE và C4 còn mở; giữ dependency v1.0.0 và mọi gate screen reader/cross-browser/production.

## EDU2-AC3b — Acceptance sync (25/11/2026)

- **EDU-2: IN_PROGRESS/PARTIAL, chưa CLOSED.** Năm OP-16–20 đã TECHNICAL CLOSED; owner chấp nhận claims trong phạm vi AC2a/AC3a và căn cứ công bố nội dung tự biên soạn thực tế. Academic acceptance hiện hành **5/40**, không nâng 35 OP còn lại. Bản sync này **chưa commit/publish/merge**; closeout chính thức cần review riêng.
- [Mapping và G5 bridge](education/knowledge-mapping.md#13-edu2-ac3b--acceptance-hiện-hành-op-1620) nối hồ sơ OP-16–20, technical PR và [#77](https://github.com/Nggvanchi/AlgoVision/pull/77), BASE `e558deed7b8daba179520367722db9edeec5e757`. Giữ 8 source ID, 40 OP/80 mapping ID, routing lịch sử 2 READY/38 DEFER, source_status và lịch sử; các checkpoint 0/40/REVIEW_PENDING bên dưới là trạng thái tại thời điểm cũ.
- Quyền chỉ áp dụng nội dung AlgoVision tự biên soạn đã được owner xác nhận; tài liệu bên thứ ba vẫn **RIGHTS_NOT_VERIFIED** theo Policy B. Không suy quyền từ MIT, technical PASS hoặc owner approval; không ingestion mới.
- Insertion step-limit **DEFER C2**, negative/mutation **C3**, bắt buộc trước release, không miễn **G-STRUCT**. G-EDU/G-STRUCT/G-RELEASE toàn dự án, C4/production và screen reader/cross-browser còn mở; chưa mở EDU-3/UI v3.
- Evidence lịch sử #77: 1810/1810 tests, mutation/control 5/5, raw JS/CSS 153834/58016 B; [CI hậu merge 45549814244](https://github.com/Nggvanchi/AlgoVision/actions/runs/45549814244) Ubuntu/Windows test/build/encoding trên BASE. Không nhận đây là lần đo AC3b; kết quả AC3b và browser Sorting phải có evidence mới, Searching/Compare chỉ reuse theo hash/phạm vi nguyên byte.
- **EX-03 historical NOT VERIFIED** giữ nguyên. EX-04 chấp nhận baseline config hiện tại; historical config drift, runtime Chrome profile isolation và cleanup toàn bộ process/profile vẫn NOT VERIFIED. Không thay dependency/scope/exit gate.

Giữ các bảng dưới đây làm lịch sử. Lộ trình tiếp theo và gate v1.0.0 nằm ở mục
[Chuẩn hóa v1.0.0](#chuẩn-hóa-v100). Chỉ bắt đầu giai đoạn mới khi người dùng duyệt kế hoạch;
mỗi PR một branch, một mục tiêu nhỏ (quy trình: skill `module-workflow`). Một giai đoạn có thể tách
thành nhiều PR tuần tự; cập nhật trạng thái theo bằng chứng của từng PR.

| Giai đoạn | Nội dung | Trạng thái | PR |
|---|---|---|---|
| 1–4 | Nền tảng: Sorting, Searching, Array, Stack, Queue, Linked List; bố cục và CSS | Xong | trước khi dùng PR (commit trực tiếp), #1, #2 |
| 5 | Chuẩn hóa Simulation Controls (bộ điều khiển dùng chung, scheduler inject được) | Xong | #3 |
| 6 | Learning Panel: mã giả tô theo bước, lý thuyết, Big-O khớp code | Xong | #4 |
| 7 | BST, Hash Table, Graph, BFS, DFS; dọn dẹp sau giai đoạn | Xong | #5, #6, #7, #8, #9, #10 |
| — | Công cụ Claude Code (rule, skill, `docs/architecture.md`) | Xong | #11 |
| — | Cấu trúc repo: CI, `.editorconfig`, LICENSE, roadmap/backlog, README | Xong | #12 |
| — | Gia cố bộ test: dọn cửa sổ happy-dom, chốt số bước, test canh gác, timeout | Xong | branch `chore/test-hardening` |
| 8 | Tiến độ học tập bằng `localStorage` (xử lý dữ liệu lỗi/thiếu) | Xong: lưu dữ liệu tiến độ (chủ đề đã mở, lần mở đầu/gần nhất, số lần mở); giao diện đọc và xóa ở Redesign Phase 3b | branch `feat/progress-storage`; giao diện: Phase 3b |
| 9 | Kiểm thử tổng thể, UI/UX, deployment | Một phần: deployment xong (Vercel, tự deploy từ `main`) | — |
| — | Redesign Phase 1: token thiết kế, font tự host (Be Vietnam Pro, JetBrains Mono), gom 13 hex khớp đúng token; không đổi diện mạo trừ font | Xong | branch `feat/ui-tokens-fonts` |
| — | Redesign Phase 2: sidebar nhóm (Thuật toán / Cấu trúc dữ liệu, 7 mục con), thu gọn 72px, drawer mobile, landmark `<nav>`, `aria-current`; sửa tương phản nút "Bắt đầu học" và logo | Xong | #24 (`feat/sidebar-groups`) |
| — | Redesign Phase 2b: sprite SVG tự vẽ cho icon điều hướng, breadcrumb động và `document.title` theo màn hình, khóa cuộn nền khi drawer mở, thanh cuộn tối của sidebar, mục active dạng pill | Xong | #25 |
| — | Dọn mã chết và khai báo CSS thừa để có chỗ trong ngân sách bundle (JS -542 B, CSS -1.282 B), không đổi diện mạo | Xong | #26 (`chore/bundle-headroom`) |
| — | Redesign Phase 3b: Dashboard và Learning Progress: trang "Tiến độ học tập" (`#progress-section`, mục thứ hai của sidebar), khối tiến độ và nút hero theo ngữ cảnh ở Dashboard, "Mở lại" chủ đề, xóa lịch sử qua khung xác nhận (đường riêng cho dữ liệu của phiên bản mới hơn), `subscribe` và sự kiện `storage` giữa hai tab; chỉ nói "đã mở" | Xong | #27 (`feat/dashboard-learning-progress`) |
| — | Redesign Phase 4: Thư viện, chỉ thẻ: thẻ thuật toán Sắp xếp/Tìm kiếm làm lại (pill độ khó, hàng Thời gian (xấu nhất) và Bộ nhớ khớp Learning Panel, trạng thái Đã mở / Chưa mở đọc từ tiến độ, "Trực quan hóa →"), thẻ Cấu trúc dữ liệu chung khung (không hàng Thời gian/Bộ nhớ, không pill độ khó, cùng trạng thái), id #sorting-algorithm-library; không đổi màn chi tiết. Dùng trần bundle riêng đã duyệt (JS 160 kB / gzip 46,9 kB; CSS 56 kB / gzip 11,0 kB). Không làm thêm PR gỡ mã chết trước Phase 4: số đo cho thấy chỉ gỡ được khoảng 0,1 kB CSS và dưới 0,3 kB JS (PR #26 đã gỡ lượt đầu) | Xong | #29 (`feat/library-cards`) |
| — | Gỡ Tiến độ học tập và nhãn Đã mở/Chưa mở theo Spec v1.0 (mục 16–17): trang Tiến độ, khối tiến độ và nút hero ở Dashboard, mục sidebar, kho `localStorage`, `library-status` | Xong | #30 (`chore/remove-learning-progress`) |
| — | Redesign Phase 4, mục 3c: tab gộp "Thư viện", ô tìm, bộ lọc, sheet mobile, sidebar tự thu gọn ở tablet (701–1024px) | Một phần: tab/ô tìm/bộ lọc hoàn thành ở R5a/R5b (#36/#37); mobile bottom sheet chưa triển khai (quyết định 26 không làm bottom sheet). Tablet rail 72px đã triển khai ở R3 (#34), breakpoint 768–1279px; không mặc định rail này đáp ứng đầy đủ yêu cầu tự thu gọn Sidebar của Phase 4 vì phạm vi breakpoint và hành vi khác nhau. Cần đối chiếu riêng yêu cầu Sidebar của Phase 4 nếu đây vẫn là yêu cầu sản phẩm | #34, #36, #37 |
| — | Redesign Phase 5: khung Visualizer chung cho Sorting và Searching (tiêu đề, thanh điều khiển, thống kê, chú giải, Learning Panel) | Một phần đã xác nhận trong R6a/R6b/R6c: thanh bước/tốc độ dùng chung, panel accordion trên 5 Visualizer có controller, tương phản một số trạng thái và Sidebar khi vào Visualizer desktop. Mức hoàn tất của các thành phần Phase 5 còn lại (tiêu đề, thống kê, chú giải và phạm vi ngoài các hạng mục R6) cần đối chiếu riêng; chưa tuyên bố hoàn thành toàn Phase 5 | #40, #41, #42 |
| — | Redesign Phase 6: workspace cấu trúc dữ liệu, chia hai phần: (1) Array, Stack, Queue, Linked List; (2) BST, Hash Table, Graph | Một phần: (1) chưa làm; (2) các Visualizer có controller dùng chung điều khiển/panel từ R6a/R6b và hoàn tất R6c; Array/Stack/Queue/Linked List vẫn là module cũ không có hàm sinh bước | #40, #41, #42 |

## Redesign v1.0 (Spec v1.0)

Hướng thiết kế hiện tại: `docs/design/spec.md`; quyết định đã chốt: `docs/design/decisions.md`. R1 là PR đưa hai tài liệu này và lộ trình vào repo (chỉ docs). Mỗi PR dưới đây một nhánh ngắn từ `main`;
số PR ghi sau khi tạo PR. Các dòng Phase 5/6 ở bảng tổng quan phía trên là mốc lịch sử; trạng thái đã được phân rã và cập nhật chi tiết trong bảng R2–R7 dưới đây.

| PR | Nhánh gợi ý | Nội dung | Trạng thái | Số PR |
|---|---|---|---|---|
| R2 | `feat/design-tokens` | Token `--av-*`, bảng màu, vòng focus `#C4B5FD`, bảng cỡ chữ cơ bản; đổi giá trị toàn cục trong MỘT PR. Đo và đề xuất trần bundle cuối cho cả Redesign | Đã merge (6 commit: khối `--av-*`, alias và vai trò `--purple`, hex trùng Spec, cỡ chữ, docs, vòng focus chung) | #33 |
| R3 | `feat/app-shell` | Nhãn "HỌC TẬP", breadcrumb ngữ nghĩa, điểm gãy shell 767/768/1279, rail 72 px tự động, header 72/64, nav 44, drawer 300; sidebar vẫn 256 px; "Trực quan hóa" để R5a (quyết định 14) | Đã merge | #34 |
| R4 | `feat/dashboard-v1` | Dashboard 3 khối: Hero (bảng minh họa gắn nhãn "Minh họa"), Nội dung nổi bật (3 thẻ), Truy cập nhanh; bỏ thẻ "Sẽ phát triển"; kiểm chứng BFS có visualizer thật trước khi đặt thẻ BFS; mở thẳng màn chi tiết bằng `data-dashboard-open`; gỡ alias `--purple-strong`/`--purple-pressed` (quyết định 17) | Đã merge | #35 |
| R5a | `feat/library-tabs` | Thư viện 2 tab (Cấu trúc dữ liệu, Giải thuật): trang `algorithms` gộp Sắp xếp, Tìm kiếm và thẻ Duyệt đồ thị BFS/DFS (D12); thanh tab ARIA có bàn phím; "Xem thư viện" của Dashboard mở trang Giải thuật; KHÔNG thêm mục nav "Thư viện" (D11, quyết định 22); không trạng thái đang tải/lỗi (D14, quyết định 24) | Đã merge | #36 |
| R5b | `feat/library-filters` | Ô tìm trong trang và chip phân loại; áp `--border-control` cho ô nhập; chỉ lọc dữ liệu thẻ thật. HOÃN hai select lọc Độ khó và Độ phức tạp (D4, quyết định 19): kích hoạt lại khi tab Giải thuật có >= 10 thẻ. Làm: `data-category` cho 14 thẻ, `src/library-filter.js` (ô tìm bỏ dấu, chip, bộ đếm, trạng thái rỗng), CSS dùng `--border-control` (quyết định 26) | Đã merge | #37 |
| R5c | `feat/library-cards-v1` | Thẻ thuật toán theo Spec: ký hiệu độ khó ● ◐ + chữ thay thế "Độ khó:" cho trình đọc màn hình, thanh 5 đoạn `aria-hidden` (chỉ thẻ có dữ liệu thật; BFS/DFS không có, quyết định 23), ghi chú giải thích ở tab Giải thuật; giữ lưới 3 cột (quyết định 27) | Đã merge | #38 |
| (trước R6) | `feat/controller-seek` | Thêm `seek(index)` vào `src/simulation-controller.js` kèm test và phép phá (D6, quyết định 21, 28). Đã kiểm: bộ vẽ của cả 5 module là hàm thuần của bước nên không sửa bộ vẽ; chưa nối vào giao diện (thanh trượt là việc của R6) | Đã merge | #39 |
| R6a | `feat/visualizer-controls` | Tách từ R6 (thanh bước dùng chung): "Bước x/y", thanh trượt bước dùng `seek`, tốc độ `radiogroup` 0,5×/1×/2×/4× cho 5 module; test nhảy nhiều bước thật | Đã merge | #40 |
| R6b | `feat/visualizer-panel` | Tách từ R6: panel accordion (Mã giả, Độ phức tạp, Kiến thức; "Giải thích bước" là vùng aria-live ngoài accordion), màu canvas (gỡ `--purple`), `--border-control` cho 5 luật điều khiển còn lại | Đã merge | #41 |
| R6c | `feat/visualizer-a11y-contrast` | Tách tiếp: sửa tương phản Visualizer, dấu "✓" dùng `--av-text`, Sidebar tự thu gọn ở Visualizer >= 1280 px bằng `detail.topic` và tôn trọng thao tác thủ công | Đã merge | #42 |
| R6 (gốc) | `feat/visualizer-frame` | Khung Visualizer, điều khiển, tốc độ `radiogroup`, "Bước x/y", panel accordion và nội dung học tập trong panel; thanh trượt bước cần controller có `seek` | Hoàn thành qua R6a/R6b/R6c; phạm vi là năm Visualizer đã có controller, không bao gồm chuyển Array/Stack/Queue/Linked List thành mô phỏng theo bước. Cách gọi số lượng accordion giữa quyết định 20 và 30 cần người duyệt làm rõ, không thay đổi nội dung quyết định ở đây | #40, #41, #42 |
| R7 | `chore/a11y-responsive-audit` | Audit trợ năng và responsive, chia nhỏ theo nhóm: R7a Drawer/focus management; R7b focus bàn phím, vùng cuộn, touch target; R7c thông báo và screen reader; R7d xác minh responsive, đa trình duyệt và thiết bị thật | R7a đã merge PR #44. R7b đã merge qua PR #46 (triển khai), #47 (semantics Drawer/docs/tests); PR #48 sửa focus-visible cho input Array. R7b đạt nghiệm thu Chrome CDP trên mã sau merge #48 (`59eecbaa`): 360/699/768/1280 px không tràn ngang; Drawer/inert/focus; Array focus; 7 vùng overflow cuộn bằng bàn phím; hover/active/disabled, touch target và Sorting/Searching controls. Số liệu lịch sử: 1715/1715 test; JS 152.328 B, CSS 57.819 B (không phải lần chạy hiện tại). R7c hoàn thành qua PR #51. R7d Closeout PARTIAL PASS theo phê duyệt của chủ dự án: 137 Chrome browser QA case hợp lệ tại `ef34955fa945a96336195c10dae6a5367ea2dfc6`; không phải QA toàn diện. Accepted risks và phạm vi còn hoãn ghi tại `docs/backlog.md` và `docs/development-baseline.md` | #44, #46, #47, #48, #51 |

Quy tắc cho cả lộ trình:
- Mỗi PR xin trần bundle riêng ở bước lập kế hoạch, người dùng duyệt trước khi làm. Sau R7a, ngân sách hiện hành đã duyệt là JS <= 154.000 B, CSS <= 58.500 B; điều chỉnh để giữ tính năng drawer/focus accessibility đã thêm ở R7a. Số đo và giới hạn R6c là lịch sử; xem `docs/development-baseline.md`. R5c và các mức cũ bên dưới chỉ là lịch sử.
- R2 phải đo và đề xuất trần cuối cho cả Redesign (đề xuất tạm: JS <= 158 kB, CSS <= 56 kB) để người dùng duyệt một lần; các PR sau làm trong trần đó và vẫn báo byte từng commit.
- Hai quy tắc sản phẩm trong `docs/design/decisions.md` (không theo dõi tiến độ cá nhân; không số giả) áp dụng cho mọi PR ở bảng này.
Ghi chú:
- Giai đoạn 1–4 gộp từ lịch sử git: CLAUDE.md và commit không ghi tên riêng từng giai đoạn; mốc duy nhất là
  "Merge PR #2, giai đoạn 4" (bản đầu tiên của CLAUDE.md, commit `718eb96`).
- Giai đoạn 8, Redesign Phase 3b và phần trạng thái thẻ của Phase 4 (các dòng trên) giữ nguyên làm lịch sử; phần tiến độ đã gỡ theo Spec v1.0 ở PR #30 `chore/remove-learning-progress` (dòng "Gỡ Tiến độ học tập").
- Giai đoạn 9 ban đầu gồm cả README và CI; hai phần này làm ở PR cấu trúc repo.
- Deployment: Vercel, production https://algo-vision-gamma.vercel.app tự deploy từ `main`, mỗi PR có link preview.
  Cấu hình nằm trên Vercel, không có file trong repo.
- Mỗi Phase redesign cần dư địa bundle riêng (ngưỡng hiện hành ghi tại `docs/development-baseline.md`). Không nâng ngưỡng khi chưa được người dùng duyệt;
  trần của một PR trước đó (Phase 3b: JS 160 kB, CSS 54,5 kB; Phase 4: JS 160 kB, CSS 56 kB) không áp cho PR sau.
  Sau khi gỡ tiến độ ngưỡng là JS 146,0 kB và CSS 49,5 kB; R2 nâng riêng CSS lên 51,0 kB; R3 nâng riêng JS lên 147,0 kB (đo 146.358 B, dư 642 B; các số này là lịch sử). Mỗi PR Redesign v1.0 cần trần riêng, duyệt riêng ở bước lập kế hoạch.
- Để sau: phân loại 4 loại cạnh DFS (cây/ngược/xuôi/chéo) dựa trên mốc vào/ra đã có.
- Việc còn tồn tại, chưa xếp vào giai đoạn nào: `docs/backlog.md`.

## UI Redesign v2

| Giai đoạn | Phạm vi | Trạng thái |
|---|---|---|
| UI v2-1 | Light Minimal Foundation: palette, shell/header/sidebar và shared controls; sửa tương phản phát sinh trên các màn, giữ JS/layout hiện hành | MERGED PR #53; CI Ubuntu/Windows PASS; số liệu lịch sử 1740 test PASS, build PASS; browser QA NOT VERIFIED. Hợp đồng: [Foundation](design/v2-foundation.md) |
| UI v2-2 | Dashboard/Library Light Minimal: grid fluid 1–3 cột, Hero/CTA, card/chip và search reflow; giữ dữ liệu/handlers | MERGED PR #54; CI Ubuntu/Windows PASS; số liệu lịch sử 1748 test PASS, build JS 152734 B / CSS 57994 B; browser QA NOT VERIFIED. Hợp đồng: [Dashboard/Library](design/v2-dashboard-library.md) |
| UI v2-3a | Sorting/Searching Light Minimal | MERGED PR #56 tại `6ec0d593593be18bb94a543b182e632f747f98da`; bằng chứng đo trước commit giữ trong baseline; browser QA NOT VERIFIED. |
| UI v2-3b | Data Structures Light Minimal, CSS/test/docs | MERGED PR #57 tại `f14986febf78878404ee5d8e0b7e8ea75339b771`; CI hậu merge PASS theo xác nhận chủ dự án; bằng chứng trước commit giữ trong baseline; browser QA riêng v2-3b chưa nghiệm thu toàn diện. |
| UI v2-3c | Adaptive Grid cho năm Visualizer | MERGED PR #58 theo Git local tại `d639b42ad87e7f282950a88b653fd0030ea6350d`; giữ số đo 1775/1775 PASS và raw JS/CSS 152843/58402 B như bằng chứng lịch sử. QA có giới hạn tại [hợp đồng](design/v2-adaptive-layout.md); chưa đóng gate UI v2 toàn diện. |
| UI v2-3d.1 | Learning Panel Dropdown, một native select cho năm Visualizer | Đã triển khai, diff chưa commit, chờ review. Full trước lượt nghiệm thu 1787/1787 PASS, build PASS, raw JS/CSS 153111/57906 B, mutation 3/3 có restore nguyên byte. Chrome/Edge/browser tương tác bị chặn; browser QA NOT VERIFIED. [Hợp đồng, chẩn đoán và checklist](design/v2-learning-panel.md); lần kiểm lại xem [baseline](development-baseline.md). |
| UI v2-3d.2a | Sửa P2 contrast enabled trong năm Adaptive Visualizer | Diff chưa commit; frame regression Edge/Chrome PASS trên base + CSS hash; mouse-only 12/12 PASS, đề xuất nghiệm thu chờ duyệt. 24 ca zoom/screen reader NOT VERIFIED, chủ dự án chấp thuận hoãn C4. [Bằng chứng](design/v2-learning-panel-contrast.md). |

Trạng thái merge đối chiếu Git local tại `c84f0bfaeffa848de4e1df77e093d6dd2c111ad6`;
CI Ubuntu/Windows PASS là thông tin đã được chủ dự án xác nhận khi duyệt cập nhật này, không phải lần chạy
CI mới trong phiên docs-only. Các số test/build là lịch sử trong [baseline](development-baseline.md).
Visualizer/QA là bước tiếp theo; chưa hoàn tất toàn bộ UI v2. Không suy diễn deployment SUCCESS,
test CSS hoặc 137 case R7 thành browser QA PASS cho Light Minimal v2.

## Chuẩn hóa v1.0.0

Thứ tự bắt buộc: **UI v2-3 → C1 → EDU-1 → EDU-2 → EDU-3A/B/C → EDU-4 → C2 → C3 → C4 Release v1.0.0 → C5 → UI3-0…10 → GH → FC**. C5 chỉ xử lý residue sau v1.0.0; UI3-9/10 chỉ tối ưu/QA delta redesign; FC kiểm kê môi trường sau GH. Không thay scope/dependencies của release v1.0.0 hoặc mở phương án UI3 trước C2.

### Trạng thái owner hiện hành — cập nhật D1, 22/11/2026

> Snapshot D1 dưới đây được giữ làm lịch sử; trạng thái EDU-2 hiện hành xem [checkpoint EDU-R](#edu-r--checkpoint-hiện-hành-24112026).

- **C1: CLOSED — OWNER APPROVED, 18/11/2026.** [Scope C1](release/v1.0.0-scope.md) giữ quyết định 180/180 ID; hồ sơ Git đang đồng bộ trong D1, không phải chốt release v1.0.0.
- **EDU-1: PARTIAL — MAPPING COMPLETE / ACADEMIC PENDING; academic PASS 0/40.** Catalog/mapping còn là WIP ở checkout cũ, không được nhập trong D1.
- **OP-16/OP-17: technical MERGED**, lần lượt qua [PR #62](https://github.com/Nggvanchi/AlgoVision/pull/62) và [PR #63](https://github.com/Nggvanchi/AlgoVision/pull/63). [Hồ sơ OP-17](education/op17-source-evidence.md) không phải A-EDU PASS; source/rights chưa nghiệm thu đầy đủ, average-case chưa nghiệm thu học thuật.
- [QA closeout](qa/ui-v2-3-closeout-2026-11-18.md) và [JSON](qa/ui-v2-3-closeout-2026-11-18.json) là historical evidence tại `89cdc6187f0464276b8e4882d75061f13bda5129`; D1 chỉ đồng bộ hồ sơ, không kiểm lại artifacts/backup/manifest ngoài repo.
- Giữ dependency **C1 → EDU-1 → EDU-2** và toàn bộ gate. Ngoại lệ triển khai OP-16/17 không tự mở D2/OP-18 hoặc miễn academic/rights gate.

### OP20 — Checkpoint hiện hành, 25/11/2026

**EDU-2: IN_PROGRESS / PARTIAL; 5/5 OP (OP-16–20) TECHNICAL CLOSED, chưa đóng EDU-2.** Technical closeout không phải nghiệm thu học thuật/quyền hoặc đạt exit gate. Baseline source của checkpoint: `109e3be1d0dfa2f08a4fab2fdd6cb746efc7443a`.

| Phạm vi | Trạng thái kỹ thuật | Evidence |
|---|---|---|
| OP-16/17/18/19 | TECHNICAL CLOSED trong phạm vi đã nghiệm thu; giữ lịch sử PR và giới hạn claim | [Checkpoint EDU-R](#edu-r--checkpoint-hiện-hành-24112026); OP-16/17 qua #62/#63, OP-18 qua #70, OP19-A/B qua #71/#72 |
| OP20-A | TECHNICAL CLOSED — hồ sơ bằng chứng Binary Search | [#74](https://github.com/Nggvanchi/AlgoVision/pull/74), merge `708f0f3f689701d28815fd9e45dc4657b90a8204`; [hồ sơ OP-20](education/op20-source-evidence.md) giữ REVIEW_PENDING cho claim, không phải academic PASS |
| OP20-B | TECHNICAL CLOSED — nội dung Binary Learning Panel và regression | [#75](https://github.com/Nggvanchi/AlgoVision/pull/75), merge `109e3be1d0dfa2f08a4fab2fdd6cb746efc7443a`; HEAD QA `2660d5d25d363588e819c51c818eb4016ce4a093`, tree `dc1b227e5c570f2b678f071336878a62ff7ea75e` bằng merge tree |

- **Local QA B1 đã ghi nhận, không chạy lại trong D1:** full 1809/1809 PASS, fail/skip/cancel/todo=0; targeted 90/90; mutation/control 3/3 gồm hai source mutations và một oracle negative control, phục hồi byte/hash. Raw JS **153753 B**, CSS **58010 B**, headroom **247 B/490 B** dưới trần **154000 B/58500 B**.
- **Browser local B1:** Chrome 152.0.7977.83/Playwright 1.62.1, 360/768/1280/1440 ×900 CSS px, DPR=1; 4/4 viewport, 305 lượt assertion PASS, 16 PNG đã kiểm chữ ký/kích thước/hash. Copy, overflow/clipping, focus/keyboard, navigation, Linear/Binary, hit/miss và next/previous/reset đạt trong mẫu; console/network không lỗi. Đã đóng context/browser QA và Vite của lượt này, localhost ngừng phục vụ. Không suy thành kiểm toàn bộ Chrome process/profile.
- **CI hậu merge riêng:** [run 45451640840](https://github.com/Nggvanchi/AlgoVision/actions/runs/45451640840) SUCCESS đúng merge SHA `109e3be1d0dfa2f08a4fab2fdd6cb746efc7443a`; Ubuntu/Windows PASS test/build/encoding. CI không thay browser local hoặc production smoke.
- **Giới hạn giữ nguyên:** chỉ Chrome localhost/bốn viewport đã kiểm; screen reader thật, cross-browser, thiết bị thật và C4/production chưa được chứng minh bởi QA này. MCP screenshot root cause, runtime Chrome profile isolation và cleanup toàn bộ Chrome process/profile tiếp tục NOT VERIFIED.
- **Gate giữ nguyên:** academic PASS **0/40**, **RIGHTS_NOT_VERIFIED**, A-EDU/G-EDU/G-RELEASE, source_status, 40 OP/80 mapping ID, routing, dependencies và scope release. EDU-2 còn cần nghiệm thu claim/quyền; không tự mở EDU-3. [UI v3](#ui-v3--modern-academic-workspace) chỉ PLANNED/NOT STARTED sau C5 CLOSED; mọi PR cần approval riêng.

### EDU-R — Checkpoint hiện hành, 24/11/2026

> Checkpoint EDU-R giữ làm lịch sử; trạng thái mới xem [checkpoint OP20](#op20--checkpoint-hiện-hành-25112026).

**EDU-2: IN_PROGRESS / PARTIAL — chưa CLOSED.** Baseline kỹ thuật: `8b85f8ba96aaa9158a7115816119211cd2bd8ae9`. EDU-1 Source & Mapping giữ closeout EDU-1G đã ghi nhận; không nâng gate claim/quyền.

| OP | Trạng thái kỹ thuật | PR và merge SHA |
|---|---|---|
| OP-16 Bubble | Technical MERGED; hồ sơ claim còn gate học thuật/quyền | [#62](https://github.com/Nggvanchi/AlgoVision/pull/62), `95a3ff40fc9d6143fcef82d91fef986d859792ec` |
| OP-17 Selection | Technical MERGED; hồ sơ claim còn gate học thuật/quyền | [#63](https://github.com/Nggvanchi/AlgoVision/pull/63), `f5fdbbe73141c116a77fde8957078fe65c5f4ddf` |
| OP-18 Insertion | EDU-2A-P2 TECHNICAL CLOSED | [#70](https://github.com/Nggvanchi/AlgoVision/pull/70), `eeb9f1a338790243187d189a40e49a3d46ffac89` |
| OP-19 Linear Search | OP19-A/B TECHNICAL CLOSED | [#71](https://github.com/Nggvanchi/AlgoVision/pull/71), `213b183bd3187d082412676d05ca1362359443ba`; [#72](https://github.com/Nggvanchi/AlgoVision/pull/72), `8b85f8ba96aaa9158a7115816119211cd2bd8ae9` |

Hồ sơ claim/provenance OP-16–18 đã merge qua [#69](https://github.com/Nggvanchi/AlgoVision/pull/69), `f232cbbd08cd1761817aa92bbf95ce9946852862`; [mapping](education/knowledge-mapping.md) và các hồ sơ pin SHA giữ nguyên trạng thái/lịch sử, không dùng technical closeout thay academic acceptance.

- **Local QA đã ghi nhận cho diff OP19-B, sau đó commit thành `a4958df2a66bab3b9e0d10cc7c422f96d3473ed8`:** 1808/1808 tests PASS, fail/skip/cancel/todo=0; raw JS 153782 B, CSS 58010 B; headroom 218 B/490 B so với trần 154000 B/58500 B. Chrome localhost 360/768/1280/1440 ×900, DPR=1: 4/4 viewport, 293 lượt assertion PASS. Đây là evidence đã có, không phải lần chạy mới của EDU-R.
- **CI hậu merge:** [run 45337979192](https://github.com/Nggvanchi/AlgoVision/actions/runs/45337979192) SUCCESS trên baseline `8b85f8ba96aaa9158a7115816119211cd2bd8ae9`; Ubuntu/Windows đều PASS test/build/encoding. Merge tree bằng HEAD tree. CI không thay browser QA local hoặc production smoke.
- **Tiếp theo đề xuất:** OP-20 Binary Search — readiness/plan riêng về tiền điều kiện sorted, thu hẹp biên, duplicates, comparisons/trace và nội dung Learning Panel; chưa khởi động hoặc được phép triển khai.
- **Gate giữ nguyên:** academic PASS **0/40**, **RIGHTS_NOT_VERIFIED**, source_status, 40 OP/80 mapping ID, routing, scope release và dependency. EDU-2 chưa đạt exit gate; A-EDU/G-EDU/G-RELEASE, screen reader, cross-browser và C4/production vẫn còn mở. Các bảng/ghi chú cũ là evidence theo thời điểm, không bị thay bằng số liệu này.

### Mốc kế hoạch và trạng thái lịch sử — 14/11/2026

Các trạng thái chưa bắt đầu/đang triển khai dưới đây được giữ làm lịch sử; trạng thái owner hiện hành ở mục trên.

Kế hoạch chuẩn hóa tài liệu được duyệt ngày 2026-11-14; các giai đoạn triển khai dưới đây chưa bắt đầu
và vẫn cần duyệt kế hoạch riêng. Lộ trình không cam kết lịch phát hành khi gate còn thiếu bằng chứng.

| Giai đoạn | Kết quả cần bàn giao | Phụ thuộc | Trạng thái |
|---|---|---|---|
| UI v2-3 | Visualizer Light Minimal và bằng chứng QA UI v2 | UI v2-1/#53, UI v2-2/#54 | ĐANG TRIỂN KHAI: v2-3a/#56, v2-3b/#57, v2-3c/#58 MERGED theo Git local; v2-3d.1 diff chưa commit, browser QA NOT VERIFIED, chưa đóng gate |
| C1 | Kiểm kê và chốt phạm vi release v1.0.0 | UI v2-3 đạt exit gate | CHƯA BẮT ĐẦU |
| EDU-1 | Nguồn UIT đã xác minh và mapping chương/mục | C1 | CHƯA BẮT ĐẦU; nguồn UIT CHƯA XÁC MINH |
| EDU-2 | Nội dung nền tảng, Sorting và Searching theo mapping | EDU-1 | CHƯA BẮT ĐẦU |
| EDU-3 | Nội dung cấu trúc dữ liệu theo mapping | EDU-2 | CHƯA BẮT ĐẦU |
| EDU-4 | Nội dung Graph/BFS/DFS và nghiệm thu học thuật toàn bộ | EDU-3 | CHƯA BẮT ĐẦU |
| C2 | Chuẩn hóa source có baseline/benchmark trước–sau | EDU-4 | CHƯA BẮT ĐẦU |
| C3 | Chuẩn hóa test, giữ số test và khả năng bắt lỗi | C2 | CHƯA BẮT ĐẦU |
| C4 | Nghiệm thu và release v1.0.0 có đủ bằng chứng | C3 | CHƯA BẮT ĐẦU |
| C5 | Cleanup sau release, từng xóa/di chuyển được duyệt riêng | C4 đã release | CHƯA BẮT ĐẦU; cần phê duyệt riêng |

### Gate chung cho mọi giai đoạn

- Tuân thủ [kiến trúc](architecture.md), [quy tắc thuật toán](../.agents/rules/algorithms.md),
  [quy tắc test](../.agents/rules/tests.md), hợp đồng UI v2 và các quyết định sản phẩm còn hiệu lực.
  Không đổi framework, thêm dependency hoặc viết lại module đang chạy.
- Không theo dõi tiến độ cá nhân/lịch sử truy cập/trạng thái học tập. Chỉ dùng dữ liệu thật;
  ví dụ tĩnh phải ghi “Minh họa”. Mapping EDU là trạng thái nội dung dự án, không phải tiến độ người học.
- Giữ trần raw hiện hành **JS <=154000 B, CSS <=58500 B**; không tự nâng ngân sách.
  Số liệu trong baseline là lịch sử; PR triển khai phải đo mới, ghi cả raw/gzip và môi trường.
- Mỗi PR nhỏ có scope, out-of-scope, acceptance criteria và bằng chứng gắn SHA; không lấy bằng chứng
  trên SHA cũ để xác nhận mã mới. Bugfix dùng TDD; timer dùng scheduler giả; không giảm số test,
  bỏ assertion, skip test hoặc hạ ngưỡng để làm xanh. Mutation phải được khôi phục trước kiểm cuối.
- Kiểm tra theo thay đổi: docs-only kiểm Markdown/link/UTF-8 không BOM/LF/diff/phạm vi;
  PR source/test chạy `check`, test liên quan và full test/build; UI thêm browser QA.
  CI chỉ PASS khi job `test (windows-latest)` trên SHA được nghiệm thu đã hoàn tất và đạt các gate hiện hành.
- Exit gate chỉ đóng khi có bằng chứng và người dùng nghiệm thu; thiếu công cụ/quyền/nguồn thì ghi
  BLOCKED hoặc NOT VERIFIED cùng lý do. Chuyển mục chưa xử lý sang [backlog](backlog.md) có chủ đích,
  không tự coi việc hoãn là đạt gate.

### UI v2-3 — Visualizer và QA UI v2

- **Mục tiêu/scope:** hoàn thiện trình bày Light Minimal của Visualizer, giữ điều khiển, mã giả,
  canvas và panel khớp dữ liệu bước; kiểm lại Dashboard/Library/shell sau #53/#54.
  Bao gồm cả kiểm hiển thị Array/Stack/Queue/Linked List cũ.
- **Ngoài phạm vi:** chuyển bốn module cũ sang generator, thêm thuật toán, layout hai cột hoặc đổi
  seek/tốc độ/navigation khi chưa có thiết kế riêng được duyệt.
- **Dependencies/PR nhỏ:** sau #53/#54; tách PR trình bày theo nhóm Sorting/Searching,
  nhóm cấu trúc dữ liệu, rồi PR bằng chứng QA và sửa lỗi đã tái hiện.
- **Acceptance/kiểm thử:** không tràn trang, không mất cue/chữ tiếng Việt; bàn phím, focus,
  drawer/rail, slider, tốc độ, accordion, hover/disabled và live announcements giữ hành vi.
  Chữ thường >=4,5:1; control/focus/cue >=3:1; trạng thái không chỉ dùng màu, reduced motion được giữ.
  Browser kiểm 360, 700/701, 767/768, 900/901, 1100, 1279/1280, 1440 CSS px;
  ghi browser/version, viewport, SHA, case và artifact, kèm test/build/CI theo gate chung.
- **Rủi ro/exit gate:** dư CSS lịch sử sau #54 chỉ 506 B; thay/gom luật trong scope trước khi thêm.
  QA bị chặn phải ghi NOT VERIFIED. Đóng gate khi phạm vi UI v2 đã được nghiệm thu bằng evidence;
  khoảng trống zoom/đa trình duyệt/thiết bị/screen reader phải được xử lý hoặc ghi rõ để C4 kiểm lại,
  không kế thừa accepted risks R7 như bằng chứng PASS. **Trạng thái: ĐANG TRIỂN KHAI** —
  Sorting/Searching v2-3a MERGED PR #56; số đo trước commit: test 1755/1755 PASS, build PASS, JS/CSS raw 152734/58400 B;
  [hợp đồng và checklist](design/v2-sorting-searching.md).
  Nhóm cấu trúc dữ liệu v2-3b MERGED PR #57; [hợp đồng](design/v2-data-structures.md) và baseline ghi bằng chứng riêng. Browser QA NOT VERIFIED; QA tổng thể chưa hoàn tất. Layout adaptive hai cột thuộc v2-3c.

### C1 — Kiểm kê và chốt phạm vi v1.0.0

- **Mục tiêu/scope:** đối chiếu roadmap, backlog, hợp đồng UI và implementation; lập danh sách
  module/thao tác/nội dung thật, lỗi đã tái hiện, khoảng trống và quyết định giữ/hoãn cho v1.0.0.
- **Ngoài phạm vi:** sửa source/test, thêm tính năng hoặc xóa các mục lịch sử để làm sạch danh sách.
- **Dependencies/PR nhỏ:** UI v2-3 đạt gate; một PR kiểm kê, một PR chốt acceptance và phân việc
  EDU/C2/C3/C4 sau review nếu cần.
- **Acceptance/kiểm thử:** mỗi mục release có module, bằng chứng hiện trạng, giai đoạn xử lý và gate;
  phân biệt bốn module cũ không sinh bước với năm Visualizer có controller. Đối chiếu link/docs/Git;
  không dùng tên branch hay ghi chú lịch sử làm kết quả kiểm hiện tại.
- **Rủi ro/exit gate:** backlog cũ có thể lỗi thời; xác minh trước khi nhận sửa. Chủ dự án duyệt
  danh mục release và phần hoãn; mọi mục bắt buộc có nơi xử lý. **Trạng thái: CHƯA BẮT ĐẦU.**

### EDU-1 — Xác minh giáo trình UIT và lập mapping

- **Mục tiêu/scope:** tìm nguồn chính thức UIT phù hợp phạm vi C1; xác minh tên học phần/tài liệu,
  tác giả/đơn vị, phiên bản/năm, URL, ngày truy cập, chương/mục/trang và quyền sử dụng.
  Mapping dưới đây là khung công việc, chưa phải danh mục chương của một giáo trình đã xác minh.
- **Ngoài phạm vi:** tự đặt số/tên chương, coi tài liệu bên thứ ba là nguồn UIT đã xác minh,
  sao chép giáo trình/slide/hình/bài tập có bản quyền hoặc công bố tệp nguồn chưa được phép.
- **Dependencies/PR nhỏ:** sau C1; PR danh mục nguồn và bằng chứng xác thực, rồi PR mapping
  phạm vi đủ cho EDU-2–4. Nếu nguồn cần đăng nhập hoặc chưa truy cập được, ghi blocker và yêu cầu
  nguồn hợp lệ; không tự lấp bằng kiến thức nhớ lại.
- **Acceptance/kiểm thử:** mỗi dòng mapping có định vị chương/mục thật, module/thao tác, kiến thức,
  trạng thái nội dung và nguồn truy vết; nội dung thiếu module được ghi hoãn, không tự mở rộng scope.
  Kiểm URL, metadata và đối chiếu trực tiếp mục lục/nội dung nguồn; diễn giải độc lập và dẫn nguồn.
- **Rủi ro/exit gate:** khác phiên bản hoặc quyền truy cập có thể làm sai mapping. Chỉ đóng gate khi
  nguồn, quyền dùng và mapping được review; mọi dòng chưa xác minh phải giải quyết hoặc được duyệt
  loại khỏi release. **Trạng thái: CHƯA BẮT ĐẦU; nguồn UIT CHƯA XÁC MINH.**

| Đợt | Chương/mục UIT | Module dự kiến, cần đối chiếu C1 | Kiến thức cần đối chiếu | Trạng thái nội dung | Nguồn |
|---|---|---|---|---|---|
| EDU-2 | Chưa xác minh, không gán số chương | Sorting, Searching | Ý tưởng, điều kiện đầu vào, bất biến, Big-O | Chưa mapping/biên soạn | Chưa xác minh nguồn UIT; bổ sung URL + phiên bản + mục/trang ở EDU-1 |
| EDU-3 | Chưa xác minh, không gán số chương | Array, Stack, Queue, Linked List, BST, Hash Table | ADT, thao tác, bất biến, trường hợp biên, Big-O | Chưa mapping/biên soạn | Chưa xác minh nguồn UIT; bổ sung URL + phiên bản + mục/trang ở EDU-1 |
| EDU-4 | Chưa xác minh, không gán số chương | Graph, BFS, DFS | Biểu diễn, duyệt, thứ tự thăm, Big-O | Chưa mapping/biên soạn | Chưa xác minh nguồn UIT; bổ sung URL + phiên bản + mục/trang ở EDU-1 |

#### EDU-1F — Tiêu chí hiện hành theo policy B

**Lịch sử EDU-1F:** Bổ sung ngày 22/11/2026; giữ phần EDU-1 ở trên làm lịch sử. Policy B dưới đây điều chỉnh tiêu chí nguồn/mapping, không phải quyết định đóng gate. **EDU-1 vẫn PARTIAL — MAPPING COMPLETE / ACADEMIC PENDING; academic PASS 0/40; RIGHTS_NOT_VERIFIED.**

- **Hai lớp evidence:** UIT xác minh định danh học phần/phạm vi/chủ đề đã đọc; claim chi tiết dùng nguồn học thuật độc lập phù hợp hoặc chứng minh tự biên soạn từ implementation. Không bắt buộc một tài liệu UIT chứng minh toàn bộ 40 OP, không gắn nguồn ngoài thành UIT. Xem [policy và quyền theo hành vi](education/uit-sources.md#11-policy-b-và-quyền-theo-hành-vi--edu-1f).
- **Nguồn và claim:** ghi tác giả/đơn vị, URL, edition/revision hoặc giới hạn chưa xác minh, ngày truy cập và locator thật. Nguồn chỉ nêu chủ đề không chứng minh mã giả/Big-O. Chứng minh độc lập cần SHA:line, tiền điều kiện, mô hình chi phí, giới hạn, phản biện Codex → ChatGPT → quyết định Owner; không thay nguồn truy xuất được bằng suy đoán.
- **Gate hồ sơ EDU-1:** đủ 8 source ID, 80 mapping ID/40 OP; vai trò và giới hạn từng nguồn rõ; quyền được phân loại theo hành vi thực tế; mọi gap có claim/OP, giai đoạn chịu trách nhiệm và acceptance. Owner phải nghiệm thu hồ sơ/policy và quyết định đóng EDU-1 riêng. NOT VERIFIED được giữ như gap có routing, không chuyển thành PASS hoặc tự loại khỏi release.
- **Gate học thuật EDU-2–4:** nghiệm thu từng claim thực tế dùng trong nội dung, nguồn/chứng minh phù hợp, Big-O/mã giả khớp biến thể và quyền cho nội dung bên thứ ba được sử dụng. Trước release, mọi claim bắt buộc phải đạt gate tương ứng hoặc có quyết định scope riêng của owner; không được bỏ qua chỉ vì đã đóng gate hồ sơ.
- **Phân tuyến:** [disposition 40 OP](education/knowledge-mapping.md#8-disposition-40-op--edu-1f) có 2 READY (OP-16/17), 38 DEFER. READY chỉ là sẵn sàng trình hồ sơ/claim; DEFER là giao việc cho EDU-2/3/4, không miễn acceptance hay loại khỏi v1.0.0.
- **Dependencies giữ nguyên:** C1 → EDU-1 → EDU-2 → EDU-3 → EDU-4 → C2 → C3 → C4 → C5; triển khai từng giai đoạn cần owner duyệt riêng. Ngoại lệ OP-16/17 không tự mở OP-18. G-RELEASE, QA và ngân sách không đổi.
- **Cách đọc tiêu chí lịch sử:** yêu cầu nguồn tại EDU-1/EDU-2/EDU-4 được áp dụng theo hai lớp trên. Thay điều kiện phải giải quyết hoặc loại mọi dòng NOT VERIFIED ngay tại EDU-1 bằng hồ sơ gap/routing được owner duyệt; việc nghiệm thu học thuật/quyền của nội dung release vẫn bắt buộc ở giai đoạn đích.

#### EDU-1G — Closeout hiện hành nguồn và mapping

**EDU-1 Source & Mapping — OWNER ACCEPTED / CLOSED**, quyết định owner ngày 22/11/2026. Các ghi chú PARTIAL/chưa đóng EDU-1 trước mục này là lịch sử.

Bằng chứng: [PR #67](https://github.com/Nggvanchi/AlgoVision/pull/67), merge SHA `7369060373396a6e73c446a66be47b9c0245317d`; [CI sau merge 45031433630](https://github.com/Nggvanchi/AlgoVision/actions/runs/45031433630) Ubuntu/Windows **SUCCESS**, [Vercel SUCCESS](https://vercel.com/nggvanchi-4548/algo-vision/4P8m4HveH4g3oJJtD9B9VzFy2z1t), đã đối chiếu đúng merge SHA.

- **Phạm vi đã nghiệm thu:** policy B, rights matrix theo hành vi, catalog 8 source ID và giới hạn từng nguồn; 40 OP/80 mapping ID, routing 2 READY/38 DEFER và acceptance/nơi xử lý từng gap. EDU-2/3/4 nhận 5/27/8 OP; giữ nguyên các hàng lịch sử.
- **Giới hạn:** academic PASS **0/40**, **RIGHTS_NOT_VERIFIED** và mọi source_status chưa xác minh giữ nguyên. CLOSED chỉ là gate hồ sơ nguồn/mapping; EDU-2–4 vẫn phải nghiệm thu từng claim và quyền cho nội dung thực tế. READY không phải academic PASS; DEFER không miễn release gate.
- G-EDU/G-RELEASE, phạm vi v1.0.0, lịch sử và chuỗi dependency giữ nguyên. Không tự mở OP-18/EDU-2–4; triển khai tiếp cần owner duyệt riêng. Xem [closeout catalog](education/uit-sources.md#12-closeout-hiện-hành--edu-1g) và [mapping](education/knowledge-mapping.md#9-closeout-hiện-hành--edu-1g).

### EDU-2 — Nền tảng, Sorting và Searching

- **Mục tiêu/scope:** theo mapping đã duyệt ở EDU-1, diễn giải kiến thức nền tảng, ba thuật toán
  sắp xếp và hai tìm kiếm hiện có; giải thích điều kiện Binary Search, bước/mã giả, ví dụ và Big-O
  khớp implementation, phân biệt tốt nhất/trung bình/xấu nhất khi có cơ sở.
- **Ngoài phạm vi:** thêm thuật toán/module, viết lại generator hoặc chép văn bản/hình từ giáo trình.
- **Dependencies/PR nhỏ:** EDU-1 đạt gate; PR kiến thức nền và Sorting, sau đó PR Searching;
  mỗi PR cập nhật mapping và nguồn cho nội dung thực tế đã review.
- **Acceptance/kiểm thử:** dò tay ví dụ với bước generator và số đo thật; mã giả không mô tả thao tác
  khác code. Kiểm regression nội dung/Big-O và browser khi thay Learning Panel, full test/build/CI
  khi có thay đổi sản phẩm; bản thảo docs-only theo gate docs.
- **Rủi ro/exit gate:** định nghĩa bộ nhớ/phép so sánh có thể khác giáo trình; ghi rõ mô hình đang đo.
  Nghiệm thu học thuật và mapping của nhóm này, không còn nội dung release thiếu nguồn.
  **Trạng thái hiện hành: EDU-2 CLOSED, 5/5 OP; academic acceptance toàn dự án 20/40 sau EDU-3A.** Xem [checkpoint hiện hành](#unified-roadmap--checkpoint-hiện-hành-26112026) và [lịch sử EDU2-F](#edu2-f--closeout-hiện-hành-25112026); giữ scope và residual, không miễn release gate.

### EDU-3 — Cấu trúc dữ liệu

- **Mục tiêu/scope:** theo mapping UIT đã duyệt, chuẩn hóa ADT/thao tác, bất biến và Big-O của
  Array/Stack/Queue/Linked List/BST/Hash Table; làm rõ cây không cân bằng, collision và điều kiện tải.
- **Ngoài phạm vi:** cây cân bằng, cấu trúc mới hoặc chuyển bốn module cũ thành mô phỏng theo bước.
- **Dependencies/PR nhỏ:** EDU-2 đạt gate; PR nhóm tuyến tính, PR BST, PR Hash Table;
  mỗi PR giữ mô tả đúng thao tác và biểu diễn hiện có.
- **Acceptance/kiểm thử:** dò ví dụ rỗng/một phần tử/trùng khóa/collision và các nhánh thao tác có thật;
  kiểm Big-O với implementation, snapshot/ID/giới hạn bước ở module có generator;
  regression nội dung, browser khi UI đổi, test/build/CI theo gate chung.
- **Rủi ro/exit gate:** độ phức tạp ADT lý tưởng có thể khác cách cài đặt mảng/clone hiện tại;
  phân biệt rõ, không gán trung bình O(1) vô điều kiện. Mapping và nội dung nhóm được nghiệm thu.
  **Trạng thái: IN_PROGRESS/PARTIAL. EDU-3A CLOSED, OP-01–15 OWNER_ACCEPTED; EDU-3B (9 OP) và EDU-3C (3 OP) NOT STARTED.** [Checkpoint hiện hành](#unified-roadmap--checkpoint-hiện-hành-26112026) nối acceptance 20/40; mỗi nhóm tiếp theo cần plan/approval riêng. Không coi A CLOSED là toàn EDU-3 CLOSED.

### EDU-4 — Đồ thị và nghiệm thu giáo dục

- **Mục tiêu/scope:** Graph/BFS/DFS theo mapping; giải thích danh sách kề/ma trận kề,
  directed/undirected, thứ tự duyệt, mốc DFS và chi phí theo biểu diễn; rà thuật ngữ/nguồn toàn bộ EDU.
- **Ngoài phạm vi:** thuật toán đồ thị mới và phân loại bốn loại cạnh DFS chưa được duyệt.
- **Dependencies/PR nhỏ:** EDU-3 đạt gate; PR nội dung Graph/BFS, PR DFS, PR đối chiếu toàn bộ mapping.
- **Acceptance/kiểm thử:** dò tay thứ tự thăm, hàng đợi/ngăn xếp/mốc và mã giả với snapshot thật;
  phân biệt O(V+E)/O(V²) với chi phí clone của mô phỏng; regression Big-O/bước, browser khi UI đổi,
  test/build/CI theo gate chung. Mỗi mục C1 có trạng thái đủ/hoãn/không áp dụng và lý do, nguồn.
- **Rủi ro/exit gate:** khác quy ước thứ tự kề có thể đổi kết quả duyệt hợp lệ; ghi quy ước của code.
  Nghiệm thu học thuật EDU-1–4, không còn nguồn chưa xác minh trong nội dung release.
  **Trạng thái hiện hành:** EDU-4 academic acceptance **CLOSED**, OP-33–40 đã công bố qua PR #93 và toàn dự án đạt **40/40** trong phạm vi owner đã duyệt. [Checkpoint C2-P1](#c2-p1--checkpoint-baseline-và-closeout-tài-liệu).

### C2 — Chuẩn hóa source

- **Mục tiêu/scope:** từ kiểm kê C1 và kết quả EDU, sửa nguồn theo từng vấn đề đã xác minh;
  giữ luồng cấu trúc thuần → sinh bước → bố cục → view/controller → template.
  Ưu tiên giảm chi phí có số đo (ví dụ `buildGraph`) và làm rõ ranh giới module.
- **Ngoài phạm vi:** đổi framework/dependency, viết lại module, cleanup hàng loạt hoặc tối ưu dựa trên
  số lịch sử chưa tái đo; không sửa test để che thay đổi hành vi.
- **Dependencies/PR nhỏ:** EDU-4 đạt gate; PR baseline/benchmark và danh sách mục tiêu trước,
  rồi một PR cho từng cải tiến nguồn; bugfix TDD riêng khi có lỗi tái hiện.
- **Acceptance/kiểm thử:** baseline trên SHA trước sửa gồm số test/pass/fail/skip/todo, test/build,
  raw/gzip, runtime/memory của workload cố định. Benchmark trước–sau cùng Node/OS/lệnh/input/seed,
  số lần lặp và giới hạn heap/timeout; báo dao động, không chọn một lần nhanh nhất để kết luận.
  Đối chiếu kết quả với implementation tham chiếu khi tối ưu; giữ snapshot bất biến, ID ổn định,
  giới hạn bước, Big-O/nội dung đã duyệt; full test/build/CI và browser cho đường chạy ảnh hưởng.
- **Rủi ro/exit gate:** clone có thể là nguồn chi phí chính; đo từng phần, không tăng quy mô test mù.
  Nghiệm thu diff nhỏ, benchmark chứng minh mục tiêu đã duyệt và không vượt bundle/giảm số test;
  lỗi nền hoặc kết quả lệch thì dừng báo. **Trạng thái hiện hành:** xem [Checkpoint C2-P5](#c2-p5--closeout-remote-only); giữ điều kiện closeout và mọi gate ở đó.

### C3 — Chuẩn hóa test

- **Mục tiêu/scope:** tối ưu dựng/dọn DOM, helper và test trùng chi phí theo số đo; giữ khả năng
  bắt lỗi, cách ly trạng thái và tính quyết định. Dùng `test-profile` và `mutation-test`.
- **Ngoài phạm vi:** xóa/gộp làm giảm số test, bỏ assertion, tăng timeout/heap để che lỗi,
  nới test token hoặc bỏ kiểm accessibility khi chưa có phê duyệt riêng; không đổi hành vi sản phẩm.
- **Dependencies/PR nhỏ:** C2 đạt gate; PR baseline/profile từng file và kho mutation,
  rồi PR từng nhóm helper/fixture; tách test chỉ đọc khỏi test có mutation DOM.
- **Acceptance/kiểm thử:** đo trước–sau cùng điều kiện: số test/pass/fail/skip/todo, thời gian,
  RSS/heap đỉnh theo file, timeout/OOM và lệnh tái lập. Có baseline GREEN trước mỗi mutation;
  từng phép phá phải còn bị bắt sau tối ưu, chạy riêng với heap/timeout rồi khôi phục nguyên byte.
  Scheduler giả cho timer; kiểm chạy riêng và cả suite để phát hiện rò trạng thái; full build/CI.
- **Rủi ro/exit gate:** dùng chung DOM có thể làm test phụ thuộc thứ tự hoặc lọt lỗi.
  Chỉ đóng gate khi số test không giảm, không thêm skip/todo, sức bắt lỗi được chứng minh và cải thiện
  hiệu năng đạt mục tiêu duyệt trước; nếu chưa đạt thì giữ phương án cũ. **Trạng thái:** xem [checkpoint C3-P2.4](#c3-p24-closeout).

### C4 — Release v1.0.0

- **Mục tiêu/scope:** tập hợp bằng chứng trên release candidate, chốt phiên bản/changelog/tài liệu
  đúng thực tế và nghiệm thu production. Việc tạo tag/release/deploy chỉ làm khi được yêu cầu riêng.
- **Ngoài phạm vi:** thêm tính năng, coi deployment SUCCESS là smoke PASS, kế thừa QA cũ cho SHA mới,
  hoặc cleanup/xóa/di chuyển trước release.
- **Dependencies/PR nhỏ:** C3 và mọi mục bắt buộc của C1 đạt gate; PR hồ sơ release candidate,
  PR sửa blocker riêng nếu có, rồi PR tài liệu phiên bản/release theo phê duyệt.
- **Acceptance/kiểm thử:** hồ sơ phải có SHA, workflow URL/kết quả hoàn tất của `test (windows-latest)`,
  full test/build, số test không giảm và bundle trong trần; browser evidence cho Dashboard,
  hai Library và mọi Visualizer, các breakpoint UI v2, viewport thấp và zoom thật 200%.
  Có kiểm keyboard/focus/drawer/rail, tương phản, reduced motion, screen reader và báo cáo
  accessibility; ghi browser/OS/version, Firefox/Safari và thiết bị thật theo ma trận đã duyệt,
  không dùng emulation thay thiết bị thật hoặc DOM thay screen reader.
- **Production smoke:** trên URL production gắn đúng release SHA, kiểm tải template/font/assets,
  điều hướng, filter/empty state, mở và chạy từng module, seek/tốc độ nơi có hỗ trợ,
  keyboard/focus và overflow ở 360/1280; lưu console/network, kết quả và thời điểm kiểm.
- **Rủi ro/exit gate:** môi trường production có thể khác preview; cần phương án rollback được duyệt
  và kiểm lại sau deploy. Không P0/P1 mở; các rủi ro thấp còn lại phải có phê duyệt và backlog.
  Bất kỳ bằng chứng bắt buộc nào NOT VERIFIED đều chặn release; sau sửa phải kiểm lại phạm vi ảnh hưởng.
  Gate chỉ đóng khi chủ dự án nghiệm thu và release cùng smoke hoàn tất. **Trạng thái: CHƯA BẮT ĐẦU.**

### C5 — Cleanup sau release

- **Mục tiêu/scope:** sau C4 đã release, kiểm kê mã/tài liệu/asset có thể dọn; giữ lịch sử và nguồn
  học thuật, loại bỏ phần thừa đã chứng minh không còn được tham chiếu.
- **Ngoài phạm vi:** đổi hành vi/tính năng, xóa lịch sử, tác động worktree khác hoặc tự coi approval
  roadmap là quyền xóa/di chuyển.
- **Dependencies/PR nhỏ:** C4 đạt gate; PR kiểm kê chỉ đọc, sau đó từng PR cleanup có danh sách
  đường dẫn cụ thể, bằng chứng không còn dùng, ảnh hưởng link/import/build/deploy và cách khôi phục.
  **Mọi xóa/di chuyển phải được chủ dự án phê duyệt riêng trước khi thực hiện.**
- **Acceptance/kiểm thử:** rà reference và link trước–sau; docs-only kiểm Markdown/encoding/diff;
  nếu ảnh hưởng sản phẩm chạy full test/build/CI, benchmark khi cần và browser/smoke liên quan.
  Giữ số test, ngân sách bundle và nội dung học thuật đã nghiệm thu.
- **Rủi ro/exit gate:** tham chiếu động hoặc URL ngoài repo có thể không thấy trong tìm kiếm tĩnh;
  thiếu bằng chứng thì giữ lại. Đóng gate theo từng cleanup đã được duyệt và nghiệm thu,
  không lấy release làm quyền dọn hàng loạt. **Trạng thái: CHƯA BẮT ĐẦU; cần phê duyệt riêng.**

## UI v3 — Modern Academic Workspace

**Modern Academic Design System & Motion — Modern, Light Minimal, Professional, Educational.** Giữ heading cũ để không phá anchors. **PLANNED / NOT STARTED — DEFERRED UNTIL C5 CLOSED.** Chỉ research read-only trong EDU-2–4 khi được duyệt riêng; approval roadmap không phải quyền mở UI3-0, trial, install hoặc thay release gates.

**Dependency:** EDU-3A/B/C → EDU-4 → C2 → C3 → C4 Release v1.0.0 → C5 → UI3-0 → UI3-1 → UI3-2 → UI3-3 → UI3-4 → UI3-5 → UI3-6 → UI3-7 → UI3-8 → UI3-9 → UI3-10 → GH → FC.

| ID | Scope / deliverables | Exit gate |
|---|---|---|
| UI3-0 | Audit Hallmark trước; A/B Hash Table cùng BASE, brief, dữ liệu, viewport và rubric; trial cách ly có scope | Pin revision/version, review license/NOTICE và execution chain; ≥85/100 cùng toàn bộ hard gates PASS, owner duyệt kết quả |
| UI3-1 | Khóa AlgoVision tokens/identity, typography, wireframes Desktop/Tablet/Mobile và motion contract | Semantic states, reduced motion, focus và hợp đồng thiết kế được owner duyệt |
| UI3-2 | Shell/navigation/drawer/rail | Điều hướng, keyboard/focus, DOM/controller contracts giữ đúng |
| UI3-3 | Dashboard/Library | Bố cục, filter/empty state, CTA và điều hướng có evidence |
| UI3-4 | Sorting/Searching workspace | Giữ generator, pseudocode, scheduler, trace và nội dung học thuật |
| UI3-5 | Linear: Array/Stack/Queue/Linked List | Giữ ADT/API, validation, copy/mutation và nội dung đã nghiệm thu |
| UI3-6 | BST/Hash/Graph | Giữ ID, invariant, snapshot, timing và cue theo state |
| UI3-7 | Learning Panel | Nội dung/controls nhất quán, giữ giả định và academic acceptance |
| UI3-8 | Motion/responsive/accessibility | WCAG 2.2 AA là mục tiêu cần nghiệm thu; keyboard/focus, reduced motion, zoom 200%, screen reader, browser/thiết bị thật có evidence |
| UI3-9 | Tối ưu delta CSS/JS/test/assets phát sinh từ redesign | Inventory/reference và benchmark trước–sau; không auto-delete hoặc lặp audit tổng quát C2/C3 |
| UI3-10 | Regression/QA/release phần thay đổi sau redesign | Full regression/CI/bundle, browser/a11y và production smoke trên SHA phù hợp; owner nghiệm thu, không thay gate C4 v1.0.0 |

**Native CSS/JS/Web Animations API first.** Không React/Tailwind/framework migration, decorative motion, đổi thuật toán/scheduler/ID/snapshot hoặc dùng motion làm sai trạng thái học. Giữ DOM/controller contracts, timing, reduced motion, accessibility, test count/khả năng bắt lỗi và raw JS ≤154000 B/CSS ≤58500 B. Native API cũng phải qua compatibility và QA; không coi reference React/Tailwind là quyền đưa chúng vào runtime.

**UI3-0 — trial Hallmark/Impeccable:** audit Hallmark trước; A/B trên cùng Hash Table BASE được owner chốt khi trial, cùng brief, dữ liệu thật, viewport và rubric. Pin revision/version của từng ứng viên; review license/NOTICE, dependencies, scripts/hooks/binaries, network/secrets, writes/cache, executable chain và Codex/Windows. Hallmark theme/scaffold/capture/Together AI và Impeccable launcher/download/hooks/live cần scope/permission riêng; không mặc định compatibility PASS. Không bypass sandbox/approval hoặc cho phép unauthorized downloads/hooks/network; đường chạy có thể bỏ sandbox/approval phải bị chặn, không thực thi để thử.

| Rubric A/B | Điểm tối đa |
|---|---|
| UX | 25 |
| Contracts | 25 |
| Design | 20 |
| Responsive/a11y | 15 |
| Performance/maintenance | 10 |
| Token/time | 5 |

**Trial exit:** ≥85/100 và mọi hard gate PASS; điểm tổng không bù lỗi contract/a11y/security/budget. Evidence phải gồm code diff, ảnh thật, QA và chi phí token/time thực tế theo từng ứng viên; không dùng điểm tự báo hoặc output đẹp thay compatibility/runtime evidence. Hard gates giữ HTML/CSS/Vanilla JS/Vite, algorithms, academic content, DOM/events/navigation/a11y/test hooks và test strength, raw JS ≤154000 B/CSS ≤58500 B. Không random theme, áp landing-page rules máy móc, fake data hoặc production dependencies.

**UI3-2–7 — triển khai từng màn hình:** owner duyệt wireframe, scope và allowlist riêng; chọn full/restyle/polish với mức can thiệp thấp nhất đáp ứng mục tiêu. Hallmark là primary redesign candidate, chỉ triển khai nếu trial PASS; Impeccable audit/critique/polish và review độc lập, không concurrent writers. Giữ reduced motion và kiến trúc hiện hành. UI3-8–10 giữ motion/a11y, delta optimization và regression/release; reuse nền tảng C2/C3/C4 cùng Playwright/axe-core/Lighthouse theo gate đã duyệt, không tạo phase mới hoặc QA trùng.

### Phân tuyến công cụ ứng viên

**ADOPT** là định hướng tái sử dụng công cụ đã có/được xác minh; **TRIAL** cần thử cách ly; **REFERENCE ONLY** chỉ tham khảo; **DEFER** chưa tích hợp; **REJECT** không dùng trong kế hoạch tương lai. Mọi nhãn, kể cả ADOPT, **không cấp quyền install**, đổi config/CI/required checks hoặc thêm production dependencies. Ưu tiên existing tools, không tích hợp cả danh sách.

| Tuyến | Phân loại | Upstream / công cụ | Giới hạn và gate |
|---|---|---|---|
| EDU | REFERENCE ONLY | [OpenDSA/OpenDSA](https://github.com/OpenDSA/OpenDSA), [trekhleb/javascript-algorithms](https://github.com/trekhleb/javascript-algorithms), [algorithm-visualizer/algorithm-visualizer](https://github.com/algorithm-visualizer/algorithm-visualizer) | Policy B; không ingestion/copy/dịch, không nâng rights, source_status hoặc academic acceptance |
| C2-P1b | DEFERRED — ENV_BLOCKED | Knip, jscpd | Review static đã lưu. Runtime trial chưa chạy. [Checkpoint C2-P1](#c2-p1--checkpoint-baseline-và-closeout-tài-liệu) |
| C2 | TRIAL | [sverweij/dependency-cruiser](https://github.com/sverweij/dependency-cruiser), [eslint/eslint](https://github.com/eslint/eslint), [stylelint/stylelint](https://github.com/stylelint/stylelint), [btd/rollup-plugin-visualizer](https://github.com/btd/rollup-plugin-visualizer) | Audit/source baseline cách ly; kiểm Vite 8/Rolldown, Node/OS và module resolution trước trial |
| C2 | DEFER | [SonarSource/SonarJS](https://github.com/SonarSource/SonarJS) | Tránh chồng ESLint/config; tính dependency và chi phí duy trì trước đề xuất lại |
| C3 | ADOPT | [nodejs/node](https://github.com/nodejs/node): node:test/native coverage; skills hiện hữu `test-profile`, `mutation-test` | Đo profile/coverage và mutation strength; giữ test count, assertions và cách ly state |
| C3 | TRIAL | [dubzzz/fast-check](https://github.com/dubzzz/fast-check); reuse [jscpd](https://github.com/kucherenko/jscpd) cho tests | Seed/oracle và chi phí phải tái lập; không cài bản jscpd thứ hai hoặc giảm tests |
| C3 | DEFER | [stryker-mutator/stryker-js](https://github.com/stryker-mutator/stryker-js), [bcoe/c8](https://github.com/bcoe/c8) | Ưu tiên mutation-test/native coverage đã có; không tích hợp trùng |
| C4 | ADOPT | [microsoft/playwright](https://github.com/microsoft/playwright), reuse harness | Evidence browser thật; không thay manual/screen reader/thiết bị thật/production QA |
| C4 | TRIAL | [dequelabs/axe-core](https://github.com/dequelabs/axe-core), [GoogleChrome/lighthouse-ci](https://github.com/GoogleChrome/lighthouse-ci), [github/codeql-action](https://github.com/github/codeql-action), [rhysd/actionlint](https://github.com/rhysd/actionlint) | A11y/performance/security/workflow findings; không tự thêm required checks |
| C4 | DEFER | [ossf/scorecard](https://github.com/ossf/scorecard) | Chỉ đề xuất lại nếu có gap và maintenance/permissions phù hợp |
| UI3 | REFERENCE ONLY | [alexpate/awesome-design-systems](https://github.com/alexpate/awesome-design-systems), [imskyleen/animate-ui](https://github.com/imskyleen/animate-ui), [shadcn-ui/ui](https://github.com/shadcn-ui/ui), [argyleink/open-props](https://github.com/argyleink/open-props) | Awesome Design Systems tham khảo design system; Animate UI/shadcn/ui/Open Props REFERENCE ONLY. Không sao chép khi chưa review quyền hoặc kéo framework vào sản phẩm |
| UI3 | TRIAL | [Nutlope/hallmark](https://github.com/Nutlope/hallmark) | Primary redesign candidate; audit trước, pin revision/version và review license/NOTICE/execution chain; chỉ triển khai sau trial PASS và approval từng màn hình |
| UI3 | TRIAL | [pbakaus/impeccable](https://github.com/pbakaus/impeccable) | Audit/critique/polish và independent review; pin revision, review launcher/download/hooks/live và Codex/Windows; không concurrent writers |
| UI3 | DEFER | [juliangarnier/anime](https://github.com/juliangarnier/anime), [motiondivision/motion](https://github.com/motiondivision/motion) | Ưu tiên native CSS/JS/Web Animations API; dependency chỉ đề xuất khi native không đáp ứng gap đã chứng minh |
| UI3 | REJECT | [nextlevelbuilder/ui-ux-pro-max-skill](https://github.com/nextlevelbuilder/ui-ux-pro-max-skill) — UI/UX Pro Max cho kế hoạch tương lai | Không uninstall skill hoặc xóa lịch sử; snapshot D1 bên dưới không còn là lựa chọn hiện hành |
| GH | REFERENCE ONLY | [othneildrew/Best-README-Template](https://github.com/othneildrew/Best-README-Template), [octokatherine/readme.so](https://github.com/octokatherine/readme.so), [matiassingers/awesome-readme](https://github.com/matiassingers/awesome-readme) | Tham khảo tài liệu; review license/biểu đạt trước reuse |
| GH | ADOPT | [mermaid-js/mermaid](https://github.com/mermaid-js/mermaid), [badges/shields](https://github.com/badges/shields) | Diagram/badges dựa trên dữ liệu thật; badge không thay evidence CI, không thêm runtime dependency |
| GH | TRIAL | [DavidAnson/markdownlint-cli2](https://github.com/DavidAnson/markdownlint-cli2), [lycheeverse/lychee](https://github.com/lycheeverse/lychee) | Lint/link cách ly, tính false positives và network permissions; không auto-fix |

**Gate trước reuse/trial:** pin revision/version; đọc license/NOTICE của đúng nội dung và dependencies, kiểm quyền theo hành vi, provenance, scripts/hooks/binaries, Node/OS/Codex-Windows, Vite/Rolldown khi liên quan, maintenance và overlap. Metadata/URL upstream không chứng minh license hoặc compatibility PASS. Ghi scope/output/cache ngoài repo, chi phí, acceptance, STOP/rollback và xin approval riêng. C2 phân loại findings **SAFE TO REMOVE / REFACTOR / KEEP / NEEDS REVIEW**; tên SAFE TO REMOVE không cấp quyền xóa. C3 không giảm test hoặc nới assertions/mutation strength; mọi chính sách giảm test cần owner duyệt riêng.

UI3-9/10 chỉ xử lý delta redesign, reuse nền tảng C2/C3/C4; không thêm phase audit/optimization/QA trùng. Không theo dõi tiến độ cá nhân hoặc dùng dữ liệu giả. Mọi PR cần plan/approval riêng; phiên bản release sau redesign do owner quyết định.

## GH — Hồ sơ công bố sau UI ổn định

- **Dependency/scope:** sau UI3-10 và UI ổn định; hoàn thiện README, architecture diagram, screenshots thật gắn SHA/browser/viewport, badges và repository metadata. Roadmap là nguồn kế hoạch duy nhất, không tạo checklist roadmap cạnh tranh trong README/backlog.
- **Exit gate:** nội dung/links/anchors/encoding đúng thực tế, diagram khớp kiến trúc, ảnh không giả lập PASS, license/provenance của phần reuse được review; owner nghiệm thu. Mọi mutation metadata GitHub, CI/config hoặc xuất bản cần approval riêng; không coi ADOPT là quyền thay repository settings.

## FC — Kiểm kê và cleanup môi trường

- **Dependency/scope:** sau GH; inventory branch/worktree/folders/cache/skills/config/artifacts, phân loại WIP/evidence và chuẩn bị backup/restore đã xác minh. Hướng đến folder `algovision` chính cùng evidence/backup riêng; chưa di chuyển/xóa bất kỳ tài nguyên nào.
- **Ranh giới:** C5 chỉ xử lý residue sau release v1.0.0 theo từng approval; UI3-9 chỉ delta redesign; FC xử lý môi trường cuối chuỗi, không cleanup hàng loạt hoặc lặp các phase đó.
- **Exit gate:** exact paths, owners, dependencies, WIP/evidence, backup/hash/restore plan, ảnh hưởng và approval **từng xóa/di chuyển**. Không suy quyền cleanup từ merge/release/roadmap; thiếu provenance hoặc rủi ro mất dữ liệu thì STOP.

<details>
<summary>Snapshot UI3 D1 — lịch sử, không phải kế hoạch/tool routing hiện hành</summary>

**Trạng thái: PLANNED / NOT STARTED — DEFERRED UNTIL C5 CLOSED.** Đây là roadmap đã duyệt, không phải phê duyệt triển khai, cài công cụ hoặc mở UI3-0.

**Dependency:** C5 CLOSED → UI3-0 → UI3-1 → UI3-2 → UI3-3 → UI3-4 → UI3-5 → UI3-6 → UI3-7 → UI3-8 → UI3-9 → UI3-10.

Giữ nguyên chuỗi **UI v2-3 → C1 → EDU-1 → EDU-2 → EDU-3 → EDU-4 → C2 → C3 → C4 → C5**. Trong EDU-2–4, chỉ nghiên cứu UI/UX read-only khi được duyệt riêng; không thay source hoặc gián đoạn gate.

| ID | Phạm vi | Deliverables / exit gate |
|---|---|---|
| UI3-0 | Audit UI/UX và skill | Baseline, findings, compatibility và scope được duyệt |
| UI3-1 | Design System | Tokens, wireframes Desktop/Tablet/Mobile, hợp đồng thiết kế được duyệt |
| UI3-2 | Application Shell | Navigation, drawer, keyboard/focus đúng |
| UI3-3 | Dashboard/Library | Bố cục, filter và điều hướng đúng |
| UI3-4 | Sorting/Searching | Workspace chuẩn, giữ generator và hành vi |
| UI3-5 | Linear Data Structures | Array/Stack/Queue/Linked List đúng hợp đồng |
| UI3-6 | Advanced Data Structures | BST/Hash/Graph giữ ID, snapshot và cue |
| UI3-7 | Learning Experience | Panel nhất quán, giữ nội dung học thuật |
| UI3-8 | Responsive/Accessibility | Ma trận browser, thiết bị, WCAG được nghiệm thu |
| UI3-9 | Source Optimization | Bằng chứng phần dư phát sinh từ UI v3 và benchmark trước/sau |
| UI3-10 | QA/Release | Regression, CI, production smoke, owner acceptance |

UI/UX Pro Max chỉ hỗ trợ design/review, **không phải production dependency**. UI3-0 kiểm provenance/license và compatibility Codex/Windows trước khi sử dụng; không cài skill trong D1. Giữ kiến trúc hiện hành, bất biến thuật toán, nội dung học thuật, ngân sách raw JS ≤154000 B/CSS ≤58500 B và khả năng bắt lỗi.

#### Phân tuyến công cụ D1 (lịch sử)

| Tuyến | Công cụ / mục đích dự kiến | Giới hạn |
|---|---|---|
| C2 — source | Knip, jscpd (src), Dependency Cruiser, ESLint/SonarJS, Stylelint, Rollup Visualizer | Chỉ audit/benchmark và sửa vấn đề có evidence sau approval; unused/clone/complexity là findings cần xác minh, không quyền xóa hoặc auto-fix |
| C3 — test | jscpd (tests), fast-check, StrykerJS | Rà trùng và khả năng bắt lỗi; không giảm tests/nới assertions; không tích hợp lại chức năng mutation đã đủ bằng chứng |
| C4 — QA | Playwright, axe-core, Lighthouse CI | Browser/a11y/performance evidence; không thay screen reader, cross-browser/thiết bị thật hoặc production smoke bắt buộc |
| GH — tài liệu | Best-README-Template, Shields.io, Markdownlint, Lychee | Template/badge/link/lint tài liệu theo scope được duyệt; badge không thay kết quả workflow thực tế |
| UI3 — thiết kế và phần dư | UI/UX Pro Max, Mermaid; tái sử dụng công cụ C2/C3/C4 khi cần | UI3-9 chỉ xử lý phần dư do redesign UI v3, không lặp audit/cleanup tổng quát đã phân tuyến |

Ưu tiên audit cách ly, công cụ hiện hữu và evidence đúng SHA/hash. Danh sách là ứng viên, **không mặc định tích hợp toàn bộ**, không thêm dependency vào runtime và không đổi CI/config trong D1. Phạm vi tools source/test/QA được giao C2/C3/C4, tài liệu giao GH; mỗi lần tích hợp cần chứng minh khoảng trống, compatibility/chi phí và approval riêng.

Mọi PR cần plan và owner approval riêng. Không theo dõi tiến độ học tập cá nhân, không dùng dữ liệu giả, không tự nâng academic/rights/release gates. Phiên bản release tiếp theo do owner quyết định. C5 CLOSED chỉ là dependency, không tự cấp quyền bắt đầu UI3.

</details>

</details>

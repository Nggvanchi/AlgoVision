# Backlog AlgoVision

> R2 migration: font source đã tích hợp trong budget, còn regression/build, browser runtime và đối chiếu 34 màn hình, restyle Dashboard/Library/custom, QA và owner acceptance. Cleanup GH/FC vẫn theo dependency và allowlist riêng.

## Việc còn mở

- **Checkpoint 11/12/2026 — R2 Windows CI và Asset Budget Recovery (local partial, HOLD MERGE).** [Run 48660249922](https://github.com/Nggvanchi/AlgoVision/actions/runs/48660249922), job 149558922598, attempt 1; candidate `7864967781780cd6e2e1ed2591a1bf4a20fec279`, QA `82013c78b06182a828a4ba6c615c90ba8c2c2a89`. Frozen install, 2646/2646 tests, encoding 319 file và build lần 1 PASS; bước 9 FAIL JS 198770/174000 B, CSS log khoảng 79750/74500 B; WOFF2 source 172104 B, dist NV. Không có build lần 2, browser hoặc ảnh runtime. Giữ nguyên run và branch QA lịch sử; R01 PASS, R10 FAIL, 10 gate NV. Dependency khôi phục trên Windows, không phải môi trường cục bộ.

- Local budget refactoring: rút gọn catalog/knowledge, bỏ lặp map dòng mã giả và adapter/menu dư thừa; 71 module JS reachable giảm source 411610 → 407078 B (không phải Vite bundle), CSS 108420 B giữ nguyên. Toàn bộ 240 bước, metadata, mã giả, narration và primitive có cùng SHA-256 theo oracle candidate; thêm một test, không bỏ test. Local 192/192 subset (61 R2 + 131 token), 620/620 meta, full attempt 1651 PASS / 86 lỗi môi trường happy-dom; Vite chưa có, build mới NV. Gộp CSS thử nghiệm bị test hiện hành từ chối và đã hoàn nguyên; không nới test. Cần tối ưu kiến trúc shell/template và CSS theo cascade, đo lại toàn bộ raw dist, không dùng code splitting để lách budget. QA diagnostics/self-test sửa ở đề xuất độc lập, chưa publish; manifest fail closed, branch mới chỉ là đề xuất, không rerun CI cũ. Giữ budget 0 đồng, C4/GH/FC và HOLD MERGE.

- Font Recovery: 6/6 exact byte, Git blob SHA-1 và SHA-256 PASS; 4 WOFF2 kiểm family, wght 100–900 và tập glyph tiếng Việt theo helper. Tổng WOFF2 source 172104/175000 B (còn 2896 B). CSS local @font-face đã tích hợp, font cũ giữ nguyên; runtime và dist chưa xác minh. Node 22.16.0: 60/60 R2 non-DOM, 131/131 design-token, 620/620 meta PASS; full attempt 1650 PASS / 86 lỗi import happy-dom, build vite not found. HOLD MERGE, chưa publish/CI/deployment. Thiếu dependency/build/browser, exact commit và approval riêng; chưa mở GH/FC.

- R2 QA Preparation: overlay riêng đủ 8A, self-test 19/19, chưa chạy Windows/browser. Thiếu bốn WOFF2 và hai license exact bytes, dependency pnpm/Vite/happy-dom; cần xác minh font/glyph, chốt candidate, approval publish/QA riêng và xác minh không tạo deployment ngoài ý muốn. Không thay gate LAB-2, GH hoặc FC.

- R2 Validation Recovery: nguồn font OFL đã xác minh metadata, binary SHA-256/glyph coverage/build còn mở; chip dùng SVG text geometry, browser chưa kiểm. QA branch đề xuất 8A/0M/0D cần pin/approval riêng; không chạy CI hoặc deployment.

- R2 source geometry: 17/17 nhóm primitive, 15/15 nội dung/vị trí chip PASS tĩnh; còn chiều rộng chip phụ thuộc font (sai khác lớn nhất 79,34375 px), font và kiểm tra browser thực tế. Skip link theo chế độ đã sửa, test DOM chưa chạy. npm registry EAI_AGAIN, build thiếu Vite; không mở gate tiếp theo.

- Owner đã duyệt `src/lessons/` và manifest 84M/35A/0D; áp dụng cục bộ. Test R2 không cần DOM 33/33 PASS, meta 620/620 PASS; full suite 1623 PASS / 86 lỗi import happy-dom, chưa đạt regression. Browser/DOM bridge, font, build, budget và 34 màn hình chưa nghiệm thu. Không mở khóa GH; xem [roadmap](roadmap.md), [chỉ mục tài liệu](README.md) và [QA](../qa/README.md).

- LAB-2 chờ nghiệm thu trên Preview đúng candidate Lab Desktop Only. Kiểm reflow, zoom 200%, điều hướng và khả năng bỏ qua khuyến nghị ở viewport hẹp. Các mục drawer/mobile trong biên bản cũ là lịch sử của những phiên bản tương ứng. Tiêu chí ở [roadmap](roadmap.md#lab--hoàn-thiện-ui5) và [hợp đồng](design/current.md).
- FINAL-2 giữ HOLD. F01 (response provenance), F03 (frame hoán đổi), F06 (chèn khóa Separate Chaining), F08 (theme và thiết kế) và F09 (responsive, focus và accessibility ở FINAL-2) giữ NOT VERIFIED lịch sử. Regression tự động của Lab bổ sung oracle F03/F06. LAB-2 vẫn kiểm các khoảng trống này trong runtime.
- Bảo lưu Prototype Fidelity Contract và Visual Fidelity NOT VERIFIED của Studio R4, P5c 2 PASS/3 FAIL/3 NOT VERIFIED cùng các finding cũ.
- C4 BLOCKED, P2.1 LOCKED, local config BLOCKED. GH DEFERRED và FC-8 LOCKED.
- Giữ các residual về browser/viewport, provenance, thiết bị thật, screen reader, zoom, performance, memory, billing và DEP0190 theo hồ sơ dưới đây.
- Tra [ngân sách và receipt](development-baseline.md#base-ui5-p4) và [mapping học thuật](education/knowledge-mapping.md). Giữ academic acceptance 40/40 OP trong phạm vi cũ và RIGHTS_NOT_VERIFIED.

<details>
<summary>Lịch sử FAIL, residual và các hạng mục theo mốc</summary>

## UI5-P2 — Residual và Prototype Fidelity (08/12/2026)

| Hạng mục | Trạng thái và phạm vi |
|---|---|
| P2D / R1 / R2 | P2D lịch sử 4 PASS/2 FAIL/2 NOT VERIFIED (B03/B05 FAIL, B01/B07 NV); R1 contrast recovery tích hợp #167, vượt CSS limit cũ 59 B trước Budget Decision; R2 7 PASS/0 FAIL/1 NOT VERIFIED, contrast 38/38, đối chiếu 124/124, navigation 17/17. Không ghi đè verdict lịch sử. |
| P2Ec | 6 PASS/0 FAIL/1 NOT VERIFIED, contrast 16/16, đối chiếu độc lập 42/42, navigation 17/17 theo evidence; owner scoped acceptance. S01/R01 browser response byte/hash và deployment ID từ response NOT VERIFIED; server provenance PASS. |
| Budget hiện hành | Raw JS/CSS/WOFF2 156239/58559/73020 B, trần 157000/65000/175000 B, headroom 761/6441/101980 B. CSS tăng 367 B so với MA; limit mới được owner duyệt, không đổi phép đo. Nâng thêm nếu cần phải có số liệu và approval riêng; không giảm chất lượng để tiết kiệm vài byte. |
| Prototype Fidelity | Chưa nghiệm thu: After của `AlgoVision-UI4-D2R3(2).html` là visual reference. P3A hoàn thiện Hero, Bento Grid bất đối xứng và palette; P3B Sidebar/Library/Command Palette; P4–P7 workspace/motion; P8/P9 fidelity QA và closeout. Xem [contract](roadmap.md#prototype-fidelity-contract-owner-approved). Không coi P2 là toàn bộ Dashboard redesign. |
| Browser/runtime | System Dark preference, narrow viewport/breakpoint runtime, mobile drawer, exact Chrome version, NVDA/VoiceOver, Firefox/Safari, thiết bị thật, zoom 200%, deep C4, listener/timer count, performance/memory/billing NOT VERIFIED. SVG số 8 vượt mép trên khoảng 3.9 px ở R2 nhưng glyph hiển thị đủ tại desktop; giữ residual. DEP0190 chưa điều tra. |
| Evidence | Windows production WOFF2/full asset parity 13/13 và Ubuntu Actions NOT VERIFIED; chưa đối chiếu ảnh render prototype/Preview. Không dùng happy-dom, static CSS hay ảnh để suy thành full runtime PASS. |
| Historical/security | Giữ MA-P4/R1 BLOCKED, MA-R2 7 PASS/0 FAIL/3 NOT VERIFIED, MA-C02 REJECT, MA-C03/C04 DEFERRED, combined NOT RUN; BR deferred/combined NOT RUN, B12 AV2-NAV NV riêng, B12 Matrix scoped acceptance riêng, B04/B05 FAIL và B08 NV riêng Typography, T04 PARTIAL, academic 40/40 OP phạm vi cũ, C4 BLOCKED, P2.1 LOCKED, local config BLOCKED, RIGHTS_NOT_VERIFIED, mọi historical verdict. |
| GH/release | GH-01–09 PLANNED/DEFERRED; dependency C4 → C5 → UI3 acceptance → GH → FC và release gates giữ nguyên. Không cấp quyền di chuyển/xóa, triển khai GH hoặc release. |

P2Ed docs-only; P2 CLOSED — SCOPED TECHNICAL ACCEPTANCE sau merge closeout và hậu kiểm PASS. P3A/P3B chỉ lập kế hoạch và xin approval riêng. Các checkpoint dưới đây là lịch sử, không thay thế trạng thái mới. Không tác động laptop; ngân sách bổ sung 0 đồng.

## MA — Residual và công việc tiếp theo (08/12/2026)

| Hạng mục | Trạng thái và phạm vi |
|---|---|
| MA-P4/R1 | BLOCKED lịch sử, 0/10 VERIFIED mỗi phiên; R2 7 PASS, 0 FAIL, 3 NOT VERIFIED. Scoped acceptance riêng MA-C01; L01 thiếu response byte/hash, L02/L03 chưa Resume mô phỏng cũ; giữ behavior chọn lại thuật toán BASE. |
| MA-P5c | 6 PASS, 0 FAIL, 1 NOT VERIFIED (S01); server provenance PASS, browser response byte/hash và deployment ID từ response NOT VERIFIED. Pause 5/5, Resume đầy đủ 3/5; owner acceptance riêng cần trước closeout. Không nâng verdict R2. |
| Candidate | MA-C01 MERGED #165, MA-C02 REJECT E05 (2602/2603), MA-C03/C04 DEFERRED, combined NOT RUN. BR-C02/C03/C05/C06/C07/C08 giữ DEFERRED; combined BR NOT RUN. |
| Budget | Raw JS/CSS/WOFF2 156239/58192/73020 B; headroom 761/308/101980 B; trần 157000/58500/175000 B. WOFF2 từ Git tree; không cấp trước ngân sách UI5. |
| UI5 / GH | UI5-P0 READY FOR PLANNING sau MA closeout; GH-01–09 PLANNED/DEFERRED theo dependency GH gốc, không cấp quyền triển khai, di chuyển/xóa hoặc đổi metadata. |
| Runtime/platform | Exact Chrome version, exact browser listener/timer count, response hashes, Windows production WOFF2/parity 13 assets, Ubuntu Actions, mobile runtime, zoom 200%, NVDA/VoiceOver, Firefox/Safari, thiết bị thật, deep C4, performance/memory/billing NOT VERIFIED; DEP0190 chưa điều tra. |
| Historical/security | Giữ B12 NV riêng AV2-NAV, B12 scoped acceptance riêng Matrix, B04/B05 FAIL, B08 NV riêng Typography, T04 PARTIAL, J09 riêng BR-C01, academic 40/40 OP phạm vi cũ, C4 BLOCKED, P2.1 LOCKED, local config BLOCKED, RIGHTS_NOT_VERIFIED và mọi historical verdict. |

P5d docs-only; deployment closeout không kế thừa production smoke. Không tự mở khóa release hoặc thay đổi security gates; ngân sách bổ sung 0 đồng.

## AV2-NAV — Residual và công việc tiếp theo (07/12/2026)

| Hạng mục | Trạng thái và phạm vi |
|---|---|
| B12 AV2-NAV | NOT VERIFIED cho breakpoint/drawer mobile runtime; desktop 1363 × 936 CSS px, DPR 1 PASS. Owner scoped acceptance riêng AV2-NAV; không thay B12 Matrix hoặc B08 Typography. Drawer logic CI PASS không thay mobile runtime. |
| UI5 | PLANNED: nhóm Array mở/thu gọn, control compact, Learning Panel hai cột, Bento Dashboard/Library, Command Palette, workspace và micro-interactions; theo [roadmap](roadmap.md#ưu-tiên-sau-av2-nav--budget-readiness-và-ui5). Chưa duyệt triển khai. |
| Budget Readiness | JS còn 497 B, CSS 308 B, WOFF2 101980 B theo baseline; audit reuse/modularity trước, không lách tổng budget. BR-C02/C03/C05/C06/C07/C08 DEFERRED, combined NOT RUN. |
| Runtime và platform | Ubuntu Actions NOT RUN; exact Chrome version, Windows production WOFF2 và parity 13 assets, screen reader, Firefox/Safari, thiết bị thật, zoom 200%, deep C4, performance/memory/billing NOT VERIFIED; DEP0190 chưa điều tra. |
| Historical gates | B04/B05 FAIL lịch sử, B08 NOT VERIFIED riêng Typography, T04 PARTIAL, B12 scoped acceptance riêng Matrix, J09 acceptance riêng BR-C01; C4 BLOCKED, P2.1 LOCKED, local config BLOCKED, RIGHTS_NOT_VERIFIED. |

Không kế thừa smoke PASS sang deployment docs-only mới; AV2-NAV closeout phụ thuộc merge và hậu kiểm. Không tự nâng verdict, mở scope hoặc xóa lịch sử.

## UI4-TY — Residual sau Typography (07/12/2026)

| Hạng mục | Trạng thái và phạm vi |
|---|---|
| Budget readiness | Raw JS/CSS/WOFF2 156800/58192/73020 B (WOFF2 từ Git tree); trần 157000/58500/175000 B; headroom 200/308/101980 B. CSS tăng 267 B so với mốc Matrix. Soft CSS acceptance riêng exact candidate; không rebaseline, không cấp trước ngân sách. |
| Browser | P5R2 R01–R08 PASS 8/8; P6c S01–S07 PASS 7/7 theo evidence Cloud Browser tại 1363 × 936 CSS px, DPR 1. B04/B05 FAIL lịch sử; B08 NOT VERIFIED — defer riêng Typography, T04 PARTIAL. B12 acceptance riêng Matrix, không chuyển sang Typography. |
| Cross-platform và runtime | Windows CI 2555/2555 PASS; Ubuntu Actions NOT RUN cho Typography, J09 acceptance riêng BR-C01. Ubuntu-specific qualification, Windows production WOFF2, Windows parity toàn bộ 13 assets, phiên bản Chrome chính xác, screen reader, Firefox/Safari, thiết bị thật, zoom 200%, deep C4, runtime performance, memory và billing thực tế NOT VERIFIED. DEP0190 chưa điều tra. |
| Security và lịch sử | C4 BLOCKED, P2.1 LOCKED, local config BLOCKED, RIGHTS_NOT_VERIFIED, academic 40/40 OP phạm vi cũ. Giữ mọi historical FAIL/NV, kể cả EARLY BUDGET FAIL và các recovery BLOCKED; BR-C02/C03/C05/C06/C07/C08 DEFERRED, combined NOT RUN. Không đổi security gates. |
| AV2-NAV | PROPOSED, chưa triển khai. Tách mục lựa chọn Static Array và Matrix, audit cách tổ chức Legacy/Dynamic Array, sidebar, thư viện, tìm chủ đề, breadcrumb, state và Learning Panel. Không xóa chức năng, nhân bản core hoặc thêm placeholder; control compact là đề xuất cần Design Contract riêng. |

## AV2 — Residual sau Matrix Foundation (06/12/2026)

| Hạng mục | Trạng thái và phạm vi |
|---|---|
| Budget readiness | Raw JS/CSS/WOFF2 156800/57925/73020 B; trần 157000/58500/175000 B; headroom 200/575/101980 B. Matrix tăng 655/189/0 B, đạt soft target JS 156800 B; không cấp trước ngân sách mốc sau. |
| Candidate | BR1–BR4 CLOSED; C02/C03/C05/C06/C07/C08 DEFERRED, combined NOT RUN. Không cộng savings độc lập. |
| Browser | Preview 11 PASS + 1 scoped acceptance: B12 desktop PASS, narrow viewport NOT VERIFIED — ACCEPTED riêng Matrix tại HEAD/tree PR #159. Production smoke S01–S07 PASS theo báo cáo Cloud Browser, chỉ tại 1363 × 936 CSS px, DPR 1. |
| Cross-platform và runtime | Windows CI và Linux Cloud 2544/2544 PASS; Ubuntu Actions NOT RUN, J09 acceptance riêng BR-C01. Ubuntu-specific qualification, Windows production WOFF2, Windows parity toàn bộ 13 assets, Chrome version chính xác, screen reader, Firefox/Safari, thiết bị thật, zoom 200%, deep C4, runtime performance, memory và billing thực tế NOT VERIFIED. DEP0190 chưa điều tra. |
| Typography | UI4-TY PROPOSED, chưa triển khai: giữ Plus Jakarta Sans/JetBrains Mono self-host, chuẩn hóa size/weight/line-height theo vai trò, review layout và accessibility; CSS-only nếu khả thi. Cần duyệt riêng sau Matrix closeout, chưa đo budget candidate. |
| Security và lịch sử | C4 BLOCKED, P2.1 LOCKED, local config BLOCKED, RIGHTS_NOT_VERIFIED, academic 40/40 OP phạm vi cũ. Giữ mọi historical FAIL/NV và acceptance giới hạn; không đổi security gates hoặc rebaseline. |

## AV2 — Residual sau BR-C04 (06/12/2026)

| Hạng mục | Trạng thái và phạm vi |
|---|---|
| Budget readiness | Raw JS/CSS/WOFF2 156145/57736/73020 B; trần 157000/58500/175000 B; headroom 855/764/101980 B. C04 thu hồi 310 B, tích lũy C01 + C04 446 B từ 156591 B; mục tiêu kỳ vọng 1000–2000 B chưa đạt (thiếu ít nhất 554 B). Chưa cấp ngân sách thuật toán mới. |
| Candidate | BR-C01 MERGED #155; BR-C04 MERGED #157. BR-C02 (84 B) và BR-C05 (62 B) đo độc lập, ACCEPT FOR INTEGRATION REVIEW — DEFERRED; BR-C03/C06/C07/C08 DEFERRED, savings chưa đo. Combined candidate NOT RUN, không cộng savings độc lập. |
| Cross-platform | Windows Actions và Linux Codex Cloud 2532/2532 PASS trên exact candidate tree. Ubuntu Actions NOT RUN cho C04; J09 NOT RUN — ACCEPTED riêng BR-C01. Ubuntu-specific qualification, Windows production WOFF2 và Windows parity toàn bộ 13 assets NOT VERIFIED. |
| Browser và runtime | Vercel production READY đúng merge SHA; production smoke BR-C01/C04, browser QA sâu, runtime performance, memory và billing thực tế NOT VERIFIED. Node DEP0190 tại CI PR/main chưa điều tra, không gây test failure. |
| Security và lịch sử | Giữ A2 EARLY BUDGET FAIL, BD1 REGRESSION FAIL, P2B BLOCKED, R1-C06 NOT VERIFIED, BR2-P0 BLOCKED ban đầu và BR2-R1 recovery evidence; C4 BLOCKED, P2.1 LOCKED, local config BLOCKED, academic 40/40 OP. Không đổi security gates, không rebaseline hoặc mở rộng acceptance cũ. |

## AV2 — Residual sau BR-C01 (05/12/2026)

| Hạng mục | Trạng thái và phạm vi |
|---|---|
| Budget readiness | Raw JS/CSS/WOFF2 156455/57736/73020 B; trần 157000/58500/175000 B; headroom 545/764/101980 B. Thu hồi 136 B JS, thấp hơn mục tiêu kỳ vọng 1000–2000 B; chưa cấp ngân sách cho thuật toán mới. |
| Candidate | BR-C01 MERGED #155; BR-C02 thu hồi 84 B độc lập, ACCEPT FOR INTEGRATION REVIEW — DEFERRED; combined candidate NOT RUN; BR-C03–C08 LOCKED, BR4 cần duyệt riêng. Không cộng savings. |
| Cross-platform | J09 Ubuntu Actions NOT RUN — ACCEPTED riêng cho BR-C01; Windows Actions và Linux Codex Cloud 2532/2532 PASS. Ubuntu-specific qualification NOT VERIFIED; Windows production WOFF2 và parity toàn bộ 13 assets NOT VERIFIED độc lập. |
| Browser và cảnh báo | Vercel production SUCCESS đúng merge SHA; production smoke PR #155 và browser QA sâu NOT VERIFIED. Node DEP0190 xuất hiện ở CI PR/main, nguyên nhân chưa điều tra; không gây test failure. |
| Security và lịch sử | Giữ A2 EARLY BUDGET FAIL, BD1 REGRESSION FAIL, P2B BLOCKED, R1-C06 NOT VERIFIED và BR2-P0 BLOCKED ban đầu. C4 BLOCKED, P2.1 LOCKED, local config BLOCKED, academic 40/40 OP; không thay security gates hoặc mở lại C4. |

## AV2 — Residual sau Static Array (05/12/2026)

| Hạng mục | Trạng thái và phạm vi |
|---|---|
| Cross-platform | PR #153: Windows GitHub Actions và Linux Cloud 2532/2532 PASS; Ubuntu Cloud distro/version/kernel NOT VERIFIED — ACCEPTED; Ubuntu GitHub Actions NOT RUN — ACCEPTED. JS/CSS parity 2/2; 11 asset Windows còn lại NOT VERIFIED — ACCEPTED. |
| Browser | Preview 16/16 nhóm, 91/91 phép kiểm (touch target 30/30); production smoke 7/7 theo báo cáo Cloud Browser đã được owner nghiệm thu. Chỉ tại 1363 × 936 CSS px, DPR 1. |
| Residual UI | Responsive 360/699/768/1280 CSS px, system color scheme switching, engine/version chính xác, screen reader, Chrome zoom 200%, Firefox/Safari, thiết bị vật lý và deep C4 NOT VERIFIED — ACCEPTED riêng cho PR #153. Không coi là PASS hoặc miễn gate cho mốc khác. |
| Budget readiness | Raw JS/CSS/WOFF2 156591/57736/73020 B; trần 157000/58500/175000 B; headroom 409/764/101980 B. BG1: inventory 58 module JS; exact minified contribution và mức tiết kiệm 12 cơ hội tái sử dụng NOT VERIFIED. Lập kế hoạch riêng, chưa triển khai hoặc tăng trần. |
| Historical evidence / security | A2 EARLY BUDGET FAIL, BD1 REGRESSION FAIL, P2B BLOCKED, R1-C06 NOT VERIFIED giữ nguyên. C4 BLOCKED, P2.1 LOCKED, local config BLOCKED; academic 40/40 OP. |

Các acceptance có giới hạn không thay thế security gates hoặc tiêu chuẩn nghiệm thu các mốc AV2 khác. Xem [roadmap](roadmap.md) và [baseline](development-baseline.md). Không xóa hoặc nâng verdict lịch sử.

## MC — Residual hiện hành

[Roadmap MC](roadmap.md#mc--lộ-trình-hoàn-thiện-tinh-gọn-01122026) cập nhật trạng thái từ baseline MC3; các bảng D3/C3 bên dưới là lịch sử tại checkpoint tương ứng. Không xóa hoặc nâng verdict lịch sử.

| Hạng mục | Trạng thái hiện hành |
|---|---|
| OPT-02/03, SB-01–04 | INTEGRATED — PR #131, CL 8/8 + ISO 6/6 mỗi OS; full 2.466/2.466. Các negative control chưa chạy vẫn NV; benchmark mới NV. |
| OPT-04 | CLOSED trong MC3 — xóa đúng 4 scaffold, 22.876 B; static reference audit và CI PASS; dynamic/external reference completeness NV. |
| SB-05–07, P4-D01/D02, Knip/jscpd | DEFERRED — không mở rộng tối ưu. C01 REJECTED, C02 DEFERRED. |
| C4 / P2.1 | BLOCKED / LOCKED — hai CfT run FAIL, giữ approved R4c và mọi gate; không fallback, dispatch hoặc rebaseline. |
| Browser qualification, zoom 200%, screen reader | DEFERRED trong MC; giữ NV và các yêu cầu C4 gốc. Smoke UI3 7/7 theo báo cáo owner, không phải C4 PASS. |
| Final B/UI3-10 | PARTIAL (luồng gốc); MC2 CLOSED theo phạm vi tinh gọn. PR #118–127 CLOSED — SUPERSEDED BY #130; branch, HEAD và evidence giữ nguyên. |
| Academic / Graph / quyền nguồn | 40/40 OP trong phạm vi đã duyệt; D1R-05 NV; Graph residual OPEN; RIGHTS_NOT_VERIFIED giữ nguyên. |
| Local config | BLOCKED — LIMITED ACCEPTANCE NOT GRANTED; không đổi trust hoặc thao tác local. |
| MC4 / MC5 | Tài liệu và ảnh thật, sau đó final QA/release scope cần duyệt riêng. Không coi Vercel READY là production smoke PASS. |

Giữ G-EDU/G-STRUCT/G-RELEASE và toàn bộ residual chưa giải quyết. Không giảm test hoặc assertion, không xóa evidence, không tuyên bố tăng hiệu năng chưa đo.

## D3 — Residual hiện hành

[Checkpoint D3](roadmap.md#d3--checkpoint-hiện-hành-01122026) và [evidence](development-baseline.md#d3--evidence-d2d3opt) bổ sung trạng thái tại main đã pin; giữ các bảng residual lịch sử bên dưới.

| ID | Trạng thái | Xử lý |
|---|---|---|
| D2 Candidate Recovery | FAIL — STOPPED | Hai run #46464737406/#46481290274 FAIL tại source-signature; CFT_BINARY_CERT, lần sau NotSigned và không có signer certificate. CfT REJECTED theo policy hiện tại; không rerun hoặc fallback. |
| C4 / P2.1 | BLOCKED / LOCKED | Giữ approved R4c, provenance, Authenticode và các gate; Enterprise MSI và installed Stable chỉ là research candidates chưa được duyệt, Edge ngoài scope. |
| SB-01–03 / OPT-02 | CLOUD ACCEPTED | CL 8/8, 2 negative controls đã chạy PASS; CI hai OS và negative controls còn lại NV; chưa tích hợp. |
| SB-04 / OPT-03 | CLOUD ACCEPTED | ISO 6/6, 3 negative controls PASS; candidate tích lũy 2.465 tests, chưa tích hợp. |
| SB-05–07 | DEFERRED | Media listener lifecycle, Navigation cleanup và chi phí full-app fixture: không mở rộng OPT-03, không dùng chung Window giữa tests. |
| C01 / C02 | REJECTED / DEFERRED | Giữ gate median 15%, không mở lại C2/C3; P4-D01/D02 và Knip/jscpd vẫn DEFERRED. |
| OPT-04 | REMOVE CANDIDATE — DEFERRED C5 | src/counter.js, src/assets/hero.png, src/assets/javascript.svg, src/assets/vite.svg; tổng 22.876 B tracked. Static reference audit không phát hiện sử dụng, dynamic/external NV; chưa có build sau xóa. Duyệt từng đường dẫn sau release. |
| Graph residual | OPEN | Arithmetic/ID/resource/caller mutation và tám slot render; không refactor nếu chưa có evidence và scope riêng. |
| Final B/UI3-10 | PARTIAL | PR #118–127 giữ nguyên, Raw Budget CLOSED; QA bắt buộc còn NV không được nâng thành PASS. |
| Academic / local | 40/40 OP / BLOCKED | D1R-05 NV, local config LIMITED ACCEPTANCE NOT GRANTED; không đổi trust/config hoặc nâng rights verdict. |

OPT-01A chỉ là patch tài liệu chuẩn bị từ main 1997570e; publish/merge BLOCKED bởi C4 checkout provenance. Không xóa file, đổi CI, cài tool hoặc tác động laptop. Giữ mọi evidence FAIL và lịch sử.

## C3-P6 — Residual hiện hành

[Checkpoint closeout C3](roadmap.md#c3-p6--closeout-remote-only) và [evidence P3–P5](development-baseline.md#c3-evidence-p3p5) cập nhật trạng thái; các residual lịch sử phía dưới không bị xóa.

| ID | Trạng thái | Xử lý |
|---|---|---|
| C01 | REJECTED | Time median 14,2636906% < 15%; giữ Graph test BASE, không tích hợp candidate. |
| C02 Graph / Sidebar | DEFERRED | Không đủ căn cứ hiệu năng để triển khai thêm; không hạ gate hoặc rerun tìm PASS. |
| SB-01/02/03 | RETAINED | Shared fixture chưa await close, cleanup có thể bỏ qua restore globals, setup trước try; runtime failure NOT VERIFIED. |
| SB-04/05/06/07 | RETAINED | Scheduler postcondition, media listeners, close riêng Navigation, chi phí full-app fixture; không tái sử dụng Window giữa test. |
| P4-D01 | DEFERRED | Hai cặp contrast lặp trong design-tokens.test.js; giữ test count, xem lại khi UI3 đổi tokens. |
| P4-D02 | DEFERRED | Chi phí các full-app fixture khác; chưa có benchmark ứng viên. |
| Artifact persistence / peak heap / coverage mới | NOT VERIFIED | Sáu ZIP P1/P2/P3 hết hạn 06/12/2026; MaxRSS không phải peak heap; không suy mutation matrix thành coverage toàn repo. |
| Local config / Knip / jscpd | BLOCKED / ENV_BLOCKED | LIMITED ACCEPTANCE NOT GRANTED; không rebaseline hoặc cài thêm công cụ. |
| G-EDU/G-STRUCT/G-RELEASE / C4 | OPEN | Giữ mọi residual học thuật, quyền bên thứ ba, browser/a11y, zoom, screen reader và production smoke. |

Giữ 2.451 tests, mọi assertion, isolation và mutation strength; P3/P4 không tạo thay đổi test/source. Không xóa evidence hoặc branch lịch sử.

## C3 Residual

[Checkpoint C3-P2.4](roadmap.md#c3-p24-closeout) và [evidence C3](development-baseline.md#c3-evidence-p1-p2) bổ sung trạng thái hiện hành cho bảng C2-P5 bên dưới; mọi mục C2 không được cập nhật tại đây vẫn giữ nguyên.

| Hạng mục | Trạng thái | Giới hạn / xử lý |
|---|---|---|
| Insertion negative control / mutation; MUT-02 coverage gap | CLOSED | F1.6 5/5 KILLED, official test GREEN → RED → GREEN; giữ sức bắt lỗi khi tối ưu C3. G-STRUCT vẫn OPEN. |
| C3 runner process cleanup | PASS | Chỉ trong hai lượt profiling/mutation thành công đã đo; không xác nhận toàn bộ Chrome process/profile hoặc Windows local. |
| Peak heap / chi phí thực tế | NOT VERIFIED | MaxRSS không phải peak heap; không suy chi phí từ thời gian runner. |
| C3-P3–P6 | PENDING | Chờ kế hoạch riêng; không giảm test, assertion, cách ly hoặc tính quyết định. |
| Knip / jscpd | DEFERRED — ENV_BLOCKED | Không có runtime trial hoặc findings/PASS mới. CSS/B-114 KEEP. |
| Graph arithmetic / ID / resource / caller mutation / 8 slot render | OPEN | Giữ nguyên residual. |
| Header 360/699; screen reader / zoom 200% / cross-browser / thiết bị thật / production smoke | NOT VERIFIED | C4; Vercel SUCCESS không thay smoke. |
| G-EDU / G-STRUCT / G-RELEASE / C4 | OPEN | Không tự đóng release gate. |
| Quyền bên thứ ba / EX-03 / EX-04 | RIGHTS_NOT_VERIFIED / RETAINED | Academic 40/40 trong phạm vi đã duyệt; giữ 8 source ID, 40 OP/80 mapping ID và routing lịch sử. |
| Historical config drift; attribution / IPC / runtime overrides | UNKNOWN / NOT VERIFIED | Không mở rộng acceptance hoặc trust. |
| ARTIFACT_PERSISTENCE_NOT_VERIFIED | NOT VERIFIED | Giữ hồ sơ lịch sử; hash của ZIP mới không chứng minh lưu trữ vĩnh viễn. |
| Local config / Git status local | BLOCKED | LIMITED ACCEPTANCE NOT GRANTED; approved pin và candidate chưa được chấp nhận giữ nguyên theo C2-P5; exact delta NOT VERIFIED, recovery DEFERRED. |

## C2-P5 — Residual hiện hành

[Checkpoint C2-P5](roadmap.md#c2-p5--closeout-remote-only) là nguồn kế hoạch duy nhất. Bảng dưới phản ánh owner approval P5.2; không xóa findings, evidence hoặc trạng thái FAIL lịch sử. Các mục cũ bên dưới được đọc theo thời điểm ghi.

| Hạng mục | Trạng thái | Xử lý/evidence |
|---|---|---|
| Insertion step-limit | CLOSED | [#95](https://github.com/Nggvanchi/AlgoVision/pull/95); negative control/mutation vẫn OPEN ở C3 |
| VIS-01 | CLOSED | [#96](https://github.com/Nggvanchi/AlgoVision/pull/96); targeted browser và CI hậu merge PASS; giữ visual FAIL A2 lịch sử |
| B-045 / B-099 / B-010 | CLOSED | [#97](https://github.com/Nggvanchi/AlgoVision/pull/97), [#98](https://github.com/Nggvanchi/AlgoVision/pull/98), [#99](https://github.com/Nggvanchi/AlgoVision/pull/99) |
| CSS optimization / B-114 | KEEP | Không tối ưu mù |
| Knip / jscpd | DEFERRED — ENV_BLOCKED | Runtime trial chưa chạy; không có findings/PASS; giữ 205 mục artifact P1a, 181 mục readiness P1b, review static 22 package |
| Insertion negative control / mutation testing | OPEN | C3; bắt buộc trước release, không miễn G-STRUCT |
| Header che một phần tiêu đề phụ tại 360/699 | NOT VERIFIED | Quan sát #96, chưa xác định regression; review C4 |
| Graph arithmetic / ID / resource / caller mutation / 8 slot render | OPEN | Giữ residual; không suy B-010 đã giải quyết |
| Screen reader / zoom 200% / cross-browser / thiết bị thật / production smoke | NOT VERIFIED | C4; Vercel READY không thay smoke |
| G-EDU / G-STRUCT / G-RELEASE / C4 | OPEN | Giữ mọi release gate |
| Quyền bên thứ ba | RIGHTS_NOT_VERIFIED | Giữ academic 40/40 trong phạm vi đã duyệt, source_status, 8 source ID, 40 OP/80 mapping ID, routing lịch sử 2 READY/38 DEFER |
| EX-03 / EX-04 | RETAINED | Không mở rộng acceptance hoặc trust |
| Historical config drift | UNKNOWN | Giữ nguyên |
| Attribution / IPC / runtime overrides | NOT VERIFIED | Giữ nguyên |
| ARTIFACT_PERSISTENCE_NOT_VERIFIED | NOT VERIFIED | Lịch sử; không suy thành artifact còn tồn tại |
| Runtime isolation / process cleanup | NOT VERIFIED | Giữ nguyên |
| Local config gate / Git status local | BLOCKED | LIMITED ACCEPTANCE NOT GRANTED; approved pin không đổi, exact delta NOT VERIFIED; remote-only closeout đã được owner duyệt, khôi phục local DEFERRED |
| Residue chưa dọn | DEFERRED | C5 sau release; từng xóa/di chuyển cần duyệt riêng |

## Residual hiện hành — Unified Sync, 26/11/2026

> EDU-3A CLOSED, academic docs PUBLISHED qua #82; acceptance 20/40. [Checkpoint/plan duy nhất](roadmap.md#unified-roadmap--checkpoint-hiện-hành-26112026) giữ evidence và dependency; EDU-3 toàn giai đoạn chưa CLOSED. Các checkpoint “chưa commit/merge”, 5/40 hoặc NOT STARTED phía dưới là lịch sử tại thời điểm ghi. Bản docs Unified Sync này chưa commit/PR/merge.

- **VIS-01:** PRE_EXISTING, chưa sửa/đóng; [finding](#lỗi) bắt buộc xử lý trước C4/release. Functional A2 PASS không biến visual 4/16 FAIL thành PASS.
- **Insertion:** step-limit ở C2, negative/mutation ở C3 bắt buộc trước release; không miễn G-STRUCT.
- **Residual:** EX-03/EX-04; historical config drift UNKNOWN, attribution/IPC/runtime overrides NOT VERIFIED; ARTIFACT_PERSISTENCE_NOT_VERIFIED lịch sử, runtime isolation/process cleanup NOT VERIFIED. Limited config acceptance không mở trust; delta checkpoint chỉ theo đúng policy owner duyệt cho từng workflow.
- **Rights/release:** RIGHTS_NOT_VERIFIED của bên thứ ba, source_status, 8 source ID, 40 OP/80 mapping ID và routing lịch sử giữ nguyên. Screen reader, zoom, cross-browser, production, G-EDU/G-STRUCT/G-RELEASE/C4 còn mở.
- **Pending:** EDU-3B (9 OP), EDU-3C (3 OP), EDU-4 (8 OP) chưa triển khai giai đoạn nội dung; xem [scope/dependency](roadmap.md#edu-3--cấu-trúc-dữ-liệu). Không tự mở implementation.
- **Tools/GH/FC:** chờ review license/compatibility/maintenance/overlap và approval theo [tool routing](roadmap.md#phân-tuyến-công-cụ-ứng-viên), [GH](roadmap.md#gh--hồ-sơ-công-bố-sau-ui-ổn-định), [FC](roadmap.md#fc--kiểm-kê-và-cleanup-môi-trường); không install, đổi required checks hoặc xóa/di chuyển từ backlog.

## EDU2-F — Closeout và việc còn lại, 25/11/2026

- **EDU-2 CLOSED theo owner acceptance**, 5/5 OP (OP-16–20); academic acceptance toàn dự án **5/40**. Owner closeout đã được duyệt; patch docs EDU2-F **chưa commit/PR/merge**. [Checkpoint hiện hành](roadmap.md#edu2-f--closeout-hiện-hành-25112026) thay trạng thái hiện hành, không thay các checkpoint lịch sử bên dưới.
- [PR #78](https://github.com/Nggvanchi/AlgoVision/pull/78), merge `71c840b8b417fed4a752fd43749e76db8a4ae53d`, tree `ff0c79c3a4e085f6b89dfd84416e4ff9c1eeabcf`; [CI hậu merge 45637065693](https://github.com/Nggvanchi/AlgoVision/actions/runs/45637065693) đúng SHA: Ubuntu/Windows test/build/encoding SUCCESS, 1810/1810 mỗi OS, không skip.
- **Reuse, không phải chạy mới:** QA AC3b theo runtime blob/hash — local 1810/1810, JS/CSS **153845/58016 B**, Chrome Sorting **12/12** tại bốn viewport; Searching/Compare 8 cases/568 assertions. Giữ evidence gốc và phân biệt CI hậu merge với QA localhost; số liệu #77 ở checkpoint cũ là lịch sử.
- **C2/C3 còn bắt buộc:** Insertion step-limit ở C2, negative/mutation ở C3 trước release; không miễn G-STRUCT. G-EDU/G-STRUCT/G-RELEASE và C4 còn mở, gồm screen reader, cross-browser và production gates.
- **Giới hạn giữ nguyên:** EX-03 historical NOT VERIFIED; EX-04 chỉ chấp nhận baseline config hiện tại, historical drift NOT VERIFIED; ARTIFACT_PERSISTENCE_NOT_VERIFIED, runtime isolation và cleanup toàn bộ Chrome process/profile NOT VERIFIED. Quyền bên thứ ba RIGHTS_NOT_VERIFIED; quyền công bố owner xác nhận chỉ cho nội dung AlgoVision tự biên soạn thực tế.
- **EDU-3 READY FOR PLANNING, NOT STARTED**; chưa triển khai. Giữ 8 source ID, 40 OP/80 mapping ID, source_status, routing lịch sử 2 READY/38 DEFER, dependencies và scope release.

## EDU2-AC3b — Acceptance sync (25/11/2026)

- **EDU-2: IN_PROGRESS/PARTIAL, chưa CLOSED.** Năm OP-16–20 đã TECHNICAL CLOSED; owner chấp nhận claims trong phạm vi AC2a/AC3a và căn cứ công bố nội dung tự biên soạn thực tế. Academic acceptance hiện hành **5/40**, không nâng 35 OP còn lại. Bản sync này **chưa commit/publish/merge**; closeout chính thức cần review riêng.
- [Mapping và G5 bridge](education/knowledge-mapping.md#13-edu2-ac3b--acceptance-hiện-hành-op-1620) nối hồ sơ OP-16–20, technical PR và [#77](https://github.com/Nggvanchi/AlgoVision/pull/77), BASE `e558deed7b8daba179520367722db9edeec5e757`. Giữ 8 source ID, 40 OP/80 mapping ID, routing lịch sử 2 READY/38 DEFER, source_status và lịch sử; các checkpoint 0/40/REVIEW_PENDING bên dưới là trạng thái tại thời điểm cũ.
- Quyền chỉ áp dụng nội dung AlgoVision tự biên soạn đã được owner xác nhận; tài liệu bên thứ ba vẫn **RIGHTS_NOT_VERIFIED** theo Policy B. Không suy quyền từ MIT, technical PASS hoặc owner approval; không ingestion mới.
- Insertion step-limit **DEFER C2**, negative/mutation **C3**, bắt buộc trước release, không miễn **G-STRUCT**. G-EDU/G-STRUCT/G-RELEASE toàn dự án, C4/production và screen reader/cross-browser còn mở; chưa mở EDU-3/UI v3.
- Evidence lịch sử #77: 1810/1810 tests, mutation/control 5/5, raw JS/CSS 153834/58016 B; [CI hậu merge 45549814244](https://github.com/Nggvanchi/AlgoVision/actions/runs/45549814244) Ubuntu/Windows test/build/encoding trên BASE. Không nhận đây là lần đo AC3b; kết quả AC3b và browser Sorting phải có evidence mới, Searching/Compare chỉ reuse theo hash/phạm vi nguyên byte.
- **EX-03 historical NOT VERIFIED** giữ nguyên. EX-04 chấp nhận baseline config hiện tại; historical config drift, runtime Chrome profile isolation và cleanup toàn bộ process/profile vẫn NOT VERIFIED. Không thay dependency/scope/exit gate.

Việc còn tồn tại hoặc cần xác minh; việc đã được xếp giai đoạn vẫn giữ ở đây đến khi có bằng chứng xử lý.
Thêm mục khi phát hiện; chỉ đóng mục sau nghiệm thu, giữ các ghi chú lịch sử cần truy vết.
Lộ trình giai đoạn: [roadmap](roadmap.md#chuẩn-hóa-v100).

## OP20 — EDU-2 technical closeout (25/11/2026)

- **EDU-2: 5/5 OP (OP-16–20) TECHNICAL CLOSED, vẫn IN_PROGRESS / PARTIAL, chưa CLOSED.** [Checkpoint OP20](roadmap.md#op20--checkpoint-hiện-hành-25112026) nối hồ sơ và giới hạn; OP20-A/B qua [#74](https://github.com/Nggvanchi/AlgoVision/pull/74)/[#75](https://github.com/Nggvanchi/AlgoVision/pull/75), merge B lần lượt `708f0f3f689701d28815fd9e45dc4657b90a8204`/`109e3be1d0dfa2f08a4fab2fdd6cb746efc7443a`.
- Local B1 tại HEAD `2660d5d25d363588e819c51c818eb4016ce4a093`: 1809 tests PASS, JS/CSS raw 153753/58010 B (headroom 247/490 B), mutation/control 3/3; Chrome bốn viewport, 305 lượt assertion PASS. [CI hậu merge 45451640840](https://github.com/Nggvanchi/AlgoVision/actions/runs/45451640840) Ubuntu/Windows test/build/encoding SUCCESS trên đúng merge SHA; đây là evidence khác local QA, không phải lần chạy mới của D1.
- Còn mở: claim/rights acceptance, academic PASS **0/40**, **RIGHTS_NOT_VERIFIED**, A-EDU/G-EDU và mọi release gate. QA chỉ Chrome localhost; screen reader, cross-browser, thiết bị thật, C4/production và các giới hạn runtime isolation/process cleanup vẫn giữ nguyên. Không suy 5/5 technical thành EDU-2 exit gate hoặc quyền mở EDU-3.
- [UI v3 sau C5](#ui-v3--backlog-sau-c5) chỉ PLANNED/NOT STARTED. Không triển khai trong EDU-2–4; chỉ research read-only nếu được duyệt riêng.

## EDU-R — EDU-2 còn mở (24/11/2026)

> Checkpoint EDU-R dưới đây giữ làm lịch sử; trạng thái mới xem [checkpoint OP20](#op20--edu-2-technical-closeout-25112026).

- **EDU-2: IN_PROGRESS / PARTIAL, chưa CLOSED.** Xem [checkpoint kỹ thuật và QA](roadmap.md#edu-r--checkpoint-hiện-hành-24112026): OP-16/17 technical MERGED; OP-18 P2 và OP19-A/B TECHNICAL CLOSED; hồ sơ OP-16–18 qua #69 không phải academic PASS.
- **Việc tiếp theo đề xuất:** OP-20 Binary Search, chỉ readiness/plan sau phê duyệt riêng; chưa triển khai. Các claim/quyền bắt buộc còn thiếu vẫn cần xử lý để đạt exit gate EDU-2.
- Baseline local đã ghi nhận: 1808/1808 tests, JS 153782 B, CSS 58010 B; headroom JS 218 B/CSS 490 B. Local QA trên diff OP19-B khác CI hậu merge trên `8b85f8ba96aaa9158a7115816119211cd2bd8ae9`; evidence và giới hạn ở checkpoint.
- Giữ academic PASS **0/40**, **RIGHTS_NOT_VERIFIED**, mapping/source_status/routing, scope, dependency và mọi gate học thuật/release. Chrome localhost PASS không đóng screen reader, cross-browser hoặc C4/production.

## UI v2-3d.2a — cập nhật QA (2026-11-15)

- P2 contrast enabled: patch CSS scope năm Adaptive; frame regression ba lượt/browser
  Edge/Chrome PASS, enabled min 7,1049:1, disabled min 4,8346:1. Chưa commit/merge.
- Mouse-only đã hoàn tất 12/12 PASS: Windows native mouse, Edge/Chrome, đủ sáu luồng
  và ba option mỗi ca; artifact gui-mouse-2026-11-15T11-31-19-256Z. Lịch sử driver
  bị chặn được giữ trong báo cáo QA, không còn là trạng thái cuối.
- 12 zoom thật 200% và 12 screen reader: NOT VERIFIED — chủ dự án chấp thuận hoãn C4;
  bắt buộc xác minh trước release, không phải PASS. Đủ điều kiện đề xuất nghiệm thu
  v2-3d.2/2a trong phạm vi đã kiểm, chờ duyệt; chưa đóng toàn bộ UI v2.
- [Báo cáo patch và giới hạn](design/v2-learning-panel-contrast.md); giữ bản ghi lịch sử dưới đây.

## UI v2-3d.1 — nghiệm thu còn mở (2026-11-15)

- Dropdown năm Visualizer đã triển khai, diff chưa commit. Giữ code/test đang PASS;
  full trước lượt nghiệm thu 1787 PASS, raw JS/CSS 153111/57906 B, mutation 3/3 restore nguyên byte.
- Browser QA **NOT VERIFIED**: Chrome 152.0.7977.83 tự thoát khi Crashpad không khởi chạy;
  Edge 157.0.4341.46 mở CDP nhưng kết nối loopback bị EACCES; browser tích hợp timeout trang local.
  Chưa có viewport thực đo hoặc ca smoke nào chạy thành công.
- Còn kiểm trên cả năm màn (Graph gồm BFS/DFS): mặc định/chọn pane, Tab/Shift+Tab,
  focus, aria-live, nội dung động khi ẩn, đổi màn/Quay lại và overflow/responsive.
  Screen reader/zoom 200%/đa browser/thiết bị thật/production vẫn NOT VERIFIED.
- Không nâng quyền hoặc tắt sandbox/bảo mật để đóng gate. Tiếp tục khi browser truy cập
  được ứng dụng; [hợp đồng và chẩn đoán](design/v2-learning-panel.md), số đo mới ở [baseline](development-baseline.md).

## Phân việc cho v1.0.0 (2026-11-14)

Bảng phân việc dưới đây được giữ làm lịch sử kế hoạch; trạng thái EDU-2 hiện hành ở [checkpoint EDU2-F](roadmap.md#edu2-f--closeout-hiện-hành-25112026), không thay scope hoặc acceptance của bảng.

Thứ tự: UI v2-3 → C1 → EDU-1–4 → C2 (source) → C3 (test) → C4 (release v1.0.0) → C5 (cleanup).
Đây là phân việc dự kiến, không phải bằng chứng hoàn thành hay quyền triển khai giai đoạn chưa được duyệt.

| Giai đoạn | Việc còn mở / điều kiện đóng |
|---|---|
| UI v2-3 | UI v2-1 MERGED #53, UI v2-2 MERGED #54; CI Ubuntu/Windows PASS theo xác nhận của chủ dự án, browser QA vẫn NOT VERIFIED. Hoàn thiện Visualizer Light Minimal và kiểm shell/Dashboard/Library/Visualizer theo gate trong roadmap. |
| C1 | Rà lại từng mục cũ dưới đây với code hiện hành trước khi phân loại giữ/sửa/hoãn cho release; các mục đã có số đo lịch sử chưa phải lỗi tái hiện hiện tại. Chốt danh mục module/thao tác và acceptance v1.0.0. |
| EDU-1 | Nguồn giáo trình UIT CHƯA XÁC MINH: cần nguồn chính thức, metadata/phiên bản, quyền dùng và mapping chương/mục → module → kiến thức → trạng thái → nguồn. Không tự đặt tên/số chương, sao chép tài liệu có bản quyền hoặc đưa nguồn chưa xác minh vào nội dung release. |
| EDU-2–4 | Biên soạn độc lập theo mapping đã duyệt: nền tảng/Sorting/Searching → cấu trúc dữ liệu → Graph/BFS/DFS và rà học thuật toàn bộ. Giữ Big-O/mã giả đúng implementation; không tự thêm thuật toán hoặc chuyển module cũ sang generator. |
| C2 | Các ứng viên source/hiệu năng như `buildGraph`, logic Searching trùng và tên thuộc tính cần C1 xác nhận. Bắt buộc baseline và benchmark trước–sau, không giảm số test hoặc nâng bundle. |
| C3 | Các ứng viên ở mục “Tối ưu bộ test” chỉ thực hiện sau C2; profile thời gian/RSS/heap theo file, giữ số test/assertion và chứng minh mutation vẫn bị bắt. Những đề xuất đổi assertion cần duyệt riêng vẫn giữ điều kiện đó. |
| C4 | Bằng chứng trên release SHA: `test (windows-latest)` hoàn tất PASS, test/build/bundle, browser, accessibility và production smoke. Zoom thật 200%, Firefox/Safari, thiết bị thật, screen reader và Vercel smoke chưa được nghiệm thu cho UI v2; bằng chứng bắt buộc NOT VERIFIED chặn release. |
| C5 | Chỉ cleanup sau release; cần danh sách đường dẫn/ảnh hưởng và phê duyệt riêng trước mọi xóa/di chuyển. Không tự gộp cleanup vào C2/C3 hoặc xóa các ghi chú lịch sử. |

Các accepted risks R7 vẫn là lịch sử của lần nghiệm thu R7; không thay bằng chứng C4.
Không khôi phục theo dõi tiến độ cá nhân, lịch sử truy cập hay trạng thái học tập; đề xuất cũ trái quy tắc này
không thuộc v1.0.0. Chỉ dùng dữ liệu thật hoặc ghi “Minh họa”. Trần raw giữ JS <=154000 B, CSS <=58500 B;
mọi số đo bên dưới là lịch sử nếu chưa được tái đo trên SHA đang nghiệm thu.

## Lỗi
- **VIS-01 — PRE_EXISTING, OPEN:** Linked List dùng chữ lỗi đỏ trên nền/viền success xanh khi validation thất bại; visual A2 4/16 FAIL (Linked List), functional 16/16 và 448/448 assertions PASS. Owner chấp nhận có điều kiện cho A2; phải sửa và review visual/focus/validation trước C4/release, không sửa trong Unified Sync. Evidence `EDU3A2-1795624357722/runner-recovery-1795626161143/visual-review-final.json`; [academic evidence mục 8](education/edu3a-linear-source-evidence.md#8-edu-3a--acceptance-và-g5-bridge).

> Lịch sử trước Unified Sync: “(hiện không có mục nào)”.

## Hiệu năng
- `buildGraph` sao chép cả đồ thị sau mỗi lần thêm đỉnh/cạnh (O(n²)). Đo 2026-11-05: sao 300 đỉnh 39–73 ms, 1000 đỉnh 0,7–1,0 s,
  2000 đỉnh 5,6 s. Sửa không đổi hành vi: tách phần sửa tại chỗ dùng nội bộ, `buildGraph` sửa trên một bản nháp riêng; chứng minh
  bằng `deepEqual` với cách dựng cũ (gọi lần lượt `addVertex`/`addEdge`) trên cặp ngẫu nhiên có cạnh trùng, khuyên, cả hai chế độ.
  Chưa đủ để nâng test sao/đường thẳng lên 1000 đỉnh: DFS sao 1000 đỉnh mất 4,1 s, trong đó 2,6 s là bản sao đồ thị của từng bước.
  Đề xuất lịch sử cho giai đoạn 9; hiện là ứng viên C2, cần baseline/benchmark mới và phạm vi C1 duyệt.
- `tests/graph-controller.test.js` vẫn tốn 511–679 MB RSS ở heap mặc định (71 test, mỗi test nạp `app.html` vào một cửa sổ riêng).
  Ứng viên số một cho việc dùng chung cửa sổ trong PR `chore/test-consolidate`.
- `tests/graph-complexity.test.js` giảm RSS 360 → 243 MB sau PR test-hardening dù không dùng happy-dom; chưa rõ nguyên nhân.
- Cache font trên Vercel: mặc định `Cache-Control: public, max-age=0, must-revalidate`, nên `/fonts/*.woff2` được xác thực lại (304) ở mỗi lần tải. Cân nhắc tên file có hash hoặc header cache dài khi có `vercel.json`
  (cấu hình Vercel hiện nằm trên Vercel, không có file trong repo).

## Giao diện
- Thời lượng học: đã loại khỏi giai đoạn 8 vì là suy đoán (phải định nghĩa "đang học"); nếu thêm thì nâng `version` lên 2 kèm migrate.
- Click thẻ thuật toán Sorting luôn tạo mảng mới (hành vi có từ trước).
- Thẻ thư viện (Redesign Phase 4): `.algorithm-card.selected` chỉ là class hình ảnh (viền tím), thiếu ARIA (`aria-pressed` hoặc `aria-current`), nên trình đọc màn hình không nghe được thẻ nào đang chọn.
- Thẻ thư viện: nhãn đếm "03 THUẬT TOÁN" và "02 THUẬT TOÁN" (`.count-label`) viết cứng trong `app.html`; thêm hoặc bớt thẻ phải sửa tay (thẻ Cấu trúc dùng nhãn "DATA STRUCTURES").
- CSS của thẻ thư viện (kích thước, màu, bố cục, điểm gãy) chưa có test hành vi: test chỉ khóa DOM, thứ tự selector gom chung và điểm gãy 700px; giá trị hiển thị mới kiểm bằng ảnh Chrome headless (Windows) và số đo tương phản.
- UI v2-2: lưới thẻ đã chuyển sang 1–3 cột theo diện tích thật, không ép thẻ cuối chiếm cả hàng; không làm lưới 4 cột. Cần browser QA tại 360, 700/701, 767/768, 900/901, 1100, 1279/1280, 1440 px: reflow, overflow, Tab/Shift+Tab, filter/live announcements, focus và disabled. Trình duyệt tích hợp timeout khi mở local; hiện NOT VERIFIED.
- Ghi chú lịch sử Phase 4: Thư viện Tìm kiếm ở 1280px từng dùng lưới `.algorithm-grid` cố định 3 cột với 2 thẻ, để trống cột thứ ba. UI v2-2 đã chuyển sang grid fluid/`auto-fit`; phần còn lại là kiểm reflow thực tế trên browser/PR Preview — NOT VERIFIED.
- R7d Closeout PARTIAL PASS: 137 Chrome browser QA case duy nhất tại `ef34955fa945a96336195c10dae6a5367ea2dfc6`, không phát hiện P0/P1 trong phạm vi đã kiểm; không suy rộng ra phạm vi chưa kiểm. Chủ dự án chấp thuận hoãn (accepted risks): Chrome browser zoom thật 200%, Vercel browser smoke ở 360/1280 CSS px, Firefox, Safari, thiết bị thật và screen reader đều NOT VERIFIED. Vercel deployment SUCCESS gắn đúng SHA không chứng minh browser smoke PASS. Touch emulation không phải thiết bị thật; DOM/live-region checks không phải screen reader QA. Các khoảng trống này được ghi nhận để kiểm tiếp, không coi là lỗi đã tái hiện hoặc QA toàn diện; xem `docs/development-baseline.md`.
- Rà soát giao diện ở 360px (chưa khảo sát, đầu vào cho bước rà soát giao diện): chữ Big-O của linear probing,
  viền "ô đã dò" bị che ở PR #6/#9.
- L3, màn hình lỗi tải template (`src/bootstrap.js`): khóa nút "Thử lại" bằng `disabled` làm focus rơi về `body` trong lúc đang tải
  (đo Chrome 153: `activeElement` = `body` khi nút disabled, nút nhận lại focus khi tải thất bại). Cân nhắc `aria-disabled="true"` kèm chặn
  click trong listener để nút giữ focus; phải sửa test (h) ở `tests/bootstrap.test.js` cùng lúc (hiện kiểm `button.disabled`).
- Hai mục 360px cũ KHÔNG tái hiện (Chrome 153/Linux): chữ Big-O trung bình của linear probing rộng 223px trong thẻ 226–296px ở 320/360/390px
  nên luôn 1 dòng, chỉ xuống 2 dòng ở 1280px trong thẻ 177px (chấp nhận); viền "ô đã dò" nằm trọn trong khung (probing: lề ≥ 6px;
  chaining preset 14 khóa: 0/14 ô bị cắt).
- Khối "PHIÊN BẢN" của sidebar đã bỏ ở Redesign Phase 2 vì "AlgoVision 0.1.0" không phải dữ liệu thật (`package.json` ghi `0.0.0`, repo không có tag): hiện phiên bản thật khi có nguồn (ví dụ `package.json` hoặc tag release).
- Thanh cuộn mảnh và tối mới có ở `.sidebar-scroll` (`scrollbar-width`/`scrollbar-color`, PR #25); các vùng cuộn khác của app (mã giả, khung vẽ BST/Hash/Graph, bảng) vẫn dùng thanh cuộn mặc định sáng trên nền tối.
- Nhãn "Tất cả cấu trúc" (sidebar) khác tiêu đề trang "Cấu trúc dữ liệu" (h2 của thư viện); thống nhất cách gọi.
- Nút menu ☰ không đổi thành ✕ khi drawer mở; drawer không đổ bóng; tooltip và mũi tên nút thu gọn không có hiệu ứng mờ/xoay. Cắt để CSS vào ngưỡng của Phase 2; thêm lại khi CSS còn chỗ.
- Lịch sử bundle: sau R4 JS 146.811 B/CSS 52.667 B; không phải baseline hiện hành. Trần lịch sử sau R6c là JS 150.500 B, CSS 57.500 B; ngân sách hiện hành sau R7a xem `docs/development-baseline.md`.
- Mở rộng rail bằng overlay ở 768–1279 px (Spec mục 7: "nút mở rộng ở đáy" của rail): R3 ẩn nút thu gọn trong dải này (quyết định 16); làm lại nếu cần mở nhãn mục ở tablet.
- Sidebar có thể cần cuộn ở viewport thấp: mục nav cao 44 px (R3) làm danh sách 11 mục + 3 nhãn dài hơn; vùng cuộn `.sidebar-scroll` đã có, xem số đo ở mô tả PR R3.
- Lệch Spec của shell còn lại sau R3 (rà soát độc lập): "HỌC TẬP" 13px tím nhấn có đường kẻ (Spec: 11px); thanh breadcrumb `.topbar` ở <= 767px cao 60px nằm dưới `.mobile-bar` 64px (Spec: một header 64px có menu, logo, search); padding ngang header theo `.main-content` (40/28), Spec 32; padding tablet 28 ở <= 1100px (Spec 24); ở 701-767px shell là drawer nhưng bố cục nội dung dùng luật của khối 700px (quyết định 16); sidebar padding 24/8/16 và logo 42px không nền (Spec: padding 20x16, logo 32px nền tím; logo đã chốt giữ nguyên); đường dọc và thụt 31px của mục con; trạng thái nav disabled (`#55556A`) chưa có; màu mục cuối breadcrumb `#e3e4ee` còn viết cứng.
- Rail do JS điều khiển (matchMedia) nên lần tải đầu ở 768-1279px có thể nháy sidebar mở rộng một nhịp trước khi JS bật rail; trình duyệt không có `MediaQueryList.addEventListener` (Safari < 14) không cập nhật khi đổi cỡ cửa sổ (không lỗi). Nếu cần, đưa dải rail xuống CSS thuần.
- Padding `.main-content` 40px/28px và chữ mục con 13px lệch Spec (32/24 px; 13,5 px): giữ để không đụng `hash-table-layout`; xem xét cùng 264 px nếu sau này đổi sidebar.
- 4 chỗ chữ nhãn đang dùng `--av-focus` (`#c4b5fd`) chỉ vì giá trị trùng hex cũ, không phải vai trò focus: `.array-count`, `.complexity-card strong`, `.linked-list-node-label`, `.linked-list-null`. Rà lại và đổi sang token đúng vai trò (ví dụ `--av-primary-text`) trong PR thiết kế màn hình tương ứng; sửa danh sách test cùng PR.
- Dashboard (R4) lệch Spec mục 8 có chủ ý, xem quyết định 17: chưa có lời chào "Xin chào, [Tên người học]" (tên là dữ liệu giả); bảng minh họa ghi "Bước 3/31" vì đó là số bước thật của generator (Spec mẫu ghi 3/10); thẻ và chip là `<button>` chứ không phải `<a href>` (app không có routing); lưới Nội dung nổi bật 1 cột ở <= 900 px (Spec 3 cột ở tablet; ở 768 px thẻ chỉ còn ~190 px); chip ở mobile xuống dòng chứ không cuộn ngang (vùng cuộn mới cần `tabindex`); card BFS không có badge độ khó (app chưa xếp độ khó cho BFS).
- Còn 14 alias tạm sau R6c (được `tests/design-tokens.test.js` khóa). R3 gỡ nhóm sidebar, R4 gỡ `--purple-strong`/`--purple-pressed`, R6a gỡ `--accent-color`, R6b gỡ `--purple`; alias còn lại chỉ gỡ theo kế hoạch từng PR, đổi mọi chỗ dùng sang `--av-*` và cập nhật test cùng PR.
- `--border-control` (`#6B6B87`) đã được áp ở Dashboard, Thư viện và một số điều khiển Visualizer (R6b). Backlog cũ liệt kê `.size-control select`, `.search-toolbar input`, `.array-operation-card input`, `.bst-toolbar input, .bst-toolbar select`, `.control-button`, `.primary-button`, `.search-range-panel`; cần đối chiếu từng selector với `src/style.css` trước khi đánh dấu xong, rồi quét toolbar Hash Table/Graph. Quyết định 13 vẫn yêu cầu đo theo màn hình; không mặc định mọi selector trong danh sách đều chưa xử lý.
- R6b đã gỡ `--purple` khỏi canvas BST/Hash/Graph (13 vị trí cũ chuyển sang `--av-primary-text`). R6c đổi dấu ✓ Graph sang `--av-text`; còn 12 chỗ `#22c55e` theo `tests/design-tokens.test.js`. Việc gom các màu trạng thái còn lại vào token là dọn dẹp riêng, cần rà theo vai trò và không được làm đổi màu ngoài phạm vi.
- Còn hex trùng giá trị Spec nhưng Spec không đặt tên token (danh sách ngoại lệ `SPEC_HEX_EXCEPTIONS` trong test): `#fca5a5` (danger-text, 3 chỗ), `#60a5fa` (accent-icon, 2 chỗ). Đặt tên token khi R3–R6 cần rồi xóa mục khỏi danh sách.
- Cỡ chữ lệch bậc Spec nên R2 chưa áp token: `.algorithm-symbol`/`.structure-card-icon` 20px, `.stat-card strong` 21px, `.complexity-card > span`/`p` 11px (xem `FONT_SIZE_SKIPPED` trong `tests/av-tokens.test.js`); input/select không khai báo `font-size`. Quyết theo từng màn hình ở R3–R6.
  Nơi có thể cắt: chuỗi tiếng Việt lặp.
- Cột Insertion đang so sánh nằm trong đoạn đã sắp xếp (khoảng 94% số cột so sánh của Insertion trong mẫu đo 300 mảng) chỉ hiện "đang so sánh",
  mất cue "đã sắp xếp" (`is-comparing` thắng `is-sorted`, `src/sorting-bar-state.js`). Hiện cả hai phải sửa test "cột đang so sánh trong vùng
  đã sắp xếp vẫn hiển thị trạng thái so sánh (Insertion Sort)" và cần cue kết hợp; chú giải Insertion đã ghi "kể cả cột nằm trong đoạn đã sắp xếp".
- Trình đọc màn hình không nghe được trạng thái từng ô/cột: `#search-array` không có `role`/`aria-label`, ô Tìm kiếm là `div` chỉ có giá trị
  (`▶`, `✓` là `aria-hidden`), cột Sắp xếp nằm trong `#array-bars` (`role="img"` một nhãn chung). Trạng thái chỉ được nói theo bước qua
  `#search-message`, `#search-range-message`, `#simulation-message` (`aria-live`). Cần tên trạng thái cho từng ô/cột (aria-label hoặc chữ ẩn).
- Message Selection ở bước "Tìm thấy nhỏ hơn" dài hơn: 4 dòng (94,4 px) ở 360px, 3 dòng (71,6 px) ở 1280px, so với 2 dòng ở bước So sánh
  (đo Chrome, mảng cố định 85, 47, 62…). `#simulation-message` nằm cuối khung nên chỉ làm trang dài thêm 22,8 px, không đẩy nút điều khiển;
  trước PR này vùng đó cũng đã dao động 48,8 ↔ 71,6 px giữa các bước. Chưa xử lý; cân nhắc `min-height` cho vùng message của Sắp xếp.
- Comment đầu `src/hash-table-layout.js` ghi "để vẽ mũi tên" nhưng chuỗi chaining chỉ vẽ đường nối thẳng (`line`, không đầu mũi tên); sửa comment hoặc thêm đầu mũi tên.
- Bảng mốc DFS (PR `fix/layout-tables`): font mã nay là JetBrains Mono tự host (0,6em, cùng bề rộng ký tự với DejaVu Sans Mono của Linux) nên không còn phụ thuộc font monospace của hệ điều hành.
  Đã đo trên Windows (Chrome 152): bảng 257px bằng khung ở 360px, khe nhỏ nhất giữa chữ các ô 11px (360px) và 11,92px (1280px), không ô nào xuống dòng; xác nhận lại trên preview Vercel (Linux thật).
- Heading "Queue Visualizer" (đổi từ h2 sang h3 ở PR `fix/a11y-landmarks`) giữ kiểu mặc định của h2 cũ: 24px, đậm 700, margin 19,92px (luật
  `.visualizer-header h3` ở `style.css`), lớn hơn các h3 16px của Array, Stack, Linked List, BST, Hash Table, Graph. Thống nhất kiểu cần quyết định thiết kế.
- (R6a đã giải quyết) chỉ báo "Bước x/y" và tốc độ nay thống nhất ở 5 module bằng `src/step-tools.js`; thẻ thống kê "Tiến trình k / N" của Sắp xếp vẫn tồn tại; cần xác minh có trùng thông tin sau khi dùng giao diện R6a/b.
- R6a (từ review độc lập; chưa xác minh trên trình duyệt thật): (1) kéo slider khi đang chạy có thể bị `sync` đặt lại `slider.value`; kết quả seek khi thả vẫn theo giá trị lúc thả. (2) đổi tốc độ khi đang chạy có hiệu lực từ lần đặt timer kế tiếp. (3) dấu ✓ làm nút tốc độ rộng thêm vài px. (4) trình đọc màn hình có thể đọc lặp "Bước, Bước x/y". Kiểm tra hành vi trước khi chọn cách sửa. Ghi chú CSS dư 17 B là số liệu lịch sử trước R6b; hiện dùng baseline/ngân sách sau R7a trong `docs/development-baseline.md`.
- R6b/R7 (a): thanh trượt bước hiện chỉ cập nhật chữ khi kéo, hình vẽ cập nhật khi thả (quyết định 29). Người dùng sẽ thử trên preview; nếu cần xem trước khi kéo thì gọi `seek` theo sự kiện `input` kèm thông báo aria-live gộp (chỉ đọc khi dừng kéo hoặc khi thả), không phá quyết định 29.
- R6b/R7 (b): kiểm tra thẻ thống kê `#step-count` ("k / N") của Sắp xếp và nhãn "Bước x/y" của thanh bước có trùng thông tin không; nếu thừa thì gỡ một trong hai (và sửa test `sorting-controller`, `simulation-visibility`).
- R6b (từ review độc lập): (1) accordion bọc `.learning-section`/`.learning-block`/`.complexity-panel` vốn đã có viền, nền, bo góc và padding nên viền kép và nội dung hẹp thêm khoảng 34 px; lề cũ (`.complexity-panel`, `.learning-section`, `.bst-code-panel`) thành mã chết/cộng dồn: dọn ở R7. (2) Tiêu đề trùng: `<summary>Mã giả</summary>` với `<h4>Mã giả</h4>` (Sắp xếp, Tìm kiếm) và "Kiến thức" với `.learning-heading h3`; trình đọc màn hình đọc lặp: ẩn một trong hai. (3) Khối Kiến thức của Sắp xếp/Tìm kiếm còn 3 `.learning-block` trong lưới 2 cột nên khối cuối đứng lẻ. (4) Bảng so sánh của Đồ thị (`.graph-complexity-table td { white-space: nowrap }`) có thể tràn trong khung hẹp 360 px sau khi accordion lấy thêm lề; đo trang không tràn ngang nhưng chưa đo bên trong khung: bọc `overflow-x: auto` nếu cần. (5) Test "số lượng": `tests/canvas-colors.test.js` kiểm `>= 13` chỗ `var(--av-primary-text)` (lỏng), bù bằng test đếm đúng 13 ở `design-tokens.test.js`.
- R6: chưa có phím tắt nào (→, ←, Space, Enter, n, r, p không đổi gì). Cần thiết kế, tránh xung đột khi gõ vào ô nhập.
- R17: nút/ô nhập cao 38–42px ở 360px (BST, Hash: "Quay lại" 38, ô chọn 42, ô nhập 40, "Thực hiện" 39, nút preset 40; thanh tốc độ cũ 16px đã được thay ở R6a bằng thanh trượt bước và nút tốc độ cao 44px);
  trên mức tối thiểu 24px của WCAG 2.2, dưới mức khuyến nghị 44px.
- R18: Sắp xếp không cho nhập mảng hay chọn preset (chỉ "Tạo mảng mới" ngẫu nhiên), nên không thử được mảng đã sắp xếp, đảo ngược, trùng toàn bộ.
- Một số viền ô nhập còn dùng `--border` cũ; rà theo selector và computed style trước khi kết luận mức 1,33:1 còn đúng sau R6b. Nâng theo `--border-control` khi đúng thành phần điều khiển; đối chiếu quyết định 13 và danh sách selector ở mục trên.
- Chuyển giá trị toàn cục `--border` (sang #2A2A3D), `--text-muted` (sang #9CA2BA) và bảng nền (`--background`/`--panel`/`--panel-hover` sang `--bg`/`--surface`/`--surface-raised`, `--purple-dark` sang `--purple-strong`) trong MỘT PR riêng
  (Redesign Phase 2 chỉ áp token mới cho sidebar và nút chính, không đổi giá trị toàn cục): cần ghi mức đổi màu, đo lại tương phản, sửa test "10 token gốc" và hàng gom hex. Hiện hai bảng nền cùng có mặt trong `:root`
  (sidebar `--bg-sidebar` #0E0E19 và vùng nội dung `--background` #0c0d12 lệch nhẹ), dễ nhầm.
- `--shadow-card` (`0 8px 24px rgba(0, 0, 0, 0.35)`, nay dùng cho tooltip của sidebar thu gọn) và `--glow-purple` (`0 0 0 1px rgba(155, 130, 255, 0.35), 0 8px 28px rgba(155, 130, 255, 0.18)`, chưa dùng) là giá trị tạm do Phase 1 tự chọn, test chốt cứng; xem lại khi áp rộng hơn.
- Ký hiệu ngoài `unicode-range` của JetBrains Mono (chỉ có latin và vietnamese) rơi về font hệ thống. Đo 2026-11-06 (Chrome 152, Windows): → và ∅ (danh sách kề) và Θ (bảng độ phức tạp đồ thị, chữ Hy Lạp) về Consolas;
  ▶ (thứ tự thăm BFS/DFS, ngăn xếp DFS, nhãn bảng băm) về Segoe UI Symbol. Ký hiệu khác như ≤ ✓ chưa đo trong thành phần font mã. Trên Linux, fallback của `monospace`/`system-ui` chưa kiểm (xem preview Vercel).
  Cân nhắc thêm subset greek hoặc vẽ ký hiệu bằng SVG/CSS.

- Thư viện: thẻ, tab, ô tìm và bộ lọc đã triển khai ở Phase 4/R5a/R5b. Mobile bottom sheet chưa triển khai; quyết định 26 ghi rõ không làm bottom sheet khi không còn select. Xem xét lại chỉ khi có yêu cầu thiết kế mới. Visualizer của năm module có controller đã triển khai trong R6; chuyển Array/Stack/Queue/Linked List thành mô phỏng theo bước và token toàn cục vẫn là việc riêng.
- Tìm kiếm nhanh (Ctrl K) và nhớ trạng thái thu gọn của sidebar giữa các lần mở: chưa làm (trạng thái sidebar hiện chỉ trong bộ nhớ của phiên). Spec v1.0 mục 7 muốn nhớ trạng thái thu gọn: khi làm phải cập nhật `tests/meta/no-web-storage.test.js` cùng PR.
- Thuật toán mới (ngoài 3 sắp xếp, 2 tìm kiếm): mỗi thuật toán thêm thẻ `data-algorithm`/`data-search-algorithm`; số thẻ ở `tests/library-cards.test.js` và nhãn đếm viết cứng trong `app.html` phải cập nhật tay.
- UI v2-1 đã thống nhất hover của shared controls cho nút đang bật, disabled dùng nền/chữ trung tính không giảm opacity; giữ thuộc tính disabled và logic cũ. QA Chrome cho UI mới ở 360/767/768/1279/1280/1440 CSS px còn NOT VERIFIED do chưa có kết nối Chrome/CDP khả dụng trong phiên sandbox; không suy rộng 137 case R7. Số đo Foundation lịch sử: CSS raw 58460 B còn 40 B dưới trần; sau UI v2-2 CSS raw 57994 B còn 506 B: các PR Dashboard/Library/Visualizer tiếp theo phải đo lại và thay/gom luật cũ trước khi thêm CSS.
- Redesign v1.0, header: ô tìm Ctrl K toàn cục và chip tài khoản "[Tên người học]" (avatar "?") chưa làm. Spec mục 14: chưa có thiết kế kết quả tìm kiếm hay command palette; tài khoản chỉ là placeholder (dữ liệu giả, `docs/design/decisions.md` mục 5).
- Redesign v1.0, sidebar: Spec mục 7 muốn nhớ trạng thái thu gọn giữa các phiên. Muốn làm phải sửa `tests/meta/no-web-storage.test.js` (hiện cấm `localStorage`/`sessionStorage` trong `src`) cùng PR đó.
- Redesign v1.0, sidebar 264 px (Spec) so với 256 px đang mở: R3 (#34) đã triển khai tablet rail 72 px ở 768–1279 px; rail không làm đổi bề rộng Sidebar khi mở. Chênh lệch 264/256 px với Spec vẫn còn. Nếu đề xuất đổi sang 264 px, cần đánh giá lại `--sidebar-width`, `tests/sidebar-css.test.js` và `tests/hash-table-layout.test.js`; chuỗi chaining 15 khóa rộng 842 px phải vẫn vừa khung ở 1280 px.
- Redesign v1.0, điều hướng: Spec mục 7 có mục "Đệ quy", gộp "Ngăn xếp và hàng đợi", và mục "Trực quan hóa" ở gốc. Hiện không có nội dung Đệ quy, Ngăn xếp/Hàng đợi vẫn là hai màn hình riêng; mục nav "Trực quan hóa" đã được giải quyết ở R5a/R5c theo quyết định 14/22 bằng trang Giải thuật, không thêm mục nav riêng. Chỉ xem lại các khác biệt còn lại nếu có yêu cầu thiết kế mới.
- Redesign v1.0, Visualizer (Spec mục 10): thanh trượt bước và `seek(index)` đã triển khai ở R6a cho năm module có controller. Ô nhập dữ liệu (số nguyên 1–99, tối đa 12 phần tử), chip Mẫu dữ liệu (Ngẫu nhiên, Gần sắp xếp, Đảo ngược, Có phần tử trùng) chưa triển khai; nhập mảng cho Sorting trùng với mục R18 ở trên.
- Redesign v1.0, thẻ cấu trúc dữ liệu: Spec mục 9 và 17 muốn độ khó, phân loại, Thời gian/Bộ nhớ trên card; 7 cấu trúc chưa có nguồn dữ liệu thật cho các trường này nên Phase 4 bỏ chúng (số giả bị cấm). Cần nguồn dữ liệu thật (và đối chiếu với code, như thẻ thuật toán đối chiếu Learning Panel) trước khi thêm.
- Artboard của Spec (ảnh PNG, trang "AlgoVision Design") không có trong repo; khi có thư mục design-source thì đặt ảnh vào `docs/design-refs/` và trỏ tới từ `docs/design/spec.md`.

- Trang Giải thuật (R5a) không có mục sidebar nào active (quyết định 22): người học thấy vị trí qua breadcrumb "AlgoVision / Giải thuật" và tab đang chọn. Nếu muốn tô sáng thì cần quyết định thêm mục nav hoặc tô nhóm THUẬT TOÁN (Spec mục 7 có mục cha "Giải thuật").
- Thư viện (R5b) lệch Spec mục 9 có chủ ý (quyết định 26): chip của tab Giải thuật do R5b tự chọn theo ba section thật (Spec chỉ nêu chip của Cấu trúc dữ liệu); không có nút "Bộ lọc" và bottom sheet ở tablet/mobile (không còn select để mở); chip xuống dòng thay vì cuộn ngang (vùng cuộn mới cần `tabindex`).
- R7c đã giải quyết qua PR #51: Library debounce/dedupe, loại thông báo stale và cleanup thông báo chờ; Searching dùng một kênh live; Queue bỏ live trên vùng vẽ, giữ status. DOM A1–A8 PASS là bằng chứng lịch sử, không chứng minh trải nghiệm screen reader thật.
- Live announcements còn chưa chứng minh cho Sorting/BST/Hash/Graph: chưa xác minh đã ngăn thông báo mỗi timer tick, gộp theo thao tác có ý nghĩa và xử lý thông báo cũ khi reset/đổi màn. Không coi PR #51 đã giải quyết toàn bộ năm Visualizer có controller; cần audit riêng, giữ `role="alert"`, focus và semantics controller.
- Thẻ thuật toán (R5c) lệch Spec mục 9 có chủ ý (quyết định 27): giữ lưới 3 cột thay vì 4 cột desktop / 2 cột tablet (đo: ở 1280 px vùng nội dung 944 px, 4 cột chỉ còn khoảng 218 px mỗi thẻ, hàng "Thời gian (xấu nhất)" + O(...) không vừa); giữ icon + badge ở hàng đầu và không thêm nhãn phân loại bên phải (tiêu đề section đã nói rõ); không làm thẻ gọn của tablet (thời gian trái, bộ nhớ phải); chữ badge giữ CƠ BẢN/TRUNG BÌNH (Spec ghi Dễ/Trung bình/Khó; ○ Khó chưa dùng vì dữ liệu không có mức Khó). Xét lại lưới 4 cột khi bố cục có thêm chỗ (ví dụ sidebar rail ở desktop).
- R7 (giao diện): lưới thư viện dùng 4 cột từ khoảng >= 1440 px (Spec mục 9: lưới 4 cột; ở 1280 px vùng nội dung chỉ 944 px nên chỉ vừa 3 cột, xem quyết định 27). Kiểm tra cỡ 12 px của ký hiệu ● ◐ trong badge độ khó có đủ rõ không (R5c giữ 12 px theo Spec mục 6).
- Hai select lọc Độ khó và Độ phức tạp của Spec mục 9 bị hoãn (quyết định 19): kích hoạt lại khi tab Giải thuật có >= 10 thẻ (hiện 7).
- Ở trang Giải thuật có hai thẻ cùng trạng thái `selected` (Bubble Sort và Linear Search): đó là thẻ thuật toán đang chọn của hai màn riêng, theo hành vi cũ; xét lại khi làm lại thẻ ở R5c.
- Quay lại từ một màn chi tiết đưa focus về `body` (nút "Quay lại" bị ẩn cùng màn chi tiết); nên chuyển focus về thẻ vừa mở. Hành vi có sẵn, chưa đổi ở R5a; xét ở R7.

## Nội dung học thuật (hoãn, KHÔNG làm trong chuỗi Redesign hiện tại)

Ghi chú hoãn dưới đây thuộc chuỗi Redesign tại thời điểm ghi nhận; trạng thái EDU-2 hiện hành xem [checkpoint EDU2-F](roadmap.md#edu2-f--closeout-hiện-hành-25112026). Không tự đóng các mục D3/D7/D8/D9/D10 hoặc mở rộng scope của chúng.
- D3 chưa quyết: chờ đề cương môn học.
- D7: nguyên tắc trần bundle cho chunk nội dung (nội dung dài tách chunk, tải khi cần, trần riêng ngoài trần JS/CSS của shell).
- D8: nội dung học thuật dài đặt trong panel của Visualizer (không tạo trang đọc riêng).
- D9: câu hỏi ôn tập hoãn sau R6; không chấm điểm, không lưu (quy tắc a).
- D10: nâng Array, Stack, Queue, Linked List lên mức có hàm sinh bước, sau R7 và sau cơ chế tách chunk.

## UI v2-3a — phần còn chờ nghiệm thu

- Gate test/build/bundle PASS sau khi khôi phục đúng comment mốc `/* Bảng phân tích thuật toán */`, không sửa test/logic CSS: 1755/1755 PASS, 0 fail/skip/todo; JS/CSS raw 152734/58400 B. CSS chỉ còn 100 B dưới trần; các thay đổi tiếp theo cần thay/gom luật cũ trước khi thêm. Browser và review vẫn còn chờ nghiệm thu.
- Sorting/Searching trên `feat/ui-v2-3a` đã MERGED PR #56; xử lý font nhãn cột, co giãn toolbar/slider, typography đoạn văn, wrapper accordion và bố cục ba khối Kiến thức một cột; xem [hợp đồng v2-3a](design/v2-sorting-searching.md). Bằng chứng đo trước commit được giữ trong baseline. Tiêu đề Mã giả lặp vẫn giữ vì không sửa template trong đợt này.
- Browser QA NOT VERIFIED: Vite khởi chạy nhưng browser tích hợp timeout localhost. Cần đo nhãn 24 cột/font thật, reflow, controls, keyboard/focus, hover/disabled, live announcements và các viewport theo roadmap; CSS/happy-dom không chứng minh render. Zoom 200%, đa trình duyệt, thiết bị thật, screen reader và CI/Vercel smoke chưa xác minh. Layout adaptive hai cột thuộc v2-3c; không đóng exit gate UI v2-3 bằng kết quả unit test.

## UI v2-3b — phần còn chờ nghiệm thu

- Data Structures Light Minimal đã MERGED PR #57, CI hậu merge PASS theo xác nhận chủ dự án; bằng chứng diff trước commit trên `feat/ui-v2-3b`: chỉ CSS/test/docs, giữ JS/template và workspace một cột. Xem [hợp đồng](design/v2-data-structures.md) và [baseline](development-baseline.md).
- Browser NOT VERIFIED: browser tích hợp timeout local. Chờ kiểm bảy màn, vùng cuộn SVG/bảng, responsive, focus/keyboard/disabled/live announcements, zoom 200%, đa trình duyệt và screen reader. Test CSS/happy-dom không thay evidence render; chưa đóng gate UI v2-3.
- CSS artifact mới 58480 B, còn 20 B dưới trần 58500 B; không thêm CSS trong bước sau nếu chưa thay/gom và đo lại. Adaptive hai cột thuộc v2-3c.
- Hai regression của lượt 1760/1762 đã xử lý bằng CSS theo duyệt: giữ alias `--panel-bg` có hiệu lực và để `.hash-table-frame` cuối nhóm selector chung. Giữ nguyên test; hai regression 2/2 PASS, full suite 1762/1762 PASS, build PASS. 65600 computed-style comparisons trước/sau hai sửa KHỚP; kiểm SHA xác nhận không còn mutation tạm. Blocker code đã hết; browser QA và nghiệm thu vẫn còn.

## UI v2-3c — nghiệm thu và QA còn lại

**Kết quả mới nhất 2026-11-15:** P1 Library đã sửa bằng chuyển h2 trước panel; 1775/1775 test PASS, build PASS, JS/CSS raw 152843/58402 B (dư 1157/98 B). Nhóm UI 347/347 PASS, browser 1600px heading/panel/Big-O PASS trong mẫu; không phát hiện P0/P1 mới. Chờ nghiệm thu; browser version, exact 701/901, zoom thật, đa trình duyệt/thiết bị/screen reader/CI/preview còn NOT VERIFIED. Các bullet blocker bên dưới giữ làm lịch sử; xem hợp đồng cho kết quả cuối.

**Cập nhật 2026-11-15:** hai blocker Big-O/heading đã PASS trong nhóm 344 test và 110 browser case. Build JS/CSS 152843/58402 B, còn 1157/98 B. **P1 mới:** full suite FAIL tại library-panels.test.js:28 do h2 Giải thuật là con trực tiếp thứ tư của algorithm-panel; dừng chờ duyệt vị trí heading bảo toàn ba section con. Không hạ assertion. Các bullet bên dưới giữ lịch sử phát hiện trước sửa; chi tiết mới nhất ở hợp đồng v2-3c.

- **P1 page-heading:** bổ sung hidden theo page/detail giữ nguyên giới thiệu; 7 test page-heading/navigation PASS nhưng 2 test a11y-headings FAIL vì mất h2 và nhảy h1→h3 ở chi tiết. Dừng chờ duyệt heading ngữ nghĩa riêng cho từng màn/Giải thuật. Không hạ assertion, không tự sửa HTML/CSS. Full suite/build mới NOT RUN, không dùng số đo trước bổ sung làm PASS hiện tại.

- Test/build/bundle PASS: 1770/1770, JS/CSS raw 152734/58292 B. Diff chưa commit; xem [hợp đồng](design/v2-adaptive-layout.md).
- **P1:** browser local tái hiện card Big-O Sorting tràn trong Learning Panel 380px: clientWidth 76px, scrollWidth 81px. Complexity-grid vẫn bốn cột theo viewport lớn. Dừng sửa code chờ duyệt patch Grid nội bộ Panel và test tương ứng; không đổi nội dung/thuật toán.
- 75 case resize năm màn không page overflow/Stage–Panel overlap trong mẫu; không đồng nghĩa UI PASS. Viewport 701/901 thực tế thành 702/902; case chính xác còn NOT VERIFIED. Keyboard thực/touch/zoom/đa trình duyệt/thiết bị/screen reader và CI/preview của diff còn NOT VERIFIED.
- CSS còn 208 B; ngưỡng hai cột đã đo nhưng chưa nghiệm thu cuối. Không dùng CI của PR #57 thay browser QA.

## Dọn dẹp
- `viewchange.detail.topic` vẫn là hợp đồng cần giữ: `navigation.js` phát topic khi mở chi tiết, và `sidebar.js` đọc nó từ R6c để quản lý trạng thái Sidebar. Không gỡ `topic`/`topicId` khi còn được dùng và test bảo vệ.
- Dữ liệu `algovision:progress` đã ghi vào `localStorage` của người dùng trước khi gỡ tiến độ vẫn nằm trong trình duyệt của họ (khoảng dưới 2 kB, không ai đọc). Không có mã xóa; nếu muốn dọn thì thêm
  một lần `removeItem` lúc khởi động và sửa `tests/meta/no-web-storage.test.js` cùng PR (hiện canh gác cả src không được nhắc `localStorage`).
- Đổi tên thuộc tính nội bộ `dequeues`/`dequeuesLabel` trong `src/graph.js` cho khớp `#graph-traversal-count` (không đổi hành vi).
- Khoảng trắng cuối dòng và newline cuối file chưa khớp `.editorconfig`: thiếu newline cuối ở `src/linked-list.js`,
  `src/structures/linkedList.js`, `tests/linked-list.test.js`; khoảng trắng cuối dòng ở `src/array.js:14`, `src/sorting.js:34`,
  `tests/navigation.test.js:88`, `public/templates/app.html:78`. Dọn trong một commit riêng để editor không sinh diff lẫn.
- Gom khoảng 80 hex gần giống nhưng khác giá trị (ước lượng lịch sử sau Phase 1; cần đo lại trước khi dùng làm baseline) theo từng thành phần ở các PR sau, vì gộp sẽ đổi vài đơn vị màu. R6c đổi một chỗ `#22c55e` (dấu ✓ Graph) sang `--av-text`; test token hiện khóa 12 lần xuất hiện của `#22c55e`. Không gộp màu trạng thái chỉ để giảm số lượng hex.
- Chuẩn hóa 17 giá trị `border-radius`, 23 cỡ chữ và 31 giá trị spacing theo token đã định nghĩa (`--radius-*`, `--fs-*`, `--space-*`); mới chỉ các luật của sidebar (Phase 2) dùng token cỡ chữ/spacing/bo góc, phần còn lại của trang chưa áp (test canh gác không cho lan ra).
- Còn 22 chỗ dùng `var(--text-secondary|--border-color|--card-background, <giá trị dự phòng>)` (`style.css`): ba alias luôn được định nghĩa trong `:root` nên giá trị dự phòng không bao giờ dùng tới;
  bỏ được bằng cách như PR `chore/bundle-headroom` (so computed style ở 360px và 1280px). Cùng loại: `.array-panel` và `.array-operation-card` còn `background`/màu viền bị luật `.array-panel, .array-operation-card` ở cuối khối Array ghi đè.

## Tối ưu bộ test (C3, sau C2; không làm trong chuỗi UI v2)
- (a) Helper dựng DOM happy-dom từ `public/templates/app.html` được gọi cho MỖI test ở nhiều file (ví dụ `withFilter` trong `tests/library-filter.test.js`, `withTabs`, `withLibrary`, `withNavigation`): đo chi phí dựng mỗi lần và cân nhắc dựng một lần mỗi file khi test chỉ đọc (test có thao tác sửa DOM vẫn cần DOM mới).
- (b) Ít nhất 5 file test cùng phân tích `src/style.css` riêng (`library-css`, `library-filter-css`, `sidebar-css`, `design-tokens`, `av-tokens`; thêm `dashboard-*`): đo chi phí phân tích rồi quyết có chung một helper phân tích (tính một lần mỗi tiến trình) hay không.
- (c) Mỗi PR Redesign thêm khoảng 38–45 test nên thời gian chạy bộ test tăng dần (25–31 s ở 1527 test; có lần đo 38,7 s khi máy bận): theo dõi bằng skill `test-profile` trước và sau khi làm (a), (b).
- (d) Test tham số hóa theo thẻ (`tests/library-complexity-bar.test.js`, `tests/library-difficulty.test.js`) có thể đang dựng DOM cho MỖI thẻ: đo rồi dựng một lần mỗi file khi test chỉ đọc.
- (e) Các test đếm TUYỆT ĐỐI số chỗ dùng token trong `tests/design-tokens.test.js` (ví dụ `--font-mono` dùng đúng N chỗ) phải sửa ở mọi PR có CSS mới (R4: 8 -> 9, R5c: 9 -> 10). ĐỀ XUẤT: đổi sang khẳng định theo ý nghĩa (ví dụ "mọi font mã đều qua `var(--font-mono)`, không khai báo font mã cứng"). CẦN NGƯỜI DÙNG DUYỆT trước khi đổi; làm sau R7.
- (f) `tests/simulation-controller-seek.test.js` kiểm controller thuần, không cần DOM nên nhanh: là khuôn đáng giữ cho test logic. `tests/controller-seek-render-purity.test.js` dựng ứng dụng đầy đủ (DOM cho 5 module) nên cần đo chi phí (`test-profile`) trước khi quyết giữ nguyên hay gộp dựng DOM.
- (h) Có >= 6 file test phân tích `src/style.css` riêng (thêm `step-tools-css`): đo rồi dùng chung một helper đã phân tích sẵn (một lần mỗi tiến trình, không mỗi file).
- (i) `step-tools-wiring`, `step-tools`, `controller-seek-jump` dựng nhiều lần ứng dụng/module: mở rộng `tests/helpers/visualizer-modules.js` để dựng DOM một lần mỗi file khi test chỉ đọc.
- (j) Các test lặp theo "6 màn hình" (`VISUALIZER_MODULES`) nên tham số hóa một chỗ thay vì vòng lặp ở từng file.
- (g) Gom danh sách phép phá từ các mô tả PR đã có (controller-seek: 16 phép của `seek` + 5 phép bộ vẽ; R5a, R5b, R5c: file cấu hình `mc*.mjs` và bảng "Phá thử" trong `pr-*.md`) thành một kho đầu vào cho bước lưới an toàn của đợt tối ưu test sau R7: mỗi phép phá phải còn bị bắt sau khi gộp hoặc đổi test.

## Công cụ
- `compareSearchAlgorithms` (`src/searching.js`) trùng lặp logic với phần chạy từng thuật toán; gom lại khi sửa module Searching (D15).
- Cải tiến skill `mutation-test`: `run-isolated.mjs` in tên test đỏ và assert đầu tiên thay vì phụ thuộc chuỗi `--expect` (đã báo
  "không thấy thông điệp" sai 7 lần trong hai PR dù đúng test đỏ; phải đọc log bằng tay để xác nhận).
- Nâng pnpm Windows lên 12.16.1, thêm `packageManager`, bỏ dòng `version` trong CI (`.github/workflows/ci.yml`).
- Kiểm giao diện bằng link preview Vercel của mỗi PR ở 360px và 1280px (thay cho lệnh Chrome headless của PR #5–#9,
  vốn không được lưu lại trong repo).
- Hạn chế đã biết của `tests/meta/no-dom-in-equal.test.js`: không quét `row(...)`, vì `row` ở `tests/graph-bfs-view.test.js:143` và
  `tests/graph-dfs-view.test.js:149` trả về mảng (thêm vào báo nhầm 6 chỗ); `row` ở `hash-table-controller.test.js:59` và
  `graph-controller.test.js:706` trả về phần tử DOM nên không được canh. Cũng không bắt biến đã gán phần tử.
- Chốt số bước ở BST Insert, Delete (2 vòng) và Min/Max mới được kiểm bằng test giới hạn (xấu nhất đúng bằng giới hạn), chưa có
  mutation nguồn riêng; PR test/hardening chỉ phá thử BFS, DFS, Binary Search và BST Search.
- PR `chore/measure-ui` riêng để lưu script đo CDP (Chrome headless và `WebSocket` tích hợp của Node, không dependency): tràn ngang 15 màn hình ở 360/1280, bảng DFS (R10), bảng băm (R12), `CSS.getPlatformFontsForNode`,
  byte font, layout-shift, lỗi console. Phase 1 giữ script ngoài repo; số đo trước/sau nằm ở mô tả PR.
- Hash tên file JS của bundle Vite đổi mỗi khi CSS đổi dù JS không đổi byte nào (đo 2026-11-06: `index-DdswGc2A.js` → `BDM0k7yO` → `BbRAiLa6` → `BgwmUazq`, luôn 145.265 B); các lần build lặp trên cùng một commit cho cùng tên file.
  Ghi nhận là hành vi của công cụ build (nghi hash tính cả đồ thị phụ thuộc CSS), không làm gì thêm. Để biết JS có đổi hay không thì so byte và `git diff --name-only`, đừng so tên file.

## UI v3 — Backlog sau C5

Chỉ theo dõi pending tasks; scope/deliverables/exit gates tại [roadmap UI3](roadmap.md#ui-v3--modern-academic-workspace), không tạo roadmap phụ. UI3 vẫn PLANNED/NOT STARTED sau C5; UI/UX Pro Max bị REJECT cho kế hoạch tương lai, không uninstall hoặc xóa lịch sử.

- Chờ approval UI3-0: audit Hallmark trước và A/B cách ly với Impeccable trên cùng Hash Table BASE/brief/dữ liệu/viewport; rubric, ≥85/100 và hard gates tại [roadmap UI3](roadmap.md#ui-v3--modern-academic-workspace). Pin revision/version, review license/NOTICE và execution chain trước trial.
- Chờ owner nghiệm thu AlgoVision tokens/identity, wireframes/motion contract và scope/allowlist từng màn hình; chọn full/restyle/polish với mức can thiệp thấp nhất. Hallmark triển khai nếu trial PASS, Impeccable review độc lập, một writer; giữ native-first, reduced motion, DOM/controller/algorithm state và budget.
- Compatibility, network/secrets/writes/cache và Hallmark theme/scaffold/capture/Together AI, Impeccable launcher/download/hooks/live chưa được nghiệm thu. Không install/execute từ tool routing hoặc bypass sandbox/approval; cần permission riêng.
- Chờ evidence và approval cho delta optimization/QA sau redesign; reuse C2/C3/C4, không chạy audit trùng hoặc tự cleanup. [Tools](roadmap.md#phân-tuyến-công-cụ-ứng-viên), [GH](roadmap.md#gh--hồ-sơ-công-bố-sau-ui-ổn-định), [FC](roadmap.md#fc--kiểm-kê-và-cleanup-môi-trường) chỉ triển khai sau gate/approval riêng.

<details>
<summary>Snapshot backlog UI3 D1 — lịch sử, không phải roadmap hiện hành</summary>

**PLANNED / NOT STARTED — DEFERRED UNTIL C5 CLOSED.** Theo [roadmap UI3-0…10](roadmap.md#ui-v3--modern-academic-workspace); không thay chuỗi dependency v1.0.0 hoặc gate hiện hành.

- UI3-0: kiểm tra UI/UX Pro Max, provenance, license, Codex/Windows; audit giao diện theo baseline thực tế.
- UI3-1: wireframes Desktop/Tablet/Mobile, tokens, typography, controls và semantic states.
- UI3-2–7: redesign từng nhóm màn hình theo scope/exit gate roadmap; giữ hợp đồng DOM/controller, thuật toán và nội dung học thuật.
- UI3-8: responsive, WCAG 2.2 AA, keyboard, focus, screen reader, zoom 200%, browser/thiết bị thật.
- UI3-9: rà CSS/JS/test/docs/assets dư phát sinh từ redesign; chỉ cleanup khi có evidence và approval riêng.
- UI3-10: full QA, bundle, hiệu năng, CI và production smoke.

Công cụ ứng viên và nơi xử lý được tập trung tại [phân tuyến tools](roadmap.md#phân-tuyến-công-cụ-ứng-viên): source C2, test C3, QA C4, tài liệu GH, thiết kế/phần dư UI3. Ưu tiên audit cách ly và tái sử dụng công cụ hiện hữu; không tích hợp trùng hoặc mặc định cài toàn bộ. UI/UX Pro Max chỉ design/review, không production dependency.

Không mở UI v3, cài skill/dependency, sửa source hoặc thay scope/gate khi chưa có plan và owner approval riêng. Trong EDU-2–4 chỉ research read-only nếu được duyệt riêng. Giữ ngân sách JS/CSS, bất biến thuật toán, khả năng bắt lỗi và chính sách không theo dõi tiến độ học tập cá nhân; phiên bản release do owner quyết định.

</details>

</details>

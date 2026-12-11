# Kiểm thử AlgoVision

Test runner hiện hành: Node.js `node:test` + `happy-dom` cho DOM. Không thêm framework/dependency, không đổi `package.json`/lockfile hoặc workflow. **Full regression luôn chạy `pnpm test`; không thay bằng smoke test.**

## Bản đồ test theo trách nhiệm

| Nhóm | Tìm theo tên/đường dẫn |
| --- | --- |
| Lõi, oracle, bất biến, step limit | `array`, `stack`, `queue`, `linked-list`, `sorting`, `searching`, `bst-*`, `hash-table-*`, `graph-*`, `*-invariants`, `*-step-limit` |
| Điều phối và lifecycle | `*-controller`, `simulation-*`, `controller-seek-*`, `step-tools-*`, `visualizer-registry` |
| UI và navigation | `dashboard-*`, `library-*`, `sidebar-*`, `navigation*`, `theme*`, `a11y-*`, `*-css`, `v2-*`, `ui4-*`, `ui5-*` |
| Bài học R2 | `r2-*.test.js` — catalogue, trace, scene, shell, preservation, a11y, CSS |
| Security và quy tắc | `meta/*.test.js` — giữ nguyên mọi guard |
| Tài nguyên dùng chung | `helpers/`, `fixtures/` — không phải test độc lập |

Các nhóm là chỉ mục; không phải tập loại trừ nhau. Tên test lịch sử giữ nguyên để so identity và provenance.

## Lệnh phát triển

```powershell
pnpm test
pnpm build
node .agents/skills/check/scripts/check-encoding.mjs --all
```

Chạy nhanh một nhóm cụ thể trong môi trường đã được phép cài dependency:

```powershell
node --test --test-timeout=30000 tests/r2-catalog.test.js tests/r2-linear-traces.test.js tests/r2-lesson-traces.test.js tests/r2-lesson-controller.test.js tests/r2-scene.test.js tests/r2-preservation.test.js tests/r2-design-css.test.js
```

Đây là subset không cần happy-dom, **không** bao gồm `r2-shell` và `r2-a11y`; không thay toàn bộ regression.

## Oracle hình học R2

`r2-scene.test.js` đối chiếu các primitive được chọn từ HTML tham chiếu đã pin; fixture chỉ chứa dữ liệu kiểm thử, không phải SVG runtime. 17 chủ đề có test hình học và nhãn, 15 chip có test chữ/vị trí; chưa kiểm chiều rộng chip bằng font thực tế. 5 mutation độc lập trên bản sao đều bị phát hiện. Test skip link mới trong `r2-shell.test.js` yêu cầu happy-dom. Không dùng kết quả tĩnh để thay screenshot, DOM/browser QA hay full regression.

## Tối ưu dựa trên đo lường

Dùng [test-profile](../.agents/skills/test-profile/SKILL.md) với cùng OS, Node, heap, timeout, input, xen kẽ trước/sau; JSON kết quả lưu ngoài repo. Bản triển khai cục bộ đã áp dụng cache riêng cho CSS declaration lookup (key là nội dung CSS đầy đủ), giữ parser public độc lập và giá trị trả về mới mỗi lần. Test mới bắt cache stale, duplicate declarations, và mutation của output. BFS/DFS trong một test oracle sử dụng cùng snapshot cuối cho nhiều assert; test độc lập vẫn sinh trace riêng.

Không giảm số lượng test, không gộp các oracle độc lập, không bỏ assertion, không giảm input boundary hoặc step limit. Fake scheduler và cleanup `happyDOM.close()` giữ theo [quy tắc test](../.agents/rules/tests.md). Full suite, bộ nhớ và thời gian tổng thể chỉ nghiệm thu sau khi đủ dependency.

Xem [QA guide](../qa/README.md), [baseline](../docs/development-baseline.md) và [evidence index](../docs/qa/README.md).

## R2 Asset Budget Recovery

Thêm oracle SHA-256 cho đầy đủ 240 step/scene của candidate Windows đã pin; giữ test cấu trúc, line mapping, hình học và boundary độc lập. 192/192 subset (61 R2 non-DOM + 131 token), 620/620 meta; local full attempt 1651 PASS / 86 lỗi môi trường happy-dom; không thay bằng 2646/2646 historical Windows PASS của SHA cũ. Không nới test khi thử gộp CSS; hoàn nguyên thay đổi không đạt test.

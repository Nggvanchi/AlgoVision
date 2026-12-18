# Kiểm thử AlgoVision

`pnpm test` chạy toàn bộ bộ test với Node.js Test Runner và happy-dom. `pnpm build` tạo dist để kiểm asset. Tests trình duyệt thật, cold Dashboard và release cần bằng chứng riêng.

## Tìm bộ test theo chức năng

| Phạm vi | Bộ test |
| --- | --- |
| Sorting và Searching | `sorting-model`, `sorting-advanced`, `sorting-controller`, `search-model`, `searching-controller` và workspace tests |
| Cấu trúc tuyến tính và cây | `array-models`, `linear-models`, `bst-model`, `bst-*-traces` và `ordered-structures` |
| Graph và Hash | Model, traces, cost, view và controller theo prefix `graph-` hoặc `hash-` |
| Dashboard, Library, Sidebar, navigation | Suites theo tên UI. Ma trận route giữ danh sách đích và oracle sự kiện. |
| Nội dung học và motion | `learning-tools-*`, `learning-knowledge`, `motion-*`, `playback-*` |
| Bài học chuẩn R2 | `r2-lesson-model`, `r2-lesson-contract`, `r2-scene`, `r2-shell` |
| Guard và asset | `meta/*.test.js`, `asset-budgets.test.js` |

## Chạy có mục tiêu

```sh
node --test --test-timeout=30000 tests/sorting-advanced.test.js tests/search-model.test.js
pnpm test --experimental-test-coverage --test-coverage-include='src/**/*.js'
```

Oracle snapshot và scene R2 giữ toàn bộ 17 bài, 240 bước và các trường hình học đã pin. Giữ oracle tham chiếu, cận số bước và các ca âm khi dọn test. Tra mapping CL-02 để tìm tệp và danh tính cũ. Dùng scheduler giả cho timer, dọn `happyDOM.close()` và phân biệt coverage model/DOM với browser acceptance.

[Quy tắc test](../.agents/rules/tests.md) · [Đo cùng điều kiện](../.agents/skills/test-profile/SKILL.md) · [QA guide](../qa/README.md) · [Baseline](../docs/development-baseline.md)

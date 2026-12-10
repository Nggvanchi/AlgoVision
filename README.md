# AlgoVision Lab

**Học cấu trúc dữ liệu và giải thuật bằng trực quan hóa tương tác.**

[![CI](https://github.com/Nggvanchi/AlgoVision/actions/workflows/ci.yml/badge.svg)](https://github.com/Nggvanchi/AlgoVision/actions/workflows/ci.yml) · [MIT License](LICENSE)

[Trải nghiệm AlgoVision Lab](https://algo-vision-gamma.vercel.app) · [Tính năng](#tính-năng) · [Chạy dự án](#chạy-dự-án) · [Kiến trúc](#kiến-trúc)

> **R2 (bản migration cục bộ, chưa phát hành):** 17 bài mẫu với hai tab Thực thi / Kiến thức; mã giả tiếng Anh, diễn giải tiếng Việt. Chế độ thao tác tùy chỉnh vẫn dùng controller hiện hành, có token R2 dùng chung và nút quay lại ví dụ mẫu. Font source đã tích hợp; build, font runtime, DOM/browser và 34 màn hình còn chờ nghiệm thu; xem [checkpoint](docs/roadmap.md#r2--migration-giao-diện-owner-approved). Xem [hợp đồng R2](docs/design/r2-contract.md) và [roadmap](docs/roadmap.md). Các ảnh và liên kết production bên dưới thuộc phiên bản trước R2.

AlgoVision Lab giúp sinh viên quan sát cách thuật toán hoạt động, từ từng bước thực thi và mã giả đến số đo thực tế và độ phức tạp Big-O. Website không yêu cầu tài khoản học tập và không theo dõi tiến độ cá nhân.

![Dashboard AlgoVision](docs/images/dashboard.webp)

## Tính năng

| Nhóm | Nội dung |
| --- | --- |
| Sắp xếp | Bubble Sort, Selection Sort, Insertion Sort |
| Tìm kiếm | Linear Search, Binary Search |
| Cấu trúc tuyến tính | Array, Static Array, Dynamic Array, Matrix, Stack, Queue, Singly Linked List |
| Cấu trúc nâng cao | Binary Search Tree, Hash Table (separate chaining, linear probing), Graph (BFS, DFS) |

- PlaybackBar với một nút Phát/Tạm dừng, tiến/lùi, thanh trượt bước và tốc độ trên các visualizer có trace.
- Canvas và giải thích bước đi cùng mã giả, biến, số đo thực tế và Big-O cho Sorting, Searching, BST, Hash Table và Graph.
- Light/Dark/System và bố cục desktop co theo vùng chứa. Ở viewport hẹp, khuyến nghị dùng cửa sổ rộng hơn có thể bỏ qua ngay; điều hướng và mô phỏng vẫn dùng được khi resize hoặc zoom. Mở thẳng một chủ đề bằng hash, ví dụ `/#/algorithms/bubble-sort`. Dashboard gợi ý lộ trình từ Static Array đến tìm kiếm nhị phân.

![Bubble Sort và Learning Panel](docs/images/visualizer.webp)

*Ảnh thực tế do owner cung cấp từ deployment MC3; ảnh Dashboard có phần mô phỏng được ghi rõ “Minh họa”.*

## Công nghệ

HTML, CSS, JavaScript (ES Modules) · Vite · pnpm · Node.js Test Runner · happy-dom. Không sử dụng framework giao diện.

## Chạy dự án

Môi trường phát triển dùng Windows và PowerShell, với Node.js `^20.19.0 || >=22.12.0` và pnpm. Dành cho người muốn tự thiết lập môi trường phát triển được phép.

```powershell
git clone https://github.com/Nggvanchi/AlgoVision.git
cd AlgoVision
pnpm install --frozen-lockfile
pnpm dev
```

Mở địa chỉ Vite hiển thị. Dùng `pnpm build` để tạo bản build và `pnpm preview` để xem bản build.

## Kiểm thử và chất lượng

CI chạy job `test (windows-latest)`.

```powershell
pnpm test
pnpm build
```

Xem [hướng dẫn test](tests/README.md), [QA](qa/README.md) và [baseline theo SHA](docs/development-baseline.md).


Test kiểm tra kết quả, bất biến thuật toán, mã giả và số đo, điều hướng và trạng thái giao diện. CI không thay thế kiểm thử trình duyệt hoặc nghiệm thu phát hành. C4 gốc vẫn BLOCKED; zoom 200% và screen reader chuyên sâu chưa xác minh.

## Kiến trúc

Runtime tải template, khởi tạo controller hiện hành và kết nối lớp bài học `src/lessons/` (đường dẫn đã được owner duyệt cho migration cục bộ). Xem [kiến trúc và luồng dữ liệu](docs/architecture.md).

## Tài liệu

**[Mục lục tài liệu](docs/README.md)** — nơi tra cứu thống nhất kiến trúc, thiết kế, QA, học thuật và release.

- [Kiến trúc chi tiết](docs/architecture.md) · [Hợp đồng giao diện hiện hành](docs/design/current.md)
- [Roadmap](docs/roadmap.md) · [Backlog](docs/backlog.md) · [Baseline và evidence](docs/development-baseline.md)
- [Phạm vi phát hành gốc](docs/release/v1.0.0-scope.md) · [Mapping kiến thức](docs/education/knowledge-mapping.md)
- [Hướng dẫn đóng góp và Codex](AGENTS.md) · [Quy tắc Git và Windows](.agents/rules/cross-platform.md)

<details>
<summary>Checkpoint M0 và an toàn workspace (dành cho maintainer)</summary>

Giữ quy trình Plan → Approve → Implement → Verify. Không tự cài dependency hoặc sửa cấu hình khi môi trường bị chặn. Trong phiên Codex, dùng `resume-check` theo hướng dẫn dự án. Git policy parser chỉ phân loại argv, không thực thi lệnh; `no-rule` và exit 0 không phải ALLOW. M0 guard chỉ áp dụng checkpoint đã pin, không phải runtime enforcement hoặc guard dùng chung. Local config BLOCKED; LIMITED ACCEPTANCE NOT GRANTED. Không đổi trust hoặc rebaseline. **STRICT Runtime Enforcement: NOT VERIFIED — owner accepted.**

Xem [README lịch sử tại baseline MC3](https://github.com/Nggvanchi/AlgoVision/blob/b0fd85892469f328f376de6d7452a97c840ef3ad/README.md#git-policy-và-checkpoint-m0) để tra cứu nguyên văn parser, guard, command và checkpoint đã pin. Các quy tắc trong AGENTS.md và security gates tiếp tục áp dụng.

</details>

<details>
<summary>Số đo lịch sử tại MC3</summary>

[CI main MC3](https://github.com/Nggvanchi/AlgoVision/actions/runs/46571627730) tại commit `b0fd85892469f328f376de6d7452a97c840ef3ad`: 2.466/2.466 tests trên mỗi OS Ubuntu và Windows, build và encoding PASS. Bundle raw JS 153.673 B / CSS 58.051 B (trần 154.000 / 58.500 B). Academic acceptance 40/40 thao tác trong phạm vi đã duyệt.

</details>

## Giấy phép

[MIT](LICENSE).

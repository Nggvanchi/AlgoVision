# <img src="public/favicon.svg" alt="" width="32" height="32"> AlgoVision Lab

AlgoVision Lab giúp học cấu trúc dữ liệu và giải thuật bằng mô phỏng theo bước, mã giả đồng bộ và số đo thực từ thuật toán. [Mở phiên bản công khai](https://algo-vision-gamma.vercel.app) · [Tài liệu](docs/README.md)

## Tính năng

- 42 chủ đề gồm cấu trúc tuyến tính, cây, heap, bảng băm, sắp xếp, tìm kiếm và đồ thị có hoặc không có trọng số.
- Bài mẫu, bộ dữ liệu tùy chỉnh và các tình huống biên. Playback hỗ trợ tiến, lùi, tua, chỉnh tốc độ và đặt lại.
- So sánh thuật toán, kiểm tra trạng thái thực thi, đồ thị độ phức tạp, bài luyện tập, trực quan hóa đệ quy và giải thích theo bước.
- Lộ trình và liên kết kiến thức. Mã tham khảo C, C++, Java và Python được nạp khi mở bài.
- Light/Dark/System, điều hướng bàn phím và tùy chọn giảm chuyển động. Bài học có đường dẫn riêng, ví dụ `/#/algorithms/heap-sort`.

Phiên bản công khai và candidate cục bộ có provenance riêng. Trạng thái QA theo từng mốc ở [roadmap](docs/roadmap.md) và [hồ sơ xác minh](docs/development-baseline.md). Ứng dụng không yêu cầu tài khoản học tập hoặc lưu tiến độ cá nhân.

## Công nghệ

HTML, CSS và ES Modules. Vite đóng gói, pnpm quản lý dependency, Node.js Test Runner và happy-dom chạy kiểm thử cục bộ.

## Kiến trúc

Generator tạo snapshot bất biến. Controller điều phối chỉ số và lịch phát. View đọc snapshot để cập nhật SVG/DOM, mã giả và nội dung học. Catalog dùng chung kết nối bài học với thư viện, tìm kiếm và hash route. [Kiến trúc chi tiết](docs/architecture.md)

| Đường dẫn | Trách nhiệm |
| --- | --- |
| `src/structures/`, `src/algorithms/` | Mô hình và bộ sinh bước thuần |
| `src/lessons/`, `src/learning/` | Workspace R2/AV2, adapter, bộ dựng cảnh và công cụ học |
| `public/templates/`, `public/learning/reference/` | Template và mã tham khảo same-origin |
| `tests/`, `qa/`, `scripts/` | Test, công cụ QA và ngân sách asset |
| `docs/` | Hợp đồng, roadmap, provenance và bằng chứng |

## Chạy dự án

Node.js `^20.19.0 || >=22.12.0` và pnpm.

```sh
git clone https://github.com/Nggvanchi/AlgoVision.git
cd AlgoVision
pnpm install --frozen-lockfile
pnpm dev
```

Dùng `pnpm build` để tạo `dist/` và `pnpm preview` để xem bản build.

## Kiểm thử và chất lượng

```sh
pnpm test
pnpm build
node .agents/skills/check/scripts/check-encoding.mjs --all
node scripts/check-asset-budgets.mjs --inventory-only
```

CI Windows chạy thêm kiểm tải lạnh route Tổng quan với Microsoft Edge. [Bộ test theo chức năng](tests/README.md) · [Browser QA](qa/README.md) · [Cổng chất lượng và phát hành](docs/roadmap.md#8-phase-7--final-qa--integration) · [Hướng dẫn đóng góp](AGENTS.md)

## Giấy phép

Mã dự án và ví dụ do AlgoVision Lab viết dùng [MIT](LICENSE). [Nguồn học thuật và mapping](docs/education/knowledge-mapping.md), [phạm vi quyền sử dụng](docs/education/uit-sources.md), [OFL của font](public/fonts/) và [Phosphor MIT](public/licenses/Phosphor-MIT.txt) ghi nhận nguồn và giấy phép riêng.

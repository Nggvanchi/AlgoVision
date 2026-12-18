<p align="center">
  <img src="public/favicon.svg" alt="Logo AlgoVision Lab" width="80" />
</p>

<h1 align="center">AlgoVision Lab</h1>

<p align="center"><strong>Hiểu thuật toán. Từng bước một.</strong></p>
<p align="center">Nền tảng học cấu trúc dữ liệu và giải thuật trực quan, tương tác bằng tiếng Việt.</p>

<p align="center">
  <a href="https://algo-vision-gamma.vercel.app"><strong>Trải nghiệm website</strong></a> ·
  <a href="#chạy-trên-máy-cá-nhân">Chạy cục bộ</a> ·
  <a href="docs/README.md">Tài liệu kỹ thuật</a>
</p>

## Tổng quan

AlgoVision Lab là dự án học tập cá nhân hướng đến sinh viên đang học cấu trúc dữ liệu và giải thuật. Mỗi thao tác được mô phỏng thành các bước, đồng bộ hình ảnh, mã giả, giải thích và trạng thái dữ liệu để người học hiểu cách thuật toán hoạt động.

| 42 chủ đề | 4 ngôn ngữ tham khảo | 3 chế độ giao diện |
| :---: | :---: | :---: |
| Cấu trúc dữ liệu và giải thuật | C, C++, Java, Python | Sáng, Tối, Theo hệ thống |

## Tính năng

| Nhóm | Nội dung |
| --- | --- |
| Cấu trúc dữ liệu | Mảng, ma trận, stack, queue, danh sách liên kết, cây, heap, bảng băm và đồ thị |
| Giải thuật | Sắp xếp, tìm kiếm và duyệt/xử lý đồ thị |
| Mô phỏng tương tác | Dữ liệu mẫu hoặc tùy chỉnh, phát/tạm dừng, tiến/lùi, tua, chỉnh tốc độ, đặt lại |
| Học kiến thức | Mã giả theo từng bước, Big-O, diễn giải trạng thái và mã tham khảo |
| Công cụ học tập | So sánh thuật toán, đồ thị độ phức tạp, trực quan hóa đệ quy, bài tập và tình huống biên |
| Trải nghiệm | Soft Violet, tìm kiếm chủ đề, điều hướng nhóm, responsive, keyboard navigation, reduced motion |

Ứng dụng không yêu cầu tài khoản. Mỗi bài học có đường dẫn riêng, ví dụ [Heap Sort](https://algo-vision-gamma.vercel.app/#/algorithms/heap-sort).

## Công nghệ

| Thành phần | Công nghệ |
| --- | --- |
| Frontend | HTML, CSS, JavaScript (ES Modules) |
| Trực quan hóa | SVG, DOM và snapshot thuật toán |
| Build | Vite |
| Quản lý dependency | pnpm |
| Test | Node.js Test Runner, happy-dom |
| Hosting | Vercel |

## Chạy trên máy cá nhân

Yêu cầu Node.js `^20.19.0 || >=22.12.0` và pnpm.

```bash
git clone https://github.com/Nggvanchi/AlgoVision.git
cd AlgoVision
pnpm install --frozen-lockfile
pnpm dev
```

Mở địa chỉ localhost được Vite hiển thị.

| Lệnh | Chức năng |
| --- | --- |
| `pnpm dev` | Chạy môi trường phát triển |
| `pnpm build` | Tạo bản build trong `dist/` |
| `pnpm preview` | Xem bản build cục bộ |
| `pnpm test` | Chạy bộ kiểm thử |

## Kiến trúc

Bộ sinh bước tạo snapshot bất biến, controller điều phối playback, view cập nhật mô phỏng và mã giả. Catalog dùng chung kết nối bài học, thư viện, tìm kiếm và điều hướng.

```text
src/
├── structures/        # Cấu trúc dữ liệu
├── algorithms/        # Thuật toán
├── lessons/           # Workspace và renderer mô phỏng
└── learning/          # Nội dung và công cụ học tập
public/
├── templates/         # Template giao diện
├── learning/          # Mã tham khảo
├── fonts/             # Font tự host
└── licenses/          # Giấy phép tài nguyên
tests/                 # Kiểm thử chức năng
qa/                    # Công cụ và hồ sơ QA
scripts/               # Công cụ kiểm tra build
docs/                  # Kiến trúc, nguồn học thuật và tài liệu
```

## Chất lượng và trạng thái nghiệm thu

Bản Soft Violet được owner nghiệm thu. Hồ sơ candidate [`532fd1f`](https://github.com/Nggvanchi/AlgoVision/commit/532fd1fc7875686a0ad2b7df75fca6912201ef09) ghi nhận:

| Kiểm tra | Kết quả theo hồ sơ candidate |
| --- | --- |
| Regression | 2.752/2.752 PASS |
| Security/meta | 620/620 PASS |
| 42 bài học ở Sáng/Tối | 84/84 PASS |
| Standalone dist | 63/63 SHA-256 |
| LAB-2 | LOCAL PASS theo phạm vi |

Owner chấp thuận điều chỉnh điều kiện phát hành để không yêu cầu C4 Windows Qualification cho phiên bản này. C4 chưa đạt qualification; các verdict FAIL và NOT VERIFIED lịch sử vẫn được giữ trong hồ sơ.

```bash
pnpm test
pnpm build
node .agents/skills/check/scripts/check-encoding.mjs --all
node scripts/check-asset-budgets.mjs --inventory-only
```

## Tài liệu

- [Kiến trúc](docs/architecture.md)
- [Thiết kế giao diện](docs/design/current.md)
- [Nguồn học thuật](docs/education/uit-sources.md)
- [Hướng dẫn kiểm thử](tests/README.md)
- [Hồ sơ QA](qa/README.md)

## Giấy phép và ghi nhận

Mã dự án và các ví dụ do AlgoVision Lab viết được cấp phép theo [MIT](LICENSE). Nội dung được tự triển khai có tham khảo tài liệu UIT và các nguồn được ghi trong hồ sơ học thuật. Logo AV Node được tạo riêng cho dự án với sự hỗ trợ của ChatGPT và Codex.

Font và icon có giấy phép riêng được ghi trong [hồ sơ tài nguyên](docs/design/ui4-r2-assets.md) và các notice đi kèm bản build.

---

Phát triển bởi [Nggvanchi](https://github.com/Nggvanchi).

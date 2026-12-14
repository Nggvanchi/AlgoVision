# Hướng dẫn đóng góp cho AlgoVision Lab

Trả lời tiếng Việt. Viết code và mã giả bằng tiếng Anh. Đọc [roadmap](docs/roadmap.md), [kiến trúc](docs/architecture.md), [thiết kế hiện hành](docs/design/current.md) và [việc còn mở](docs/backlog.md) trước khi sửa.

## Hợp đồng sản phẩm

- Mô phỏng phải theo snapshot thật. Giữ ID ổn định, dữ liệu bất biến, cận số bước, counters chính xác và Big-O đúng với implementation. Tuân theo [quy tắc thuật toán](.agents/rules/algorithms.md).
- Giữ nội dung học thuật, route, keyboard, focus, contrast và reduced motion. Không thêm tài khoản, theo dõi cá nhân hoặc dữ liệu học tập giả.
- Giữ HTML, CSS và ES Modules. Dùng chung helper, controller và fixture khi giữ semantics.
- Giữ sức mạnh assertions và mọi security gate. Tổ chức test theo chức năng. Khi gộp hoặc xóa test theo phê duyệt, lập mapping, giữ oracle độc lập và kiểm mutation hoặc negative control. Tuân theo [quy tắc test](.agents/rules/tests.md).

## Workspace và Git

- Theo Plan → Approve → Implement → Verify. Kiểm repo, branch, HEAD và working tree trước khi sửa. Dùng exact tree hoặc patch nếu owner chỉ định. Bảo toàn thay đổi ngoài phạm vi.
- Không commit trực tiếp lên `main`. Không push, merge, force-push, reset hard, clean, stash, restore hoặc bỏ hooks. Quy tắc áp dụng cả khi dùng tùy chọn Git toàn cục hay shell con.
- Chỉ stage path cụ thể. Chỉ commit khi được yêu cầu riêng. Dùng Conventional Commit tiếng Việt và file message UTF-8 không BOM cho `git commit -F`. Không thêm attribution AI.
- [Git policy và workspace guard](.agents/scripts/) hỗ trợ kiểm tra an toàn. Parser phân loại argv. M0 guard áp dụng checkpoint đã pin. Runtime enforcement và quyền branch protection được xác minh riêng.
- Dùng UTF-8 không BOM, LF. [Windows, PowerShell và dependency](.agents/rules/cross-platform.md).

## Hoàn tất

Dùng [workflow module](.agents/skills/module-workflow/SKILL.md) và [skill check](.agents/skills/check/SKILL.md). Chạy các gate liên quan, đọc kết quả thật và bàn giao tree, diff, test, budget, bằng chứng và phần chưa xác minh. Dùng [mẫu PR](.github/pull_request_template.md) khi cần soạn nội dung review.

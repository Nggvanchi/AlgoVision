---
name: module-workflow
description: Triển khai module AlgoVision trong phạm vi được duyệt, xác minh và bàn giao để review.
---

# Workflow module

1. Đọc [AGENTS.md](../../../AGENTS.md), [roadmap](../../../docs/roadmap.md), đúng hợp đồng module và kiểm workspace bằng [resume-check](../resume-check/SKILL.md). Xác nhận BASE, diff hiện có và phạm vi owner duyệt trước khi sửa.
2. Đặt tiêu chí acceptance và negative controls. Dùng lại model, renderer, test fixtures và controller khi hành vi tương đương. Đo trước/sau khi mục tiêu là hiệu năng hoặc bộ test.
3. Chạy [mutation-test](../mutation-test/SKILL.md) khi đổi oracle hoặc hợp nhất test; chạy [check](../check/SKILL.md) cho encoding, diff, regression và build. Xác minh asset budget và ghi riêng các gate runtime.
4. Cập nhật tài liệu hiện hành tương ứng. Bàn giao exact diff, tree, số đo, phạm vi xác minh và evidence. Dùng [mẫu pull request](../../../.github/pull_request_template.md) nếu cần soạn nội dung review.

Giữ thay đổi ngoài phạm vi và quyền Git theo AGENTS.md. Local technical PASS và browser acceptance có evidence riêng.

# Tài liệu AlgoVision

Điểm vào duy nhất cho tài liệu kỹ thuật. **R2 đang triển khai cục bộ; HOLD MERGE.** Bản tổ chức lại này đã được owner duyệt cho triển khai cục bộ, chưa publish hoặc nghiệm thu production. Không thay thế verdict theo SHA.

## Bắt đầu ở đâu?

| Mục đích | Tài liệu chuẩn |
| --- | --- |
| Chạy và hiểu sản phẩm | [README](../README.md) |
| Kiến trúc và luồng dữ liệu | [Architecture](architecture.md) |
| Thiết kế hiện hành và mục tiêu R2 | [Current design](design/current.md) · [R2 contract](design/r2-contract.md) |
| Kế hoạch, phụ thuộc và các gate | [Roadmap](roadmap.md) |
| Việc còn mở và residual | [Backlog](backlog.md) |
| Số liệu theo SHA, không dùng thay cho chạy test mới | [Development baseline](development-baseline.md) |
| Kiểm thử và nghiệm thu | [Test guide](../tests/README.md) · [QA guide](../qa/README.md) · [Evidence index](qa/README.md) |
| Kiến thức học thuật, OP và nguồn | [Knowledge mapping](education/knowledge-mapping.md) · [UIT sources](education/uit-sources.md) |
| Phạm vi và điều kiện release | [v1.0.0 scope](release/v1.0.0-scope.md) |
| Quy tắc thực thi | [AGENTS](../AGENTS.md) |

## Hồ sơ thiết kế

- [Quyết định thiết kế](design/decisions.md), [Spec v1](design/spec.md) và [Typography / assets](design/ui4-r2-assets.md).
- [Foundation](design/v2-foundation.md), [Dashboard / Library](design/v2-dashboard-library.md), [Adaptive layout](design/v2-adaptive-layout.md).
- [Learning panel](design/v2-learning-panel.md), [Contrast](design/v2-learning-panel-contrast.md), [Sorting / Searching](design/v2-sorting-searching.md), [Data structures](design/v2-data-structures.md).

## Hồ sơ học thuật

| Nhóm | Evidence |
| --- | --- |
| EDU-2 | [Cost and Bubble](education/edu-2-cost-and-bubble-draft.md) |
| EDU-3 | [Linear](education/edu3a-linear-source-evidence.md) · [BST](education/edu3b-bst-source-evidence.md) · [Hash](education/edu3c-hash-source-evidence.md) |
| EDU-4 | [Graph](education/edu4-graph-source-evidence.md) |
| OP-17–20 | [OP-17](education/op17-source-evidence.md) · [OP-18](education/op18-source-evidence.md) · [OP-19](education/op19-source-evidence.md) · [OP-20](education/op20-source-evidence.md) |

## Quy ước duy trì Markdown

- Một H1 nêu vai trò file. Với tài liệu mới: trạng thái/phạm vi → nội dung → kiểm chứng → giới hạn → liên kết. Tiếng Việt cho giải thích, giữ tên API/thuật toán và SHA nguyên văn.
- Roadmap là nguồn chuẩn của thứ tự/gate; backlog chỉ ghi việc còn mở; baseline chỉ lưu phép đo và provenance; design contract ghi yêu cầu. README dẫn link, không nhân bản lịch sử.
- Evidence cũ giữ nguyên đường dẫn, heading, nội dung và verdict. Không di chuyển/xóa, sửa SHA hoặc đổi kết quả lịch sử chỉ để đồng nhất định dạng. Khi cần bổ sung, ghi checkpoint mới và liên kết về bằng chứng cũ.
- `PASS`, `FAIL`, `NOT VERIFIED`, `NOT RUN`, `BLOCKED`, `HOLD MERGE` luôn đi kèm phạm vi. Không suy kết quả unit test thành browser/release acceptance.

Ảnh trong [docs/images](images/) thuộc phiên bản được ghi trong README; không coi là screenshot R2.

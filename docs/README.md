# Tài liệu AlgoVision

Điểm vào duy nhất cho tài liệu kỹ thuật. **HOLD MERGE.** Không thay thế verdict theo SHA.

## Trạng thái R2

Ngày 13/12/2026, owner xác nhận FE-10 `PASS_SCOPED`, FE-13 technical `PASS` và C4-R10 đạt CR-01–07, 10/10 evidence. Phạm vi nghiệm thu này gắn với baseline R2.

| Provenance | Nguồn |
| --- | --- |
| Baseline R2 | [`e3243bde578936925d6d8acd99bd1f31db9580fd`](https://github.com/Nggvanchi/AlgoVision/commit/e3243bde578936925d6d8acd99bd1f31db9580fd) |
| C4-R10 QA execution | [`c5f42bbdf454b145b9849515a377bee8d55b3d59`](https://github.com/Nggvanchi/AlgoVision/commit/c5f42bbdf454b145b9849515a377bee8d55b3d59) |
| C4-R10 Windows qualification | [Run 49067041426, job 150931680150](https://github.com/Nggvanchi/AlgoVision/actions/runs/49067041426/job/150931680150) |
| FE-10 và các mốc trước C4-R10 | [Mục lục tài liệu tại baseline](https://github.com/Nggvanchi/AlgoVision/blob/e3243bde578936925d6d8acd99bd1f31db9580fd/docs/README.md#trạng-thái-r2) |

AV2-A–C đạt LOCAL PASS. AV2-D–J đạt LOCAL TECHNICAL PASS. Phase 3 đạt LOCAL TECHNICAL COMPLETE. AV2-J đạt 2.845/2.845 regression. Browser QA AV2-D–J còn mở tại Phase 7. Bộ tham chiếu R2 giữ 17 chủ đề, 240 bước và 34 trang PDF. C4 gốc vẫn BLOCKED. LAB-2, P2.1, local config, security gates và điều kiện phát hành theo [roadmap](roadmap.md). Kiểm thử Windows và nghiệm thu phát hành cho các thay đổi AV2 chờ approval riêng.

## Bắt đầu ở đâu?

| Mục đích | Tài liệu chuẩn |
| --- | --- |
| Chạy và hiểu sản phẩm | [README](../README.md) |
| Kiến trúc và luồng dữ liệu | [Architecture](architecture.md) |
| Thiết kế hiện hành và mục tiêu R2 | [Current design](design/current.md) · [R2 contract](design/r2-contract.md) |
| Kế hoạch, phụ thuộc và các gate | [Roadmap](roadmap.md) · [Interaction Design & Motion System](roadmap.md#6-phase-5--interaction-design--motion-system) |
| Việc còn mở và residual | [Backlog](backlog.md) |
| Số liệu theo SHA, không dùng thay cho chạy test mới | [Development baseline](development-baseline.md) |
| Kiểm thử và nghiệm thu | [Test guide](../tests/README.md) · [QA guide](../qa/README.md) · [Evidence index](qa/README.md) |
| Kiến thức học thuật, OP và nguồn | [Knowledge mapping](education/knowledge-mapping.md) · [UIT sources](education/uit-sources.md) |
| Phạm vi và điều kiện release | [v1.0.0 scope](release/v1.0.0-scope.md) |
| Quy tắc thực thi | [AGENTS](../AGENTS.md) |

## Hồ sơ thiết kế

- [Thiết kế hiện hành](design/current.md) và [hợp đồng R2](design/r2-contract.md).
- [Quyết định thiết kế lịch sử](design/decisions.md), [typography và giấy phép](design/ui4-r2-assets.md).
- [Bộ spec v2 đã ghim](https://github.com/Nggvanchi/AlgoVision/tree/e3243bde578936925d6d8acd99bd1f31db9580fd/docs/design) dùng để đối chiếu lịch sử.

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

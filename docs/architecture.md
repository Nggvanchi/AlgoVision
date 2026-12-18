# Kiến trúc AlgoVision Lab

## R2 — lớp bài học (migration cục bộ)

Các bài mở rộng dùng chung template `lesson-shell`, danh mục extension, bộ điều khiển playback và primitive SVG. Catalog tham chiếu PDF tách riêng. AV2-B ghi nhận trạng thái danh sách bất biến với HEAD, TAIL, ID và các liên kết. Thao tác mới bắt đầu từ snapshot đang hiển thị. Hai bài dùng chung biểu mẫu, vòng lặp truy vết và bộ tạo snapshot theo biến thể. Đặt lại danh sách khôi phục dữ liệu đầu vào; đặt lại playback đưa về đầu trace.

Circular Queue và Deque dùng mảng vòng cố định và suy Rear từ Front, Size và Capacity. Priority Queue dùng cùng bộ điều khiển và renderer theo ô, với `siftUp` và `siftDown` nhận comparator cùng callback ghi trace. Bộ phân xử so số ưu tiên rồi số thứ tự vào. Các bước điều chỉnh heap hiển thị mảng trung gian riêng. Lệnh mới trong lúc xem những bước đó dùng heap hợp lệ gần nhất; lệnh mới sau bước hoàn thành dùng kết quả đã chốt.

Binary Heap tái sử dụng cơ chế sift nhận comparator; Heap Sort giới hạn Sift Down trong tiền tố nên hậu tố đã sắp xếp không bị đọc hoặc đổi chỗ. AVL sử dụng ID riêng, di chuyển nút kế nhiệm khi xóa và ghi trạng thái mất cân bằng trước phép xoay. Scene AVL dùng tree layout hiện hữu. Cả ba dùng biểu mẫu riêng và playback chung; Binary Heap và AVL dùng snapshot ổn định khi bắt đầu thao tác mới.

Trie và Red-Black Tree dùng chung biểu mẫu, lựa chọn nút và playback với các bài cây AV2. Trie sao chép đường prefix khi sửa và chia sẻ các nhánh bất biến. Red-Black Tree giữ ID qua phép xoay và transplant, dùng lại layout cây nhị phân và biểu diễn NIL đen cùng phần đen thiếu khi fix-up. Các thao tác mới chỉ lấy kết quả của snapshot đã hoàn tất; ngắt giữa trace sẽ dùng trạng thái trước thao tác.

Jump Search, Interpolation Search và Exponential Search dùng chung form nhập mảng với Sorting, primitive ô SVG với Linear Search và Binary Search, và cùng trình phát. Mảng không giảm được xác thực rồi đóng băng để mọi bước giữ đúng chỉ số gốc. Jump theo dõi khối ứng viên. Interpolation giữ giá trị hai biên và tái sử dụng chúng khi ô ước lượng trùng biên. Exponential chuyển hai biên theo chỉ số gốc cho bộ sinh tìm nhị phân lặp. Mặc định toàn mảng của Binary Search giữ trace R2.

Counting Sort, Radix Sort và Shell Sort dùng cùng Sorting Workspace và trình phát với Merge Sort và Quick Sort. ID là chỉ số gốc của phần tử, giữ nguyên qua các lần ghi. Counting Sort dùng miền đếm giới hạn và đặt từ phải sang trái. LSD Radix Sort dịch mọi khóa cùng một lượng và thu xô FIFO. Shell Sort dùng dãy gap chia đôi, giữ riêng khóa đang chèn và hiển thị ô trống giữa các lần dịch. Các bộ đếm ghi thao tác mô phỏng; bước xác thực và tìm miền đầu vào nằm ngoài các lượt được đếm.

Các bài đồ thị AV2-H dùng lại Weighted Graph Editor, mô hình đỉnh/cạnh và playback của Dijkstra, Prim, Kruskal. Kahn truy vết bậc vào và hàng đợi FIFO. Bellman-Ford phân biệt khoảng cách hữu hạn, không thể tới và ảnh hưởng của chu trình âm. Floyd-Warshall chia sẻ các hàng ma trận bất biến giữa bước; vùng mô phỏng dùng primitive ô SVG chung, liên kết ô đang chọn với hai đỉnh và đường đi hữu hạn ở bước cuối. Chọn ô là trạng thái giao diện cục bộ, được giữ khi tua và xóa khi đổi đầu vào.

Hash Table mở rộng là một chủ đề extension dùng chung playback và primitive SVG. Quadratic Probing giới hạn ở nửa chuỗi bình phương khác nhau; Double Hashing dùng sức chứa nguyên tố và bước nhảy khác 0. Chế độ Rehashing theo dõi tải dự kiến, giữ snapshot bảng cũ trong khi chuyển khóa sống và tách bộ đếm quét bảng cũ khỏi số lượt dò. Chi phí thuật toán được trình bày riêng: generator sao chép bảng đầu vào và lưu mảng ô cùng chuỗi dò ở mỗi snapshot, nên tổng chi phí playback phụ thuộc số bước. Reference Chaining R2 và custom Chaining/Linear Probing giữ nguyên.

`src/lessons/` chứa danh mục, adapter trace, lesson controller, shell và renderer SVG theo snapshot. `src/algorithms/r2-linear-traces.js` bổ sung bảy ví dụ tuyến tính; mười ví dụ còn lại dùng generator hiện hành. `src/main.js` kết nối lớp mới sau khi khởi tạo registry; chế độ tùy chỉnh tiếp tục dùng template và controller hiện hành. Mã giả chuyển sang tiếng Anh ở lớp trình bày, giữ chỉ số dòng. Đây là kiến trúc mã nguồn đang triển khai, chưa phải nghiệm thu runtime. Xem [hợp đồng R2](design/r2-contract.md).

## Phase 4 — công cụ học tập

`src/learning/traces.js` chuẩn hóa đầu vào chung và nối trực tiếp generator Sorting, Searching và các cặp đồ thị có cùng bài toán. Dijkstra/Bellman-Ford dùng cùng đồ thị không âm. Prim/Kruskal dùng cùng đồ thị vô hướng và đối chiếu trọng số cây/rừng. Mỗi bộ đếm giữ đơn vị của generator.

`comparison-player.js` dùng simulation controller hiện có. Một timeline điều khiển hai trace ở chế độ đồng bộ, mỗi bài giữ ảnh cuối khi ngắn hơn. Chế độ riêng dùng một simulation controller cho mỗi bài và nhận vị trí tương ứng. Đổi chế độ, nạp input, chuyển công cụ, rời route hoặc ẩn tài liệu hủy timer cũ.

`inspector.js` chiếu trạng thái và thay đổi giữa hai snapshot liền kề. Dòng mã giả, nhánh có đủ dữ liệu, khung ngăn xếp và kích thước cấu trúc phụ là dữ liệu từ trace. Công cụ ghi rõ khi snapshot không cung cấp trường tương ứng. Biểu đồ độ phức tạp tách đường tăng trưởng lý thuyết khỏi số thao tác từ các trace giới hạn 12 phần tử. Cả hai dùng native SVG/HTML hiện có, gồm bảng số liệu cho biểu đồ.

LE-B dùng chung dialog và timeline của bài học. Practice tạo câu hỏi xác định từ mã giả, snapshot kế tiếp, điều kiện đã ghi và kết quả của trace. Đáp án, gợi ý và số câu nằm trong bộ nhớ của dialog. Registry preset nạp cùng generator và workspace; mục tiêu và điều kiện nằm trong template, đọc dưới dạng text.

LE-B quan sát tham số, độ sâu, điều kiện dừng và kết quả tại lời gọi thật của Merge/Quick, DFS đệ quy và phép tính chiều cao BST. DFS dùng chung logic đọc cạnh, đánh dấu và kết thúc với generator gốc, còn chế độ mặc định vẫn chạy lặp. Cách gọi DFS đệ quy chỉ áp dụng cho bài minh họa có tối đa 8 đỉnh. Cây lời gọi chỉ hiện các frame đã tới trong timeline. Inspector dùng cùng frame sidecar, kết hợp narration, điều kiện và delta giữa các snapshot.

LE-C dùng Knowledge Panel và hộp thoại học tập hiện có. `src/learning/knowledge.js` lấy tên và route từ catalog, xác định so sánh tương thích từ registry LE-A, và sắp các lộ trình theo phụ thuộc kiến thức. Hộp mã tham khảo tải JSON cùng origin từ `public/learning/reference/` khi mở; xác minh ID, dùng `textContent`, hủy yêu cầu khi đổi bài/ngôn ngữ hoặc đóng panel. Mã tham khảo viết riêng theo phạm vi nêu trong mỗi gói và dùng giấy phép MIT hiện có.

## Phase 5 — shell và motion

`src/sidebar.js` quản lý rail, flyout và drawer. Desktop dành 72 px trong `.page-shell` cho rail và mở tối đa một flyout 256 px. Drawer dùng cùng điều hướng, giới hạn focus khi nền inert và gỡ inert khi đóng. Navigation sở hữu route, breadcrumb, aria-current và phân nhóm từ catalog. Bridge bài học đổi vùng main, giữ nguyên rail và topbar. `src/motion.js` hủy animation route đang chạy và đọc reduced motion từ ứng dụng và hệ điều hành. Hiệu ứng chạy sau khi điều hướng cập nhật DOM.

FX-C dùng `previewTimeline()` để tạm dừng playback và giữ giá trị thanh trượt đang preview trước lần commit. Các workspace có seek trực tiếp vẫn dùng cùng simulation controller. `writeFeedback()` cập nhật status theo kết quả thao tác và giữ text ổn định khi trạng thái chưa đổi.

`bindCanvasDrag()` chuẩn hóa tọa độ bằng nghịch đảo SVG CTM và giữ pointer capture trên canvas ổn định. Hai renderer giữ riêng vị trí hiển thị. Đổi route, thao tác dữ liệu hoặc kết thúc pointer kết thúc grip. Sidebar giữ inert do drawer sở hữu và chuyển focus qua breakpoint sau khi phần tử cũ blur.

## Bản đồ module bài học

| Module | Trách nhiệm |
| --- | --- |
| [catalog.js](../src/lessons/catalog.js) | 17 chủ đề, route và metadata |
| [lesson-traces.js](../src/lessons/lesson-traces.js) | Adapter nối generator thật với bài học |
| [lesson-controller.js](../src/lessons/lesson-controller.js) | State theo bài, playback qua simulation controller |
| [lesson-view.js](../src/lessons/lesson-view.js) · [shell.js](../src/lessons/shell.js) | DOM, tab và lifecycle |
| [scene.js](../src/lessons/scene.js) và `scene-*.js` | Primitive SVG theo snapshot |
| [styles.css](../src/lessons/styles.css) · [knowledge.js](../src/lessons/knowledge.js) | Design contract và nội dung bài học |

Tên `lessons` mô tả vai trò lâu dài thay vì tên phiên bản và đã được owner duyệt cho migration cục bộ. Bridge giữ một chế độ hiển thị, đồng bộ các lựa chọn Graph/BFS/DFS và Linear/Binary Search, chuyển dialog giữa hai chế độ, hủy timer bài mẫu khi rời màn và hỗ trợ tốc độ 0,5×/1×/2×/4× qua scheduler gốc. Mã nguồn và test đã bổ sung; runtime DOM/browser chưa nghiệm thu. Phần runtime Lab hiện hành bên dưới giữ nguyên bằng chứng; không suy thành nghiệm thu R2.

## Luồng runtime

```mermaid
flowchart TD
    M[index.html và main.js] --> B[bootstrap.js]
    B --> T[public/templates/app.html]
    T --> I[startApp]
    I --> N[Theme, Learning Panel, Navigation, Sidebar, Library]
    I --> R[visualizer-registry.js]
    R --> C[Controller theo module]
    C --> A[Generator và cấu trúc thuần]
    C --> V[Layout, view và DOM]
```

- [Bootstrap](../src/bootstrap.js) tải template và khởi tạo app sau khi tải thành công. [Registry](../src/visualizer-registry.js) gọi các controller theo thứ tự hiện hành.
- Array, Static Array, Dynamic Array và Matrix là bốn màn riêng dùng chung controller Array. Danh mục có 10 màn cấu trúc và 7 giải thuật. [Template](../public/templates/app.html)
- Điều hướng phát `algovision:viewchange`. Năm workspace mô phỏng dùng `bindPauseOnViewChange` để tạm dừng khi rời màn. Global Search dùng lại danh mục thẻ Library và `openTopic()`. [Step tools](../src/step-tools.js) · [Navigation](../src/navigation.js) · [Library filter](../src/library-filter.js)
- Sau khi controller được khởi tạo, Navigation đọc hash và đồng bộ Back/Forward. URL chỉ chứa trang/chủ đề, gồm lựa chọn BFS/DFS khi đang duyệt đồ thị. Route sai trở về Tổng quan. Skip link giữ đích focus nội trang.
- Dashboard Utility Bento, font tự host, theme và layout hiện hành được mô tả trong [hợp đồng giao diện](design/current.md).

Dẫn chứng dòng và số đo bên dưới thuộc mốc được ghi tại từng mục. Khi đổi hành vi, cập nhật dẫn chứng hiện hành tương ứng.

## Các lớp của một module (BST, Hash Table, Graph)

| Lớp | Vị trí | Quy ước |
|---|---|---|
| Cấu trúc thuần | `src/structures/{bst,hashTable,graph}.js` | Snapshot bất biến. Nút BST, phần tử băm (`e1…`), đỉnh (`v1…`, `graph.js:92`) có id ổn định không cấp lại; **ô băm định danh bằng chỉ số** (`hashTable.js:2-4`) |
| Sinh bước | `src/algorithms/bst*.js`, `hashTable*.js`, `graph*.js` + khuôn bước `bstStep.js`, `hashTableStep.js`, `graphStep.js:13` | Mỗi thao tác trả về mảng bước; nút/phần tử/đỉnh tham chiếu bằng id, ô băm và mảng Sorting/Searching bằng chỉ số (`hashTableStep.js:5,7`); chỉ bước cuối `finished` |
| Bố cục vẽ | `src/tree-layout.js:12`, `src/hash-table-layout.js:15`, `src/graph-layout.js` | Hàm thuần, không import gì, test không cần DOM |
| View riêng | `src/pseudocode-view.js:4,19`, `src/graph-bfs-view.js`, `src/graph-dfs-view.js`, `src/graph-traversal-view.js` | View không import controller: `graph-*-view.js` chỉ import `structures/graph.js` và `algorithms/graphStep.js` (`graph-bfs-view.js:1-2`, `graph-dfs-view.js:1-2`, `graph-traversal-view.js:1`) |
| Controller | `src/bst.js:279`, `src/hash-table.js:388`, `src/graph.js:584` (và `sorting.js:8`, `searching.js:42`) | `init*(document, { scheduler })`: nối template, thao tác, Learning Panel |
| Template | `public/templates/app.html` | `bootApp` (`src/bootstrap.js:46`) fetch và dựng template; `startApp` (`src/main.js:14`) gọi các `init*` sau khi dựng xong. Chỉ fetch và `response.text()` được bắt lỗi (`bootstrap.js:49-62`): lỗi thì hiện màn hình `role="alert"` + nút "Thử lại", `start` ném lỗi thì ném ra bình thường |
| Điều hướng | `src/navigation.js:36-44,70-80,158-167` | Thẻ `data-structure-target="x"` mở `#x-section` (suy ra lúc init, thêm cấu trúc mới không cần sửa navigation; thẻ không có section thì click bị bỏ qua); phát `algovision:viewchange` (`detail: { page, topic }`) khi đổi trang hoặc mở/đóng màn hình chi tiết. `topic` là id chi tiết hoặc `null`; Sidebar đọc `topic` từ R6c, module mô phỏng dùng sự kiện để tạm dừng khi bị ẩn. |

Array, Stack, Queue, Linked List là module cũ (trước giai đoạn 5): không có hàm sinh bước, không có mã giả; các lớp trên không áp dụng.
Section Sorting có `id="sorting-section"` (`app.html:203`); navigation và test tìm theo id.

## Workspace, motion và trợ năng

- Template khai báo shell, các form và vùng trạng thái. Navigation là nguồn của hash route, sidebar và sự kiện viewchange. Shell bài mẫu tiếp tục dùng bộ điều khiển chung; workspace thao tác tùy chỉnh giữ bộ điều khiển riêng của nó.
- Route Motion, playback, theme và drag có quyền sở hữu riêng. Kéo đỉnh dùng hệ tọa độ SVG và pointer capture, vị trí hiển thị độc lập topology. Sorting legacy dùng WAAPI theo cặp swap thật. Renderer SVG dùng ID của snapshot để đối chiếu vị trí và dùng paint cho projection thiếu ID.
- Dùng live region để đọc thay đổi thực. Giữ focus với native controls, Escape, dialog và modal ownership. CSS và runtime tôn trọng thiết lập giảm chuyển động. [Hợp đồng hiện hành](design/current.md)

## Tra cứu theo module

| Trách nhiệm | Vị trí |
| --- | --- |
| Controller, timer và slider | [Controller mô phỏng](../src/simulation-controller.js), [step tools](../src/step-tools.js) |
| Model, trace và bất biến | [Các mô hình](../src/structures/), [bộ sinh bước](../src/algorithms/), [hợp đồng test](../.agents/rules/algorithms.md) |
| Catalog, bài mẫu và canvas | [Catalog](../src/lessons/catalog.js), [lesson shell](../src/lessons/shell.js), [scene](../src/lessons/scene.js) |
| Điều hướng, overlay và tìm kiếm | [Navigation](../src/navigation.js), [Sidebar](../src/sidebar.js), [Library filter](../src/library-filter.js) |
| Kiểm thử và thay đổi | [Hướng dẫn test](../tests/README.md), [QA](../qa/README.md), [đóng góp](../AGENTS.md) |

[Kiến trúc tại baseline R2](https://github.com/Nggvanchi/AlgoVision/blob/e3243bde578936925d6d8acd99bd1f31db9580fd/docs/architecture.md) lưu sơ đồ cũ và lịch sử module. Bản FX-D được giữ nguyên byte trong evidence CL-01.

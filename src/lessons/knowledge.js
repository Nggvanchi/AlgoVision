// Reference content; column order is definition, idea, example, time, space, condition.
const content = {
  "array": [
    "Một dãy có thứ tự. Chỉ số bắt đầu từ 0 và thay đổi theo vị trí phần tử.",
    "Muốn chèn vào giữa, mở một chỗ bằng cách dịch phần đuôi sang phải rồi ghi giá trị mới.",
    "Chèn 15 ở chỉ số 1 của [10, 20, 30, 40, 50]. Chỉ số của 20 tăng từ 1 lên 2.",
    "O(n − i + 1)",
    "O(1)",
    "Mô hình chèn tại chỗ khi còn chỗ, n là độ dài, i là chỉ số. Bản sao kết quả của AlgoVision cần O(n) thời gian và bộ nhớ.",
  ],
  "static-array": [
    "Các ô có địa chỉ theo chỉ số. Sức chứa của mảng được xác định từ đầu.",
    "Kiểm tra biên trước, sau đó ghi đúng một ô. Các chỉ số khác vẫn trỏ tới cùng phần tử.",
    "Ghi 99 vào A[2] của mảng năm ô. Giá trị 30 bị thay thế, kích thước vẫn là 5.",
    "O(1)",
    "O(1)",
    "Chi phí ghi tại chỗ theo mô hình. Nếu sao chép toàn bộ mảng n ô để giữ trạng thái cũ, chi phí là O(n).",
  ],
  "dynamic-array": [
    "Số phần tử đang dùng có thể nhỏ hơn sức chứa đã cấp phát.",
    "Nếu đã đầy, nhân đôi sức chứa và chép các phần tử cũ trước khi thêm phần tử mới.",
    "[10, 20] đã đầy ở sức chứa 2. Thêm 30 cần chép 2 giá trị sang vùng có 4 ô.",
    "O(1) khấu hao",
    "O(n) khi mở rộng",
    "Một lần mở rộng tốn O(n) thời gian. Đây là mô hình nhân đôi; mã mô phỏng tạo bản sao ở mọi lần thêm.",
  ],
  "matrix": [
    "Hai tọa độ hàng và cột xác định một phần tử. Với lưu trữ theo hàng, các ô cùng hàng nằm cạnh nhau.",
    "Kiểm tra biên của cả hai tọa độ. Với C cột, chỉ số tuyến tính là hàng × C + cột.",
    "Lưới 2 × 3: hàng 1, cột 2 ứng với chỉ số 5. Ghi 99 vào ô trước đó chứa 60.",
    "O(1)",
    "O(1)",
    "Chi phí tính địa chỉ và ghi một ô. Tạo bản sao của ma trận R × C cần O(RC) bộ nhớ và thời gian.",
  ],
  "stack": [
    "LIFO: phần tử được thêm cuối cùng là phần tử được lấy đầu tiên.",
    "Push ghi giá trị vào đỉnh mới. Peek đọc đỉnh, còn Pop lấy giá trị đó ra.",
    "Push 40 vào ngăn xếp [10, 20, 30]. Đỉnh là 40 và lần Pop tiếp theo sẽ lấy 40.",
    "O(1)",
    "O(1)",
    "Thêm vào đỉnh khi đã có chỗ. Phiên bản dùng mảng sao chép trong dự án cần O(n) cho Push.",
  ],
  "queue": [
    "FIFO: phần tử vào sớm nhất rời hàng trước. Hai đầu có nhiệm vụ khác nhau.",
    "Dequeue ghi nhớ giá trị ở Front, bỏ phần tử đầu rồi trả về giá trị đã ghi nhớ.",
    "Với [10, 20, 30], Dequeue trả 10. Hàng còn [20, 30], trong đó Rear vẫn là 30.",
    "O(1)",
    "O(1)",
    "Mô hình có chỉ số đầu hoặc con trỏ đầu. Cài đặt dùng slice(1) trong dự án cần O(n) để tạo hàng mới.",
  ],
  "linked-list": [
    "Mỗi nút lưu giá trị và liên kết next. HEAD là điểm bắt đầu để tìm một vị trí.",
    "Tìm nút trước vị trí chèn. Cho nút mới trỏ đến nút kế tiếp cũ trước khi nối nút trước vào nút mới.",
    "Chèn 15 sau 10: nối 15 tới 20 trước, rồi đổi next của 10 thành 15.",
    "O(n) xấu nhất",
    "O(1)",
    "Tìm nút trước có thể phải duyệt cả danh sách. Sau khi đã có nút trước, đổi liên kết tốn O(1); xuất danh sách ra mảng tốn O(n).",
  ],
  "bst": [
    "Trong cây tìm kiếm, khóa của cây con trái nhỏ hơn khóa nút hiện tại, cây con phải lớn hơn.",
    "So sánh tại mỗi nút và chọn đúng một nhánh cho đến khi khớp khóa hoặc gặp liên kết rỗng.",
    "Tìm 30: từ 40 rẽ trái, từ 20 rẽ phải, gặp 30. Chỉ ba nút được xét.",
    "O(h)",
    "O(1)",
    "Tìm kiếm lặp; h là chiều cao cây tính theo số mức. Cây cân bằng có h = O(log n), cây lệch có h = O(n).",
  ],
  "hash-table": [
    "Hàm băm xác định ô đích. Với separate chaining, nhiều khóa có thể nằm trong cùng một chuỗi.",
    "Tính ô đích, duyệt chuỗi để loại khóa trùng rồi nối khóa mới.",
    "2, 7 và 12 đều có phần dư 2 khi chia 5. Chèn 12 cần so với 2 và 7.",
    "O(1 + k)",
    "O(1)",
    "k là độ dài chuỗi ở ô đích; khóa mới cần một nút. Khi mọi khóa cùng ô, k có thể bằng n.",
  ],
  "graph": [
    "Đỉnh biểu diễn đối tượng, cạnh biểu diễn quan hệ. Danh sách kề ghi các đỉnh nối trực tiếp với mỗi đỉnh.",
    "Để liệt kê các đỉnh kề u, đọc lần lượt từng mục trong Adj[u] và tăng bộ đếm.",
    "Adj[A] = [B, C]. Với đồ thị vô hướng này, bậc của A bằng 2.",
    "O(1 + deg(u))",
    "O(1) để đếm",
    "Nếu lưu danh sách kết quả, cần O(deg(u)). Với ma trận kề, phải đọc một hàng V ô.",
  ],
  "bubble-sort": [
    "Mỗi lượt đưa phần tử lớn nhất của đoạn chưa sắp về cuối đoạn đó.",
    "So hai phần tử liền kề và chỉ đổi chỗ khi sai thứ tự. Kết thúc sớm sau một lượt không có lần đổi chỗ nào.",
    "48 > 24 nên cặp đầu cần đổi chỗ. Bước so sánh xuất hiện trước bước ghi dữ liệu.",
    "O(n²) xấu nhất",
    "O(1)",
    "Tốt nhất O(n) nhờ dừng sớm. Thời gian trung bình O(n²); bộ nhớ phụ tính cho thuật toán tại chỗ.",
  ],
  "selection-sort": [
    "Đầu mỗi lượt, đoạn bên trái đã chứa những phần tử nhỏ nhất ở đúng vị trí.",
    "Quét phần còn lại để ghi nhớ minIndex. Chỉ sau khi quét xong mới đưa cực tiểu về vị trí i.",
    "Khi nhìn thấy 12 ở chỉ số 3, chỉ thay minIndex. Giá trị ở chỉ số 0 vẫn chưa đổi.",
    "Θ(n²)",
    "O(1)",
    "Có n(n−1)/2 phép so sánh kể cả khi mảng đã sắp. Mỗi lượt thực hiện nhiều nhất một lần đổi chỗ.",
  ],
  "insertion-sort": [
    "Trước mỗi lượt, đoạn đứng trước khóa đã có thứ tự.",
    "Giữ khóa trong biến key, dời các phần tử lớn hơn sang phải rồi đưa key vào khoảng trống.",
    "Giữ 24, sao chép 48 sang phải. Hai ô tạm thời đều chứa 48 nhưng giá trị 24 vẫn nằm trong key.",
    "O(n²) xấu nhất",
    "O(1)",
    "Tốt nhất O(n) khi mảng đã sắp. Số lần dời phụ thuộc mức độ sai thứ tự của dữ liệu.",
  ],
  "linear-search": [
    "Quét tuần tự có thể tìm trong mảng chưa sắp xếp.",
    "So sánh từng ô với mục tiêu; dừng ở lần khớp đầu tiên hoặc khi hết mảng.",
    "Tìm 36 trong [48, 24, 36, …]. Đọc ba ô và trả chỉ số 2.",
    "O(n) xấu nhất",
    "O(1)",
    "Tốt nhất O(1) khi ô đầu khớp. Nếu không có mục tiêu, cần xét đủ n ô.",
  ],
  "binary-search": [
    "Mảng phải được sắp tăng dần. Nếu mục tiêu tồn tại thì nó nằm trong khoảng đang xét.",
    "So sánh ô giữa; loại nửa chắc chắn không chứa mục tiêu và cập nhật biên trước lần lặp tiếp theo.",
    "Tìm 54. A[3] = 36 < 54 nên left chuyển từ 0 đến 4, còn right vẫn là 7.",
    "O(log n) xấu nhất",
    "O(1)",
    "Phiên bản lặp trên mảng có truy cập theo chỉ số O(1). Tốt nhất O(1) khi ô giữa khớp.",
  ],
  "bfs": [
    "BFS khám phá đỉnh theo khoảng cách tính bằng số cạnh từ nguồn trong đồ thị không trọng số.",
    "Dùng hàng đợi FIFO. Đánh dấu ngay khi đưa vào hàng để mỗi đỉnh chỉ được xếp hàng một lần.",
    "Từ A khám phá B và C. Cả hai có khoảng cách 1; B đứng trước C trong hàng đợi.",
    "O(V + E)",
    "O(V)",
    "V đỉnh và E cạnh, dùng danh sách kề. Nếu dùng ma trận kề và thăm hết đỉnh, thời gian là O(V²).",
  ],
  "dfs": [
    "DFS đi sâu theo một nhánh. Mỗi lời gọi đang mở ghi nhớ nơi cần tiếp tục sau khi quay lui.",
    "Đánh dấu lúc vào, duyệt các đỉnh kề chưa thăm và ghi mốc ra khi hoàn tất mọi cạnh của đỉnh.",
    "Sau khi kết thúc D ở mốc 4, lời gọi DFS(D) trả về B. Ngăn xếp còn A và B.",
    "O(V + E)",
    "O(V)",
    "Với danh sách kề; bộ nhớ gồm các nhãn và ngăn xếp. Dùng ma trận kề và thăm hết đỉnh cần O(V²) thời gian.",
  ],
}

export function knowledgeByTopic(id) {
  if (!Object.hasOwn(content, id)) return null
  const [definition, idea, example, time, space, condition] = content[id]
  return Object.freeze({ definition, idea, example, time, space, condition })
}

export function readLessonKnowledge(document, id) {
  return knowledgeByTopic(id) ?? Object.freeze(Object.fromEntries(
    [...document.getElementById(id + '-knowledge').content.children].map(node => [node.dataset.field, node.textContent]),
  ))
}

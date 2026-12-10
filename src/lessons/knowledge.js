// Reference lesson content; existing academic evidence remains authoritative.
const content = {
  "array": {
    "definition": "Một dãy có thứ tự. Chỉ số bắt đầu từ 0 và thay đổi theo vị trí phần tử.",
    "idea": "Muốn chèn vào giữa, mở một chỗ bằng cách dịch phần đuôi sang phải rồi ghi giá trị mới.",
    "example": "Chèn 15 ở chỉ số 1 của [10, 20, 30, 40, 50]. Chỉ số của 20 tăng từ 1 lên 2.",
    "time": "O(n − i + 1)",
    "space": "O(1)",
    "condition": "Mô hình chèn tại chỗ khi còn chỗ, n là độ dài, i là chỉ số. Bản sao kết quả của AlgoVision cần O(n) thời gian và bộ nhớ."
  },
  "static-array": {
    "definition": "Các ô có địa chỉ theo chỉ số. Sức chứa của mảng được xác định từ đầu.",
    "idea": "Kiểm tra biên trước, sau đó ghi đúng một ô. Các chỉ số khác vẫn trỏ tới cùng phần tử.",
    "example": "Ghi 99 vào A[2] của mảng năm ô. Giá trị 30 bị thay thế, kích thước vẫn là 5.",
    "time": "O(1)",
    "space": "O(1)",
    "condition": "Chi phí ghi tại chỗ theo mô hình. Nếu sao chép toàn bộ mảng n ô để giữ trạng thái cũ, chi phí là O(n)."
  },
  "dynamic-array": {
    "definition": "Số phần tử đang dùng có thể nhỏ hơn sức chứa đã cấp phát.",
    "idea": "Nếu đã đầy, nhân đôi sức chứa và chép các phần tử cũ trước khi thêm phần tử mới.",
    "example": "[10, 20] đã đầy ở sức chứa 2. Thêm 30 cần chép 2 giá trị sang vùng có 4 ô.",
    "time": "O(1) khấu hao",
    "space": "O(n) khi mở rộng",
    "condition": "Một lần mở rộng tốn O(n) thời gian. Đây là mô hình nhân đôi; mã mô phỏng tạo bản sao ở mọi lần thêm."
  },
  "matrix": {
    "definition": "Hai tọa độ hàng và cột xác định một phần tử. Với lưu trữ theo hàng, các ô cùng hàng nằm cạnh nhau.",
    "idea": "Kiểm tra biên của cả hai tọa độ. Với C cột, chỉ số tuyến tính là hàng × C + cột.",
    "example": "Lưới 2 × 3: hàng 1, cột 2 ứng với chỉ số 5. Ghi 99 vào ô trước đó chứa 60.",
    "time": "O(1)",
    "space": "O(1)",
    "condition": "Chi phí tính địa chỉ và ghi một ô. Tạo bản sao của ma trận R × C cần O(RC) bộ nhớ và thời gian."
  },
  "stack": {
    "definition": "LIFO: phần tử được thêm cuối cùng là phần tử được lấy đầu tiên.",
    "idea": "Push ghi giá trị vào đỉnh mới. Peek đọc đỉnh, còn Pop lấy giá trị đó ra.",
    "example": "Push 40 vào ngăn xếp [10, 20, 30]. Đỉnh là 40 và lần Pop tiếp theo sẽ lấy 40.",
    "time": "O(1)",
    "space": "O(1)",
    "condition": "Thêm vào đỉnh khi đã có chỗ. Phiên bản dùng mảng sao chép trong dự án cần O(n) cho Push."
  },
  "queue": {
    "definition": "FIFO: phần tử vào sớm nhất rời hàng trước. Hai đầu có nhiệm vụ khác nhau.",
    "idea": "Dequeue ghi nhớ giá trị ở Front, bỏ phần tử đầu rồi trả về giá trị đã ghi nhớ.",
    "example": "Với [10, 20, 30], Dequeue trả 10. Hàng còn [20, 30], trong đó Rear vẫn là 30.",
    "time": "O(1)",
    "space": "O(1)",
    "condition": "Mô hình có chỉ số đầu hoặc con trỏ đầu. Cài đặt dùng slice(1) trong dự án cần O(n) để tạo hàng mới."
  },
  "linked-list": {
    "definition": "Mỗi nút lưu giá trị và liên kết next. HEAD là điểm bắt đầu để tìm một vị trí.",
    "idea": "Tìm nút trước vị trí chèn. Cho nút mới trỏ đến nút kế tiếp cũ trước khi nối nút trước vào nút mới.",
    "example": "Chèn 15 sau 10: nối 15 tới 20 trước, rồi đổi next của 10 thành 15.",
    "time": "O(n) xấu nhất",
    "space": "O(1)",
    "condition": "Tìm nút trước có thể phải duyệt cả danh sách. Sau khi đã có nút trước, đổi liên kết tốn O(1); xuất danh sách ra mảng tốn O(n)."
  },
  "bst": {
    "definition": "Trong cây tìm kiếm, khóa của cây con trái nhỏ hơn khóa nút hiện tại, cây con phải lớn hơn.",
    "idea": "So sánh tại mỗi nút và chọn đúng một nhánh cho đến khi khớp khóa hoặc gặp liên kết rỗng.",
    "example": "Tìm 30: từ 40 rẽ trái, từ 20 rẽ phải, gặp 30. Chỉ ba nút được xét.",
    "time": "O(h)",
    "space": "O(1)",
    "condition": "Tìm kiếm lặp; h là chiều cao cây tính theo số mức. Cây cân bằng có h = O(log n), cây lệch có h = O(n)."
  },
  "hash-table": {
    "definition": "Hàm băm xác định ô đích. Với separate chaining, nhiều khóa có thể nằm trong cùng một chuỗi.",
    "idea": "Tính ô đích, duyệt chuỗi để loại khóa trùng rồi nối khóa mới.",
    "example": "2, 7 và 12 đều có phần dư 2 khi chia 5. Chèn 12 cần so với 2 và 7.",
    "time": "O(1 + k)",
    "space": "O(1)",
    "condition": "k là độ dài chuỗi ở ô đích; khóa mới cần một nút. Khi mọi khóa cùng ô, k có thể bằng n."
  },
  "graph": {
    "definition": "Đỉnh biểu diễn đối tượng, cạnh biểu diễn quan hệ. Danh sách kề ghi các đỉnh nối trực tiếp với mỗi đỉnh.",
    "idea": "Để liệt kê các đỉnh kề u, đọc lần lượt từng mục trong Adj[u] và tăng bộ đếm.",
    "example": "Adj[A] = [B, C]. Với đồ thị vô hướng này, bậc của A bằng 2.",
    "time": "O(1 + deg(u))",
    "space": "O(1) để đếm",
    "condition": "Nếu lưu danh sách kết quả, cần O(deg(u)). Với ma trận kề, phải đọc một hàng V ô."
  },
  "bubble-sort": {
    "definition": "Mỗi lượt đưa phần tử lớn nhất của đoạn chưa sắp về cuối đoạn đó.",
    "idea": "So hai phần tử liền kề và chỉ đổi chỗ khi sai thứ tự. Kết thúc sớm sau một lượt không có lần đổi chỗ nào.",
    "example": "48 > 24 nên cặp đầu cần đổi chỗ. Bước so sánh xuất hiện trước bước ghi dữ liệu.",
    "time": "O(n²) xấu nhất",
    "space": "O(1)",
    "condition": "Tốt nhất O(n) nhờ dừng sớm. Thời gian trung bình O(n²); bộ nhớ phụ tính cho thuật toán tại chỗ."
  },
  "selection-sort": {
    "definition": "Đầu mỗi lượt, đoạn bên trái đã chứa những phần tử nhỏ nhất ở đúng vị trí.",
    "idea": "Quét phần còn lại để ghi nhớ minIndex. Chỉ sau khi quét xong mới đưa cực tiểu về vị trí i.",
    "example": "Khi nhìn thấy 12 ở chỉ số 3, chỉ thay minIndex. Giá trị ở chỉ số 0 vẫn chưa đổi.",
    "time": "Θ(n²)",
    "space": "O(1)",
    "condition": "Có n(n−1)/2 phép so sánh kể cả khi mảng đã sắp. Mỗi lượt thực hiện nhiều nhất một lần đổi chỗ."
  },
  "insertion-sort": {
    "definition": "Trước mỗi lượt, đoạn đứng trước khóa đã có thứ tự.",
    "idea": "Giữ khóa trong biến key, dời các phần tử lớn hơn sang phải rồi đưa key vào khoảng trống.",
    "example": "Giữ 24, sao chép 48 sang phải. Hai ô tạm thời đều chứa 48 nhưng giá trị 24 vẫn nằm trong key.",
    "time": "O(n²) xấu nhất",
    "space": "O(1)",
    "condition": "Tốt nhất O(n) khi mảng đã sắp. Số lần dời phụ thuộc mức độ sai thứ tự của dữ liệu."
  },
  "linear-search": {
    "definition": "Quét tuần tự có thể tìm trong mảng chưa sắp xếp.",
    "idea": "So sánh từng ô với mục tiêu; dừng ở lần khớp đầu tiên hoặc khi hết mảng.",
    "example": "Tìm 36 trong [48, 24, 36, …]. Đọc ba ô và trả chỉ số 2.",
    "time": "O(n) xấu nhất",
    "space": "O(1)",
    "condition": "Tốt nhất O(1) khi ô đầu khớp. Nếu không có mục tiêu, cần xét đủ n ô."
  },
  "binary-search": {
    "definition": "Mảng phải được sắp tăng dần. Nếu mục tiêu tồn tại thì nó nằm trong khoảng đang xét.",
    "idea": "So sánh ô giữa; loại nửa chắc chắn không chứa mục tiêu và cập nhật biên trước lần lặp tiếp theo.",
    "example": "Tìm 54. A[3] = 36 < 54 nên left chuyển từ 0 đến 4, còn right vẫn là 7.",
    "time": "O(log n) xấu nhất",
    "space": "O(1)",
    "condition": "Phiên bản lặp trên mảng có truy cập theo chỉ số O(1). Tốt nhất O(1) khi ô giữa khớp."
  },
  "bfs": {
    "definition": "BFS khám phá đỉnh theo khoảng cách tính bằng số cạnh từ nguồn trong đồ thị không trọng số.",
    "idea": "Dùng hàng đợi FIFO. Đánh dấu ngay khi đưa vào hàng để mỗi đỉnh chỉ được xếp hàng một lần.",
    "example": "Từ A khám phá B và C. Cả hai có khoảng cách 1; B đứng trước C trong hàng đợi.",
    "time": "O(V + E)",
    "space": "O(V)",
    "condition": "V đỉnh và E cạnh, dùng danh sách kề. Nếu dùng ma trận kề và thăm hết đỉnh, thời gian là O(V²)."
  },
  "dfs": {
    "definition": "DFS đi sâu theo một nhánh. Mỗi lời gọi đang mở ghi nhớ nơi cần tiếp tục sau khi quay lui.",
    "idea": "Đánh dấu lúc vào, duyệt các đỉnh kề chưa thăm và ghi mốc ra khi hoàn tất mọi cạnh của đỉnh.",
    "example": "Sau khi kết thúc D ở mốc 4, lời gọi DFS(D) trả về B. Ngăn xếp còn A và B.",
    "time": "O(V + E)",
    "space": "O(V)",
    "condition": "Với danh sách kề; bộ nhớ gồm các nhãn và ngăn xếp. Dùng ma trận kề và thăm hết đỉnh cần O(V²) thời gian."
  }
}

export const knowledgeByTopic = id => Object.hasOwn(content, id) ? Object.freeze({ ...content[id] }) : null

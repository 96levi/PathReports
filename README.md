# PathReports
Dự án PathReports nhằm tạo ra ứng dụng giúp các bác sĩ Giải phẫu bệnh Việt Nam có thể trả kết quả theo tiêu chuẩn của Hiệp hội Giải Phẫu Bệnh học Hoa Kỳ [College of American Pathologists](https://www.cap.org/), theo hướng dẫn "Phân loại U của tổ chức Y Tế Thế giới [WHO Classification of Tumours](https://tumourclassification.iarc.who.int/welcome/), và các guidelines khác, dành cho cả Mô bệnh học lẫn Tế bào bệnh học.

PathReports tạo ra với mục đích phi lợi nhuận, hỗ trợ nhân viên y tế ngành Giải phẫu bệnh trong việc báo cáo kết quả dưới dạng văn bản (text-based). PathReports không lưu trữ dữ liệu, người dùng tự lưu trữ dữ liệu bằng các công cụ lưu trữ của bệnh viện hoặc cá nhân.

Dự án đang được xây dựng và cần được duy trì, cập nhật theo các khuyến cáo mới nhất, biên dịch sang tiếng Việt,... Do đó rất cần sự hỗ trợ từ mọi người.
Nếu muốn tham gia dự án, xin liên hệ Bs. Lê Vĩ qua email [levi96.res@gmail.com](mailto:levi96.res@gmail.com). Xin trân trọng cám ơn!
Ủng hộ dự án: 
- Ngân hàng ACB
- Số tài khoản 4123427


PathReports đang được chạy thử nghiệm tại đường dẫn [https://levi.raisinghopevn.com/tools/report/](https://levi.raisinghopevn.com/tools/report/).

---

## Hướng dẫn soạn thêm mẫu báo cáo (`.txt`)

Bất kỳ ai cũng có thể soạn thêm hoặc đóng góp mẫu báo cáo mới bằng một tệp văn bản thuần (`.txt`, mã hóa **UTF-8**).

### 1. Vị trí lưu và cách đặt tên tệp
- Lưu tệp `.txt` vào thư mục tương ứng trong `src/template/`:
  - `src/template/histology/` — Mẫu **Mô bệnh học (Histology)**
  - `src/template/cytology/` — Mẫu **Tế bào bệnh học (Cytology)**
  - Hoặc tạo thêm thư mục con mới trong `src/template/` để tự động tạo nhóm danh mục mới trên menu **Templates**.
- Đặt tên tệp không dấu, phân tách từ bằng dấu gạch ngang `-` (ví dụ: `appendix-net.txt` → hiển thị thành **Appendix NET**, `bethesda-thyroid.txt` → **Bethesda — Thyroid**).
- Bạn cũng có thể thử nghiệm ngay tệp `.txt` trên giao diện web bằng nút **Upload .txt** hoặc kéo-thả trực tiếp vào trình duyệt mà không cần build lại.

### 2. Các quy tắc cú pháp trong tệp mẫu

1. **Mục cấp cao nhất (không thụt lề) & tự động in đậm:**
   - Mọi dòng không có khoảng trắng đầu dòng (`indent === 0`) sẽ là một mục cấp 1 và tự động được **in đậm (`<strong>`)** trong phần *Live Report Output*, bản in A4 và khi bấm **Copy Result**.
   - Nếu dòng cấp 1 kết thúc bằng `:` hoặc `:___`, **chỉ phần nhãn và dấu `:` được in đậm**, phần nội dung bác sĩ nhập sau `:` giữ chữ thường.
   - Các dòng trống được bỏ qua tự động (có thể để trống giữa các mục để tệp dễ đọc hơn).

2. **Phân cấp cha – con bằng thụt lề (không giới hạn độ sâu):**
   - Thụt lề bằng **8 khoảng trắng** hoặc **1 phím `Tab`** cho mỗi cấp con (`0`, `8`, `16`, `24`… khoảng trắng; 1 `Tab` được chuẩn hóa thành 8 khoảng trắng; khoảng trắng `NBSP` khi sao chép từ Word/Google Docs cũng được tự động xử lý).
   - Mọi dòng có các dòng thụt lề sâu hơn ngay bên dưới trở thành mục cha; các mục con chỉ hiển thị (và chỉ xuất ra kết quả) khi tất cả các mục cha phía trên đều được tích chọn.

3. **Ô nhập văn bản (`:` và `:___`):**
   - **Kết thúc bằng `:`** → cắt bỏ `:` ở nhãn và gắn ô nhập 1 dòng (`<input type="text">`) ngay cạnh checkbox. Các dấu `:` nằm ở giữa câu (ví dụ `pT1: U xâm lấn lớp dưới niêm mạc`) được giữ nguyên, không tạo ô nhập.
   - **Kết thúc bằng `:___`** (dấu `:` kèm từ 3 dấu gạch dưới trở lên) → cắt bỏ `:___` và gắn khung nhập nhiều dòng lớn hơn (`<textarea>`), phù hợp cho phần thông tin lâm sàng, mô tả vi thể hoặc bàn luận.
   - Khi gõ chữ vào ô nhập, checkbox của dòng đó tự động được tích chọn.

4. **Ghi chú tham khảo & liên kết (`#`):**
   - Mọi nội dung đứng sau dấu `#` (nằm ngoài đường link URL) sẽ bị ẩn khỏi nhãn và **không xuất hiện trong kết quả đầu ra**, thay vào đó hiện biểu tượng **`(i)`** cạnh mục để người dùng rê chuột vào xem.
   - Nếu một dòng có nhiều ghi chú ngăn cách bằng dấu `#` (ví dụ: `Tên mục # ghi chú 1 # ghi chú 2 # ghi chú 3`), ứng dụng sẽ hiển thị tương ứng nhiều biểu tượng **`(i)`** cho từng ghi chú riêng biệt.
   - Có thể dùng `\n` bên trong ghi chú để xuống dòng (ví dụ: `# Dòng 1\nDòng 2`).
   - Nếu nội dung sau `#` chứa đường dẫn (`http://...` hoặc `https://...`), đường dẫn tự động trở thành liên kết bấm được để mở sang tab mới.
   - Có thể dùng kết hợp với `:` hoặc `:___` bằng cách đặt `# ...` ở cuối dòng (ví dụ: `Kích thước u (cm): # Đo đường kính lớn nhất của u`).

5. **Chọn nhanh giá trị ROM (`(ROM: ...; ...)`):**
   - Nếu một dòng có mẫu `(ROM: lựa chọn 1; lựa chọn 2; ...)` với từ 2 lựa chọn trở lên ngăn cách bằng dấu chấm phẩy `;`, ứng dụng sẽ hiển thị từng lựa chọn dưới dạng nút bấm trực tiếp trên dòng đó.
   - Bấm vào một lựa chọn sẽ tự động tích chọn mục đó và chỉ xuất `(ROM: <lựa chọn đã chọn>)` ra kết quả (đồng thời lưu lại được trong *Prefilled Versions*).
   - Mẫu chỉ có 1 giá trị ROM không có dấu `;` (ví dụ `(ROM: 15%)`) sẽ giữ nguyên như văn bản bình thường.

6. **Gộp cùng dòng khi câu hỏi cấp cuối chỉ có 1 đáp án:**
   - Với các câu hỏi cấp cuối (không có câu hỏi con bên trong, chỉ gồm các đáp án chọn hoặc nhập ngắn `:`), nếu người dùng chỉ tích **1 đáp án duy nhất**, kết quả sẽ tự động gộp lên cùng một dòng theo dạng `Câu hỏi: Đáp án` (ví dụ: `Độ mô học: G2, biệt hóa vừa`).
   - Nếu chọn từ **2 đáp án trở lên** (hoặc đáp án là khung nhập nhiều dòng `:___`), kết quả giữ nguyên dạng nhiều dòng thụt lề như mặc định.

7. **Câu hỏi lặp lại / nhân bản (`^`):**
   - Đặt dấu `^` ở đầu dòng (ví dụ: `^Đặc điểm khối u`) cho phép người dùng bấm **+ Thêm** để nhân bản thêm nhiều phiên bản độc lập của câu hỏi đó cùng toàn bộ các mục con bên trong (rất hữu ích cho trường hợp u đa ổ như ung thư tuyến giáp hoặc tuyến vú nhiều ổ), và bấm **Xóa** để bỏ bớt bản sao không cần thiết.
   - Dấu `^` được tự động ẩn khỏi nhãn hiển thị và kết quả báo cáo; số lượng bản sao cũng được lưu lại khi dùng **Mẫu điền sẵn**.

### 3. Ví dụ mẫu `.txt` hoàn chỉnh

```text
TÓM TẮT CA BỆNH (Ví dụ minh họa)
CAP v5.1.0.0 # https://www.cap.org/protocols-and-guidelines
Thông tin lâm sàng & hình ảnh học:___ # Tóm tắt bệnh sử và kết quả siêu âm/CT

ĐẶC ĐIỂM KHỐI U
        Vị trí khối u:
        Phân nhóm chẩn đoán
                LÀNH TÍNH (BENIGN) (ROM: 4% [2-7]; Bệnh nhi: 6% [0-27])
                KHÔNG ĐỦ ĐỂ CHẨN ĐOÁN (ROM: FNAB 0-16%; Sputum 0–100%; BW 38–81%), lý do:
        Độ mô học
                G1: Biệt hóa tốt
                G2: Biệt hóa vừa
                G3: Biệt hóa kém
                        Ghi chú bổ sung:___

BÀN LUẬN
Bàn luận:___
```

### 4. Đồng bộ mẫu mới khi chạy thử và build
- **Chạy thử trên máy cá nhân (tự động cập nhật khi sửa/thêm `.txt`):**
  ```bash
  npm start
  ```
  *(Hoặc chạy `npm run sync-templates` thủ công nếu bạn đang chạy `ng serve` riêng.)*
- **Build bản phát hành lên server** (tự động chạy `sync-templates` trước khi build):
  ```bash
  npm run build -- --configuration=production --base-href /tools/report/
  ```
  Sau đó tải toàn bộ tệp bên trong thư mục `dist/PathReports/browser/` lên thư mục `/tools/report/` trên server.

---

# PathReports

This project was generated using [Angular CLI](https://github.com/angular/angular-cli) version 20.3.9.

## Development server

To start a local development server, run:

```bash
ng serve
```

Once the server is running, open your browser and navigate to `http://localhost:4200/`. The application will automatically reload whenever you modify any of the source files.

## Build
```bash
npm run sync-templates
ng build --configuration=production --base-href /tools/report/
```

## Code scaffolding

Angular CLI includes powerful code scaffolding tools. To generate a new component, run:

```bash
ng generate component component-name
```

For a complete list of available schematics (such as `components`, `directives`, or `pipes`), run:

```bash
ng generate --help
```

## Building

To build the project run:

```bash
ng build
```

This will compile your project and store the build artifacts in the `dist/` directory. By default, the production build optimizes your application for performance and speed.

## Running unit tests

To execute unit tests with the [Karma](https://karma-runner.github.io) test runner, use the following command:

```bash
ng test
```

## Running end-to-end tests

For end-to-end (e2e) testing, run:

```bash
ng e2e
```

Angular CLI does not come with an end-to-end testing framework by default. You can choose one that suits your needs.

## Additional Resources

For more information on using the Angular CLI, including detailed command references, visit the [Angular CLI Overview and Command Reference](https://angular.dev/tools/cli) page.

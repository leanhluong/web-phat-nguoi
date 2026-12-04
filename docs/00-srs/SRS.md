# SRS — Phạt Nguội Web
**Software Requirements Specification**

| Thông tin | Chi tiết |
|-----------|----------|
| Phiên bản | 1.0.0 |
| Ngày tạo | 2026-04-13 |
| Trạng thái | Draft |
| Tác giả | BA Team |

---

## Mục lục

1. [Giới thiệu](#1-giới-thiệu)
2. [Tổng quan hệ thống](#2-tổng-quan-hệ-thống)
3. [Yêu cầu chức năng](#3-yêu-cầu-chức-năng)
4. [Yêu cầu phi chức năng](#4-yêu-cầu-phi-chức-năng)
5. [Màn hình / Giao diện](#5-màn-hình--giao-diện)
6. [Tích hợp bên ngoài](#6-tích-hợp-bên-ngoài)
7. [Ràng buộc kỹ thuật](#7-ràng-buộc-kỹ-thuật)
8. [Phụ lục](#8-phụ-lục)

---

## 1. Giới thiệu

### 1.1 Mục đích tài liệu

Tài liệu này mô tả toàn bộ yêu cầu chức năng và phi chức năng của hệ thống **Phạt Nguội Web** — một website tra cứu thông tin phạt nguội dành cho người dùng tại Việt Nam.

Đối tượng đọc tài liệu này bao gồm: quản lý sản phẩm, business analyst, nhà đầu tư, đội thiết kế và đội phát triển. Tài liệu được viết để người không có nền tảng kỹ thuật vẫn có thể đọc và hiểu hệ thống hoạt động như thế nào.

### 1.2 Phạm vi hệ thống

Hệ thống **Phạt Nguội Web** bao gồm các phạm vi sau:

- **Tra cứu phạt nguội**: Cho phép bất kỳ ai truy cập website và nhập biển số xe để kiểm tra xem xe có đang bị ghi nhận vi phạm nào không.
- **Theo dõi biển số**: Thành viên đã đăng ký có thể lưu danh sách biển số xe và nhận thông báo tự động khi có vi phạm mới.
- **Thông báo qua email**: Cả khách vãng lai lẫn thành viên đều có thể đăng ký nhận email khi có vi phạm mới cho biển số đã chọn.
- **Blog thông tin**: Cung cấp các bài viết hữu ích liên quan đến luật giao thông, phạt nguội, bảo hiểm xe.
- **Kiếm tiền từ trang web (Monetization)**: Hiển thị quảng cáo, liên kết affiliate Shopee, và giới thiệu dịch vụ bảo hiểm/bảo dưỡng xe.
- **Quản trị hệ thống**: Admin có thể quản lý nội dung, người dùng và xem báo cáo thống kê.

**Ngoài phạm vi:**

- Thanh toán trực tuyến nộp phạt
- Tích hợp trực tiếp với hệ thống CSGT (tra cứu thông qua API đối tác trung gian)
- Ứng dụng di động (mobile app) — giai đoạn này chỉ có website

### 1.3 Định nghĩa & Thuật ngữ

| Thuật ngữ | Giải thích |
|-----------|------------|
| **Phạt nguội** | Hình thức xử phạt vi phạm giao thông dựa trên camera giám sát, không cần cảnh sát có mặt tại hiện trường. Thông tin vi phạm được lưu vào hệ thống và người vi phạm phải tự tra cứu để nộp phạt. |
| **Biển số xe** | Dãy ký tự định danh xe cơ giới, ví dụ: 51A-123.45. |
| **Tra cứu** | Hành động nhập biển số xe để tìm kiếm thông tin vi phạm giao thông. |
| **Theo dõi biển số** | Chức năng lưu lại biển số xe để hệ thống tự động kiểm tra và thông báo khi có vi phạm mới. |
| **Guest (Khách vãng lai)** | Người dùng truy cập website mà không đăng nhập tài khoản. |
| **Registered User (Thành viên)** | Người dùng đã tạo tài khoản và đăng nhập vào hệ thống. |
| **Admin** | Người quản trị hệ thống, có quyền truy cập toàn bộ chức năng quản lý. |
| **Cron Job** | Tác vụ tự động chạy theo lịch định sẵn (ví dụ: mỗi 6 giờ kiểm tra vi phạm mới). |
| **Affiliate** | Hình thức kiếm hoa hồng khi người dùng click vào liên kết giới thiệu sản phẩm (ví dụ: Shopee). |
| **Banner quảng cáo** | Hình ảnh/nội dung quảng cáo hiển thị trên trang web để kiếm doanh thu. |
| **API** | Cầu nối kỹ thuật cho phép hai hệ thống trao đổi dữ liệu với nhau. |
| **SRS** | Software Requirements Specification — tài liệu đặc tả yêu cầu phần mềm. |
| **UC** | Use Case — kịch bản sử dụng hệ thống. |

### 1.4 Tài liệu tham chiếu

| STT | Tên tài liệu | Mô tả |
|-----|-------------|-------|
| 1 | `idea.md` | File ý tưởng ban đầu của dự án |
| 2 | Cổng thông tin Cục CSGT | Nguồn dữ liệu phạt nguội chính thức |
| 3 | Shopee Affiliate Program | Tài liệu chương trình liên kết Shopee |

---

## 2. Tổng quan hệ thống

### 2.1 Mô tả sản phẩm

**Phạt Nguội Web** là một website công cộng phục vụ chủ xe tại Việt Nam có nhu cầu kiểm tra nhanh xem xe của mình có đang bị ghi nhận vi phạm giao thông (phạt nguội) hay không.

**Vấn đề hiện tại:** Việc tra cứu phạt nguội trực tiếp trên các cổng thông tin nhà nước thường khó tìm, giao diện không thân thiện, và không có chức năng tự động thông báo khi có vi phạm mới.

**Giải pháp:** Phạt Nguội Web tạo ra một giao diện đơn giản, dễ dùng, giúp:
- Tra cứu nhanh chỉ bằng biển số xe
- Theo dõi và nhận thông báo tự động qua email
- Đọc thông tin hữu ích về luật giao thông

Đồng thời, website tạo doanh thu thông qua quảng cáo và giới thiệu các dịch vụ liên quan (bảo hiểm xe, bảo dưỡng, phụ kiện xe).

### 2.2 Sơ đồ tổng thể hệ thống

```
+------------------+        +-------------------+        +------------------+
|  NGƯỜI DÙNG      |        |   PHẠT NGUỘI WEB  |        |  BÊN NGOÀI       |
|                  |        |                   |        |                  |
|  - Khách vãng lai| -----> | [Website Next.js] | -----> | API Tra cứu      |
|  - Thành viên    |        |        |          |        | (đối tác CSGT)   |
|  - Admin         |        |        v          |        +------------------+
+------------------+        | [Backend API]     |
                            |        |          | -----> | Dịch vụ Email    |
                            |        v          |        | (SMTP/SendGrid)  |
                            | [Cơ sở dữ liệu]  |        +------------------+
                            | PostgreSQL        |
                            | + Redis (cache)   | -----> | Shopee Affiliate |
                            +-------------------+        +------------------+
                                    ^
                                    |
                            +-------+-------+
                            | Cron Jobs     |
                            | (tự động chạy)|
                            +---------------+
```

**Mô tả luồng chính:**
1. Người dùng truy cập website qua trình duyệt
2. Website gọi Backend API để xử lý yêu cầu
3. Backend API lấy dữ liệu vi phạm từ API đối tác, lưu cache vào Redis
4. Kết quả được trả về và hiển thị cho người dùng
5. Cron Jobs chạy định kỳ để kiểm tra vi phạm mới và gửi email thông báo

### 2.3 Các nhóm người dùng (Actors)

#### Actor 1: Khách vãng lai (Guest)

| Thuộc tính | Mô tả |
|-----------|-------|
| Định nghĩa | Người truy cập website mà không có tài khoản hoặc chưa đăng nhập |
| Mục tiêu chính | Tra cứu nhanh thông tin phạt nguội |
| Đặc điểm | Không cần đăng ký, tra cứu ngay lập tức, có thể đăng ký nhận email thông báo mà không cần tài khoản |
| Ví dụ | Anh Nam cần kiểm tra xe 51A-123.45 có bị phạt không trước khi đi đăng kiểm |

#### Actor 2: Thành viên đã đăng ký (Registered User)

| Thuộc tính | Mô tả |
|-----------|-------|
| Định nghĩa | Người đã tạo tài khoản và đăng nhập vào hệ thống |
| Mục tiêu chính | Theo dõi nhiều biển số xe, nhận thông báo tự động |
| Đặc điểm | Có thể lưu danh sách biển số, đặt tên cho từng xe, cài đặt tần suất nhận thông báo |
| Ví dụ | Chị Lan quản lý 3 xe gia đình, muốn nhận thông báo ngay khi có xe nào bị phạt |

#### Actor 3: Admin (Quản trị viên)

| Thuộc tính | Mô tả |
|-----------|-------|
| Định nghĩa | Nhân viên nội bộ có quyền quản trị hệ thống |
| Mục tiêu chính | Quản lý nội dung blog, theo dõi số liệu kinh doanh, quản lý người dùng |
| Đặc điểm | Đăng nhập qua giao diện quản trị riêng, có quyền truy cập tất cả dữ liệu |
| Ví dụ | Bạn Hùng — người vận hành website, viết bài blog và xem báo cáo doanh thu |

#### Actor 4: Hệ thống tự động (System/Cron)

| Thuộc tính | Mô tả |
|-----------|-------|
| Định nghĩa | Các tác vụ tự động chạy theo lịch định sẵn, không cần con người điều khiển |
| Mục tiêu chính | Kiểm tra vi phạm mới và gửi thông báo email tự động |
| Đặc điểm | Chạy ngầm, không có giao diện người dùng, hoạt động liên tục 24/7 |

### 2.4 Giả định & Ràng buộc

#### Giả định

1. Luôn có ít nhất một API đối tác cung cấp dữ liệu phạt nguội (từ nguồn CSGT).
2. Người dùng có kết nối internet ổn định để truy cập website.
3. Dữ liệu vi phạm từ API đối tác là chính xác và cập nhật.
4. Người dùng sử dụng địa chỉ email thật khi đăng ký nhận thông báo.

#### Ràng buộc

1. **Pháp lý:** Hệ thống chỉ hiển thị lại dữ liệu công khai từ nguồn chính thức, không tạo ra dữ liệu vi phạm.
2. **Bảo mật:** Không lưu thông tin nhạy cảm của người dùng ngoài email và biển số xe đã đăng ký.
3. **Phụ thuộc bên ngoài:** Nếu API đối tác tra cứu gặp sự cố, chức năng tra cứu sẽ không hoạt động.
4. **Ngôn ngữ:** Toàn bộ giao diện và nội dung bằng tiếng Việt.

---

## 3. Yêu cầu chức năng

### Nhóm UC01–UC10: Tra cứu phạt nguội

---

#### UC01 — Tra cứu phạt nguội theo biển số

| Mục | Nội dung |
|-----|----------|
| **Mã UC** | UC01 |
| **Tên chức năng** | Tra cứu phạt nguội theo biển số xe |
| **Actor** | Khách vãng lai, Thành viên đã đăng ký |
| **Mô tả** | Người dùng nhập biển số xe vào ô tìm kiếm, hệ thống kiểm tra và hiển thị danh sách vi phạm (nếu có) hoặc thông báo không có vi phạm. |
| **Preconditions** | Người dùng đang ở trang chủ hoặc trang tra cứu. API đối tác đang hoạt động. |
| **Postconditions** | Kết quả tra cứu được hiển thị. Lượt tra cứu được ghi nhận vào hệ thống thống kê. |

**Luồng chính:**

1. Người dùng truy cập trang chủ website.
2. Người dùng nhập biển số xe vào ô tìm kiếm (ví dụ: 51A-123.45).
3. Người dùng nhấn nút "Tra cứu".
4. Hệ thống kiểm tra định dạng biển số — nếu không hợp lệ, hiển thị thông báo lỗi ngay tại chỗ.
5. Hệ thống gửi yêu cầu tra cứu đến API đối tác.
6. Hệ thống nhận kết quả và hiển thị danh sách vi phạm hoặc thông báo "Không tìm thấy vi phạm".

**Luồng thay thế:**

- **[4a] Biển số không hợp lệ:** Hiển thị thông báo lỗi định dạng, người dùng sửa lại và thử lại.
- **[5a] API đối tác không phản hồi hoặc lỗi:** Hiển thị thông báo "Hệ thống đang bận, vui lòng thử lại sau ít phút". Ghi log lỗi.
- **[6a] Không có vi phạm:** Hiển thị thông báo tích cực "Biển số [51A-123.45] hiện không có vi phạm nào được ghi nhận."

---

#### UC02 — Xem chi tiết vi phạm

| Mục | Nội dung |
|-----|----------|
| **Mã UC** | UC02 |
| **Tên chức năng** | Xem chi tiết một vi phạm cụ thể |
| **Actor** | Khách vãng lai, Thành viên đã đăng ký |
| **Mô tả** | Từ danh sách kết quả tra cứu, người dùng xem thông tin đầy đủ của một vi phạm: thời gian, địa điểm, hành vi vi phạm, mức phạt dự kiến, đơn vị xử lý. |
| **Preconditions** | UC01 đã hoàn thành và có ít nhất một kết quả vi phạm. |
| **Postconditions** | Người dùng xem được toàn bộ thông tin vi phạm. |

**Luồng chính:**

1. Người dùng nhìn thấy danh sách kết quả sau khi tra cứu (UC01).
2. Người dùng click vào một vi phạm để xem chi tiết.
3. Hệ thống hiển thị trang chi tiết vi phạm gồm: ngày giờ vi phạm, địa điểm, hành vi vi phạm, biển số xe, mức phạt dự kiến, đơn vị cảnh sát phụ trách.
4. Người dùng đọc thông tin và có thể thực hiện các hành động tiếp theo (chia sẻ, lưu biển số theo dõi).

**Luồng thay thế:**

- **[2a] Dữ liệu chi tiết chưa có:** Hiển thị thông tin cơ bản hiện có, chú thích "Thông tin chi tiết đang được cập nhật".

---

#### UC03 — Chia sẻ kết quả tra cứu

| Mục | Nội dung |
|-----|----------|
| **Mã UC** | UC03 |
| **Tên chức năng** | Chia sẻ kết quả tra cứu |
| **Actor** | Khách vãng lai, Thành viên đã đăng ký |
| **Mô tả** | Người dùng có thể chia sẻ link kết quả tra cứu qua mạng xã hội hoặc copy đường dẫn để gửi cho người khác. |
| **Preconditions** | Đang ở trang kết quả tra cứu. |
| **Postconditions** | Link chia sẻ được tạo ra, người dùng copy hoặc đăng lên mạng xã hội thành công. |

**Luồng chính:**

1. Người dùng đang xem kết quả tra cứu.
2. Người dùng nhấn nút "Chia sẻ".
3. Hệ thống hiển thị các tuỳ chọn: copy link, chia sẻ Facebook, chia sẻ Zalo.
4. Người dùng chọn hình thức chia sẻ mong muốn.
5. Hệ thống thực hiện hành động tương ứng (mở trang chia sẻ hoặc copy link vào clipboard).

---

#### UC04 — Tra cứu nhiều biển số liên tiếp

| Mục | Nội dung |
|-----|----------|
| **Mã UC** | UC04 |
| **Tên chức năng** | Tra cứu nhiều biển số liên tiếp trong một phiên |
| **Actor** | Khách vãng lai, Thành viên đã đăng ký |
| **Mô tả** | Người dùng có thể tra cứu nhiều biển số trong cùng một lần truy cập mà không cần tải lại trang. Lịch sử tra cứu trong phiên hiện tại được hiển thị. |
| **Preconditions** | Người dùng đang ở trang tra cứu. |
| **Postconditions** | Người dùng tra cứu xong tất cả biển số cần kiểm tra. |

**Luồng chính:**

1. Người dùng tra cứu biển số đầu tiên (UC01).
2. Sau khi xem kết quả, người dùng nhấn "Tra cứu biển số khác" hoặc xoá ô nhập và nhập biển số mới.
3. Hệ thống thực hiện tra cứu mới.
4. Trang hiển thị kết quả mới; lịch sử tra cứu trong phiên vẫn được giữ ở phần bên dưới (hoặc tab riêng).
5. Người dùng có thể xem lại kết quả của biển số trước đó bất kỳ lúc nào trong phiên.

---

### Nhóm UC11–UC20: Quản lý tài khoản

---

#### UC11 — Đăng ký tài khoản

| Mục | Nội dung |
|-----|----------|
| **Mã UC** | UC11 |
| **Tên chức năng** | Đăng ký tài khoản thành viên |
| **Actor** | Khách vãng lai |
| **Mô tả** | Người dùng chưa có tài khoản tạo tài khoản mới bằng email và mật khẩu. Sau khi đăng ký, hệ thống gửi email xác nhận. |
| **Preconditions** | Người dùng chưa có tài khoản. Người dùng có địa chỉ email hợp lệ. |
| **Postconditions** | Tài khoản được tạo (ở trạng thái chờ xác nhận). Email xác nhận được gửi đi. |

**Luồng chính:**

1. Người dùng nhấn nút "Đăng ký" trên thanh điều hướng.
2. Hệ thống hiển thị form đăng ký yêu cầu: họ tên, địa chỉ email, mật khẩu, xác nhận mật khẩu.
3. Người dùng điền đầy đủ thông tin và nhấn "Tạo tài khoản".
4. Hệ thống kiểm tra: email chưa được dùng, mật khẩu đủ mạnh, hai ô mật khẩu khớp nhau.
5. Hệ thống tạo tài khoản và gửi email xác nhận đến địa chỉ email đã nhập.
6. Hệ thống hiển thị thông báo "Vui lòng kiểm tra hộp thư và xác nhận địa chỉ email của bạn."
7. Người dùng nhấn link xác nhận trong email — tài khoản được kích hoạt.

**Luồng thay thế:**

- **[4a] Email đã được đăng ký:** Hiển thị lỗi "Địa chỉ email này đã có tài khoản. Bạn có muốn đăng nhập hoặc lấy lại mật khẩu?"
- **[4b] Mật khẩu không đủ mạnh:** Hiển thị yêu cầu cụ thể (tối thiểu 8 ký tự, có chữ hoa/thường/số).
- **[7a] Link xác nhận hết hạn (sau 24 giờ):** Hiển thị trang thông báo và nút "Gửi lại email xác nhận".

---

#### UC12 — Đăng nhập

| Mục | Nội dung |
|-----|----------|
| **Mã UC** | UC12 |
| **Tên chức năng** | Đăng nhập vào tài khoản |
| **Actor** | Thành viên đã đăng ký |
| **Mô tả** | Người dùng đăng nhập bằng email và mật khẩu để truy cập các chức năng dành riêng cho thành viên. |
| **Preconditions** | Người dùng đã có tài khoản và email đã được xác nhận. |
| **Postconditions** | Người dùng đăng nhập thành công, được chuyển về trang trước đó hoặc trang chủ. |

**Luồng chính:**

1. Người dùng nhấn nút "Đăng nhập".
2. Hệ thống hiển thị form đăng nhập (email, mật khẩu).
3. Người dùng nhập thông tin và nhấn "Đăng nhập".
4. Hệ thống xác minh email và mật khẩu.
5. Đăng nhập thành công — hệ thống tạo phiên làm việc (session) và chuyển người dùng về trang chủ hoặc trang họ muốn vào.

**Luồng thay thế:**

- **[4a] Sai email hoặc mật khẩu:** Hiển thị lỗi chung "Email hoặc mật khẩu không đúng" (không tiết lộ cái nào sai để tránh rò rỉ thông tin).
- **[4b] Tài khoản bị khoá:** Hiển thị thông báo "Tài khoản của bạn đã bị tạm khóa. Vui lòng liên hệ hỗ trợ."
- **[4c] Nhập sai quá 5 lần:** Khóa đăng nhập tạm thời 15 phút và hiển thị thông báo.

---

#### UC13 — Đăng xuất

| Mục | Nội dung |
|-----|----------|
| **Mã UC** | UC13 |
| **Tên chức năng** | Đăng xuất khỏi tài khoản |
| **Actor** | Thành viên đã đăng ký |
| **Mô tả** | Người dùng kết thúc phiên làm việc và đăng xuất khỏi hệ thống. |
| **Preconditions** | Người dùng đang đăng nhập. |
| **Postconditions** | Phiên làm việc bị huỷ. Người dùng trở về trạng thái khách vãng lai. |

**Luồng chính:**

1. Người dùng nhấn vào avatar/tên tài khoản ở góc trên phải.
2. Chọn "Đăng xuất" từ menu.
3. Hệ thống huỷ phiên làm việc và xoá cookie đăng nhập.
4. Người dùng được chuyển về trang chủ ở trạng thái chưa đăng nhập.

---

#### UC14 — Quên mật khẩu / Reset mật khẩu

| Mục | Nội dung |
|-----|----------|
| **Mã UC** | UC14 |
| **Tên chức năng** | Lấy lại mật khẩu khi quên |
| **Actor** | Thành viên đã đăng ký |
| **Mô tả** | Người dùng quên mật khẩu có thể yêu cầu hệ thống gửi link đặt lại mật khẩu qua email. |
| **Preconditions** | Người dùng có tài khoản hợp lệ. |
| **Postconditions** | Mật khẩu được đặt lại thành công. Người dùng có thể đăng nhập bằng mật khẩu mới. |

**Luồng chính:**

1. Người dùng nhấn "Quên mật khẩu?" trên trang đăng nhập.
2. Hệ thống hiển thị form yêu cầu nhập địa chỉ email.
3. Người dùng nhập email và nhấn "Gửi link đặt lại".
4. Hệ thống kiểm tra email có tồn tại trong hệ thống không.
5. Hệ thống gửi email chứa link đặt lại mật khẩu (có thời hạn 1 giờ).
6. Người dùng nhấn link trong email, được chuyển đến trang đặt mật khẩu mới.
7. Người dùng nhập mật khẩu mới và xác nhận.
8. Hệ thống cập nhật mật khẩu và tự động đăng nhập cho người dùng.

**Luồng thay thế:**

- **[4a] Email không tồn tại trong hệ thống:** Vẫn hiển thị thông báo "Nếu email tồn tại, chúng tôi sẽ gửi link đặt lại" (không tiết lộ email có/không có tài khoản).
- **[6a] Link hết hạn hoặc đã dùng:** Hiển thị thông báo và nút "Yêu cầu link mới".

---

#### UC15 — Cập nhật thông tin cá nhân

| Mục | Nội dung |
|-----|----------|
| **Mã UC** | UC15 |
| **Tên chức năng** | Cập nhật thông tin tài khoản |
| **Actor** | Thành viên đã đăng ký |
| **Mô tả** | Người dùng cập nhật họ tên, hoặc đổi mật khẩu. |
| **Preconditions** | Người dùng đang đăng nhập. |
| **Postconditions** | Thông tin tài khoản được cập nhật. |

**Luồng chính:**

1. Người dùng vào trang "Tài khoản của tôi" hoặc "Cài đặt".
2. Hệ thống hiển thị thông tin hiện tại: họ tên, email (chỉ đọc), tuỳ chọn đổi mật khẩu.
3. Người dùng chỉnh sửa thông tin mong muốn.
4. Nếu đổi mật khẩu: người dùng nhập mật khẩu hiện tại, mật khẩu mới và xác nhận mật khẩu mới.
5. Người dùng nhấn "Lưu thay đổi".
6. Hệ thống xác minh và lưu — hiển thị thông báo "Cập nhật thành công".

**Luồng thay thế:**

- **[4a] Mật khẩu hiện tại sai:** Hiển thị lỗi "Mật khẩu hiện tại không đúng".

---

### Nhóm UC21–UC30: Quản lý biển số xe

---

#### UC21 — Thêm biển số vào danh sách theo dõi

| Mục | Nội dung |
|-----|----------|
| **Mã UC** | UC21 |
| **Tên chức năng** | Thêm biển số xe vào danh sách theo dõi |
| **Actor** | Thành viên đã đăng ký |
| **Mô tả** | Thành viên thêm biển số xe vào danh sách cá nhân để hệ thống tự động theo dõi và thông báo khi có vi phạm mới. |
| **Preconditions** | Người dùng đang đăng nhập. Số biển số trong danh sách chưa đạt giới hạn tối đa (ví dụ: 10 biển số). |
| **Postconditions** | Biển số được thêm vào danh sách theo dõi của người dùng. |

**Luồng chính:**

1. Người dùng vào trang "Biển số của tôi".
2. Người dùng nhấn nút "Thêm biển số".
3. Hệ thống hiển thị form nhập biển số và ô đặt tên gợi nhớ (tuỳ chọn, ví dụ: "Xe máy của anh Hai").
4. Người dùng nhập biển số và nhấn "Thêm".
5. Hệ thống kiểm tra định dạng biển số hợp lệ và biển số chưa có trong danh sách.
6. Biển số được thêm thành công và hiển thị trong danh sách.

**Luồng thay thế:**

- **[5a] Biển số đã có trong danh sách:** Hiển thị thông báo "Biển số này đã có trong danh sách theo dõi của bạn".
- **[5b] Đã đạt giới hạn:** Thông báo giới hạn và gợi ý xoá biển số không cần thiết.

---

#### UC22 — Xóa biển số khỏi danh sách

| Mục | Nội dung |
|-----|----------|
| **Mã UC** | UC22 |
| **Tên chức năng** | Xóa biển số khỏi danh sách theo dõi |
| **Actor** | Thành viên đã đăng ký |
| **Mô tả** | Thành viên xóa một biển số khỏi danh sách theo dõi khi không còn nhu cầu. |
| **Preconditions** | Người dùng đang đăng nhập. Biển số tồn tại trong danh sách. |
| **Postconditions** | Biển số bị xóa. Hệ thống dừng theo dõi và không gửi thông báo cho biển số đó nữa. |

**Luồng chính:**

1. Người dùng vào trang "Biển số của tôi".
2. Người dùng nhấn nút "Xóa" bên cạnh biển số muốn xóa.
3. Hệ thống hiển thị hộp thoại xác nhận "Bạn có chắc muốn xóa biển số [51A-123.45]?"
4. Người dùng xác nhận.
5. Biển số bị xóa khỏi danh sách.

**Luồng thay thế:**

- **[4a] Người dùng huỷ:** Đóng hộp thoại, không thay đổi gì.

---

#### UC23 — Đặt tên / Nickname cho biển số

| Mục | Nội dung |
|-----|----------|
| **Mã UC** | UC23 |
| **Tên chức năng** | Đặt tên gợi nhớ cho biển số xe |
| **Actor** | Thành viên đã đăng ký |
| **Mô tả** | Thành viên đặt tên thân mật cho biển số để dễ nhận biết (ví dụ: "Xe máy con gái", "Ô tô công ty"). |
| **Preconditions** | Biển số đã có trong danh sách theo dõi. |
| **Postconditions** | Tên gợi nhớ được lưu và hiển thị kèm biển số. |

**Luồng chính:**

1. Trong trang "Biển số của tôi", người dùng nhấn biểu tượng chỉnh sửa bên cạnh biển số.
2. Ô tên gợi nhớ chuyển sang chế độ chỉnh sửa.
3. Người dùng nhập tên mong muốn (tối đa 50 ký tự).
4. Người dùng nhấn "Lưu".
5. Tên gợi nhớ được cập nhật và hiển thị trong danh sách.

---

#### UC24 — Xem danh sách biển số đang theo dõi

| Mục | Nội dung |
|-----|----------|
| **Mã UC** | UC24 |
| **Tên chức năng** | Xem danh sách biển số đang theo dõi |
| **Actor** | Thành viên đã đăng ký |
| **Mô tả** | Thành viên xem toàn bộ danh sách biển số đang theo dõi cùng trạng thái vi phạm gần nhất. |
| **Preconditions** | Người dùng đang đăng nhập. |
| **Postconditions** | Người dùng thấy toàn bộ danh sách và có thể thực hiện các thao tác quản lý. |

**Luồng chính:**

1. Người dùng vào trang "Biển số của tôi" từ menu tài khoản.
2. Hệ thống hiển thị danh sách tất cả biển số đang theo dõi.
3. Mỗi biển số hiển thị: tên gợi nhớ (nếu có), biển số, lần kiểm tra cuối, số vi phạm chưa xử lý.
4. Người dùng có thể nhấn vào bất kỳ biển số nào để tra cứu ngay (UC01).

---

### Nhóm UC31–UC40: Thông báo

---

#### UC31 — Đăng ký nhận thông báo qua email (không cần tài khoản)

| Mục | Nội dung |
|-----|----------|
| **Mã UC** | UC31 |
| **Tên chức năng** | Đăng ký nhận email thông báo vi phạm mới |
| **Actor** | Khách vãng lai |
| **Mô tả** | Khách vãng lai sau khi tra cứu có thể để lại email để nhận thông báo khi biển số đó có vi phạm mới — không cần tạo tài khoản. |
| **Preconditions** | Người dùng vừa tra cứu biển số (UC01). |
| **Postconditions** | Email và biển số được lưu vào danh sách thông báo. Email xác nhận được gửi đi. |

**Luồng chính:**

1. Sau khi hiển thị kết quả tra cứu, hệ thống gợi ý "Nhận thông báo khi có vi phạm mới — nhập email của bạn".
2. Người dùng nhập địa chỉ email và nhấn "Đăng ký".
3. Hệ thống kiểm tra định dạng email hợp lệ.
4. Hệ thống gửi email xác nhận đến địa chỉ đã nhập (chứa link confirm và link huỷ đăng ký).
5. Người dùng nhấn link xác nhận trong email.
6. Hệ thống kích hoạt đăng ký và hiển thị trang "Đăng ký thành công".

**Luồng thay thế:**

- **[3a] Email không hợp lệ:** Hiển thị lỗi ngay tại ô nhập.
- **[2a] Email đã đăng ký cho biển số này:** Thông báo "Email này đã đăng ký theo dõi biển số đó rồi".

---

#### UC32 — Hủy đăng ký thông báo

| Mục | Nội dung |
|-----|----------|
| **Mã UC** | UC32 |
| **Tên chức năng** | Hủy đăng ký nhận email thông báo |
| **Actor** | Khách vãng lai, Thành viên đã đăng ký |
| **Mô tả** | Người dùng hủy đăng ký nhận thông báo qua link trong email hoặc trong cài đặt tài khoản. |
| **Preconditions** | Người dùng đang có đăng ký nhận thông báo. |
| **Postconditions** | Đăng ký thông báo bị hủy. Không gửi email thông báo về biển số đó nữa. |

**Luồng chính:**

1. Người dùng nhấn link "Hủy đăng ký" ở cuối email thông báo (hoặc vào cài đặt tài khoản).
2. Hệ thống hiển thị trang xác nhận hủy, cho biết biển số và email cụ thể.
3. Người dùng nhấn "Xác nhận hủy đăng ký".
4. Hệ thống ghi nhận và không gửi thông báo cho địa chỉ email đó nữa.
5. Hiển thị thông báo "Bạn đã hủy đăng ký thành công".

---

#### UC33 — Cài đặt tần suất thông báo

| Mục | Nội dung |
|-----|----------|
| **Mã UC** | UC33 |
| **Tên chức năng** | Cài đặt tần suất nhận email thông báo |
| **Actor** | Thành viên đã đăng ký |
| **Mô tả** | Thành viên chọn tần suất nhận email: ngay khi phát hiện vi phạm mới, hàng ngày, hoặc hàng tuần. |
| **Preconditions** | Người dùng đang đăng nhập và có ít nhất một biển số theo dõi. |
| **Postconditions** | Tần suất thông báo được cập nhật. |

**Luồng chính:**

1. Người dùng vào trang "Cài đặt thông báo" trong tài khoản.
2. Hệ thống hiển thị tùy chọn tần suất hiện tại.
3. Người dùng chọn tần suất mong muốn: "Ngay khi phát hiện" / "Tổng hợp hàng ngày" / "Tổng hợp hàng tuần".
4. Người dùng nhấn "Lưu".
5. Hệ thống cập nhật cài đặt.

---

#### UC34 — [System] Kiểm tra vi phạm mới và gửi email thông báo

| Mục | Nội dung |
|-----|----------|
| **Mã UC** | UC34 |
| **Tên chức năng** | Tự động kiểm tra vi phạm mới và gửi thông báo |
| **Actor** | Hệ thống tự động (Cron Job) |
| **Mô tả** | Tác vụ tự động chạy định kỳ: lấy danh sách tất cả biển số đang được theo dõi, tra cứu vi phạm mới, và gửi email thông báo đến người đăng ký. |
| **Preconditions** | Có ít nhất một biển số đang được theo dõi. Dịch vụ email hoạt động bình thường. |
| **Postconditions** | Email thông báo được gửi đến đúng người, đúng biển số có vi phạm mới. |

**Luồng chính:**

1. Cron Job kích hoạt theo lịch định sẵn (ví dụ: mỗi 6 giờ).
2. Hệ thống lấy danh sách tất cả biển số đang được theo dõi.
3. Với mỗi biển số, hệ thống gọi API tra cứu để lấy dữ liệu vi phạm mới nhất.
4. Hệ thống so sánh với dữ liệu lần kiểm tra trước — xác định vi phạm mới (nếu có).
5. Với biển số có vi phạm mới: hệ thống gửi email thông báo đến người đăng ký (theo cài đặt tần suất của từng người).
6. Hệ thống ghi nhận kết quả kiểm tra và thời gian chạy vào log.

**Luồng thay thế:**

- **[3a] API đối tác lỗi cho một biển số:** Bỏ qua biển số đó, thử lại ở chu kỳ tiếp theo. Ghi log lỗi.
- **[5a] Gửi email thất bại:** Thử lại tối đa 3 lần. Nếu vẫn thất bại, ghi log cảnh báo.

---

### Nhóm UC41–UC50: Blog & Content

---

#### UC41 — Xem danh sách bài viết blog

| Mục | Nội dung |
|-----|----------|
| **Mã UC** | UC41 |
| **Tên chức năng** | Xem danh sách bài viết blog |
| **Actor** | Khách vãng lai, Thành viên đã đăng ký |
| **Mô tả** | Người dùng xem danh sách bài viết blog có thể lọc theo danh mục. |
| **Preconditions** | Có ít nhất một bài viết đã đăng. |
| **Postconditions** | Người dùng thấy danh sách bài viết và có thể chọn đọc. |

**Luồng chính:**

1. Người dùng vào trang Blog từ menu.
2. Hệ thống hiển thị danh sách bài viết mới nhất (tiêu đề, ảnh đại diện, tóm tắt ngắn, ngày đăng).
3. Người dùng có thể lọc theo danh mục (ví dụ: Luật giao thông, Bảo hiểm xe, Mẹo lái xe).
4. Người dùng nhấn vào bài viết muốn đọc.

---

#### UC42 — Xem chi tiết bài viết

| Mục | Nội dung |
|-----|----------|
| **Mã UC** | UC42 |
| **Tên chức năng** | Đọc chi tiết bài viết blog |
| **Actor** | Khách vãng lai, Thành viên đã đăng ký |
| **Mô tả** | Người dùng đọc toàn bộ nội dung một bài viết. |
| **Preconditions** | Bài viết đang ở trạng thái đã đăng (published). |
| **Postconditions** | Người dùng đọc xong nội dung. Lượt xem bài viết tăng lên 1. |

**Luồng chính:**

1. Người dùng nhấn vào bài viết từ danh sách (UC41) hoặc từ kết quả tìm kiếm.
2. Hệ thống tải và hiển thị toàn bộ nội dung bài viết.
3. Trang bài viết hiển thị: tiêu đề, tác giả, ngày đăng, nội dung, các bài viết liên quan.
4. Người dùng đọc nội dung. Có thể chia sẻ bài viết qua mạng xã hội.

---

#### UC43 — Tìm kiếm bài viết

| Mục | Nội dung |
|-----|----------|
| **Mã UC** | UC43 |
| **Tên chức năng** | Tìm kiếm bài viết theo từ khóa |
| **Actor** | Khách vãng lai, Thành viên đã đăng ký |
| **Mô tả** | Người dùng nhập từ khóa để tìm kiếm bài viết liên quan. |
| **Preconditions** | Có bài viết đã đăng trong hệ thống. |
| **Postconditions** | Hiển thị danh sách bài viết khớp với từ khóa. |

**Luồng chính:**

1. Người dùng nhập từ khóa vào ô tìm kiếm blog.
2. Hệ thống tìm kiếm trong tiêu đề và nội dung bài viết.
3. Hiển thị danh sách kết quả phù hợp, sắp xếp theo độ liên quan.
4. Nếu không có kết quả: hiển thị thông báo "Không tìm thấy bài viết nào phù hợp" và gợi ý từ khóa khác.

---

#### UC44 — [Admin] Tạo bài viết mới

| Mục | Nội dung |
|-----|----------|
| **Mã UC** | UC44 |
| **Tên chức năng** | Tạo và đăng bài viết mới |
| **Actor** | Admin |
| **Mô tả** | Admin viết và xuất bản bài viết mới trên blog. |
| **Preconditions** | Admin đang đăng nhập vào giao diện quản trị. |
| **Postconditions** | Bài viết được lưu và (nếu xuất bản) hiển thị công khai. |

**Luồng chính:**

1. Admin vào phần quản lý bài viết và nhấn "Tạo bài viết mới".
2. Hệ thống hiển thị form soạn thảo: tiêu đề, nội dung (rich text editor), danh mục, ảnh đại diện, thẻ SEO.
3. Admin điền nội dung và có thể lưu nháp (Draft) hoặc xuất bản ngay (Published).
4. Nếu xuất bản: bài viết hiển thị công khai trên trang blog.

---

#### UC45 — [Admin] Chỉnh sửa bài viết

| Mục | Nội dung |
|-----|----------|
| **Mã UC** | UC45 |
| **Tên chức năng** | Chỉnh sửa bài viết đã tồn tại |
| **Actor** | Admin |
| **Mô tả** | Admin cập nhật nội dung, tiêu đề hoặc thông tin của bài viết đã có. |
| **Preconditions** | Admin đang đăng nhập. Bài viết tồn tại trong hệ thống. |
| **Postconditions** | Bài viết được cập nhật với nội dung mới. |

**Luồng chính:**

1. Admin tìm bài viết cần sửa trong danh sách quản lý.
2. Nhấn "Chỉnh sửa".
3. Hệ thống tải bài viết vào form soạn thảo.
4. Admin chỉnh sửa nội dung và nhấn "Lưu thay đổi".
5. Hệ thống cập nhật bài viết.

---

#### UC46 — [Admin] Xóa / Ẩn bài viết

| Mục | Nội dung |
|-----|----------|
| **Mã UC** | UC46 |
| **Tên chức năng** | Xóa hoặc ẩn bài viết khỏi trang công khai |
| **Actor** | Admin |
| **Mô tả** | Admin có thể ẩn bài viết (không hiển thị công khai nhưng vẫn lưu trong hệ thống) hoặc xóa hoàn toàn. |
| **Preconditions** | Admin đang đăng nhập. Bài viết tồn tại. |
| **Postconditions** | Bài viết bị ẩn hoặc xóa vĩnh viễn. |

**Luồng chính:**

1. Admin tìm bài viết cần xóa/ẩn.
2. Chọn hành động "Ẩn" (chuyển về Draft) hoặc "Xóa vĩnh viễn".
3. Hệ thống yêu cầu xác nhận.
4. Admin xác nhận — hệ thống thực hiện hành động.

---

#### UC47 — [Admin] Quản lý danh mục bài viết

| Mục | Nội dung |
|-----|----------|
| **Mã UC** | UC47 |
| **Tên chức năng** | Tạo, sửa, xóa danh mục blog |
| **Actor** | Admin |
| **Mô tả** | Admin quản lý các danh mục phân loại bài viết (ví dụ: Luật giao thông, Bảo hiểm, Mẹo lái xe). |
| **Preconditions** | Admin đang đăng nhập. |
| **Postconditions** | Danh mục được cập nhật theo thay đổi của Admin. |

**Luồng chính:**

1. Admin vào phần "Quản lý danh mục" trong giao diện quản trị.
2. Thực hiện một trong các hành động: thêm danh mục mới (nhập tên + slug URL), sửa tên danh mục, xóa danh mục (nếu không còn bài viết nào thuộc danh mục đó).
3. Hệ thống cập nhật và hiển thị trên trang blog công khai.

---

### Nhóm UC51–UC60: Monetization (Kiếm tiền)

---

#### UC51 — Xem và click affiliate link Shopee

| Mục | Nội dung |
|-----|----------|
| **Mã UC** | UC51 |
| **Tên chức năng** | Xem và click liên kết affiliate Shopee |
| **Actor** | Khách vãng lai, Thành viên đã đăng ký |
| **Mô tả** | Hệ thống hiển thị các liên kết sản phẩm Shopee liên quan (phụ kiện xe, đồ đi đường) trên trang kết quả tra cứu hoặc blog. Khi người dùng click, Shopee ghi nhận và trả hoa hồng. |
| **Preconditions** | Hệ thống đã cấu hình Shopee Affiliate. |
| **Postconditions** | Click được ghi nhận bởi hệ thống affiliate Shopee. |

**Luồng chính:**

1. Người dùng xem trang kết quả tra cứu hoặc bài viết blog.
2. Hệ thống hiển thị khối "Gợi ý sản phẩm" với liên kết Shopee.
3. Người dùng nhấn vào sản phẩm.
4. Người dùng được chuyển đến trang sản phẩm trên Shopee (mở tab mới).
5. Click được ghi nhận vào hệ thống thống kê nội bộ và hệ thống Shopee Affiliate.

---

#### UC52 — Xem banner quảng cáo

| Mục | Nội dung |
|-----|----------|
| **Mã UC** | UC52 |
| **Tên chức năng** | Hiển thị banner quảng cáo |
| **Actor** | Khách vãng lai, Thành viên đã đăng ký |
| **Mô tả** | Banner quảng cáo được hiển thị tại các vị trí quy định trên trang web (header, sidebar, giữa bài viết). Mỗi lượt hiển thị và click được tính doanh thu. |
| **Preconditions** | Hệ thống đã tích hợp mạng quảng cáo. |
| **Postconditions** | Lượt hiển thị (impression) và lượt click được ghi nhận. |

**Luồng chính:**

1. Người dùng truy cập bất kỳ trang nào trên website.
2. Hệ thống tải banner quảng cáo từ mạng QC (Google AdSense hoặc tương tự) vào các vị trí định sẵn.
3. Banner được hiển thị cho người dùng.
4. Nếu người dùng click vào banner: được chuyển đến trang của nhà quảng cáo (tab mới), click được tính tiền.

---

#### UC53 — Xem trang so sánh bảo hiểm xe

| Mục | Nội dung |
|-----|----------|
| **Mã UC** | UC53 |
| **Tên chức năng** | Xem trang so sánh và giới thiệu bảo hiểm xe |
| **Actor** | Khách vãng lai, Thành viên đã đăng ký |
| **Mô tả** | Trang chuyên biệt giới thiệu các gói bảo hiểm xe cơ giới: bảo hiểm bắt buộc, bảo hiểm thân vỏ, bảo hiểm tai nạn. Có so sánh giá và liên kết đến đối tác bảo hiểm. |
| **Preconditions** | Không có. |
| **Postconditions** | Người dùng đọc thông tin bảo hiểm, có thể điền form tư vấn (UC54). |

**Luồng chính:**

1. Người dùng vào trang "Bảo hiểm xe" từ menu hoặc banner.
2. Hệ thống hiển thị nội dung so sánh bảo hiểm: loại bảo hiểm, quyền lợi, mức phí tham khảo, đơn vị cung cấp.
3. Người dùng tìm hiểu và có thể nhấn "Nhận tư vấn" để chuyển sang UC54.

---

#### UC54 — Click / Điền form tư vấn bảo hiểm

| Mục | Nội dung |
|-----|----------|
| **Mã UC** | UC54 |
| **Tên chức năng** | Đăng ký nhận tư vấn bảo hiểm |
| **Actor** | Khách vãng lai, Thành viên đã đăng ký |
| **Mô tả** | Người dùng để lại thông tin để nhận tư vấn từ đối tác bảo hiểm. Đây là nguồn doanh thu từ lead generation (mỗi lead hợp lệ được trả phí). |
| **Preconditions** | Người dùng đang ở trang bảo hiểm (UC53). |
| **Postconditions** | Thông tin khách hàng tiềm năng được gửi đến đối tác bảo hiểm. |

**Luồng chính:**

1. Người dùng nhấn "Nhận tư vấn miễn phí".
2. Hệ thống hiển thị form: họ tên, số điện thoại, loại xe, loại bảo hiểm quan tâm.
3. Người dùng điền thông tin và nhấn "Gửi yêu cầu".
4. Hệ thống lưu thông tin và gửi đến đối tác bảo hiểm qua API hoặc email.
5. Hiển thị thông báo "Chúng tôi sẽ liên hệ bạn trong vòng 24 giờ".

---

#### UC55 — Xem trang đặt lịch bảo dưỡng / đăng kiểm

| Mục | Nội dung |
|-----|----------|
| **Mã UC** | UC55 |
| **Tên chức năng** | Xem trang giới thiệu dịch vụ bảo dưỡng và đăng kiểm |
| **Actor** | Khách vãng lai, Thành viên đã đăng ký |
| **Mô tả** | Trang giới thiệu dịch vụ bảo dưỡng xe và hỗ trợ đặt lịch đăng kiểm xe (thông qua đối tác). |
| **Preconditions** | Không có. |
| **Postconditions** | Người dùng xem thông tin dịch vụ, có thể đặt lịch (UC56). |

**Luồng chính:**

1. Người dùng vào trang "Bảo dưỡng & Đăng kiểm".
2. Hệ thống hiển thị: thông tin đăng kiểm xe (chu kỳ, quy trình), gợi ý dịch vụ bảo dưỡng định kỳ, danh sách đối tác garage/trung tâm đăng kiểm.
3. Người dùng tìm hiểu và có thể đặt lịch (UC56).

---

#### UC56 — Click / Điền form đặt lịch bảo dưỡng

| Mục | Nội dung |
|-----|----------|
| **Mã UC** | UC56 |
| **Tên chức năng** | Đặt lịch bảo dưỡng hoặc đăng kiểm xe |
| **Actor** | Khách vãng lai, Thành viên đã đăng ký |
| **Mô tả** | Người dùng điền form đặt lịch — thông tin được gửi đến đối tác garage/trung tâm đăng kiểm. |
| **Preconditions** | Người dùng đang ở trang bảo dưỡng & đăng kiểm. |
| **Postconditions** | Lịch hẹn được ghi nhận và gửi đến đối tác. |

**Luồng chính:**

1. Người dùng nhấn "Đặt lịch ngay".
2. Form hiển thị: họ tên, số điện thoại, biển số xe, loại dịch vụ, ngày/giờ mong muốn, chọn đối tác gần nhất.
3. Người dùng điền và nhấn "Xác nhận đặt lịch".
4. Hệ thống gửi thông tin đến đối tác.
5. Người dùng nhận xác nhận: "Đặt lịch thành công, đối tác sẽ liên hệ xác nhận trong vòng 2 tiếng".

---

### Nhóm UC61–UC70: Admin & Analytics

---

#### UC61 — [Admin] Xem dashboard thống kê tổng quan

| Mục | Nội dung |
|-----|----------|
| **Mã UC** | UC61 |
| **Tên chức năng** | Xem bảng điều khiển thống kê tổng quan |
| **Actor** | Admin |
| **Mô tả** | Admin xem một trang tổng hợp các số liệu quan trọng: lượt truy cập, lượt tra cứu, số thành viên mới, doanh thu affiliate ước tính. |
| **Preconditions** | Admin đang đăng nhập vào giao diện quản trị. |
| **Postconditions** | Admin nắm được tình hình hoạt động tổng thể của website. |

**Luồng chính:**

1. Admin đăng nhập vào trang quản trị.
2. Trang chủ quản trị (Dashboard) hiển thị tự động các thẻ số liệu: tổng lượt tra cứu hôm nay/tuần/tháng, số thành viên mới, số lượt click affiliate, số email thông báo đã gửi.
3. Admin xem biểu đồ xu hướng theo thời gian.
4. Admin nhấn vào từng thẻ để xem báo cáo chi tiết.

---

#### UC62 — [Admin] Xem thống kê lượt tra cứu

| Mục | Nội dung |
|-----|----------|
| **Mã UC** | UC62 |
| **Tên chức năng** | Xem báo cáo lượt tra cứu |
| **Actor** | Admin |
| **Mô tả** | Admin xem chi tiết lượt tra cứu theo thời gian, biển số được tra cứu nhiều nhất, tỷ lệ có vi phạm. |
| **Preconditions** | Admin đang đăng nhập. |
| **Postconditions** | Admin có thể đưa ra quyết định dựa trên dữ liệu. |

**Luồng chính:**

1. Admin vào mục "Thống kê tra cứu".
2. Hệ thống hiển thị: biểu đồ lượt tra cứu theo ngày/tuần/tháng, top biển số được tra cứu nhiều, tỷ lệ "có vi phạm" / "không vi phạm".
3. Admin có thể lọc theo khoảng thời gian.
4. Admin có thể xuất dữ liệu ra file CSV (nếu cần).

---

#### UC63 — [Admin] Xem thống kê affiliate clicks & conversions

| Mục | Nội dung |
|-----|----------|
| **Mã UC** | UC63 |
| **Tên chức năng** | Xem báo cáo affiliate |
| **Actor** | Admin |
| **Mô tả** | Admin xem số lượt click vào affiliate link Shopee, số đơn hàng phát sinh (conversion), và doanh thu ước tính từ affiliate. |
| **Preconditions** | Admin đang đăng nhập. |
| **Postconditions** | Admin nắm được hiệu quả của kênh affiliate. |

**Luồng chính:**

1. Admin vào mục "Thống kê Affiliate".
2. Hệ thống hiển thị: tổng click, conversion rate, doanh thu ước tính, sản phẩm được click nhiều nhất.
3. Admin lọc theo khoảng thời gian hoặc loại sản phẩm.

---

#### UC64 — [Admin] Quản lý người dùng

| Mục | Nội dung |
|-----|----------|
| **Mã UC** | UC64 |
| **Tên chức năng** | Xem và quản lý danh sách thành viên |
| **Actor** | Admin |
| **Mô tả** | Admin xem danh sách thành viên đã đăng ký, tìm kiếm theo email, xem thông tin chi tiết, và có thể khóa/mở khóa tài khoản. |
| **Preconditions** | Admin đang đăng nhập. |
| **Postconditions** | Admin thực hiện được thao tác quản lý người dùng cần thiết. |

**Luồng chính:**

1. Admin vào mục "Quản lý người dùng".
2. Hệ thống hiển thị danh sách thành viên: email, ngày đăng ký, số biển số đang theo dõi, trạng thái tài khoản.
3. Admin tìm kiếm theo email hoặc lọc theo trạng thái.
4. Admin nhấn vào một thành viên để xem chi tiết.
5. Admin có thể khóa tài khoản (nếu vi phạm điều khoản) hoặc mở khóa.

---

#### UC65 — [Admin] Xem và quản lý đăng ký thông báo

| Mục | Nội dung |
|-----|----------|
| **Mã UC** | UC65 |
| **Tên chức năng** | Xem danh sách đăng ký nhận thông báo email |
| **Actor** | Admin |
| **Mô tả** | Admin xem toàn bộ danh sách email đã đăng ký nhận thông báo, bao gồm cả khách vãng lai và thành viên. Có thể xóa thủ công nếu cần. |
| **Preconditions** | Admin đang đăng nhập. |
| **Postconditions** | Admin nắm được tổng số thuê bao email của website. |

**Luồng chính:**

1. Admin vào mục "Quản lý thông báo".
2. Hệ thống hiển thị: tổng số đăng ký đang hoạt động, danh sách chi tiết (email, biển số, ngày đăng ký, trạng thái).
3. Admin có thể tìm kiếm, lọc và xóa thủ công nếu cần.

---

## 4. Yêu cầu phi chức năng

### 4.1 Hiệu năng (Performance)

| Chỉ tiêu | Mục tiêu |
|----------|----------|
| Thời gian phản hồi trang chủ | Dưới 2 giây (P95) |
| Thời gian tra cứu biển số | Dưới 3 giây (P95) — bao gồm cả thời gian gọi API đối tác |
| Thời gian tải trang blog | Dưới 1.5 giây (P95) |
| Khả năng chịu tải đồng thời | Tối thiểu 200 người dùng cùng lúc mà không giảm hiệu năng đáng kể |

> **Ghi chú:** Kết quả tra cứu sẽ được lưu tạm (cache) trong 30 phút để giảm tải cho API đối tác và tăng tốc độ phản hồi.

### 4.2 Tính sẵn sàng (Availability)

| Chỉ tiêu | Mục tiêu |
|----------|----------|
| Uptime hệ thống | Tối thiểu 99% mỗi tháng (~7 giờ downtime/tháng) |
| Bảo trì hệ thống | Thực hiện ngoài giờ cao điểm (0:00 – 6:00 sáng) |
| Xử lý sự cố API đối tác | Hiển thị thông báo thân thiện; không crash toàn bộ website |

### 4.3 Bảo mật (Security)

| Yêu cầu | Mô tả |
|---------|-------|
| Mã hóa kết nối | Toàn bộ website chạy HTTPS (SSL/TLS) |
| Bảo vệ mật khẩu | Mật khẩu được mã hóa một chiều (bcrypt), không bao giờ lưu dạng plaintext |
| Chống giả mạo biểu mẫu | Sử dụng CSRF token cho tất cả form |
| Giới hạn tốc độ | Rate limiting cho API tra cứu: tối đa 10 lần tra cứu/phút/IP |
| Bảo vệ dữ liệu người dùng | Chỉ lưu thông tin tối thiểu cần thiết (email, tên, biển số xe) |
| Phiên làm việc | Session tự động hết hạn sau 7 ngày không hoạt động |

### 4.4 SEO & Core Web Vitals

| Yêu cầu | Mục tiêu |
|---------|----------|
| Google Lighthouse Score | Tối thiểu 80/100 cho Performance, SEO, Accessibility |
| LCP (Largest Contentful Paint) | Dưới 2.5 giây |
| CLS (Cumulative Layout Shift) | Dưới 0.1 |
| FID / INP (tương tác) | Dưới 200ms |
| Sitemap & robots.txt | Có đầy đủ, cập nhật tự động khi thêm bài viết mới |
| URL thân thiện | `/tra-cuu`, `/blog/ten-bai-viet`, không dùng query string dài |
| Thẻ meta | Mỗi trang có tiêu đề và mô tả riêng biệt, tối ưu cho tìm kiếm |

### 4.5 Khả năng mở rộng (Scalability)

- Kiến trúc hệ thống (Monolith) cho phép nâng cấp server theo chiều dọc (vertical scaling) khi cần.
- Sử dụng Redis cache để giảm tải cơ sở dữ liệu.
- Cơ sở dữ liệu PostgreSQL có thể thiết lập replica đọc khi lưu lượng tăng.
- Tài nguyên tĩnh (ảnh, CSS, JS) được phân phối qua CDN.

---

## 5. Màn hình / Giao diện

### Danh sách màn hình

| STT | Tên màn hình | Đường dẫn (URL) | Mô tả |
|-----|-------------|----------------|-------|
| 1 | Trang chủ | `/` | Ô tra cứu biển số nổi bật, giới thiệu tính năng, bài viết nổi bật, affiliate banner |
| 2 | Trang kết quả tra cứu | `/tra-cuu?bien-so=51A-12345` | Hiển thị kết quả tra cứu, danh sách vi phạm, gợi ý đăng ký thông báo, sản phẩm affiliate |
| 3 | Trang chi tiết vi phạm | `/vi-pham/{id}` | Thông tin đầy đủ một vi phạm cụ thể |
| 4 | Trang đăng ký | `/dang-ky` | Form tạo tài khoản mới |
| 5 | Trang đăng nhập | `/dang-nhap` | Form đăng nhập |
| 6 | Trang quên mật khẩu | `/quen-mat-khau` | Form nhập email để reset mật khẩu |
| 7 | Trang đặt lại mật khẩu | `/dat-lai-mat-khau?token=...` | Form nhập mật khẩu mới |
| 8 | Trang tài khoản | `/tai-khoan` | Thông tin cá nhân, đổi mật khẩu |
| 9 | Trang biển số của tôi | `/tai-khoan/bien-so` | Danh sách biển số đang theo dõi, thêm/xóa/đặt tên |
| 10 | Trang cài đặt thông báo | `/tai-khoan/thong-bao` | Cài đặt tần suất nhận email |
| 11 | Trang xác nhận email | `/xac-nhan-email?token=...` | Xác nhận địa chỉ email sau đăng ký |
| 12 | Trang blog (danh sách) | `/blog` | Danh sách bài viết, lọc theo danh mục |
| 13 | Trang chi tiết bài viết | `/blog/{slug}` | Nội dung đầy đủ một bài viết |
| 14 | Trang tìm kiếm blog | `/blog/tim-kiem?q=...` | Kết quả tìm kiếm bài viết |
| 15 | Trang bảo hiểm xe | `/bao-hiem-xe` | So sánh gói bảo hiểm, form tư vấn |
| 16 | Trang bảo dưỡng & đăng kiểm | `/bao-duong-dang-kiem` | Thông tin dịch vụ, form đặt lịch |
| 17 | Trang hủy thông báo | `/huy-thong-bao?token=...` | Xác nhận hủy đăng ký nhận email |

### Màn hình Admin (giao diện quản trị riêng biệt, truy cập tại `/admin`)

| STT | Tên màn hình | Đường dẫn | Mô tả |
|-----|-------------|----------|-------|
| A1 | Dashboard Admin | `/admin` | Tổng quan số liệu |
| A2 | Quản lý bài viết | `/admin/bai-viet` | Danh sách, tạo, sửa, xóa bài viết |
| A3 | Soạn thảo bài viết | `/admin/bai-viet/tao-moi` | Editor rich text |
| A4 | Quản lý danh mục | `/admin/danh-muc` | CRUD danh mục blog |
| A5 | Thống kê tra cứu | `/admin/thong-ke/tra-cuu` | Báo cáo lượt tra cứu |
| A6 | Thống kê affiliate | `/admin/thong-ke/affiliate` | Báo cáo clicks và doanh thu |
| A7 | Quản lý người dùng | `/admin/nguoi-dung` | Danh sách, tìm kiếm, khóa/mở tài khoản |
| A8 | Quản lý thông báo | `/admin/thong-bao` | Danh sách đăng ký email |

---

## 6. Tích hợp bên ngoài

### 6.1 API Tra cứu phạt nguội (Đối tác)

| Mục | Mô tả |
|-----|-------|
| Mục đích | Lấy dữ liệu vi phạm giao thông theo biển số xe |
| Loại tích hợp | REST API (HTTP) |
| Dữ liệu nhận về | Danh sách vi phạm: thời gian, địa điểm, hành vi, đơn vị xử lý |
| Cơ chế cache | Kết quả tra cứu được lưu cache 30 phút để giảm chi phí và tăng tốc |
| Xử lý lỗi | Nếu API lỗi: hiển thị thông báo người dùng, ghi log, thử lại sau |
| Lưu ý | Đây là nguồn dữ liệu then chốt — cần có SLA rõ ràng với đối tác về uptime và giới hạn gọi API |

### 6.2 Shopee Affiliate

| Mục | Mô tả |
|-----|-------|
| Mục đích | Kiếm hoa hồng khi người dùng mua sản phẩm qua liên kết giới thiệu |
| Loại tích hợp | Liên kết affiliate tracking URL |
| Cơ chế | Khi người dùng click link, Shopee tracking cookie ghi nhận nguồn giới thiệu. Nếu mua hàng trong 7 ngày, hệ thống nhận hoa hồng. |
| Báo cáo | Truy cập qua Shopee Affiliate dashboard; dữ liệu click nội bộ lưu trong hệ thống |
| Lưu ý | Tuân thủ quy định công khai liên kết affiliate theo luật |

### 6.3 Dịch vụ gửi Email

| Mục | Mô tả |
|-----|-------|
| Mục đích | Gửi email xác nhận đăng ký, email reset mật khẩu, email thông báo vi phạm |
| Nhà cung cấp dự kiến | SendGrid hoặc SMTP server |
| Các loại email | Xác nhận tài khoản, reset mật khẩu, thông báo vi phạm mới, xác nhận đăng ký theo dõi |
| Lưu ý | Email thông báo vi phạm cần có link hủy đăng ký (unsubscribe) theo quy định chống spam |

### 6.4 Mạng quảng cáo (Ad Network)

| Mục | Mô tả |
|-----|-------|
| Mục đích | Hiển thị banner quảng cáo để kiếm doanh thu từ lượt xem và click |
| Nhà cung cấp dự kiến | Google AdSense hoặc mạng QC tương tự |
| Tích hợp | Nhúng đoạn mã JavaScript vào trang; quảng cáo tải tự động |
| Lưu ý | Không để quảng cáo ảnh hưởng đến Core Web Vitals và trải nghiệm người dùng |

### 6.5 Đối tác bảo hiểm và bảo dưỡng xe

| Mục | Mô tả |
|-----|-------|
| Mục đích | Gửi thông tin khách hàng tiềm năng (lead) đến đối tác để nhận phí giới thiệu |
| Tích hợp | Gửi dữ liệu form qua API hoặc email đến đối tác |
| Mô hình doanh thu | Cost per lead (CPL) — nhận phí cho mỗi lead hợp lệ |

---

## 7. Ràng buộc kỹ thuật

### 7.1 Công nghệ sử dụng

| Tầng | Công nghệ | Ghi chú |
|------|-----------|---------|
| **Giao diện người dùng** | Next.js (React) | Server-side rendering hỗ trợ SEO tốt |
| **Backend API** | .NET 8 (C#) — Monolith | Một ứng dụng API duy nhất xử lý tất cả chức năng |
| **Cơ sở dữ liệu chính** | PostgreSQL | Lưu trữ người dùng, biển số, bài viết, log |
| **Bộ nhớ đệm (Cache)** | Redis | Cache kết quả tra cứu, quản lý phiên làm việc |
| **Giao tiếp Frontend-Backend** | REST API (JSON) | |

### 7.2 Môi trường vận hành

| Môi trường | Mục đích |
|-----------|---------|
| **Development** | Môi trường phát triển cục bộ của developer |
| **Staging** | Môi trường kiểm thử trước khi triển khai chính thức |
| **Production** | Môi trường chạy thật phục vụ người dùng |

**Yêu cầu hạ tầng production:**
- Hosting có hỗ trợ .NET 8 và Node.js
- PostgreSQL database server
- Redis server
- Hỗ trợ HTTPS (SSL certificate)
- CDN cho tài nguyên tĩnh

### 7.3 Trình duyệt hỗ trợ

- Chrome, Firefox, Edge phiên bản mới nhất
- Safari (iOS và macOS) phiên bản mới nhất
- Giao diện tương thích màn hình điện thoại (mobile responsive)
- Không yêu cầu hỗ trợ Internet Explorer

---

## 8. Phụ lục

### 8.1 Bảng tóm tắt Use Cases

| Mã UC | Tên chức năng | Actor chính | Nhóm |
|-------|-------------|-------------|------|
| UC01 | Tra cứu phạt nguội theo biển số | Guest, User | Tra cứu |
| UC02 | Xem chi tiết vi phạm | Guest, User | Tra cứu |
| UC03 | Chia sẻ kết quả tra cứu | Guest, User | Tra cứu |
| UC04 | Tra cứu nhiều biển số liên tiếp | Guest, User | Tra cứu |
| UC11 | Đăng ký tài khoản | Guest | Tài khoản |
| UC12 | Đăng nhập | User | Tài khoản |
| UC13 | Đăng xuất | User | Tài khoản |
| UC14 | Quên mật khẩu / Reset password | User | Tài khoản |
| UC15 | Cập nhật thông tin cá nhân | User | Tài khoản |
| UC21 | Thêm biển số vào danh sách theo dõi | User | Biển số |
| UC22 | Xóa biển số khỏi danh sách | User | Biển số |
| UC23 | Đặt tên / Nickname cho biển số | User | Biển số |
| UC24 | Xem danh sách biển số đang theo dõi | User | Biển số |
| UC31 | Đăng ký nhận thông báo qua email | Guest | Thông báo |
| UC32 | Hủy đăng ký thông báo | Guest, User | Thông báo |
| UC33 | Cài đặt tần suất thông báo | User | Thông báo |
| UC34 | [System] Kiểm tra vi phạm mới & gửi email | System/Cron | Thông báo |
| UC41 | Xem danh sách bài viết blog | Guest, User | Blog |
| UC42 | Xem chi tiết bài viết | Guest, User | Blog |
| UC43 | Tìm kiếm bài viết | Guest, User | Blog |
| UC44 | [Admin] Tạo bài viết mới | Admin | Blog |
| UC45 | [Admin] Chỉnh sửa bài viết | Admin | Blog |
| UC46 | [Admin] Xóa / Ẩn bài viết | Admin | Blog |
| UC47 | [Admin] Quản lý danh mục bài viết | Admin | Blog |
| UC51 | Xem và click affiliate link Shopee | Guest, User | Monetization |
| UC52 | Xem banner quảng cáo | Guest, User | Monetization |
| UC53 | Xem trang so sánh bảo hiểm xe | Guest, User | Monetization |
| UC54 | Click / Điền form tư vấn bảo hiểm | Guest, User | Monetization |
| UC55 | Xem trang đặt lịch bảo dưỡng/đăng kiểm | Guest, User | Monetization |
| UC56 | Click / Điền form đặt lịch | Guest, User | Monetization |
| UC61 | [Admin] Xem dashboard thống kê | Admin | Admin |
| UC62 | [Admin] Xem số lượt tra cứu | Admin | Admin |
| UC63 | [Admin] Xem affiliate clicks & conversions | Admin | Admin |
| UC64 | [Admin] Quản lý người dùng | Admin | Admin |
| UC65 | [Admin] Xem/quản lý đăng ký thông báo | Admin | Admin |

### 8.2 Phân quyền theo Actor

| Chức năng | Guest | User | Admin |
|-----------|:-----:|:----:|:-----:|
| Tra cứu biển số | Có | Có | Có |
| Xem chi tiết vi phạm | Có | Có | Có |
| Chia sẻ kết quả | Có | Có | Có |
| Đăng ký nhận email thông báo | Có | Có | — |
| Đăng ký tài khoản | Có | — | — |
| Đăng nhập | — | Có | Có |
| Quản lý biển số theo dõi | — | Có | — |
| Cài đặt tần suất thông báo | — | Có | — |
| Cập nhật tài khoản | — | Có | — |
| Xem blog | Có | Có | Có |
| Tìm kiếm blog | Có | Có | Có |
| Viết / Sửa / Xóa bài viết | — | — | Có |
| Quản lý danh mục blog | — | — | Có |
| Xem dashboard thống kê | — | — | Có |
| Quản lý người dùng | — | — | Có |
| Quản lý đăng ký email | — | — | Có |

### 8.3 Glossary đầy đủ

| Thuật ngữ | Giải thích đầy đủ |
|-----------|------------------|
| **Phạt nguội** | Hình thức xử phạt vi phạm giao thông dựa trên hình ảnh/video từ hệ thống camera giám sát. Người vi phạm không bị giữ xe tại chỗ mà bị ghi nhận thông tin và phải tự tra cứu để nộp phạt. |
| **Biển số xe** | Tấm biển kim loại gắn trên xe cơ giới ghi mã số nhận dạng xe, do cơ quan công an cấp. Ví dụ: 51A-123.45 (TP.HCM), 29A-12345 (Hà Nội). |
| **CSGT** | Cảnh sát Giao thông — cơ quan thực thi pháp luật về giao thông đường bộ tại Việt Nam. |
| **Cache** | Bộ nhớ đệm tạm thời lưu kết quả đã tính toán để phục vụ lại nhanh hơn mà không cần xử lý lại. |
| **Redis** | Phần mềm lưu trữ dữ liệu trong bộ nhớ tốc độ cao, dùng làm cache cho hệ thống. |
| **PostgreSQL** | Hệ thống quản lý cơ sở dữ liệu quan hệ mã nguồn mở, mạnh mẽ và đáng tin cậy. |
| **Next.js** | Framework phát triển giao diện web dựa trên React, hỗ trợ render trang phía server để tối ưu SEO. |
| **.NET 8** | Nền tảng phát triển phần mềm của Microsoft, dùng để xây dựng backend API. |
| **Monolith** | Kiến trúc phần mềm trong đó toàn bộ chức năng nằm trong một ứng dụng duy nhất, trái với microservice (nhiều ứng dụng nhỏ độc lập). |
| **REST API** | Giao thức giao tiếp giữa ứng dụng qua HTTP, truyền dữ liệu dạng JSON. |
| **Affiliate** | Hình thức tiếp thị liên kết: giới thiệu người dùng đến mua hàng trên sàn thương mại điện tử và nhận hoa hồng khi có giao dịch thành công. |
| **Lead** | Thông tin liên lạc của khách hàng tiềm năng (tên, số điện thoại) đã điền form bày tỏ quan tâm đến một dịch vụ. |
| **CPL (Cost per Lead)** | Mô hình trả phí quảng cáo theo số lượng khách hàng tiềm năng thu được. |
| **CDN** | Mạng phân phối nội dung — hệ thống máy chủ phân tán giúp tải tài nguyên tĩnh nhanh hơn. |
| **SEO** | Tối ưu hóa công cụ tìm kiếm — các kỹ thuật giúp website xuất hiện cao hơn trên kết quả Google. |
| **Core Web Vitals** | Bộ chỉ số của Google đo lường trải nghiệm người dùng thực tế: tốc độ tải, độ ổn định bố cục, thời gian phản hồi tương tác. |
| **LCP** | Largest Contentful Paint — thời gian để phần tử lớn nhất trên trang được hiển thị. |
| **CLS** | Cumulative Layout Shift — đo mức độ bố cục trang bị xáo trộn trong quá trình tải. |
| **Session** | Phiên làm việc — trạng thái đăng nhập của người dùng được lưu trên máy chủ, xác định bằng cookie. |
| **CSRF** | Cross-Site Request Forgery — hình thức tấn công web; CSRF token là biện pháp ngăn chặn. |
| **Rate Limiting** | Giới hạn số lượng yêu cầu từ một địa chỉ IP trong khoảng thời gian nhất định để chống lạm dụng. |
| **Bcrypt** | Thuật toán mã hóa mật khẩu một chiều — không thể giải mã ngược, đảm bảo an toàn khi lưu trữ. |
| **Cron Job** | Tác vụ tự động được lên lịch chạy theo định kỳ (ví dụ: mỗi giờ, mỗi ngày) mà không cần con người kích hoạt. |
| **Slug** | Phần URL thân thiện được tạo từ tiêu đề, ví dụ: "luat-phat-nguoi-2024" từ "Luật Phạt Nguội 2024". |
| **Rich Text Editor** | Trình soạn thảo văn bản có đầy đủ định dạng (in đậm, in nghiêng, chèn ảnh...) tương tự Word trên trình duyệt. |
| **Uptime** | Tỉ lệ thời gian hệ thống hoạt động bình thường, không bị gián đoạn. |
| **SLA** | Service Level Agreement — cam kết chất lượng dịch vụ giữa nhà cung cấp và khách hàng. |

---

*Tài liệu này là bản draft v1.0. Mọi thay đổi cần được ghi nhận vào bảng lịch sử phiên bản.*

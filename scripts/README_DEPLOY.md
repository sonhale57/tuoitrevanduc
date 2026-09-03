# HƯỚNG DẪN TRIỂN KHAI VÀ CẤU HÌNH HỆ THỐNG (PRODUCTION)

Tài liệu này hướng dẫn cách cấu hình, bảo mật và triển khai hệ thống **Tuổi Trẻ Vạn Đức** trên môi trường Production.

---

## 1. Cấu Trúc Bản Đóng Gói (Release Bundle)

Chạy file kịch bản đóng gói tự động:
```cmd
scripts\package_production.bat
```
Hệ thống sẽ tự động build và xuất ra thư mục `release/` gồm:
1. `release/backend`: Mã nguồn Backend .NET 8 đã publish, sẵn sàng chạy ngay.
2. `release/frontend`: Bản tĩnh Frontend Vite (React) đã tối ưu, bao gồm các file chuyển hướng URL:
   - `web.config`: Chống lỗi 404 khi F5 trên IIS / Azure.
   - `.htaccess`: Chống lỗi 404 khi F5 trên Apache / cPanel.
   - `_redirects`: Chống lỗi 404 trên Netlify / Cloudflare Pages.
   - `vercel.json`: Chống lỗi 404 trên Vercel.

---

## 2. Toàn Bộ Cấu Hình Hệ Thống (Không Cần Sửa Mã Nguồn)

### A. Backend (`appsettings.json`)
File cấu hình nằm tại: `release/backend/appsettings.json` (hoặc `backend/TuoitreVanDuc.Api/appsettings.json` khi dev).

| Mục | Tham số | Giá trị mẫu | Giải thích |
| :--- | :--- | :--- | :--- |
| **ConnectionStrings** | `DefaultConnection` | `Server=...;Database=TuoitreVanDuc;...` | Chuỗi kết nối SQL Server |
| **Jwt** | `Secret` | `ChuoiKhoaBaoMatDaiToiThieu32KyTu...` | Khóa bí mật ký mã Token JWT |
| | `Issuer` | `TuoitreVanDucApi` | Định danh nguồn phát token |
| | `Audience` | `TuoitreVanDucFrontend` | Định danh ứng dụng nhận token |
| | `ExpiryInMinutes` | `1440` | Thời gian hết hạn token (phút) |
| **SePay** | `BankName` | `ACB` | Tên ngân hàng nhận chuyển khoản |
| | `AccountNumber` | `11130767` | Số tài khoản ngân hàng |
| | `AccountName` | `LE QUOC SON HA` | Tên chủ tài khoản thụ hưởng |
| | `WebhookSecret` | `34a5d7269246808454c245b7d106e90c` | Mã bí mật Webhook từ SePay |
| | `ApiKey` | `AK2VKXQTYAIM30JW8...` | API Key SePay |
| **Cors** | `AllowedOrigins` | `*` hoặc `https://tuoitrevanduc.vn` | Domain được phép gọi API |
| **Swagger** | `Enabled` | `true` | Cho phép truy cập Swagger UI để test API |
| **Uploads** | `MaxFileSizeMb` | `15` | Giới hạn dung lượng ảnh tải lên (MB) |
| | `AllowedExtensions` | `.jpg,.jpeg,.png,.webp,.gif,.svg` | Danh sách đuôi ảnh cho phép |

### B. Frontend (`.env`)
File cấu hình nằm tại: `frontend/.env` (tham khảo mẫu tại `frontend/.env.example`).

```env
# URL của Backend API (Thay thế bằng domain thật khi triển khai)
VITE_API_URL=https://api.tuoitrevanduc.vn/api

# Cấu hình hiển thị QR thanh toán SePay
VITE_SEPAY_BANK_NAME=ACB
VITE_SEPAY_ACCOUNT_NO=11130767
VITE_SEPAY_ACCOUNT_NAME=LE QUOC SON HA
```
> **Lưu ý:** Sau khi thay đổi file `.env`, bạn chỉ cần chạy lại lệnh build (`npm run build` hoặc `package_production.bat`) để áp dụng cấu hình mới.

---

## 3. Kiểm Tra Bảo Mật Đã Hoàn Thành (Security Check & Hardening)

Hệ thống đã được kiểm tra và xử lý các rủi ro bảo mật quan trọng:
1. **Chống Path Traversal (Xóa file tùy tiện):**
   - API `DELETE /api/media/{folder}/{fileName}` được khử ký tự thoát thư mục (`Path.GetFileName`), whitelist thư mục (`general`, `posts`, `community`) và kiểm tra đường dẫn tuyệt đối nằm bên trong `wwwroot/uploads`.
2. **Bảo mật SePay Webhook:**
   - Xác thực Header `Authorization: Apikey <Key>` hoặc `X-SePay-Secret` đối chiếu với cấu hình trong `appsettings.json`, ngăn chặn tấn công giả mạo giao dịch chuyển khoản.
3. **Giới hạn dung lượng và kiểm tra định dạng upload:**
   - Chỉ cho phép tải lên các định dạng ảnh hợp lệ (`.jpg`, `.jpeg`, `.png`, `.webp`, `.gif`, `.svg`) và giới hạn tối đa 15MB.
4. **Bổ sung Security Headers tiêu chuẩn:**
   - `X-Content-Type-Options: nosniff`
   - `X-Frame-Options: SAMEORIGIN`
   - `X-XSS-Protection: 1; mode=block`
   - `Referrer-Policy: strict-origin-when-cross-origin`
5. **Cập nhật thư viện xử lý ảnh:**
   - Nâng cấp `SixLabors.ImageSharp` lên phiên bản vá lỗi bảo mật cao (GHSA-2cmq-823j-5qj8).

---

## 4. Quyền Quản Trị & Kiểm Thử API Trên Swagger

1. **Truy cập Swagger:**
   - Đường dẫn Swagger: `http://<domain-cua-ban>/swagger`
   - Bật/tắt dễ dàng qua `"Swagger:Enabled": true/false` trong `appsettings.json`.
2. **Quyền Full Control (CRUD) cho Admin:**
   - Toàn bộ các API tạo, sửa, xóa danh mục, bài viết, trang tĩnh, khóa tu, đăng ký, album ảnh, playlist video, cài đặt hệ thống đều cho phép quyền `Admin` và `admin` kiểm soát hoàn toàn, không bị nghẽn `403 Forbidden`.
3. **Cách test API có yêu cầu phân quyền trên Swagger:**
   - Bước 1: Gọi API `POST /api/auth/login` với tài khoản quản trị để lấy chuỗi `token`.
   - Bước 2: Bấm nút **Authorize (hình chiếc ổ khóa màu xanh)** ở góc trên bên phải trang Swagger.
   - Bước 3: Dán chuỗi `Bearer <token>` vào ô Value và bấm **Authorize**. Giờ đây bạn có thể test mọi API sửa/xóa trực tiếp.

---

## 5. Giải Quyết Triệt Để Lỗi 404 Khi F5 (SPA Client Routing)

Khi người dùng đang ở đường dẫn như `/contact`, `/page/gioi-thieu`, `/register-retreat` và nhấn **F5 (Reload)**:
- **Trên Windows Server (IIS):** File `web.config` đã có sẵn trong bản build sẽ kích hoạt URL Rewrite chuyển mọi request về `/index.html`. *(Yêu cầu IIS đã cài module URL Rewrite)*.
- **Trên Linux VPS (Nginx):** Cấu hình `try_files $uri $uri/ /index.html;` (xem file mẫu [scripts/nginx.conf](file:///c:/Users/sonha/Documents/Workplaces/Projects/tuoitrevanduc/scripts/nginx.conf)).
- **Trên Apache:** File `.htaccess` đã được tạo tự động trong thư mục build.
- **Trên Vercel / Netlify:** File `vercel.json` và `_redirects` đã sẵn sàng.
- **Triển khai All-in-One (.NET Host):** Nếu chạy trực tiếp file `TuoitreVanDuc.Api.exe` với thư mục `wwwroot` chứa Frontend, tính năng `app.MapFallbackToFile("index.html")` trong code sẽ tự động trả về `index.html` cho mọi URL frontend.

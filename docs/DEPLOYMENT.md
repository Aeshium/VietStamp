# Triển khai Vercel — Phase 1A–1E và Phase 5 readiness

## Phạm vi hiện tại

Repository đã có cấu hình build Vite và SPA fallback trong `vercel.json`. Vercel Function tại `api/[...path].js` export Express app hiện có, không gọi `app.listen()`. Các API vẫn giữ nguyên URL `/api/...`; frontend production dùng API cùng origin, còn local development tiếp tục gọi `http://localhost:3000/api`.

## Cấu hình project

- Kết nối repository VietStamp với Vercel và đặt Root Directory là thư mục gốc repository.
- Giữ lệnh cài đặt/build/output theo `vercel.json`; lệnh cài đặt dùng lockfile riêng ở root, `client/` và `server/`.
- Dùng Vercel Node.js Functions mặc định.
- Rewrite `/api/...` chuyển mọi đường dẫn API, kể cả đường dẫn nhiều đoạn như `/api/auth/me`, vào Express catch-all Function và khôi phục URL gốc trước khi Express xử lý. Các route frontend được rewrite về `index.html`.
- Không xóa hoặc thay thế GitHub Pages workflow; GitHub Pages vẫn là static preview riêng.

## Environment, database và dữ liệu dùng chung

Preview và Production **cùng kết nối một Supabase Production database**. Dữ liệu không được cô lập; thao tác ghi từ Preview là thao tác trên Production. Chỉ dùng Preview để kiểm tra có kiểm soát, không thử thao tác phá hủy và không chạy thử seed.

Vercel Functions dùng Supabase shared transaction pooler và `DATABASE_POOL_MAX=1` cho mỗi Function instance. Đây không phải giới hạn tổng kết nối toàn hệ thống: Vercel có thể chạy nhiều instance. Xem [ENVIRONMENT.md](ENVIRONMENT.md) để biết biến môi trường cần cấu hình riêng trong Preview và Production. Không ghi database credentials hoặc session secrets vào repository.

Không chạy Drizzle migration, `db:push` hoặc seed tự động trong build/deploy. Migrations `0000`–`0005` đã được thử trên DB local mới, rồi áp dụng lên Supabase Production sau khi xác nhận backup. Seed nội dung chính thức cũng đã chạy theo transaction; không nhập users, sessions, dữ liệu thử nghiệm/community hay Storage objects. Những thao tác này không tự chạy khi deploy.

Migrations `0008_lazy_moon_knight.sql` và `0009_secret_chameleon.sql` bổ sung CMS cho Stories/Hidden Vietnam và chuyển dữ liệu mẫu hiện có sang PostgreSQL. Theo yêu cầu của người dùng, hai migration đã được áp dụng vào Supabase Production đang cấu hình theo đúng thứ tự. Đã xác minh bảng migration có 10 bản ghi, ba bảng nội dung tồn tại và backfill có 4 Stories cùng 4 Hidden Vietnam. Các migration không tự chạy trong build/deploy.

Người dùng đã báo `main` được deploy. GitHub ghi nhận deployment của `main` ở môi trường GitHub Pages; Vercel runtime chưa được xác minh. GitHub Pages chỉ phục vụ frontend tĩnh, không chạy Express Function `/api`.

## Chưa xác minh

- Đã thử `vercel dev --local`, nhưng CLI dừng trước khi khởi động vì Windows từ chối tạo symlink trong cache của Vercel (`EPERM`). Do đó chưa xác minh route runtime, body parsing hay session persistence qua Vercel.
- Chưa kiểm tra request thực tế qua Vercel routing, body parsing hay session persistence giữa các Function invocation.
- Kết nối Supabase Transaction Pooler đã được xác minh bằng truy vấn chỉ-đọc và migration/seed đã hoàn tất; Vercel Function vẫn chưa được xác minh kết nối tới database.
- Cookie Secure, same-origin CORS policy và Origin validation đã được triển khai; mới kiểm thử qua local runtime. Chưa xác minh các thuộc tính này trên Vercel.
- Rate limit đăng nhập/đăng ký dùng memory store theo từng Function instance, không có phối hợp toàn hệ thống.
- Supabase Storage client, private-bucket policy và file validation đã được chuẩn bị; chưa có bucket, upload route hoặc kết nối Storage thực tế. Bảng metadata `storage_assets` đã được tạo bởi migrations.
- Cấu hình build/deploy không tự chạy migration hoặc seed.

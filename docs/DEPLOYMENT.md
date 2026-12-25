# Triển khai Vercel — Phase 1A–1E và Phase 5 readiness

## Phạm vi hiện tại

Repository đã có cấu hình build Vite và SPA fallback trong `vercel.json`. Vercel Function tại `api/[...path].js` export Express app hiện có, không gọi `app.listen()`. Các API vẫn giữ nguyên URL `/api/...`; frontend production dùng API cùng origin, còn local development tiếp tục gọi `http://localhost:3000/api`.

## Cấu hình project

- Kết nối repository VietStamp với Vercel và đặt Root Directory là thư mục gốc repository.
- Giữ lệnh cài đặt/build/output theo `vercel.json`; lệnh cài đặt dùng lockfile riêng ở root, `client/` và `server/`.
- Dùng Vercel Node.js Functions mặc định.
- Các route frontend được rewrite về `index.html`; route `/api/...` được xử lý bởi Express Function.
- Không xóa hoặc thay thế GitHub Pages workflow; GitHub Pages vẫn là static preview riêng.

## Environment, database và dữ liệu dùng chung

Preview và Production **cùng kết nối một Supabase Production database**. Dữ liệu không được cô lập; thao tác ghi từ Preview là thao tác trên Production. Chỉ dùng Preview để kiểm tra có kiểm soát, không thử thao tác phá hủy và không chạy thử seed.

Vercel Functions dùng Supabase shared transaction pooler và `DATABASE_POOL_MAX=1` cho mỗi Function instance. Đây không phải giới hạn tổng kết nối toàn hệ thống: Vercel có thể chạy nhiều instance. Xem [ENVIRONMENT.md](ENVIRONMENT.md) để biết biến môi trường cần cấu hình riêng trong Preview và Production. Không ghi database credentials hoặc session secrets vào repository.

Không chạy Drizzle migration, `db:push` hoặc seed tự động trong build/deploy. Migration `0005_session_store.sql` bổ sung bảng PostgreSQL-backed session mà Vercel cần vì runtime deployment không tự tạo bảng. Migration đã được áp dụng và xác minh với bảng session local hiện có; chưa áp dụng lên Supabase. Mọi migration Production cần được kiểm tra trên PostgreSQL local trước, có backup và rollback plan, rồi mới được phê duyệt và thực hiện riêng. Chưa cấu hình Supabase/Vercel dashboard và chưa xác minh kết nối Supabase.

## Chưa xác minh

- Đã thử `vercel dev --local`, nhưng CLI dừng trước khi khởi động vì Windows từ chối tạo symlink trong cache của Vercel (`EPERM`). Do đó chưa xác minh route runtime qua Vercel; chưa triển khai hoặc liên kết project/domain.
- Chưa kiểm tra request thực tế qua Vercel routing, body parsing hay session persistence giữa các Function invocation.
- Chưa xác minh thông tin pooler thực tế của Supabase project hoặc kết nối từ Vercel.
- Cookie Secure, same-origin CORS policy và Origin validation đã được triển khai; mới kiểm thử qua local runtime. Chưa xác minh các thuộc tính này trên Vercel.
- Rate limit đăng nhập/đăng ký dùng memory store theo từng Function instance, không có phối hợp toàn hệ thống.
- Supabase Storage client, private-bucket policy, file validation và metadata migration đã được chuẩn bị; chưa có credential, bucket, upload route hoặc kết nối Storage thực tế.
- Cấu hình này không tự chạy migration/seed và không thay đổi Supabase.

# Kiến trúc

```text
client/  React + Vite + React Router + Context API
server/  Express REST API + Drizzle ORM + PostgreSQL + Supabase Storage foundation
api/     Vercel Function entrypoint chuyển tiếp tới Express app
```

Local frontend chạy tại `localhost:5173`, gọi API `localhost:3000/api` với `credentials: include`; root `npm run dev` vẫn khởi động cả frontend và backend. Khi build production, frontend gọi đường dẫn cùng origin `/api`, để Vercel route request đến Express Function. `vercel.json` build frontend từ Vite và fallback các route frontend về `index.html`. CORS chỉ bật cho Vite origin trong local; deployment dùng same-origin và không mở CORS cross-origin.

`api/[...path].js` export cùng Express app được dùng bởi `server/src/server.js`; không khởi tạo listener riêng trong Vercel Function. Express dùng session cookie HttpOnly, SameSite=Lax và store PostgreSQL (`connect-pg-simple`); cookie bật Secure khi chạy production/Vercel. Các request thay đổi dữ liệu phải có Origin đúng với origin của request; local cũng cho phép Vite origin. Không lưu credential trong LocalStorage.

Stories & Culture và Hidden Vietnam dùng dữ liệu chỉ đọc trong `shared/editorial-content.js`. Frontend dùng trực tiếp bộ dữ liệu này ở bản GitHub Pages; Express cung cấp cùng nội dung qua API khi chạy với backend. Nội dung chưa được lưu trong PostgreSQL hoặc quản lý qua CMS; đây là lựa chọn tạm thời cho phần khám phá công khai, không thêm migration hay seed vào database.

Thư viện và Nhật ký cá nhân là các trang yêu cầu đăng nhập. Chúng tổng hợp favorites, itineraries, passport stamps, quiz history và achievements qua các API `/api/users/me/*` hiện có; backend chỉ trả dữ liệu của `req.session.userId`. Không phát sinh bảng mới hoặc thay đổi schema cho hai trang này.

Storage dùng SDK chỉ ở backend; năm bucket đề xuất giữ private, metadata được lưu trong `storage_assets`, và quyền public/pending/private được kiểm tra trước khi backend tạo signed URL. Migration metadata đã được áp dụng trên PostgreSQL local và Supabase; chưa có route upload, Storage credential hoặc bucket thật. Xem [STORAGE.md](STORAGE.md).

Community Phase 4A–4B hỗ trợ bài viết văn bản, revision, bản nháp, gửi duyệt, comments, likes, bookmarks và báo cáo nội dung. Feed chỉ trả bản đã duyệt; bình luận/like/bookmark chỉ áp dụng với bài đang công khai. Báo cáo bài viết hoặc bình luận được moderator/admin xem xét; thao tác ẩn được ghi audit log, nội dung bị ẩn không xuất hiện ở public API. Bookmark chỉ hiện trong thư viện của người lưu. Role kiểm duyệt lấy từ database. Upload ảnh và collections chưa triển khai; upload vẫn chờ cấu hình Storage riêng.

Đăng nhập và đăng ký giới hạn 30 request mỗi 15 phút. Rate limiter dùng bộ nhớ theo từng Function instance, không phải giới hạn toàn hệ thống hoặc kho phân tán.

Vercel Preview và Production dùng chung Supabase Production database theo quyết định môi trường. Vì vậy dữ liệu không được cô lập; không tự động chạy migration hoặc seed khi deploy. `server/src/db/pool-config.js` cấu hình pool tối đa 1 kết nối trên mỗi Vercel Function instance và 10 kết nối local theo mặc định. Vercel dùng Supabase transaction pooler; cần tính tổng kết nối trên tất cả instance, không chỉ pool của một instance. Secure cookies và Origin-based CSRF protection được triển khai ở Phase 1C; Vercel runtime vẫn chưa được xác minh. GitHub Pages hiện phục vụ frontend tĩnh, không cung cấp Express API.

## Quy tắc

- Backend lấy user ID từ session, không nhận user ID từ request body.
- Password được hash bằng bcrypt.
- Session được regenerate khi đăng nhập/đăng ký và bị xóa khi đăng xuất.
- Quiz score tính tại backend; correct answer không nằm trong payload quiz public.
- Nội dung biên tập công khai có nguồn tham khảo; API stories chỉ đọc và không nhận dữ liệu người dùng.
- Trang cá nhân dùng API được bảo vệ bằng session; không nhận user ID từ phía client.
- Dấu mộc và attempt được lưu trong transaction; unique index bảo vệ stamp/favorite khỏi trùng.
- Các thao tác lịch trình luôn giới hạn theo user session.
- Quyền kiểm duyệt community lấy từ role trong database; trạng thái bài và revision được ghi audit log.

## Cấu trúc chính

- `client/src/App.jsx`: routes và trải nghiệm các trang.
- `client/src/context/AuthContext.jsx`: trạng thái xác thực.
- `client/src/services/api.js`: fetch wrapper dùng cookie.
- `shared/editorial-content.js`: stories và Hidden Vietnam dùng chung cho frontend/API.
- `client/src/styles.css`: design system, responsive layout.
- `server/src/app.js`: middleware, routes, validation và business logic.
- `server/src/db/schema/`: Drizzle schema.
- `server/src/db/seed.js`: dữ liệu khởi đầu.

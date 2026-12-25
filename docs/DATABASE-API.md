# Database và API

## Database

Local dùng PostgreSQL qua `DATABASE_URL`; schema được định nghĩa bằng Drizzle tại `server/src/db/schema/`. `server/src/db/pool-config.js` dùng pool mặc định 10 kết nối ở local (giới hạn cấu hình 1–20) và đúng 1 kết nối mỗi Vercel Function instance. Vercel nên dùng Supabase shared transaction pooler; tổng kết nối còn phụ thuộc số Function instance. Xem [ENVIRONMENT.md](ENVIRONMENT.md) để biết cách cấu hình. Không đưa database credentials hoặc session secret vào Git.

Các bảng chính: users (bao gồm role), destinations, moods, destination_moods, quizzes, quiz_questions, quiz_options, quiz_attempts, stamps, favorites, achievements, user_achievements, itineraries, `storage_assets`, `posts`, `post_revisions`, `post_categories`, `post_category_relations`, `post_destinations`, `post_likes`, `post_bookmarks`, `post_comments`, `post_reports` và `moderation_logs`. Các migration Storage/community đã được áp dụng trên PostgreSQL local sau khi xác minh schema nền; chúng **chưa** được áp dụng trên Supabase. `connect-pg-simple` tự tạo session table ở local development; trên môi trường production/deployment, việc này bị tắt để request không tự thay đổi schema. Vì vậy bảng `session` phải được tạo sẵn qua migration đã review và kiểm thử local trước khi bật auth trên Vercel. Không chạy migration, `db:push` hoặc seed tự động trên Vercel. Preview và Production cùng ghi vào Supabase Production.

## REST API

- `GET /api/health`
- `POST /api/auth/register`, `/login`, `/logout`; `GET /api/auth/me`
- `GET /api/destinations`, `/api/destinations/:slug`, `/api/moods`
- `GET /api/stories` (hỗ trợ `destination`, `category`, `search`); `GET /api/stories/:slug`
- `GET /api/hidden-vietnam`
- `GET /api/destinations/:slug/quiz`; `POST /api/quizzes/:quizId/submit`
- `GET /api/post-categories`, `GET /api/posts`, `GET /api/posts/:id`
- `POST /api/posts`, `PUT|DELETE /api/posts/:id` (chỉ chủ bài)
- `GET /api/posts/:id/comments`, `POST /api/posts/:id/comments`, `DELETE /api/posts/:postId/comments/:commentId` (chỉ tác giả bình luận)
- `POST|DELETE /api/posts/:id/like`, `POST|DELETE /api/posts/:id/bookmark`
- `GET /api/users/me/bookmarks`
- `POST /api/posts/:id/reports`, `POST /api/posts/:id/comments/:commentId/reports`
- `GET /api/moderation/posts/pending`
- `PATCH /api/moderation/posts/:id/approve|reject|hide` (moderator/admin)
- `GET /api/moderation/reports/pending`, `PATCH /api/moderation/reports/:id/resolve` (moderator/admin)
- `GET /api/users/me/passport`, `/stamps`, `/achievements`, `/favorites`, `/quiz-history`
- `POST|DELETE /api/favorites/:destinationId`
- `GET|POST /api/users/me/itineraries`; `PUT|DELETE /api/users/me/itineraries/:id`
- `PUT /api/users/me/profile`

Endpoint `/api/users/me/*` và quiz submission cần đăng nhập. Không trả correct answers hoặc password hash về frontend.

Stories và Hidden Vietnam hiện được phục vụ từ `shared/editorial-content.js`, không phải các bảng PostgreSQL. Đây là nội dung chỉ đọc có nguồn tham khảo; các liên kết nguồn được hiển thị cùng bài viết/gợi ý. CMS và quy trình chuyển nội dung vào database chưa thuộc giai đoạn này.

Community Phase 4A–4B chỉ nhận bài viết văn bản. Bài mới có thể lưu nháp hoặc gửi kiểm duyệt; feed và trang bài công khai không trả nội dung chưa được duyệt. Likes/bookmarks idempotent nhờ unique indexes; bình luận và báo cáo luôn gắn với bài công khai; tác giả chỉ xóa bình luận của chính mình. Moderator/admin xử lý báo cáo và có thể ẩn bài hoặc bình luận; mỗi lần ẩn được audit. Upload ảnh và collections chưa triển khai.

Thư viện và Nhật ký cá nhân đọc dữ liệu từ các API passport, favorites, quiz-history, achievements và itineraries hiện có. Các API cá nhân ràng buộc theo session. Thư viện gồm điểm đến yêu thích, hành trình và bài community đã bookmark; collections tùy chỉnh chưa triển khai.

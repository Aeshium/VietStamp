# Báo cáo kiểm thử

Trạng thái được cập nhật cùng tiến độ triển khai. Không xem `db:push` thành công là bằng chứng cho toàn bộ acceptance criteria.

| Kiểm tra | Trạng thái |
| --- | --- |
| Frontend production build | Phase 3: production build thành công; Phase 2 static build `VITE_STATIC_DEMO=true` cũng đã thành công |
| Vercel config và entrypoint | `vercel.json` parse hợp lệ; API tests import catch-all entrypoint; actual Vercel runtime chưa xác minh |
| API integration và cấu hình | Phase 4B: 24/24 test đạt — API/session flows, thư viện/nhật ký, community drafts/revisions/moderation/comments/likes/bookmarks/reports, Origin/CORS, cookie policy, pool/session configuration và Storage validation |
| Editorial UI smoke test | Stories search/detail/source links và Hidden Vietnam hoạt động ở local backend; Pages-mode xác minh 4 stories, story detail và Hidden Vietnam dưới `/VietStamp/`; menu hoạt động ở viewport 390px |
| Community UI smoke test | Local browser xác minh luồng tạo/duyệt bài, like, bookmark vào Thư viện, bình luận, gửi báo cáo và moderator ẩn bình luận; dữ liệu tài khoản/bài test đã được dọn |
| Personal route access | `/library` và `/journal` chuyển người chưa đăng nhập tới trang đăng nhập; các API nguồn dữ liệu cá nhân được kiểm tra trong integration test |
| Root dev command | Phase 1E: SPA deep route HTTP 200; API health HTTP 200/database connected; Vite preflight HTTP 204; cross-origin write bị từ chối HTTP 403 |
| Vercel runtime/deployment | `vercel dev --local` không khởi động được trên Windows do `EPERM` khi tạo symlink trong CLI cache; chưa deploy, chưa xác minh route runtime/cookie trên Vercel |
| Database/session runtime configuration | Phase 1B unit tests cover local pool defaults, Vercel one-connection cap, invalid values, and disabling session-table auto-creation in deployment |
| Authentication/security | Phase 1C local tests cover Secure/HttpOnly/SameSite cookie config, same-origin validation, CORS preflight, session regeneration on login, and logout invalidation |
| Supabase Storage | Phase 1E tests cover SDK initialization, file signatures, access policy, mocked Storage/Drizzle upload/cleanup; no Supabase connection or real upload was attempted |
| Dependency audit | Production dependencies: 0 vulnerabilities. Full server audit: 4 moderate in the dev-only Drizzle Kit → esbuild dependency chain; no breaking forced fix applied |
| Storage/community migrations | `0001`–`0004` đã áp dụng thành công trên PostgreSQL local; không áp dụng lên Supabase |
| Migration baseline local | Schema nền đã có từ trước nhưng ledger Drizzle trống; baseline `0000` được ghi nhận sau khi đối chiếu cấu trúc local, rồi mới áp dụng `0001`–`0004` |
| Phase 5 session-table readiness | Migration `0005` tạo bảng/expiry index cho session store; DDL được đối chiếu với bảng local hiện có; chưa áp dụng lên Supabase |

Phase 1B–1E không kết nối Supabase hoặc tạo bucket. Phase 5 readiness không cấu hình Vercel, deploy, hoặc thay đổi cloud. Kiểm thử trên database local không xác minh Supabase pooler, Storage hay Vercel. Storage metadata migrations `0001`–`0004` và session migration `0005` chỉ được áp dụng trên local; vẫn cần backup/rollback plan và approval trước mọi thay đổi Production. Rate limiting hiện chỉ áp dụng theo từng process/Function instance. Session persistence giữa các Vercel Function invocation và Vercel runtime vẫn chưa được xác minh.

Phase 2 bổ sung API stories và Hidden Vietnam dựa trên nội dung biên tập tĩnh trong `shared/editorial-content.js`; không có migration, seed, thay đổi dữ liệu PostgreSQL hay kết nối cloud. Browser smoke test kiểm tra tìm kiếm bài viết, trang chi tiết và nguồn tham khảo, danh sách Hidden Vietnam, và điều hướng ở màn hình rộng 390px. Nội dung vẫn cần người biên tập duyệt trước khi xuất bản chính thức; CMS và lưu stories trong database chưa triển khai.

Phase 3 bổ sung Thư viện và Nhật ký cá nhân bằng cách tổng hợp dữ liệu từ các API đã có, không thêm schema hoặc migration. Integration test xác nhận lịch sử quiz, huy hiệu và hành trình đã lưu vẫn được đọc trong session người dùng; browser smoke test xác nhận cả hai route được bảo vệ khi chưa đăng nhập.

Phase 4A–4B hỗ trợ bài viết community văn bản, revision/moderation, bình luận, likes, bookmarks và báo cáo. Integration test xác nhận privacy, phân quyền, giữ nguyên bản đã xuất bản, tính idempotent, sở hữu bookmark/bình luận, báo cáo trùng và xử lý hide/dismiss. Browser smoke local xác minh luồng tạo/duyệt bài, tương tác member và xử lý report trên moderation UI. Các migration `0001`–`0004` được áp dụng trên local sau khi đối chiếu cấu trúc hiện có với baseline `0000`; không có migration nào chạy trên Supabase. Frontend build đạt; Vercel và Supabase chưa được xác minh. Upload ảnh/collections chưa triển khai.

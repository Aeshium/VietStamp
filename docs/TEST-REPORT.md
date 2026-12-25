# Báo cáo kiểm thử

Trạng thái được cập nhật cùng tiến độ triển khai. Không xem `db:push` thành công là bằng chứng cho toàn bộ acceptance criteria.

| Kiểm tra | Trạng thái |
| --- | --- |
| Frontend production build | Phase 3: production build thành công; Phase 2 static build `VITE_STATIC_DEMO=true` cũng đã thành công |
| Favicon | SVG mark added to the Vite public output and linked from `client/index.html`; production build succeeds |
| Vercel config và entrypoint | `vercel.json` parse hợp lệ; API tests import catch-all entrypoint; actual Vercel runtime chưa xác minh |
| API integration và cấu hình | Phase 4B: 24/24 test đạt — API/session flows, thư viện/nhật ký, community drafts/revisions/moderation/comments/likes/bookmarks/reports, Origin/CORS, cookie policy, pool/session configuration và Storage validation |
| Editorial UI smoke test | Stories search/detail/source links và Hidden Vietnam hoạt động ở local backend; Pages-mode xác minh 4 stories, story detail và Hidden Vietnam dưới `/VietStamp/`; menu hoạt động ở viewport 390px |
| Community UI smoke test | Local browser xác minh luồng tạo/duyệt bài, like, bookmark vào Thư viện, bình luận, gửi báo cáo và moderator ẩn bình luận; dữ liệu tài khoản/bài test đã được dọn |
| Personal route access | `/library` và `/journal` chuyển người chưa đăng nhập tới trang đăng nhập; các API nguồn dữ liệu cá nhân được kiểm tra trong integration test |
| Root dev command | Phase 1E: SPA deep route HTTP 200; API health HTTP 200/database connected; Vite preflight HTTP 204; cross-origin write bị từ chối HTTP 403 |
| Vercel runtime/deployment | Người dùng đã deploy `main`; GitHub ghi nhận môi trường GitHub Pages. `vercel dev --local` không khởi động được trên Windows do `EPERM`; Vercel Function runtime/API/session chưa được xác minh |
| Database/session runtime configuration | Phase 1B unit tests cover local pool defaults, Vercel one-connection cap, invalid values, and disabling session-table auto-creation in deployment |
| Authentication/security | Phase 1C local tests cover Secure/HttpOnly/SameSite cookie config, same-origin validation, CORS preflight, session regeneration on login, and logout invalidation |
| Supabase Storage | Tests cover SDK initialization, file signatures, access policy, mocked Storage/Drizzle upload/cleanup; no bucket, real Storage connection, or upload was attempted |
| Dependency audit | Production dependencies: 0 vulnerabilities. Full server audit: 4 moderate in the dev-only Drizzle Kit → esbuild dependency chain; no breaking forced fix applied |
| Schema migrations | `0000`–`0005` đã áp dụng thành công trên DB local mới và Supabase Production sau khi xác nhận backup; Supabase migration ledger có 6 bản ghi |
| Official seed data | Seed transactional chạy thành công hai lần trên local (không nhân đôi), sau đó chạy trên Supabase; 4 moods, 8 destinations, 8 links, 8 quizzes, 80 questions, 320 options, 5 achievements, 6 community categories |
| Migration baseline local | Schema nền đã có từ trước nhưng ledger Drizzle trống; baseline `0000` được ghi nhận sau khi đối chiếu cấu trúc local, rồi mới áp dụng `0001`–`0004` |
| Phase 5 session-table readiness | Migration `0005` tạo bảng/expiry index cho session store; đã áp dụng trên local và Supabase. Bảng session hiện chưa có bản ghi |

Migrations `0000`–`0005` đã được chạy trước trên một PostgreSQL local mới, sau đó áp dụng trên Supabase Production khi backup/rollback được xác nhận. Seed nội dung chính thức chạy theo transaction và không nhập users, sessions hay dữ liệu thử nghiệm. Kết nối Supabase Transaction Pooler và schema/row counts đã được kiểm tra chỉ-đọc sau khi ghi. Không tạo Storage bucket hoặc upload object. Rate limiting hiện chỉ áp dụng theo từng process/Function instance. Session persistence và Vercel runtime vẫn chưa được xác minh.

Phase 2 bổ sung API stories và Hidden Vietnam dựa trên nội dung biên tập tĩnh trong `shared/editorial-content.js`; không có migration, seed, thay đổi dữ liệu PostgreSQL hay kết nối cloud. Browser smoke test kiểm tra tìm kiếm bài viết, trang chi tiết và nguồn tham khảo, danh sách Hidden Vietnam, và điều hướng ở màn hình rộng 390px. Nội dung vẫn cần người biên tập duyệt trước khi xuất bản chính thức; CMS và lưu stories trong database chưa triển khai.

Phase 3 bổ sung Thư viện và Nhật ký cá nhân bằng cách tổng hợp dữ liệu từ các API đã có, không thêm schema hoặc migration. Integration test xác nhận lịch sử quiz, huy hiệu và hành trình đã lưu vẫn được đọc trong session người dùng; browser smoke test xác nhận cả hai route được bảo vệ khi chưa đăng nhập.

Phase 4A–4B hỗ trợ bài viết community văn bản, revision/moderation, bình luận, likes, bookmarks và báo cáo. Integration test xác nhận privacy, phân quyền, giữ nguyên bản đã xuất bản, tính idempotent, sở hữu bookmark/bình luận, báo cáo trùng và xử lý hide/dismiss. Browser smoke local xác minh luồng tạo/duyệt bài, tương tác member và xử lý report trên moderation UI. Upload ảnh/collections chưa triển khai.

# VietStamp — Tổng quan

VietStamp là nhật ký khám phá Việt Nam theo cảm xúc, không phải dịch vụ đặt tour hay đặt phòng. Người dùng chọn điểm đến, đọc thông tin địa phương, hoàn thành quiz, sưu tập dấu mộc và lưu hành trình.

## Phạm vi hiện tại

- Tám điểm đến mẫu và bốn nhóm tâm trạng.
- Trang chủ biên tập, danh sách/lọc điểm đến, trang chi tiết.
- Stories & Culture: danh sách/lọc, trang đọc chi tiết, nguồn tham khảo và câu chuyện liên quan tại điểm đến.
- Hidden Vietnam: các gợi ý điểm đến ít quen thuộc, có liên kết tới khu vực và nguồn tham khảo.
- Đăng ký, đăng nhập, đăng xuất và hồ sơ có session lưu trong PostgreSQL.
- Quiz được chấm ở backend; dấu mộc không trùng lặp.
- Hộ chiếu, huy hiệu, yêu thích và lịch sử quiz.
- Thư viện cá nhân tổng hợp điểm đến yêu thích và hành trình đã lưu.
- Nhật ký cá nhân sắp xếp dấu mộc, quiz, huy hiệu và hành trình theo thời gian.
- Community Phase 4A: feed bài viết văn bản, bản nháp, gửi duyệt và kiểm duyệt bởi moderator/admin; bản đã duyệt được giữ nguyên trong khi revision mới chờ xét.
- Community Phase 4B: bình luận, likes, bookmark bài viết vào Thư viện và báo cáo bài/bình luận cho moderator.
- Tạo, xem, cập nhật, xóa hành trình mẫu.
- Layout responsive cho desktop và mobile.

Nội dung Stories & Culture và Hidden Vietnam hiện là dữ liệu biên tập tĩnh tại `shared/editorial-content.js`, dùng chung cho frontend tĩnh và API. Bài viết được diễn đạt lại và có liên kết nguồn tham khảo; chưa có CMS, chỉnh sửa nội dung trong ứng dụng hoặc lưu stories vào PostgreSQL.

Thư viện và Nhật ký cá nhân dùng các bản ghi đã lưu qua API hiện có (favorites, itineraries, community bookmarks, stamps, quiz attempts và achievements), nên dữ liệu tiếp tục được bảo vệ bằng session và lưu ở PostgreSQL. Collections tùy chỉnh và ghi chú tự do trong nhật ký chưa triển khai.

Community hiện chỉ nhận bài viết văn bản. Upload ảnh và collections tùy chỉnh chưa triển khai. Migrations community đã được áp dụng vào PostgreSQL local và Supabase Production; dữ liệu users/community chưa được nhập.

## Lưu ý dữ liệu

Nội dung điểm đến và quiz trong seed là dữ liệu khởi đầu, cần được nhóm biên tập/kiểm chứng trước khi xuất bản. Tên đơn vị hành chính được cập nhật theo cấu trúc hiện hành khi seed chạy; ví dụ vị trí Phú Quốc thuộc An Giang, khu vực Hà Giang thuộc Tuyên Quang, Hội An thuộc thành phố Đà Nẵng.


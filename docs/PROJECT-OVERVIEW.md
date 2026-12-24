# VietStamp — Tổng quan

VietStamp là nhật ký khám phá Việt Nam theo cảm xúc, không phải dịch vụ đặt tour hay đặt phòng. Người dùng chọn điểm đến, đọc thông tin địa phương, hoàn thành quiz, sưu tập dấu mộc và lưu hành trình.

## Phạm vi hiện tại

- Tám điểm đến mẫu và bốn nhóm tâm trạng.
- Trang chủ biên tập, danh sách/lọc điểm đến, trang chi tiết.
- Đăng ký, đăng nhập, đăng xuất và hồ sơ có session lưu trong PostgreSQL.
- Quiz được chấm ở backend; dấu mộc không trùng lặp.
- Hộ chiếu, huy hiệu, yêu thích và lịch sử quiz.
- Tạo, xem, xóa hành trình mẫu.
- Layout responsive cho desktop và mobile.

## Lưu ý dữ liệu

Nội dung điểm đến và quiz trong seed là dữ liệu khởi đầu, cần được nhóm biên tập/kiểm chứng trước khi xuất bản. Tên đơn vị hành chính được cập nhật theo cấu trúc hiện hành khi seed chạy; ví dụ vị trí Phú Quốc thuộc An Giang, khu vực Hà Giang thuộc Tuyên Quang, Hội An thuộc thành phố Đà Nẵng.


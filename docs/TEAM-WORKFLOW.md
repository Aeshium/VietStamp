# Quy trình nhóm

## Phân chia đề xuất

1. Technical owner: backend, database, auth, tích hợp và review.
2. Discovery: home, mood, list/filter, destination cards.
3. Destination: detail content, quiz UX, nội dung địa phương.
4. Passport: profile, stamps, achievements, itinerary.

## Thống nhất

- Dùng `main` ổn định; làm việc trên branch theo feature.
- Mỗi thay đổi API cần cập nhật tài liệu và trao đổi payload với frontend.
- Không commit `.env`, password, session secret hoặc dữ liệu người dùng.
- Chạy `npm run build`, `npm test` trước khi tạo pull request.
- Nội dung địa lý, ảnh và dữ liệu văn hóa phải có người kiểm chứng.

# Báo cáo kiểm thử

Trạng thái được cập nhật cùng tiến độ triển khai. Không xem `db:push` thành công là bằng chứng cho toàn bộ acceptance criteria.

| Kiểm tra | Trạng thái |
| --- | --- |
| Frontend production build | Đã chạy thành công; chạy lại sau cập nhật cuối |
| Backend syntax | Đã kiểm tra entry point; chạy lại sau cập nhật cuối |
| PostgreSQL | Đã xác nhận kết nối tới database `vietstamp` |
| Seed / schema sync | Đã chạy `db:push` và `db:seed` thành công |
| API integration | 4/4 test đạt: health, auth/session, quiz, stamp, favorite, profile, itinerary |
| Root dev command | Frontend và API đều trả HTTP 200; health xác nhận PostgreSQL |
| Production dependency audit | Frontend và backend: 0 vulnerability |
| Drizzle migration | Đã generate migration; chưa chạy `db:migrate` trên database hiện tại vì schema đã được đồng bộ bằng `db:push` |

Kiểm thử end-to-end trên trình duyệt và rà soát nội dung/giấy phép từng ảnh vẫn cần thực hiện trước khi phát hành.
| Auth, quiz, ownership | Cần kiểm thử end-to-end thêm |

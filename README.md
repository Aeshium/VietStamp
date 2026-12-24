# VietStamp

VietStamp là website khám phá du lịch Việt Nam theo tâm trạng, sưu tập dấu mộc hộ chiếu số và lưu lịch trình cá nhân.

## Yêu cầu

- Node.js 20 trở lên.
- PostgreSQL cục bộ đang chạy.
- Database PostgreSQL `vietstamp`.

## Thiết lập

1. Cấu hình `server/.env` theo `server/.env.example`. Không commit file `.env`.
2. Cài dependencies tại thư mục gốc bằng `npm install`, sau đó chạy `npm install --prefix client` và `npm install --prefix server`.
3. Đồng bộ schema và dữ liệu khởi tạo:

   ```powershell
   npm run db:push --prefix server
   npm run db:seed --prefix server
   ```

4. Chạy frontend và backend cùng lúc:

   ```powershell
   npm run dev
   ```

Frontend: http://localhost:5173  
API health: http://localhost:3000/api/health

Trong PowerShell trên máy này, dùng `npm.cmd` thay cho `npm` nếu execution policy chặn `npm.ps1`.

## Kiểm tra

```powershell
npm run build
npm test
```

PostgreSQL local được quản lý bằng Drizzle ORM. `db:push` phù hợp cho phát triển local; các thay đổi schema mới có thể được ghi thành migration bằng `npm run db:generate --prefix server` và áp dụng bằng `npm run db:migrate --prefix server` trên database chưa có schema tương ứng.

## Ảnh

Ảnh bìa 8 điểm đến hiện dùng 8 ảnh địa danh khác nhau từ Wikimedia Commons; bốn ảnh đã lưu trong `client/public/images/destinations/`, bốn ảnh còn lại tải trực tiếp từ Commons. Attribution và license được hiển thị dưới ảnh và ghi ở [docs/IMAGE-CREDITS.md](docs/IMAGE-CREDITS.md). Ảnh trang chủ và ảnh fallback vẫn dùng Unsplash.

## Tài liệu

- [Tổng quan và tính năng](docs/PROJECT-OVERVIEW.md)
- [Kiến trúc](docs/ARCHITECTURE.md)
- [Database và API](docs/DATABASE-API.md)
- [Hướng dẫn UI/UX](docs/UI-UX-GUIDELINES.md)
- [Nguồn và giấy phép ảnh](docs/IMAGE-CREDITS.md)
- [Quy trình nhóm](docs/TEAM-WORKFLOW.md)
- [Trạng thái kiểm thử](docs/TEST-REPORT.md)

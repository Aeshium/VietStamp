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

## Bản xem trước trên GitHub Pages

Trang tĩnh được xuất bản tại https://aeshium.github.io/VietStamp/ sau khi bật Pages:

1. Mở **Settings → Pages** trong repository.
2. Ở **Build and deployment**, chọn **GitHub Actions** làm nguồn.
3. Push thay đổi lên nhánh `main` (hoặc chạy thủ công workflow **Deploy GitHub Pages** trong tab **Actions**).

Workflow `.github/workflows/deploy-pages.yml` sẽ build frontend và tự triển khai thư mục `client/dist`. Bản Pages chỉ là bản xem trước giao diện: danh sách, bộ lọc, trang chi tiết và ảnh điểm đến hoạt động; đăng nhập, hộ chiếu cá nhân, chấm quiz, yêu thích và lưu hồ sơ/lịch trình cần Express cùng PostgreSQL, nên không hoạt động trên hosting tĩnh. Chạy `npm run dev` để dùng đầy đủ tính năng với backend local.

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

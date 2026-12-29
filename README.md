# VietStamp

VietStamp là nhật ký khám phá du lịch Việt Nam theo tâm trạng. Người dùng có thể tìm điểm đến, đọc stories văn hóa, khám phá các địa danh ít phổ biến, làm quiz, sưu tập dấu mộc hộ chiếu, lưu nội dung yêu thích và tạo hành trình cá nhân.

## Chức năng

- Khám phá 8 điểm đến: Đà Lạt, Phú Quốc, Hà Giang, Sa Pa, Hội An, Huế, Hạ Long và Ninh Bình.
- Tìm và lọc điểm đến theo từ khóa, tâm trạng, ngân sách, tỉnh/thành và thời lượng.
- Menu điều hướng gọn theo nhóm **Khám phá**, **Cộng đồng**, **Cá nhân**, **Quản trị**; hỗ trợ chuột, bàn phím và menu chạm trên điện thoại.
- Cỡ chữ nội dung và điều khiển được tăng để dễ đọc hơn.
- Xem trang chi tiết: mô tả, thời điểm tham quan, thời gian gợi ý, ngân sách, địa điểm nổi bật và món ăn địa phương.
- Xem tọa độ/bản đồ OpenStreetMap, phương tiện di chuyển và tính khoảng cách đường chim bay từ vị trí hiện tại.
- Đọc Stories & Culture và Hidden Vietnam; nội dung lấy từ PostgreSQL, hỗ trợ phân trang và liên kết điểm đến.
- Quản trị viên tạo, chỉnh sửa, lưu nháp, duyệt và xuất bản điểm đến, Stories và Hidden Vietnam.
- Thành viên gửi đề xuất nội dung, theo dõi trạng thái; moderator xét duyệt và nội dung được chấp nhận chuyển thành bản nháp để quản trị viên biên tập trước khi xuất bản.
- Theo dõi cộng đồng và lưu nội dung/địa điểm vào thư viện cá nhân.
- Tải ảnh và quản lý nội dung upload khi backend/storage được cấu hình.
- Đăng ký, đăng nhập, đăng xuất, xác minh email và cập nhật hồ sơ.
- Quên mật khẩu, đặt lại mật khẩu và đổi mật khẩu từ trang hồ sơ.
- Xem các phiên đăng nhập; đăng xuất từng phiên hoặc tất cả thiết bị.
- Xóa tài khoản sau khi xác nhận mật khẩu.
- Lưu/yêu thích điểm đến.
- Làm quiz 10 câu cho từng điểm đến.
- Nhận dấu mộc khi đạt ít nhất 70%; bảo đảm không nhận trùng dấu mộc.
- Theo dõi lịch sử quiz, huy hiệu và số liệu trong hộ chiếu cá nhân.
- Tạo, xem, sửa và xóa hành trình mẫu theo điểm đến, số ngày và nhịp điệu.
- Chia sẻ hành trình bằng liên kết công khai, thu hồi liên kết và xuất trang hành trình qua chế độ in/PDF.
- Quản trị nội dung điểm đến, Stories và Hidden Vietnam; nội dung có trạng thái nháp/xuất bản và trạng thái duyệt riêng.
- Phân trang phía server cho điểm đến, Stories và Hidden Vietnam; bộ lọc điểm đến lấy lựa chọn từ dữ liệu đã xuất bản.

## Hướng dẫn sử dụng

### Người dùng truy cập chung

1. Mở trang chủ và chọn **Tìm nơi mình thuộc về**.
2. Dùng ô tìm kiếm, bộ lọc tâm trạng hoặc bộ lọc ngân sách.
3. Chọn **Khám phá** trên thẻ điểm đến để xem chi tiết.
4. Xem địa điểm nên ghé, món ăn địa phương, thời gian thích hợp và ngân sách.
5. Nếu điểm đến có tọa độ, mở bản đồ hoặc tính khoảng cách từ vị trí hiện tại.

### Tài khoản và hộ chiếu

1. Chọn **Đăng nhập** hoặc **Tạo tài khoản**.
2. Sau khi đăng ký, tên hiển thị, tên đăng nhập và mật khẩu được lưu qua session PostgreSQL.
3. Mở **Hộ chiếu của tôi** để xem:
   - dấu mộc đã sưu tập;
   - nơi đã yêu thích;
   - huy hiệu đã mở khóa;
   - lịch sử làm quiz;
   - hành trình đã lưu.
4. Mở **Hồ sơ của tôi** để cập nhật tên hiển thị, tên đăng nhập và URL ảnh đại diện.
5. Trong hồ sơ, đổi mật khẩu, yêu cầu xác minh email, xem phiên đăng nhập hoặc xóa tài khoản.

### Khôi phục và xác minh tài khoản

1. Chọn **Quên mật khẩu** ở trang đăng nhập.
2. Nhập email; hệ thống không công khai email có tồn tại hay không.
3. Mở liên kết đặt lại mật khẩu nhận qua email.
4. Đặt mật khẩu mới; mật khẩu cũ ngừng sử dụng.
5. Trong hồ sơ, chọn gửi yêu cầu xác minh email hoặc xác minh mật khẩu trực tiếp.
6. Liên kết xác minh/đặt lại dùng token hash, có thời hạn và chỉ dùng một lần.

Email xác minh và khôi phục mật khẩu được gửi qua Resend bằng adapter `server/src/auth/email-service.js`. Cấu hình `RESEND_API_KEY`, `EMAIL_FROM` (địa chỉ gửi đã xác minh với Resend) và `APP_URL` trong `server/.env` hoặc môi trường deploy. API hiển thị trạng thái Resend đã chấp nhận yêu cầu; việc email vào hộp thư còn phụ thuộc cấu hình sender và nhà cung cấp nhận.

### Làm quiz và nhận dấu mộc

1. Mở trang chi tiết của một điểm đến.
2. Chọn **Thử thách nhận dấu mộc** hoặc **Bắt đầu quiz**.
3. Trả lời đủ 10 câu.
4. Chọn **Nộp câu trả lời**.
5. Màn hình kết quả hiển thị số câu đúng, phần trăm điểm và trạng thái đạt/thử lại.
6. Khi đạt 70% trở lên, dấu mộc được ghi vào hộ chiếu. Điểm mốc và huy hiệu được cập nhật ở backend.

### Tạo hành trình

1. Chọn **Lên hành trình** sau khi đăng nhập.
2. Chọn điểm đến, số ngày từ 1–5 và nhịp điệu.
3. Xem bản xem trước theo từng ngày.
4. Chọn **Lưu hành trình**.
5. Dùng nút **Sửa**, **Chia sẻ**, **Thu hồi** hoặc **Xuất PDF / In** trong danh sách hành trình đã lưu.
6. Liên kết chia sẻ công khai có thể thu hồi để ngừng truy cập.

### Quản trị nội dung

Tài khoản có role `admin` có thêm menu **Quản trị nội dung**.

1. Chọn mục Điểm đến, Stories hoặc Hidden Vietnam để tạo nội dung hoặc mở nội dung cần biên tập.
2. Bổ sung mô tả, nội dung, liên kết điểm đến, ảnh bìa và nguồn tham khảo phù hợp với loại nội dung.
3. Lưu nháp trong khi biên tập; chỉ đặt trạng thái xuất bản sau khi nội dung đã được kiểm chứng.
4. Chỉ nội dung có `status=published` và `reviewStatus=approved` được API công khai trả về.
5. Thành viên gửi đề xuất tại trang đóng góp; moderator chấp nhận/từ chối. Đề xuất được chấp nhận tạo bản nháp để admin biên tập và xuất bản riêng.

Các Stories và Hidden Vietnam mẫu hiện được chuyển từ dữ liệu tĩnh sang PostgreSQL qua migration `0009_secret_chameleon.sql`. Bản GitHub Pages tiếp tục dùng dữ liệu demo tĩnh và không có CMS, đăng nhập hay gửi đề xuất.

## Bản trang tĩnh và bản đầy đủ

| Tính năng                                     | GitHub Pages          | Local full-stack                                |
| --------------------------------------------- | --------------------- | ----------------------------------------------- |
| Trang chủ, điểm đến, bộ lọc và trang chi tiết | Có                    | Có                                              |
| Dữ liệu 8 điểm đến mẫu                        | Có                    | Có, lấy từ PostgreSQL                           |
| Hình ảnh và ghi công nguồn                    | Có                    | Có                                              |
| Đăng ký, đăng nhập, đăng xuất                 | Không                 | Có                                              |
| Hồ sơ, yêu thích, quiz và dấu mộc             | Không                 | Có                                              |
| Lịch sử quiz và huy hiệu                      | Không                 | Có                                              |
| Tạo/sửa/xóa hành trình                        | Không                 | Có                                              |
| Stories, Hidden Vietnam và cộng đồng          | Có nội dung công khai | Có phân trang, đóng góp và luồng duyệt nội dung |
| Xác minh email và khôi phục mật khẩu          | Không                 | Có; gửi qua Resend khi cấu hình biến môi trường |
| Phiên đăng nhập và xóa tài khoản              | Không                 | Có                                              |
| Chia sẻ/thu hồi hành trình và in/PDF          | Không                 | Có                                              |
| Bản đồ, khoảng cách và phương tiện di chuyển  | Không                 | Có khung dữ liệu và UI                          |
| Quản trị điểm đến, Stories, Hidden Vietnam    | Không                 | Có cho admin; moderator duyệt đề xuất           |

Bản GitHub Pages là bản xem trước giao diện và dữ liệu demo, không lưu tài khoản hay hành trình. Chạy frontend cùng backend để sử dụng đầy đủ tính năng.

## Yêu cầu

- Node.js 20 trở lên; khuyến nghị Node.js 22.
- PostgreSQL cục bộ.
- Một database tên `vietstamp`.

## Cài đặt và chạy local

1. Cài dependencies:

   ```powershell
   npm install
   npm install --prefix client
   npm install --prefix server
   ```

2. Tạo `server/.env` theo mẫu `server/.env.example`:

   ```dotenv
   NODE_ENV=development
   PORT=3000
   DATABASE_URL=postgresql://postgres:<mat-khau>@localhost:5432/vietstamp
   # Hoặc dùng SUPABASE_URL thay cho DATABASE_URL:
   SUPABASE_URL=postgresql://postgres:<mat-khau>@<host>:5432/postgres
   SESSION_SECRET=<chuoi-ngau-nhien-it-nhat-32-ky-tu>
   SESSION_COOKIE_NAME=vietstamp.sid
   RESEND_API_KEY=<resend-api-key>
   EMAIL_FROM=<dia-chi-gui-da-xac-minh>
   APP_URL=http://localhost:5173
   ```

   Runtime và Drizzle hỗ trợ `DATABASE_URL` hoặc `SUPABASE_URL`. Cấu hình email cần thiết để khôi phục mật khẩu/xác minh email; các biến này chỉ dùng phía server. Không commit mật khẩu, API key, `SUPABASE_PASSWORD` hoặc `SESSION_SECRET`.

3. Đồng bộ schema và nạp dữ liệu mẫu:

   Chỉ chạy các lệnh dưới đây khi database URL đang trỏ tới PostgreSQL local. Không chạy `db:push` hoặc seed vào Supabase Production nếu chưa có xác nhận.

   ```powershell
   npm run db:push --prefix server
   npm run db:seed --prefix server
   ```

4. Chạy frontend và backend:

   ```powershell
   npm run dev
   ```

Địa chỉ:

- Frontend: http://localhost:5173
- API health: http://localhost:3000/api/health
- API: http://localhost:3000/api

Trong PowerShell, dùng `npm.cmd` thay cho `npm` nếu Windows execution policy chặn `npm.ps1`.

## Database và migration

PostgreSQL được truy cập qua Drizzle ORM:

```powershell
npm run db:push --prefix server
npm run db:generate --prefix server
npm run db:migrate --prefix server
npm run db:studio --prefix server
```

`db:push` phù hợp cho phát triển local. `db:generate` và `db:migrate` dùng cho thay đổi schema có quy trình migration rõ ràng.

Các migration mới nhất:

- `0006_sparkling_sheva_callister.sql`: xác minh email, token xác thực/đặt lại mật khẩu, trạng thái duyệt điểm đến và quiz.
- `0007_spooky_barracuda.sql`: chia sẻ hành trình, tọa độ/bản đồ và phương tiện di chuyển.
- `0008_lazy_moon_knight.sql`: bảng Stories, Hidden Vietnam và đề xuất nội dung cộng đồng.
- `0009_secret_chameleon.sql`: backfill nội dung Stories/Hidden Vietnam hiện có sang PostgreSQL.

Đã áp dụng `0006`–`0009` vào Supabase Production đang cấu hình. `0008` và `0009` được chạy theo yêu cầu; đã xác minh đủ 10 migration và backfill 4 Stories cùng 4 Hidden Vietnam. Không chạy seed khi migration mới.

## Kiểm tra

```powershell
npm run build
npm test
npm run test:e2e
```

`npm test` chạy test API/Node. `npm run test:e2e` chạy Playwright trên desktop Chrome và mobile Chrome; Playwright có cấu hình tại `client/playwright.config.js`.

Chi tiết test API và kết quả kiểm thử tại [docs/TEST-REPORT.md](docs/TEST-REPORT.md).

## Triển khai GitHub Pages

Bản xem trước được cấu hình trong [.github/workflows/deploy-pages.yml](.github/workflows/deploy-pages.yml).

1. Mở **Settings → Pages** trong repository.
2. Chọn **GitHub Actions** ở mục **Build and deployment**.
3. Push lên nhánh `main` hoặc chạy thủ công workflow **Deploy GitHub Pages** trong tab **Actions**.

Workflow build frontend bằng `VITE_STATIC_DEMO=true` và xuất thư mục `client/dist`.

## Hạ tầng Vercel và Storage

Repository có Express Function tại `api/[...path].js`, SPA fallback/build trong `vercel.json` và các pool kết nối riêng cho local/Vercel.

- Cấu hình biến môi trường theo [docs/ENVIRONMENT.md](docs/ENVIRONMENT.md).
- Xem quy trình deploy và migration tại [docs/DEPLOYMENT.md](docs/DEPLOYMENT.md).
- Storage và quy tắc upload được mô tả tại [docs/STORAGE.md](docs/STORAGE.md).
- Preview và Production cần được cô lập bằng database/secret/storage riêng để tránh ghi nhầm dữ liệu.
- Không chạy migration hoặc seed tự động khi deploy; chạy có chủ đích bằng lệnh Drizzle.

## Phần nên bổ sung tiếp

Luồng khung chính đã hoạt động trên môi trường local. Dữ liệu chi tiết vẫn đang chờ được nhóm biên tập cung cấp và xét duyệt.

- Cung cấp mô tả dài/ngắn, địa điểm nổi bật, món ăn, thời điểm tham quan, tọa độ, phương tiện di chuyển và nguồn cho 8 điểm đến.
- Cung cấp quiz mới: câu hỏi, 4 lựa chọn, đáp án đúng, giải thích, độ khó, danh mục và nguồn kiểm chứng.
- Duyệt dữ liệu thành viên/góp sức cộng đồng.
- Kiểm thử gửi email đến hộp thư thật sau khi cấu hình sender/domain trên Resend.
- Hoàn thiện tạo migration/session account/admin cho bản deploy production.
- Xác minh vị trí thực tế qua API bản đồ khi provider được chọn.
- Thêm liên kết đặt dịch vụ hoặc đối tác khi dữ liệu hợp lệ.
- Bổ sung nội dung biên tập đã được xác minh cho điểm đến, món ăn và quiz; kiểm tra nguồn trước khi xuất bản.
- Mở rộng Playwright cho đăng ký, đăng nhập, quiz, yêu thích, hành trình, tài khoản và admin.
- Kiểm tra đa trình duyệt ngoài Chromium và hoàn thiện audit CORS/session/rate limit production.

## Ảnh

Ảnh bìa 8 điểm đến dùng ảnh địa danh từ Wikimedia Commons. Bốn ảnh lưu tại `client/public/images/destinations/`; bốn ảnh còn lại tải trực tiếp từ Commons. Attribution và license được hiển thị dưới ảnh và ghi tại [docs/IMAGE-CREDITS.md](docs/IMAGE-CREDITS.md). Ảnh trang chủ và ảnh fallback dùng Unsplash.

## Tài liệu

- [Tổng quan và tính năng](docs/PROJECT-OVERVIEW.md)
- [Kiến trúc](docs/ARCHITECTURE.md)
- [Database và API](docs/DATABASE-API.md)
- [Environment variables](docs/ENVIRONMENT.md)
- [Triển khai Vercel](docs/DEPLOYMENT.md)
- [Supabase Storage](docs/STORAGE.md)
- [Hướng dẫn UI/UX](docs/UI-UX-GUIDELINES.md)
- [Nguồn và giấy phép ảnh](docs/IMAGE-CREDITS.md)
- [Quy trình nhóm](docs/TEAM-WORKFLOW.md)
- [Trạng thái kiểm thử](docs/TEST-REPORT.md)

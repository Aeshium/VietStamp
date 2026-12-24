# Kiến trúc

```text
client/  React + Vite + React Router + Context API
server/  Express REST API + Drizzle ORM + PostgreSQL
```

Frontend chạy tại `localhost:5173`, gọi API `localhost:3000/api` với `credentials: include`. Express dùng session cookie HttpOnly, SameSite=Lax và store PostgreSQL (`connect-pg-simple`). Không lưu credential trong LocalStorage.

## Quy tắc

- Backend lấy user ID từ session, không nhận user ID từ request body.
- Password được hash bằng bcrypt.
- Quiz score tính tại backend; correct answer không nằm trong payload quiz public.
- Dấu mộc và attempt được lưu trong transaction; unique index bảo vệ stamp/favorite khỏi trùng.
- Các thao tác lịch trình luôn giới hạn theo user session.

## Cấu trúc chính

- `client/src/App.jsx`: routes và trải nghiệm các trang.
- `client/src/context/AuthContext.jsx`: trạng thái xác thực.
- `client/src/services/api.js`: fetch wrapper dùng cookie.
- `client/src/styles.css`: design system, responsive layout.
- `server/src/app.js`: middleware, routes, validation và business logic.
- `server/src/db/schema/`: Drizzle schema.
- `server/src/db/seed.js`: dữ liệu khởi đầu.

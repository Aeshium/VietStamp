# Database và API

## Database

PostgreSQL local qua `DATABASE_URL`; schema được định nghĩa bằng Drizzle tại `server/src/db/schema/`. Seed có thể chạy lặp lại để cập nhật tám điểm đến và nhóm mood. Không đưa password hoặc session secret vào Git.

Các bảng chính: users, destinations, moods, destination_moods, quizzes, quiz_questions, quiz_options, quiz_attempts, stamps, favorites, achievements, user_achievements, itineraries. `connect-pg-simple` tự tạo session table khi server khởi chạy.

## REST API

- `GET /api/health`
- `POST /api/auth/register`, `/login`, `/logout`; `GET /api/auth/me`
- `GET /api/destinations`, `/api/destinations/:slug`, `/api/moods`
- `GET /api/destinations/:slug/quiz`; `POST /api/quizzes/:quizId/submit`
- `GET /api/users/me/passport`, `/stamps`, `/achievements`, `/favorites`, `/quiz-history`
- `POST|DELETE /api/favorites/:destinationId`
- `GET|POST /api/users/me/itineraries`; `PUT|DELETE /api/users/me/itineraries/:id`
- `PUT /api/users/me/profile`

Endpoint `/api/users/me/*` và quiz submission cần đăng nhập. Không trả correct answers hoặc password hash về frontend.

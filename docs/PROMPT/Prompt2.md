# VIETSTAMP V1 – MASTER DEVELOPMENT PROMPT

## 1. PROJECT OVERVIEW

**Project name:** VietStamp

**Slogan:** Đi để hiểu, hiểu để yêu.

**Product vision:** Hybrid Travel Discovery & Community Platform.

VietStamp là nền tảng khám phá du lịch và văn hóa Việt Nam, kết hợp:

- Khám phá địa điểm, lịch sử, văn hóa và những câu chuyện thú vị.
- Chia sẻ trải nghiệm du lịch và kiến thức với cộng đồng.
- Sưu tầm tài liệu, câu chuyện, dấu mộc và thành tích cá nhân.
- Xây dựng hồ sơ và nhật ký khám phá Việt Nam.

Product principles:

1. Discover Vietnam.
2. Share Your Stories.
3. Collect Your Journey.
4. Connect Through Exploration.

Đây không phải website đặt tour, đặt phòng hoặc mạng xã hội tổng hợp.

Không tự ý thay đổi product vision hoặc loại bỏ các chức năng đã thống nhất.

## 2. CONFIRMED TECHNICAL STACK

### Frontend

- React.
- Vite.
- JavaScript ES6+.
- React Router DOM.
- Context API.
- React Hooks.
- CSS / CSS Modules.
- Lucide React.
- Fetch API hoặc Axios.

### Backend

- Node.js.
- Express.js.
- JavaScript ES Modules.
- REST API.
- Architecture: routes / controllers / services / middleware.
- Backend deployment: Vercel Functions.

### Database

- PostgreSQL hosted on Supabase.
- Drizzle ORM.
- Drizzle Kit for migrations.
- PostgreSQL driver: pg / node-postgres, subject to serverless connection compatibility.
- Supabase connection pooler where appropriate.

### Authentication

- express-session.
- connect-pg-simple.
- bcrypt.
- PostgreSQL-backed sessions.
- HttpOnly cookies.
- Secure cookies on production HTTPS.
- SameSite configuration appropriate to deployment topology.
- Session regeneration after login.
- Session destruction after logout.

### File Storage

- Supabase Storage.
- Do not use local backend folders as permanent production file storage.
- Store file metadata and storage paths in PostgreSQL.
- Validate file ownership, MIME type, size and upload permissions.

### Deployment

- Vercel for frontend and Express backend.
- One Supabase project for PostgreSQL and Storage.
- Vercel-provided deployment domain initially; custom domain can be added later.
- No mandatory external backend hosting service.

STRICT RESTRICTIONS:

- Do not replace Express with another backend framework.
- Do not replace PostgreSQL with SQLite.
- Do not use Prisma.
- Do not use Firebase or another database service.
- Do not use localStorage as the primary persistent storage for user data.
- Do not expose database credentials or Supabase service-role credentials to the frontend.
- Do not introduce unnecessary third-party services.

## 3. CLOUD ARCHITECTURE

Target architecture:

User Browser
|
v
Vercel
|
+-- React + Vite frontend
|
+-- Express REST API as Vercel Functions
|
+-- Supabase PostgreSQL
|
+-- Supabase Storage
|
+-- PostgreSQL-backed sessions

### Vercel requirements

Inspect the existing Express application before changing its startup architecture.

Adapt Express for Vercel Functions:

- Separate Express app initialization from local server startup.
- Preserve existing routes, controllers and services where possible.
- Provide a Vercel-compatible entrypoint.
- Avoid depending on a permanently running Node.js process.
- Do not use in-memory sessions.
- Do not store important mutable state in global variables.
- Verify request body handling and file upload compatibility.
- Verify static frontend deployment and SPA routing.
- Ensure API routes do not conflict with React Router routes.

Preserve local development capability.

Local development must remain usable without deploying to Vercel after every code change.

Provide a local development workflow that starts the frontend and backend together where practical.

### Single Supabase project policy

The project will use exactly ONE Supabase project.

Do not create another Supabase project without explicit user approval.

IMPORTANT ENVIRONMENT ISOLATION REQUIREMENT:

Vercel Local, Preview and Production must be assessed separately.

Because one Supabase project is selected, do not assume Preview and Production automatically have isolated databases.

Before implementation:

1. Inspect available Supabase database branching or schema-isolation options.
2. Evaluate whether development data can be isolated safely within the same project.
3. Document whether Preview shares Production tables and data.
4. Recommend the simplest safe arrangement.
5. Prevent Preview migrations, seed scripts and destructive operations from modifying production data.
6. Do not run migrations or seed data automatically during deployment.

If safe isolation cannot be achieved with the current architecture, clearly report the limitation and propose a controlled alternative. Do not silently claim the environments are isolated.

Suggested approach:

- Production: authoritative application data.
- Preview: isolated test data or an explicitly controlled testing workflow.
- Local development: local PostgreSQL may remain available if useful; otherwise use a clearly separated development namespace/schema in the selected Supabase project.

Do not introduce complex database isolation mechanisms without verifying compatibility with Drizzle Kit and the Supabase connection method.

## 4. SUPABASE CONFIGURATION

Use Supabase for:

- PostgreSQL database.
- Supabase Storage.
- Server-side storage operations.

Do not automatically migrate to Supabase Auth. Keep the confirmed Express session-based authentication architecture unless a technical blocker is demonstrated and approved.

### Database connection

Inspect:

- Supabase direct connection.
- Supabase session pooler.
- Supabase transaction pooler.
- Compatibility with the installed pg and Drizzle versions.
- Connection limits and serverless behavior.

Choose an appropriate connection method for Vercel Functions.

Avoid excessive database connections from concurrent function instances.

Use a reusable connection strategy where supported, but do not rely on global mutable application state for business logic.

### Storage buckets

Propose the following buckets:

1. avatars
2. post-images
3. destination-images
4. documents
5. editorial-images

Define access policies carefully.

Requirements:

- Publicly accessible content must not expose unapproved content.
- Private documents must not become publicly accessible through predictable URLs.
- Validate uploads on the backend.
- Limit file sizes and accepted MIME types.
- Restrict upload operations to authenticated users with appropriate permissions.
- Prevent users from modifying or deleting other users' files.
- Ensure moderation status is respected when serving community images.

Use signed URLs or authenticated access for private files where appropriate.

Do not put service-role credentials in frontend code.

## 5. PRODUCT STRUCTURE

VietStamp consists of three main areas.

### A. DISCOVER – EXPLORE VIETNAM

Pages and features:

- Home.
- Explore Vietnam.
- Destination Detail.
- Stories & Culture.
- Hidden Vietnam.
- Knowledge Challenges.
- Search and filtering.
- Mood-based discovery.

Initial destination scope:

- Đà Lạt.
- Phú Quốc.
- Hà Giang.
- Sa Pa.
- Hội An.
- Huế.
- Hạ Long.
- Ninh Bình.

Initial mood categories:

- Relax.
- Adventure.
- Nostalgia.
- Scenic.

Validate geographical and administrative information before publishing.

Destination Detail must connect:

- Official destination information.
- Historical and cultural stories.
- Community posts related to the destination.
- Documents and guides.
- Related collections.
- Relevant quizzes.

### B. COMMUNITY – HYBRID TRAVEL COMMUNITY

Community direction: HYBRID COMMUNITY.

Combine:

- Casual user-generated travel sharing.
- Editorial-style long-form travel stories.
- Cultural and historical knowledge sharing.
- Photography and travel diaries.

Community content types:

- travel_story
- experience
- photo_diary
- travel_tips
- local_discovery
- culture_story

Required features:

1. Community Feed.
2. Create Post.
3. Edit and delete own posts.
4. Upload multiple images.
5. Attach destinations.
6. Select post categories.
7. Like.
8. Comment.
9. One-level comment replies.
10. Bookmark.
11. Member Profile.
12. Collections.
13. Report.
14. Moderation Dashboard.

Do not implement direct messaging, livestreaming or complex social networking in V1.

### C. MY WORLD – PERSONAL SPACE

Required features:

- My Profile.
- My Library.
- My Passport.
- My Journal.
- My Favorites.
- My Bookmarks.
- My Collections.
- My Achievements.
- My Activity.
- Saved Itineraries.

Users must be able to retain their personal data across sessions and devices through the backend and PostgreSQL.

## 6. COMMUNITY MODERATION POLICY

IMPORTANT: All new community posts must be approved before public visibility.

### Post status

- draft
- pending
- approved
- rejected
- hidden

Workflow:

1. Member creates a post.
2. Member saves as draft or submits for review.
3. Submitted post receives pending status.
4. Moderator or Admin reviews it.
5. Moderator approves or rejects.
6. Approved post becomes publicly visible.
7. Rejected post remains private to its author, with a rejection reason.
8. Author may edit and resubmit.
9. Important edits to an approved post must create a new pending revision.

Do not overwrite the currently published revision with unapproved content.

### Comments

- Authenticated members may comment.
- Comments can appear immediately.
- Rate-limit comment creation.
- Provide report functionality.
- Moderator/Admin can hide or remove inappropriate comments.
- Support one-level replies only.

### Collections

- Private collections are visible only to their owner.
- Public collections must be reviewed before appearing in public discovery.
- Collection ownership must be enforced server-side.

### Editorial and community content

Clearly distinguish:

- Editorial Content: official VietStamp content managed by Admin.
- Community Content: user-submitted content with author attribution.

Never imply that personal experiences are verified historical or factual information.

## 7. ROLES AND AUTHORIZATION

Four access levels:

### Guest

- View public destinations.
- Read approved stories and posts.
- Search public content.
- View public profiles and public collections.
- Cannot create posts or interact.

### Member

- Create and manage own posts.
- Submit posts for moderation.
- Like and comment.
- Bookmark.
- Create collections.
- Save documents and destinations.
- Manage personal profile, journal and passport.

### Moderator

- View pending posts.
- Approve or reject posts.
- Hide inappropriate posts.
- Review reports.
- Moderate comments.
- Cannot grant Admin privileges.

### Admin

- Full application administration.
- Manage users and roles.
- Manage official content.
- Manage destinations, stories and documents.
- Manage moderation.
- Manage categories and system configuration.

Authorization must be enforced by backend middleware and service logic.

Never trust userId, role or ownership information supplied by the frontend.

## 8. DATABASE DESIGN

Use PostgreSQL and Drizzle ORM.

Design normalized relational schemas with appropriate foreign keys, indexes, unique constraints and timestamps.

### Account tables

- users
- sessions
- user_follows

### Destination and editorial content tables

- destinations
- moods
- destination_moods
- stories
- story_destinations
- documents

### Community tables

- posts
- post_revisions
- post_images
- post_categories
- post_category_relations
- post_destinations
- post_likes
- post_bookmarks
- comments
- collections
- collection_items
- reports
- moderation_logs

### Personal library tables

- user_library
- user_bookmarks
- user_notes
- reading_progress
- favorites
- saved_itineraries

### Passport and achievement tables

- stamps
- user_stamps
- achievements
- user_achievements
- quizzes
- quiz_questions
- quiz_options
- quiz_attempts
- contribution_events

### Important schema rules

- users.email must be unique.
- users.username must be unique.
- Use appropriate constraints for role and status values.
- Unique userId/postId for likes and bookmarks.
- Unique followerId/followingId for follows.
- Unique userId/destinationId for favorites and stamps where applicable.
- Foreign keys must preserve referential integrity.
- Add indexes for frequently queried status, author, destination and timestamp fields.
- Use transactions for multi-table operations.
- Store file metadata and storage paths, not binary files, in PostgreSQL.
- Avoid orphaned references in collections.
- Prefer explicit junction tables with real foreign keys over unconstrained polymorphic references.
- Protect quiz answers from public API responses.
- Keep personal notes and private journals private by default.

For post editing:

- Preserve the published revision.
- Store pending revisions separately.
- Promote a revision to the published version only after approval.

For moderation:

- Record moderator ID, action, reason and timestamp.
- Preserve an audit trail for moderation decisions.

## 9. AUTHENTICATION AND SECURITY

Implement:

- Registration.
- Login.
- Logout.
- Current-user endpoint.
- Password hashing using bcrypt.
- Server-side session storage in PostgreSQL.
- Secure cookie configuration.
- Session regeneration on login.
- Session destruction on logout.
- CSRF protection appropriate to the cookie/session architecture.
- CORS allowlist.
- Input validation using Zod or an equivalent established validation library.
- Rate limiting.
- Ownership validation.
- Safe error responses.
- Secure file upload validation.

Production:

- HTTPS.
- Secure cookies.
- HttpOnly cookies.
- Correct SameSite policy.
- No credentials in source control.
- No sensitive data in logs.

Do not use JWT merely to replace the confirmed session architecture without a demonstrated need.

## 10. REST API CONTRACTS

Preserve or adapt existing endpoints after repository inspection.

### Authentication

- POST /api/auth/register
- POST /api/auth/login
- POST /api/auth/logout
- GET /api/auth/me

### Destinations

- GET /api/destinations
- GET /api/destinations/:slug
- GET /api/moods

### Editorial Stories

- GET /api/stories
- GET /api/stories/:slug

### Community

- GET /api/posts
- GET /api/posts/:id
- POST /api/posts
- PUT /api/posts/:id
- DELETE /api/posts/:id
- POST /api/posts/:id/like
- DELETE /api/posts/:id/like
- POST /api/posts/:id/bookmark
- DELETE /api/posts/:id/bookmark
- GET /api/posts/:id/comments
- POST /api/posts/:id/comments
- POST /api/reports

### Profiles

- GET /api/users/:id/profile
- GET /api/users/:id/posts
- GET /api/users/me/activity

### Library

- GET /api/users/me/library
- POST /api/users/me/library
- DELETE /api/users/me/library/:documentId

### Collections

- GET /api/collections
- POST /api/collections
- GET /api/collections/:id
- PUT /api/collections/:id
- DELETE /api/collections/:id

### Moderation

- GET /api/moderation/posts/pending
- PATCH /api/moderation/posts/:id/approve
- PATCH /api/moderation/posts/:id/reject
- PATCH /api/moderation/posts/:id/hide
- GET /api/moderation/reports
- PATCH /api/moderation/reports/:id

### Passport and Quiz

Preserve the previously defined quiz, stamp, achievement and passport endpoints.

All API contracts must document:

- Request parameters.
- Request body.
- Response structure.
- Authentication requirements.
- Authorization requirements.
- Validation rules.
- Error cases.

GET /api/posts must return only approved and publicly visible posts for public users.

Private, draft, pending, rejected and hidden content must never leak through public endpoints.

## 11. FRONTEND PAGE REQUIREMENTS

Implement responsive pages for:

Public:

- Home.
- Explore Vietnam.
- Destination Detail.
- Stories & Culture.
- Story Detail.
- Hidden Vietnam.
- Community Feed.
- Community Post Detail.
- Public Member Profile.
- Public Collection.
- Login.
- Register.

Authenticated:

- My Profile.
- Create/Edit Post.
- My Library.
- My Passport.
- My Journal.
- My Favorites.
- My Bookmarks.
- My Collections.
- My Achievements.
- My Activity.

Administrative:

- Admin Dashboard.
- Editorial Content Management.
- Destination Management.
- User Management.
- Moderation Dashboard.
- Reports Management.

Do not show administrative functions to unauthorized users.

## 12. VISUAL DESIGN SYSTEM

Design direction:

Vintage Editorial Travel + Retro Vietnamese Aesthetic + Digital Travel Journal.

Reference materials:

1. https://www.behance.net/gallery/149110625/Viettrip-Travel-booking-App-UI-Design-Showcase
2. https://www.behance.net/gallery/149807325/Journey-on-Air-Brand-Experience-Identity-Design
3. https://www.behance.net/gallery/61152613/Petite-Passport
4. https://www.behance.net/gallery/176973577/VIETNAM-TRAVEL-BROCHURE

Use the user's supplied screenshot as the primary visual reference if it exists in the repository.

Do not copy designs directly.

### Color palette

- Cream: #FAF6EE
- Beige: #E8D1B2
- Deep Terracotta: #A83F2E
- Terracotta: #D96B43
- Deep Teal: #0F4C5C
- Light Teal: #6A9C9A
- Olive: #78834D
- Text: #3B3029
- Muted: #88796D
- White: #FFFFFF

### Typography and layout

- Editorial serif or script headings.
- Clean sans-serif body typography.
- Maximum 2–3 font families.
- Large destination photography.
- Asymmetric editorial compositions.
- Spacious layouts.
- Paper textures and thin borders.
- Passport stamp motifs.
- Consistent spacing and responsive behavior.

### Community-specific design

- Community Feed should resemble a curated travel magazine, not a generic social media dashboard.
- Support both short photo posts and long-form articles.
- Use editorial layouts for detailed stories.
- Use compact photo cards for casual sharing.
- Member Profile should resemble a digital travel journal.
- Collections should look like curated travel scrapbooks.
- My Library should resemble a personal reading collection.

Avoid:

- Generic SaaS dashboard styling.
- Excessive gradients.
- Excessive glassmorphism.
- Cramped layouts.
- Unnecessary animation.
- Identical cards for every content type.

### Responsive breakpoints

- Mobile: below 640px.
- Tablet: 640–1023px.
- Desktop: 1024px and above.

## 13. TEAM DEVELOPMENT

Team size: 4 members.

### Member 1 – Team Lead / Technical Owner

- Architecture.
- Project setup.
- Database schema coordination.
- Authentication and authorization.
- API contracts.
- Deployment.
- Integration and code review.

### Member 2 – Discovery

- Home.
- Explore.
- Destination pages.
- Stories & Culture.
- Hidden Vietnam.

### Member 3 – Community

- Community Feed.
- Posts.
- Image upload integration.
- Likes.
- Comments.
- Moderation.
- Reports.

### Member 4 – Personal Space

- Profile.
- Library.
- Passport.
- Journal.
- Favorites.
- Collections.
- Achievements.

### Git workflow

- main: stable releases.
- develop: integration.
- feature branches: individual tasks.
- Pull Request review before merge.
- Never commit .env files.
- Commit migration files.
- Coordinate schema changes through the designated database owner.

## 14. TESTING AND QUALITY ASSURANCE

Test the following:

### Core functionality

- Registration and login.
- Session persistence.
- Logout.
- Destination discovery.
- Story reading.
- Document saving.
- Quiz submission.
- Passport and achievement persistence.

### Community

- Post creation.
- Draft saving.
- Post submission.
- Moderation approval.
- Moderation rejection.
- Editing and resubmission.
- Published revision preservation.
- Likes.
- Comments.
- Bookmarks.
- Collections.
- Reports.
- Profile visibility.

### Security

- Unauthorized API access.
- Cross-user data access.
- Role escalation attempts.
- Unapproved content leakage.
- Invalid uploads.
- Oversized uploads.
- Session expiration.
- CSRF and CORS behavior.
- Rate limiting.

### Cloud deployment

- Vercel frontend routing.
- Vercel Function API behavior.
- Supabase connection reliability.
- Storage upload and retrieval.
- Cookie behavior on HTTPS.
- Preview/Production environment separation.
- Database migration safety.
- Error logging.

### Persistence

Verify data remains available after:

- Logout.
- Browser restart.
- Function instance restart.
- Deployment update.

## 15. MIGRATION AND DATABASE SAFETY

Use Drizzle Kit.

Workflow:

1. Inspect current schema.
2. Generate migration.
3. Review generated SQL.
4. Verify migration against a safe development environment.
5. Confirm backup and rollback strategy.
6. Apply migration deliberately.
7. Verify database integrity.

Never:

- Run destructive migrations without explicit approval.
- Drop tables or columns simply to simplify the schema.
- Reset the Supabase database.
- Run seed scripts against Production unintentionally.
- Execute migrations automatically during Vercel deployment.
- Print connection strings, passwords or service-role keys.

Because only one Supabase project is authorized, environment isolation and migration safety are mandatory review items.

## 16. IMPLEMENTATION PHASES

Phase 0 – Repository Audit and Architecture:

- Inspect repository.
- Inspect existing code and dependencies.
- Identify reusable components.
- Assess Vercel compatibility.
- Assess Supabase configuration.
- Review environment separation.
- Produce a gap analysis.
- Produce implementation plan.
- No destructive modifications.

Phase 1 – Foundation and Cloud Infrastructure:

- Frontend/backend integration.
- Express Vercel entrypoint.
- Supabase connection.
- Drizzle configuration.
- Storage integration.
- Authentication foundation.
- Environment configuration.

Phase 2 – Core Discovery:

- Home.
- Destinations.
- Destination Details.
- Stories & Culture.
- Search and filtering.
- Hidden Vietnam.

Phase 3 – Personal Account:

- Profile.
- Library.
- Passport.
- Quiz.
- Favorites.
- Journal.
- Achievements.

Phase 4 – Community:

- Feed.
- Posts.
- Images.
- Comments.
- Likes.
- Bookmarks.
- Collections.
- Moderation.
- Reports.

Phase 5 – Deployment, Integration and QA:

- Vercel Preview.
- Production deployment.
- Database verification.
- Storage verification.
- Security testing.
- Responsive testing.
- Documentation.
- Final acceptance.

Do not skip dependency prerequisites between phases.

## 17. ACCEPTANCE CRITERIA

The project is complete when:

1. Public users can explore destinations and read approved content.
2. Users can register and log in.
3. Personal data persists in PostgreSQL.
4. Users can save documents and content.
5. Users can earn and view passport stamps.
6. Users can create community posts.
7. Posts remain private until approved.
8. Moderators can approve or reject posts.
9. Users can interact with approved content.
10. Users cannot access other users' private data.
11. Admin can manage official content.
12. Images and documents use Supabase Storage.
13. Frontend and backend run on Vercel.
14. The deployed website is accessible through its Vercel domain.
15. Authentication and cookies work on production HTTPS.
16. The application is responsive.
17. Environment and migration safety are documented.
18. No critical security or data-integrity issues remain.

## 18. DOCUMENTATION AND FINAL DELIVERABLES

Maintain or create:

- README.md
- docs/architecture.md
- docs/database-schema.md
- docs/api-contracts.md
- docs/deployment.md
- docs/environment-setup.md
- docs/storage.md
- docs/moderation-workflow.md
- docs/testing.md
- docs/team-workflow.md

Include:

- Local setup instructions.
- Supabase setup instructions.
- Vercel deployment instructions.
- Environment variable names and descriptions.
- Migration workflow.
- Storage bucket configuration.
- Authentication and authorization design.
- Known limitations.

Never include actual credentials or secret values.

## 19. INITIAL COPILOT EXECUTION INSTRUCTIONS

IMPORTANT: Do not immediately rewrite or regenerate the entire project.

First execute Phase 0 only.

Inspect the existing repository and produce:

1. Current project structure.
2. Existing frontend architecture.
3. Existing backend architecture.
4. Existing database schema and migrations.
5. Existing authentication implementation.
6. Existing file upload implementation.
7. Existing UI and reusable components.
8. Existing functionality mapped to the new product scope.
9. Vercel compatibility assessment.
10. Supabase compatibility assessment.
11. Single-project environment isolation assessment.
12. Missing functionality.
13. Risks and dependencies.
14. Proposed implementation order.
15. Files that need modification.
16. Files that should be preserved.

Do not:

- Delete existing functionality.
- Replace the project structure without justification.
- Reset or modify the database.
- Run migrations.
- Create or modify Supabase projects.
- Deploy to Production.
- Expose secrets.
- Invent implementation or testing results.

After Phase 0, present a detailed report and wait for user approval before proceeding.

During subsequent phases:

- Implement incrementally.
- Explain important architectural changes.
- Run tests and type/syntax checks where applicable.
- Report actual results.
- Identify incomplete features.
- Do not claim a feature works unless it has been verified.

The objective is a functioning, secure, maintainable VietStamp V1 application, not merely a visual prototype or a collection of disconnected pages.

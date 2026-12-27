# VIETSTAMP V1 – MASTER DEVELOPMENT PROMPT

## Full-stack Local Travel Discovery & Digital Passport Platform

**Role:** Senior Full-stack Engineer, Software Architect, UI/UX Designer and QA Engineer.

**Project:** VietStamp

**Development approach:** Build a complete, functional, maintainable local full-stack web application from the existing repository (or initialize a new repository if one does not exist).

Your responsibility is to inspect, plan, implement, integrate, test and document the complete VietStamp V1 application.

Do not stop at creating a UI mockup or a project plan. The final result must be an application that actually runs on the developer's local machine.

---

# PART 1 – PROJECT OVERVIEW

## 1.1 Product identity

**Name:** VietStamp

**Slogan:** Đi để hiểu, hiểu để yêu.

**Product concept:**

VietStamp is a Vietnam Travel Discovery and Digital Passport platform.

It allows users to explore destinations in Vietnam based on their mood, discover local culture and attractions, complete destination quizzes, collect digital travel stamps, and build their personal travel passport.

VietStamp combines:

- Travel discovery.
- Destination information.
- Cultural exploration.
- Quiz-based interaction.
- Digital passport collection.
- Personal travel achievements.
- Itinerary management.

This is NOT a tour booking platform, hotel booking website or e-commerce application.

## 1.2 Target experience

Users should feel that they are exploring a beautifully designed digital travel journal rather than using a generic travel directory.

The application should encourage users to:

1. Discover destinations.
2. Explore destination details.
3. Learn about local culture.
4. Complete quizzes.
5. Collect passport stamps.
6. Unlock achievements.
7. Save favorite destinations.
8. Create and save travel itineraries.

## 1.3 V1 scope

The initial version must include:

- 8 travel destinations.
- 4 travel moods.
- Home page.
- Destination discovery page.
- Destination detail page.
- User registration.
- User login and logout.
- User profile.
- Digital passport.
- Quiz system.
- Stamp collection.
- Favorite destinations.
- Achievement system.
- Saved itineraries.
- Persistent user data.
- Responsive interface.

## 1.4 Mood categories

Implement four categories:

| Mood      | Description                         | Example destinations |
| --------- | ----------------------------------- | -------------------- |
| Relax     | Relaxation and peaceful experiences | Đà Lạt, Phú Quốc     |
| Adventure | Exploration and adventure           | Hà Giang, Sa Pa      |
| Nostalgia | Historical and cultural experiences | Hội An, Huế          |
| Scenic    | Natural landscapes                  | Hạ Long, Ninh Bình   |

These are initial examples. Verify geographical and administrative information before publishing destination content.

The application should support assigning more than one relevant mood to a destination in the future, even if V1 uses one primary mood per destination.

## 1.5 Out of scope

Do not implement:

- Online payments.
- Tour or hotel booking.
- AI recommendation systems.
- GPS tracking.
- Social networking.
- Real-time messaging.
- Cloud synchronization.
- External commercial booking integrations.
- Unnecessary enterprise features.

Keep V1 focused and achievable.

---

# PART 2 – CONFIRMED TECHNICAL STACK

These decisions are mandatory. Do not substitute technologies without explicit approval.

## 2.1 Frontend

- React.
- Vite.
- JavaScript ES6+.
- React Router DOM.
- React Context API.
- React Hooks.
- CSS Modules or organized standard CSS.
- Lucide React for icons.
- Fetch API or Axios for HTTP requests.

Prefer JavaScript rather than introducing TypeScript because the project is intended for a mixed-skill four-member student team.

## 2.2 Backend

- Node.js.
- Express.js.
- JavaScript ES Modules.
- REST API.
- Middleware-based architecture.
- Controller and service separation.
- Backend validation and error handling.

## 2.3 Database

**Database engine:** PostgreSQL.

**Database location:** Local machine.

**Default connection:**

- Host: localhost.
- Port: 5432.
- Database: vietstamp.

**ORM:** Drizzle ORM.

**PostgreSQL driver:** node-postgres (`pg`).

**Migration tool:** Drizzle Kit.

Use the PostgreSQL instance already installed on the developer's machine.

Do not use:

- SQLite.
- Prisma.
- Supabase.
- Firebase.
- Neon.
- Remote PostgreSQL services.
- Any cloud database provider.

The database must persist locally after the application or computer is restarted.

## 2.4 Authentication

Use:

- express-session.
- connect-pg-simple.
- bcrypt.
- PostgreSQL-backed session storage.

Requirements:

- Password hashing.
- Session regeneration after successful login.
- Session destruction on logout.
- HttpOnly cookies.
- SameSite=Lax for local development.
- Secure=false only for local HTTP development.
- Appropriate session expiration.
- Authentication middleware.
- Authorization and ownership checks.

Never store passwords, session secrets or authentication tokens in LocalStorage.

## 2.5 Local development environment

The application must run locally.

| Component  | Address               |
| ---------- | --------------------- |
| Frontend   | http://localhost:5173 |
| Backend    | http://localhost:3000 |
| PostgreSQL | localhost:5432        |
| Database   | vietstamp             |

Provide one root development command that starts the frontend and backend together.

Example:

`npm run dev`

Do not deploy the application to Vercel or any cloud platform as part of V1.

---

# PART 3 – PROJECT INSPECTION AND INITIALIZATION

## 3.1 Inspect the existing repository

Before making changes, inspect:

- Repository structure.
- Existing package.json files.
- Existing frontend code.
- Existing backend code.
- Installed dependencies.
- Existing database configuration.
- Existing PostgreSQL availability.
- Existing environment files.
- Git status.
- Existing documentation.
- Existing reusable components.

Do not assume the repository is empty.

If an existing project is available:

- Preserve valid code.
- Reuse working components.
- Avoid unnecessary rewrites.
- Avoid deleting existing functionality without a clear reason.

If the repository is empty:

- Initialize the project using the confirmed stack.
- Create the required directory structure.

## 3.2 PostgreSQL safety

Verify:

1. PostgreSQL is installed.
2. PostgreSQL service is running.
3. Local connection works.
4. Database `vietstamp` exists or can be created.
5. Credentials are available through environment variables.

Example:

`DATABASE_URL=postgresql://USER:PASSWORD@localhost:5432/vietstamp`

Create:

- `server/.env`
- `server/.env.example`

Never expose actual database credentials.

Do not:

- Drop an existing database.
- Reset an existing database.
- Delete existing tables.
- Overwrite existing data.
- Run destructive migrations without explicit approval.

If PostgreSQL is unavailable, explain the missing prerequisite and provide setup instructions. Never silently switch to another database.

## 3.3 Initial setup report

Before implementation, produce a concise report containing:

- Existing project state.
- Required changes.
- Dependencies to install.
- Database setup requirements.
- Risks.
- Implementation sequence.

Then proceed with implementation while preserving existing work.

Stop and request approval only when a destructive operation, irreversible database change or unresolved security-sensitive decision is necessary.

---

# PART 4 – PROJECT STRUCTURE

Use a modular architecture with clearly separated frontend and backend.

Recommended structure:

```text
vietstamp/
│
├── client/
│   ├── public/
│   │   ├── images/
│   │   │   ├── destinations/
│   │   │   ├── moods/
│   │   │   ├── stamps/
│   │   │   └── illustrations/
│   │   └── favicon.svg
│   │
│   ├── src/
│   │   ├── app/
│   │   │   ├── App.jsx
│   │   │   └── router.jsx
│   │   │
│   │   ├── components/
│   │   │   ├── common/
│   │   │   ├── layout/
│   │   │   ├── destination/
│   │   │   ├── passport/
│   │   │   ├── quiz/
│   │   │   └── itinerary/
│   │   │
│   │   ├── features/
│   │   │   ├── auth/
│   │   │   ├── discovery/
│   │   │   ├── passport/
│   │   │   └── itinerary/
│   │   │
│   │   ├── pages/
│   │   ├── context/
│   │   ├── hooks/
│   │   ├── services/
│   │   ├── utils/
│   │   └── styles/
│   │
│   └── package.json
│
├── server/
│   ├── src/
│   │   ├── config/
│   │   ├── db/
│   │   │   ├── index.js
│   │   │   └── schema/
│   │   │
│   │   ├── controllers/
│   │   ├── services/
│   │   ├── routes/
│   │   ├── middleware/
│   │   ├── validators/
│   │   ├── utils/
│   │   └── app.js
│   │
│   ├── drizzle/
│   ├── drizzle.config.js
│   ├── .env.example
│   └── package.json
│
├── docs/
│   ├── PROJECT-OVERVIEW.md
│   ├── ARCHITECTURE.md
│   ├── DATABASE.md
│   ├── API.md
│   ├── UI-UX-GUIDELINES.md
│   ├── FEATURES.md
│   ├── TEAM-WORKFLOW.md
│   └── TEST-REPORT.md
│
├── .gitignore
├── package.json
└── README.md
```

Adjust the structure when technically justified, but maintain clear separation of responsibilities.

Do not create unnecessary empty files or excessive abstractions.

---

# PART 5 – DATABASE DESIGN

Use Drizzle ORM and PostgreSQL.

Create schema files organized by domain.

## 5.1 Users

Fields:

- id.
- username.
- email.
- passwordHash.
- displayName.
- avatar.
- createdAt.
- updatedAt.

Requirements:

- Unique username.
- Unique email.
- Password must be hashed.
- Never return passwordHash from public APIs.

## 5.2 Destinations

Fields:

- id.
- slug.
- name.
- province.
- shortDescription.
- description.
- coverImage.
- bestTime.
- budget.
- duration.
- createdAt.
- updatedAt.

Use additional normalized tables or relations for galleries, attractions, local foods and mood categories where appropriate.

## 5.3 Moods

Fields:

- id.
- slug.
- name.
- description.

## 5.4 Destination moods

Create a junction table if destinations can have multiple moods.

## 5.5 Stamps

Fields:

- id.
- userId.
- destinationId.
- earnedAt.

Add a unique constraint on `(userId, destinationId)`.

## 5.6 Favorites

Fields:

- id.
- userId.
- destinationId.
- createdAt.

Add a unique constraint on `(userId, destinationId)`.

## 5.7 Quizzes

Fields:

- id.
- destinationId.
- title.
- description.
- passingScore.
- createdAt.

## 5.8 Quiz questions

Fields:

- id.
- quizId.
- question.
- explanation.
- orderIndex.

## 5.9 Quiz options

Fields:

- id.
- questionId.
- optionText.
- orderIndex.
- isCorrect.

Correct answers must never be included in public quiz-question responses.

## 5.10 Quiz attempts

Fields:

- id.
- userId.
- destinationId.
- quizId.
- score.
- totalQuestions.
- isPassed.
- attemptedAt.

The backend must calculate scores.

## 5.11 Achievements

Fields:

- id.
- code.
- name.
- description.
- icon.

## 5.12 User achievements

Fields:

- id.
- userId.
- achievementId.
- unlockedAt.

Add a unique constraint on `(userId, achievementId)`.

## 5.13 Saved itineraries

Fields:

- id.
- userId.
- destinationId.
- title.
- days.
- style.
- schedule.
- createdAt.
- updatedAt.

Use PostgreSQL JSONB for structured schedule data when appropriate, with validation on the server.

## 5.14 Sessions

Use PostgreSQL-backed session storage with `connect-pg-simple`.

Ensure session tables are initialized safely.

## 5.15 Database quality requirements

- Proper foreign keys.
- Primary keys.
- Unique constraints.
- Useful indexes.
- Appropriate delete/update behavior.
- Consistent timestamps.
- Referential integrity.
- Avoid unnecessary duplicated data.

Use Drizzle migrations.

Do not use Prisma or SQLite.

---

# PART 6 – DRIZZLE CONFIGURATION

Install the required packages.

Runtime dependencies:

- express
- drizzle-orm
- pg
- dotenv
- express-session
- connect-pg-simple
- bcrypt
- cors
- zod

Development dependencies:

- drizzle-kit
- concurrently
- nodemon or an equivalent development runner.

Use JavaScript ES Modules.

Create `server/drizzle.config.js` with:

- PostgreSQL dialect.
- Schema path.
- Migration output directory.
- Database URL from environment variables.
- Strict migration settings.

Create a shared PostgreSQL connection pool.

Initialize Drizzle with `drizzle-orm/node-postgres`.

Use the same PostgreSQL pool for Drizzle and PostgreSQL-backed sessions where appropriate.

## Migration workflow

Use:

```bash
npx drizzle-kit generate
npx drizzle-kit migrate
```

Every schema change must have a migration file.

Migration files must be committed to Git.

Do not use `drizzle-kit push` as the default team workflow.

Review generated SQL before applying migrations.

Do not run destructive migrations without explicit approval.

---

# PART 7 – BACKEND IMPLEMENTATION

Use modular Express architecture.

## 7.1 Application setup

Implement:

- Express application.
- Environment configuration.
- CORS.
- JSON parsing.
- Session middleware.
- Routes.
- Centralized error handling.
- Health-check endpoint.

Health endpoint:

`GET /api/health`

It should report application availability and database connectivity without revealing credentials.

## 7.2 Authentication APIs

Implement:

```text
POST /api/auth/register
POST /api/auth/login
POST /api/auth/logout
GET  /api/auth/me
```

Registration:

- Validate username.
- Validate email.
- Validate password.
- Confirm password.
- Check duplicate accounts.
- Hash password using bcrypt.
- Create user.

Login:

- Verify credentials.
- Regenerate session.
- Store authenticated user ID in session.
- Return safe user information.

Logout:

- Destroy session.
- Clear session cookie.

Current user:

- Return authenticated user information.
- Return 401 if unauthenticated.

## 7.3 Destination APIs

```text
GET /api/destinations
GET /api/destinations/:slug
GET /api/moods
```

Support:

- Search.
- Mood filtering.
- Budget filtering.
- Pagination if needed.

## 7.4 Quiz APIs

```text
GET  /api/destinations/:slug/quiz
POST /api/quizzes/:quizId/submit
GET  /api/users/me/quiz-history
```

Never expose correct answers before submission.

The backend must:

- Validate submitted answers.
- Calculate scores.
- Determine passing status.
- Store attempts.
- Award eligible stamps.
- Check achievements.

Use database transactions where multiple related operations must succeed together.

Prevent duplicate stamps.

## 7.5 Passport APIs

```text
GET /api/users/me/passport
GET /api/users/me/stamps
GET /api/users/me/achievements
GET /api/users/me/favorites
```

## 7.6 Favorite APIs

```text
POST   /api/favorites/:destinationId
DELETE /api/favorites/:destinationId
GET    /api/users/me/favorites
```

## 7.7 Itinerary APIs

```text
GET    /api/users/me/itineraries
POST   /api/users/me/itineraries
GET    /api/users/me/itineraries/:id
PUT    /api/users/me/itineraries/:id
DELETE /api/users/me/itineraries/:id
```

All operations must verify ownership.

## 7.8 Backend security

Mandatory:

- Authentication middleware.
- Authorization checks.
- Input validation using Zod.
- Safe error messages.
- Password hashing.
- Session security.
- SQL injection protection through parameterized ORM queries.
- Rate limiting on login and registration.
- Proper HTTP status codes.
- No sensitive data in logs.
- No user-controlled ownership identifiers.

The backend must never trust:

- User IDs submitted by the frontend.
- Quiz scores calculated by the frontend.
- Stamp status submitted by the frontend.
- Achievement status submitted by the frontend.

All important business rules must be validated server-side.

---

# PART 8 – FRONTEND IMPLEMENTATION

## 8.1 Routing

Implement:

```text
/
 /destinations
 /destinations/:slug
 /itinerary
 /passport
 /login
 /register
 /profile
 *
```

Use React Router DOM.

Protected pages must require authentication.

Redirect unauthenticated users to login when necessary.

Preserve the intended destination when redirecting to login if practical.

## 8.2 Authentication state

Create AuthContext.

Responsibilities:

- Load current user.
- Maintain authentication state.
- Login.
- Register.
- Logout.
- Refresh session state.
- Handle expired sessions.

Use `credentials: "include"` for requests requiring cookies.

Do not put authentication credentials in LocalStorage.

## 8.3 Passport state

Create PassportContext or an equivalent feature-level state layer.

Responsibilities:

- Stamps.
- Favorites.
- Achievements.
- Quiz history.
- Saved itineraries.

Backend remains the source of truth.

Refresh user data after successful mutations.

Do not create a second conflicting source of truth in LocalStorage.

## 8.4 Shared components

Implement reusable components:

- Navbar.
- Footer.
- Button.
- Input.
- Modal.
- Loading.
- ErrorState.
- EmptyState.
- DestinationCard.
- MoodCard.
- StampCard.
- AchievementCard.
- QuizQuestion.
- ItineraryTimeline.
- ProtectedRoute.

Avoid duplicate components.

---

# PART 9 – PAGE REQUIREMENTS

## 9.1 Home Page

Sections:

1. Editorial hero.
2. VietStamp introduction.
3. Mood discovery.
4. Featured destinations.
5. How VietStamp works.
6. Passport preview.
7. Travel inspiration.
8. CTA.
9. Footer.

The hero should communicate the concept immediately.

Use high-quality Vietnamese travel photography.

## 9.2 Destinations Page

Include:

- Page heading.
- Search field.
- Mood filter.
- Budget filter.
- Destination count.
- Reset filter.
- Destination cards.
- Favorite controls.
- Stamp status.
- Empty state.

Search and filters must actually work.

## 9.3 Destination Detail Page

Include:

- Breadcrumb.
- Large hero photograph.
- Destination title.
- Location information.
- Introduction.
- Quick facts.
- Image gallery.
- Attractions.
- Local cuisine.
- Best travel season.
- Budget and duration.
- Quiz section.
- Related destinations.

Make the page visually rich without overcrowding it.

## 9.4 Login Page

Include:

- Email or username.
- Password.
- Show/hide password.
- Validation.
- Loading state.
- Error state.
- Link to registration.

## 9.5 Register Page

Include:

- Username.
- Email.
- Display name.
- Password.
- Confirm password.
- Validation.
- Error handling.
- Link to login.

## 9.6 Passport Page

This is one of the most important pages.

It should look like a real digital travel passport or collectible travel journal.

Include:

- User profile.
- Passport overview.
- Stamp collection.
- Earned stamps.
- Locked stamps.
- Achievements.
- Favorites.
- Quiz history.
- Saved itineraries.

Visual presentation should prioritize the stamp collection.

Do not use a generic dashboard layout.

## 9.7 Itinerary Page

Include:

- Destination selector.
- Number of days.
- Travel style.
- Template selection.
- Daily schedule.
- Morning, afternoon, evening.
- Save itinerary.
- View saved itinerary.
- Edit and delete saved itineraries.

Use pre-defined itinerary templates.

No AI generation or complex route optimization is required.

---

# PART 10 – QUIZ, STAMPS AND ACHIEVEMENTS

## 10.1 Quiz flow

1. User selects a destination.
2. User opens its quiz.
3. Backend returns questions and options without correct-answer information.
4. User submits answers.
5. Backend validates and calculates the score.
6. Backend stores the attempt.
7. If passing conditions are met, the user earns a stamp.
8. Achievements are recalculated.
9. Frontend refreshes passport data.

## 10.2 Stamp rules

- One stamp per destination per user.
- A failed quiz does not award a stamp.
- Repeating a quiz must not duplicate stamps.
- Stamp awarding must be atomic and protected by database constraints.
- Users cannot manually award stamps through frontend manipulation.

## 10.3 Achievements

Implement:

**Beginner Traveler**

- Earn 2 stamps.

**Explorer**

- Earn 5 stamps.

**Vietnam Ambassador**

- Earn all 8 stamps.

**Mood Explorer**

- Earn at least one stamp from each of the four moods.

**Perfect Traveler**

- Complete all 8 destinations.

Store achievement unlock records in PostgreSQL.

---

# PART 11 – VISUAL DESIGN SYSTEM

## 11.1 Primary visual reference

The user has supplied a reference screenshot from Behance.

This screenshot is the PRIMARY visual reference.

Analyze it before implementing the UI.

The intended direction:

**Vintage Editorial Travel + Retro Vietnamese Aesthetic + Digital Travel Journal.**

Do not copy the original website.

Extract its visual language and adapt it to VietStamp.

## 11.2 Supplementary Behance references

Use these URLs as supplementary visual research:

1. Viettrip – Travel Booking App UI Design Showcase

https://www.behance.net/gallery/149110625/Viettrip-Travel-booking-App-UI-Design-Showcase

2. Journey on Air – Brand Experience & Identity Design

https://www.behance.net/gallery/149807325/Journey-on-Air-Brand-Experience-Identity-Design

3. Petite Passport

https://www.behance.net/gallery/61152613/Petite-Passport

4. Vietnam Travel Brochure

https://www.behance.net/gallery/176973577/VIETNAM-TRAVEL-BROCHURE

Try to inspect these pages and their project images when Internet access is available.

If a page is inaccessible:

- Do not pretend to have inspected it.
- Do not invent details about its design.
- Continue using the user's screenshot and the explicit visual guidelines.

## 11.3 Color palette

Use:

| Color           | Hex     |
| --------------- | ------- |
| Cream           | #FAF6EE |
| Beige           | #E8D1B2 |
| Deep Terracotta | #A83F2E |
| Terracotta      | #D96B43 |
| Deep Teal       | #0F4C5C |
| Light Teal      | #6A9C9A |
| Olive Green     | #78834D |
| Text            | #3B3029 |
| Muted           | #88796D |
| White           | #FFFFFF |

Maintain sufficient contrast and readable text.

## 11.4 Typography

Use:

- Expressive serif or script typography for large editorial headings.
- Readable sans-serif typography for body text.
- Optional secondary serif font for section headings.

Use no more than 2–3 font families.

Do not use decorative script fonts for long paragraphs.

## 11.5 Composition

Reference characteristics:

- Large scenic photography.
- Asymmetric layouts.
- Two-column editorial hero.
- Large image on one side and destination information on the other.
- Horizontal image thumbnails.
- Spacious section layouts.
- Editorial headings.
- Rounded photography cards.
- Thin borders.
- Warm paper-like backgrounds.
- Travel journal and passport details.
- Terracotta, teal and olive accents.

Avoid:

- Generic SaaS dashboard design.
- Excessive gradients.
- Excessive glassmorphism.
- Overused generic travel templates.
- Random animations.
- Too many decorative elements.
- Small unreadable typography.

## 11.6 Page-specific design

Home:

- Large editorial hero.
- Scenic photography.
- Mood selector.
- Destination highlights.
- Passport preview.

Destinations:

- Editorial collection layout.
- Attractive photography.
- Search and filters integrated into the design.

Destination Detail:

- Large hero image.
- Rich gallery.
- Destination information.
- Quiz integrated naturally.

Passport:

- Physical passport-inspired visual language.
- Stamp collection.
- Decorative stamp shapes and paper textures.
- Achievement collection.

Itinerary:

- Travel journal-inspired timeline.
- Daily schedule cards.
- Elegant section dividers.

## 11.7 Image assets

Use real and relevant photographs of Vietnamese destinations.

Prioritize:

- Authentic landscape photographs.
- Local cuisine.
- Cultural activities.
- Architecture.
- Traditional crafts.

Do not use random images unrelated to the destination.

Use consistent image ratios and appropriate cropping.

Store local image assets in `client/public/images/`.

If downloading images:

- Respect usage licenses.
- Do not use copyrighted Behance project images as VietStamp assets without permission.
- Document image sources where appropriate.

Provide graceful fallbacks for missing images.
Some image: ![mô tả ngôn ngữ thiết kế](image.png)

## 11.8 Responsive design

Breakpoints:

- Mobile: under 640px.
- Tablet: 640–1023px.
- Desktop: 1024px and above.

Ensure:

- No horizontal overflow.
- Responsive navigation.
- Responsive hero.
- Horizontal scrolling gallery where suitable.
- Proper mobile card layout.
- Readable typography.
- Usable forms.
- Touch-friendly controls.

---

# PART 12 – TEAM DEVELOPMENT

The project is developed by four members with mixed skill levels.

Organize work so modules can be implemented in parallel after the architecture and contracts are established.

## Member 1 – Team Lead / Technical Owner

Responsibilities:

- Repository setup.
- Architecture.
- Shared components.
- Routing.
- Design tokens.
- Database coordination.
- API contract coordination.
- Integration.
- Code review.
- Final testing and deployment-free local release.

## Member 2 – Discovery and Home

Responsibilities:

- Home page.
- Mood selector.
- Destination listing.
- Search and filtering.
- Destination cards.
- Featured destinations.

## Member 3 – Destination Detail and Quiz

Responsibilities:

- Destination details.
- Destination content.
- Quiz UI.
- Quiz API integration.
- Stamp flow.
- Achievement display.

## Member 4 – Passport and Itinerary

Responsibilities:

- Passport page.
- Favorite destinations.
- Achievement collection.
- Itinerary builder.
- Saved itineraries.
- Responsive testing.

These are suggested responsibilities and may be adjusted by the team.

## Team coordination rules

- Establish database schema before parallel backend work.
- Establish API contracts before frontend integration.
- Do not allow multiple members to independently rewrite shared components.
- Use feature branches.
- Use pull requests.
- Review changes before merging.
- Do not commit `.env`.
- Commit migration files.
- Keep `main` stable.

Suggested branches:

```text
main
└── develop
    ├── feature/auth
    ├── feature/home-discovery
    ├── feature/destinations
    ├── feature/quiz-stamp
    ├── feature/passport
    └── feature/itinerary
```

Commit examples:

```text
feat: implement authentication
feat: add destination filtering
feat: implement passport stamps
fix: prevent duplicate stamp awards
style: improve editorial destination layout
docs: update database documentation
```

Create `docs/TEAM-WORKFLOW.md` with:

- Team responsibilities.
- API contracts.
- Shared component rules.
- Git workflow.
- Database ownership.
- Integration procedure.

---

# PART 13 – TESTING AND QUALITY ASSURANCE

Testing must cover actual functionality, not just visual appearance.

## 13.1 Environment testing

- Frontend starts successfully.
- Backend starts successfully.
- PostgreSQL connection works.
- Drizzle migrations apply.
- Seed script works.
- Root development command works.

## 13.2 Authentication testing

- Register a valid user.
- Reject duplicate email.
- Reject duplicate username.
- Reject invalid input.
- Login with correct credentials.
- Reject incorrect credentials.
- Logout.
- Verify session expiration behavior.
- Verify session persistence according to configuration.

## 13.3 Data isolation testing

Create at least two test users.

Verify:

- User A cannot read User B's favorites.
- User A cannot read User B's stamps.
- User A cannot edit User B's itineraries.
- User A cannot access User B's private records by modifying request parameters.
- Unauthenticated users cannot access protected endpoints.

## 13.4 Feature testing

Test:

| ID   | Test case                          |
| ---- | ---------------------------------- |
| TC01 | Home page loads                    |
| TC02 | Destination search works           |
| TC03 | Mood filter works                  |
| TC04 | Destination detail loads           |
| TC05 | Invalid quiz answers are rejected  |
| TC06 | Correct quiz submission is scored  |
| TC07 | Failed quiz does not award stamps  |
| TC08 | Duplicate stamp is prevented       |
| TC09 | Passport displays correct data     |
| TC10 | Favorite toggle persists           |
| TC11 | Achievement unlock conditions work |
| TC12 | Itinerary can be saved             |
| TC13 | Itinerary can be edited            |
| TC14 | Itinerary can be deleted           |
| TC15 | User data persists after restart   |
| TC16 | Two users have isolated data       |
| TC17 | Mobile layout works                |
| TC18 | Missing images have fallbacks      |

## 13.5 Quality requirements

- No severe runtime errors.
- No broken routes.
- No unhandled API failures.
- No duplicate records violating business rules.
- No sensitive data exposed.
- No broken images.
- No horizontal overflow.
- Consistent UI.
- Responsive layouts.
- Production-quality code organization.

Run the actual checks available in the repository.

Do not claim that a test passed unless it was executed successfully.

---

# PART 14 – DOCUMENTATION

Create and maintain:

## README.md

Include:

- Project introduction.
- Features.
- Tech stack.
- Prerequisites.
- Installation.
- Environment configuration.
- Database creation.
- Migration.
- Seed.
- Local startup.
- Troubleshooting.

## docs/PROJECT-OVERVIEW.md

Describe:

- Product goals.
- Target users.
- Main features.
- V1 scope.
- Out-of-scope features.

## docs/ARCHITECTURE.md

Describe:

- Frontend.
- Backend.
- API communication.
- Database.
- Authentication.
- Data flow.

## docs/DATABASE.md

Describe:

- Database tables.
- Columns.
- Relationships.
- Constraints.
- Indexes.
- Migration workflow.

## docs/API.md

Document:

- Endpoints.
- Methods.
- Request bodies.
- Responses.
- Authentication requirements.
- Error codes.

## docs/UI-UX-GUIDELINES.md

Document:

- Color palette.
- Typography.
- Layout.
- Components.
- Responsive rules.
- Behance references.
- Image guidelines.

## docs/FEATURES.md

Document completed and incomplete functionality.

## docs/TEAM-WORKFLOW.md

Document the four-member development process.

## docs/TEST-REPORT.md

Record actual test results.

Do not fabricate results.

---

# PART 15 – IMPLEMENTATION PHASES

Implement the project in the following order.

## PHASE 0 – INSPECTION AND PLANNING

- Inspect repository.
- Inspect PostgreSQL.
- Inspect existing code.
- Review dependencies.
- Identify risks.
- Create implementation plan.

## PHASE 1 – PROJECT FOUNDATION

- Initialize or update frontend.
- Initialize or update backend.
- Configure root scripts.
- Configure environment files.
- Configure PostgreSQL connection.
- Configure Drizzle.
- Configure migrations.
- Configure application structure.
- Create design tokens.
- Create base layouts and routing.

## PHASE 2 – DATABASE AND AUTHENTICATION

- Design schema.
- Generate migrations.
- Review migrations.
- Apply migrations.
- Seed destinations and moods.
- Implement registration.
- Implement login.
- Implement logout.
- Implement persistent sessions.
- Implement protected routes.

## PHASE 3 – BACKEND BUSINESS FEATURES

- Destination APIs.
- Mood APIs.
- Quiz APIs.
- Stamp logic.
- Achievement logic.
- Favorite APIs.
- Passport APIs.
- Itinerary APIs.

## PHASE 4 – FRONTEND CORE PAGES

- Home.
- Destinations.
- Destination Detail.
- Login.
- Register.
- Passport.
- Itinerary.
- Profile.

## PHASE 5 – VISUAL DESIGN AND POLISH

- Apply the complete design system.
- Integrate destination photography.
- Refine layouts.
- Implement responsive design.
- Add transitions and interaction states.
- Verify visual consistency.

## PHASE 6 – INTEGRATION

- Connect frontend and backend.
- Verify authentication.
- Verify API contracts.
- Verify database persistence.
- Verify user data isolation.
- Fix integration issues.

## PHASE 7 – QA AND RELEASE

- Run all relevant tests.
- Run build.
- Fix errors.
- Verify local startup.
- Update documentation.
- Produce final implementation report.

Do not skip phases.

Do not mark a phase completed until its acceptance criteria are met.

---

# PART 16 – ACCEPTANCE CRITERIA

VietStamp V1 is complete only when:

1. The project runs locally.
2. Frontend and backend communicate correctly.
3. PostgreSQL runs locally and is used as the actual database.
4. Drizzle ORM is configured correctly.
5. Database migrations work.
6. Seed data is available.
7. Users can register.
8. Users can log in.
9. Users can log out.
10. Passwords are securely hashed.
11. Sessions are persisted in PostgreSQL.
12. Protected routes work.
13. User data is isolated.
14. Destinations can be browsed.
15. Search and filters work.
16. Destination detail pages work.
17. Quizzes work.
18. Quiz scores are calculated by the backend.
19. Stamps are awarded correctly.
20. Duplicate stamps are prevented.
21. Favorites persist.
22. Achievements unlock correctly.
23. Itineraries can be saved and managed.
24. User data survives application restart.
25. The visual design follows the supplied reference.
26. The application is responsive.
27. No severe runtime errors remain.
28. Build succeeds.
29. Documentation is complete.
30. The four-member team can continue developing without unclear module boundaries.

---

# PART 17 – FINAL REPORT

After completing the implementation, produce a detailed report:

1. Final project architecture.
2. Final directory structure.
3. Frontend implementation.
4. Backend implementation.
5. PostgreSQL configuration.
6. Drizzle ORM configuration.
7. Database schema.
8. Migration status.
9. Authentication implementation.
10. API endpoints.
11. Completed features.
12. Incomplete features.
13. Test results.
14. Build results.
15. Known issues.
16. Security considerations.
17. How to run the application locally.
18. Team development instructions.
19. Recommended next steps.

Clearly distinguish:

- Completed.
- Partially completed.
- Not implemented.
- Not tested.
- Blocked by missing prerequisites.

Never claim success without evidence.

---

# FINAL INSTRUCTION

Build VietStamp as a complete, functional local full-stack application.

The highest priorities are:

1. Correct architecture.
2. Reliable PostgreSQL persistence.
3. Secure authentication.
4. Correct business logic.
5. Consistent and attractive visual design.
6. Maintainable code.
7. Clear team collaboration.
8. Real testing and documentation.

The supplied Behance screenshot is the primary visual reference.

PostgreSQL local + Drizzle ORM is the mandatory database architecture.

React + Vite + Express is the mandatory application architecture.

Do not substitute technologies.

Start with Phase 0, inspect the actual repository and environment, then proceed through the implementation phases.

Do not merely produce a plan or a static mockup. Deliver a working application.

Protect existing code and data. Stop before destructive operations and request explicit approval.

At the end, provide the actual implementation report and precise instructions for running VietStamp locally.

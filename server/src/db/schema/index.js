import { pgTable, serial, varchar, text, timestamp, integer, boolean, uniqueIndex, index, jsonb } from 'drizzle-orm/pg-core';

export const users = pgTable('users', {
  id: serial('id').primaryKey(),
  username: varchar('username', { length: 50 }).notNull(),
  email: varchar('email', { length: 255 }).notNull(),
  passwordHash: varchar('password_hash', { length: 255 }).notNull(),
  displayName: varchar('display_name', { length: 100 }).notNull(),
  avatar: text('avatar'),
  createdAt: timestamp('created_at').defaultNow().notNull(),
  updatedAt: timestamp('updated_at').defaultNow().notNull(),
}, (table) => ({
  usernameUnique: uniqueIndex('users_username_unique').on(table.username),
  emailUnique: uniqueIndex('users_email_unique').on(table.email),
}));

export const destinations = pgTable('destinations', {
  id: serial('id').primaryKey(),
  slug: varchar('slug', { length: 100 }).notNull(),
  name: varchar('name', { length: 100 }).notNull(),
  province: varchar('province', { length: 100 }).notNull(),
  shortDescription: text('short_description').notNull(),
  description: text('description').notNull(),
  coverImage: text('cover_image'),
  bestTime: varchar('best_time', { length: 100 }),
  budget: varchar('budget', { length: 30 }),
  duration: varchar('duration', { length: 50 }),
  highlights: jsonb('highlights'),
  createdAt: timestamp('created_at').defaultNow().notNull(),
  updatedAt: timestamp('updated_at').defaultNow().notNull(),
}, (table) => ({
  slugUnique: uniqueIndex('destinations_slug_unique').on(table.slug),
  provinceIndex: index('destinations_province_index').on(table.province),
}));

export const moods = pgTable('moods', {
  id: serial('id').primaryKey(),
  slug: varchar('slug', { length: 50 }).notNull(),
  name: varchar('name', { length: 50 }).notNull(),
  description: text('description'),
}, (table) => ({ slugUnique: uniqueIndex('moods_slug_unique').on(table.slug) }));

export const destinationMoods = pgTable('destination_moods', {
  id: serial('id').primaryKey(),
  destinationId: integer('destination_id').notNull().references(() => destinations.id, { onDelete: 'cascade' }),
  moodId: integer('mood_id').notNull().references(() => moods.id, { onDelete: 'cascade' }),
}, (table) => ({
  uniqueDestinationMood: uniqueIndex('destination_moods_unique').on(table.destinationId, table.moodId),
}));

export const stamps = pgTable('stamps', {
  id: serial('id').primaryKey(),
  userId: integer('user_id').notNull().references(() => users.id, { onDelete: 'cascade' }),
  destinationId: integer('destination_id').notNull().references(() => destinations.id, { onDelete: 'cascade' }),
  earnedAt: timestamp('earned_at').defaultNow().notNull(),
}, (table) => ({ uniqueStamp: uniqueIndex('stamps_user_destination_unique').on(table.userId, table.destinationId) }));

export const favorites = pgTable('favorites', {
  id: serial('id').primaryKey(),
  userId: integer('user_id').notNull().references(() => users.id, { onDelete: 'cascade' }),
  destinationId: integer('destination_id').notNull().references(() => destinations.id, { onDelete: 'cascade' }),
  createdAt: timestamp('created_at').defaultNow().notNull(),
}, (table) => ({ uniqueFavorite: uniqueIndex('favorites_user_destination_unique').on(table.userId, table.destinationId) }));

export const quizzes = pgTable('quizzes', {
  id: serial('id').primaryKey(),
  destinationId: integer('destination_id').notNull().references(() => destinations.id, { onDelete: 'cascade' }),
  title: varchar('title', { length: 150 }).notNull(),
  description: text('description'),
  passingScore: integer('passing_score').default(70).notNull(),
  createdAt: timestamp('created_at').defaultNow().notNull(),
}, (table) => ({
  uniqueDestinationQuiz: uniqueIndex('quizzes_destination_unique').on(table.destinationId),
}));

export const quizQuestions = pgTable('quiz_questions', {
  id: serial('id').primaryKey(),
  quizId: integer('quiz_id').notNull().references(() => quizzes.id, { onDelete: 'cascade' }),
  question: text('question').notNull(),
  explanation: text('explanation'),
  orderIndex: integer('order_index').notNull(),
}, (table) => ({
  uniqueQuestionOrder: uniqueIndex('quiz_questions_order_unique').on(table.quizId, table.orderIndex),
}));

export const quizOptions = pgTable('quiz_options', {
  id: serial('id').primaryKey(),
  questionId: integer('question_id').notNull().references(() => quizQuestions.id, { onDelete: 'cascade' }),
  optionText: text('option_text').notNull(),
  orderIndex: integer('order_index').notNull(),
  isCorrect: boolean('is_correct').default(false).notNull(),
}, (table) => ({
  uniqueOptionOrder: uniqueIndex('quiz_options_order_unique').on(table.questionId, table.orderIndex),
}));

export const quizAttempts = pgTable('quiz_attempts', {
  id: serial('id').primaryKey(),
  userId: integer('user_id').notNull().references(() => users.id, { onDelete: 'cascade' }),
  destinationId: integer('destination_id').notNull().references(() => destinations.id, { onDelete: 'cascade' }),
  quizId: integer('quiz_id').notNull().references(() => quizzes.id, { onDelete: 'cascade' }),
  score: integer('score').notNull(),
  totalQuestions: integer('total_questions').notNull(),
  isPassed: boolean('is_passed').notNull(),
  attemptedAt: timestamp('attempted_at').defaultNow().notNull(),
});

export const achievements = pgTable('achievements', {
  id: serial('id').primaryKey(),
  code: varchar('code', { length: 50 }).notNull(),
  name: varchar('name', { length: 100 }).notNull(),
  description: text('description').notNull(),
  icon: varchar('icon', { length: 50 }),
}, (table) => ({ codeUnique: uniqueIndex('achievements_code_unique').on(table.code) }));

export const userAchievements = pgTable('user_achievements', {
  id: serial('id').primaryKey(),
  userId: integer('user_id').notNull().references(() => users.id, { onDelete: 'cascade' }),
  achievementId: integer('achievement_id').notNull().references(() => achievements.id, { onDelete: 'cascade' }),
  unlockedAt: timestamp('timestamp').defaultNow().notNull(),
}, (table) => ({ uniqueAchievement: uniqueIndex('user_achievements_unique').on(table.userId, table.achievementId) }));

export const itineraries = pgTable('itineraries', {
  id: serial('id').primaryKey(),
  userId: integer('user_id').notNull().references(() => users.id, { onDelete: 'cascade' }),
  destinationId: integer('destination_id').notNull().references(() => destinations.id, { onDelete: 'cascade' }),
  title: varchar('title', { length: 150 }).notNull(),
  days: integer('days').notNull(),
  style: varchar('style', { length: 50 }),
  schedule: jsonb('schedule').notNull(),
  createdAt: timestamp('created_at').defaultNow().notNull(),
  updatedAt: timestamp('updated_at').defaultNow().notNull(),
});

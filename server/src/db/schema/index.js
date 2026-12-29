import { sql } from 'drizzle-orm';
import { pgTable, serial, varchar, text, timestamp, integer, boolean, uniqueIndex, index, json, jsonb, check } from 'drizzle-orm/pg-core';

export const users = pgTable('users', {
  id: serial('id').primaryKey(),
  username: varchar('username', { length: 50 }).notNull(),
  email: varchar('email', { length: 255 }).notNull(),
  passwordHash: varchar('password_hash', { length: 255 }).notNull(),
  displayName: varchar('display_name', { length: 100 }).notNull(),
  avatar: text('avatar'),
  role: varchar('role', { length: 20 }).default('member').notNull(),
  emailVerified: boolean('email_verified').default(false).notNull(),
  emailVerifiedAt: timestamp('email_verified_at'),
  createdAt: timestamp('created_at').defaultNow().notNull(),
  updatedAt: timestamp('updated_at').defaultNow().notNull(),
}, (table) => ({
  usernameUnique: uniqueIndex('users_username_unique').on(table.username),
  emailUnique: uniqueIndex('users_email_unique').on(table.email),
  roleCheck: check('users_role_check', sql`${table.role} in ('member', 'moderator', 'admin')`),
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
  latitude: text('latitude'),
  longitude: text('longitude'),
  transportation: jsonb('transportation'),
  status: varchar('status', { length: 20 }).default('published').notNull(),
  reviewStatus: varchar('review_status', { length: 20 }).default('approved').notNull(),
  sourceNotes: text('source_notes'),
  reviewedBy: integer('reviewed_by').references(() => users.id, { onDelete: 'set null' }),
  reviewedAt: timestamp('reviewed_at'),
  createdAt: timestamp('created_at').defaultNow().notNull(),
  updatedAt: timestamp('updated_at').defaultNow().notNull(),
}, (table) => ({
  slugUnique: uniqueIndex('destinations_slug_unique').on(table.slug),
  provinceIndex: index('destinations_province_index').on(table.province),
  statusIndex: index('destinations_status_index').on(table.status, table.reviewStatus),
  destinationStatusCheck: check('destinations_status_check', sql`${table.status} in ('draft', 'pending', 'published', 'archived')`),
  destinationReviewCheck: check('destinations_review_status_check', sql`${table.reviewStatus} in ('draft', 'pending', 'approved', 'rejected')`),
}));

export const editorialStories = pgTable('editorial_stories', {
  id: serial('id').primaryKey(),
  slug: varchar('slug', { length: 160 }).notNull(),
  title: varchar('title', { length: 180 }).notNull(),
  category: varchar('category', { length: 100 }).notNull(),
  excerpt: text('excerpt').notNull(),
  destinationId: integer('destination_id').references(() => destinations.id, { onDelete: 'set null' }),
  readingMinutes: integer('reading_minutes').default(3).notNull(),
  sections: jsonb('sections').default(sql`'[]'::jsonb`).notNull(),
  sources: jsonb('sources').default(sql`'[]'::jsonb`).notNull(),
  coverImage: text('cover_image'),
  status: varchar('status', { length: 20 }).default('draft').notNull(),
  reviewStatus: varchar('review_status', { length: 20 }).default('draft').notNull(),
  sourceNotes: text('source_notes'),
  reviewedBy: integer('reviewed_by').references(() => users.id, { onDelete: 'set null' }),
  reviewedAt: timestamp('reviewed_at'),
  createdAt: timestamp('created_at').defaultNow().notNull(),
  updatedAt: timestamp('updated_at').defaultNow().notNull(),
}, (table) => ({
  slugUnique: uniqueIndex('editorial_stories_slug_unique').on(table.slug),
  destinationIndex: index('editorial_stories_destination_index').on(table.destinationId, table.status, table.reviewStatus),
  statusCheck: check('editorial_stories_status_check', sql`${table.status} in ('draft', 'pending', 'published', 'archived')`),
  reviewStatusCheck: check('editorial_stories_review_status_check', sql`${table.reviewStatus} in ('draft', 'pending', 'approved', 'rejected')`),
}));

export const hiddenPlaces = pgTable('hidden_places', {
  id: serial('id').primaryKey(),
  slug: varchar('slug', { length: 160 }).notNull(),
  title: varchar('title', { length: 160 }).notNull(),
  province: varchar('province', { length: 100 }),
  destinationId: integer('destination_id').references(() => destinations.id, { onDelete: 'set null' }),
  summary: text('summary').notNull(),
  sourceTitle: varchar('source_title', { length: 255 }).notNull(),
  sourceUrl: text('source_url').notNull(),
  coverImage: text('cover_image'),
  status: varchar('status', { length: 20 }).default('draft').notNull(),
  reviewStatus: varchar('review_status', { length: 20 }).default('draft').notNull(),
  sourceNotes: text('source_notes'),
  reviewedBy: integer('reviewed_by').references(() => users.id, { onDelete: 'set null' }),
  reviewedAt: timestamp('reviewed_at'),
  createdAt: timestamp('created_at').defaultNow().notNull(),
  updatedAt: timestamp('updated_at').defaultNow().notNull(),
}, (table) => ({
  slugUnique: uniqueIndex('hidden_places_slug_unique').on(table.slug),
  destinationIndex: index('hidden_places_destination_index').on(table.destinationId, table.status, table.reviewStatus),
  statusCheck: check('hidden_places_status_check', sql`${table.status} in ('draft', 'pending', 'published', 'archived')`),
  reviewStatusCheck: check('hidden_places_review_status_check', sql`${table.reviewStatus} in ('draft', 'pending', 'approved', 'rejected')`),
}));

export const contentSubmissions = pgTable('content_submissions', {
  id: serial('id').primaryKey(),
  contributorId: integer('contributor_id').notNull().references(() => users.id, { onDelete: 'cascade' }),
  contentType: varchar('content_type', { length: 30 }).notNull(),
  title: varchar('title', { length: 180 }).notNull(),
  province: varchar('province', { length: 100 }),
  destinationId: integer('destination_id').references(() => destinations.id, { onDelete: 'set null' }),
  category: varchar('category', { length: 100 }),
  summary: text('summary').notNull(),
  details: text('details'),
  sourceTitle: varchar('source_title', { length: 255 }),
  sourceUrl: text('source_url'),
  status: varchar('status', { length: 20 }).default('pending').notNull(),
  reviewerId: integer('reviewer_id').references(() => users.id, { onDelete: 'set null' }),
  reviewerNote: text('reviewer_note'),
  linkedContentType: varchar('linked_content_type', { length: 30 }),
  linkedContentId: integer('linked_content_id'),
  reviewedAt: timestamp('reviewed_at'),
  createdAt: timestamp('created_at').defaultNow().notNull(),
  updatedAt: timestamp('updated_at').defaultNow().notNull(),
}, (table) => ({
  contributorIndex: index('content_submissions_contributor_index').on(table.contributorId, table.createdAt),
  reviewIndex: index('content_submissions_review_index').on(table.status, table.createdAt),
  contentTypeCheck: check('content_submissions_type_check', sql`${table.contentType} in ('destination', 'story', 'hidden_place')`),
  statusCheck: check('content_submissions_status_check', sql`${table.status} in ('pending', 'accepted', 'rejected')`),
  linkedTypeCheck: check('content_submissions_linked_type_check', sql`${table.linkedContentType} is null or ${table.linkedContentType} in ('destination', 'story', 'hidden_place')`),
}));

export const authTokens = pgTable('auth_tokens', {
  id: serial('id').primaryKey(),
  userId: integer('user_id').notNull().references(() => users.id, { onDelete: 'cascade' }),
  purpose: varchar('purpose', { length: 30 }).notNull(),
  tokenHash: varchar('token_hash', { length: 64 }).notNull(),
  expiresAt: timestamp('expires_at').notNull(),
  usedAt: timestamp('used_at'),
  createdAt: timestamp('created_at').defaultNow().notNull(),
}, (table) => ({
  tokenHashUnique: uniqueIndex('auth_tokens_hash_unique').on(table.tokenHash),
  purposeIndex: index('auth_tokens_purpose_index').on(table.userId, table.purpose, table.usedAt),
  purposeCheck: check('auth_tokens_purpose_check', sql`${table.purpose} in ('email_verification', 'password_reset')`),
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
  status: varchar('status', { length: 20 }).default('published').notNull(),
  reviewStatus: varchar('review_status', { length: 20 }).default('approved').notNull(),
  sourceNotes: text('source_notes'),
  reviewedBy: integer('reviewed_by').references(() => users.id, { onDelete: 'set null' }),
  reviewedAt: timestamp('reviewed_at'),
  createdAt: timestamp('created_at').defaultNow().notNull(),
}, (table) => ({
  uniqueDestinationQuiz: uniqueIndex('quizzes_destination_unique').on(table.destinationId),
  quizStatusCheck: check('quizzes_status_check', sql`${table.status} in ('draft', 'pending', 'published', 'archived')`),
  quizReviewCheck: check('quizzes_review_status_check', sql`${table.reviewStatus} in ('draft', 'pending', 'approved', 'rejected')`),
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
  shareToken: varchar('share_token', { length: 64 }),
  createdAt: timestamp('created_at').defaultNow().notNull(),
  updatedAt: timestamp('updated_at').defaultNow().notNull(),
}, (table) => ({
  shareTokenUnique: uniqueIndex('itineraries_share_token_unique').on(table.shareToken),
}));

export const posts = pgTable('posts', {
  id: serial('id').primaryKey(),
  authorId: integer('author_id').notNull().references(() => users.id, { onDelete: 'cascade' }),
  hiddenAt: timestamp('hidden_at'),
  deletedAt: timestamp('deleted_at'),
  createdAt: timestamp('created_at').defaultNow().notNull(),
  updatedAt: timestamp('updated_at').defaultNow().notNull(),
}, (table) => ({
  authorIndex: index('posts_author_index').on(table.authorId, table.createdAt),
  publicIndex: index('posts_public_index').on(table.hiddenAt, table.deletedAt, table.createdAt),
}));

export const postRevisions = pgTable('post_revisions', {
  id: serial('id').primaryKey(),
  postId: integer('post_id').notNull().references(() => posts.id, { onDelete: 'cascade' }),
  revisionNumber: integer('revision_number').notNull(),
  title: varchar('title', { length: 180 }).notNull(),
  body: text('body').notNull(),
  status: varchar('status', { length: 20 }).default('draft').notNull(),
  isPublished: boolean('is_published').default(false).notNull(),
  rejectionReason: text('rejection_reason'),
  reviewedBy: integer('reviewed_by').references(() => users.id, { onDelete: 'set null' }),
  submittedAt: timestamp('submitted_at'),
  reviewedAt: timestamp('reviewed_at'),
  createdAt: timestamp('created_at').defaultNow().notNull(),
  updatedAt: timestamp('updated_at').defaultNow().notNull(),
}, (table) => ({
  postRevisionUnique: uniqueIndex('post_revisions_post_number_unique').on(table.postId, table.revisionNumber),
  postStatusIndex: index('post_revisions_status_index').on(table.status, table.submittedAt),
  publishedRevisionUnique: uniqueIndex('post_revisions_published_unique').on(table.postId).where(sql`${table.isPublished}`),
  statusCheck: check('post_revisions_status_check', sql`${table.status} in ('draft', 'pending', 'approved', 'rejected')`),
  publishedStatusCheck: check('post_revisions_published_status_check', sql`not ${table.isPublished} or ${table.status} = 'approved'`),
}));

export const postCategories = pgTable('post_categories', {
  id: serial('id').primaryKey(),
  slug: varchar('slug', { length: 40 }).notNull(),
  name: varchar('name', { length: 80 }).notNull(),
  isActive: boolean('is_active').default(true).notNull(),
}, (table) => ({ slugUnique: uniqueIndex('post_categories_slug_unique').on(table.slug) }));

export const postCategoryRelations = pgTable('post_category_relations', {
  id: serial('id').primaryKey(),
  revisionId: integer('revision_id').notNull().references(() => postRevisions.id, { onDelete: 'cascade' }),
  categoryId: integer('category_id').notNull().references(() => postCategories.id, { onDelete: 'restrict' }),
}, (table) => ({
  uniqueRevisionCategory: uniqueIndex('post_category_relations_unique').on(table.revisionId, table.categoryId),
}));

export const postDestinations = pgTable('post_destinations', {
  id: serial('id').primaryKey(),
  revisionId: integer('revision_id').notNull().references(() => postRevisions.id, { onDelete: 'cascade' }),
  destinationId: integer('destination_id').notNull().references(() => destinations.id, { onDelete: 'cascade' }),
}, (table) => ({
  uniqueRevisionDestination: uniqueIndex('post_destinations_unique').on(table.revisionId, table.destinationId),
}));

export const moderationLogs = pgTable('moderation_logs', {
  id: serial('id').primaryKey(),
  postId: integer('post_id').notNull().references(() => posts.id, { onDelete: 'cascade' }),
  revisionId: integer('revision_id').references(() => postRevisions.id, { onDelete: 'set null' }),
  moderatorId: integer('moderator_id').notNull().references(() => users.id, { onDelete: 'restrict' }),
  action: varchar('action', { length: 20 }).notNull(),
  reason: text('reason'),
  createdAt: timestamp('created_at').defaultNow().notNull(),
}, (table) => ({
  postLogIndex: index('moderation_logs_post_index').on(table.postId, table.createdAt),
  moderatorLogIndex: index('moderation_logs_moderator_index').on(table.moderatorId, table.createdAt),
  actionCheck: check('moderation_logs_action_check', sql`${table.action} in ('approve', 'reject', 'hide', 'unhide')`),
}));

export const storageAssets = pgTable('storage_assets', {
  id: serial('id').primaryKey(),
  ownerUserId: integer('owner_user_id').notNull().references(() => users.id),
  bucket: varchar('bucket', { length: 40 }).notNull(),
  objectPath: varchar('object_path', { length: 512 }).notNull(),
  originalName: varchar('original_name', { length: 255 }).notNull(),
  contentType: varchar('content_type', { length: 100 }).notNull(),
  sizeBytes: integer('size_bytes').notNull(),
  visibility: varchar('visibility', { length: 16 }).notNull(),
  createdAt: timestamp('created_at').defaultNow().notNull(),
  updatedAt: timestamp('updated_at').defaultNow().notNull(),
}, (table) => ({
  bucketPathUnique: uniqueIndex('storage_assets_bucket_path_unique').on(table.bucket, table.objectPath),
  ownerVisibilityIndex: index('storage_assets_owner_visibility_index').on(table.ownerUserId, table.visibility),
  bucketCheck: check('storage_assets_bucket_check', sql`${table.bucket} in ('avatars', 'post-images', 'destination-images', 'documents', 'editorial-images')`),
  sizeCheck: check('storage_assets_size_check', sql`${table.sizeBytes} > 0`),
  visibilityCheck: check('storage_assets_visibility_check', sql`${table.visibility} in ('private', 'pending', 'public')`),
  documentsPrivateCheck: check('storage_assets_documents_private_check', sql`${table.bucket} <> 'documents' or ${table.visibility} = 'private'`),
}));

export const postLikes = pgTable('post_likes', {
  id: serial('id').primaryKey(),
  postId: integer('post_id').notNull().references(() => posts.id, { onDelete: 'cascade' }),
  userId: integer('user_id').notNull().references(() => users.id, { onDelete: 'cascade' }),
  createdAt: timestamp('created_at').defaultNow().notNull(),
}, (table) => ({
  postUserUnique: uniqueIndex('post_likes_post_user_unique').on(table.postId, table.userId),
  postIndex: index('post_likes_post_index').on(table.postId, table.createdAt),
}));

export const postBookmarks = pgTable('post_bookmarks', {
  id: serial('id').primaryKey(),
  postId: integer('post_id').notNull().references(() => posts.id, { onDelete: 'cascade' }),
  userId: integer('user_id').notNull().references(() => users.id, { onDelete: 'cascade' }),
  createdAt: timestamp('created_at').defaultNow().notNull(),
}, (table) => ({
  postUserUnique: uniqueIndex('post_bookmarks_post_user_unique').on(table.postId, table.userId),
  userIndex: index('post_bookmarks_user_index').on(table.userId, table.createdAt),
}));

export const postComments = pgTable('post_comments', {
  id: serial('id').primaryKey(),
  postId: integer('post_id').notNull().references(() => posts.id, { onDelete: 'cascade' }),
  authorId: integer('author_id').notNull().references(() => users.id, { onDelete: 'cascade' }),
  body: text('body').notNull(),
  hiddenAt: timestamp('hidden_at'),
  deletedAt: timestamp('deleted_at'),
  createdAt: timestamp('created_at').defaultNow().notNull(),
  updatedAt: timestamp('updated_at').defaultNow().notNull(),
}, (table) => ({
  postCreatedIndex: index('post_comments_post_created_index').on(table.postId, table.createdAt),
  authorIndex: index('post_comments_author_index').on(table.authorId, table.createdAt),
}));

export const postReports = pgTable('post_reports', {
  id: serial('id').primaryKey(),
  postId: integer('post_id').notNull().references(() => posts.id, { onDelete: 'cascade' }),
  commentId: integer('comment_id').references(() => postComments.id, { onDelete: 'cascade' }),
  reporterId: integer('reporter_id').notNull().references(() => users.id, { onDelete: 'cascade' }),
  reason: varchar('reason', { length: 30 }).notNull(),
  details: text('details'),
  status: varchar('status', { length: 20 }).default('pending').notNull(),
  moderatorId: integer('moderator_id').references(() => users.id, { onDelete: 'set null' }),
  resolutionNote: text('resolution_note'),
  reviewedAt: timestamp('reviewed_at'),
  createdAt: timestamp('created_at').defaultNow().notNull(),
}, (table) => ({
  postTargetUnique: uniqueIndex('post_reports_reporter_post_unique')
    .on(table.reporterId, table.postId)
    .where(sql`${table.commentId} is null`),
  commentTargetUnique: uniqueIndex('post_reports_reporter_comment_unique')
    .on(table.reporterId, table.commentId)
    .where(sql`${table.commentId} is not null`),
  statusCreatedIndex: index('post_reports_status_created_index').on(table.status, table.createdAt),
  reasonCheck: check('post_reports_reason_check', sql`${table.reason} in ('spam', 'harassment', 'misinformation', 'other')`),
  statusCheck: check('post_reports_status_check', sql`${table.status} in ('pending', 'resolved', 'dismissed')`),
}));

export const session = pgTable('session', {
  sid: varchar('sid').primaryKey(),
  sess: json('sess').notNull(),
  expire: timestamp('expire', { precision: 6 }).notNull(),
}, (table) => ({
  expireIndex: index('IDX_session_expire').on(table.expire),
}));

import express from 'express';
import { and, desc, eq, inArray, isNull, sql } from 'drizzle-orm';
import { z } from 'zod';
import { db } from '../db/index.js';
import * as schema from '../db/schema/index.js';

const postInput = z.object({
  title: z.string().trim().min(3).max(180),
  body: z.string().trim().min(20).max(20000),
  categorySlug: z.string().trim().min(1).max(40).regex(/^[a-z_]+$/),
  destinationId: z.number().int().positive().nullable().optional(),
  action: z.enum(['draft', 'submit']).default('submit'),
});

const postIdSchema = z.coerce.number().int().positive();

const requireAuth = (req, res, next) => {
  if (!req.session.userId) return res.status(401).json({ message: 'Yêu cầu đăng nhập.' });
  next();
};

const requireModerator = async (req, res, next) => {
  if (!req.session.userId) return res.status(401).json({ message: 'Yêu cầu đăng nhập.' });
  const [user] = await db.select({ role: schema.users.role })
    .from(schema.users)
    .where(eq(schema.users.id, req.session.userId));
  if (!user || !['moderator', 'admin'].includes(user.role)) {
    return res.status(403).json({ message: 'Bạn không có quyền kiểm duyệt nội dung.' });
  }
  next();
};

async function validatePostReferences(data, res) {
  const [category] = await db.select({ id: schema.postCategories.id })
    .from(schema.postCategories)
    .where(and(eq(schema.postCategories.slug, data.categorySlug), eq(schema.postCategories.isActive, true)));
  if (!category) {
    res.status(400).json({ message: 'Chủ đề bài viết không hợp lệ.' });
    return null;
  }
  if (data.destinationId) {
    const [destination] = await db.select({ id: schema.destinations.id })
      .from(schema.destinations)
      .where(eq(schema.destinations.id, data.destinationId));
    if (!destination) {
      res.status(400).json({ message: 'Điểm đến không hợp lệ.' });
      return null;
    }
  }
  return category.id;
}

async function saveRevisionReferences(transaction, revisionId, categoryId, destinationId) {
  await transaction.insert(schema.postCategoryRelations).values({ revisionId, categoryId });
  if (destinationId) {
    await transaction.insert(schema.postDestinations).values({ revisionId, destinationId });
  }
}

async function getPublishedPosts({ postId, postIds, authorId, categorySlug, limit, offset, viewerId }) {
  const conditions = [
    eq(schema.postRevisions.isPublished, true),
    isNull(schema.posts.hiddenAt),
    isNull(schema.posts.deletedAt),
  ];
  if (postId) conditions.push(eq(schema.posts.id, postId));
  if (postIds) conditions.push(inArray(schema.posts.id, postIds));
  if (authorId) conditions.push(eq(schema.posts.authorId, authorId));
  if (categorySlug) conditions.push(eq(schema.postCategories.slug, categorySlug));
  const isLiked = viewerId
    ? sql`exists (select 1 from post_likes where post_id = ${schema.posts.id} and user_id = ${viewerId})`
    : sql`false`;
  const isBookmarked = viewerId
    ? sql`exists (select 1 from post_bookmarks where post_id = ${schema.posts.id} and user_id = ${viewerId})`
    : sql`false`;

  return db.select({
    id: schema.posts.id,
    createdAt: schema.posts.createdAt,
    updatedAt: schema.posts.updatedAt,
    author: {
      id: schema.users.id,
      displayName: schema.users.displayName,
      avatar: schema.users.avatar,
    },
    revision: {
      id: schema.postRevisions.id,
      title: schema.postRevisions.title,
      body: schema.postRevisions.body,
      status: schema.postRevisions.status,
      publishedAt: schema.postRevisions.reviewedAt,
    },
    category: {
      slug: schema.postCategories.slug,
      name: schema.postCategories.name,
    },
    destination: {
      id: schema.destinations.id,
      slug: schema.destinations.slug,
      name: schema.destinations.name,
      province: schema.destinations.province,
    },
    likeCount: sql`(select count(*)::int from post_likes where post_id = ${schema.posts.id})`,
    commentCount: sql`(select count(*)::int from post_comments where post_id = ${schema.posts.id} and hidden_at is null and deleted_at is null)`,
    isLiked,
    isBookmarked,
  }).from(schema.posts)
    .innerJoin(schema.postRevisions, and(
      eq(schema.postRevisions.postId, schema.posts.id),
      eq(schema.postRevisions.isPublished, true),
    ))
    .innerJoin(schema.users, eq(schema.users.id, schema.posts.authorId))
    .leftJoin(schema.postCategoryRelations, eq(schema.postCategoryRelations.revisionId, schema.postRevisions.id))
    .leftJoin(schema.postCategories, eq(schema.postCategories.id, schema.postCategoryRelations.categoryId))
    .leftJoin(schema.postDestinations, eq(schema.postDestinations.revisionId, schema.postRevisions.id))
    .leftJoin(schema.destinations, eq(schema.destinations.id, schema.postDestinations.destinationId))
    .where(and(...conditions))
    .orderBy(desc(schema.posts.createdAt))
    .limit(limit)
    .offset(offset);
}

async function getOwnedPost(postId, userId) {
  const [post] = await db.select().from(schema.posts).where(and(
    eq(schema.posts.id, postId),
    eq(schema.posts.authorId, userId),
    isNull(schema.posts.deletedAt),
  ));
  return post;
}

async function getPublicPost(postId) {
  const [post] = await db.select({ id: schema.posts.id })
    .from(schema.posts)
    .innerJoin(schema.postRevisions, and(
      eq(schema.postRevisions.postId, schema.posts.id),
      eq(schema.postRevisions.isPublished, true),
    ))
    .where(and(
      eq(schema.posts.id, postId),
      isNull(schema.posts.hiddenAt),
      isNull(schema.posts.deletedAt),
    ));
  return post;
}

const router = express.Router();

router.get('/post-categories', async (_req, res) => {
  const categories = await db.select({
    slug: schema.postCategories.slug,
    name: schema.postCategories.name,
  }).from(schema.postCategories)
    .where(eq(schema.postCategories.isActive, true))
    .orderBy(schema.postCategories.name);
  res.json({ categories });
});

router.get('/posts', async (req, res) => {
  const query = z.object({
    category: z.string().trim().max(40).optional(),
    page: z.coerce.number().int().min(1).default(1),
    limit: z.coerce.number().int().min(1).max(30).default(12),
  }).parse(req.query);
  const posts = await getPublishedPosts({
    categorySlug: query.category,
    limit: query.limit,
    offset: (query.page - 1) * query.limit,
    viewerId: req.session.userId,
  });
  res.json({ posts, page: query.page, limit: query.limit });
});

router.get('/users/me/bookmarks', requireAuth, async (req, res) => {
  const bookmarks = await db.select({
    postId: schema.postBookmarks.postId,
    savedAt: schema.postBookmarks.createdAt,
  }).from(schema.postBookmarks)
    .where(eq(schema.postBookmarks.userId, req.session.userId))
    .orderBy(desc(schema.postBookmarks.createdAt))
    .limit(100);
  if (!bookmarks.length) return res.json({ bookmarks: [] });
  const posts = await getPublishedPosts({
    postIds: bookmarks.map((bookmark) => bookmark.postId),
    limit: bookmarks.length,
    offset: 0,
    viewerId: req.session.userId,
  });
  const postsById = new Map(posts.map((post) => [post.id, post]));
  res.json({
    bookmarks: bookmarks.flatMap((bookmark) => {
      const post = postsById.get(bookmark.postId);
      return post ? [{ ...post, savedAt: bookmark.savedAt }] : [];
    }),
  });
});

router.get('/posts/:id', async (req, res) => {
  const postId = postIdSchema.parse(req.params.id);
  const [publishedPost] = await getPublishedPosts({
    postId,
    limit: 1,
    offset: 0,
    viewerId: req.session.userId,
  });
  if (req.session.userId) {
    const post = await getOwnedPost(postId, req.session.userId);
    if (post) {
      const [revision] = await db.select().from(schema.postRevisions)
        .where(eq(schema.postRevisions.postId, postId))
        .orderBy(desc(schema.postRevisions.revisionNumber))
        .limit(1);
      if (revision && (!revision.isPublished || !publishedPost)) {
        return res.json({ post: {
          id: post.id,
          authorId: post.authorId,
          createdAt: post.createdAt,
          revision,
        } });
      }
    }
  }

  if (publishedPost) return res.json({ post: publishedPost });
  res.status(404).json({ message: 'Không tìm thấy bài viết.' });
});

router.get('/posts/:id/comments', async (req, res) => {
  const postId = postIdSchema.parse(req.params.id);
  if (!await getPublicPost(postId)) return res.status(404).json({ message: 'Không tìm thấy bài viết.' });
  const comments = await db.select({
    id: schema.postComments.id,
    postId: schema.postComments.postId,
    authorId: schema.postComments.authorId,
    body: schema.postComments.body,
    createdAt: schema.postComments.createdAt,
    authorName: schema.users.displayName,
  }).from(schema.postComments)
    .innerJoin(schema.users, eq(schema.users.id, schema.postComments.authorId))
    .where(and(
      eq(schema.postComments.postId, postId),
      isNull(schema.postComments.hiddenAt),
      isNull(schema.postComments.deletedAt),
    ))
    .orderBy(schema.postComments.createdAt)
    .limit(100);
  res.json({ comments });
});

router.post('/posts/:id/comments', requireAuth, async (req, res) => {
  const postId = postIdSchema.parse(req.params.id);
  const { body } = z.object({ body: z.string().trim().min(1).max(2000) }).parse(req.body);
  if (!await getPublicPost(postId)) return res.status(404).json({ message: 'Không tìm thấy bài viết.' });
  const [comment] = await db.insert(schema.postComments).values({
    postId,
    authorId: req.session.userId,
    body,
  }).returning({
    id: schema.postComments.id,
    postId: schema.postComments.postId,
    authorId: schema.postComments.authorId,
    body: schema.postComments.body,
    createdAt: schema.postComments.createdAt,
  });
  const [user] = await db.select({ authorName: schema.users.displayName })
    .from(schema.users)
    .where(eq(schema.users.id, req.session.userId));
  res.status(201).json({ comment: { ...comment, authorName: user.authorName } });
});

router.delete('/posts/:postId/comments/:commentId', requireAuth, async (req, res) => {
  const postId = postIdSchema.parse(req.params.postId);
  const commentId = postIdSchema.parse(req.params.commentId);
  const [comment] = await db.update(schema.postComments)
    .set({ deletedAt: new Date(), updatedAt: new Date() })
    .where(and(
      eq(schema.postComments.id, commentId),
      eq(schema.postComments.postId, postId),
      eq(schema.postComments.authorId, req.session.userId),
      isNull(schema.postComments.deletedAt),
    ))
    .returning({ id: schema.postComments.id });
  if (!comment) return res.status(404).json({ message: 'Không tìm thấy bình luận.' });
  res.status(204).end();
});

router.post('/posts/:id/like', requireAuth, async (req, res) => {
  const postId = postIdSchema.parse(req.params.id);
  if (!await getPublicPost(postId)) return res.status(404).json({ message: 'Không tìm thấy bài viết.' });
  await db.insert(schema.postLikes)
    .values({ postId, userId: req.session.userId })
    .onConflictDoNothing();
  res.json({ ok: true });
});

router.delete('/posts/:id/like', requireAuth, async (req, res) => {
  const postId = postIdSchema.parse(req.params.id);
  await db.delete(schema.postLikes).where(and(
    eq(schema.postLikes.postId, postId),
    eq(schema.postLikes.userId, req.session.userId),
  ));
  res.status(204).end();
});

router.post('/posts/:id/bookmark', requireAuth, async (req, res) => {
  const postId = postIdSchema.parse(req.params.id);
  if (!await getPublicPost(postId)) return res.status(404).json({ message: 'Không tìm thấy bài viết.' });
  await db.insert(schema.postBookmarks)
    .values({ postId, userId: req.session.userId })
    .onConflictDoNothing();
  res.json({ ok: true });
});

router.delete('/posts/:id/bookmark', requireAuth, async (req, res) => {
  const postId = postIdSchema.parse(req.params.id);
  await db.delete(schema.postBookmarks).where(and(
    eq(schema.postBookmarks.postId, postId),
    eq(schema.postBookmarks.userId, req.session.userId),
  ));
  res.status(204).end();
});

async function submitReport(req, res, commentId = null) {
  const postId = postIdSchema.parse(req.params.id);
  const data = z.object({
    reason: z.enum(['spam', 'harassment', 'misinformation', 'other']),
    details: z.string().trim().max(1000).optional(),
  }).parse(req.body);
  if (!await getPublicPost(postId)) return res.status(404).json({ message: 'Không tìm thấy bài viết.' });

  const [post] = await db.select({ authorId: schema.posts.authorId })
    .from(schema.posts)
    .where(eq(schema.posts.id, postId));
  if (!commentId && post.authorId === req.session.userId) {
    return res.status(400).json({ message: 'Bạn không thể báo cáo bài viết của chính mình.' });
  }
  if (commentId) {
    const [comment] = await db.select({ authorId: schema.postComments.authorId })
      .from(schema.postComments)
      .where(and(
        eq(schema.postComments.id, commentId),
        eq(schema.postComments.postId, postId),
        isNull(schema.postComments.hiddenAt),
        isNull(schema.postComments.deletedAt),
      ));
    if (!comment) return res.status(404).json({ message: 'Không tìm thấy bình luận.' });
    if (comment.authorId === req.session.userId) {
      return res.status(400).json({ message: 'Bạn không thể báo cáo bình luận của chính mình.' });
    }
  }
  const [report] = await db.insert(schema.postReports).values({
    postId,
    commentId,
    reporterId: req.session.userId,
    reason: data.reason,
    details: data.details || null,
  }).onConflictDoNothing().returning({ id: schema.postReports.id });
  if (!report) return res.status(409).json({ message: 'Bạn đã gửi báo cáo cho nội dung này.' });
  res.status(201).json({ report });
}

router.post('/posts/:id/reports', requireAuth, (req, res) => submitReport(req, res));

router.post('/posts/:id/comments/:commentId/reports', requireAuth, (req, res) => {
  return submitReport(req, res, postIdSchema.parse(req.params.commentId));
});

router.post('/posts', requireAuth, async (req, res) => {
  const data = postInput.parse(req.body);
  const categoryId = await validatePostReferences(data, res);
  if (!categoryId) return;
  const status = data.action === 'submit' ? 'pending' : 'draft';
  const post = await db.transaction(async (transaction) => {
    const [createdPost] = await transaction.insert(schema.posts)
      .values({ authorId: req.session.userId })
      .returning();
    const [revision] = await transaction.insert(schema.postRevisions).values({
      postId: createdPost.id,
      revisionNumber: 1,
      title: data.title,
      body: data.body,
      status,
      submittedAt: status === 'pending' ? new Date() : null,
    }).returning();
    await saveRevisionReferences(transaction, revision.id, categoryId, data.destinationId);
    return { id: createdPost.id, revisionId: revision.id, status };
  });
  res.status(201).json({ post });
});

router.put('/posts/:id', requireAuth, async (req, res) => {
  const postId = postIdSchema.parse(req.params.id);
  const data = postInput.parse(req.body);
  const categoryId = await validatePostReferences(data, res);
  if (!categoryId) return;
  const post = await getOwnedPost(postId, req.session.userId);
  if (!post) return res.status(404).json({ message: 'Không tìm thấy bài viết.' });

  const revisions = await db.select().from(schema.postRevisions)
    .where(eq(schema.postRevisions.postId, postId))
    .orderBy(desc(schema.postRevisions.revisionNumber));
  const current = revisions[0];
  if (!current) return res.status(404).json({ message: 'Không tìm thấy bản thảo.' });

  const createRevision = current.status === 'approved' || current.status === 'rejected';
  const status = data.action === 'submit' ? 'pending' : 'draft';
  const saved = await db.transaction(async (transaction) => {
    let revision;
    if (createRevision) {
      [revision] = await transaction.insert(schema.postRevisions).values({
        postId,
        revisionNumber: current.revisionNumber + 1,
        title: data.title,
        body: data.body,
        status,
        submittedAt: status === 'pending' ? new Date() : null,
      }).returning();
    } else {
      [revision] = await transaction.update(schema.postRevisions).set({
        title: data.title,
        body: data.body,
        status,
        rejectionReason: null,
        submittedAt: status === 'pending' ? new Date() : null,
        updatedAt: new Date(),
      }).where(eq(schema.postRevisions.id, current.id)).returning();
      await transaction.delete(schema.postCategoryRelations)
        .where(eq(schema.postCategoryRelations.revisionId, current.id));
      await transaction.delete(schema.postDestinations)
        .where(eq(schema.postDestinations.revisionId, current.id));
    }
    await saveRevisionReferences(transaction, revision.id, categoryId, data.destinationId);
    await transaction.update(schema.posts).set({ updatedAt: new Date() }).where(eq(schema.posts.id, postId));
    return revision;
  });
  res.json({ post: { id: postId, revisionId: saved.id, status: saved.status } });
});

router.delete('/posts/:id', requireAuth, async (req, res) => {
  const postId = postIdSchema.parse(req.params.id);
  const [post] = await db.update(schema.posts).set({ deletedAt: new Date(), updatedAt: new Date() })
    .where(and(
      eq(schema.posts.id, postId),
      eq(schema.posts.authorId, req.session.userId),
      isNull(schema.posts.deletedAt),
    )).returning({ id: schema.posts.id });
  if (!post) return res.status(404).json({ message: 'Không tìm thấy bài viết.' });
  res.status(204).end();
});

router.get('/moderation/posts/pending', requireModerator, async (_req, res) => {
  const posts = await db.select({
    id: schema.posts.id,
    authorId: schema.posts.authorId,
    authorName: schema.users.displayName,
    revisionId: schema.postRevisions.id,
    revisionNumber: schema.postRevisions.revisionNumber,
    title: schema.postRevisions.title,
    body: schema.postRevisions.body,
    submittedAt: schema.postRevisions.submittedAt,
  }).from(schema.postRevisions)
    .innerJoin(schema.posts, eq(schema.posts.id, schema.postRevisions.postId))
    .innerJoin(schema.users, eq(schema.users.id, schema.posts.authorId))
    .where(and(eq(schema.postRevisions.status, 'pending'), isNull(schema.posts.deletedAt)))
    .orderBy(schema.postRevisions.submittedAt);
  res.json({ posts });
});

router.get('/moderation/reports/pending', requireModerator, async (_req, res) => {
  const reports = await db.select({
    id: schema.postReports.id,
    postId: schema.postReports.postId,
    commentId: schema.postReports.commentId,
    reason: schema.postReports.reason,
    details: schema.postReports.details,
    createdAt: schema.postReports.createdAt,
    reporterName: schema.users.displayName,
    postTitle: schema.postRevisions.title,
    commentBody: schema.postComments.body,
  }).from(schema.postReports)
    .innerJoin(schema.posts, eq(schema.posts.id, schema.postReports.postId))
    .innerJoin(schema.users, eq(schema.users.id, schema.postReports.reporterId))
    .innerJoin(schema.postRevisions, and(
      eq(schema.postRevisions.postId, schema.posts.id),
      eq(schema.postRevisions.isPublished, true),
    ))
    .leftJoin(schema.postComments, eq(schema.postComments.id, schema.postReports.commentId))
    .where(eq(schema.postReports.status, 'pending'))
    .orderBy(schema.postReports.createdAt)
    .limit(100);
  res.json({ reports });
});

router.patch('/moderation/reports/:id/resolve', requireModerator, async (req, res) => {
  const reportId = postIdSchema.parse(req.params.id);
  const { action, note } = z.object({
    action: z.enum(['hide', 'dismiss']),
    note: z.string().trim().max(1000).optional(),
  }).parse(req.body);
  const reviewedAt = new Date();
  const resolved = await db.transaction(async (transaction) => {
    const [report] = await transaction.select().from(schema.postReports)
      .where(and(
        eq(schema.postReports.id, reportId),
        eq(schema.postReports.status, 'pending'),
      ));
    if (!report) return null;
    if (action === 'hide') {
      if (report.commentId) {
        await transaction.update(schema.postComments)
          .set({ hiddenAt: reviewedAt, updatedAt: reviewedAt })
          .where(and(
            eq(schema.postComments.id, report.commentId),
            isNull(schema.postComments.hiddenAt),
            isNull(schema.postComments.deletedAt),
          ));
      } else {
        await transaction.update(schema.posts)
          .set({ hiddenAt: reviewedAt, updatedAt: reviewedAt })
          .where(and(eq(schema.posts.id, report.postId), isNull(schema.posts.deletedAt)));
      }
      const [published] = await transaction.select({ id: schema.postRevisions.id })
        .from(schema.postRevisions)
        .where(and(
          eq(schema.postRevisions.postId, report.postId),
          eq(schema.postRevisions.isPublished, true),
        ));
      await transaction.insert(schema.moderationLogs).values({
        postId: report.postId,
        revisionId: published?.id || null,
        moderatorId: req.session.userId,
        action: 'hide',
        reason: note || `Report #${report.id}: ${report.reason}`,
      });
    }
    await transaction.update(schema.postReports).set({
      status: action === 'hide' ? 'resolved' : 'dismissed',
      moderatorId: req.session.userId,
      resolutionNote: note || null,
      reviewedAt,
    }).where(eq(schema.postReports.id, reportId));
    return true;
  });
  if (!resolved) return res.status(404).json({ message: 'Không tìm thấy báo cáo đang chờ xử lý.' });
  res.json({ ok: true });
});

router.patch('/moderation/posts/:id/approve', requireModerator, async (req, res) => {
  const postId = postIdSchema.parse(req.params.id);
  const reviewedAt = new Date();
  const result = await db.transaction(async (transaction) => {
    const [pending] = await transaction.select().from(schema.postRevisions)
      .where(and(eq(schema.postRevisions.postId, postId), eq(schema.postRevisions.status, 'pending')))
      .orderBy(desc(schema.postRevisions.revisionNumber))
      .limit(1);
    if (!pending) return null;
    const [post] = await transaction.select({ id: schema.posts.id }).from(schema.posts)
      .where(and(eq(schema.posts.id, postId), isNull(schema.posts.deletedAt)));
    if (!post) return null;
    await transaction.update(schema.postRevisions).set({ isPublished: false })
      .where(and(eq(schema.postRevisions.postId, postId), eq(schema.postRevisions.isPublished, true)));
    await transaction.update(schema.postRevisions).set({
      status: 'approved',
      isPublished: true,
      rejectionReason: null,
      reviewedBy: req.session.userId,
      reviewedAt,
      updatedAt: reviewedAt,
    }).where(eq(schema.postRevisions.id, pending.id));
    await transaction.update(schema.posts).set({ hiddenAt: null, updatedAt: reviewedAt })
      .where(eq(schema.posts.id, postId));
    await transaction.insert(schema.moderationLogs).values({
      postId,
      revisionId: pending.id,
      moderatorId: req.session.userId,
      action: 'approve',
    });
    return pending.id;
  });
  if (!result) return res.status(404).json({ message: 'Không tìm thấy bài viết đang chờ duyệt.' });
  res.json({ ok: true, revisionId: result });
});

router.patch('/moderation/posts/:id/reject', requireModerator, async (req, res) => {
  const postId = postIdSchema.parse(req.params.id);
  const { reason } = z.object({ reason: z.string().trim().min(3).max(1000) }).parse(req.body);
  const reviewedAt = new Date();
  const result = await db.transaction(async (transaction) => {
    const [pending] = await transaction.select().from(schema.postRevisions)
      .where(and(eq(schema.postRevisions.postId, postId), eq(schema.postRevisions.status, 'pending')))
      .orderBy(desc(schema.postRevisions.revisionNumber))
      .limit(1);
    if (!pending) return null;
    const [post] = await transaction.select({ id: schema.posts.id }).from(schema.posts)
      .where(and(eq(schema.posts.id, postId), isNull(schema.posts.deletedAt)));
    if (!post) return null;
    await transaction.update(schema.postRevisions).set({
      status: 'rejected',
      isPublished: false,
      rejectionReason: reason,
      reviewedBy: req.session.userId,
      reviewedAt,
      updatedAt: reviewedAt,
    }).where(eq(schema.postRevisions.id, pending.id));
    await transaction.insert(schema.moderationLogs).values({
      postId,
      revisionId: pending.id,
      moderatorId: req.session.userId,
      action: 'reject',
      reason,
    });
    return pending.id;
  });
  if (!result) return res.status(404).json({ message: 'Không tìm thấy bài viết đang chờ duyệt.' });
  res.json({ ok: true, revisionId: result });
});

router.patch('/moderation/posts/:id/hide', requireModerator, async (req, res) => {
  const postId = postIdSchema.parse(req.params.id);
  const { reason } = z.object({ reason: z.string().trim().min(3).max(1000) }).parse(req.body);
  const hiddenAt = new Date();
  const result = await db.transaction(async (transaction) => {
    const [post] = await transaction.update(schema.posts).set({ hiddenAt, updatedAt: hiddenAt })
      .where(and(eq(schema.posts.id, postId), isNull(schema.posts.deletedAt)))
      .returning({ id: schema.posts.id });
    if (!post) return false;
    const [published] = await transaction.select({ id: schema.postRevisions.id })
      .from(schema.postRevisions)
      .where(and(eq(schema.postRevisions.postId, postId), eq(schema.postRevisions.isPublished, true)));
    await transaction.insert(schema.moderationLogs).values({
      postId,
      revisionId: published?.id || null,
      moderatorId: req.session.userId,
      action: 'hide',
      reason,
    });
    return true;
  });
  if (!result) return res.status(404).json({ message: 'Không tìm thấy bài viết.' });
  res.json({ ok: true });
});

export default router;

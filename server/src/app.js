import 'dotenv/config';
import express from 'express';
import cors from 'cors';
import session from 'express-session';
import pgSessionFactory from 'connect-pg-simple';
import bcrypt from 'bcrypt';
import { rateLimit } from 'express-rate-limit';
import { z } from 'zod';
import { eq, and, ilike, or, inArray, ne, isNull, desc, count, sql } from 'drizzle-orm';
import { db, pool } from './db/index.js';
import * as schema from './db/schema/index.js';
import { getSessionStoreConfig } from './auth/session-store-config.js';
import { getSessionCookieOptions, getSessionSecret, isDeploymentEnvironment, isTrustedRequestOrigin } from './auth/request-security.js';
import { createAuthToken, EmailDeliveryError, sendAuthEmail } from './auth/email-service.js';
import communityRouter from './community/router.js';

const app = express();
const PgSession = pgSessionFactory(session);

const sessionSecret = getSessionSecret();
if (!(process.env.DATABASE_URL || process.env.SUPABASE_URL) || !sessionSecret || sessionSecret.length < 32) {
  throw new Error('DATABASE_URL and a SESSION_SECRET of at least 32 characters are required.');
}

app.set('trust proxy', 1);
if (!isDeploymentEnvironment()) app.use(cors({ origin: 'http://localhost:5173', credentials: true }));
app.use('/api', (req, res, next) => {
  if (!['POST', 'PUT', 'PATCH', 'DELETE'].includes(req.method)) return next();
  const requestOrigin = `${req.protocol}://${req.get('host')}`;
  if (!isTrustedRequestOrigin(req.get('origin'), requestOrigin)) {
    return res.status(403).json({ message: 'Nguồn yêu cầu không hợp lệ.' });
  }
  next();
});
app.use(express.json({ limit: '1mb' }));
app.use(session({
  store: new PgSession({ pool, tableName: 'session', ...getSessionStoreConfig() }),
  secret: sessionSecret,
  name: process.env.SESSION_COOKIE_NAME || 'vietstamp.sid',
  resave: false,
  saveUninitialized: false,
  cookie: getSessionCookieOptions(),
}));

const authLimit = rateLimit({ windowMs: 15 * 60 * 1000, limit: 30, standardHeaders: true, legacyHeaders: false });
const emailRequestLimit = rateLimit({ windowMs: 15 * 60 * 1000, limit: 5, standardHeaders: true, legacyHeaders: false });
const contentSubmissionLimit = rateLimit({ windowMs: 60 * 60 * 1000, limit: 5, standardHeaders: true, legacyHeaders: false });

const requireAuth = (req, res, next) => {
  if (!req.session.userId) return res.status(401).json({ message: 'Yêu cầu đăng nhập.' });
  next();
};

const requireAdmin = async (req, res, next) => {
  if (!req.session.userId) return res.status(401).json({ message: 'Yêu cầu đăng nhập.' });
  const [user] = await db.select({ role: schema.users.role }).from(schema.users).where(eq(schema.users.id, req.session.userId));
  if (!user || user.role !== 'admin') return res.status(403).json({ message: 'Chỉ quản trị viên mới có quyền truy cập.' });
  next();
};

const requireContentModerator = async (req, res, next) => {
  try {
    if (!req.session.userId) return res.status(401).json({ message: 'Yêu cầu đăng nhập.' });
    const [user] = await db.select({ role: schema.users.role }).from(schema.users).where(eq(schema.users.id, req.session.userId));
    if (!user || !['moderator', 'admin'].includes(user.role)) {
      return res.status(403).json({ message: 'Bạn không có quyền duyệt nội dung.' });
    }
    next();
  } catch (error) { next(error); }
};

const slugify = (value) => value
  .normalize('NFD')
  .replace(/[\u0300-\u036f]/g, '')
  .replace(/[đĐ]/g, 'd')
  .toLowerCase()
  .replace(/[^a-z0-9]+/g, '-')
  .replace(/^-|-$/g, '')
  .slice(0, 150);

async function uniqueContentSlug(transaction, table, baseSlug, maxLength) {
  for (let suffix = 0; suffix < 100; suffix += 1) {
    const tail = suffix ? `-${suffix + 1}` : '';
    const candidate = `${baseSlug.slice(0, maxLength - tail.length)}${tail}`;
    const [existing] = await transaction.select({ id: table.id }).from(table).where(eq(table.slug, candidate));
    if (!existing) return candidate;
  }
  throw new Error('Không thể tạo đường dẫn duy nhất cho nội dung.');
}

const safeUser = (user) => user ? {
  id: user.id,
  username: user.username,
  email: user.email,
  displayName: user.displayName,
  avatar: user.avatar,
  role: user.role,
  emailVerified: user.emailVerified,
  emailVerifiedAt: user.emailVerifiedAt,
  createdAt: user.createdAt,
} : null;

const setSessionUser = (req, userId) => new Promise((resolve, reject) => {
  req.session.regenerate((error) => {
    if (error) return reject(error);
    req.session.userId = userId;
    req.session.save((saveError) => saveError ? reject(saveError) : resolve());
  });
});

app.get('/api/health', async (_req, res) => {
  try {
    await pool.query('SELECT 1');
    res.json({ status: 'ok', database: 'connected' });
  } catch {
    res.status(503).json({ status: 'degraded', database: 'unavailable' });
  }
});

app.post('/api/auth/register', authLimit, async (req, res, next) => {
  try {
    const data = z.object({
      username: z.string().trim().min(3).max(50).regex(/^[a-zA-Z0-9_.-]+$/),
      email: z.string().trim().email().max(255),
      displayName: z.string().trim().min(2).max(100),
      password: z.string().min(8).max(72),
      confirmPassword: z.string(),
    }).refine((v) => v.password === v.confirmPassword, { message: 'Xác nhận mật khẩu không khớp.', path: ['confirmPassword'] }).parse(req.body);
    const existing = await db.select({ id: schema.users.id }).from(schema.users).where(or(eq(schema.users.email, data.email.toLowerCase()), eq(schema.users.username, data.username)));
    if (existing.length) return res.status(409).json({ message: 'Tên đăng nhập hoặc email đã được sử dụng.' });
    const [user] = await db.insert(schema.users).values({
      username: data.username,
      email: data.email.toLowerCase(),
      displayName: data.displayName,
      passwordHash: await bcrypt.hash(data.password, 12),
    }).returning();
    await setSessionUser(req, user.id);
    res.status(201).json({ user: safeUser(user) });
  } catch (error) { next(error); }
});

app.post('/api/auth/login', authLimit, async (req, res, next) => {
  try {
    const data = z.object({ identifier: z.string().trim().min(1), password: z.string().min(1) }).parse(req.body);
    const [user] = await db.select().from(schema.users).where(or(eq(schema.users.username, data.identifier), eq(schema.users.email, data.identifier.toLowerCase())));
    if (!user || !(await bcrypt.compare(data.password, user.passwordHash))) return res.status(401).json({ message: 'Thông tin đăng nhập không đúng.' });
    await setSessionUser(req, user.id);
    res.json({ user: safeUser(user) });
  } catch (error) { next(error); }
});

app.post('/api/auth/logout', (req, res, next) => {
  req.session.destroy((error) => {
    if (error) return next(error);
    res.clearCookie(process.env.SESSION_COOKIE_NAME || 'vietstamp.sid', getSessionCookieOptions());
    res.status(204).end();
  });
});

app.get('/api/auth/me', async (req, res, next) => {
  try {
    if (!req.session.userId) return res.status(401).json({ message: 'Chưa đăng nhập.' });
    const [user] = await db.select().from(schema.users).where(eq(schema.users.id, req.session.userId));
    res.json({ user: safeUser(user) });
  } catch (error) { next(error); }
});

app.post('/api/auth/verify-email/request', requireAuth, emailRequestLimit, async (req, res, next) => {
  try {
    const [user] = await db.select().from(schema.users).where(eq(schema.users.id, req.session.userId));
    if (!user) return res.status(404).json({ message: 'Không tìm thấy tài khoản.' });
    if (user.emailVerified) return res.json({ message: 'Email đã được xác minh.' });
    await db.delete(schema.authTokens).where(and(eq(schema.authTokens.userId, user.id), eq(schema.authTokens.purpose, 'email_verification')));
    const { token, tokenHash } = createAuthToken();
    await db.insert(schema.authTokens).values({
      userId: user.id,
      purpose: 'email_verification',
      tokenHash,
      expiresAt: new Date(Date.now() + 24 * 60 * 60 * 1000),
    });
    const link = `${process.env.APP_URL || 'http://localhost:5173'}/verify-email?token=${encodeURIComponent(token)}`;
    let delivery;
    try {
      delivery = await sendAuthEmail({
        to: user.email,
        subject: 'Xác minh email VietStamp',
        text: `Mở liên kết sau để xác minh email: ${link}`,
        html: `<p>Mở liên kết sau để xác minh email VietStamp:</p><p><a href="${link}">${link}</a></p>`,
      });
    } catch (error) {
      if (!(error instanceof EmailDeliveryError)) throw error;
      console.error('[email] Verification delivery failed:', error.message);
      return res.status(503).json({ message: 'Không gửi được email xác minh. Vui lòng thử lại sau.', deliveryStatus: 'failed' });
    }
    res.json({
      message: 'Email xác minh đã được Resend chấp nhận. Hãy kiểm tra hộp thư đến và thư rác.',
      verificationSent: delivery.accepted,
      deliveryStatus: 'accepted',
    });
  } catch (error) { next(error); }
});

app.post('/api/auth/verify-email/confirm', async (req, res, next) => {
  try {
    const data = z.object({ token: z.string().min(32).max(128) }).parse(req.body);
    const crypto = await import('node:crypto');
    const hash = crypto.createHash('sha256').update(data.token).digest('hex');
    const [tokenRow] = await db.select().from(schema.authTokens).where(and(
      eq(schema.authTokens.tokenHash, hash),
      eq(schema.authTokens.purpose, 'email_verification'),
      isNull(schema.authTokens.usedAt),
    ));
    if (!tokenRow || tokenRow.expiresAt <= new Date()) return res.status(400).json({ message: 'Liên kết xác minh không hợp lệ hoặc đã hết hạn.' });
    await db.update(schema.authTokens).set({ usedAt: new Date() }).where(eq(schema.authTokens.id, tokenRow.id));
    const [user] = await db.update(schema.users).set({ emailVerified: true, emailVerifiedAt: new Date(), updatedAt: new Date() }).where(eq(schema.users.id, tokenRow.userId)).returning();
    res.json({ message: 'Email đã được xác minh.', user: safeUser(user) });
  } catch (error) { next(error); }
});

app.post('/api/auth/password/forgot', emailRequestLimit, async (req, res, next) => {
  try {
    const data = z.object({ email: z.string().trim().email().max(255) }).parse(req.body);
    const [user] = await db.select().from(schema.users).where(eq(schema.users.email, data.email.toLowerCase()));
    let link = '';
    if (user) {
      await db.delete(schema.authTokens).where(and(eq(schema.authTokens.userId, user.id), eq(schema.authTokens.purpose, 'password_reset')));
      const { token, tokenHash } = createAuthToken();
      await db.insert(schema.authTokens).values({
        userId: user.id,
        purpose: 'password_reset',
        tokenHash,
        expiresAt: new Date(Date.now() + 60 * 60 * 1000),
      });
      link = `${process.env.APP_URL || 'http://localhost:5173'}/reset-password?token=${encodeURIComponent(token)}`;
    }
    let delivery;
    try {
      delivery = await sendAuthEmail({
        to: data.email.toLowerCase(),
        subject: 'Yêu cầu khôi phục mật khẩu VietStamp',
        text: link
          ? `Nếu bạn yêu cầu đặt lại mật khẩu, mở liên kết sau trong vòng 1 giờ: ${link}\n\nNếu bạn không yêu cầu, hãy bỏ qua email này.`
          : 'Chúng tôi đã nhận yêu cầu khôi phục tài khoản này. Nếu địa chỉ email có tài khoản VietStamp, hãy sử dụng liên kết đặt lại trong email. Nếu bạn không yêu cầu, hãy bỏ qua email này.',
        html: link
          ? `<p>Nếu bạn yêu cầu đặt lại mật khẩu, mở liên kết sau trong vòng 1 giờ:</p><p><a href="${link}">Đặt lại mật khẩu</a></p><p>Nếu bạn không yêu cầu, hãy bỏ qua email này.</p>`
          : '<p>Chúng tôi đã nhận yêu cầu khôi phục tài khoản này. Nếu địa chỉ email có tài khoản VietStamp, hãy sử dụng liên kết đặt lại trong email.</p><p>Nếu bạn không yêu cầu, hãy bỏ qua email này.</p>',
      });
    } catch (error) {
      if (!(error instanceof EmailDeliveryError)) throw error;
      console.error('[email] Password-recovery delivery failed:', error.message);
      return res.status(503).json({ message: 'Không gửi được email khôi phục. Vui lòng thử lại sau.', deliveryStatus: 'failed' });
    }
    res.json({
      message: 'Resend đã chấp nhận yêu cầu gửi email. Nếu tài khoản tồn tại, hãy kiểm tra hộp thư đến và thư rác.',
      deliveryStatus: delivery.accepted ? 'accepted' : 'failed',
    });
  } catch (error) { next(error); }
});

app.post('/api/auth/password/reset', authLimit, async (req, res, next) => {
  try {
    const data = z.object({ token: z.string().min(32).max(128), password: z.string().min(8).max(72), confirmPassword: z.string() })
      .refine((value) => value.password === value.confirmPassword, { message: 'Xác nhận mật khẩu không khớp.' })
      .parse(req.body);
    const crypto = await import('node:crypto');
    const hash = crypto.createHash('sha256').update(data.token).digest('hex');
    const [tokenRow] = await db.select().from(schema.authTokens).where(and(
      eq(schema.authTokens.tokenHash, hash),
      eq(schema.authTokens.purpose, 'password_reset'),
      isNull(schema.authTokens.usedAt),
    ));
    if (!tokenRow || tokenRow.expiresAt <= new Date()) return res.status(400).json({ message: 'Liên kết đặt lại không hợp lệ hoặc đã hết hạn.' });
    await db.transaction(async (tx) => {
      await tx.update(schema.authTokens).set({ usedAt: new Date() }).where(eq(schema.authTokens.id, tokenRow.id));
      await tx.update(schema.users).set({ passwordHash: await bcrypt.hash(data.password, 12), updatedAt: new Date() }).where(eq(schema.users.id, tokenRow.userId));
    });
    res.json({ message: 'Mật khẩu đã được đặt lại.' });
  } catch (error) { next(error); }
});

app.put('/api/users/me/password', requireAuth, async (req, res, next) => {
  try {
    const data = z.object({
      currentPassword: z.string().min(1),
      password: z.string().min(8).max(72),
      confirmPassword: z.string(),
    }).refine((value) => value.password === value.confirmPassword, { message: 'Xác nhận mật khẩu không khớp.' }).parse(req.body);
    const [user] = await db.select().from(schema.users).where(eq(schema.users.id, req.session.userId));
    if (!user || !(await bcrypt.compare(data.currentPassword, user.passwordHash))) return res.status(401).json({ message: 'Mật khẩu hiện tại không đúng.' });
    await db.update(schema.users).set({ passwordHash: await bcrypt.hash(data.password, 12), updatedAt: new Date() }).where(eq(schema.users.id, user.id));
    res.json({ message: 'Mật khẩu đã được cập nhật.' });
  } catch (error) { next(error); }
});

app.get('/api/moods', async (_req, res, next) => {
  try { res.json({ moods: await db.select().from(schema.moods).orderBy(schema.moods.id) }); } catch (e) { next(e); }
});

app.get('/api/stories', async (req, res, next) => {
  try {
    const destination = typeof req.query.destination === 'string' ? req.query.destination.trim() : '';
    const category = typeof req.query.category === 'string' ? req.query.category.trim() : '';
    const search = typeof req.query.search === 'string' ? req.query.search.trim() : '';
    const paged = req.query.page !== undefined || req.query.limit !== undefined;
    const pagination = z.object({
      page: z.coerce.number().int().min(1).default(1),
      limit: z.coerce.number().int().min(1).max(48).default(12),
    }).parse(req.query);
    const conditions = [
      eq(schema.editorialStories.status, 'published'),
      eq(schema.editorialStories.reviewStatus, 'approved'),
    ];
    if (destination) conditions.push(eq(schema.destinations.slug, destination));
    if (category) conditions.push(eq(schema.editorialStories.category, category));
    if (search) conditions.push(or(
      ilike(schema.editorialStories.title, `%${search}%`),
      ilike(schema.editorialStories.excerpt, `%${search}%`),
      ilike(schema.editorialStories.category, `%${search}%`),
    ));
    const where = and(...conditions);
    const [{ total }] = paged
      ? await db.select({ total: count() }).from(schema.editorialStories)
        .leftJoin(schema.destinations, eq(schema.destinations.id, schema.editorialStories.destinationId))
        .where(where)
      : [{ total: null }];
    let storiesQuery = db.select({
      id: schema.editorialStories.id,
      slug: schema.editorialStories.slug,
      title: schema.editorialStories.title,
      category: schema.editorialStories.category,
      excerpt: schema.editorialStories.excerpt,
      destinationId: schema.editorialStories.destinationId,
      destinationSlug: schema.destinations.slug,
      destinationName: schema.destinations.name,
      readingMinutes: schema.editorialStories.readingMinutes,
      sections: schema.editorialStories.sections,
      sources: schema.editorialStories.sources,
      coverImage: schema.editorialStories.coverImage,
    }).from(schema.editorialStories)
      .leftJoin(schema.destinations, eq(schema.destinations.id, schema.editorialStories.destinationId))
      .where(where)
      .orderBy(desc(schema.editorialStories.createdAt));
    if (paged) storiesQuery = storiesQuery.limit(pagination.limit).offset((pagination.page - 1) * pagination.limit);
    const stories = await storiesQuery;
    const categoryRows = await db.select({ category: schema.editorialStories.category })
      .from(schema.editorialStories)
      .where(and(eq(schema.editorialStories.status, 'published'), eq(schema.editorialStories.reviewStatus, 'approved')));
    res.json({
      stories,
      categories: [...new Set(categoryRows.map(({ category: value }) => value))].sort(),
      ...(paged ? { pagination: { ...pagination, total } } : {}),
    });
  } catch (error) { next(error); }
});

app.get('/api/stories/:slug', async (req, res, next) => {
  try {
    const [story] = await db.select({
      id: schema.editorialStories.id,
      slug: schema.editorialStories.slug,
      title: schema.editorialStories.title,
      category: schema.editorialStories.category,
      excerpt: schema.editorialStories.excerpt,
      destinationId: schema.editorialStories.destinationId,
      destinationSlug: schema.destinations.slug,
      destinationName: schema.destinations.name,
      readingMinutes: schema.editorialStories.readingMinutes,
      sections: schema.editorialStories.sections,
      sources: schema.editorialStories.sources,
      coverImage: schema.editorialStories.coverImage,
    }).from(schema.editorialStories)
      .leftJoin(schema.destinations, eq(schema.destinations.id, schema.editorialStories.destinationId))
      .where(and(
        eq(schema.editorialStories.slug, req.params.slug),
        eq(schema.editorialStories.status, 'published'),
        eq(schema.editorialStories.reviewStatus, 'approved'),
      ));
    if (!story) return res.status(404).json({ message: 'Không tìm thấy câu chuyện.' });
    res.json({ story });
  } catch (error) { next(error); }
});

app.get('/api/hidden-vietnam', async (req, res, next) => {
  try {
    const paged = req.query.page !== undefined || req.query.limit !== undefined;
    const pagination = z.object({
      page: z.coerce.number().int().min(1).default(1),
      limit: z.coerce.number().int().min(1).max(48).default(12),
    }).parse(req.query);
    const where = and(eq(schema.hiddenPlaces.status, 'published'), eq(schema.hiddenPlaces.reviewStatus, 'approved'));
    const [{ total }] = paged
      ? await db.select({ total: count() }).from(schema.hiddenPlaces).where(where)
      : [{ total: null }];
    let placesQuery = db.select({
      id: schema.hiddenPlaces.id,
      slug: schema.hiddenPlaces.slug,
      title: schema.hiddenPlaces.title,
      province: schema.hiddenPlaces.province,
      destinationSlug: schema.destinations.slug,
      destinationName: schema.destinations.name,
      summary: schema.hiddenPlaces.summary,
      sourceTitle: schema.hiddenPlaces.sourceTitle,
      sourceUrl: schema.hiddenPlaces.sourceUrl,
      coverImage: schema.hiddenPlaces.coverImage,
    }).from(schema.hiddenPlaces)
      .leftJoin(schema.destinations, eq(schema.destinations.id, schema.hiddenPlaces.destinationId))
      .where(where)
      .orderBy(desc(schema.hiddenPlaces.createdAt));
    if (paged) placesQuery = placesQuery.limit(pagination.limit).offset((pagination.page - 1) * pagination.limit);
    const rows = await placesQuery;
    res.json({
      places: rows.map(({ sourceTitle, sourceUrl, ...place }) => ({
      ...place,
      source: { title: sourceTitle, url: sourceUrl },
      })),
      ...(paged ? { pagination: { ...pagination, total } } : {}),
    });
  } catch (error) { next(error); }
});

app.get('/api/admin/destinations', requireAdmin, async (req, res, next) => {
  try {
    const destinations = await db.select().from(schema.destinations).orderBy(schema.destinations.updatedAt);
    res.json({ destinations });
  } catch (error) { next(error); }
});

app.post('/api/admin/destinations', requireAdmin, async (req, res, next) => {
  try {
    const data = z.object({
      slug: z.string().trim().min(2).max(100).regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/),
      name: z.string().trim().min(1).max(100),
      province: z.string().trim().min(1).max(100),
      shortDescription: z.string().trim().min(1).max(1000),
      description: z.string().trim().min(1).max(5000),
      coverImage: z.union([z.string().url().max(1000), z.literal('')]).optional(),
      bestTime: z.string().max(100).optional(),
      budget: z.string().max(30).optional(),
      duration: z.string().max(50).optional(),
      latitude: z.string().max(30).optional(),
      longitude: z.string().max(30).optional(),
      highlights: z.object({
        attractions: z.array(z.string().trim().min(1).max(180)).max(100).optional(),
        cuisine: z.array(z.string().trim().min(1).max(180)).max(100).optional(),
      }).nullable().optional(),
      transportation: z.object({
        recommendation: z.string().max(1000).optional(),
        options: z.array(z.string().trim().min(1).max(180)).max(30).optional(),
      }).nullable().optional(),
      sourceNotes: z.string().max(5000).optional(),
      status: z.enum(['draft', 'pending', 'published', 'archived']).default('draft'),
      reviewStatus: z.enum(['draft', 'pending', 'approved', 'rejected']).default('draft'),
    }).parse(req.body);
    const [existing] = await db.select({ id: schema.destinations.id }).from(schema.destinations).where(eq(schema.destinations.slug, data.slug));
    if (existing) return res.status(409).json({ message: 'Đường dẫn điểm đến đã được sử dụng.' });
    const [destination] = await db.insert(schema.destinations).values({
      ...data,
      coverImage: data.coverImage || null,
      reviewedBy: data.reviewStatus === 'approved' ? req.session.userId : null,
      reviewedAt: data.reviewStatus === 'approved' ? new Date() : null,
    }).returning();
    res.status(201).json({ destination });
  } catch (error) { next(error); }
});

app.put('/api/admin/destinations/:id', requireAdmin, async (req, res, next) => {
  try {
    const id = Number(req.params.id);
    const data = z.object({
      slug: z.string().trim().min(2).max(100).regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/).optional(),
      name: z.string().trim().min(1).max(100).optional(),
      province: z.string().trim().min(1).max(100).optional(),
      shortDescription: z.string().trim().max(1000).optional(),
      description: z.string().trim().max(5000).optional(),
      coverImage: z.union([z.string().url().max(1000), z.literal('')]).optional(),
      bestTime: z.string().max(100).optional(),
      budget: z.string().max(30).optional(),
      duration: z.string().max(50).optional(),
      highlights: z.object({
        attractions: z.array(z.string().trim().min(1).max(180)).max(100).optional(),
        cuisine: z.array(z.string().trim().min(1).max(180)).max(100).optional(),
      }).nullable().optional(),
      latitude: z.string().max(30).optional(),
      longitude: z.string().max(30).optional(),
      transportation: z.object({
        recommendation: z.string().max(1000).optional(),
        options: z.array(z.string().trim().min(1).max(180)).max(30).optional(),
      }).nullable().optional(),
      status: z.enum(['draft', 'pending', 'published', 'archived']).optional(),
      reviewStatus: z.enum(['draft', 'pending', 'approved', 'rejected']).optional(),
      sourceNotes: z.string().max(5000).optional(),
    }).parse(req.body);
    if (data.slug) {
      const [existing] = await db.select({ id: schema.destinations.id }).from(schema.destinations)
        .where(and(eq(schema.destinations.slug, data.slug), ne(schema.destinations.id, id)));
      if (existing) return res.status(409).json({ message: 'Đường dẫn điểm đến đã được sử dụng.' });
    }
    const values = {
      ...data,
      ...(data.coverImage === '' ? { coverImage: null } : {}),
      shortDescription: data.shortDescription,
      updatedAt: new Date(),
      ...(req.body.reviewStatus === 'approved' ? { reviewedBy: req.session.userId, reviewedAt: new Date() } : {}),
    };
    const [destination] = await db.update(schema.destinations).set(values).where(eq(schema.destinations.id, id)).returning();
    if (!destination) return res.status(404).json({ message: 'Không tìm thấy điểm đến.' });
    res.json({ destination });
  } catch (error) { next(error); }
});

const storyContentSchema = z.object({
  slug: z.string().trim().min(2).max(160).regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/),
  title: z.string().trim().min(1).max(180),
  category: z.string().trim().min(1).max(100),
  excerpt: z.string().trim().min(1).max(3000),
  destinationId: z.number().int().positive().nullable().optional(),
  readingMinutes: z.number().int().min(1).max(60).default(3),
  sections: z.array(z.object({
    heading: z.string().trim().min(1).max(180),
    paragraphs: z.array(z.string().trim().min(1).max(5000)).min(1).max(30),
  })).min(1).max(30),
  sources: z.array(z.object({
    title: z.string().trim().min(1).max(255),
    url: z.string().url().max(1000),
  })).min(1).max(30),
  coverImage: z.union([z.string().url().max(1000), z.literal('')]).optional(),
  status: z.enum(['draft', 'pending', 'published', 'archived']).default('draft'),
  reviewStatus: z.enum(['draft', 'pending', 'approved', 'rejected']).default('draft'),
  sourceNotes: z.string().max(5000).optional(),
});

app.get('/api/admin/editorial-stories', requireAdmin, async (_req, res, next) => {
  try {
    const stories = await db.select({
      id: schema.editorialStories.id,
      slug: schema.editorialStories.slug,
      title: schema.editorialStories.title,
      category: schema.editorialStories.category,
      excerpt: schema.editorialStories.excerpt,
      destinationId: schema.editorialStories.destinationId,
      destinationName: schema.destinations.name,
      readingMinutes: schema.editorialStories.readingMinutes,
      sections: schema.editorialStories.sections,
      sources: schema.editorialStories.sources,
      coverImage: schema.editorialStories.coverImage,
      status: schema.editorialStories.status,
      reviewStatus: schema.editorialStories.reviewStatus,
      sourceNotes: schema.editorialStories.sourceNotes,
      updatedAt: schema.editorialStories.updatedAt,
    }).from(schema.editorialStories)
      .leftJoin(schema.destinations, eq(schema.destinations.id, schema.editorialStories.destinationId))
      .orderBy(desc(schema.editorialStories.updatedAt));
    res.json({ stories });
  } catch (error) { next(error); }
});

app.post('/api/admin/editorial-stories', requireAdmin, async (req, res, next) => {
  try {
    const data = storyContentSchema.parse(req.body);
    if (data.destinationId) {
      const [destination] = await db.select({ id: schema.destinations.id }).from(schema.destinations).where(eq(schema.destinations.id, data.destinationId));
      if (!destination) return res.status(400).json({ message: 'Điểm đến liên quan không hợp lệ.' });
    }
    const [existing] = await db.select({ id: schema.editorialStories.id }).from(schema.editorialStories).where(eq(schema.editorialStories.slug, data.slug));
    if (existing) return res.status(409).json({ message: 'Đường dẫn câu chuyện đã được sử dụng.' });
    const [story] = await db.insert(schema.editorialStories).values({
      ...data,
      coverImage: data.coverImage || null,
      reviewedBy: data.reviewStatus === 'approved' ? req.session.userId : null,
      reviewedAt: data.reviewStatus === 'approved' ? new Date() : null,
    }).returning();
    res.status(201).json({ story });
  } catch (error) { next(error); }
});

app.put('/api/admin/editorial-stories/:id', requireAdmin, async (req, res, next) => {
  try {
    const data = storyContentSchema.partial().parse(req.body);
    if (data.destinationId) {
      const [destination] = await db.select({ id: schema.destinations.id }).from(schema.destinations).where(eq(schema.destinations.id, data.destinationId));
      if (!destination) return res.status(400).json({ message: 'Điểm đến liên quan không hợp lệ.' });
    }
    if (data.slug) {
      const [existing] = await db.select({ id: schema.editorialStories.id }).from(schema.editorialStories)
        .where(and(eq(schema.editorialStories.slug, data.slug), ne(schema.editorialStories.id, Number(req.params.id))));
      if (existing) return res.status(409).json({ message: 'Đường dẫn câu chuyện đã được sử dụng.' });
    }
    const [story] = await db.update(schema.editorialStories).set({
      ...data,
      ...(data.coverImage === '' ? { coverImage: null } : {}),
      ...(data.reviewStatus === 'approved' ? { reviewedBy: req.session.userId, reviewedAt: new Date() } : {}),
      updatedAt: new Date(),
    }).where(eq(schema.editorialStories.id, Number(req.params.id))).returning();
    if (!story) return res.status(404).json({ message: 'Không tìm thấy câu chuyện.' });
    res.json({ story });
  } catch (error) { next(error); }
});

const hiddenPlaceContentSchema = z.object({
  slug: z.string().trim().min(2).max(160).regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/),
  title: z.string().trim().min(1).max(160),
  province: z.string().trim().max(100).optional(),
  destinationId: z.number().int().positive().nullable().optional(),
  summary: z.string().trim().min(1).max(5000),
  sourceTitle: z.string().trim().min(1).max(255),
  sourceUrl: z.string().url().max(1000),
  coverImage: z.union([z.string().url().max(1000), z.literal('')]).optional(),
  status: z.enum(['draft', 'pending', 'published', 'archived']).default('draft'),
  reviewStatus: z.enum(['draft', 'pending', 'approved', 'rejected']).default('draft'),
  sourceNotes: z.string().max(5000).optional(),
});

app.get('/api/admin/hidden-places', requireAdmin, async (_req, res, next) => {
  try {
    const places = await db.select({
      id: schema.hiddenPlaces.id,
      slug: schema.hiddenPlaces.slug,
      title: schema.hiddenPlaces.title,
      province: schema.hiddenPlaces.province,
      destinationId: schema.hiddenPlaces.destinationId,
      destinationName: schema.destinations.name,
      summary: schema.hiddenPlaces.summary,
      sourceTitle: schema.hiddenPlaces.sourceTitle,
      sourceUrl: schema.hiddenPlaces.sourceUrl,
      coverImage: schema.hiddenPlaces.coverImage,
      status: schema.hiddenPlaces.status,
      reviewStatus: schema.hiddenPlaces.reviewStatus,
      sourceNotes: schema.hiddenPlaces.sourceNotes,
      updatedAt: schema.hiddenPlaces.updatedAt,
    }).from(schema.hiddenPlaces)
      .leftJoin(schema.destinations, eq(schema.destinations.id, schema.hiddenPlaces.destinationId))
      .orderBy(desc(schema.hiddenPlaces.updatedAt));
    res.json({ places });
  } catch (error) { next(error); }
});

app.post('/api/admin/hidden-places', requireAdmin, async (req, res, next) => {
  try {
    const data = hiddenPlaceContentSchema.parse(req.body);
    if (data.destinationId) {
      const [destination] = await db.select({ id: schema.destinations.id }).from(schema.destinations).where(eq(schema.destinations.id, data.destinationId));
      if (!destination) return res.status(400).json({ message: 'Điểm đến liên quan không hợp lệ.' });
    }
    const [existing] = await db.select({ id: schema.hiddenPlaces.id }).from(schema.hiddenPlaces).where(eq(schema.hiddenPlaces.slug, data.slug));
    if (existing) return res.status(409).json({ message: 'Đường dẫn địa điểm đã được sử dụng.' });
    const [place] = await db.insert(schema.hiddenPlaces).values({
      ...data,
      province: data.province || null,
      coverImage: data.coverImage || null,
      reviewedBy: data.reviewStatus === 'approved' ? req.session.userId : null,
      reviewedAt: data.reviewStatus === 'approved' ? new Date() : null,
    }).returning();
    res.status(201).json({ place });
  } catch (error) { next(error); }
});

app.put('/api/admin/hidden-places/:id', requireAdmin, async (req, res, next) => {
  try {
    const data = hiddenPlaceContentSchema.partial().parse(req.body);
    if (data.destinationId) {
      const [destination] = await db.select({ id: schema.destinations.id }).from(schema.destinations).where(eq(schema.destinations.id, data.destinationId));
      if (!destination) return res.status(400).json({ message: 'Điểm đến liên quan không hợp lệ.' });
    }
    if (data.slug) {
      const [existing] = await db.select({ id: schema.hiddenPlaces.id }).from(schema.hiddenPlaces)
        .where(and(eq(schema.hiddenPlaces.slug, data.slug), ne(schema.hiddenPlaces.id, Number(req.params.id))));
      if (existing) return res.status(409).json({ message: 'Đường dẫn địa điểm đã được sử dụng.' });
    }
    const [place] = await db.update(schema.hiddenPlaces).set({
      ...data,
      ...(data.province === '' ? { province: null } : {}),
      ...(data.coverImage === '' ? { coverImage: null } : {}),
      ...(data.reviewStatus === 'approved' ? { reviewedBy: req.session.userId, reviewedAt: new Date() } : {}),
      updatedAt: new Date(),
    }).where(eq(schema.hiddenPlaces.id, Number(req.params.id))).returning();
    if (!place) return res.status(404).json({ message: 'Không tìm thấy địa điểm.' });
    res.json({ place });
  } catch (error) { next(error); }
});

const contentSubmissionSchema = z.object({
  contentType: z.enum(['destination', 'story', 'hidden_place']),
  title: z.string().trim().min(3).max(180),
  province: z.string().trim().max(100).optional(),
  destinationId: z.number().int().positive().nullable().optional(),
  category: z.string().trim().max(100).optional(),
  summary: z.string().trim().min(20).max(3000),
  details: z.string().trim().max(15000).optional(),
  sourceTitle: z.string().trim().min(1).max(255),
  sourceUrl: z.string().url().max(1000).refine((value) => new URL(value).protocol === 'https:', 'Nguồn tham khảo phải dùng HTTPS.'),
}).superRefine((data, context) => {
  if (['destination', 'hidden_place'].includes(data.contentType) && !data.province) {
    context.addIssue({ code: 'custom', path: ['province'], message: 'Vui lòng nhập tỉnh/thành.' });
  }
  if (data.contentType === 'story' && !data.category) {
    context.addIssue({ code: 'custom', path: ['category'], message: 'Vui lòng nhập chủ đề câu chuyện.' });
  }
});

app.post('/api/content-submissions', requireAuth, contentSubmissionLimit, async (req, res, next) => {
  try {
    const data = contentSubmissionSchema.parse(req.body);
    if (data.destinationId) {
      const [destination] = await db.select({ id: schema.destinations.id }).from(schema.destinations)
        .where(and(eq(schema.destinations.id, data.destinationId), eq(schema.destinations.status, 'published')));
      if (!destination) return res.status(400).json({ message: 'Điểm đến liên quan không hợp lệ.' });
    }
    const [submission] = await db.insert(schema.contentSubmissions).values({
      ...data,
      contributorId: req.session.userId,
      status: 'pending',
    }).returning({ id: schema.contentSubmissions.id, status: schema.contentSubmissions.status });
    res.status(201).json({ submission, message: 'Đề xuất đã được gửi để đội ngũ biên tập xem xét.' });
  } catch (error) { next(error); }
});

app.get('/api/users/me/content-submissions', requireAuth, async (req, res, next) => {
  try {
    const submissions = await db.select({
      id: schema.contentSubmissions.id,
      contentType: schema.contentSubmissions.contentType,
      title: schema.contentSubmissions.title,
      status: schema.contentSubmissions.status,
      reviewerNote: schema.contentSubmissions.reviewerNote,
      createdAt: schema.contentSubmissions.createdAt,
    }).from(schema.contentSubmissions)
      .where(eq(schema.contentSubmissions.contributorId, req.session.userId))
      .orderBy(desc(schema.contentSubmissions.createdAt))
      .limit(50);
    res.json({ submissions });
  } catch (error) { next(error); }
});

app.get('/api/admin/content-submissions', requireContentModerator, async (_req, res, next) => {
  try {
    const submissions = await db.select({
      id: schema.contentSubmissions.id,
      contentType: schema.contentSubmissions.contentType,
      title: schema.contentSubmissions.title,
      province: schema.contentSubmissions.province,
      destinationId: schema.contentSubmissions.destinationId,
      destinationName: schema.destinations.name,
      category: schema.contentSubmissions.category,
      summary: schema.contentSubmissions.summary,
      details: schema.contentSubmissions.details,
      sourceTitle: schema.contentSubmissions.sourceTitle,
      sourceUrl: schema.contentSubmissions.sourceUrl,
      status: schema.contentSubmissions.status,
      reviewerNote: schema.contentSubmissions.reviewerNote,
      linkedContentType: schema.contentSubmissions.linkedContentType,
      linkedContentId: schema.contentSubmissions.linkedContentId,
      createdAt: schema.contentSubmissions.createdAt,
      contributorName: schema.users.displayName,
    }).from(schema.contentSubmissions)
      .innerJoin(schema.users, eq(schema.users.id, schema.contentSubmissions.contributorId))
      .leftJoin(schema.destinations, eq(schema.destinations.id, schema.contentSubmissions.destinationId))
      .orderBy(desc(schema.contentSubmissions.createdAt))
      .limit(100);
    res.json({ submissions });
  } catch (error) { next(error); }
});

app.patch('/api/admin/content-submissions/:id', requireContentModerator, async (req, res, next) => {
  try {
    const data = z.object({
      status: z.enum(['accepted', 'rejected']),
      reviewerNote: z.string().trim().max(2000).optional(),
    }).parse(req.body);
    const submissionId = Number(req.params.id);
    const submission = await db.transaction(async (transaction) => {
      const [current] = await transaction.select().from(schema.contentSubmissions)
        .where(and(eq(schema.contentSubmissions.id, submissionId), eq(schema.contentSubmissions.status, 'pending')));
      if (!current) return null;
      let linkedContentType = null;
      let linkedContentId = null;
      if (data.status === 'accepted') {
        const baseSlug = slugify(current.title) || `de-xuat-${current.id}`;
        if (current.contentType === 'destination') {
          linkedContentType = 'destination';
          const contentSlug = await uniqueContentSlug(transaction, schema.destinations, baseSlug, 100);
          const [draft] = await transaction.insert(schema.destinations).values({
            slug: contentSlug,
            name: current.title,
            province: current.province,
            shortDescription: current.summary.slice(0, 1000),
            description: current.details || current.summary,
            status: 'draft',
            reviewStatus: 'draft',
            sourceNotes: `${current.sourceTitle || ''} ${current.sourceUrl || ''}`.trim(),
          }).returning({ id: schema.destinations.id });
          linkedContentId = draft.id;
        } else if (current.contentType === 'story') {
          linkedContentType = 'story';
          const contentSlug = await uniqueContentSlug(transaction, schema.editorialStories, baseSlug, 160);
          const [draft] = await transaction.insert(schema.editorialStories).values({
            slug: contentSlug,
            title: current.title,
            category: current.category || 'Văn hóa & hành trình',
            excerpt: current.summary,
            destinationId: current.destinationId,
            sections: [{
              heading: current.title,
              paragraphs: (current.details || current.summary).split(/\n\s*\n/).map((paragraph) => paragraph.trim()).filter(Boolean),
            }],
            sources: [{ title: current.sourceTitle || 'Nguồn do cộng đồng đề xuất', url: current.sourceUrl }],
            status: 'draft',
            reviewStatus: 'draft',
          }).returning({ id: schema.editorialStories.id });
          linkedContentId = draft.id;
        } else {
          linkedContentType = 'hidden_place';
          const contentSlug = await uniqueContentSlug(transaction, schema.hiddenPlaces, baseSlug, 160);
          const [draft] = await transaction.insert(schema.hiddenPlaces).values({
            slug: contentSlug,
            title: current.title,
            province: current.province,
            destinationId: current.destinationId,
            summary: current.summary,
            sourceTitle: current.sourceTitle || 'Nguồn do cộng đồng đề xuất',
            sourceUrl: current.sourceUrl,
            status: 'draft',
            reviewStatus: 'draft',
          }).returning({ id: schema.hiddenPlaces.id });
          linkedContentId = draft.id;
        }
      }
      const [updated] = await transaction.update(schema.contentSubmissions).set({
        status: data.status,
        reviewerId: req.session.userId,
        reviewerNote: data.reviewerNote || null,
        linkedContentType,
        linkedContentId,
        reviewedAt: new Date(),
        updatedAt: new Date(),
      }).where(eq(schema.contentSubmissions.id, current.id)).returning();
      return updated;
    });
    if (!submission) return res.status(409).json({ message: 'Đề xuất không còn ở trạng thái chờ duyệt.' });
    res.json({ submission });
  } catch (error) { next(error); }
});

app.get('/api/admin/quizzes', requireAdmin, async (req, res, next) => {
  try {
    const quizzes = await db.select().from(schema.quizzes).orderBy(schema.quizzes.id);
    res.json({ quizzes });
  } catch (error) { next(error); }
});

app.put('/api/admin/quizzes/:id', requireAdmin, async (req, res, next) => {
  try {
    const id = Number(req.params.id);
    const data = z.object({
      title: z.string().trim().max(150).optional(),
      description: z.string().max(5000).optional(),
      passingScore: z.number().int().min(1).max(100).optional(),
      status: z.enum(['draft', 'pending', 'published', 'archived']).optional(),
      reviewStatus: z.enum(['draft', 'pending', 'approved', 'rejected']).optional(),
      sourceNotes: z.string().max(5000).optional(),
    }).parse(req.body);
    const values = {
      ...data,
      updatedAt: new Date(),
      ...(req.body.reviewStatus === 'approved' ? { reviewedBy: req.session.userId, reviewedAt: new Date() } : {}),
    };
    const [quiz] = await db.update(schema.quizzes).set(values).where(eq(schema.quizzes.id, id)).returning();
    if (!quiz) return res.status(404).json({ message: 'Không tìm thấy quiz.' });
    res.json({ quiz });
  } catch (error) { next(error); }
});

app.get('/api/destinations', async (req, res, next) => {
  try {
    const search = String(req.query.search || '').trim();
    const budget = String(req.query.budget || '').trim();
    const province = String(req.query.province || '').trim();
    const duration = String(req.query.duration || '').trim();
    const mood = String(req.query.mood || '').trim();
    const paged = req.query.page !== undefined || req.query.limit !== undefined;
    const pagination = z.object({
      page: z.coerce.number().int().min(1).default(1),
      limit: z.coerce.number().int().min(1).max(48).default(12),
    }).parse(req.query);
    const conditions = [and(eq(schema.destinations.status, 'published'), eq(schema.destinations.reviewStatus, 'approved'))];
    if (search) conditions.push(or(ilike(schema.destinations.name, `%${search}%`), ilike(schema.destinations.province, `%${search}%`)));
    if (budget) conditions.push(eq(schema.destinations.budget, budget));
    if (province) conditions.push(eq(schema.destinations.province, province));
    if (duration) conditions.push(eq(schema.destinations.duration, duration));
    if (mood) conditions.push(sql`exists (
      select 1 from destination_moods dm
      inner join moods m on m.id = dm.mood_id
      where dm.destination_id = ${schema.destinations.id} and m.slug = ${mood}
    )`);
    const where = and(...conditions);
    const [{ total }] = paged
      ? await db.select({ total: count() }).from(schema.destinations).where(where)
      : [{ total: null }];
    let query = db.select().from(schema.destinations);
    query = query.where(where).orderBy(schema.destinations.id);
    if (paged) query = query.limit(pagination.limit).offset((pagination.page - 1) * pagination.limit);
    const destinations = await query;
    const destinationIds = destinations.map((d) => d.id);
    const moodRows = destinationIds.length ? await db.select({
      destinationId: schema.destinationMoods.destinationId,
      slug: schema.moods.slug,
      name: schema.moods.name,
    }).from(schema.destinationMoods).innerJoin(schema.moods, eq(schema.destinationMoods.moodId, schema.moods.id)).where(inArray(schema.destinationMoods.destinationId, destinationIds)) : [];
    res.json({
      destinations: destinations.map((d) => ({ ...d, moods: moodRows.filter((m) => m.destinationId === d.id).map(({ slug, name }) => ({ slug, name })) })),
      ...(paged ? { pagination: { ...pagination, total } } : {}),
    });
  } catch (e) { next(e); }
});

app.get('/api/destination-filters', async (_req, res, next) => {
  try {
    const [provinces, durations] = await Promise.all([
      db.selectDistinct({ value: schema.destinations.province }).from(schema.destinations)
        .where(and(eq(schema.destinations.status, 'published'), eq(schema.destinations.reviewStatus, 'approved')))
        .orderBy(schema.destinations.province),
      db.selectDistinct({ value: schema.destinations.duration }).from(schema.destinations)
        .where(and(eq(schema.destinations.status, 'published'), eq(schema.destinations.reviewStatus, 'approved')))
        .orderBy(schema.destinations.duration),
    ]);
    res.json({
      provinces: provinces.map(({ value }) => value).filter(Boolean),
      durations: durations.map(({ value }) => value).filter(Boolean),
    });
  } catch (error) { next(error); }
});

app.get('/api/destinations/:slug', async (req, res, next) => {
  try {
    const [destination] = await db.select().from(schema.destinations).where(and(
      eq(schema.destinations.slug, req.params.slug),
      eq(schema.destinations.status, 'published'),
      eq(schema.destinations.reviewStatus, 'approved'),
    ));
    if (!destination) return res.status(404).json({ message: 'Không tìm thấy điểm đến.' });
    res.json({ destination });
  } catch (e) { next(e); }
});

app.get('/api/destinations/:slug/quiz', async (req, res, next) => {
  try {
    const [destination] = await db.select().from(schema.destinations).where(and(
      eq(schema.destinations.slug, req.params.slug),
      eq(schema.destinations.status, 'published'),
      eq(schema.destinations.reviewStatus, 'approved'),
    ));
    if (!destination) return res.status(404).json({ message: 'Không tìm thấy điểm đến.' });
    const [quiz] = await db.select().from(schema.quizzes).where(and(
      eq(schema.quizzes.destinationId, destination.id),
      eq(schema.quizzes.status, 'published'),
      eq(schema.quizzes.reviewStatus, 'approved'),
    ));
    if (!quiz) return res.status(404).json({ message: 'Chưa có quiz.' });
    const questions = await db.select().from(schema.quizQuestions).where(eq(schema.quizQuestions.quizId, quiz.id)).orderBy(schema.quizQuestions.orderIndex);
    const questionIds = questions.map((q) => q.id);
    const options = questionIds.length ? await db.select({ id: schema.quizOptions.id, questionId: schema.quizOptions.questionId, optionText: schema.quizOptions.optionText, orderIndex: schema.quizOptions.orderIndex }).from(schema.quizOptions).where(inArray(schema.quizOptions.questionId, questionIds)).orderBy(schema.quizOptions.orderIndex) : [];
    res.json({ quiz: { id: quiz.id, title: quiz.title, description: quiz.description, passingScore: quiz.passingScore, questions: questions.map((q) => ({ id: q.id, question: q.question, options: options.filter((o) => o.questionId === q.id) })) } });
  } catch (e) { next(e); }
});

app.post('/api/quizzes/:quizId/submit', requireAuth, async (req, res, next) => {
  try {
    const quizId = Number(req.params.quizId);
    const answers = z.record(z.string(), z.number()).parse(req.body.answers || {});
    const [quiz] = await db.select().from(schema.quizzes).where(eq(schema.quizzes.id, quizId));
    if (!quiz) return res.status(404).json({ message: 'Không tìm thấy quiz.' });
    const questions = await db.select().from(schema.quizQuestions).where(eq(schema.quizQuestions.quizId, quizId));
    const questionIds = questions.map((q) => q.id);
    const correctOptions = questionIds.length ? await db.select().from(schema.quizOptions).where(and(inArray(schema.quizOptions.questionId, questionIds), eq(schema.quizOptions.isCorrect, true))) : [];
    let correct = 0;
    for (const question of questions) {
      const correctOption = correctOptions.find((o) => o.questionId === question.id);
      if (correctOption && answers[String(question.id)] === correctOption.id) correct++;
    }
    const score = questions.length ? Math.round(correct / questions.length * 100) : 0;
    const passed = score >= quiz.passingScore;
    let stampEarned = false;
    await db.transaction(async (tx) => {
      await tx.insert(schema.quizAttempts).values({ userId: req.session.userId, destinationId: quiz.destinationId, quizId, score, totalQuestions: questions.length, isPassed: passed });
      if (!passed) return;
      const [stamp] = await tx.insert(schema.stamps).values({ userId: req.session.userId, destinationId: quiz.destinationId }).onConflictDoNothing().returning({ id: schema.stamps.id });
      stampEarned = Boolean(stamp);
      const earnedStamps = await tx.select({ destinationId: schema.stamps.destinationId }).from(schema.stamps).where(eq(schema.stamps.userId, req.session.userId));
      const earnedMoodRows = earnedStamps.length ? await tx.select({ moodId: schema.destinationMoods.moodId }).from(schema.destinationMoods).where(inArray(schema.destinationMoods.destinationId, earnedStamps.map((row) => row.destinationId))) : [];
      const earnedMoodCount = new Set(earnedMoodRows.map((row) => row.moodId)).size;
      const passedDestinations = await tx.select({ destinationId: schema.quizAttempts.destinationId }).from(schema.quizAttempts).where(and(eq(schema.quizAttempts.userId, req.session.userId), eq(schema.quizAttempts.isPassed, true)));
      const completedCount = new Set(passedDestinations.map((row) => row.destinationId)).size;
      const unlockedCodes = [];
      if (earnedStamps.length >= 2) unlockedCodes.push('beginner-traveler');
      if (earnedStamps.length >= 5) unlockedCodes.push('explorer');
      if (earnedStamps.length >= 8) unlockedCodes.push('vietnam-ambassador');
      if (earnedMoodCount >= 4) unlockedCodes.push('mood-explorer');
      if (completedCount >= 8) unlockedCodes.push('perfect-traveler');
      if (unlockedCodes.length) {
        const earnedAchievements = await tx.select({ id: schema.achievements.id }).from(schema.achievements).where(inArray(schema.achievements.code, unlockedCodes));
        for (const achievement of earnedAchievements) {
          await tx.insert(schema.userAchievements).values({ userId: req.session.userId, achievementId: achievement.id }).onConflictDoNothing();
        }
      }
    });
    res.json({ score, correct, totalQuestions: questions.length, passed, stampEarned });
  } catch (e) { next(e); }
});

app.get('/api/users/me/passport', requireAuth, async (req, res, next) => {
  try {
    const stamps = await db.select({
      id: schema.stamps.id,
      destinationId: schema.stamps.destinationId,
      earnedAt: schema.stamps.earnedAt,
      name: schema.destinations.name,
      slug: schema.destinations.slug,
      coverImage: schema.destinations.coverImage,
    }).from(schema.stamps).innerJoin(schema.destinations, eq(schema.stamps.destinationId, schema.destinations.id)).where(eq(schema.stamps.userId, req.session.userId));
    res.json({ stamps, count: stamps.length });
  } catch (e) { next(e); }
});

app.get('/api/users/me/stamps', requireAuth, async (req, res, next) => {
  try {
    const stamps = await db.select({
      id: schema.stamps.id,
      destinationId: schema.stamps.destinationId,
      earnedAt: schema.stamps.earnedAt,
      name: schema.destinations.name,
      slug: schema.destinations.slug,
      coverImage: schema.destinations.coverImage,
    }).from(schema.stamps).innerJoin(schema.destinations, eq(schema.stamps.destinationId, schema.destinations.id)).where(eq(schema.stamps.userId, req.session.userId));
    res.json({ stamps });
  } catch (e) { next(e); }
});

app.get('/api/users/me/quiz-history', requireAuth, async (req, res, next) => {
  try {
    const attempts = await db.select({
      id: schema.quizAttempts.id,
      score: schema.quizAttempts.score,
      totalQuestions: schema.quizAttempts.totalQuestions,
      isPassed: schema.quizAttempts.isPassed,
      attemptedAt: schema.quizAttempts.attemptedAt,
      destinationName: schema.destinations.name,
      destinationSlug: schema.destinations.slug,
    }).from(schema.quizAttempts).innerJoin(schema.destinations, eq(schema.quizAttempts.destinationId, schema.destinations.id)).where(eq(schema.quizAttempts.userId, req.session.userId)).orderBy(schema.quizAttempts.attemptedAt);
    res.json({ attempts });
  } catch (e) { next(e); }
});

app.get('/api/users/me/achievements', requireAuth, async (req, res, next) => {
  try {
    const rows = await db.select({
      id: schema.userAchievements.id,
      code: schema.achievements.code,
      name: schema.achievements.name,
      description: schema.achievements.description,
      unlockedAt: schema.userAchievements.unlockedAt,
    }).from(schema.userAchievements).innerJoin(schema.achievements, eq(schema.userAchievements.achievementId, schema.achievements.id)).where(eq(schema.userAchievements.userId, req.session.userId));
    res.json({ achievements: rows });
  } catch (e) { next(e); }
});

app.put('/api/users/me/profile', requireAuth, async (req, res, next) => {
  try {
    const data = z.object({
      displayName: z.string().trim().min(2).max(100),
      username: z.string().trim().min(3).max(50).regex(/^[a-zA-Z0-9_.-]+$/),
      avatar: z.union([z.string().url().max(1000), z.literal('')]).optional(),
    }).parse(req.body);
    const [conflict] = await db.select({ id: schema.users.id }).from(schema.users).where(and(eq(schema.users.username, data.username), ne(schema.users.id, req.session.userId)));
    if (conflict) return res.status(409).json({ message: 'Tên đăng nhập đã được sử dụng.' });
    const [user] = await db.update(schema.users).set({
      displayName: data.displayName,
      username: data.username,
      avatar: data.avatar || null,
      updatedAt: new Date(),
    }).where(eq(schema.users.id, req.session.userId)).returning();
    res.json({ user: safeUser(user) });
  } catch (e) { next(e); }
});

app.get('/api/users/me/sessions', requireAuth, async (req, res, next) => {
  try {
    const { rows } = await pool.query(
      `SELECT sid, sess FROM session WHERE (sess->>'userId')::integer = $1 ORDER BY expire DESC`,
      [req.session.userId],
    );
    const sessions = rows.map((row) => {
      const sess = typeof row.sess === 'string' ? JSON.parse(row.sess) : row.sess;
      return {
        id: row.sid,
        isCurrent: row.sid === req.sessionID,
        createdAt: sess?.cookie?.expires ? null : null,
        expiresAt: sess?.cookie?.expires || null,
      };
    });
    res.json({ sessions });
  } catch (e) { next(e); }
});

app.delete('/api/users/me/sessions/:sid', requireAuth, async (req, res, next) => {
  try {
    await pool.query(
      `DELETE FROM session WHERE sid = $1 AND (sess->>'userId')::integer = $2`,
      [req.params.sid, req.session.userId],
    );
    if (req.params.sid === req.sessionID) return req.session.destroy((error) => error ? next(error) : res.status(204).end());
    res.status(204).end();
  } catch (e) { next(e); }
});

app.delete('/api/users/me/sessions', requireAuth, async (req, res, next) => {
  try {
    await pool.query(
      `DELETE FROM session WHERE (sess->>'userId')::integer = $1`,
      [req.session.userId],
    );
    req.session.destroy((error) => error ? next(error) : res.status(204).end());
  } catch (e) { next(e); }
});

app.delete('/api/users/me/account', requireAuth, async (req, res, next) => {
  try {
    const data = z.object({ password: z.string().min(1) }).parse(req.body);
    const [user] = await db.select().from(schema.users).where(eq(schema.users.id, req.session.userId));
    if (!user || !(await bcrypt.compare(data.password, user.passwordHash))) {
      return res.status(401).json({ message: 'Mật khẩu không đúng.' });
    }
    await pool.query(`DELETE FROM session WHERE (sess->>'userId')::integer = $1`, [req.session.userId]);
    await db.delete(schema.users).where(eq(schema.users.id, req.session.userId));
    req.session.destroy((error) => error ? next(error) : res.status(204).end());
  } catch (e) { next(e); }
});

app.get('/api/users/me/favorites', requireAuth, async (req, res, next) => {
  try {
    const favorites = await db.select({ destinationId: schema.favorites.destinationId }).from(schema.favorites).where(eq(schema.favorites.userId, req.session.userId));
    res.json({ favorites });
  } catch (e) { next(e); }
});

app.post('/api/favorites/:destinationId', requireAuth, async (req, res, next) => {
  try { await db.insert(schema.favorites).values({ userId: req.session.userId, destinationId: Number(req.params.destinationId) }).onConflictDoNothing(); res.status(201).json({ ok: true }); } catch (e) { next(e); }
});

app.delete('/api/favorites/:destinationId', requireAuth, async (req, res, next) => {
  try { await db.delete(schema.favorites).where(and(eq(schema.favorites.userId, req.session.userId), eq(schema.favorites.destinationId, Number(req.params.destinationId)))); res.status(204).end(); } catch (e) { next(e); }
});

app.get('/api/users/me/itineraries', requireAuth, async (req, res, next) => {
  try { res.json({ itineraries: await db.select().from(schema.itineraries).where(eq(schema.itineraries.userId, req.session.userId)).orderBy(schema.itineraries.updatedAt) }); } catch (e) { next(e); }
});

app.post('/api/users/me/itineraries', requireAuth, async (req, res, next) => {
  try {
    const data = z.object({ destinationId: z.number().int().positive(), title: z.string().trim().min(1).max(150), days: z.number().int().min(1).max(30), style: z.string().max(50).optional(), schedule: z.any() }).parse(req.body);
    const { token: shareToken } = createAuthToken();
    const [row] = await db.insert(schema.itineraries).values({ ...data, shareToken, userId: req.session.userId }).returning();
    res.status(201).json({ itinerary: row });
  } catch (e) { next(e); }
});

app.put('/api/users/me/itineraries/:id', requireAuth, async (req, res, next) => {
  try {
    const id = Number(req.params.id);
    const data = z.object({ destinationId: z.number().int().positive().optional(), title: z.string().trim().min(1).max(150).optional(), days: z.number().int().min(1).max(30).optional(), style: z.string().max(50).optional(), schedule: z.any().optional() }).parse(req.body);
    const [row] = await db.update(schema.itineraries).set({ ...data, updatedAt: new Date() }).where(and(eq(schema.itineraries.id, id), eq(schema.itineraries.userId, req.session.userId))).returning();
    if (!row) return res.status(404).json({ message: 'Không tìm thấy hành trình.' });
    res.json({ itinerary: row });
  } catch (e) { next(e); }
});

app.delete('/api/users/me/itineraries/:id', requireAuth, async (req, res, next) => {
  try {
    const [row] = await db.delete(schema.itineraries).where(and(eq(schema.itineraries.id, Number(req.params.id)), eq(schema.itineraries.userId, req.session.userId))).returning({ id: schema.itineraries.id });
    if (!row) return res.status(404).json({ message: 'Không tìm thấy hành trình.' });
    res.status(204).end();
  } catch (e) { next(e); }
});

app.post('/api/users/me/itineraries/:id/share', requireAuth, async (req, res, next) => {
  try {
    const id = Number(req.params.id);
    const [existing] = await db.select().from(schema.itineraries).where(and(
      eq(schema.itineraries.id, id),
      eq(schema.itineraries.userId, req.session.userId),
    ));
    if (!existing) return res.status(404).json({ message: 'Không tìm thấy hành trình.' });
    const shareToken = existing.shareToken || createAuthToken().token;
    const [row] = await db.update(schema.itineraries).set({ shareToken, updatedAt: new Date() }).where(eq(schema.itineraries.id, id)).returning();
    res.json({ shareToken: row.shareToken, url: `/shared/itinerary/${row.shareToken}` });
  } catch (e) { next(e); }
});

app.delete('/api/users/me/itineraries/:id/share', requireAuth, async (req, res, next) => {
  try {
    const [row] = await db.update(schema.itineraries).set({ shareToken: null, updatedAt: new Date() }).where(and(
      eq(schema.itineraries.id, Number(req.params.id)),
      eq(schema.itineraries.userId, req.session.userId),
    )).returning({ id: schema.itineraries.id });
    if (!row) return res.status(404).json({ message: 'Không tìm thấy hành trình.' });
    res.status(204).end();
  } catch (e) { next(e); }
});

app.get('/api/shared/itineraries/:token', async (req, res, next) => {
  try {
    const [itinerary] = await db.select().from(schema.itineraries).where(eq(schema.itineraries.shareToken, req.params.token));
    if (!itinerary) return res.status(404).json({ message: 'Liên kết hành trình không hợp lệ hoặc đã bị thu hồi.' });
    const [destination] = await db.select().from(schema.destinations).where(eq(schema.destinations.id, itinerary.destinationId));
    res.json({ itinerary, destination: destination || null });
  } catch (e) { next(e); }
});

app.use('/api', communityRouter);

app.use((error, _req, res, _next) => {
  if (error?.name === 'ZodError') return res.status(400).json({ message: error.issues?.[0]?.message || 'Dữ liệu không hợp lệ.' });
  console.error(error);
  res.status(500).json({ message: 'Đã xảy ra lỗi.' });
});

export default app;

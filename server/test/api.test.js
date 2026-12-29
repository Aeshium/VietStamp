import { after, before, test } from 'node:test';
import assert from 'node:assert/strict';
import { createServer } from 'node:http';
import { eq, inArray } from 'drizzle-orm';
import handler from '../../api/[...path].js';
import { db } from '../src/db/index.js';
import * as schema from '../src/db/schema/index.js';
import { createAuthToken } from '../src/auth/email-service.js';

let server;
let baseUrl;
let createdUserId;
const createdCommunityUserIds = [];
const createdEditorialStoryIds = [];
const createdHiddenPlaceIds = [];
const createdDestinationIds = [];

before(async () => {
  server = createServer(handler);
  server.listen(0);
  await new Promise((resolve) => server.once('listening', resolve));
  baseUrl = `http://127.0.0.1:${server.address().port}`;
});

after(async () => {
  if (createdCommunityUserIds.length) {
    await db.delete(schema.contentSubmissions).where(inArray(schema.contentSubmissions.contributorId, createdCommunityUserIds));
  }
  if (createdEditorialStoryIds.length) await db.delete(schema.editorialStories).where(inArray(schema.editorialStories.id, createdEditorialStoryIds));
  if (createdHiddenPlaceIds.length) await db.delete(schema.hiddenPlaces).where(inArray(schema.hiddenPlaces.id, createdHiddenPlaceIds));
  if (createdDestinationIds.length) await db.delete(schema.destinations).where(inArray(schema.destinations.id, createdDestinationIds));
  if (createdCommunityUserIds.length) {
    await db.delete(schema.posts).where(inArray(schema.posts.authorId, createdCommunityUserIds));
    await db.delete(schema.users).where(inArray(schema.users.id, createdCommunityUserIds));
  }
  if (createdUserId) await db.delete(schema.users).where(eq(schema.users.id, createdUserId));
  await new Promise((resolve, reject) => server.close((error) => error ? reject(error) : resolve()));
});

test('health endpoint confirms PostgreSQL connectivity', async () => {
  const response = await fetch(`${baseUrl}/api/health`);
  assert.equal(response.status, 200);
  assert.deepEqual(await response.json(), { status: 'ok', database: 'connected' });
});

test('protected passport endpoint rejects unauthenticated requests', async () => {
  const response = await fetch(`${baseUrl}/api/users/me/passport`);
  assert.equal(response.status, 401);
  assert.equal((await response.json()).message, 'Yêu cầu đăng nhập.');
});

test('Vercel catch-all rewrite restores nested API paths', async () => {
  const response = await fetch(`${baseUrl}/api/[...path]?__path=auth/me`);
  assert.equal(response.status, 401);
  assert.match(response.headers.get('content-type'), /application\/json/);
  assert.deepEqual(await response.json(), { message: 'Chưa đăng nhập.' });
});

test('unsafe API requests reject missing and cross-origin Origin headers', async () => {
  const missingOrigin = await fetch(`${baseUrl}/api/auth/logout`, { method: 'POST' });
  assert.equal(missingOrigin.status, 403);

  const crossOrigin = await fetch(`${baseUrl}/api/auth/logout`, {
    method: 'POST',
    headers: { Origin: 'https://attacker.example' },
  });
  assert.equal(crossOrigin.status, 403);

  const sameOrigin = await fetch(`${baseUrl}/api/auth/login`, {
    method: 'POST',
    headers: { Origin: baseUrl, 'Content-Type': 'application/json' },
    body: JSON.stringify({}),
  });
  assert.equal(sameOrigin.status, 400);
});

test('local Vite origin can make credentialed CORS requests', async () => {
  const response = await fetch(`${baseUrl}/api/auth/login`, {
    method: 'OPTIONS',
    headers: {
      Origin: 'http://localhost:5173',
      'Access-Control-Request-Method': 'POST',
      'Access-Control-Request-Headers': 'content-type',
    },
  });
  assert.equal(response.status, 204);
  assert.equal(response.headers.get('access-control-allow-origin'), 'http://localhost:5173');
  assert.equal(response.headers.get('access-control-allow-credentials'), 'true');
});

test('email, password, and admin content framework work securely', async () => {
  const username = `framework_${Date.now()}`;
  const email = `${username}@example.test`;
  const registerResponse = await fetch(`${baseUrl}/api/auth/register`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Origin: baseUrl },
    body: JSON.stringify({
      username,
      email,
      displayName: 'Framework Test',
      password: 'test-password-123',
      confirmPassword: 'test-password-123',
    }),
  });
  assert.equal(registerResponse.status, 201);
  const { user } = await registerResponse.json();
  createdUserId = user.id;
  const cookie = registerResponse.headers.get('set-cookie')?.split(';')[0];
  assert.ok(cookie);
  const request = (path, options = {}) => fetch(`${baseUrl}${path}`, {
    ...options,
    headers: {
      Origin: baseUrl,
      Cookie: cookie,
      ...(options.body ? { 'Content-Type': 'application/json' } : {}),
      ...options.headers,
    },
  });

  assert.equal((await request('/api/admin/destinations')).status, 403);

  await db.update(schema.users).set({ role: 'admin' }).where(eq(schema.users.id, user.id));

  const adminDestinations = await request('/api/admin/destinations');
  assert.equal(adminDestinations.status, 200);
  const { destinations } = await adminDestinations.json();
  assert.ok(destinations.length >= 8);

  const destination = destinations[0];
  const updateResponse = await request(`/api/admin/destinations/${destination.id}`, {
    method: 'PUT',
    body: JSON.stringify({
      sourceNotes: 'Framework test only',
      status: 'published',
      reviewStatus: 'approved',
    }),
  });
  assert.equal(updateResponse.status, 200);
  await db.update(schema.destinations).set({
    sourceNotes: destination.sourceNotes,
    status: destination.status,
    reviewStatus: destination.reviewStatus,
  }).where(eq(schema.destinations.id, destination.id));

  const { token: verificationToken, tokenHash: verificationHash } = createAuthToken();
  await db.insert(schema.authTokens).values({
    userId: user.id,
    purpose: 'email_verification',
    tokenHash: verificationHash,
    expiresAt: new Date(Date.now() + 60 * 60 * 1000),
  });
  const verificationResponse = await request('/api/auth/verify-email/confirm', {
    method: 'POST',
    body: JSON.stringify({ token: verificationToken }),
  });
  assert.equal(verificationResponse.status, 200);
  const [verifiedUser] = await db.select().from(schema.users).where(eq(schema.users.id, user.id));
  assert.equal(verifiedUser.emailVerified, true);

  const passwordChange = await request('/api/users/me/password', {
    method: 'PUT',
    body: JSON.stringify({
      currentPassword: 'test-password-123',
      password: 'new-test-password-123',
      confirmPassword: 'new-test-password-123',
    }),
  });
  assert.equal(passwordChange.status, 200);

  const { token: resetToken, tokenHash: resetHash } = createAuthToken();
  await db.insert(schema.authTokens).values({
    userId: user.id,
    purpose: 'password_reset',
    tokenHash: resetHash,
    expiresAt: new Date(Date.now() + 60 * 60 * 1000),
  });
  const resetResponse = await request('/api/auth/password/reset', {
    method: 'POST',
    body: JSON.stringify({
      token: resetToken,
      password: 'reset-test-password-123',
      confirmPassword: 'reset-test-password-123',
    }),
  });
  assert.equal(resetResponse.status, 200);

  const oldPasswordLogin = await fetch(`${baseUrl}/api/auth/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Origin: baseUrl },
    body: JSON.stringify({ identifier: email, password: 'test-password-123' }),
  });
  assert.equal(oldPasswordLogin.status, 401);
  const resetPasswordLogin = await fetch(`${baseUrl}/api/auth/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Origin: baseUrl },
    body: JSON.stringify({ identifier: email, password: 'reset-test-password-123' }),
  });
  assert.equal(resetPasswordLogin.status, 200);
});

test('session, account deletion, and itinerary sharing flows work', async () => {
  const username = `account_${Date.now()}`;
  const email = `${username}@example.test`;
  const registerResponse = await fetch(`${baseUrl}/api/auth/register`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Origin: baseUrl },
    body: JSON.stringify({
      username,
      email,
      displayName: 'Account Test',
      password: 'test-password-123',
      confirmPassword: 'test-password-123',
    }),
  });
  assert.equal(registerResponse.status, 201);
  const { user } = await registerResponse.json();
  const cookie = registerResponse.headers.get('set-cookie')?.split(';')[0];
  const request = (path, options = {}) => fetch(`${baseUrl}${path}`, {
    ...options,
    headers: {
      Origin: baseUrl,
      Cookie: cookie,
      ...(options.body ? { 'Content-Type': 'application/json' } : {}),
      ...options.headers,
    },
  });

  const sessionsResponse = await request('/api/users/me/sessions');
  assert.equal(sessionsResponse.status, 200);
  const { sessions } = await sessionsResponse.json();
  assert.ok(sessions.length >= 1);

  const destinations = await (await request('/api/destinations')).json();
  const itineraryResponse = await request('/api/users/me/itineraries', {
    method: 'POST',
    body: JSON.stringify({
      destinationId: destinations.destinations[0].id,
      title: 'Hành trình thử nghiệm',
      days: 2,
      style: 'Cân bằng',
      schedule: [{ day: 1, morning: 'Buổi sáng', afternoon: 'Buổi chiều', evening: 'Buổi tối' }],
    }),
  });
  assert.equal(itineraryResponse.status, 201);
  const { itinerary } = await itineraryResponse.json();
  const shareResponse = await request(`/api/users/me/itineraries/${itinerary.id}/share`, { method: 'POST' });
  assert.equal(shareResponse.status, 200);
  const share = await shareResponse.json();
  assert.ok(share.shareToken);
  const publicResponse = await fetch(`${baseUrl}/api/shared/itineraries/${share.shareToken}`);
  assert.equal(publicResponse.status, 200);
  assert.equal((await publicResponse.json()).itinerary.title, 'Hành trình thử nghiệm');

  const revokeResponse = await request(`/api/users/me/itineraries/${itinerary.id}/share`, { method: 'DELETE' });
  assert.equal(revokeResponse.status, 204);

  const deleteResponse = await request('/api/users/me/account', {
    method: 'DELETE',
    body: JSON.stringify({ password: 'test-password-123' }),
  });
  assert.equal(deleteResponse.status, 204);
  const [remainingUser] = await db.select().from(schema.users).where(eq(schema.users.id, user.id));
  assert.equal(remainingUser, undefined);
});

test('destination API returns the seeded collection and does not expose quiz answers', async () => {
  const destinationsResponse = await fetch(`${baseUrl}/api/destinations`);
  assert.equal(destinationsResponse.status, 200);
  const { destinations } = await destinationsResponse.json();
  assert.ok(destinations.length >= 8);
  const pagedResponse = await fetch(`${baseUrl}/api/destinations?page=1&limit=3`);
  assert.equal(pagedResponse.status, 200);
  const pagedData = await pagedResponse.json();
  assert.equal(pagedData.destinations.length, 3);
  assert.deepEqual(pagedData.pagination, { page: 1, limit: 3, total: destinations.length });
  const filters = await (await fetch(`${baseUrl}/api/destination-filters`)).json();
  assert.ok(filters.provinces.includes('Lâm Đồng'));
  assert.ok(filters.durations.length > 0);
  const imageUrls = destinations.map(({ coverImage }) => coverImage);
  assert.equal(new Set(imageUrls).size, destinations.length);
  assert.ok(imageUrls.every((url) => !url.includes('images.unsplash.com')));

  const quizResponse = await fetch(`${baseUrl}/api/destinations/hoi-an/quiz`);
  assert.equal(quizResponse.status, 200);
  const { quiz } = await quizResponse.json();
  assert.equal(quiz.questions.length, 10);
  assert.ok(quiz.questions.every((question) => question.options.every((option) => !('isCorrect' in option))));
});

test('public story API supports detail, destination filtering, search, and not-found responses', async () => {
  const response = await fetch(`${baseUrl}/api/stories`);
  assert.equal(response.status, 200);
  const { stories } = await response.json();
  assert.ok(stories.length >= 3);
  assert.ok(stories.every((story) => story.sources.length > 0));
  const pagedStories = await (await fetch(`${baseUrl}/api/stories?page=1&limit=1`)).json();
  assert.equal(pagedStories.stories.length, 1);
  assert.equal(pagedStories.pagination.total, stories.length);
  assert.ok(pagedStories.categories.includes(stories[0].category));

  const byDestination = await (await fetch(`${baseUrl}/api/stories?destination=hue`)).json();
  assert.ok(byDestination.stories.length > 0);
  assert.ok(byDestination.stories.every((story) => story.destinationSlug === 'hue'));

  const byCategory = await (await fetch(`${baseUrl}/api/stories?category=${encodeURIComponent(stories[0].category)}`)).json();
  assert.ok(byCategory.stories.length > 0);
  assert.ok(byCategory.stories.every((story) => story.category === stories[0].category));

  const search = await (await fetch(`${baseUrl}/api/stories?search=Nh%C3%A3%20nh%E1%BA%A1c`)).json();
  assert.equal(search.stories[0].slug, 'nha-nhac-cung-dinh-hue');

  const detail = await fetch(`${baseUrl}/api/stories/nha-nhac-cung-dinh-hue`);
  assert.equal(detail.status, 200);
  assert.equal((await detail.json()).story.destinationSlug, 'hue');
  assert.equal((await fetch(`${baseUrl}/api/stories/missing-story`)).status, 404);
});

test('Hidden Vietnam API returns curated places linked to known destinations and sources', async () => {
  const response = await fetch(`${baseUrl}/api/hidden-vietnam`);
  assert.equal(response.status, 200);
  const { places } = await response.json();
  assert.ok(places.length >= 3);
  const pagedPlaces = await (await fetch(`${baseUrl}/api/hidden-vietnam?page=1&limit=1`)).json();
  assert.equal(pagedPlaces.places.length, 1);
  assert.equal(pagedPlaces.pagination.total, places.length);
  assert.ok(places.every((place) => place.destinationSlug && place.source.url.startsWith('https://')));
  const { destinations } = await (await fetch(`${baseUrl}/api/destinations`)).json();
  const destinationSlugs = new Set(destinations.map((destination) => destination.slug));
  assert.ok(places.every((place) => destinationSlugs.has(place.destinationSlug)));
});

test('admin manages dynamic editorial content and moderator accepts community proposals as drafts', async () => {
  const username = `editorial_${Date.now()}`;
  const registerResponse = await fetch(`${baseUrl}/api/auth/register`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Origin: baseUrl },
    body: JSON.stringify({
      username,
      email: `${username}@example.test`,
      displayName: 'Editorial Test',
      password: 'test-password-123',
      confirmPassword: 'test-password-123',
    }),
  });
  assert.equal(registerResponse.status, 201);
  const { user } = await registerResponse.json();
  createdCommunityUserIds.push(user.id);
  const cookie = registerResponse.headers.get('set-cookie')?.split(';')[0];
  assert.ok(cookie);
  const request = (path, options = {}) => fetch(`${baseUrl}${path}`, {
    ...options,
    headers: {
      Origin: baseUrl,
      Cookie: cookie,
      ...(options.body ? { 'Content-Type': 'application/json' } : {}),
      ...options.headers,
    },
  });

  const unauthorizedReview = await request('/api/admin/content-submissions');
  assert.equal(unauthorizedReview.status, 403);
  const destinationId = (await (await fetch(`${baseUrl}/api/destinations`)).json()).destinations[0].id;
  const proposalResponse = await request('/api/content-submissions', {
    method: 'POST',
    body: JSON.stringify({
      contentType: 'destination',
      title: `Địa điểm cộng đồng ${Date.now()}`,
      province: 'Tỉnh thử nghiệm',
      summary: 'Một gợi ý có đủ nội dung để đội ngũ biên tập xem xét.',
      details: 'Thông tin chi tiết cho đề xuất thử nghiệm.',
      sourceTitle: 'Nguồn thử nghiệm',
      sourceUrl: 'https://example.org/community-source',
    }),
  });
  assert.equal(proposalResponse.status, 201);
  const { submission: createdProposal } = await proposalResponse.json();
  const myProposals = await request('/api/users/me/content-submissions');
  assert.equal((await myProposals.json()).submissions[0].id, createdProposal.id);

  await db.update(schema.users).set({ role: 'moderator' }).where(eq(schema.users.id, user.id));
  const moderatorReview = await request('/api/admin/content-submissions');
  assert.equal(moderatorReview.status, 200);
  const moderationResponse = await request(`/api/admin/content-submissions/${createdProposal.id}`, {
    method: 'PATCH',
    body: JSON.stringify({ status: 'accepted', reviewerNote: 'Được tiếp nhận để biên tập.' }),
  });
  assert.equal(moderationResponse.status, 200);
  const { submission: reviewedProposal } = await moderationResponse.json();
  assert.equal(reviewedProposal.status, 'accepted');
  assert.equal(reviewedProposal.linkedContentType, 'destination');
  createdDestinationIds.push(reviewedProposal.linkedContentId);
  const proposalDraft = (await (await request('/api/admin/destinations')).json()).destinations
    .find((item) => item.id === reviewedProposal.linkedContentId);
  assert.equal(proposalDraft.status, 'draft');

  await db.update(schema.users).set({ role: 'admin' }).where(eq(schema.users.id, user.id));
  const slug = `editorial-test-${Date.now()}`;
  const destinationResponse = await request('/api/admin/destinations', {
    method: 'POST',
    body: JSON.stringify({
      slug,
      name: 'Điểm đến kiểm thử',
      province: 'Tỉnh kiểm thử',
      shortDescription: 'Mô tả ngắn kiểm thử.',
      description: 'Mô tả đầy đủ cho điểm đến kiểm thử.',
      status: 'draft',
      reviewStatus: 'draft',
    }),
  });
  assert.equal(destinationResponse.status, 201);
  const { destination } = await destinationResponse.json();
  createdDestinationIds.push(destination.id);

  const storySlug = `${slug}-story`;
  const storyResponse = await request('/api/admin/editorial-stories', {
    method: 'POST',
    body: JSON.stringify({
      slug: storySlug,
      title: 'Câu chuyện kiểm thử',
      category: 'Văn hóa',
      excerpt: 'Một câu chuyện có nội dung ngắn phục vụ kiểm thử hệ thống.',
      destinationId,
      readingMinutes: 2,
      sections: [{ heading: 'Mở đầu', paragraphs: ['Nội dung câu chuyện kiểm thử.'] }],
      sources: [{ title: 'Nguồn kiểm thử', url: 'https://example.org/story' }],
      status: 'published',
      reviewStatus: 'approved',
    }),
  });
  assert.equal(storyResponse.status, 201);
  const { story } = await storyResponse.json();
  createdEditorialStoryIds.push(story.id);
  const publicStory = await fetch(`${baseUrl}/api/stories/${storySlug}`);
  assert.equal(publicStory.status, 200);
  assert.equal((await publicStory.json()).story.destinationSlug, (await (await fetch(`${baseUrl}/api/destinations`)).json()).destinations[0].slug);

  const hiddenSlug = `${slug}-hidden`;
  const hiddenResponse = await request('/api/admin/hidden-places', {
    method: 'POST',
    body: JSON.stringify({
      slug: hiddenSlug,
      title: 'Góc ít người biết kiểm thử',
      province: 'Tỉnh kiểm thử',
      destinationId,
      summary: 'Mô tả đủ dài cho địa điểm ít người biết kiểm thử.',
      sourceTitle: 'Nguồn kiểm thử',
      sourceUrl: 'https://example.org/hidden',
      status: 'published',
      reviewStatus: 'approved',
    }),
  });
  assert.equal(hiddenResponse.status, 201);
  const { place } = await hiddenResponse.json();
  createdHiddenPlaceIds.push(place.id);
  const publicPlaces = await (await fetch(`${baseUrl}/api/hidden-vietnam`)).json();
  assert.ok(publicPlaces.places.some((item) => item.slug === hiddenSlug));

  const duplicateDestination = await request('/api/admin/destinations', {
    method: 'POST',
    body: JSON.stringify({
      slug,
      name: 'Trùng đường dẫn',
      province: 'Tỉnh kiểm thử',
      shortDescription: 'Mô tả ngắn.',
      description: 'Mô tả chi tiết.',
    }),
  });
  assert.equal(duplicateDestination.status, 409);
});

test('community posts stay private until moderator approval and preserve the published revision', async () => {
  const register = async (role = 'member') => {
    const username = `community_${role}_${Date.now()}_${createdCommunityUserIds.length}`;
    const response = await fetch(`${baseUrl}/api/auth/register`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Origin: baseUrl },
      body: JSON.stringify({
        username,
        email: `${username}@example.test`,
        displayName: `Community ${role}`,
        password: 'test-password-123',
        confirmPassword: 'test-password-123',
      }),
    });
    assert.equal(response.status, 201);
    const { user } = await response.json();
    createdCommunityUserIds.push(user.id);
    if (role === 'moderator') {
      await db.update(schema.users).set({ role }).where(eq(schema.users.id, user.id));
    }
    return { user, cookie: response.headers.get('set-cookie')?.split(';')[0] };
  };
  const member = await register();
  const moderator = await register('moderator');
  const request = (cookie, path, options = {}) => fetch(`${baseUrl}${path}`, {
    ...options,
    headers: {
      Origin: baseUrl,
      ...(options.body ? { 'Content-Type': 'application/json' } : {}),
      Cookie: cookie,
      ...options.headers,
    },
  });
  assert.equal((await fetch(`${baseUrl}/api/posts`, {
    method: 'POST',
    headers: { Origin: baseUrl },
  })).status, 401);
  assert.equal(member.user.role, 'member');

  const categories = await (await fetch(`${baseUrl}/api/post-categories`)).json();
  assert.ok(categories.categories.some((category) => category.slug === 'experience'));
  const destinations = await (await fetch(`${baseUrl}/api/destinations`)).json();
  const destinationId = destinations.destinations[0].id;
  const draftResponse = await request(member.cookie, '/api/posts', {
    method: 'POST',
    body: JSON.stringify({
      title: 'Một buổi sáng ở miền núi',
      body: 'Tôi bắt đầu hành trình từ sớm và ghi lại những điều mình đã trải nghiệm.',
      categorySlug: 'experience',
      destinationId,
      action: 'draft',
      role: 'admin',
    }),
  });
  assert.equal(draftResponse.status, 201);
  const { post } = await draftResponse.json();
  assert.equal(post.status, 'draft');
  const draftNotPublic = await fetch(`${baseUrl}/api/posts/${post.id}`);
  assert.equal(draftNotPublic.status, 404);

  const submission = await request(member.cookie, `/api/posts/${post.id}`, {
    method: 'PUT',
    body: JSON.stringify({
      title: 'Một buổi sáng ở miền núi',
      body: 'Tôi bắt đầu hành trình từ sớm và ghi lại những điều mình đã trải nghiệm.',
      categorySlug: 'experience',
      destinationId,
      action: 'submit',
    }),
  });
  assert.equal(submission.status, 200);
  const pendingAuthorPost = await (await request(member.cookie, `/api/posts/${post.id}`)).json();
  assert.ok(Number.isFinite(Date.parse(pendingAuthorPost.post.createdAt)));
  assert.equal((await request(member.cookie, '/api/moderation/posts/pending')).status, 403);
  const feedBeforeApproval = await (await fetch(`${baseUrl}/api/posts`)).json();
  assert.equal(feedBeforeApproval.posts.some((item) => item.id === post.id), false);

  const pending = await (await request(moderator.cookie, '/api/moderation/posts/pending')).json();
  assert.ok(pending.posts.some((item) => item.id === post.id));
  assert.equal((await request(moderator.cookie, `/api/moderation/posts/${post.id}/approve`, { method: 'PATCH' })).status, 200);
  const published = await (await fetch(`${baseUrl}/api/posts/${post.id}`)).json();
  assert.equal(published.post.revision.title, 'Một buổi sáng ở miền núi');
  const authorPublished = await (await request(member.cookie, `/api/posts/${post.id}`)).json();
  assert.equal(authorPublished.post.category.slug, 'experience');

  const edit = await request(member.cookie, `/api/posts/${post.id}`, {
    method: 'PUT',
    body: JSON.stringify({
      title: 'Hành trình được cập nhật',
      body: 'Tôi chỉnh sửa ghi chép sau chuyến đi và gửi lại để được xem xét.',
      categorySlug: 'experience',
      destinationId,
      action: 'submit',
    }),
  });
  assert.equal(edit.status, 200);
  const authorView = await (await request(member.cookie, `/api/posts/${post.id}`)).json();
  assert.equal(authorView.post.revision.title, 'Hành trình được cập nhật');
  const stillPublished = await (await fetch(`${baseUrl}/api/posts/${post.id}`)).json();
  assert.equal(stillPublished.post.revision.title, 'Một buổi sáng ở miền núi');
  assert.equal((await request(moderator.cookie, `/api/moderation/posts/${post.id}/reject`, {
    method: 'PATCH',
    body: JSON.stringify({ reason: 'Vui lòng bổ sung thêm ngữ cảnh.' }),
  })).status, 200);
  const afterRejection = await (await fetch(`${baseUrl}/api/posts/${post.id}`)).json();
  assert.equal(afterRejection.post.revision.title, 'Một buổi sáng ở miền núi');

  const anonymousComment = await fetch(`${baseUrl}/api/posts/${post.id}/comments`);
  assert.equal(anonymousComment.status, 200);
  assert.deepEqual((await anonymousComment.json()).comments, []);
  assert.equal((await request(member.cookie, `/api/posts/${post.id}/comments`, {
    method: 'POST',
    body: JSON.stringify({ body: 'Một bình luận thử nghiệm.' }),
  })).status, 201);
  const comments = await (await fetch(`${baseUrl}/api/posts/${post.id}/comments`)).json();
  assert.equal(comments.comments.length, 1);
  const [comment] = comments.comments;
  assert.equal(comment.authorId, member.user.id);
  assert.equal((await request(moderator.cookie, `/api/posts/${post.id}/comments/${comment.id}`, {
    method: 'DELETE',
  })).status, 404);

  assert.equal((await request(member.cookie, `/api/posts/${post.id}/like`, { method: 'POST' })).status, 200);
  assert.equal((await request(member.cookie, `/api/posts/${post.id}/like`, { method: 'POST' })).status, 200);
  assert.equal((await request(member.cookie, `/api/posts/${post.id}/bookmark`, { method: 'POST' })).status, 200);
  const interactedPost = await (await request(moderator.cookie, `/api/posts/${post.id}`)).json();
  assert.equal(interactedPost.post.likeCount, 1);
  assert.equal(interactedPost.post.commentCount, 1);
  assert.equal(interactedPost.post.isLiked, false);
  assert.equal(interactedPost.post.isBookmarked, false);
  const memberFeed = await (await request(member.cookie, '/api/posts')).json();
  const memberPost = memberFeed.posts.find((item) => item.id === post.id);
  assert.equal(memberPost.isLiked, true);
  assert.equal(memberPost.isBookmarked, true);
  const bookmarks = await (await request(member.cookie, '/api/users/me/bookmarks')).json();
  assert.equal(bookmarks.bookmarks[0].id, post.id);

  const reportComment = await request(moderator.cookie, `/api/posts/${post.id}/comments/${comment.id}/reports`, {
    method: 'POST',
    body: JSON.stringify({ reason: 'harassment', details: 'Nội dung cần moderator xem xét.' }),
  });
  assert.equal(reportComment.status, 201);
  assert.equal((await request(moderator.cookie, `/api/posts/${post.id}/comments/${comment.id}/reports`, {
    method: 'POST',
    body: JSON.stringify({ reason: 'harassment' }),
  })).status, 409);
  const reportQueue = await (await request(moderator.cookie, '/api/moderation/reports/pending')).json();
  assert.ok(reportQueue.reports.some((report) => report.commentId === comment.id));
  const [reported] = reportQueue.reports.filter((report) => report.commentId === comment.id);
  assert.equal((await request(moderator.cookie, `/api/moderation/reports/${reported.id}/resolve`, {
    method: 'PATCH',
    body: JSON.stringify({ action: 'hide' }),
  })).status, 200);
  assert.deepEqual((await (await fetch(`${baseUrl}/api/posts/${post.id}/comments`)).json()).comments, []);

  const reportPost = await request(moderator.cookie, `/api/posts/${post.id}/reports`, {
    method: 'POST',
    body: JSON.stringify({ reason: 'other' }),
  });
  assert.equal(reportPost.status, 201);
  const postReportQueue = await (await request(moderator.cookie, '/api/moderation/reports/pending')).json();
  const postReport = postReportQueue.reports.find((report) => report.postId === post.id && report.commentId === null);
  assert.ok(postReport);
  assert.equal((await request(moderator.cookie, `/api/moderation/reports/${postReport.id}/resolve`, {
    method: 'PATCH',
    body: JSON.stringify({ action: 'dismiss' }),
  })).status, 200);
  assert.equal((await request(member.cookie, `/api/posts/${post.id}/like`, { method: 'DELETE' })).status, 204);
  assert.equal((await request(member.cookie, `/api/posts/${post.id}/bookmark`, { method: 'DELETE' })).status, 204);
  assert.equal((await request(member.cookie, `/api/posts/${post.id}/comments/${comment.id}`, {
    method: 'DELETE',
  })).status, 204);
});

test('account, quiz, stamp, favorite, profile, and itinerary flows work with a database session', async () => {
  const username = `test_${Date.now()}`;
  const email = `${username}@example.test`;
  const registerResponse = await fetch(`${baseUrl}/api/auth/register`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Origin: baseUrl },
    body: JSON.stringify({
      username,
      email,
      displayName: 'VietStamp Test',
      password: 'test-password-123',
      confirmPassword: 'test-password-123',
    }),
  });
  assert.equal(registerResponse.status, 201);
  const { user } = await registerResponse.json();
  createdUserId = user.id;
  assert.equal('passwordHash' in user, false);
  let cookie = registerResponse.headers.get('set-cookie')?.split(';')[0];
  assert.ok(cookie);
  const registrationCookie = cookie;
  const registrationSetCookie = registerResponse.headers.get('set-cookie');
  assert.match(registrationSetCookie, /HttpOnly/i);
  assert.match(registrationSetCookie, /SameSite=Lax/i);

  const request = (path, options = {}) => fetch(`${baseUrl}${path}`, {
    ...options,
    headers: { Origin: baseUrl, ...(options.body ? { 'Content-Type': 'application/json' } : {}), Cookie: cookie, ...options.headers },
  });

  assert.equal((await request('/api/auth/me')).status, 200);
  const loginResponse = await request('/api/auth/login', {
    method: 'POST',
    body: JSON.stringify({ identifier: email, password: 'test-password-123' }),
  });
  assert.equal(loginResponse.status, 200);
  cookie = loginResponse.headers.get('set-cookie')?.split(';')[0];
  assert.ok(cookie);
  assert.notEqual(cookie, registrationCookie);
  assert.equal((await request('/api/auth/me', { headers: { Cookie: registrationCookie } })).status, 401);
  const destinations = await (await request('/api/destinations')).json();
  const destination = destinations.destinations[0];
  const [quiz] = await db.select().from(schema.quizzes).where(eq(schema.quizzes.destinationId, destination.id));
  const questions = await db.select().from(schema.quizQuestions).where(eq(schema.quizQuestions.quizId, quiz.id));
  const correctOptions = await db.select().from(schema.quizOptions).where(eq(schema.quizOptions.isCorrect, true));
  const allOptions = await db.select().from(schema.quizOptions);
  const answers = Object.fromEntries(questions.map((question) => [
    question.id,
    correctOptions.find((option) => option.questionId === question.id).id,
  ]));
  const submitQuiz = (submittedAnswers) => request(`/api/quizzes/${quiz.id}/submit`, {
    method: 'POST',
    body: JSON.stringify({ answers: submittedAnswers }),
  });
  const incorrectAnswers = Object.fromEntries(questions.map((question) => [
    question.id,
    allOptions.find((option) => option.questionId === question.id && !option.isCorrect).id,
  ]));
  const failedAttempt = await (await submitQuiz(incorrectAnswers)).json();
  assert.equal(failedAttempt.passed, false);
  assert.equal(failedAttempt.stampEarned, false);
  assert.equal((await (await request('/api/users/me/passport')).json()).count, 0);

  const firstAttempt = await (await submitQuiz(answers)).json();
  assert.equal(firstAttempt.passed, true);
  assert.equal(firstAttempt.stampEarned, true);
  const secondAttempt = await (await submitQuiz(answers)).json();
  assert.equal(secondAttempt.passed, true);
  assert.equal(secondAttempt.stampEarned, false);

  const passport = await (await request('/api/users/me/passport')).json();
  assert.equal(passport.count, 1);
  const quizHistory = await (await request('/api/users/me/quiz-history')).json();
  assert.equal(quizHistory.attempts.length, 3);
  assert.ok(quizHistory.attempts.every((attempt) => attempt.destinationSlug === destination.slug));
  assert.equal((await request('/api/users/me/achievements')).status, 200);
  assert.equal((await request(`/api/favorites/${destination.id}`, { method: 'POST' })).status, 201);
  const favorites = await (await request('/api/users/me/favorites')).json();
  assert.equal(favorites.favorites[0].destinationId, destination.id);

  const profileResponse = await request('/api/users/me/profile', {
    method: 'PUT',
    body: JSON.stringify({ username: `${username}_new`, displayName: 'Traveler', avatar: '' }),
  });
  assert.equal(profileResponse.status, 200);
  assert.equal((await profileResponse.json()).user.username, `${username}_new`);

  const createdItinerary = await request('/api/users/me/itineraries', {
    method: 'POST',
    body: JSON.stringify({ destinationId: destination.id, title: 'Một ngày thử nghiệm', days: 1, style: 'Cân bằng', schedule: [{ day: 1 }] }),
  });
  assert.equal(createdItinerary.status, 201);
  const { itinerary } = await createdItinerary.json();
  const libraryItineraries = await (await request('/api/users/me/itineraries')).json();
  assert.ok(libraryItineraries.itineraries.some((item) => item.id === itinerary.id));
  const updatedItinerary = await request(`/api/users/me/itineraries/${itinerary.id}`, {
    method: 'PUT',
    body: JSON.stringify({ title: 'Đã cập nhật', days: 2 }),
  });
  assert.equal(updatedItinerary.status, 200);
  assert.equal((await updatedItinerary.json()).itinerary.title, 'Đã cập nhật');
  assert.equal((await request(`/api/users/me/itineraries/${itinerary.id}`, { method: 'DELETE' })).status, 204);
  assert.equal((await request('/api/auth/logout', { method: 'POST' })).status, 204);
  assert.equal((await request('/api/auth/me')).status, 401);
});

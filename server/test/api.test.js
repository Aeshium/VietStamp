import { after, before, test } from 'node:test';
import assert from 'node:assert/strict';
import { eq } from 'drizzle-orm';
import app from '../src/app.js';
import { db } from '../src/db/index.js';
import * as schema from '../src/db/schema/index.js';

let server;
let baseUrl;
let createdUserId;

before(async () => {
  server = app.listen(0);
  await new Promise((resolve) => server.once('listening', resolve));
  baseUrl = `http://127.0.0.1:${server.address().port}`;
});

after(async () => {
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

test('destination API returns the seeded collection and does not expose quiz answers', async () => {
  const destinationsResponse = await fetch(`${baseUrl}/api/destinations`);
  assert.equal(destinationsResponse.status, 200);
  const { destinations } = await destinationsResponse.json();
  assert.equal(destinations.length, 8);
  const imageUrls = destinations.map(({ coverImage }) => coverImage);
  assert.equal(new Set(imageUrls).size, destinations.length);
  assert.ok(imageUrls.every((url) => !url.includes('images.unsplash.com')));

  const quizResponse = await fetch(`${baseUrl}/api/destinations/hoi-an/quiz`);
  assert.equal(quizResponse.status, 200);
  const { quiz } = await quizResponse.json();
  assert.equal(quiz.questions.length, 10);
  assert.ok(quiz.questions.every((question) => question.options.every((option) => !('isCorrect' in option))));
});

test('account, quiz, stamp, favorite, profile, and itinerary flows work with a database session', async () => {
  const username = `test_${Date.now()}`;
  const email = `${username}@example.test`;
  const registerResponse = await fetch(`${baseUrl}/api/auth/register`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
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
  const cookie = registerResponse.headers.get('set-cookie')?.split(';')[0];
  assert.ok(cookie);

  const request = (path, options = {}) => fetch(`${baseUrl}${path}`, {
    ...options,
    headers: { ...(options.body ? { 'Content-Type': 'application/json' } : {}), Cookie: cookie, ...options.headers },
  });

  assert.equal((await request('/api/auth/me')).status, 200);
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

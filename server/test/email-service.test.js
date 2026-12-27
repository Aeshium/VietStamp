import { test } from 'node:test';
import assert from 'node:assert/strict';
import { EmailDeliveryError, sendAuthEmail } from '../src/auth/email-service.js';

test('Resend accepts auth email through injected fetch', async () => {
  let request;
  const result = await sendAuthEmail({
    to: 'person@example.test',
    subject: 'Verify account',
    text: 'Verify this address',
    html: '<p>Verify this address</p>',
  }, {
    apiKey: 'test-secret',
    from: 'VietStamp <noreply@example.test>',
    fetchImpl: async (url, options) => {
      request = { url, options };
      return { ok: true, json: async () => ({ id: 'email_123' }) };
    },
  });

  assert.equal(request.url, 'https://api.resend.com/emails');
  assert.equal(request.options.headers.Authorization, 'Bearer test-secret');
  assert.deepEqual(JSON.parse(request.options.body), {
    from: 'VietStamp <noreply@example.test>',
    to: ['person@example.test'],
    subject: 'Verify account',
    text: 'Verify this address',
    html: '<p>Verify this address</p>',
  });
  assert.deepEqual(result, { accepted: true, provider: 'resend', id: 'email_123' });
});

test('Resend provider failures are sanitized', async () => {
  await assert.rejects(sendAuthEmail({
    to: 'person@example.test',
    subject: 'Verify account',
    text: 'token-do-not-log',
  }, {
    apiKey: 'test-secret',
    from: 'VietStamp <noreply@example.test>',
    fetchImpl: async () => ({ ok: false, status: 401 }),
  }), (error) => {
    assert.ok(error instanceof EmailDeliveryError);
    assert.match(error.message, /HTTP 401/);
    assert.doesNotMatch(error.message, /test-secret|token-do-not-log/);
    return true;
  });
});

test('email configuration is required before calling Resend', async () => {
  let called = false;
  await assert.rejects(sendAuthEmail({ to: 'person@example.test', subject: 'Test', text: 'Test' }, {
    apiKey: '',
    from: 'VietStamp <noreply@example.test>',
    fetchImpl: async () => { called = true; },
  }), /RESEND_API_KEY is required/);
  assert.equal(called, false);
});

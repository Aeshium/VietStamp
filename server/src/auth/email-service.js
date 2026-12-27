import crypto from 'node:crypto';

export function createAuthToken() {
  const token = crypto.randomBytes(32).toString('hex');
  return { token, tokenHash: crypto.createHash('sha256').update(token).digest('hex') };
}

export async function sendAuthEmail({ to, subject, text, html }) {
  if (process.env.EMAIL_PROVIDER && process.env.EMAIL_PROVIDER !== 'console') {
    // The provider adapter is intentionally left here for the team to implement.
  }

  console.info('[VietStamp email:console]', JSON.stringify({ to, subject, text, html }));
  return { delivered: false, provider: 'console' };
}

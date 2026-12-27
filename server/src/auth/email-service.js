import crypto from 'node:crypto';

export class EmailDeliveryError extends Error {
  constructor(message) {
    super(message);
    this.name = 'EmailDeliveryError';
  }
}

export function createAuthToken() {
  const token = crypto.randomBytes(32).toString('hex');
  return { token, tokenHash: crypto.createHash('sha256').update(token).digest('hex') };
}

export async function sendAuthEmail({ to, subject, text, html }, options = {}) {
  const apiKey = options.apiKey || process.env.RESEND_API_KEY;
  const from = options.from || process.env.EMAIL_FROM;
  const fetchImpl = options.fetchImpl || fetch;
  if (!apiKey) throw new EmailDeliveryError('RESEND_API_KEY is required to send email.');
  if (!from) throw new EmailDeliveryError('EMAIL_FROM is required to send email.');

  let response;
  try {
    response = await fetchImpl('https://api.resend.com/emails', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${apiKey}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ from, to: [to], subject, text, html }),
      signal: AbortSignal.timeout(10000),
    });
  } catch {
    throw new EmailDeliveryError('Resend could not be reached.');
  }

  if (!response.ok) {
    throw new EmailDeliveryError(`Resend rejected the email request (HTTP ${response.status}).`);
  }

  let result;
  try {
    result = await response.json();
  } catch {
    throw new EmailDeliveryError('Resend returned an invalid response.');
  }
  if (typeof result.id !== 'string' || !result.id) {
    throw new EmailDeliveryError('Resend did not return an email id.');
  }

  return { accepted: true, provider: 'resend', id: result.id };
}

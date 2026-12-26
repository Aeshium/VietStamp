export function isDeploymentEnvironment(env = process.env) {
  return env.VERCEL === '1' || env.NODE_ENV === 'production';
}

export function getSessionSecret(env = process.env) {
  if (env.SESSION_SECRET) return env.SESSION_SECRET;
  if (env.VERCEL_ENV === 'preview' && env.SESSION_SECRET_PREVIEW) return env.SESSION_SECRET_PREVIEW;
  return env.SESSION_SECRET_PRODUCTION || '';
}

export function getSessionCookieOptions(env = process.env) {
  return {
    httpOnly: true,
    sameSite: 'lax',
    secure: isDeploymentEnvironment(env),
    path: '/',
    maxAge: 1000 * 60 * 60 * 24 * 7,
  };
}

export function isTrustedRequestOrigin(origin, requestOrigin, env = process.env) {
  if (typeof origin !== 'string' || typeof requestOrigin !== 'string') return false;

  let parsedOrigin;
  try {
    parsedOrigin = new URL(origin);
  } catch {
    return false;
  }

  if (parsedOrigin.origin !== origin) return false;
  if (origin === requestOrigin) return true;
  return !isDeploymentEnvironment(env) && origin === 'http://localhost:5173';
}

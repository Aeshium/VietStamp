export function getDatabasePoolOptions(env = process.env) {
  const connectionString = (env.DATABASE_URL || env.SUPABASE_URL)?.trim();
  if (!connectionString) {
    throw new Error('DATABASE_URL is required.');
  }

  const isVercel = env.VERCEL === '1';
  const max = Number(env.DATABASE_POOL_MAX ?? (isVercel ? '1' : '10'));
  if (!Number.isInteger(max) || max < 1 || max > 20) {
    throw new Error('DATABASE_POOL_MAX must be an integer from 1 to 20.');
  }
  if (isVercel && max !== 1) {
    throw new Error('DATABASE_POOL_MAX must be 1 on Vercel.');
  }

  return {
    connectionString,
    max,
    idleTimeoutMillis: 10_000,
    connectionTimeoutMillis: 5_000,
  };
}

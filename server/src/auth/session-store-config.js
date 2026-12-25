export function getSessionStoreConfig(env = process.env) {
  const isDeployment = env.VERCEL === '1' || env.NODE_ENV === 'production';
  return { createTableIfMissing: !isDeployment };
}

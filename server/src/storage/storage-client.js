import { createClient } from '@supabase/supabase-js';

export function getStorageEnvironment(env = process.env) {
  const supabaseUrl = env.SUPABASE_URL?.trim();
  const serviceRoleKey = env.SUPABASE_SERVICE_ROLE_KEY?.trim();
  if (!supabaseUrl || !serviceRoleKey) {
    throw new Error('SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY are required for server-side Storage access.');
  }

  let parsedUrl;
  try {
    parsedUrl = new URL(supabaseUrl);
  } catch {
    throw new Error('SUPABASE_URL must be a valid Supabase project URL.');
  }

  const isLocalhost = ['localhost', '127.0.0.1', '[::1]'].includes(parsedUrl.hostname);
  if (!['https:', 'http:'].includes(parsedUrl.protocol) || (parsedUrl.protocol !== 'https:' && !isLocalhost)
    || parsedUrl.pathname !== '/' || parsedUrl.search || parsedUrl.hash) {
    throw new Error('SUPABASE_URL must be an HTTPS project origin (HTTP is allowed for localhost only).');
  }

  return { supabaseUrl: parsedUrl.origin, serviceRoleKey };
}

export function createSupabaseStorageClient(env = process.env) {
  const { supabaseUrl, serviceRoleKey } = getStorageEnvironment(env);
  return createClient(supabaseUrl, serviceRoleKey, {
    auth: {
      autoRefreshToken: false,
      persistSession: false,
      detectSessionInUrl: false,
    },
  });
}

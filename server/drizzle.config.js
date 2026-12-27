import 'dotenv/config';

export default {
  schema: './src/db/schema/*.js',
  out: './drizzle',
  dialect: 'postgresql',
  dbCredentials: {
    url: process.env.DATABASE_URL || process.env.SUPABASE_URL,
  },
};

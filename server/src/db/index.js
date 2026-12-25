import 'dotenv/config';
import pg from 'pg';
import { drizzle } from 'drizzle-orm/node-postgres';
import * as schema from './schema/index.js';
import { getDatabasePoolOptions } from './pool-config.js';

export const pool = new pg.Pool(getDatabasePoolOptions());
export const db = drizzle(pool, { schema });

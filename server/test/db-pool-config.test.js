import { test } from 'node:test';
import assert from 'node:assert/strict';
import { getDatabasePoolOptions } from '../src/db/pool-config.js';
import { getSessionStoreConfig } from '../src/auth/session-store-config.js';

test('uses a bounded pool with local development defaults', () => {
  assert.deepEqual(getDatabasePoolOptions({
    DATABASE_URL: 'postgresql://localhost/vietstamp',
  }), {
    connectionString: 'postgresql://localhost/vietstamp',
    max: 10,
    idleTimeoutMillis: 10_000,
    connectionTimeoutMillis: 5_000,
  });
});

test('limits each Vercel Function instance to one database connection', () => {
  assert.equal(getDatabasePoolOptions({
    DATABASE_URL: 'postgresql://pooler.example/vietstamp',
    VERCEL: '1',
  }).max, 1);

  assert.throws(() => getDatabasePoolOptions({
    DATABASE_URL: 'postgresql://pooler.example/vietstamp',
    DATABASE_POOL_MAX: '10',
    VERCEL: '1',
  }), /DATABASE_POOL_MAX must be 1 on Vercel/);
});

test('rejects missing connection strings and invalid pool sizes', () => {
  assert.throws(() => getDatabasePoolOptions({}), /DATABASE_URL is required/);
  assert.throws(() => getDatabasePoolOptions({
    DATABASE_URL: 'postgresql://localhost/vietstamp',
    DATABASE_POOL_MAX: '0',
  }), /DATABASE_POOL_MAX must be an integer/);
});

test('only allows automatic session table creation in local development', () => {
  assert.deepEqual(getSessionStoreConfig({ NODE_ENV: 'development' }), {
    createTableIfMissing: true,
  });
  assert.deepEqual(getSessionStoreConfig({ NODE_ENV: 'production' }), {
    createTableIfMissing: false,
  });
  assert.deepEqual(getSessionStoreConfig({ VERCEL: '1' }), {
    createTableIfMissing: false,
  });
});

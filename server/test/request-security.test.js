import { test } from 'node:test';
import assert from 'node:assert/strict';
import { getSessionCookieOptions, isDeploymentEnvironment, isTrustedRequestOrigin } from '../src/auth/request-security.js';

test('session cookie is secure in Vercel and production, while retaining safe local development', () => {
  const local = getSessionCookieOptions({ NODE_ENV: 'development' });
  assert.equal(local.secure, false);
  assert.equal(local.httpOnly, true);
  assert.equal(local.sameSite, 'lax');

  assert.equal(getSessionCookieOptions({ VERCEL: '1' }).secure, true);
  assert.equal(getSessionCookieOptions({ NODE_ENV: 'production' }).secure, true);
});

test('unsafe request origins allow same-origin and local Vite only outside deployment', () => {
  const localEnv = { NODE_ENV: 'development' };
  assert.equal(isTrustedRequestOrigin('http://localhost:5173', 'http://localhost:3000', localEnv), true);
  assert.equal(isTrustedRequestOrigin('http://localhost:3000', 'http://localhost:3000', localEnv), true);
  assert.equal(isTrustedRequestOrigin('https://attacker.example', 'http://localhost:3000', localEnv), false);
  assert.equal(isTrustedRequestOrigin(undefined, 'http://localhost:3000', localEnv), false);
  assert.equal(isTrustedRequestOrigin('null', 'http://localhost:3000', localEnv), false);
});

test('deployment accepts only the exact request origin', () => {
  const deploymentEnv = { VERCEL: '1', NODE_ENV: 'production' };
  assert.equal(isDeploymentEnvironment(deploymentEnv), true);
  assert.equal(isTrustedRequestOrigin('https://vietstamp.vercel.app', 'https://vietstamp.vercel.app', deploymentEnv), true);
  assert.equal(isTrustedRequestOrigin('http://localhost:5173', 'https://vietstamp.vercel.app', deploymentEnv), false);
  assert.equal(isTrustedRequestOrigin('https://attacker.example', 'https://vietstamp.vercel.app', deploymentEnv), false);
});

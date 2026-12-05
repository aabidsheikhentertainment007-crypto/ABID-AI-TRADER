import test from 'node:test';
import assert from 'node:assert/strict';
import { randomBytes, scryptSync } from 'node:crypto';
import { handler } from '../netlify/functions/auth.mjs';

const old = {
  email: process.env.OWNER_EMAIL,
  hash: process.env.OWNER_PASSWORD_HASH,
  secret: process.env.OWNER_SESSION_SECRET
};
const email = 'owner@example.test';
const password = 'Test-owner-password-2026!';
const salt = randomBytes(16).toString('hex');
process.env.OWNER_EMAIL = email;
process.env.OWNER_PASSWORD_HASH = salt + ':' + scryptSync(password, salt, 64).toString('hex');
process.env.OWNER_SESSION_SECRET = 'test-session-secret-that-is-long-enough-32chars';

test('owner auth denies unauthenticated dashboard status', async () => {
  const response = await handler({ httpMethod: 'GET', queryStringParameters: { action: 'status' } });
  assert.equal(response.statusCode, 401);
  assert.equal(JSON.parse(response.body).authenticated, false);
});

test('owner can log in and receives secure HttpOnly session cookie', async () => {
  const response = await handler({ httpMethod: 'POST', queryStringParameters: { action: 'login' }, body: JSON.stringify({ email, password }) });
  assert.equal(response.statusCode, 200);
  assert.match(response.headers['Set-Cookie'], /HttpOnly/);
  assert.match(response.headers['Set-Cookie'], /Secure/);
  assert.match(response.headers['Set-Cookie'], /SameSite=Strict/);
  const cookie = response.headers['Set-Cookie'].split(';')[0];
  const status = await handler({ httpMethod: 'GET', queryStringParameters: { action: 'status' }, headers: { cookie } });
  assert.equal(status.statusCode, 200);
  assert.equal(JSON.parse(status.body).authenticated, true);
});

test('owner login rejects an incorrect password and logout clears the cookie', async () => {
  const bad = await handler({ httpMethod: 'POST', queryStringParameters: { action: 'login' }, body: JSON.stringify({ email, password: 'wrong-password' }) });
  assert.equal(bad.statusCode, 401);
  const out = await handler({ httpMethod: 'POST', queryStringParameters: { action: 'logout' } });
  assert.equal(out.statusCode, 200);
  assert.match(out.headers['Set-Cookie'], /Max-Age=0/);
});

test('owner auth environment is restored after tests', () => {
  for (const [key, value] of Object.entries({ OWNER_EMAIL: old.email, OWNER_PASSWORD_HASH: old.hash, OWNER_SESSION_SECRET: old.secret })) {
    if (value === undefined) delete process.env[key]; else process.env[key] = value;
  }
});

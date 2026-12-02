const assert = require('node:assert/strict');
const { spawn } = require('node:child_process');
const { randomBytes } = require('node:crypto');
const { once } = require('node:events');
const { createServer } = require('node:net');
const { setTimeout: delay } = require('node:timers/promises');
const { test } = require('node:test');
const mongoose = require('mongoose');

test('user, token, and book catalog flows', async (t) => {
  const reservation = createServer().listen(0, '127.0.0.1');
  await once(reservation, 'listening');
  const { port } = reservation.address();
  await new Promise((resolve) => reservation.close(resolve));

  const dbUrl = new URL(process.env.TEST_MONGODB_URL || 'mongodb://127.0.0.1:27017');
  dbUrl.pathname = '/nestfull_test_' + randomBytes(8).toString('hex');
  const database = await mongoose.createConnection(dbUrl.href, { serverSelectionTimeoutMS: 5000 }).asPromise();
  t.after(async () => {
    try {
      await database.dropDatabase();
    } finally {
      await database.close();
    }
  });

  const app = spawn(process.execPath, ['dist/main.js'], {
    env: { ...process.env, PORT: String(port), MONGODB_URL: dbUrl.href, JWT_SECRET: randomBytes(32).toString('hex') },
    stdio: ['ignore', 'pipe', 'pipe'],
  });
  const appExit = once(app, 'exit');
  let logs = '';
  app.stdout.on('data', (data) => { logs += data; });
  app.stderr.on('data', (data) => { logs += data; });
  t.after(async () => {
    app.kill();
    await appExit;
  });

  async function request(path, { method = 'GET', body, token } = {}) {
    const headers = {};
    if (body) headers['Content-Type'] = 'application/json';
    if (token) headers.Authorization = 'Bearer ' + token;
    return fetch('http://127.0.0.1:' + port + path, { method, headers, body: JSON.stringify(body) });
  }

  let ready = false;
  for (let attempt = 0; attempt < 75 && app.exitCode === null; attempt++) {
    if (await request('/api/hi').then((r) => r.ok, () => false)) {
      ready = true;
      break;
    }
    await delay(100);
  }
  assert.ok(ready, logs);
  assert.equal((await request('/api/usersBooks-json')).status, 200);

  const credentials = { name: 'Demo Reader', email: 'reader@example.test', password: 'local-demo-only' };
  const signUp = await request('/sign-up', { method: 'POST', body: credentials });
  assert.equal(signUp.status, 201);
  const user = await signUp.json();
  assert.equal(user.password, undefined);
  const record = await database.collection('users').findOne({ email: credentials.email });
  assert.match(record.password, /^scrypt:/);
  assert.equal((await request('/sign-in', { method: 'POST', body: { ...credentials, password: 'bad-password' } })).status, 401);

  const signIn = await request('/sign-in', { method: 'POST', body: credentials });
  assert.equal(signIn.status, 200);
  const tokens = await signIn.json();
  const claims = JSON.parse(Buffer.from(tokens.accessToken.split('.')[1], 'base64url'));
  assert.equal(claims.password, undefined);
  assert.equal((await request('/findAllBooks')).status, 401);
  assert.equal((await request('/findAllBooks', { token: tokens.refreshToken })).status, 401);

  const entry = { name: 'Demo Book', style: 'Fiction', rate: 5, author: 'Sample Author' };
  assert.equal((await request('/createBook', { method: 'POST', body: entry, token: tokens.accessToken })).status, 201);
  const books = await request('/findAllBooks', { token: tokens.accessToken });
  assert.equal((await books.json())[0].name, entry.name);
  const findUser = await request('/findById', { method: 'POST', body: { _id: user._id }, token: tokens.accessToken });
  assert.deepEqual(await findUser.json(), { _id: user._id, name: credentials.name });

  const refresh = () => request('/refreshTokens', { method: 'POST', body: { refreshToken: tokens.refreshToken } });
  const [first, second] = await Promise.all([refresh(), refresh()]);
  assert.deepEqual([first.status, second.status].sort(), [200, 401]);
  const rotated = await (first.ok ? first : second).json();
  assert.equal((await request('/findAllBooks', { token: tokens.accessToken })).status, 401);
  assert.equal((await request('/logout', { method: 'POST', token: rotated.accessToken })).status, 204);
  assert.equal((await request('/findAllBooks', { token: rotated.accessToken })).status, 401);
});

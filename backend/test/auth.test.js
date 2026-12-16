const test = require('node:test');
const assert = require('node:assert/strict');
const { startTestServer, call } = require('./helpers');
const User = require('../models/User');

let server;

test.before(async () => {
    server = await startTestServer();
});

test.after(async () => {
    await server.stop();
});

test('an OTP is created for a new email', async () => {
    const res = await call(server.baseUrl, '/api/auth/send-otp', {
        method: 'POST',
        body: { email: 'asha@example.com' }
    });

    assert.equal(res.status, 200);
    assert.match(res.body.devOtp, /^\d{6}$/);
});

test('a bad email is rejected', async () => {
    const res = await call(server.baseUrl, '/api/auth/send-otp', {
        method: 'POST',
        body: { email: 'not-an-email' }
    });
    assert.equal(res.status, 400);
});

test('register needs the right OTP', async () => {
    const res = await call(server.baseUrl, '/api/auth/register', {
        method: 'POST',
        body: { name: 'Asha', email: 'asha@example.com', password: 'secret123', otp: '000000' }
    });

    assert.equal(res.status, 400);
    assert.match(res.body.message, /OTP/i);
});

test('register creates a user and returns a token', async () => {
    const otp = await call(server.baseUrl, '/api/auth/send-otp', {
        method: 'POST',
        body: { email: 'asha@example.com' }
    });

    const res = await call(server.baseUrl, '/api/auth/register', {
        method: 'POST',
        body: {
            name: 'Asha',
            email: 'asha@example.com',
            password: 'secret123',
            otp: otp.body.devOtp,
            role: 'admin'
        }
    });

    assert.equal(res.status, 201);
    assert.ok(res.body.token);
    assert.equal(res.body.role, 'user', 'a signup must not be able to pick admin');
});

test('a short password is rejected', async () => {
    const otp = await call(server.baseUrl, '/api/auth/send-otp', {
        method: 'POST',
        body: { email: 'short@example.com' }
    });

    const res = await call(server.baseUrl, '/api/auth/register', {
        method: 'POST',
        body: { name: 'Short', email: 'short@example.com', password: '123', otp: otp.body.devOtp }
    });

    assert.equal(res.status, 400);
});

test('login works with the right password', async () => {
    const res = await call(server.baseUrl, '/api/auth/login', {
        method: 'POST',
        body: { email: 'asha@example.com', password: 'secret123' }
    });

    assert.equal(res.status, 200);
    assert.ok(res.body.token);
});

test('login fails with the wrong password', async () => {
    const res = await call(server.baseUrl, '/api/auth/login', {
        method: 'POST',
        body: { email: 'asha@example.com', password: 'wrong' }
    });

    assert.equal(res.status, 401);
});

test('a protected route needs a token', async () => {
    const res = await call(server.baseUrl, '/api/bookings/mybookings');
    assert.equal(res.status, 401);
});

test('a broken token is refused', async () => {
    const res = await call(server.baseUrl, '/api/bookings/mybookings', { token: 'not.a.real.token' });
    assert.equal(res.status, 401);
});

test('the admin route is closed to normal users', async () => {
    const login = await call(server.baseUrl, '/api/auth/login', {
        method: 'POST',
        body: { email: 'asha@example.com', password: 'secret123' }
    });

    const res = await call(server.baseUrl, '/api/users', { token: login.body.token });
    assert.equal(res.status, 403);
});

test('passwords are stored hashed, never as plain text', async () => {
    const user = await User.findOne({ email: 'asha@example.com' });
    assert.notEqual(user.password, 'secret123');
    assert.match(user.password, /^\$2/);
});

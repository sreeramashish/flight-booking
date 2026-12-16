// Shared setup for the tests: a temporary MongoDB in memory, the seeded data,
// and the Express app listening on a random port.

process.env.JWT_SECRET = process.env.JWT_SECRET || 'test-secret';

const { MongoMemoryServer } = require('mongodb-memory-server');
const mongoose = require('mongoose');
const { app } = require('../server');
const seedFlights = require('../seed');

async function startTestServer() {
    const mongod = await MongoMemoryServer.create({ binary: { version: '7.0.14' } });
    await mongoose.connect(mongod.getUri('skybooker_test'));
    await seedFlights();

    const server = app.listen(0);
    await new Promise(resolve => server.once('listening', resolve));

    return {
        baseUrl: `http://127.0.0.1:${server.address().port}`,
        async stop() {
            await new Promise(resolve => server.close(resolve));
            await mongoose.disconnect();
            await mongod.stop();
        }
    };
}

async function call(baseUrl, path, { method = 'GET', body, token } = {}) {
    const headers = {};
    if (body) headers['Content-Type'] = 'application/json';
    if (token) headers.Authorization = `Bearer ${token}`;

    const response = await fetch(baseUrl + path, {
        method,
        headers,
        body: body ? JSON.stringify(body) : undefined
    });

    const text = await response.text();
    return { status: response.status, body: text ? JSON.parse(text) : null };
}

// Registers a user through the real OTP flow and returns the token.
async function registerUser(baseUrl, email = 'tester@example.com') {
    const otpResponse = await call(baseUrl, '/api/auth/send-otp', {
        method: 'POST',
        body: { email }
    });

    const registerResponse = await call(baseUrl, '/api/auth/register', {
        method: 'POST',
        body: {
            name: 'Test User',
            email,
            password: 'secret123',
            otp: otpResponse.body.devOtp
        }
    });

    return registerResponse.body.token;
}

module.exports = { startTestServer, call, registerUser };

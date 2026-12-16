const test = require('node:test');
const assert = require('node:assert/strict');
const bcrypt = require('bcryptjs');
const { startTestServer, call, registerUser } = require('./helpers');
const User = require('../models/User');

let server;
let token;
let otherToken;
let flightId;

test.before(async () => {
    server = await startTestServer();
    token = await registerUser(server.baseUrl, 'asha@example.com');
    otherToken = await registerUser(server.baseUrl, 'ravi@example.com');

    const flights = await call(server.baseUrl, '/api/flights?source=Hyderabad&destination=Delhi');
    flightId = flights.body[0]._id;
});

test.after(async () => {
    await server.stop();
});

const lockSeat = (seatNumber, sessionId, authToken = token) =>
    call(server.baseUrl, '/api/bookings/lock', {
        method: 'POST',
        token: authToken,
        body: { flightId, seatNumber, sessionId }
    });

const book = (seatNumber, sessionId, authToken = token, extra = {}) =>
    call(server.baseUrl, '/api/bookings', {
        method: 'POST',
        token: authToken,
        body: {
            flightId,
            seatNumber,
            sessionId,
            passengerName: 'Asha P',
            passengerAge: 21,
            ...extra
        }
    });

test('a seat can be locked and then booked', async () => {
    const lock = await lockSeat('1A', 'session-a');
    assert.equal(lock.status, 201);
    assert.equal(lock.body.seatNumber, '1A');

    const booking = await book('1A', 'session-a');
    assert.equal(booking.status, 201);
    assert.equal(booking.body.booking.seatNumber, '1A');
    assert.equal(booking.body.booking.status, 'Confirmed');
    assert.match(booking.body.ticket.ticketNumber, /^TKT[A-Z2-9]{6}$/);
});

test('a booked seat shows as booked on the seat map', async () => {
    const res = await call(server.baseUrl, `/api/flights/${flightId}/seats?sessionId=session-a`);
    const seat = res.body.rows[0].seats[0];

    assert.equal(seat.seatNumber, '1A');
    assert.equal(seat.status, 'booked');
    assert.equal(res.body.counts.booked, 1);
});

test('the same seat cannot be locked by a second person', async () => {
    const first = await lockSeat('2A', 'session-b');
    assert.equal(first.status, 201);

    const second = await lockSeat('2A', 'session-c', otherToken);
    assert.equal(second.status, 409);
});

test('when ten people lock the same seat at once, only one gets it', async () => {
    const attempts = await Promise.all(
        Array.from({ length: 10 }, (unused, i) => lockSeat('3C', `race-${i}`, i % 2 ? token : otherToken))
    );

    const winners = attempts.filter(r => r.status === 201);
    const losers = attempts.filter(r => r.status === 409);

    assert.equal(winners.length, 1);
    assert.equal(losers.length, 9);
});

test('a lock shows as mine to me and as locked to someone else', async () => {
    await lockSeat('4B', 'session-d');

    const mine = await call(server.baseUrl, `/api/flights/${flightId}/seats?sessionId=session-d`);
    const theirs = await call(server.baseUrl, `/api/flights/${flightId}/seats?sessionId=someone-else`);

    const findSeat = (rows, seatNumber) => rows.flatMap(r => r.seats).find(s => s.seatNumber === seatNumber);

    assert.equal(findSeat(mine.body.rows, '4B').status, 'mine');
    assert.equal(findSeat(theirs.body.rows, '4B').status, 'locked');
});

test('a booking without a lock is refused', async () => {
    const res = await book('5A', 'session-without-lock');
    assert.equal(res.status, 409);
    assert.match(res.body.message, /hold has expired|pick the seat/i);
});

test('someone else cannot book a seat that I am holding', async () => {
    await lockSeat('5B', 'session-e');
    const res = await book('5B', 'session-f', otherToken);
    assert.equal(res.status, 409);
});

test('the same seat cannot be booked twice', async () => {
    await lockSeat('6A', 'session-g');
    const first = await book('6A', 'session-g');
    assert.equal(first.status, 201);

    // A second lock is already refused, and a second booking is refused too.
    const secondLock = await lockSeat('6A', 'session-h', otherToken);
    assert.equal(secondLock.status, 409);

    const secondBooking = await book('6A', 'session-g');
    assert.equal(secondBooking.status, 409);
});

test('a seat that is not on the plane is refused', async () => {
    const res = await lockSeat('9Z', 'session-i');
    assert.equal(res.status, 400);
});

test('passenger details are checked', async () => {
    await lockSeat('6B', 'session-j');
    const res = await book('6B', 'session-j', token, { passengerAge: 0 });
    assert.equal(res.status, 400);
});

test('my bookings returns my booking with its ticket', async () => {
    const res = await call(server.baseUrl, '/api/bookings/mybookings', { token });

    assert.equal(res.status, 200);
    assert.ok(res.body.length > 0);
    const booking = res.body.find(b => b.seatNumber === '1A');
    assert.ok(booking);
    assert.ok(booking.ticket.ticketNumber);
    assert.equal(booking.flightId.source, 'Hyderabad');
});

test('cancelling frees the seat for someone else', async () => {
    const mine = await call(server.baseUrl, '/api/bookings/mybookings', { token });
    const booking = mine.body.find(b => b.seatNumber === '1A');

    const cancelled = await call(server.baseUrl, `/api/bookings/cancel/${booking._id}`, {
        method: 'POST',
        token
    });
    assert.equal(cancelled.status, 200);
    assert.equal(cancelled.body.booking.status, 'Cancelled');

    // The seat is free again, and the other user can book it.
    const lock = await lockSeat('1A', 'session-k', otherToken);
    assert.equal(lock.status, 201);

    const rebooked = await book('1A', 'session-k', otherToken, { passengerName: 'Ravi K' });
    assert.equal(rebooked.status, 201);
});

test('cancelling twice is refused', async () => {
    const mine = await call(server.baseUrl, '/api/bookings/mybookings', { token });
    const cancelled = mine.body.find(b => b.status === 'Cancelled');

    const res = await call(server.baseUrl, `/api/bookings/cancel/${cancelled._id}`, {
        method: 'POST',
        token
    });
    assert.equal(res.status, 400);
});

test('another user cannot cancel my booking', async () => {
    await lockSeat('6C', 'session-l');
    const booking = await book('6C', 'session-l');

    const res = await call(server.baseUrl, `/api/bookings/cancel/${booking.body.booking._id}`, {
        method: 'POST',
        token: otherToken
    });
    assert.equal(res.status, 403);
});

test('an admin can see every booking', async () => {
    await User.create({
        name: 'Admin',
        email: 'admin@skybooker.com',
        password: await bcrypt.hash('admin123', 10),
        role: 'admin'
    });

    const login = await call(server.baseUrl, '/api/auth/login', {
        method: 'POST',
        body: { email: 'admin@skybooker.com', password: 'admin123' }
    });

    const res = await call(server.baseUrl, '/api/bookings', { token: login.body.token });
    assert.equal(res.status, 200);
    assert.ok(res.body.length > 0);
});

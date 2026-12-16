const test = require('node:test');
const assert = require('node:assert/strict');
const { startTestServer, call } = require('./helpers');

let server;

// The seed writes flights for tomorrow and the next six days.
const tomorrow = () => {
    const date = new Date();
    date.setDate(date.getDate() + 1);
    const month = String(date.getMonth() + 1).padStart(2, '0');
    const day = String(date.getDate()).padStart(2, '0');
    return `${date.getFullYear()}-${month}-${day}`;
};

test.before(async () => {
    server = await startTestServer();
});

test.after(async () => {
    await server.stop();
});

test('search finds flights between two cities', async () => {
    const res = await call(server.baseUrl, '/api/flights?source=Hyderabad&destination=Delhi');

    assert.equal(res.status, 200);
    assert.ok(res.body.length > 0);
    assert.equal(res.body[0].source, 'Hyderabad');
    assert.equal(res.body[0].destination, 'Delhi');
});

test('search ignores capital letters', async () => {
    const res = await call(server.baseUrl, '/api/flights?source=hyderabad&destination=DELHI');
    assert.equal(res.status, 200);
    assert.ok(res.body.length > 0);
});

test('search with a date only returns flights on that day', async () => {
    const res = await call(server.baseUrl, `/api/flights?source=Hyderabad&destination=Delhi&date=${tomorrow()}`);

    assert.equal(res.status, 200);
    assert.equal(res.body.length, 1);
    assert.equal(new Date(res.body[0].departureTime).getDate(), new Date(`${tomorrow()}T12:00:00`).getDate());
});

test('a route with no flights returns an empty list', async () => {
    const res = await call(server.baseUrl, '/api/flights?source=Delhi&destination=Chennai');
    assert.equal(res.status, 200);
    assert.deepEqual(res.body, []);
});

test('a broken date is rejected instead of crashing', async () => {
    const res = await call(server.baseUrl, '/api/flights?source=Delhi&destination=Mumbai&date=nonsense');
    assert.equal(res.status, 400);
});

test('an unknown flight id returns 404', async () => {
    const res = await call(server.baseUrl, '/api/flights/64b7f0f0f0f0f0f0f0f0f0f0');
    assert.equal(res.status, 404);
});

test('the seat map has 36 seats and they all start free', async () => {
    const flights = await call(server.baseUrl, '/api/flights?source=Hyderabad&destination=Delhi');
    const flightId = flights.body[0]._id;

    const res = await call(server.baseUrl, `/api/flights/${flightId}/seats`);

    assert.equal(res.status, 200);
    assert.equal(res.body.rows.length, 6);
    assert.equal(res.body.counts.total, 36);
    assert.equal(res.body.counts.available, 36);
    assert.equal(res.body.counts.booked, 0);
    assert.equal(res.body.rows[0].seats[0].seatNumber, '1A');
});

test('flights are returned in departure order', async () => {
    const res = await call(server.baseUrl, '/api/flights?source=Hyderabad&destination=Delhi');
    const times = res.body.map(f => new Date(f.departureTime).getTime());
    assert.deepEqual(times, [...times].sort((a, b) => a - b));
});

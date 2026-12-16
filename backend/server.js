const express = require('express');
const dotenv = require('dotenv');
const cors = require('cors');
const connectDB = require('./config/db');
const seedFlights = require('./seed');

dotenv.config();

const app = express();

app.use(cors());
app.use(express.json());

app.get('/', (req, res) => {
    res.send('SkyBooker backend is running');
});

app.get('/api/health', (req, res) => {
    res.json({ status: 'ok', time: new Date().toISOString() });
});

app.use('/api/auth', require('./routes/auth'));
app.use('/api/flights', require('./routes/flights'));
app.use('/api/bookings', require('./routes/bookings'));
app.use('/api/users', require('./routes/users'));

// Unknown route: answer with JSON instead of Express's HTML page, because the
// React app expects JSON from every /api call.
app.use('/api', (req, res) => {
    res.status(404).json({ message: `No route for ${req.method} ${req.originalUrl}` });
});

const PORT = process.env.PORT || 5005;

const start = async () => {
    await connectDB();
    await seedFlights();
    app.listen(PORT, () => console.log(`Server running on port ${PORT}`));
};

// Only start listening when this file is run directly. The tests import the
// app and listen on a random port themselves.
if (require.main === module) {
    start().catch(error => {
        console.error('[startup] failed:', error.message);
        process.exit(1);
    });
}

module.exports = { app, start };

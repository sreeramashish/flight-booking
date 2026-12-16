const Flight = require('../models/Flight');
const Booking = require('../models/Booking');
const SeatLock = require('../models/SeatLock');
const { SEAT_ROWS, SEAT_COLUMNS } = require('../utils/seats');

// Escape characters that mean something special inside a RegExp, so a search
// for "Delhi (1)" does not crash or match everything.
const escapeRegExp = (text) => text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

const getFlights = async (req, res) => {
    try {
        const { source, destination, date } = req.query;
        const filter = {};

        if (source) filter.source = new RegExp(escapeRegExp(source.trim()), 'i');
        if (destination) filter.destination = new RegExp(escapeRegExp(destination.trim()), 'i');

        if (date) {
            const [year, month, day] = date.split('-').map(Number);
            if (!year || !month || !day) {
                return res.status(400).json({ message: 'Date must look like YYYY-MM-DD' });
            }
            const startDate = new Date(year, month - 1, day);
            const endDate = new Date(year, month - 1, day + 1);
            filter.departureTime = { $gte: startDate, $lt: endDate };
        }

        const flights = await Flight.find(filter).sort({ departureTime: 1 });
        res.json(flights);
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
};

const getFlightById = async (req, res) => {
    try {
        const flight = await Flight.findById(req.params.id);
        if (!flight) {
            return res.status(404).json({ message: 'Flight not found' });
        }
        res.json(flight);
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
};

// The seat map for one flight. "mine" means this browser is holding the seat.
const getSeats = async (req, res) => {
    try {
        const flight = await Flight.findById(req.params.id);
        if (!flight) {
            return res.status(404).json({ message: 'Flight not found' });
        }

        const sessionId = req.query.sessionId || '';
        const [bookings, locks] = await Promise.all([
            Booking.find({ flightId: flight._id, status: 'Confirmed' }).select('seatNumber').lean(),
            SeatLock.find({ flightId: flight._id, expiresAt: { $gt: new Date() } })
                .select('seatNumber sessionId')
                .lean()
        ]);

        const bookedSeats = new Set(bookings.map(b => b.seatNumber));
        const lockedBy = new Map(locks.map(l => [l.seatNumber, l.sessionId]));

        const rows = [];
        const counts = { total: 0, available: 0, booked: 0, locked: 0 };

        for (let row = 1; row <= SEAT_ROWS; row++) {
            const seats = SEAT_COLUMNS.map(column => {
                const seatNumber = `${row}${column}`;
                let status = 'available';

                if (bookedSeats.has(seatNumber)) status = 'booked';
                else if (lockedBy.has(seatNumber)) {
                    status = lockedBy.get(seatNumber) === sessionId ? 'mine' : 'locked';
                }

                counts.total += 1;
                counts[status === 'mine' ? 'available' : status] += 1;
                return { seatNumber, status };
            });
            rows.push({ row, seats });
        }

        res.json({ flightId: flight._id, columns: SEAT_COLUMNS, rows, counts });
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
};

const createFlight = async (req, res) => {
    try {
        const { airlineName, source, destination, departureTime, arrivalTime, price } = req.body;

        if (!airlineName || !source || !destination || !departureTime || !arrivalTime || !price) {
            return res.status(400).json({ message: 'All flight fields are required' });
        }
        if (new Date(arrivalTime) <= new Date(departureTime)) {
            return res.status(400).json({ message: 'Arrival time must be after departure time' });
        }

        const flight = await Flight.create({
            airlineName,
            source,
            destination,
            departureTime,
            arrivalTime,
            price
        });
        res.status(201).json(flight);
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
};

module.exports = { getFlights, getFlightById, getSeats, createFlight };

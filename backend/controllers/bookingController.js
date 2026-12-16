const crypto = require('crypto');
const Booking = require('../models/Booking');
const Ticket = require('../models/Ticket');
const Flight = require('../models/Flight');
const SeatLock = require('../models/SeatLock');
const { isValidSeat } = require('../utils/seats');
const { sendEmail } = require('../utils/email');

// How long a seat stays reserved while the user is on the seat screen.
const LOCK_MINUTES = 5;

// TKT + 6 characters. 0/O and 1/I are left out so a number can be read aloud
// without mistakes.
const makeTicketNumber = () => {
    const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
    const bytes = crypto.randomBytes(6);
    let ticketNumber = 'TKT';
    for (let i = 0; i < 6; i++) {
        ticketNumber += chars[bytes[i] % chars.length];
    }
    return ticketNumber;
};

// Step 1 of booking: hold one seat for a few minutes.
const lockSeat = async (req, res) => {
    try {
        const { flightId, seatNumber, sessionId } = req.body;
        if (!flightId || !seatNumber || !sessionId) {
            return res.status(400).json({ message: 'flightId, seatNumber and sessionId are required' });
        }
        if (!isValidSeat(seatNumber)) {
            return res.status(400).json({ message: 'That seat is not on this plane' });
        }

        const flight = await Flight.findById(flightId);
        if (!flight) {
            return res.status(404).json({ message: 'Flight not found' });
        }

        const seat = seatNumber.toUpperCase();
        const alreadyBooked = await Booking.findOne({ flightId, seatNumber: seat, status: 'Confirmed' });
        if (alreadyBooked) {
            return res.status(409).json({ message: `Seat ${seat} is already booked` });
        }

        // A lock from an earlier visitor may have run out. Remove it so the
        // seat can be taken again (the database only deletes it once a minute).
        await SeatLock.deleteOne({ flightId, seatNumber: seat, expiresAt: { $lte: new Date() } });

        const expiresAt = new Date(Date.now() + LOCK_MINUTES * 60 * 1000);
        try {
            const lock = await SeatLock.create({ flightId, seatNumber: seat, sessionId, expiresAt });
            return res.status(201).json({ lockId: lock._id, seatNumber: seat, expiresAt });
        } catch (error) {
            if (error.code === 11000) {
                return res.status(409).json({ message: `Someone else is holding seat ${seat}. Please pick another seat.` });
            }
            throw error;
        }
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
};

// Give the seat back when the user closes the seat screen.
const unlockSeat = async (req, res) => {
    try {
        const { sessionId } = req.query;
        if (!sessionId) {
            return res.status(400).json({ message: 'sessionId is required' });
        }
        await SeatLock.deleteOne({ _id: req.params.lockId, sessionId });
        res.json({ message: 'Seat released' });
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
};

// Step 2 of booking: turn the locked seat into a real booking and a ticket.
const createBooking = async (req, res) => {
    try {
        const { flightId, seatNumber, sessionId, passengerName, passengerAge, travelDate } = req.body;

        if (!flightId || !seatNumber || !sessionId || !passengerName || !passengerAge) {
            return res.status(400).json({ message: 'Flight, seat and passenger details are required' });
        }
        if (!isValidSeat(seatNumber)) {
            return res.status(400).json({ message: 'That seat is not on this plane' });
        }
        if (Number(passengerAge) < 1 || Number(passengerAge) > 120) {
            return res.status(400).json({ message: 'Passenger age must be between 1 and 120' });
        }

        const flight = await Flight.findById(flightId);
        if (!flight) {
            return res.status(404).json({ message: 'Flight not found' });
        }

        const seat = seatNumber.toUpperCase();

        // Only the person holding the seat lock may book it.
        const lock = await SeatLock.findOne({
            flightId,
            seatNumber: seat,
            sessionId,
            expiresAt: { $gt: new Date() }
        });
        if (!lock) {
            return res.status(409).json({ message: 'Your seat hold has expired. Please pick the seat again.' });
        }

        let createdBooking;
        try {
            createdBooking = await Booking.create({
                userId: req.user._id,
                flightId,
                seatNumber: seat,
                passengerName,
                passengerAge: Number(passengerAge)
            });
        } catch (error) {
            // The unique index on (flightId, seatNumber) fired: someone booked
            // this seat a moment before us.
            if (error.code === 11000) {
                return res.status(409).json({ message: `Seat ${seat} was just booked by someone else` });
            }
            throw error;
        }

        let ticket;
        try {
            ticket = await Ticket.create({
                bookingId: createdBooking._id,
                ticketNumber: makeTicketNumber(),
                travelDate: travelDate ? new Date(travelDate) : flight.departureTime
            });
        } catch (error) {
            // No ticket means the booking is useless, so undo it instead of
            // leaving half a booking in the database.
            await Booking.deleteOne({ _id: createdBooking._id });
            if (error.code === 11000) {
                return res.status(409).json({ message: 'Could not create a ticket number. Please try again.' });
            }
            throw error;
        }

        // The seat is booked now, so the temporary lock is not needed.
        await SeatLock.deleteOne({ _id: lock._id });

        await sendEmail({
            to: req.user.email,
            subject: 'SkyBooker - Your Flight Ticket is Confirmed',
            html: `
                <div style="font-family: Arial, sans-serif; padding: 20px;">
                    <h2 style="color: #0284c7;">Booking Confirmed</h2>
                    <p>Hi ${req.user.name}, your seat is booked.</p>
                    <div style="background: #f3f4f6; padding: 15px; border-radius: 8px;">
                        <strong>Ticket Number:</strong> ${ticket.ticketNumber} <br/>
                        <strong>Flight:</strong> ${flight.source} to ${flight.destination} <br/>
                        <strong>Airline:</strong> ${flight.airlineName} <br/>
                        <strong>Seat:</strong> ${seat}
                    </div>
                </div>
            `
        });

        res.status(201).json({ booking: createdBooking, ticket });
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
};

const getMyBookings = async (req, res) => {
    try {
        const bookings = await Booking.find({ userId: req.user._id })
            .populate('flightId')
            .lean();

        // One query for all the tickets, instead of one query per booking.
        const tickets = await Ticket.find({ bookingId: { $in: bookings.map(b => b._id) } }).lean();
        const ticketByBooking = new Map(tickets.map(t => [String(t.bookingId), t]));

        res.json(bookings.map(booking => ({ ...booking, ticket: ticketByBooking.get(String(booking._id)) || null })));
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
};

const getAllBookings = async (req, res) => {
    try {
        const bookings = await Booking.find({})
            .populate('userId', 'name email')
            .populate('flightId')
            .lean();

        const tickets = await Ticket.find({ bookingId: { $in: bookings.map(b => b._id) } }).lean();
        const ticketByBooking = new Map(tickets.map(t => [String(t.bookingId), t]));

        res.json(bookings.map(booking => ({ ...booking, ticket: ticketByBooking.get(String(booking._id)) || null })));
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
};

const cancelBooking = async (req, res) => {
    try {
        const booking = await Booking.findById(req.params.id).populate('flightId');

        if (!booking) {
            return res.status(404).json({ message: 'Booking not found' });
        }

        if (booking.userId.toString() !== req.user._id.toString() && req.user.role !== 'admin') {
            return res.status(403).json({ message: 'Not authorized to cancel this booking' });
        }

        if (booking.status === 'Cancelled') {
            return res.status(400).json({ message: 'This booking is already cancelled' });
        }

        const ticket = await Ticket.findOne({ bookingId: booking._id });

        booking.status = 'Cancelled';
        await booking.save();
        await Ticket.deleteOne({ bookingId: booking._id });

        const flight = booking.flightId;
        await sendEmail({
            to: req.user.email,
            subject: 'SkyBooker - Your Booking has been Cancelled',
            html: `
                <div style="font-family: Arial, sans-serif; padding: 20px;">
                    <h2 style="color: #dc2626;">Booking Cancelled</h2>
                    <p>Hi ${req.user.name}, your booking has been cancelled.</p>
                    <div style="background: #f9fafb; padding: 15px; border-radius: 8px;">
                        <strong>Ticket Number:</strong> ${ticket ? ticket.ticketNumber : 'N/A'} <br/>
                        <strong>Route:</strong> ${flight ? `${flight.source} to ${flight.destination}` : 'N/A'} <br/>
                        <strong>Seat:</strong> ${booking.seatNumber}
                    </div>
                </div>
            `
        });

        res.json({ message: 'Booking cancelled successfully', booking });
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
};

module.exports = { lockSeat, unlockSeat, createBooking, getMyBookings, getAllBookings, cancelBooking };

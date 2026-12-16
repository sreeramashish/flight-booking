const mongoose = require('mongoose');

const bookingSchema = mongoose.Schema({
    userId: { type: mongoose.Schema.Types.ObjectId, required: true, ref: 'User' },
    flightId: { type: mongoose.Schema.Types.ObjectId, required: true, ref: 'Flight' },
    bookingDate: { type: Date, default: Date.now },
    seatNumber: { type: String, required: true, uppercase: true, trim: true },
    passengerName: { type: String, required: true, trim: true },
    passengerAge: { type: Number, required: true, min: 1, max: 120 },
    status: { type: String, enum: ['Confirmed', 'Cancelled', 'Pending'], default: 'Confirmed' }
}, {
    timestamps: true
});

// The last guard against double booking. Even if two requests somehow get
// past the seat lock check at the same moment, only one Confirmed booking can
// exist for a seat. Cancelled bookings are left out, so a cancelled seat can
// be booked again.
bookingSchema.index(
    { flightId: 1, seatNumber: 1 },
    { unique: true, partialFilterExpression: { status: 'Confirmed' } }
);

const Booking = mongoose.model('Booking', bookingSchema);
module.exports = Booking;

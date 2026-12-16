const mongoose = require('mongoose');

// A seat lock is a short reservation made while the user is choosing a seat.
// The unique index is the part that matters: the database itself refuses two
// locks on the same seat, so two people tapping at the same time cannot both
// get it.
const seatLockSchema = mongoose.Schema({
    flightId: { type: mongoose.Schema.Types.ObjectId, required: true, ref: 'Flight' },
    seatNumber: { type: String, required: true, uppercase: true, trim: true },
    sessionId: { type: String, required: true },
    expiresAt: { type: Date, required: true, index: { expires: 0 } }
}, {
    timestamps: true
});

seatLockSchema.index({ flightId: 1, seatNumber: 1 }, { unique: true });

const SeatLock = mongoose.model('SeatLock', seatLockSchema);
module.exports = SeatLock;

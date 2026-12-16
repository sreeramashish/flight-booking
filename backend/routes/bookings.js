const express = require('express');
const router = express.Router();
const {
    lockSeat,
    unlockSeat,
    createBooking,
    getMyBookings,
    getAllBookings,
    cancelBooking
} = require('../controllers/bookingController');
const { protect, admin } = require('../middleware/auth');

// Seat lock: the short reservation made before paying.
router.post('/lock', protect, lockSeat);
router.delete('/lock/:lockId', protect, unlockSeat);

// Specific routes before the generic ones
router.get('/mybookings', protect, getMyBookings);
router.post('/cancel/:id', protect, cancelBooking);

router.post('/', protect, createBooking);
router.get('/', protect, admin, getAllBookings);

module.exports = router;

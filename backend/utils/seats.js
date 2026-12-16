// The plane we sell seats on: 6 rows, seats A to F.
// Both the seat map endpoint and the booking check use these numbers, so a
// seat can never be booked if it is not on the plane.

const SEAT_ROWS = 6;
const SEAT_COLUMNS = ['A', 'B', 'C', 'D', 'E', 'F'];

function isValidSeat(seatNumber) {
  if (typeof seatNumber !== 'string') return false;
  const match = /^([1-9])([A-F])$/.exec(seatNumber.toUpperCase());
  if (!match) return false;
  return Number(match[1]) <= SEAT_ROWS;
}

module.exports = { SEAT_ROWS, SEAT_COLUMNS, isValidSeat };

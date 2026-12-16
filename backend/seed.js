const mongoose = require('mongoose');
const dotenv = require('dotenv');
const Flight = require('./models/Flight');

dotenv.config();

// Flights on 11 routes, for the next 7 days. Every flight is at least one day
// away, so a search for tomorrow always finds something.
const baseFlights = [
    { airlineName: 'IndiGo', source: 'Hyderabad', destination: 'Delhi', hours: 10, minutes: 0, arrHours: 12, arrMinutes: 30, price: 4500 },
    { airlineName: 'Air India', source: 'Mumbai', destination: 'Bangalore', hours: 14, minutes: 15, arrHours: 16, arrMinutes: 0, price: 3200 },
    { airlineName: 'Vistara', source: 'Delhi', destination: 'Mumbai', hours: 18, minutes: 45, arrHours: 21, arrMinutes: 0, price: 5200 },
    { airlineName: 'AirAsia India', source: 'Kolkata', destination: 'Chennai', hours: 8, minutes: 30, arrHours: 11, arrMinutes: 0, price: 3800 },
    { airlineName: 'Akasa Air', source: 'Bangalore', destination: 'Hyderabad', hours: 16, minutes: 0, arrHours: 17, arrMinutes: 10, price: 2500 },
    { airlineName: 'IndiGo', source: 'Chennai', destination: 'Delhi', hours: 6, minutes: 0, arrHours: 8, arrMinutes: 45, price: 4100 },
    { airlineName: 'Air India', source: 'Delhi', destination: 'New York', hours: 2, minutes: 0, arrHours: 17, arrMinutes: 30, price: 65000 },
    { airlineName: 'Emirates', source: 'Mumbai', destination: 'Dubai', hours: 11, minutes: 45, arrHours: 14, arrMinutes: 20, price: 18000 },
    { airlineName: 'British Airways', source: 'Delhi', destination: 'London', hours: 4, minutes: 30, arrHours: 13, arrMinutes: 0, price: 45000 },
    { airlineName: 'Singapore Airlines', source: 'Bangalore', destination: 'Singapore', hours: 23, minutes: 0, arrHours: 6, arrMinutes: 0, price: 22000 },
    { airlineName: 'Qatar Airways', source: 'Hyderabad', destination: 'Doha', hours: 3, minutes: 15, arrHours: 6, arrMinutes: 30, price: 26000 }
];

const buildFlights = () => {
    const flights = [];

    for (let day = 1; day <= 7; day++) {
        baseFlights.forEach(flight => {
            const departureTime = new Date();
            departureTime.setDate(departureTime.getDate() + day);
            departureTime.setHours(flight.hours, flight.minutes, 0, 0);

            const arrivalTime = new Date(departureTime);
            arrivalTime.setHours(flight.arrHours, flight.arrMinutes, 0, 0);
            // Overnight flights: 23:00 to 06:00 arrives the next day.
            if (arrivalTime <= departureTime) {
                arrivalTime.setDate(arrivalTime.getDate() + 1);
            }

            flights.push({
                airlineName: flight.airlineName,
                source: flight.source,
                destination: flight.destination,
                departureTime,
                arrivalTime,
                price: flight.price
            });
        });
    }

    return flights;
};

// Called by server.js on startup. It only writes flights when the collection
// is empty, so restarting the server never duplicates data or touches bookings.
const seedFlights = async ({ force = false } = {}) => {
    if (force) {
        await Flight.deleteMany({});
    }

    const existing = await Flight.countDocuments();
    if (existing > 0) {
        console.log(`[seed] ${existing} flights already in the database, skipping`);
        return 0;
    }

    const flights = buildFlights();
    await Flight.insertMany(flights);
    console.log(`[seed] added ${flights.length} flights`);
    return flights.length;
};

module.exports = seedFlights;
module.exports.buildFlights = buildFlights;

// "npm run seed" connects to the database and seeds it.
if (require.main === module) {
    (async () => {
        try {
            await mongoose.connect(process.env.MONGODB_URI);
            await seedFlights({ force: process.argv.includes('--force') });
        } catch (error) {
            console.error('[seed] failed:', error.message);
            process.exitCode = 1;
        } finally {
            await mongoose.connection.close();
        }
    })();
}

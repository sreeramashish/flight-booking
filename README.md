# SkyBooker - Flight Booking System

A MERN flight booking app. You search flights by city and date, pick a seat on a
seat map, and get a ticket number. Seats are locked while you book, so two
people cannot book the same seat.

I built this as a practice project to learn React, Express and MongoDB together.

## What it does

- Search flights by source city, destination city and date
- See price, departure and arrival time for each flight
- Pick a seat on a 6 x 6 seat map (the seat map is read from the database)
- Hold a seat for 5 minutes while you type the passenger details
- Confirm the booking and get a ticket number like `TKTG9JVH`
- See all your tickets on **My bookings** and cancel one
- Sign up with an email OTP, log in, and an admin page to add flights and see all bookings

## Tech

| Part | What I used |
| --- | --- |
| Frontend | React 19, Vite, Tailwind CSS, framer-motion, lucide icons, axios, date-fns |
| Backend | Node.js, Express 5, Mongoose 9 |
| Database | MongoDB |
| Auth | JWT + bcryptjs |
| Email | Resend (optional) |
| Tests | node:test + mongodb-memory-server |

## Folder structure

```
backend/
  server.js              starts Express, connects to Mongo, seeds flights
  config/db.js           the mongoose connection
  models/                User, Flight, Booking, Ticket, SeatLock, OTP
  controllers/           authController, flightController, bookingController, userController
  routes/                one router per group of URLs
  middleware/auth.js     protect (checks the JWT) and admin
  utils/email.js         Resend wrapper, prints to console when no key is set
  utils/seats.js         the plane layout (6 rows, seats A to F)
  seed.js                the sample flights, also used on server start
  createAdmin.js         makes the admin account
  test/                  API tests

frontend/
  src/pages/             Home, FlightSearch, Bookings, Profile, Login, Register, Admin
  src/components/        Navbar
  src/context/           AuthContext (who is logged in)
  src/api.js             the API base URL, in one place
  src/utils/session.js   a random id per browser tab, used for seat locks
```

## Setup

You need Node.js 20 or newer and MongoDB running on your machine.

**1. Start MongoDB**

If you installed MongoDB locally:

```
mongod
```

If you do not have MongoDB installed, the simplest option is a free MongoDB
Atlas cluster: create one, then copy its connection string for step 3.

**2. Install the backend**

```
cd backend
npm install
```

**3. Create `backend/.env`**

Copy `backend/.env.example` to `backend/.env` and fill it in:

```
MONGODB_URI=mongodb://127.0.0.1:27017/skybooker
JWT_SECRET=any-long-random-text
PORT=5005
RESEND_API_KEY=
```

`RESEND_API_KEY` can stay empty. Then OTPs and ticket emails are printed in the
backend console instead of being sent, and the register screen shows the OTP.

**4. Start the backend**

```
npm run dev
```

It seeds 77 flights (11 routes for the next 7 days) the first time it starts, so
search already works. You should see `Server running on port 5005`.

**5. Install and start the frontend** (new terminal)

```
cd frontend
npm install
npm run dev
```

Open http://localhost:5173. The Vite dev server forwards `/api` to port 5005, so
there is nothing else to configure.

**6. Make an account**

Click **Sign up**, enter a name, email and password. The OTP is shown on the
screen when no email key is configured. Log in with the same email and password.

**7. (Optional) Create the admin account**

```
cd backend
npm run create-admin
```

Default login: `admin@skybooker.com` / `admin123`. Set `ADMIN_EMAIL` and
`ADMIN_PASSWORD` in `.env` before running it if you want something else. The
admin page is at `/admin`.

## Commands

| Command | Where | What it does |
| --- | --- | --- |
| `npm run dev` | backend | start with nodemon |
| `npm start` | backend | start without nodemon |
| `npm run seed` | backend | add the sample flights if there are none |
| `npm run seed:fresh` | backend | delete all flights and seed again |
| `npm run create-admin` | backend | create the admin user |
| `npm test` | backend | run all API tests |
| `npm run dev` | frontend | Vite dev server on 5173 |
| `npm run build` | frontend | production build into `dist/` |

## API

All URLs start with `/api`.

| Method | URL | Needs login | What it does |
| --- | --- | --- | --- |
| POST | `/auth/send-otp` | no | creates a 6 digit code for an email |
| POST | `/auth/register` | no | creates the user, needs the OTP |
| POST | `/auth/login` | no | returns the user and a JWT |
| GET | `/flights?source=&destination=&date=` | no | search flights |
| GET | `/flights/:id` | no | one flight |
| GET | `/flights/:id/seats?sessionId=` | no | the seat map with each seat's status |
| POST | `/flights` | admin | add a flight |
| POST | `/bookings/lock` | yes | hold one seat for 5 minutes |
| DELETE | `/bookings/lock/:lockId?sessionId=` | yes | give the seat back |
| POST | `/bookings` | yes | book the seat you are holding |
| GET | `/bookings/mybookings` | yes | my tickets |
| GET | `/bookings` | admin | every booking |
| POST | `/bookings/cancel/:id` | yes | cancel my booking |
| GET | `/users` | admin | list users |
| DELETE | `/users/:id` | admin | delete a user and their bookings |
| GET | `/health` | no | is the server up |

## How double booking is stopped

Three things, in this order:

1. **The seat lock.** `POST /api/bookings/lock` writes a `SeatLock` document. The
   `SeatLock` model has a unique index on `(flightId, seatNumber)`, so MongoDB
   refuses a second lock on the same seat. The lock also has a TTL index on
   `expiresAt`, so MongoDB deletes it by itself after 5 minutes.
2. **The lock check in the booking.** `POST /api/bookings` only books a seat if
   the same `sessionId` still holds an unexpired lock for it. The seat number
   comes from that lock, not from the request body.
3. **The unique index on bookings.** `Booking` has a unique index on
   `(flightId, seatNumber)` for `status: 'Confirmed'`. Even if two requests got
   past the lock check at the same moment, the database accepts only one. A
   cancelled booking is outside the index, so a cancelled seat can be booked
   again.

`backend/test/booking.test.js` fires ten lock requests for one seat at the same
time and checks that exactly one succeeds.

## Tests

```
cd backend
npm test
```

The tests start a temporary MongoDB in memory (no local MongoDB needed), seed
it, start the real Express app on a random port and call it over HTTP. There are
34 tests: search, seat map, seat locks, the ten-requests race, booking,
double booking, cancel, auth and the admin routes.

## What is not built

- No payment gateway. Booking a seat confirms the ticket directly.
- No real flight data. The flights are sample data in `backend/seed.js`.
- No email inbox setup by default, so OTPs appear on screen until you add a
  `RESEND_API_KEY`.
- The seat map is the same 6 x 6 layout for every flight.

## Demo

See [DEMO.md](DEMO.md) for a two minute walkthrough.

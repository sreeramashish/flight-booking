# Two minute demo

Run the backend (`cd backend && npm run dev`) and the frontend
(`cd frontend && npm run dev`) first, and open http://localhost:5173.

**0:00 - Home**
"This is SkyBooker, a flight booking app I built with React, Express and MongoDB.
Flights are seeded in the database on first run, so it works immediately."

**0:10 - Search**
Type `Hyderabad` in From, `Delhi` in To, pick tomorrow's date, click **Search
flights**. Point at the result: airline, departure and arrival time, price.
"Search is a GET to /api/flights. The server filters by city and by the date
range for that day, and sorts by departure time."

**0:25 - Sign up**
Click **Book**. It sends you to login because booking needs an account. Click
**Create account**, fill in the form, click **Send code**. The code appears on
screen because no email key is set on this machine. Type it and click
**Create account**.

**0:45 - Seat map**
Search again, click **Book** on the flight. The seat map opens.
"Every seat here comes from the database. Grey seats are booked, yellow ones are
held by someone else right now."

**0:55 - Seat lock**
Click seat **3B**. It turns blue and a five minute timer starts.
"Clicking the seat calls POST /api/bookings/lock. That writes a seat lock
document. The SeatLock collection has a unique index on flight id plus seat
number, so a second person cannot lock the same seat. The lock also has a TTL
index, so MongoDB deletes it after five minutes."

**1:10 - Show the lock is real**
Open a second tab, log in, search the same flight and open the seat map. Seat 3B
is yellow: held by the other tab. Try to click it; it is disabled.

**1:25 - Book**
Back in the first tab, click **Continue**, type a passenger name and age, click
**Confirm booking**. The ticket number appears.

**1:40 - My bookings**
Click **View my bookings**. Show the ticket number, seat, passenger and the
**Cancel booking** button. Cancel it, then show that the seat is free again in
the seat map, because a cancelled booking is not counted in the unique index.

**1:50 - Tests**
Stop the demo on the test output if you have a terminal free:
`cd backend && npm test`. Point at the test named "when ten people lock the same
seat at once, only one gets it".

**If asked what is missing:** there is no payment gateway and no real flight
data; booking confirms the ticket directly, and the flights are sample data in
`backend/seed.js`.

import { useState, useContext, useEffect, useCallback } from 'react';
import axios from 'axios';
import { AuthContext } from '../context/AuthContext';
import { motion, AnimatePresence } from 'framer-motion';
import { Plane, Calendar, MapPin, Clock, IndianRupee, X, Loader, Armchair, Check } from 'lucide-react';
import { format } from 'date-fns';
import { useNavigate } from 'react-router-dom';
import { API, authHeaders } from '../api';
import { getSessionId } from '../utils/session';

// How long the server keeps a seat locked for us.
const LOCK_MINUTES = 5;

const tomorrow = () => {
    const date = new Date();
    date.setDate(date.getDate() + 1);
    return date.toISOString().split('T')[0];
};

const FlightSearch = () => {
    const [source, setSource] = useState('');
    const [destination, setDestination] = useState('');
    const [date, setDate] = useState(tomorrow());
    const [flights, setFlights] = useState([]);
    const [searched, setSearched] = useState(false);
    const [searching, setSearching] = useState(false);
    const [error, setError] = useState('');

    // Booking modal
    const [modalOpen, setModalOpen] = useState(false);
    const [step, setStep] = useState('seat'); // 'seat' | 'details' | 'done'
    const [flight, setFlight] = useState(null);
    const [seatMap, setSeatMap] = useState(null);
    const [seatMapLoading, setSeatMapLoading] = useState(false);
    const [lock, setLock] = useState(null);
    const [secondsLeft, setSecondsLeft] = useState(0);
    const [lockError, setLockError] = useState('');
    const [passengerName, setPassengerName] = useState('');
    const [passengerAge, setPassengerAge] = useState('');
    const [booking, setBooking] = useState(null);
    const [submitting, setSubmitting] = useState(false);

    const { user } = useContext(AuthContext);
    const navigate = useNavigate();
    const sessionId = getSessionId();

    const handleSearch = async (e) => {
        e.preventDefault();
        if (!source || !destination || !date) return;

        setSearching(true);
        setError('');
        try {
            const res = await axios.get(`${API}/api/flights`, { params: { source, destination, date } });
            setFlights(res.data);
            setSearched(true);
        } catch (err) {
            setError(err.response?.data?.message || 'Could not load flights. Is the server running?');
        } finally {
            setSearching(false);
        }
    };

    const loadSeats = useCallback(async (flightId) => {
        setSeatMapLoading(true);
        try {
            const res = await axios.get(`${API}/api/flights/${flightId}/seats`, {
                params: { sessionId }
            });
            setSeatMap(res.data);
        } catch (err) {
            setLockError(err.response?.data?.message || 'Could not load the seat map.');
        } finally {
            setSeatMapLoading(false);
        }
    }, [sessionId]);

    const releaseLock = useCallback(async (currentLock) => {
        if (!currentLock) return;
        try {
            await axios.delete(`${API}/api/bookings/lock/${currentLock.lockId}`, {
                params: { sessionId },
                headers: authHeaders(user)
            });
        } catch {
            // The lock also expires on its own, so a failed release is not fatal.
        }
    }, [sessionId, user]);

    // Countdown for the seat lock.
    useEffect(() => {
        if (!lock) return undefined;

        const tick = () => {
            const left = Math.max(0, Math.round((new Date(lock.expiresAt).getTime() - Date.now()) / 1000));
            setSecondsLeft(left);
            if (left === 0) {
                setLock(null);
                setLockError('Your 5 minute hold ran out, so the seat was released. Pick it again.');
                loadSeats(flight._id);
            }
        };

        tick();
        const timer = setInterval(tick, 1000);
        return () => clearInterval(timer);
    }, [lock, flight, loadSeats]);

    const openBooking = async (selectedFlight) => {
        if (!user) {
            navigate('/login');
            return;
        }
        setFlight(selectedFlight);
        setStep('seat');
        setBooking(null);
        setLock(null);
        setLockError('');
        setPassengerName('');
        setPassengerAge('');
        setModalOpen(true);
        loadSeats(selectedFlight._id);
    };

    const closeModal = async () => {
        if (lock && step !== 'done') await releaseLock(lock);
        setModalOpen(false);
        setLock(null);
        setFlight(null);
        setSeatMap(null);
    };

    const chooseSeat = async (seatNumber) => {
        setLockError('');

        // Tapping the seat I already hold lets it go.
        if (lock && lock.seatNumber === seatNumber) {
            await releaseLock(lock);
            setLock(null);
            loadSeats(flight._id);
            return;
        }

        try {
            if (lock) await releaseLock(lock);

            const res = await axios.post(
                `${API}/api/bookings/lock`,
                { flightId: flight._id, seatNumber, sessionId },
                { headers: authHeaders(user) }
            );

            setLock({ ...res.data, seatNumber });
            setSecondsLeft(LOCK_MINUTES * 60);
            loadSeats(flight._id);
        } catch (err) {
            setLockError(err.response?.data?.message || 'Could not hold that seat.');
            loadSeats(flight._id);
        }
    };

    const confirmBooking = async (e) => {
        e.preventDefault();
        if (!lock) {
            setLockError('Pick a seat first.');
            return;
        }

        setSubmitting(true);
        setLockError('');
        try {
            const res = await axios.post(
                `${API}/api/bookings`,
                {
                    flightId: flight._id,
                    seatNumber: lock.seatNumber,
                    sessionId,
                    passengerName,
                    passengerAge: Number(passengerAge),
                    travelDate: flight.departureTime
                },
                { headers: authHeaders(user) }
            );

            setBooking(res.data);
            setStep('done');
            setLock(null);
        } catch (err) {
            setLockError(err.response?.data?.message || 'Booking failed. Please try again.');
        } finally {
            setSubmitting(false);
        }
    };

    const cheapestPrice = flights.length > 0 ? Math.min(...flights.map(f => f.price)) : 0;
    const minutesLeft = Math.floor(secondsLeft / 60);
    const secondsRest = secondsLeft % 60;

    const seatButton = (seat) => {
        const isMine = lock?.seatNumber === seat.seatNumber;
        const base = 'h-10 w-10 rounded-t-xl rounded-b-md text-xs font-bold transition duration-150 flex items-center justify-center';

        if (seat.status === 'booked') {
            return `${base} cursor-not-allowed bg-slate-200 text-slate-400 line-through`;
        }
        if (seat.status === 'locked' && !isMine) {
            return `${base} cursor-not-allowed border border-amber-200 bg-amber-50 text-amber-500`;
        }
        if (isMine) {
            return `${base} scale-105 bg-gradient-to-br from-sky-600 to-indigo-600 text-white shadow-lg shadow-sky-600/30`;
        }
        return `${base} border border-slate-200 bg-white text-slate-700 hover:border-sky-400 hover:text-sky-600`;
    };

    return (
        <div className="page-shell">
            <AnimatePresence>
                {modalOpen && (
                    <motion.div
                        initial={{ opacity: 0 }}
                        animate={{ opacity: 1 }}
                        exit={{ opacity: 0 }}
                        className="fixed inset-0 z-50 flex items-start justify-center overflow-y-auto bg-slate-900/40 px-4 py-10 backdrop-blur-sm"
                    >
                        <motion.div
                            initial={{ scale: 0.96, y: 12 }}
                            animate={{ scale: 1, y: 0 }}
                            exit={{ scale: 0.96, y: 12 }}
                            className="glass-card w-full max-w-md bg-white/95 p-7"
                        >
                            <div className="mb-5 flex items-start justify-between">
                                <div>
                                    <p className="text-xs font-semibold uppercase tracking-wider text-slate-400">
                                        {flight?.airlineName} · {flight?.source} to {flight?.destination}
                                    </p>
                                    <h3 className="mt-1 flex items-center gap-2 text-xl font-bold text-slate-900">
                                        {step === 'seat' && (<><Armchair size={20} className="text-sky-600" /> Pick a seat</>)}
                                        {step === 'details' && 'Passenger details'}
                                        {step === 'done' && (<><Check size={20} className="text-sky-600" /> Booked</>)}
                                    </h3>
                                </div>
                                <button onClick={closeModal} className="rounded-lg p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-600" aria-label="Close">
                                    <X size={20} />
                                </button>
                            </div>

                            {lockError && (
                                <div className="mb-4 rounded-xl bg-rose-50 px-4 py-3 text-sm font-medium text-rose-600">
                                    {lockError}
                                </div>
                            )}

                            {step === 'seat' && (
                                <div>
                                    <div className="mb-4 flex items-center justify-between text-sm">
                                        <span className="text-slate-500">
                                            Seat: <strong className="text-slate-900">{lock ? lock.seatNumber : 'none yet'}</strong>
                                        </span>
                                        {lock && (
                                            <span className="rounded-full bg-sky-50 px-3 py-1 text-xs font-bold text-sky-700">
                                                Held {minutesLeft}:{String(secondsRest).padStart(2, '0')}
                                            </span>
                                        )}
                                    </div>

                                    <div className="rounded-3xl border border-slate-100 bg-white p-4">
                                        <div className="mx-auto mb-4 h-2 w-16 rounded-full bg-slate-200" />
                                        {seatMapLoading && !seatMap && (
                                            <p className="py-10 text-center text-sm text-slate-400">Loading seats…</p>
                                        )}
                                        {seatMap && (
                                            <div className="space-y-2">
                                                {seatMap.rows.map(row => (
                                                    <div key={row.row} className="flex items-center justify-center gap-2">
                                                        {row.seats.map((seat, index) => (
                                                            <div key={seat.seatNumber} className={index === 2 ? 'mr-4' : ''}>
                                                                <button
                                                                    type="button"
                                                                    disabled={seat.status === 'booked' || (seat.status === 'locked' && lock?.seatNumber !== seat.seatNumber)}
                                                                    onClick={() => chooseSeat(seat.seatNumber)}
                                                                    className={seatButton(seat)}
                                                                    title={seat.status}
                                                                >
                                                                    {seat.seatNumber}
                                                                </button>
                                                            </div>
                                                        ))}
                                                    </div>
                                                ))}
                                            </div>
                                        )}
                                    </div>

                                    <div className="mt-4 flex flex-wrap gap-3 text-[11px] font-medium text-slate-500">
                                        <span className="flex items-center gap-1"><span className="h-3 w-3 rounded bg-white ring-1 ring-slate-200" /> Free</span>
                                        <span className="flex items-center gap-1"><span className="h-3 w-3 rounded bg-gradient-to-br from-sky-600 to-indigo-600" /> Yours</span>
                                        <span className="flex items-center gap-1"><span className="h-3 w-3 rounded bg-amber-50 ring-1 ring-amber-200" /> Held</span>
                                        <span className="flex items-center gap-1"><span className="h-3 w-3 rounded bg-slate-200" /> Booked</span>
                                    </div>

                                    <button
                                        onClick={() => setStep('details')}
                                        disabled={!lock}
                                        className="btn-primary mt-6 w-full"
                                    >
                                        Continue
                                    </button>
                                </div>
                            )}

                            {step === 'details' && (
                                <form onSubmit={confirmBooking} className="space-y-4">
                                    <div className="rounded-2xl border border-slate-100 bg-white p-4 text-sm">
                                        <div className="flex justify-between text-slate-500">
                                            <span>Seat</span>
                                            <strong className="text-slate-900">{lock?.seatNumber}</strong>
                                        </div>
                                        <div className="mt-2 flex justify-between text-slate-500">
                                            <span>Fare</span>
                                            <strong className="text-slate-900">₹{flight?.price}</strong>
                                        </div>
                                    </div>

                                    <div>
                                        <label className="field-label">Passenger name</label>
                                        <input
                                            className="input"
                                            value={passengerName}
                                            onChange={(e) => setPassengerName(e.target.value)}
                                            placeholder="Name as on the ID"
                                            required
                                            minLength={2}
                                        />
                                    </div>
                                    <div>
                                        <label className="field-label">Passenger age</label>
                                        <input
                                            className="input"
                                            type="number"
                                            min="1"
                                            max="120"
                                            value={passengerAge}
                                            onChange={(e) => setPassengerAge(e.target.value)}
                                            required
                                        />
                                    </div>

                                    <div className="flex gap-3">
                                        <button type="button" onClick={() => setStep('seat')} className="btn-soft flex-1">
                                            Back
                                        </button>
                                        <button type="submit" disabled={submitting} className="btn-primary flex-1">
                                            {submitting ? <><Loader size={16} className="animate-spin" /> Booking…</> : 'Confirm booking'}
                                        </button>
                                    </div>
                                    <p className="text-center text-[11px] text-slate-400">
                                        This is a practice project. No payment is taken.
                                    </p>
                                </form>
                            )}

                            {step === 'done' && booking && (
                                <div className="text-center">
                                    <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-sky-100 text-sky-600">
                                        <Check size={26} />
                                    </div>
                                    <p className="mt-4 text-sm text-slate-500">Your ticket number</p>
                                    <p className="mt-1 font-mono text-2xl font-bold tracking-wider text-slate-900">
                                        {booking.ticket.ticketNumber}
                                    </p>
                                    <p className="mt-3 text-sm text-slate-600">
                                        Seat <strong>{booking.booking.seatNumber}</strong> on {flight?.airlineName}, {flight?.source} to {flight?.destination}.
                                    </p>
                                    <p className="mt-1 text-xs text-slate-500">
                                        {flight ? format(new Date(flight.departureTime), 'dd MMM yyyy, HH:mm') : ''} · fare ₹{flight?.price}
                                    </p>
                                    <button onClick={() => navigate('/my-bookings')} className="btn-primary mt-6 w-full">
                                        View my bookings
                                    </button>
                                </div>
                            )}
                        </motion.div>
                    </motion.div>
                )}
            </AnimatePresence>

            <motion.div initial={{ opacity: 0, y: -10 }} animate={{ opacity: 1, y: 0 }} className="glass-card p-6 sm:p-8">
                <h2 className="flex items-center gap-3 text-xl font-bold text-slate-900">
                    <Plane className="text-sky-600" size={22} />
                    Find your flight
                </h2>
                <p className="mt-1 text-sm text-slate-500">
                    Try Hyderabad to Delhi, or Mumbai to Dubai.
                </p>

                <form onSubmit={handleSearch} className="mt-6 grid gap-4 md:grid-cols-4">
                    <div>
                        <label className="field-label">From</label>
                        <div className="relative">
                            <MapPin className="absolute left-3 top-3.5 text-slate-400" size={16} />
                            <input
                                className="input pl-9"
                                value={source}
                                onChange={(e) => setSource(e.target.value)}
                                placeholder="Hyderabad"
                                required
                            />
                        </div>
                    </div>
                    <div>
                        <label className="field-label">To</label>
                        <div className="relative">
                            <MapPin className="absolute left-3 top-3.5 text-slate-400" size={16} />
                            <input
                                className="input pl-9"
                                value={destination}
                                onChange={(e) => setDestination(e.target.value)}
                                placeholder="Delhi"
                                required
                            />
                        </div>
                    </div>
                    <div>
                        <label className="field-label">Departure date</label>
                        <div className="relative">
                            <Calendar className="absolute left-3 top-3.5 text-slate-400" size={16} />
                            <input
                                type="date"
                                className="input pl-9"
                                min={new Date().toISOString().split('T')[0]}
                                value={date}
                                onChange={(e) => setDate(e.target.value)}
                                required
                            />
                        </div>
                    </div>
                    <div className="flex items-end">
                        <button type="submit" disabled={searching} className="btn-primary w-full">
                            {searching ? <><Loader size={16} className="animate-spin" /> Searching…</> : 'Search flights'}
                        </button>
                    </div>
                </form>

                {error && (
                    <div className="mt-4 rounded-xl bg-rose-50 px-4 py-3 text-sm font-medium text-rose-600">{error}</div>
                )}
            </motion.div>

            {searched && (
                <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="mt-8 space-y-4">
                    <div className="flex items-baseline justify-between">
                        <h3 className="text-lg font-bold text-slate-900">
                            {flights.length} {flights.length === 1 ? 'flight' : 'flights'} on {format(new Date(`${date}T00:00:00`), 'dd MMM yyyy')}
                        </h3>
                        <span className="text-sm text-slate-500">{source} → {destination}</span>
                    </div>

                    {flights.length === 0 ? (
                        <div className="glass-card p-10 text-center">
                            <Plane className="mx-auto mb-3 text-slate-300" size={40} />
                            <p className="text-slate-500">No flights on this route and date. Try another day.</p>
                        </div>
                    ) : (
                        flights.map((item) => (
                            <motion.div
                                whileHover={{ y: -3 }}
                                key={item._id}
                                className={`glass-card flex flex-col gap-5 p-5 sm:flex-row sm:items-center sm:justify-between ${item.price === cheapestPrice ? 'ring-1 ring-sky-200' : ''}`}
                            >
                                <div className="flex-1">
                                    <div className="flex items-center gap-3">
                                        <h4 className="text-base font-bold text-slate-900">{item.airlineName}</h4>
                                        {item.price === cheapestPrice && (
                                            <span className="badge bg-sky-100 text-sky-700">Cheapest</span>
                                        )}
                                    </div>

                                    <div className="mt-4 flex items-center gap-6">
                                        <div>
                                            <p className="text-2xl font-bold text-slate-900">{format(new Date(item.departureTime), 'HH:mm')}</p>
                                            <p className="text-xs font-medium text-slate-500">{item.source}</p>
                                        </div>
                                        <div className="flex flex-1 flex-col items-center px-2">
                                            <p className="flex items-center gap-1 text-[11px] text-slate-400">
                                                <Clock size={11} /> direct
                                            </p>
                                            <div className="relative my-1 h-3 w-full">
                                                <div className="absolute inset-x-0 top-1/2 h-px bg-slate-200" />
                                                <Plane className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 bg-white text-sky-500" size={14} />
                                            </div>
                                            <p className="mt-2 text-[11px] text-slate-400">
                                                {format(new Date(item.arrivalTime), 'dd MMM')}
                                            </p>
                                        </div>
                                        <div className="text-right">
                                            <p className="text-2xl font-bold text-slate-900">{format(new Date(item.arrivalTime), 'HH:mm')}</p>
                                            <p className="text-xs font-medium text-slate-500">{item.destination}</p>
                                        </div>
                                    </div>
                                </div>

                                <div className="flex items-center justify-between gap-4 border-t border-white/70 pt-4 sm:flex-col sm:items-end sm:border-l sm:border-t-0 sm:pl-6 sm:pt-0">
                                    <p className="flex items-center text-2xl font-extrabold text-slate-900">
                                        <IndianRupee size={18} className="mr-0.5" />{item.price}
                                    </p>
                                    <button onClick={() => openBooking(item)} className="btn-primary px-6 py-2.5 text-sm">
                                        Book
                                    </button>
                                </div>
                            </motion.div>
                        ))
                    )}
                </motion.div>
            )}
        </div>
    );
};

export default FlightSearch;

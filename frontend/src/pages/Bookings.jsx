import { useEffect, useState, useContext } from 'react';
import axios from 'axios';
import { AuthContext } from '../context/AuthContext';
import { motion } from 'framer-motion';
import { format } from 'date-fns';
import { Ticket, PlaneTakeoff, Armchair, Loader } from 'lucide-react';
import { Link } from 'react-router-dom';
import { API, authHeaders } from '../api';

const Bookings = () => {
    const [bookings, setBookings] = useState([]);
    const [message, setMessage] = useState('');
    const [loading, setLoading] = useState(true);
    const [busyId, setBusyId] = useState('');
    const { user } = useContext(AuthContext);

    const fetchBookings = async () => {
        if (!user) return;
        try {
            const res = await axios.get(`${API}/api/bookings/mybookings`, {
                headers: authHeaders(user)
            });
            setBookings(res.data);
        } catch (err) {
            setMessage(err.response?.data?.message || 'Could not load your bookings.');
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        fetchBookings();
    }, [user]);

    const cancelBooking = async (bookingId) => {
        setBusyId(bookingId);
        setMessage('');
        try {
            await axios.post(`${API}/api/bookings/cancel/${bookingId}`, {}, { headers: authHeaders(user) });
            setMessage('Booking cancelled. The seat is free for someone else now.');
            await fetchBookings();
        } catch (err) {
            setMessage(err.response?.data?.message || 'Could not cancel this booking.');
        } finally {
            setBusyId('');
        }
    };

    if (!user) {
        return (
            <div className="page-shell">
                <div className="glass-card p-10 text-center">
                    <h2 className="text-xl font-bold text-slate-900">Please log in</h2>
                    <p className="mt-2 text-sm text-slate-500">Your tickets are saved to your account.</p>
                    <Link to="/login" className="btn-primary mt-6">Login</Link>
                </div>
            </div>
        );
    }

    return (
        <div className="page-shell">
            <div className="flex items-center gap-3">
                <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-sky-50 text-sky-600">
                    <Ticket size={20} />
                </span>
                <div>
                    <h1 className="text-2xl font-extrabold tracking-tight text-slate-900">My bookings</h1>
                    <p className="text-sm text-slate-500">Every ticket on this account, newest first.</p>
                </div>
            </div>

            {message && (
                <div className="mt-6 rounded-2xl bg-sky-50 px-5 py-3 text-sm font-medium text-sky-800">
                    {message}
                </div>
            )}

            {loading && (
                <p className="mt-8 flex items-center gap-2 text-sm text-slate-500">
                    <Loader size={16} className="animate-spin" /> Loading your bookings…
                </p>
            )}

            {!loading && bookings.length === 0 && (
                <div className="glass-card mt-8 p-12 text-center">
                    <div className="mx-auto mb-5 flex h-16 w-16 items-center justify-center rounded-full bg-slate-50">
                        <Ticket className="text-slate-300" size={30} />
                    </div>
                    <p className="text-slate-500">No flights booked yet.</p>
                    <Link to="/search" className="btn-primary mt-6">Search flights</Link>
                </div>
            )}

            <div className="mt-8 space-y-5">
                {bookings.filter(b => b.flightId).map(booking => (
                    <motion.article
                        key={booking._id}
                        initial={{ opacity: 0, y: 10 }}
                        animate={{ opacity: 1, y: 0 }}
                        className="glass-card overflow-hidden"
                    >
                        <div className="flex flex-col md:flex-row">
                            <div className="w-full p-6 md:w-3/4 md:p-8">
                                <div className="mb-6 flex items-center justify-between">
                                    <span className={booking.status === 'Confirmed' ? 'badge-ok' : 'badge-off'}>
                                        {booking.status}
                                    </span>
                                    <span className="font-mono text-xs font-semibold text-slate-500">
                                        {booking.ticket ? booking.ticket.ticketNumber : 'no ticket'}
                                    </span>
                                </div>

                                <div className="flex items-center justify-between">
                                    <div>
                                        <p className="text-3xl font-black tracking-tight text-slate-900">
                                            {booking.flightId.source.substring(0, 3).toUpperCase()}
                                        </p>
                                        <p className="text-sm text-slate-500">{booking.flightId.source}</p>
                                        <p className="mt-2 text-lg font-bold text-slate-900">
                                            {format(new Date(booking.flightId.departureTime), 'HH:mm')}
                                        </p>
                                    </div>

                                    <div className="relative flex flex-1 flex-col items-center px-6">
                                        <div className="relative h-4 w-full">
                                            <div className="absolute inset-x-0 top-1/2 h-px bg-slate-200" />
                                            <PlaneTakeoff className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 bg-white px-1 text-sky-500" size={22} />
                                        </div>
                                        <p className="mt-2 text-[11px] font-medium uppercase tracking-wide text-slate-400">
                                            {format(new Date(booking.flightId.departureTime), 'dd MMM yyyy')}
                                        </p>
                                    </div>

                                    <div className="text-right">
                                        <p className="text-3xl font-black tracking-tight text-slate-900">
                                            {booking.flightId.destination.substring(0, 3).toUpperCase()}
                                        </p>
                                        <p className="text-sm text-slate-500">{booking.flightId.destination}</p>
                                        <p className="mt-2 text-lg font-bold text-slate-900">
                                            {format(new Date(booking.flightId.arrivalTime), 'HH:mm')}
                                        </p>
                                    </div>
                                </div>
                            </div>

                            <div className="flex w-full flex-col justify-between border-t border-white/70 bg-white/40 p-6 md:w-1/4 md:border-l md:border-t-0 md:p-8">
                                <div className="space-y-4">
                                    <div>
                                        <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400">Airline</p>
                                        <p className="text-sm font-bold text-slate-900">{booking.flightId.airlineName}</p>
                                    </div>
                                    <div>
                                        <p className="flex items-center gap-1 text-[10px] font-bold uppercase tracking-wider text-slate-400">
                                            <Armchair size={11} /> Seat
                                        </p>
                                        <p className="text-xl font-black text-sky-700">{booking.seatNumber}</p>
                                    </div>
                                    <div>
                                        <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400">Passenger</p>
                                        <p className="text-sm text-slate-700">{booking.passengerName}, {booking.passengerAge}</p>
                                    </div>
                                </div>

                                {booking.status === 'Confirmed' ? (
                                    <button
                                        onClick={() => cancelBooking(booking._id)}
                                        disabled={busyId === booking._id}
                                        className="btn-danger mt-6 w-full py-2.5 text-xs"
                                    >
                                        {busyId === booking._id ? 'Cancelling…' : 'Cancel booking'}
                                    </button>
                                ) : (
                                    <p className="mt-6 text-center text-xs font-semibold text-slate-400">
                                        This ticket was cancelled
                                    </p>
                                )}
                            </div>
                        </div>
                    </motion.article>
                ))}
            </div>
        </div>
    );
};

export default Bookings;

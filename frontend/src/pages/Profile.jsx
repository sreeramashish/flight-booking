import { useContext, useEffect, useState } from 'react';
import { AuthContext } from '../context/AuthContext';
import { useNavigate } from 'react-router-dom';
import axios from 'axios';
import { motion } from 'framer-motion';
import { User, Plane, Calendar, Ticket } from 'lucide-react';
import { format } from 'date-fns';
import { API, authHeaders } from '../api';

const Profile = () => {
    const { user, logout } = useContext(AuthContext);
    const navigate = useNavigate();
    const [bookings, setBookings] = useState([]);
    const [error, setError] = useState('');

    useEffect(() => {
        if (!user) {
            navigate('/login');
            return;
        }

        const fetchTravelHistory = async () => {
            try {
                const res = await axios.get(`${API}/api/bookings/mybookings`, {
                    headers: authHeaders(user)
                });
                setBookings(res.data);
            } catch (err) {
                setError(err.response?.data?.message || 'Could not load your bookings.');
            }
        };

        fetchTravelHistory();
    }, [user, navigate]);

    if (!user) return null;

    const confirmed = bookings.filter(b => b.status === 'Confirmed');

    return (
        <div className="page-shell">
            <div className="space-y-6">
                <motion.div
                    initial={{ opacity: 0, y: 12 }}
                    animate={{ opacity: 1, y: 0 }}
                    className="glass-card flex flex-col items-start justify-between gap-6 p-6 sm:flex-row sm:items-center sm:p-8"
                >
                    <div className="flex items-center gap-5">
                        <div className="flex h-20 w-20 items-center justify-center rounded-full bg-gradient-to-br from-sky-500 to-indigo-600 text-white">
                            <User size={34} />
                        </div>
                        <div>
                            <h1 className="text-2xl font-extrabold text-slate-900">{user.name}</h1>
                            <p className="text-sm text-slate-500">{user.email}</p>
                            <span className="badge mt-2 bg-slate-100 text-slate-600">{user.role} account</span>
                        </div>
                    </div>
                    <button onClick={logout} className="btn-soft text-xs">Log out</button>
                </motion.div>

                {error && (
                    <div className="rounded-2xl bg-rose-50 px-5 py-3 text-sm font-medium text-rose-600">{error}</div>
                )}

                <div className="grid gap-4 sm:grid-cols-3">
                    {[
                        { icon: <Plane size={18} />, value: bookings.length, label: 'Total bookings' },
                        { icon: <Ticket size={18} />, value: confirmed.length, label: 'Confirmed' },
                        { icon: <Calendar size={18} />, value: bookings.length - confirmed.length, label: 'Cancelled' }
                    ].map(stat => (
                        <div key={stat.label} className="glass-card flex items-center gap-4 p-5">
                            <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-sky-50 text-sky-600">
                                {stat.icon}
                            </span>
                            <div>
                                <p className="text-xl font-bold text-slate-900">{stat.value}</p>
                                <p className="text-[11px] font-semibold uppercase tracking-wide text-slate-400">{stat.label}</p>
                            </div>
                        </div>
                    ))}
                </div>

                <div className="glass-card p-6 sm:p-8">
                    <h2 className="flex items-center gap-2 text-lg font-bold text-slate-900">
                        <Calendar className="text-sky-600" size={18} /> Travel history
                    </h2>

                    {bookings.length === 0 ? (
                        <div className="mt-6 rounded-2xl border border-dashed border-slate-200 bg-white/60 py-10 text-center">
                            <Ticket className="mx-auto mb-3 text-slate-300" size={28} />
                            <p className="text-sm text-slate-500">You have not booked a flight yet.</p>
                        </div>
                    ) : (
                        <ul className="mt-5 space-y-3">
                            {bookings.map(booking => (
                                <li key={booking._id} className="flex flex-col justify-between gap-2 rounded-2xl border border-white/70 bg-white/60 p-4 sm:flex-row sm:items-center">
                                    <div>
                                        <p className="font-bold text-slate-900">
                                            {booking.flightId?.airlineName || 'Flight removed'}
                                        </p>
                                        <p className="text-sm text-slate-500">
                                            {booking.flightId?.source} → {booking.flightId?.destination}
                                        </p>
                                    </div>
                                    <div className="text-left sm:text-right">
                                        <p className="text-sm font-semibold text-slate-900">
                                            {booking.flightId ? format(new Date(booking.flightId.departureTime), 'dd MMM yyyy, HH:mm') : 'N/A'}
                                        </p>
                                        <p className="text-xs text-slate-500">
                                            Seat {booking.seatNumber} · {booking.status}
                                        </p>
                                    </div>
                                </li>
                            ))}
                        </ul>
                    )}
                </div>
            </div>
        </div>
    );
};

export default Profile;

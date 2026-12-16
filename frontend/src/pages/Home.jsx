import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import { Plane, Calendar, Search, ShieldCheck, ArrowRight } from 'lucide-react';
import { useContext } from 'react';
import { AuthContext } from '../context/AuthContext';

const fadeUp = {
    initial: { opacity: 0, y: 16 },
    animate: { opacity: 1, y: 0 }
};

const Home = () => {
    const { user } = useContext(AuthContext);

    return (
        <div className="page-shell">
            <section className="glass-card relative overflow-hidden px-6 py-14 sm:px-12 sm:py-16">
                <div className="pointer-events-none absolute -right-10 -top-16 h-64 w-64 rounded-full bg-sky-300/25 blur-3xl" />

                <div className="relative grid items-center gap-10 lg:grid-cols-[1.15fr_0.85fr]">
                    <motion.div {...fadeUp} transition={{ duration: 0.5 }}>
                        <span className="badge bg-sky-100 text-sky-700">Domestic flights across India</span>
                        <h1 className="mt-5 text-4xl font-extrabold leading-[1.1] tracking-tight text-slate-900 sm:text-[2.6rem]">
                            Book your next flight
                            <br className="hidden sm:block" />
                            <span className="bg-gradient-to-r from-sky-600 to-indigo-600 bg-clip-text text-transparent"> in a minute.</span>
                        </h1>
                        <p className="mt-5 max-w-xl text-base leading-relaxed text-slate-600 sm:text-lg">
                            Search flights by city and date, pick your seat on a real seat map, and get a
                            ticket number you can show at the counter.
                        </p>

                        <div className="mt-8 flex flex-wrap gap-3">
                            <Link to="/search" className="btn-primary">
                                <Search size={16} /> Search flights
                            </Link>
                            {!user && (
                                <Link to="/register" className="btn-soft">
                                    Create an account <ArrowRight size={16} />
                                </Link>
                            )}
                        </div>
                    </motion.div>

                    <motion.div
                        initial={{ opacity: 0, y: 24 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{ duration: 0.6, delay: 0.15 }}
                        className="relative rounded-3xl border border-white/80 bg-white/80 p-6 shadow-[0_20px_50px_-30px_rgba(15,23,42,0.5)]"
                    >
                        <div className="flex items-center justify-between text-[11px] font-bold uppercase tracking-wider text-slate-400">
                            <span>Boarding pass</span>
                            <span>SkyBooker</span>
                        </div>
                        <div className="mt-5 flex items-end justify-between">
                            <div>
                                <p className="text-3xl font-black tracking-tight text-slate-900">HYD</p>
                                <p className="text-xs text-slate-500">Hyderabad · 10:00</p>
                            </div>
                            <Plane className="mb-3 text-sky-500" size={18} />
                            <div className="text-right">
                                <p className="text-3xl font-black tracking-tight text-slate-900">DEL</p>
                                <p className="text-xs text-slate-500">Delhi · 12:30</p>
                            </div>
                        </div>
                        <div className="mt-5 grid grid-cols-3 gap-3 border-t border-dashed border-slate-200 pt-4 text-xs">
                            <div>
                                <p className="font-bold uppercase tracking-wider text-slate-400">Seat</p>
                                <p className="mt-1 font-bold text-sky-700">3B</p>
                            </div>
                            <div>
                                <p className="font-bold uppercase tracking-wider text-slate-400">Gate</p>
                                <p className="mt-1 font-semibold text-slate-700">A2</p>
                            </div>
                            <div>
                                <p className="font-bold uppercase tracking-wider text-slate-400">Ticket</p>
                                <p className="mt-1 font-mono text-[11px] font-semibold text-slate-700">TKTG9JVH</p>
                            </div>
                        </div>
                    </motion.div>
                </div>
            </section>

            <section className="mt-10 grid gap-5 md:grid-cols-3">
                {[
                    {
                        icon: <Search size={20} />,
                        title: 'Search by route and date',
                        text: 'Type a city and pick a day. The API filters flights on the server and returns them in departure order.'
                    },
                    {
                        icon: <Calendar size={20} />,
                        title: 'Pick your own seat',
                        text: 'The seat map comes from the database. A seat you choose is locked for 5 minutes so nobody else can take it.'
                    },
                    {
                        icon: <ShieldCheck size={20} />,
                        title: 'One seat, one ticket',
                        text: 'A unique index in MongoDB refuses a second booking on the same seat, even if two people tap at the same moment.'
                    }
                ].map((item, index) => (
                    <motion.div
                        key={item.title}
                        {...fadeUp}
                        transition={{ duration: 0.4, delay: 0.1 * index }}
                        whileHover={{ y: -4 }}
                        className="glass-card p-6"
                    >
                        <div className="mb-4 flex h-11 w-11 items-center justify-center rounded-xl bg-sky-50 text-sky-600">
                            {item.icon}
                        </div>
                        <h3 className="text-base font-bold text-slate-900">{item.title}</h3>
                        <p className="mt-2 text-sm leading-relaxed text-slate-600">{item.text}</p>
                    </motion.div>
                ))}
            </section>

            <section className="glass-card mt-10 p-6 sm:p-8">
                <div className="flex items-center gap-2 text-slate-900">
                    <Plane size={18} className="text-sky-600" />
                    <h2 className="text-lg font-bold">How a booking works</h2>
                </div>
                <ol className="mt-6 grid gap-4 sm:grid-cols-3">
                    {[
                        'Search a route and a date.',
                        'Lock a seat, then fill in the passenger name and age.',
                        'Confirm and keep the ticket number from My bookings.'
                    ].map((step, index) => (
                        <li key={step} className="flex gap-3 rounded-2xl border border-white/70 bg-white/60 p-4">
                            <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-slate-900 text-xs font-bold text-white">
                                {index + 1}
                            </span>
                            <span className="text-sm text-slate-600">{step}</span>
                        </li>
                    ))}
                </ol>
            </section>
        </div>
    );
};

export default Home;

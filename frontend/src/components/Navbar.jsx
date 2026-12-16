import { useState, useContext } from 'react';
import { Link, NavLink } from 'react-router-dom';
import { AuthContext } from '../context/AuthContext';
import { PlaneTakeoff, LogOut, Menu, X } from 'lucide-react';

const navLink = ({ isActive }) =>
    `rounded-lg px-3 py-2 text-sm font-medium transition ${
        isActive ? 'bg-white/80 text-sky-700 shadow-sm' : 'text-slate-600 hover:text-sky-700'
    }`;

const Navbar = () => {
    const { user, logout } = useContext(AuthContext);
    const [open, setOpen] = useState(false);

    const links = (
        <>
            <NavLink to="/search" className={navLink} onClick={() => setOpen(false)}>
                Search flights
            </NavLink>
            {user && (
                <NavLink to="/my-bookings" className={navLink} onClick={() => setOpen(false)}>
                    My bookings
                </NavLink>
            )}
            {user && (
                <NavLink to="/profile" className={navLink} onClick={() => setOpen(false)}>
                    Profile
                </NavLink>
            )}
            {user?.role === 'admin' && (
                <NavLink to="/admin" className={navLink} onClick={() => setOpen(false)}>
                    Admin
                </NavLink>
            )}
        </>
    );

    return (
        <nav className="fixed inset-x-0 top-0 z-50 border-b border-white/60 bg-white/70 backdrop-blur-xl">
            <div className="mx-auto flex max-w-6xl items-center justify-between px-5 py-3 sm:px-8">
                <Link to="/" className="flex items-center gap-2 text-lg font-bold tracking-tight text-slate-900">
                    <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-sky-500 to-indigo-600 text-white shadow-md shadow-sky-600/25">
                        <PlaneTakeoff size={18} />
                    </span>
                    SkyBooker
                </Link>

                <div className="hidden items-center gap-1 md:flex">{links}</div>

                <div className="hidden items-center gap-3 md:flex">
                    {user ? (
                        <>
                            <span className="text-sm text-slate-500">
                                Hi, <strong className="font-semibold text-slate-700">{user.name.split(' ')[0]}</strong>
                            </span>
                            <button onClick={logout} className="btn-soft px-4 py-2 text-xs">
                                <LogOut size={14} /> Logout
                            </button>
                        </>
                    ) : (
                        <>
                            <Link to="/login" className="btn-soft px-4 py-2 text-xs">
                                Login
                            </Link>
                            <Link to="/register" className="btn-primary px-4 py-2 text-xs">
                                Sign up
                            </Link>
                        </>
                    )}
                </div>

                <button
                    className="rounded-lg border border-slate-200 bg-white/80 p-2 text-slate-600 md:hidden"
                    onClick={() => setOpen(!open)}
                    aria-label="Menu"
                >
                    {open ? <X size={18} /> : <Menu size={18} />}
                </button>
            </div>

            {open && (
                <div className="flex flex-col gap-1 border-t border-white/60 bg-white/90 px-5 py-3 md:hidden">
                    {links}
                    {user ? (
                        <button onClick={logout} className="btn-soft mt-2 text-xs">
                            <LogOut size={14} /> Logout
                        </button>
                    ) : (
                        <div className="mt-2 flex gap-2">
                            <Link to="/login" className="btn-soft flex-1 text-xs" onClick={() => setOpen(false)}>
                                Login
                            </Link>
                            <Link to="/register" className="btn-primary flex-1 text-xs" onClick={() => setOpen(false)}>
                                Sign up
                            </Link>
                        </div>
                    )}
                </div>
            )}
        </nav>
    );
};

export default Navbar;

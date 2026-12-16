import { HashRouter as Router, Routes, Route, Link, useLocation } from 'react-router-dom';
import { useEffect } from 'react';
import { AuthProvider } from './context/AuthContext';
import Navbar from './components/Navbar';
import Home from './pages/Home';
import Login from './pages/Login';
import Register from './pages/Register';
import FlightSearch from './pages/FlightSearch';
import Bookings from './pages/Bookings';
import Admin from './pages/Admin';
import Profile from './pages/Profile';

// The pages are long, so jump back to the top when the route changes.
const ScrollToTop = () => {
    const { pathname } = useLocation();
    useEffect(() => {
        window.scrollTo(0, 0);
    }, [pathname]);
    return null;
};

const NotFound = () => (
    <div className="page-shell">
        <div className="glass-card p-12 text-center">
            <h1 className="text-3xl font-bold text-slate-900">Page not found</h1>
            <p className="mt-3 text-slate-500">That link does not lead anywhere.</p>
            <Link to="/" className="btn-primary mt-6">
                Back to home
            </Link>
        </div>
    </div>
);

function App() {
    return (
        <AuthProvider>
            <Router>
                <ScrollToTop />
                <div className="flex min-h-screen flex-col font-sans">
                    <Navbar />
                    <main className="flex-grow">
                        <Routes>
                            <Route path="/" element={<Home />} />
                            <Route path="/login" element={<Login />} />
                            <Route path="/register" element={<Register />} />
                            <Route path="/search" element={<FlightSearch />} />
                            <Route path="/my-bookings" element={<Bookings />} />
                            <Route path="/admin" element={<Admin />} />
                            <Route path="/profile" element={<Profile />} />
                            <Route path="*" element={<NotFound />} />
                        </Routes>
                    </main>
                    <footer className="border-t border-white/60 bg-white/50 py-6 text-center text-xs text-slate-500 backdrop-blur">
                        SkyBooker · a MERN practice project by Pasumarthi Sreeram Ashish
                    </footer>
                </div>
            </Router>
        </AuthProvider>
    );
}

export default App;

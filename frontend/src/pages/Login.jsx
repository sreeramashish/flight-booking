import { useState, useContext } from 'react';
import { AuthContext } from '../context/AuthContext';
import { useNavigate, Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import { Loader } from 'lucide-react';

const Login = () => {
    const [email, setEmail] = useState('');
    const [password, setPassword] = useState('');
    const [error, setError] = useState('');
    const [loading, setLoading] = useState(false);
    const { login } = useContext(AuthContext);
    const navigate = useNavigate();

    const handleSubmit = async (e) => {
        e.preventDefault();
        setLoading(true);
        setError('');
        try {
            await login(email, password);
            navigate('/');
        } catch (err) {
            setError(err.response?.data?.message || 'Could not log in. Is the server running?');
        } finally {
            setLoading(false);
        }
    };

    return (
        <div className="page-shell flex min-h-[80vh] items-center justify-center">
            <motion.div
                initial={{ opacity: 0, scale: 0.97 }}
                animate={{ opacity: 1, scale: 1 }}
                className="glass-card w-full max-w-md p-8"
            >
                <h2 className="text-2xl font-extrabold tracking-tight text-slate-900">Welcome back</h2>
                <p className="mt-1 text-sm text-slate-500">Log in to see your tickets.</p>

                {error && (
                    <div className="mt-5 rounded-xl bg-rose-50 px-4 py-3 text-sm font-medium text-rose-600">{error}</div>
                )}

                <form onSubmit={handleSubmit} className="mt-6 space-y-4">
                    <div>
                        <label className="field-label">Email</label>
                        <input
                            type="email"
                            className="input"
                            value={email}
                            onChange={(e) => setEmail(e.target.value)}
                            required
                            placeholder="you@example.com"
                        />
                    </div>
                    <div>
                        <label className="field-label">Password</label>
                        <input
                            type="password"
                            className="input"
                            value={password}
                            onChange={(e) => setPassword(e.target.value)}
                            required
                            placeholder="Your password"
                        />
                    </div>
                    <button type="submit" disabled={loading} className="btn-primary w-full">
                        {loading ? <><Loader size={16} className="animate-spin" /> Logging in…</> : 'Log in'}
                    </button>
                </form>

                <p className="mt-6 text-center text-sm text-slate-500">
                    New here? <Link to="/register" className="font-semibold text-sky-700 hover:underline">Create an account</Link>
                </p>
            </motion.div>
        </div>
    );
};

export default Login;

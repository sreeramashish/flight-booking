import { useState, useContext } from 'react';
import { AuthContext } from '../context/AuthContext';
import { useNavigate, Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import axios from 'axios';
import { Loader, MailCheck } from 'lucide-react';
import { API } from '../api';

const Register = () => {
    const [name, setName] = useState('');
    const [email, setEmail] = useState('');
    const [password, setPassword] = useState('');
    const [otp, setOtp] = useState('');
    const [step, setStep] = useState(1);
    const [devOtp, setDevOtp] = useState('');
    const [error, setError] = useState('');
    const [loading, setLoading] = useState(false);
    const { register } = useContext(AuthContext);
    const navigate = useNavigate();

    const handleSendOTP = async (e) => {
        e.preventDefault();
        setError('');
        setLoading(true);
        try {
            const res = await axios.post(`${API}/api/auth/send-otp`, { email });
            // When the server has no email key it sends the OTP back so the
            // project can be used without setting up Resend.
            setDevOtp(res.data.devOtp || '');
            setStep(2);
        } catch (err) {
            setError(err.response?.data?.message || 'Could not send the OTP. Is the server running?');
        } finally {
            setLoading(false);
        }
    };

    const handleSignup = async (e) => {
        e.preventDefault();
        setError('');
        setLoading(true);
        try {
            await register(name, email, password, otp);
            navigate('/');
        } catch (err) {
            setError(err.response?.data?.message || 'Registration failed.');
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
                <h2 className="text-2xl font-extrabold tracking-tight text-slate-900">Create account</h2>
                <p className="mt-1 text-sm text-slate-500">
                    {step === 1 ? 'We send a 6 digit code to your email.' : 'Enter the code from your email.'}
                </p>

                {error && (
                    <div className="mt-5 rounded-xl bg-rose-50 px-4 py-3 text-sm font-medium text-rose-600">{error}</div>
                )}

                {step === 1 ? (
                    <form onSubmit={handleSendOTP} className="mt-6 space-y-4">
                        <div>
                            <label className="field-label">Full name</label>
                            <input className="input" value={name} onChange={(e) => setName(e.target.value)} required placeholder="Your name" />
                        </div>
                        <div>
                            <label className="field-label">Email</label>
                            <input type="email" className="input" value={email} onChange={(e) => setEmail(e.target.value)} required placeholder="you@example.com" />
                        </div>
                        <div>
                            <label className="field-label">Password</label>
                            <input type="password" className="input" value={password} onChange={(e) => setPassword(e.target.value)} required minLength={6} placeholder="At least 6 characters" />
                        </div>
                        <button type="submit" disabled={loading} className="btn-primary w-full">
                            {loading ? <><Loader size={16} className="animate-spin" /> Sending code…</> : 'Send code'}
                        </button>
                    </form>
                ) : (
                    <form onSubmit={handleSignup} className="mt-6 space-y-4">
                        {devOtp && (
                            <div className="flex items-start gap-3 rounded-xl border border-sky-100 bg-sky-50 px-4 py-3 text-sm text-sky-800">
                                <MailCheck size={18} className="mt-0.5 shrink-0" />
                                <span>
                                    Email is not set up on this server, so your code is
                                    <strong className="ml-1 font-mono text-base tracking-widest">{devOtp}</strong>
                                </span>
                            </div>
                        )}
                        <div>
                            <label className="field-label">6 digit code</label>
                            <input
                                className="input text-center text-xl tracking-[0.4em]"
                                value={otp}
                                onChange={(e) => setOtp(e.target.value)}
                                required
                                maxLength={6}
                                placeholder="123456"
                            />
                        </div>
                        <button type="submit" disabled={loading} className="btn-primary w-full">
                            {loading ? <><Loader size={16} className="animate-spin" /> Creating…</> : 'Create account'}
                        </button>
                        <button type="button" onClick={() => setStep(1)} className="w-full text-center text-xs font-medium text-slate-500 hover:text-slate-700">
                            Use a different email
                        </button>
                    </form>
                )}

                <p className="mt-6 text-center text-sm text-slate-500">
                    Already have an account? <Link to="/login" className="font-semibold text-sky-700 hover:underline">Log in</Link>
                </p>
            </motion.div>
        </div>
    );
};

export default Register;

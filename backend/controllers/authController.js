const User = require('../models/User');
const OTP = require('../models/OTP');
const jwt = require('jsonwebtoken');
const bcrypt = require('bcryptjs');
const { sendEmail } = require('../utils/email');

const generateToken = (id) => {
    return jwt.sign({ id }, process.env.JWT_SECRET, { expiresIn: '30d' });
};

const isEmail = (email) => /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(String(email || ''));

const sendOTP = async (req, res) => {
    const { email } = req.body;

    if (!isEmail(email)) {
        return res.status(400).json({ message: 'Please enter a valid email address' });
    }

    try {
        const userExists = await User.findOne({ email });
        if (userExists) {
            return res.status(400).json({ message: 'User already exists' });
        }

        // Only the newest OTP should work.
        await OTP.deleteMany({ email });

        const otpCode = Math.floor(100000 + Math.random() * 900000).toString();
        await OTP.create({ email, otp: otpCode });

        const result = await sendEmail({
            to: email,
            subject: 'SkyBooker - Your Verification OTP',
            html: `
                <div style="font-family: Arial, sans-serif; padding: 20px; text-align: center;">
                    <h2 style="color: #0284c7;">Welcome to SkyBooker</h2>
                    <p>Use this OTP to finish your registration. It works for 5 minutes.</p>
                    <h1 style="font-size: 36px; letter-spacing: 5px; color: #333; background: #f3f4f6; padding: 10px; border-radius: 10px; display: inline-block;">${otpCode}</h1>
                    <p>If you did not ask for this, you can ignore this email.</p>
                </div>
            `
        });

        if (result.sent) {
            return res.status(200).json({ message: 'OTP sent to your email' });
        }

        // No email service configured (or it failed). The OTP is printed in the
        // server console, and handed back here so the app still works locally.
        console.log(`[OTP] ${email} -> ${otpCode}`);
        res.status(200).json({
            message: 'Email is not configured, so the OTP is shown below.',
            devOtp: otpCode
        });
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
};

const registerUser = async (req, res) => {
    const { name, email, password, otp } = req.body;

    if (!name || !email || !password || !otp) {
        return res.status(400).json({ message: 'Name, email, password and OTP are required' });
    }
    if (!isEmail(email)) {
        return res.status(400).json({ message: 'Please enter a valid email address' });
    }
    if (password.length < 6) {
        return res.status(400).json({ message: 'Password must be at least 6 characters' });
    }

    try {
        const otpRecord = await OTP.findOne({ email, otp }).sort({ createdAt: -1 });
        if (!otpRecord) {
            return res.status(400).json({ message: 'Invalid or expired OTP' });
        }

        const userExists = await User.findOne({ email });
        if (userExists) {
            return res.status(400).json({ message: 'User already exists' });
        }

        const hashedPassword = await bcrypt.hash(password, 10);

        // role is always "user". The request body is not allowed to choose it,
        // otherwise anyone could sign up as an admin.
        const user = await User.create({ name, email, password: hashedPassword, role: 'user' });

        await OTP.deleteMany({ email });

        res.status(201).json({
            _id: user.id,
            name: user.name,
            email: user.email,
            role: user.role,
            token: generateToken(user._id)
        });
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
};

const loginUser = async (req, res) => {
    const { email, password } = req.body;

    try {
        const user = await User.findOne({ email });
        if (user && (await bcrypt.compare(password || '', user.password))) {
            return res.json({
                _id: user.id,
                name: user.name,
                email: user.email,
                role: user.role,
                token: generateToken(user._id)
            });
        }
        res.status(401).json({ message: 'Invalid email or password' });
    } catch (error) {
        res.status(500).json({ message: error.message });
    }
};

module.exports = { registerUser, loginUser, sendOTP };

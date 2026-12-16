const mongoose = require('mongoose');
const dotenv = require('dotenv');
const bcrypt = require('bcryptjs');
const User = require('./models/User');

dotenv.config();

// Admin login for the /admin page. Change these before you deploy.
const ADMIN_EMAIL = process.env.ADMIN_EMAIL || 'admin@skybooker.com';
const ADMIN_PASSWORD = process.env.ADMIN_PASSWORD || 'admin123';

const createAdmin = async () => {
    try {
        await mongoose.connect(process.env.MONGODB_URI);
        console.log('Connected to MongoDB');

        const existingAdmin = await User.findOne({ email: ADMIN_EMAIL });
        if (existingAdmin) {
            console.log(`${ADMIN_EMAIL} already exists`);
            return;
        }

        await User.create({
            name: 'Super Admin',
            email: ADMIN_EMAIL,
            password: await bcrypt.hash(ADMIN_PASSWORD, 10),
            role: 'admin'
        });

        console.log(`Admin created: ${ADMIN_EMAIL}`);
        if (!process.env.ADMIN_PASSWORD) {
            console.log('Password is the default "admin123". Set ADMIN_PASSWORD before deploying.');
        }
    } catch (error) {
        console.error(error.message);
        process.exitCode = 1;
    } finally {
        await mongoose.connection.close();
    }
};

createAdmin();

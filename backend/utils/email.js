const { Resend } = require('resend');

// If there is no API key the app still works: emails are printed to the
// console instead of being sent, and callers get sent: false.
const sendEmail = async ({ to, subject, html }) => {
    if (!process.env.RESEND_API_KEY) {
        console.log(`[email skipped] to: ${to} | subject: ${subject}`);
        return { sent: false, devMode: true };
    }

    try {
        const resend = new Resend(process.env.RESEND_API_KEY);
        const { error } = await resend.emails.send({
            from: 'SkyBooker <onboarding@resend.dev>',
            to,
            subject,
            html
        });

        if (error) {
            console.error('[email error]', error);
            return { sent: false, error };
        }

        return { sent: true };
    } catch (error) {
        console.error('[email error]', error.message);
        return { sent: false, error };
    }
};

module.exports = { sendEmail };

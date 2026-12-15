import nodemailer from 'nodemailer';

const { SMTP_HOST, SMTP_PORT, SMTP_USER, SMTP_PASS, MAIL_FROM } = process.env;
const to = process.argv[2];

if (!to) {
  console.error('Usage: npm run testmail -- someone@example.com');
  process.exit(1);
}

const port = Number(SMTP_PORT) || 465;
const transporter = nodemailer.createTransport({
  host: SMTP_HOST, port, secure: port === 465,
  auth: { user: SMTP_USER, pass: SMTP_PASS }, connectionTimeout: 15000,
});

try {
  await transporter.sendMail({
    from: MAIL_FROM || SMTP_USER, to,
    subject: 'Inventory test email',
    text: 'If you can read this, email sending works.',
  });
  console.log('Sent. Check the inbox and Spam folder of', to);
} catch (err) {
  console.error('Failed:', err.message);
}
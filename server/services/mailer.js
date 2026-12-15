import nodemailer from 'nodemailer';
import User from '../models/User.js';

const port = Number(process.env.SMTP_PORT) || 465;
const configured = process.env.SMTP_HOST && process.env.SMTP_USER && process.env.SMTP_PASS;

const transporter = configured
  ? nodemailer.createTransport({
      host: process.env.SMTP_HOST,
      port,
      secure: port === 465,
      auth: { user: process.env.SMTP_USER, pass: process.env.SMTP_PASS },
      connectionTimeout: 15000,
    })
  : null;

if (!transporter) {
  console.warn('Email is OFF: SMTP_HOST, SMTP_USER or SMTP_PASS is missing in .env');
} else {
  transporter.verify()
    .then(() => console.log('Email is ready'))
    .catch((err) => console.error('Email setup problem:', err.message));
}

// Emails every active user who matches the filter and has an email address
export async function notify(filter, subject, text) {
  if (!transporter) {
    console.warn(`Email skipped (not configured): ${subject}`);
    return;
  }
  try {
    const users = await User.find({
      ...filter, active: true, email: { $exists: true, $ne: '' },
    }).select('email');
    const recipients = [...new Set(users.map((u) => u.email))];
    if (recipients.length === 0) {
      console.warn(`Email skipped (nobody matching has an email saved): ${subject}`);
      return;
    }
    await transporter.sendMail({
      from: process.env.MAIL_FROM || process.env.SMTP_USER,
      bcc: recipients, subject, text,
    });
    console.log(`Email sent to ${recipients.length} recipient(s): ${subject}`);
  } catch (err) {
    console.error('Email failed:', err.message);
  }
}
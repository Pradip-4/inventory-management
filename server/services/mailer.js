import nodemailer from 'nodemailer';
import User from '../models/User.js';

const port = Number(process.env.SMTP_PORT) || 465;
const transporter = process.env.SMTP_HOST && process.env.SMTP_USER && process.env.SMTP_PASS
  ? nodemailer.createTransport({
      host: process.env.SMTP_HOST,
      port,
      secure: port === 465,
      auth: { user: process.env.SMTP_USER, pass: process.env.SMTP_PASS },
    })
  : null;

// Emails every active user who matches the filter and has an email address
export async function notify(filter, subject, text) {
  if (!transporter) return;
  try {
    const users = await User.find({
      ...filter, active: true, email: { $exists: true, $ne: '' },
    }).select('email');
    const recipients = [...new Set(users.map((u) => u.email))];
    if (recipients.length === 0) return;

    // bcc means recipients can't see each other's addresses
    await transporter.sendMail({
      from: process.env.MAIL_FROM || process.env.SMTP_USER,
      bcc: recipients, subject, text,
    });
  } catch (err) {
    console.error('Email failed:', err.message);
  }
}
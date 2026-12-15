import Notification from '../models/Notification.js';
import User from '../models/User.js';
import { notify as sendEmail } from './mailer.js';

export async function tell(filter, { title, body, link }) {
  try {
    const users = await User.find({ ...filter, active: true }).select('_id');
    if (users.length > 0) {
      await Notification.insertMany(users.map((u) => ({ user: u._id, title, body, link })));
    }
  } catch (err) {
    console.error('Notification failed:', err.message);
  }
  sendEmail(filter, title, body); // email as before; it handles its own errors
}
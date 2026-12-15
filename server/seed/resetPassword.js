import { randomBytes } from 'node:crypto';
import mongoose from 'mongoose';
import bcrypt from 'bcryptjs';
import connectDB from '../config/db.js';
import User from '../models/User.js';

const employeeId = process.argv[2];
if (!employeeId) {
  console.error('Usage: npm run resetpass -- ADMIN001');
  process.exit(1);
}

await connectDB();

// A random temporary password, shown once and never stored in plain text
const temp = randomBytes(9).toString('base64url');
const user = await User.findOneAndUpdate(
  { employeeId },
  { passwordHash: await bcrypt.hash(temp, 12), active: true }
);

if (!user) {
  console.error(`No employee with the ID ${employeeId}`);
} else {
  console.log(`\nNew temporary password for ${employeeId}: ${temp}`);
  console.log('Log in with it, then change it under My account.\n');
}

await mongoose.disconnect();
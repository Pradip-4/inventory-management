import mongoose from 'mongoose';
import bcrypt from 'bcryptjs';
import connectDB from '../config/db.js';
import User from '../models/User.js';

const { ADMIN_EMPLOYEE_ID, ADMIN_PASSWORD } = process.env;
await connectDB();

if (await User.exists({ employeeId: ADMIN_EMPLOYEE_ID })) {
  console.log('Admin already exists');
} else {
  await User.create({
    employeeId: ADMIN_EMPLOYEE_ID,
    name: 'System Admin',
    role: 'ADMIN',
    passwordHash: await bcrypt.hash(ADMIN_PASSWORD, 12),
  });
  console.log('Admin created');
}
await mongoose.disconnect();
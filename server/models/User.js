import mongoose from 'mongoose';

const userSchema = new mongoose.Schema(
  {
    employeeId: { type: String, required: true, unique: true, trim: true },
    name: { type: String, required: true, trim: true },
    email: { type: String, trim: true, lowercase: true },
    passwordHash: { type: String, required: true },
    role: {
      type: String,
      enum: ['ADMIN', 'CENTRAL_MANAGER', 'STORE_KEEPER', 'APPROVER', 'EMPLOYEE'],
      default: 'EMPLOYEE',
    },
    store: { type: mongoose.Schema.Types.ObjectId, ref: 'Store' },
    active: { type: Boolean, default: true },
  },
  { timestamps: true }
);

export default mongoose.model('User', userSchema);
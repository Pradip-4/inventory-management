import mongoose from 'mongoose';

const supplierSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, unique: true, trim: true },
    phone: String,
    email: String,
    gstin: { type: String, uppercase: true, trim: true },
    address: String,
  },
  { timestamps: true }
);

export default mongoose.model('Supplier', supplierSchema);
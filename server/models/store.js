import mongoose from 'mongoose';

const storeSchema = new mongoose.Schema(
  {
    code: { type: String, required: true, unique: true, uppercase: true, trim: true },
    name: { type: String, required: true, trim: true },
    type: { type: String, enum: ['CENTRAL', 'SCHOOL'], default: 'SCHOOL' },
  },
  { timestamps: true } // adds createdAt and updatedAt
);

export default mongoose.model('Store', storeSchema);
import mongoose from 'mongoose';
const { ObjectId } = mongoose.Schema.Types;

const transferSchema = new mongoose.Schema(
  {
    from: { type: ObjectId, ref: 'Store', required: true },
    to: { type: ObjectId, ref: 'Store', required: true },
    product: { type: ObjectId, ref: 'Product', required: true },
    qty: { type: Number, required: true, min: 1 },
        approvedQty: Number,
    reason: { type: String, trim: true, maxlength: 300 },
    status: { type: String, enum: ['PENDING', 'APPROVED', 'REJECTED'], default: 'PENDING' },
    requestedBy: { type: ObjectId, ref: 'User' },
    decidedBy: { type: ObjectId, ref: 'User' },
  },
  { timestamps: true }
);

export default mongoose.model('Transfer', transferSchema);
import mongoose from 'mongoose';
const { ObjectId } = mongoose.Schema.Types;

const movementSchema = new mongoose.Schema(
  {
    type: { type: String, enum: ['IN', 'OUT', 'TRANSFER', 'ISSUE', 'RETURN'], required: true },
    store: { type: ObjectId, ref: 'Store', required: true },
        toStore: { type: ObjectId, ref: 'Store' },
    product: { type: ObjectId, ref: 'Product', required: true },
    qty: { type: Number, required: true },
    note: String,
    by: { type: ObjectId, ref: 'User' },
  },
  { timestamps: true }
);

export default mongoose.model('Movement', movementSchema);
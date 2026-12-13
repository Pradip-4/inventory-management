import mongoose from 'mongoose';
const { ObjectId } = mongoose.Schema.Types;

const issueSchema = new mongoose.Schema(
  {
    store: { type: ObjectId, ref: 'Store', required: true },
    product: { type: ObjectId, ref: 'Product', required: true },
    employee: { type: ObjectId, ref: 'User', required: true },
    qty: { type: Number, required: true, min: 1 },
    returnedQty: { type: Number, default: 0, min: 0 },
    issuedBy: { type: ObjectId, ref: 'User' },
  },
  { timestamps: true }
);

export default mongoose.model('Issue', issueSchema);
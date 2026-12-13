import mongoose from 'mongoose';
const { ObjectId } = mongoose.Schema.Types;

const stockSchema = new mongoose.Schema(
  {
    store: { type: ObjectId, ref: 'Store', required: true },
    product: { type: ObjectId, ref: 'Product', required: true },
    qty: { type: Number, default: 0, min: 0 },
    minQty: { type: Number, default: 5, min: 0 },
  },
  { timestamps: true }
);

// one record per product in each store
stockSchema.index({ store: 1, product: 1 }, { unique: true });

export default mongoose.model('Stock', stockSchema);
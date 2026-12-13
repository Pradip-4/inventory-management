import mongoose from 'mongoose';
const { ObjectId } = mongoose.Schema.Types;

const purchaseSchema = new mongoose.Schema(
  {
    supplier: { type: ObjectId, ref: 'Supplier', required: true },
    invoiceNo: { type: String, required: true, trim: true },
    store: { type: ObjectId, ref: 'Store', required: true },
    items: [{
      _id: false,
      product: { type: ObjectId, ref: 'Product', required: true },
      qty: { type: Number, required: true, min: 1 },
      unitPrice: { type: Number, required: true, min: 0 },
    }],
    totalAmount: Number,
    receivedBy: { type: ObjectId, ref: 'User' },
  },
  { timestamps: true }
);

// the same invoice cannot be entered twice
purchaseSchema.index({ supplier: 1, invoiceNo: 1 }, { unique: true });

export default mongoose.model('Purchase', purchaseSchema);
import mongoose from 'mongoose';
const { ObjectId } = mongoose.Schema.Types;

const notificationSchema = new mongoose.Schema(
  {
    user: { type: ObjectId, ref: 'User', required: true, index: true },
    title: { type: String, required: true },
    body: String,
    link: String, // the page to open when it is clicked, e.g. /transfers
    read: { type: Boolean, default: false },
  },
  { timestamps: true }
);

// Old notifications delete themselves after 90 days
notificationSchema.index({ createdAt: 1 }, { expireAfterSeconds: 60 * 60 * 24 * 90 });

export default mongoose.model('Notification', notificationSchema);
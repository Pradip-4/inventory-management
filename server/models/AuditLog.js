import mongoose from 'mongoose';
const { ObjectId } = mongoose.Schema.Types;

const auditSchema = new mongoose.Schema(
  {
    actor: { type: ObjectId, ref: 'User' },
    actorName: String,   // kept as text, so the history still reads well if an account changes
    area: { type: String, index: true },
    action: String,
    ip: String,
  },
  { timestamps: { createdAt: true, updatedAt: false } }
);

auditSchema.index({ createdAt: -1 });

export default mongoose.model('AuditLog', auditSchema);
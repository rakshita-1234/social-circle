import mongoose, { Schema, Document } from 'mongoose';

export interface IVerificationRequest extends Document {
  id: string;
  userId: string;
  username: string;
  fullName: string;
  category: string;
  documentType: string;
  documentUrl: string; // Base64 or mock URL
  status: 'pending' | 'approved' | 'rejected';
  createdAt: Date;
}

const VerificationRequestSchema: Schema = new Schema(
  {
    id: { type: String, required: true, unique: true, index: true },
    userId: { type: String, required: true, index: true },
    username: { type: String, required: true },
    fullName: { type: String, required: true },
    category: { type: String, required: true },
    documentType: { type: String, required: true },
    documentUrl: { type: String, required: true },
    status: { type: String, enum: ['pending', 'approved', 'rejected'], default: 'pending' },
  },
  {
    timestamps: true,
  }
);

export default (mongoose.models.VerificationRequest as mongoose.Model<IVerificationRequest>) || mongoose.model<IVerificationRequest>('VerificationRequest', VerificationRequestSchema);

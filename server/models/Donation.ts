import mongoose, { Schema, Document } from 'mongoose';

export interface IDonation extends Document {
  id: string;
  donorId: string;
  donorName: string;
  creatorId: string;
  amount: number;
  message: string;
  type: 'tip' | 'donation';
  createdAt: Date;
}

const DonationSchema: Schema = new Schema(
  {
    id: { type: String, required: true, unique: true, index: true },
    donorId: { type: String, required: true, index: true },
    donorName: { type: String, required: true },
    creatorId: { type: String, required: true, index: true },
    amount: { type: Number, required: true },
    message: { type: String, default: '' },
    type: { type: String, enum: ['tip', 'donation'], default: 'tip' }
  },
  {
    timestamps: true
  }
);

export default (mongoose.models.Donation as mongoose.Model<IDonation>) || mongoose.model<IDonation>('Donation', DonationSchema);

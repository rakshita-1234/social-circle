import mongoose, { Schema, Document } from 'mongoose';

export interface ISubscription extends Document {
  id: string;
  subscriberId: string;
  creatorId: string;
  planId: string;
  planName: string;
  price: number;
  status: 'active' | 'cancelled';
  expiresAt: Date;
  createdAt: Date;
}

const SubscriptionSchema: Schema = new Schema(
  {
    id: { type: String, required: true, unique: true, index: true },
    subscriberId: { type: String, required: true, index: true },
    creatorId: { type: String, required: true, index: true },
    planId: { type: String, required: true },
    planName: { type: String, required: true },
    price: { type: Number, required: true },
    status: { type: String, enum: ['active', 'cancelled'], default: 'active' },
    expiresAt: { type: Date, required: true }
  },
  {
    timestamps: true
  }
);

export default (mongoose.models.Subscription as mongoose.Model<ISubscription>) || mongoose.model<ISubscription>('Subscription', SubscriptionSchema);

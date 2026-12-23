import mongoose, { Schema, Document } from 'mongoose';

export interface ICampaign extends Document {
  id: string;
  userId: string;
  name: string;
  budget: number;
  spent: number;
  duration: number; // in days
  startDate: string;
  targetAudience: string; // e.g., "all", "18-35", "tech enthusiasts"
  isActive: boolean;
  clicks: number;
  views: number;
  createdAt: Date;
}

const CampaignSchema: Schema = new Schema(
  {
    id: { type: String, required: true, unique: true, index: true },
    userId: { type: String, required: true, index: true },
    name: { type: String, required: true },
    budget: { type: Number, default: 0 },
    spent: { type: Number, default: 0 },
    duration: { type: Number, default: 7 }, // 7 days default
    startDate: { type: String, required: true },
    targetAudience: { type: String, default: 'all' },
    isActive: { type: Boolean, default: true },
    clicks: { type: Number, default: 0 },
    views: { type: Number, default: 0 },
  },
  {
    timestamps: true,
  }
);

export default (mongoose.models.Campaign as mongoose.Model<ICampaign>) || mongoose.model<ICampaign>('Campaign', CampaignSchema);

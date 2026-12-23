import mongoose, { Schema, Document } from 'mongoose';

export interface IAdvertisement extends Document {
  id: string;
  userId: string;
  campaignId: string;
  title: string;
  content: string;
  imageUrl?: string;
  videoUrl?: string;
  adType: 'post' | 'story' | 'reel';
  clicks: number;
  views: number;
  createdAt: Date;
}

const AdvertisementSchema: Schema = new Schema(
  {
    id: { type: String, required: true, unique: true, index: true },
    userId: { type: String, required: true, index: true },
    campaignId: { type: String, required: true, index: true },
    title: { type: String, required: true },
    content: { type: String, default: '' },
    imageUrl: { type: String, default: '' },
    videoUrl: { type: String, default: '' },
    adType: { type: String, enum: ['post', 'story', 'reel'], default: 'post' },
    clicks: { type: Number, default: 0 },
    views: { type: Number, default: 0 },
  },
  {
    timestamps: true,
  }
);

export default (mongoose.models.Advertisement as mongoose.Model<IAdvertisement>) || mongoose.model<IAdvertisement>('Advertisement', AdvertisementSchema);

import mongoose, { Schema, Document } from 'mongoose';

export interface ISubscriptionPlan {
  id: string;
  name: string;
  price: number;
  description: string;
  interval: 'month' | 'year';
}

export interface ICreatorProfile extends Document {
  id: string; // matches userId
  userId: string;
  isVerified: boolean;
  bio: string;
  subscriptionPlans: ISubscriptionPlan[];
  tipsReceived: number;
  donationsReceived: number;
  earnings: number;
  subscribers: string[]; // userIds
  followersGrowth: { date: string; count: number }[];
  views: number;
  watchTime: number; // in minutes
  engagement: number; // percentage
  storyAnalytics: { storyId: string; title?: string; views: number; engagement: number }[];
  reelAnalytics: { reelId: string; title?: string; views: number; likes: number; comments: number }[];
  liveAnalytics: { streamId: string; title?: string; peakViewers: number; duration: number; earnings: number }[];
  audienceDemographics: { country: string; percentage: number }[];
  bestPostingTime: string; // "7:00 PM"
  createdAt: Date;
}

const CreatorProfileSchema: Schema = new Schema(
  {
    id: { type: String, required: true, unique: true, index: true },
    userId: { type: String, required: true, unique: true, index: true },
    isVerified: { type: Boolean, default: false },
    bio: { type: String, default: '' },
    subscriptionPlans: {
      type: [
        {
          id: { type: String, required: true },
          name: { type: String, required: true },
          price: { type: Number, required: true },
          description: { type: String, default: '' },
          interval: { type: String, enum: ['month', 'year'], default: 'month' }
        }
      ],
      default: []
    },
    tipsReceived: { type: Number, default: 0 },
    donationsReceived: { type: Number, default: 0 },
    earnings: { type: Number, default: 0 },
    subscribers: { type: [String], default: [] },
    followersGrowth: {
      type: [
        {
          date: { type: String, required: true },
          count: { type: Number, required: true }
        }
      ],
      default: []
    },
    views: { type: Number, default: 0 },
    watchTime: { type: Number, default: 0 },
    engagement: { type: Number, default: 0 },
    storyAnalytics: {
      type: [
        {
          storyId: { type: String, required: true },
          title: { type: String, default: '' },
          views: { type: Number, default: 0 },
          engagement: { type: Number, default: 0 }
        }
      ],
      default: []
    },
    reelAnalytics: {
      type: [
        {
          reelId: { type: String, required: true },
          title: { type: String, default: '' },
          views: { type: Number, default: 0 },
          likes: { type: Number, default: 0 },
          comments: { type: Number, default: 0 }
        }
      ],
      default: []
    },
    liveAnalytics: {
      type: [
        {
          streamId: { type: String, required: true },
          title: { type: String, default: '' },
          peakViewers: { type: Number, default: 0 },
          duration: { type: Number, default: 0 },
          earnings: { type: Number, default: 0 }
        }
      ],
      default: []
    },
    audienceDemographics: {
      type: [
        {
          country: { type: String, required: true },
          percentage: { type: Number, required: true }
        }
      ],
      default: []
    },
    bestPostingTime: { type: String, default: '6:00 PM' }
  },
  {
    timestamps: true
  }
);

export default (mongoose.models.CreatorProfile as mongoose.Model<ICreatorProfile>) || mongoose.model<ICreatorProfile>('CreatorProfile', CreatorProfileSchema);

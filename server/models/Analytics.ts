import mongoose, { Schema, Document } from 'mongoose';

export interface IFollowerGrowthPoint {
  date: string;
  count: number;
}

export interface IAudienceInsightPoint {
  ageGroup: string;
  percentage: number;
}

export interface IAnalytics extends Document {
  id: string;
  userId: string;
  followersGrowth: IFollowerGrowthPoint[];
  profileVisits: number;
  postReach: number;
  storyReach: number;
  reelReach: number;
  messageCount: number;
  callCount: number;
  audienceInsights: IAudienceInsightPoint[];
  createdAt: Date;
}

const AnalyticsSchema: Schema = new Schema(
  {
    id: { type: String, required: true, unique: true, index: true },
    userId: { type: String, required: true, unique: true, index: true },
    followersGrowth: {
      type: [{ date: { type: String }, count: { type: Number } }],
      default: []
    },
    profileVisits: { type: Number, default: 0 },
    postReach: { type: Number, default: 0 },
    storyReach: { type: Number, default: 0 },
    reelReach: { type: Number, default: 0 },
    messageCount: { type: Number, default: 0 },
    callCount: { type: Number, default: 0 },
    audienceInsights: {
      type: [{ ageGroup: { type: String }, percentage: { type: Number } }],
      default: []
    },
  },
  {
    timestamps: true,
  }
);

export default (mongoose.models.Analytics as mongoose.Model<IAnalytics>) || mongoose.model<IAnalytics>('Analytics', AnalyticsSchema);

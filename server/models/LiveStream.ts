import mongoose, { Schema, Document } from 'mongoose';

export interface ILiveStream extends Document {
  id: string;
  hostId: string;
  username: string;
  userAvatar: string;
  title: string;
  description: string;
  category: string;
  thumbnailUrl: string;
  status: 'live' | 'ended';
  visibility: 'public' | 'followers';
  viewerCount: number;
  guests: string[]; // array of userIds
  invitedGuests: string[]; // array of userIds
  pinnedCommentId?: string;
  reports: number;
  savedReplayUrl?: string;
  createdAt: Date;
}

const LiveStreamSchema: Schema = new Schema(
  {
    id: { type: String, required: true, unique: true, index: true },
    hostId: { type: String, required: true, index: true },
    username: { type: String, required: true },
    userAvatar: { type: String, default: '' },
    title: { type: String, required: true },
    description: { type: String, default: '' },
    category: { type: String, default: 'General' },
    thumbnailUrl: { type: String, default: '' },
    status: { type: String, enum: ['live', 'ended'], default: 'live' },
    visibility: { type: String, enum: ['public', 'followers'], default: 'public' },
    viewerCount: { type: Number, default: 0 },
    guests: { type: [String], default: [] },
    invitedGuests: { type: [String], default: [] },
    pinnedCommentId: { type: String, default: null },
    reports: { type: Number, default: 0 },
    savedReplayUrl: { type: String, default: '' }
  },
  {
    timestamps: true
  }
);

export default (mongoose.models.LiveStream as mongoose.Model<ILiveStream>) || mongoose.model<ILiveStream>('LiveStream', LiveStreamSchema);

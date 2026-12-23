import mongoose, { Schema, Document } from 'mongoose';

export interface IReelComment {
  id: string;
  userId: string;
  username: string;
  userAvatar: string;
  content: string;
  createdAt: Date;
}

export interface IReel extends Document {
  id: string;
  userId: string;
  username: string;
  userAvatar: string;
  videoUrl: string;
  thumbnailUrl?: string;
  caption: string;
  likes: string[]; // array of userIds
  comments: IReelComment[];
  sharesCount: number;
  views: string[]; // array of userIds who viewed
  createdAt: Date;
}

const ReelCommentSchema = new Schema({
  id: { type: String, required: true },
  userId: { type: String, required: true },
  username: { type: String, required: true },
  userAvatar: { type: String, required: true },
  content: { type: String, required: true },
  createdAt: { type: Date, default: Date.now }
});

const ReelSchema: Schema = new Schema(
  {
    id: { type: String, required: true, unique: true, index: true },
    userId: { type: String, required: true, index: true },
    username: { type: String, required: true },
    userAvatar: { type: String, required: true },
    videoUrl: { type: String, required: true },
    thumbnailUrl: { type: String, default: '' },
    caption: { type: String, default: '' },
    likes: { type: [String], default: [] },
    comments: { type: [ReelCommentSchema], default: [] },
    sharesCount: { type: Number, default: 0 },
    views: { type: [String], default: [] }
  },
  {
    timestamps: true
  }
);

export default (mongoose.models.Reel as mongoose.Model<IReel>) || mongoose.model<IReel>('Reel', ReelSchema);

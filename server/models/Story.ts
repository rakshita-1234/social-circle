import mongoose, { Schema, Document } from 'mongoose';

export interface IStory extends Document {
  id: string;
  userId: string;
  username: string;
  userAvatar: string;
  mediaUrl: string;
  mediaType: 'image' | 'video';
  views: string[];
  createdAt: Date;
}

const StorySchema: Schema = new Schema(
  {
    id: { type: String, required: true, unique: true, index: true },
    userId: { type: String, required: true, index: true },
    username: { type: String, required: true },
    userAvatar: { type: String, required: true },
    mediaUrl: { type: String, required: true },
    mediaType: { type: String, required: true, enum: ['image', 'video'], default: 'image' },
    views: { type: [String], default: [] },
  },
  {
    timestamps: true,
  }
);

export default (mongoose.models.Story as mongoose.Model<IStory>) || mongoose.model<IStory>('Story', StorySchema);

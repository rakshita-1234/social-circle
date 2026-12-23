import mongoose, { Schema, Document } from 'mongoose';

export interface IPost extends Document {
  id: string;
  userId: string;
  username: string;
  userAvatar: string;
  content: string;
  images: string[];
  likes: string[];
  createdAt: Date;
}

const PostSchema: Schema = new Schema(
  {
    id: { type: String, required: true, unique: true, index: true },
    userId: { type: String, required: true, index: true },
    username: { type: String, required: true },
    userAvatar: { type: String, required: true },
    content: { type: String, default: '' },
    images: { type: [String], default: [] },
    likes: { type: [String], default: [] },
  },
  {
    timestamps: true,
  }
);

export default (mongoose.models.Post as mongoose.Model<IPost>) || mongoose.model<IPost>('Post', PostSchema);

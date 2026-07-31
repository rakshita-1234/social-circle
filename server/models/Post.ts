import mongoose, { Schema, Document } from 'mongoose';

export interface IPost extends Document {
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

export default mongoose.model<IPost>('Post', PostSchema);

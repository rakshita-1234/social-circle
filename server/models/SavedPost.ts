import mongoose, { Schema, Document } from 'mongoose';

export interface ISavedPost extends Document {
  id: string;
  userId: string;
  postId: string;
  createdAt: Date;
}

const SavedPostSchema: Schema = new Schema(
  {
    id: { type: String, required: true, unique: true, index: true },
    userId: { type: String, required: true, index: true },
    postId: { type: String, required: true, index: true },
  },
  {
    timestamps: true,
  }
);

// Compound index to ensure uniqueness per user-post pairing
SavedPostSchema.index({ userId: 1, postId: 1 }, { unique: true });

export default (mongoose.models.SavedPost as mongoose.Model<ISavedPost>) || mongoose.model<ISavedPost>('SavedPost', SavedPostSchema);

import mongoose, { Schema, Document } from 'mongoose';

export interface IComment extends Document {
  id: string;
  postId: string;
  userId: string;
  username: string;
  userAvatar: string;
  content: string;
  createdAt: Date;
}

const CommentSchema: Schema = new Schema(
  {
    id: { type: String, required: true, unique: true, index: true },
    postId: { type: String, required: true, index: true },
    userId: { type: String, required: true, index: true },
    username: { type: String, required: true },
    userAvatar: { type: String, required: true },
    content: { type: String, required: true },
  },
  {
    timestamps: true,
  }
);

export default (mongoose.models.Comment as mongoose.Model<IComment>) || mongoose.model<IComment>('Comment', CommentSchema);

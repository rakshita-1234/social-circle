import mongoose, { Schema, Document } from 'mongoose';

export interface ILiveMessage extends Document {
  id: string;
  streamId: string;
  userId: string;
  username: string;
  userAvatar: string;
  content: string;
  isPinned: boolean;
  createdAt: Date;
}

const LiveMessageSchema: Schema = new Schema(
  {
    id: { type: String, required: true, unique: true, index: true },
    streamId: { type: String, required: true, index: true },
    userId: { type: String, required: true },
    username: { type: String, required: true },
    userAvatar: { type: String, default: '' },
    content: { type: String, required: true },
    isPinned: { type: Boolean, default: false }
  },
  {
    timestamps: true
  }
);

export default (mongoose.models.LiveMessage as mongoose.Model<ILiveMessage>) || mongoose.model<ILiveMessage>('LiveMessage', LiveMessageSchema);

import mongoose, { Schema, Document } from 'mongoose';

export interface IMessage extends Document {
  id: string;
  senderId: string;
  receiverId: string;
  content: string;
  imageUrl?: string;
  isSeen: boolean;
  createdAt: Date;
}

const MessageSchema: Schema = new Schema(
  {
    id: { type: String, required: true, unique: true, index: true },
    senderId: { type: String, required: true, index: true },
    receiverId: { type: String, required: true, index: true },
    content: { type: String, required: true },
    imageUrl: { type: String },
    isSeen: { type: Boolean, default: false },
  },
  {
    timestamps: true,
  }
);

export default (mongoose.models.Message as mongoose.Model<IMessage>) || mongoose.model<IMessage>('Message', MessageSchema);

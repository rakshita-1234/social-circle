import mongoose, { Schema, Document } from 'mongoose';

export interface INotification extends Document {
  id: string;
  receiverId: string;
  senderId: string;
  senderUsername: string;
  senderAvatar: string;
  type: 'like' | 'comment' | 'follow' | 'mention';
  postId?: string;
  message?: string;
  isRead: boolean;
  createdAt: Date;
}

const NotificationSchema: Schema = new Schema(
  {
    id: { type: String, required: true, unique: true, index: true },
    receiverId: { type: String, required: true, index: true },
    senderId: { type: String, required: true },
    senderUsername: { type: String, required: true },
    senderAvatar: { type: String, required: true },
    type: { type: String, required: true, enum: ['like', 'comment', 'follow', 'mention'] },
    postId: { type: String, index: true },
    message: { type: String },
    isRead: { type: Boolean, default: false },
  },
  {
    timestamps: true,
  }
);

export default (mongoose.models.Notification as mongoose.Model<INotification>) || mongoose.model<INotification>('Notification', NotificationSchema);

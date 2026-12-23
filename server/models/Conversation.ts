import mongoose, { Schema, Document } from 'mongoose';

export interface IConversation extends Document {
  id: string;
  participants: string[];
  lastMessageId?: string;
  createdAt: Date;
  updatedAt: Date;
}

const ConversationSchema: Schema = new Schema(
  {
    id: { type: String, required: true, unique: true, index: true },
    participants: { type: [String], required: true, index: true },
    lastMessageId: { type: String },
  },
  {
    timestamps: true,
  }
);

export default (mongoose.models.Conversation as mongoose.Model<IConversation>) || mongoose.model<IConversation>('Conversation', ConversationSchema);

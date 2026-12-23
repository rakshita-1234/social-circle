import mongoose, { Schema, Document } from 'mongoose';

export interface ICallSession extends Document {
  id: string;
  type: 'video' | 'voice';
  isGroup: boolean;
  hostId: string;
  participants: string[]; // array of userIds
  activeSpeakers: string[]; // array of userIds
  raisedHands: string[]; // array of userIds
  createdAt: Date;
}

const CallSessionSchema: Schema = new Schema(
  {
    id: { type: String, required: true, unique: true, index: true },
    type: { type: String, required: true, enum: ['video', 'voice'] },
    isGroup: { type: Boolean, default: false },
    hostId: { type: String, required: true },
    participants: { type: [String], default: [] },
    activeSpeakers: { type: [String], default: [] },
    raisedHands: { type: [String], default: [] },
  },
  {
    timestamps: { createdAt: true, updatedAt: false },
  }
);

export default (mongoose.models.CallSession as mongoose.Model<ICallSession>) || mongoose.model<ICallSession>('CallSession', CallSessionSchema);

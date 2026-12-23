import mongoose, { Schema, Document } from 'mongoose';

export interface ICallHistory extends Document {
  id: string;
  callerId: string;
  receiverId: string;
  duration: number; // in seconds
  type: 'video' | 'voice';
  status: 'completed' | 'missed' | 'rejected' | 'no-answer';
  createdAt: Date;
}

const CallHistorySchema: Schema = new Schema(
  {
    id: { type: String, required: true, unique: true, index: true },
    callerId: { type: String, required: true, index: true },
    receiverId: { type: String, required: true, index: true },
    duration: { type: Number, default: 0 },
    type: { type: String, required: true, enum: ['video', 'voice'] },
    status: { type: String, required: true, enum: ['completed', 'missed', 'rejected', 'no-answer'] },
  },
  {
    timestamps: { createdAt: true, updatedAt: false },
  }
);

export default (mongoose.models.CallHistory as mongoose.Model<ICallHistory>) || mongoose.model<ICallHistory>('CallHistory', CallHistorySchema);

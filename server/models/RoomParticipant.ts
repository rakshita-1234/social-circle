import mongoose, { Schema, Document } from 'mongoose';

export interface IRoomParticipant extends Document {
  id: string;
  roomId: string;
  userId: string;
  username: string;
  userAvatar: string;
  role: 'host' | 'speaker' | 'listener';
  isMuted: boolean;
  raisedHand: boolean;
  joinedAt: Date;
}

const RoomParticipantSchema: Schema = new Schema(
  {
    id: { type: String, required: true, unique: true, index: true },
    roomId: { type: String, required: true, index: true },
    userId: { type: String, required: true, index: true },
    username: { type: String, required: true },
    userAvatar: { type: String, default: '' },
    role: { type: String, enum: ['host', 'speaker', 'listener'], default: 'listener' },
    isMuted: { type: Boolean, default: false },
    raisedHand: { type: Boolean, default: false },
    joinedAt: { type: Date, default: Date.now }
  },
  {
    timestamps: true
  }
);

export default (mongoose.models.RoomParticipant as mongoose.Model<IRoomParticipant>) || mongoose.model<IRoomParticipant>('RoomParticipant', RoomParticipantSchema);

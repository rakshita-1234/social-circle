import mongoose, { Schema, Document } from 'mongoose';

export interface IRoomReaction {
  userId: string;
  emoji: string;
  timestamp: string;
}

export interface IRoomMessage {
  id: string;
  userId: string;
  username: string;
  userAvatar: string;
  content: string;
  createdAt: string;
}

export interface IAudioRoom extends Document {
  id: string;
  hostId: string;
  hostName: string;
  hostAvatar: string;
  title: string;
  privacy: 'public' | 'private';
  status: 'active' | 'ended';
  speakers: string[]; // userIds
  listeners: string[]; // userIds
  raisedHands: string[]; // userIds
  invitedSpeakers: string[]; // userIds
  mutedSpeakers: string[]; // userIds
  reactions: IRoomReaction[];
  chat: IRoomMessage[];
  recordingUrl?: string;
  createdAt: Date;
}

const AudioRoomSchema: Schema = new Schema(
  {
    id: { type: String, required: true, unique: true, index: true },
    hostId: { type: String, required: true, index: true },
    hostName: { type: String, required: true },
    hostAvatar: { type: String, default: '' },
    title: { type: String, required: true },
    privacy: { type: String, enum: ['public', 'private'], default: 'public' },
    status: { type: String, enum: ['active', 'ended'], default: 'active' },
    speakers: { type: [String], default: [] },
    listeners: { type: [String], default: [] },
    raisedHands: { type: [String], default: [] },
    invitedSpeakers: { type: [String], default: [] },
    mutedSpeakers: { type: [String], default: [] },
    reactions: {
      type: [
        {
          userId: { type: String, required: true },
          emoji: { type: String, required: true },
          timestamp: { type: String, required: true }
        }
      ],
      default: []
    },
    chat: {
      type: [
        {
          id: { type: String, required: true },
          userId: { type: String, required: true },
          username: { type: String, required: true },
          userAvatar: { type: String, default: '' },
          content: { type: String, required: true },
          createdAt: { type: String, required: true }
        }
      ],
      default: []
    },
    recordingUrl: { type: String, default: '' }
  },
  {
    timestamps: true,
    suppressReservedKeysWarning: true
  }
);

export default (mongoose.models.AudioRoom as mongoose.Model<IAudioRoom>) || mongoose.model<IAudioRoom>('AudioRoom', AudioRoomSchema);
